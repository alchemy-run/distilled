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
  sdkId: "Lightsail",
  serviceShapeName: "Lightsail_20161128",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "lightsail" });
const ver = /*@__PURE__*/ T.ServiceVersion("2016-11-28");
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
              `https://lightsail-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(`https://lightsail-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(
              `https://lightsail.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://lightsail.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://lightsail.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "Lightsail",
  service: "Lightsail",
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    {
      code: /*@__PURE__*/ S.optional(S.String),
      docs: /*@__PURE__*/ S.optional(S.String),
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      tip: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class AccountSetupInProgressException
  extends /*@__PURE__*/ S.TaggedError<AccountSetupInProgressException>()(
    "AccountSetupInProgressException",
    {
      code: /*@__PURE__*/ S.optional(S.String),
      docs: /*@__PURE__*/ S.optional(S.String),
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      tip: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(428),
  ) {}
export class InvalidInputException
  extends /*@__PURE__*/ S.TaggedError<InvalidInputException>()(
    "InvalidInputException",
    {
      code: /*@__PURE__*/ S.optional(S.String),
      docs: /*@__PURE__*/ S.optional(S.String),
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      tip: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class NotFoundException
  extends /*@__PURE__*/ S.TaggedError<NotFoundException>()(
    "NotFoundException",
    {
      code: /*@__PURE__*/ S.optional(S.String),
      docs: /*@__PURE__*/ S.optional(S.String),
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      tip: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withNotFoundError) {}
export class OperationFailureException
  extends /*@__PURE__*/ S.TaggedError<OperationFailureException>()(
    "OperationFailureException",
    {
      code: /*@__PURE__*/ S.optional(S.String),
      docs: /*@__PURE__*/ S.optional(S.String),
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      tip: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class RegionSetupInProgressException
  extends /*@__PURE__*/ S.TaggedError<RegionSetupInProgressException>()(
    "RegionSetupInProgressException",
    {
      code: /*@__PURE__*/ S.optional(S.String),
      docs: /*@__PURE__*/ S.optional(S.String),
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      tip: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(428),
  ) {}
export class ServiceException
  extends /*@__PURE__*/ S.TaggedError<ServiceException>()(
    "ServiceException",
    {
      code: /*@__PURE__*/ S.optional(S.String),
      docs: /*@__PURE__*/ S.optional(S.String),
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      tip: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(500),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class UnauthenticatedException
  extends /*@__PURE__*/ S.TaggedError<UnauthenticatedException>()(
    "UnauthenticatedException",
    {
      code: /*@__PURE__*/ S.optional(S.String),
      docs: /*@__PURE__*/ S.optional(S.String),
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      tip: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(401),
  ).pipe(C.withAuthError) {}
export type ResourceName = string;
export interface AllocateStaticIpRequest {
  staticIpName: string;
}
export type NonEmptyString = string;
export type ResourceType =
  | "ContainerService"
  | "Instance"
  | "StaticIp"
  | "KeyPair"
  | "InstanceSnapshot"
  | "Domain"
  | "PeeredVpc"
  | "LoadBalancer"
  | "LoadBalancerTlsCertificate"
  | "Disk"
  | "DiskSnapshot"
  | "RelationalDatabase"
  | "RelationalDatabaseSnapshot"
  | "ExportSnapshotRecord"
  | "CloudFormationStackRecord"
  | "Alarm"
  | "ContactMethod"
  | "Distribution"
  | "Certificate"
  | "Bucket"
  | "Subdomain"
  | (string & {});
export type IsoDate = Date;
export type RegionName =
  | "us-east-1"
  | "us-east-2"
  | "us-west-1"
  | "us-west-2"
  | "eu-west-1"
  | "eu-west-2"
  | "eu-west-3"
  | "eu-central-1"
  | "eu-north-1"
  | "eu-south-2"
  | "ca-central-1"
  | "ap-east-1"
  | "ap-south-1"
  | "ap-southeast-1"
  | "ap-southeast-2"
  | "ap-northeast-1"
  | "ap-northeast-2"
  | "ap-southeast-3"
  | "ap-southeast-5"
  | "sa-east-1"
  | (string & {});
export interface ResourceLocation {
  availabilityZone?: string | undefined;
  regionName?: RegionName | undefined;
}
export type OperationType =
  | "DeleteKnownHostKeys"
  | "DeleteInstance"
  | "CreateInstance"
  | "StopInstance"
  | "StartInstance"
  | "RebootInstance"
  | "OpenInstancePublicPorts"
  | "PutInstancePublicPorts"
  | "CloseInstancePublicPorts"
  | "AllocateStaticIp"
  | "ReleaseStaticIp"
  | "AttachStaticIp"
  | "DetachStaticIp"
  | "UpdateDomainEntry"
  | "DeleteDomainEntry"
  | "CreateDomain"
  | "DeleteDomain"
  | "CreateInstanceSnapshot"
  | "DeleteInstanceSnapshot"
  | "CreateInstancesFromSnapshot"
  | "CreateLoadBalancer"
  | "DeleteLoadBalancer"
  | "AttachInstancesToLoadBalancer"
  | "DetachInstancesFromLoadBalancer"
  | "UpdateLoadBalancerAttribute"
  | "CreateLoadBalancerTlsCertificate"
  | "DeleteLoadBalancerTlsCertificate"
  | "AttachLoadBalancerTlsCertificate"
  | "CreateDisk"
  | "DeleteDisk"
  | "AttachDisk"
  | "DetachDisk"
  | "CreateDiskSnapshot"
  | "DeleteDiskSnapshot"
  | "CreateDiskFromSnapshot"
  | "CreateRelationalDatabase"
  | "UpdateRelationalDatabase"
  | "DeleteRelationalDatabase"
  | "CreateRelationalDatabaseFromSnapshot"
  | "CreateRelationalDatabaseSnapshot"
  | "DeleteRelationalDatabaseSnapshot"
  | "UpdateRelationalDatabaseParameters"
  | "StartRelationalDatabase"
  | "RebootRelationalDatabase"
  | "StopRelationalDatabase"
  | "EnableAddOn"
  | "DisableAddOn"
  | "PutAlarm"
  | "GetAlarms"
  | "DeleteAlarm"
  | "TestAlarm"
  | "CreateContactMethod"
  | "GetContactMethods"
  | "SendContactMethodVerification"
  | "DeleteContactMethod"
  | "CreateDistribution"
  | "UpdateDistribution"
  | "DeleteDistribution"
  | "ResetDistributionCache"
  | "AttachCertificateToDistribution"
  | "DetachCertificateFromDistribution"
  | "UpdateDistributionBundle"
  | "SetIpAddressType"
  | "CreateCertificate"
  | "DeleteCertificate"
  | "CreateContainerService"
  | "UpdateContainerService"
  | "DeleteContainerService"
  | "CreateContainerServiceDeployment"
  | "CreateContainerServiceRegistryLogin"
  | "RegisterContainerImage"
  | "DeleteContainerImage"
  | "CreateBucket"
  | "DeleteBucket"
  | "CreateBucketAccessKey"
  | "DeleteBucketAccessKey"
  | "UpdateBucketBundle"
  | "UpdateBucket"
  | "SetResourceAccessForBucket"
  | "UpdateInstanceMetadataOptions"
  | "StartGUISession"
  | "StopGUISession"
  | "SetupInstanceHttps"
  | "GetProfile"
  | "CreateSubdomain"
  | "UpdateSubdomainAssociation"
  | "DeleteSubdomain"
  | (string & {});
export type OperationStatus =
  | "NotStarted"
  | "Started"
  | "Failed"
  | "Completed"
  | "Succeeded"
  | (string & {});
export interface Operation {
  id?: string | undefined;
  resourceName?: string | undefined;
  resourceType?: ResourceType | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  isTerminal?: boolean | undefined;
  operationDetails?: string | undefined;
  operationType?: OperationType | undefined;
  status?: OperationStatus | undefined;
  statusChangedAt?: Date | undefined;
  errorCode?: string | undefined;
  errorDetails?: string | undefined;
}
export type OperationList = Operation[];
export interface AllocateStaticIpResult {
  operations?: Operation[] | undefined;
}
export interface AttachCertificateToDistributionRequest {
  distributionName: string;
  certificateName: string;
}
export interface AttachCertificateToDistributionResult {
  operation?: Operation | undefined;
}
export interface AttachDiskRequest {
  diskName: string;
  instanceName: string;
  diskPath: string;
  autoMounting?: boolean | undefined;
}
export interface AttachDiskResult {
  operations?: Operation[] | undefined;
}
export type ResourceNameList = string[];
export interface AttachInstancesToLoadBalancerRequest {
  loadBalancerName: string;
  instanceNames: string[];
}
export interface AttachInstancesToLoadBalancerResult {
  operations?: Operation[] | undefined;
}
export interface AttachLoadBalancerTlsCertificateRequest {
  loadBalancerName: string;
  certificateName: string;
}
export interface AttachLoadBalancerTlsCertificateResult {
  operations?: Operation[] | undefined;
}
export interface AttachStaticIpRequest {
  staticIpName: string;
  instanceName: string;
}
export interface AttachStaticIpResult {
  operations?: Operation[] | undefined;
}
export interface CheckSubdomainAvailabilityRequest {
  subdomainName: string;
  reserve?: boolean | undefined;
}
export interface CheckSubdomainAvailabilityResult {
  available?: boolean | undefined;
  reservationExpiresAt?: Date | undefined;
  subdomainName?: string | undefined;
}
export type Port = number;
export type NetworkProtocol = "tcp" | "all" | "udp" | "icmp" | "icmpv6" | (string & {});
export type StringList = string[];
export interface PortInfo {
  fromPort?: number | undefined;
  toPort?: number | undefined;
  protocol?: NetworkProtocol | undefined;
  cidrs?: string[] | undefined;
  ipv6Cidrs?: string[] | undefined;
  cidrListAliases?: string[] | undefined;
}
export interface CloseInstancePublicPortsRequest {
  portInfo: PortInfo;
  instanceName: string;
}
export interface CloseInstancePublicPortsResult {
  operation?: Operation | undefined;
}
export interface CopySnapshotRequest {
  sourceSnapshotName?: string | undefined;
  sourceResourceName?: string | undefined;
  restoreDate?: string | undefined;
  useLatestRestorableAutoSnapshot?: boolean | undefined;
  targetSnapshotName: string;
  sourceRegion: RegionName;
}
export interface CopySnapshotResult {
  operations?: Operation[] | undefined;
}
export type BucketName = string;
export type TagKey = string;
export type TagValue = string;
export interface Tag {
  key?: string | undefined;
  value?: string | undefined;
}
export type TagList = Tag[];
export interface CreateBucketRequest {
  bucketName: string;
  bundleId: string;
  tags?: Tag[] | undefined;
  enableObjectVersioning?: boolean | undefined;
}
export type AccessType = "public" | "private" | (string & {});
export interface AccessRules {
  getObject?: AccessType | undefined;
  allowPublicOverrides?: boolean | undefined;
}
export type PartnerIdList = string[];
export interface ResourceReceivingAccess {
  name?: string | undefined;
  resourceType?: string | undefined;
}
export type AccessReceiverList = ResourceReceivingAccess[];
export interface BucketState {
  code?: string | undefined;
  message?: string | undefined;
}
export type BucketAccessLogPrefix = string;
export interface BucketAccessLogConfig {
  enabled: boolean;
  destination?: string | undefined;
  prefix?: string | undefined;
}
export type BucketCorsRuleId = string;
export type BucketCorsAllowedMethod = string;
export type BucketCorsAllowedMethods = string[];
export type BucketCorsAllowedOrigins = string[];
export type BucketCorsAllowedHeaders = string[];
export type BucketCorsExposeHeaders = string[];
export interface BucketCorsRule {
  id?: string | undefined;
  allowedMethods: string[];
  allowedOrigins: string[];
  allowedHeaders?: string[] | undefined;
  exposeHeaders?: string[] | undefined;
  maxAgeSeconds?: number | undefined;
}
export type BucketCorsRules = BucketCorsRule[];
export interface BucketCorsConfig {
  rules?: BucketCorsRule[] | undefined;
}
export interface Bucket {
  resourceType?: string | undefined;
  accessRules?: AccessRules | undefined;
  arn?: string | undefined;
  bundleId?: string | undefined;
  createdAt?: Date | undefined;
  url?: string | undefined;
  location?: ResourceLocation | undefined;
  name?: string | undefined;
  supportCode?: string | undefined;
  tags?: Tag[] | undefined;
  objectVersioning?: string | undefined;
  ableToUpdateBundle?: boolean | undefined;
  readonlyAccessAccounts?: string[] | undefined;
  resourcesReceivingAccess?: ResourceReceivingAccess[] | undefined;
  state?: BucketState | undefined;
  accessLogConfig?: BucketAccessLogConfig | undefined;
  cors?: BucketCorsConfig | undefined;
}
export interface CreateBucketResult {
  bucket?: Bucket | undefined;
  operations?: Operation[] | undefined;
}
export interface CreateBucketAccessKeyRequest {
  bucketName: string;
}
export type IAMAccessKeyId = redacted.Redacted<string>;
export type SensitiveNonEmptyString = redacted.Redacted<string>;
export type StatusType = "Active" | "Inactive" | (string & {});
export interface AccessKeyLastUsed {
  lastUsedDate?: Date | undefined;
  region?: string | undefined;
  serviceName?: string | undefined;
}
export interface AccessKey {
  accessKeyId?: redacted.Redacted<string> | undefined;
  secretAccessKey?: redacted.Redacted<string> | undefined;
  status?: StatusType | undefined;
  createdAt?: Date | undefined;
  lastUsed?: AccessKeyLastUsed | undefined;
}
export interface CreateBucketAccessKeyResult {
  accessKey?: AccessKey | undefined;
  operations?: Operation[] | undefined;
}
export type CertificateName = string;
export type DomainName = string;
export type SubjectAlternativeNameList = string[];
export interface CreateCertificateRequest {
  certificateName: string;
  domainName: string;
  subjectAlternativeNames?: string[] | undefined;
  tags?: Tag[] | undefined;
}
export type CertificateStatus =
  | "PENDING_VALIDATION"
  | "ISSUED"
  | "INACTIVE"
  | "EXPIRED"
  | "VALIDATION_TIMED_OUT"
  | "REVOKED"
  | "FAILED"
  | (string & {});
export type SerialNumber = string;
export interface ResourceRecord {
  name?: string | undefined;
  type?: string | undefined;
  value?: string | undefined;
}
export type DnsRecordCreationStateCode = "SUCCEEDED" | "STARTED" | "FAILED" | (string & {});
export interface DnsRecordCreationState {
  code?: DnsRecordCreationStateCode | undefined;
  message?: string | undefined;
}
export type CertificateDomainValidationStatus =
  | "PENDING_VALIDATION"
  | "FAILED"
  | "SUCCESS"
  | (string & {});
export interface DomainValidationRecord {
  domainName?: string | undefined;
  resourceRecord?: ResourceRecord | undefined;
  dnsRecordCreationState?: DnsRecordCreationState | undefined;
  validationStatus?: CertificateDomainValidationStatus | undefined;
}
export type DomainValidationRecordList = DomainValidationRecord[];
export type RequestFailureReason = string;
export type InUseResourceCount = number;
export type KeyAlgorithm = string;
export type IssuerCA = string;
export type EligibleToRenew = string;
export type RenewalStatus =
  | "PendingAutoRenewal"
  | "PendingValidation"
  | "Success"
  | "Failed"
  | (string & {});
export type RenewalStatusReason = string;
export interface RenewalSummary {
  domainValidationRecords?: DomainValidationRecord[] | undefined;
  renewalStatus?: RenewalStatus | undefined;
  renewalStatusReason?: string | undefined;
  updatedAt?: Date | undefined;
}
export type RevocationReason = string;
export interface Certificate {
  arn?: string | undefined;
  name?: string | undefined;
  domainName?: string | undefined;
  status?: CertificateStatus | undefined;
  serialNumber?: string | undefined;
  subjectAlternativeNames?: string[] | undefined;
  domainValidationRecords?: DomainValidationRecord[] | undefined;
  requestFailureReason?: string | undefined;
  inUseResourceCount?: number | undefined;
  keyAlgorithm?: string | undefined;
  createdAt?: Date | undefined;
  issuedAt?: Date | undefined;
  issuerCA?: string | undefined;
  notBefore?: Date | undefined;
  notAfter?: Date | undefined;
  eligibleToRenew?: string | undefined;
  renewalSummary?: RenewalSummary | undefined;
  revokedAt?: Date | undefined;
  revocationReason?: string | undefined;
  tags?: Tag[] | undefined;
  supportCode?: string | undefined;
}
export interface CertificateSummary {
  certificateArn?: string | undefined;
  certificateName?: string | undefined;
  domainName?: string | undefined;
  certificateDetail?: Certificate | undefined;
  tags?: Tag[] | undefined;
}
export interface CreateCertificateResult {
  certificate?: CertificateSummary | undefined;
  operations?: Operation[] | undefined;
}
export type PortInfoSourceType = "DEFAULT" | "INSTANCE" | "NONE" | "CLOSED" | (string & {});
export interface InstanceEntry {
  sourceName: string;
  instanceType: string;
  portInfoSource: PortInfoSourceType;
  userData?: string | undefined;
  availabilityZone: string;
}
export type InstanceEntryList = InstanceEntry[];
export interface CreateCloudFormationStackRequest {
  instances: InstanceEntry[];
}
export interface CreateCloudFormationStackResult {
  operations?: Operation[] | undefined;
}
export type ContactProtocol = "Email" | "SMS" | (string & {});
export type StringMax256 = string;
export interface CreateContactMethodRequest {
  protocol: ContactProtocol;
  contactEndpoint: string;
  tags?: Tag[] | undefined;
}
export interface CreateContactMethodResult {
  operations?: Operation[] | undefined;
}
export type ContainerServiceName = string;
export type ContainerServicePowerName =
  | "nano"
  | "micro"
  | "small"
  | "medium"
  | "large"
  | "xlarge"
  | (string & {});
export type ContainerServiceScale = number;
export type ContainerServicePublicDomainsList = string[];
export type ContainerServicePublicDomains = { [key: string]: string[] | undefined };
export type ContainerName = string;
export type Environment = { [key: string]: string | undefined };
export type ContainerServiceProtocol = "HTTP" | "HTTPS" | "TCP" | "UDP" | (string & {});
export type PortMap = { [key: string]: ContainerServiceProtocol | undefined };
export interface Container {
  image?: string | undefined;
  command?: string[] | undefined;
  environment?: { [key: string]: string | undefined } | undefined;
  ports?: { [key: string]: ContainerServiceProtocol | undefined } | undefined;
}
export type ContainerMap = { [key: string]: Container | undefined };
export interface ContainerServiceHealthCheckConfig {
  healthyThreshold?: number | undefined;
  unhealthyThreshold?: number | undefined;
  timeoutSeconds?: number | undefined;
  intervalSeconds?: number | undefined;
  path?: string | undefined;
  successCodes?: string | undefined;
}
export interface EndpointRequest {
  containerName: string;
  containerPort: number;
  healthCheck?: ContainerServiceHealthCheckConfig | undefined;
}
export interface ContainerServiceDeploymentRequest {
  containers?: { [key: string]: Container | undefined } | undefined;
  publicEndpoint?: EndpointRequest | undefined;
}
export interface ContainerServiceECRImagePullerRoleRequest {
  isActive?: boolean | undefined;
}
export interface PrivateRegistryAccessRequest {
  ecrImagePullerRole?: ContainerServiceECRImagePullerRoleRequest | undefined;
}
export interface CreateContainerServiceRequest {
  serviceName: string;
  power: ContainerServicePowerName;
  scale: number;
  tags?: Tag[] | undefined;
  publicDomainNames?: { [key: string]: string[] | undefined } | undefined;
  deployment?: ContainerServiceDeploymentRequest | undefined;
  privateRegistryAccess?: PrivateRegistryAccessRequest | undefined;
}
export type ContainerServiceState =
  | "PENDING"
  | "READY"
  | "RUNNING"
  | "UPDATING"
  | "DELETING"
  | "DISABLED"
  | "DEPLOYING"
  | (string & {});
export type ContainerServiceStateDetailCode =
  | "CREATING_SYSTEM_RESOURCES"
  | "CREATING_NETWORK_INFRASTRUCTURE"
  | "PROVISIONING_CERTIFICATE"
  | "PROVISIONING_SERVICE"
  | "CREATING_DEPLOYMENT"
  | "EVALUATING_HEALTH_CHECK"
  | "ACTIVATING_DEPLOYMENT"
  | "CERTIFICATE_LIMIT_EXCEEDED"
  | "UNKNOWN_ERROR"
  | (string & {});
export interface ContainerServiceStateDetail {
  code?: ContainerServiceStateDetailCode | undefined;
  message?: string | undefined;
}
export type ContainerServiceDeploymentState =
  | "ACTIVATING"
  | "ACTIVE"
  | "INACTIVE"
  | "FAILED"
  | (string & {});
export interface ContainerServiceEndpoint {
  containerName?: string | undefined;
  containerPort?: number | undefined;
  healthCheck?: ContainerServiceHealthCheckConfig | undefined;
}
export interface ContainerServiceDeployment {
  version?: number | undefined;
  state?: ContainerServiceDeploymentState | undefined;
  containers?: { [key: string]: Container | undefined } | undefined;
  publicEndpoint?: ContainerServiceEndpoint | undefined;
  createdAt?: Date | undefined;
}
export interface ContainerServiceECRImagePullerRole {
  isActive?: boolean | undefined;
  principalArn?: string | undefined;
}
export interface PrivateRegistryAccess {
  ecrImagePullerRole?: ContainerServiceECRImagePullerRole | undefined;
}
export interface ContainerService {
  containerServiceName?: string | undefined;
  arn?: string | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  resourceType?: ResourceType | undefined;
  tags?: Tag[] | undefined;
  power?: ContainerServicePowerName | undefined;
  powerId?: string | undefined;
  state?: ContainerServiceState | undefined;
  stateDetail?: ContainerServiceStateDetail | undefined;
  scale?: number | undefined;
  currentDeployment?: ContainerServiceDeployment | undefined;
  nextDeployment?: ContainerServiceDeployment | undefined;
  isDisabled?: boolean | undefined;
  principalArn?: string | undefined;
  privateDomainName?: string | undefined;
  publicDomainNames?: { [key: string]: string[] | undefined } | undefined;
  url?: string | undefined;
  privateRegistryAccess?: PrivateRegistryAccess | undefined;
}
export interface CreateContainerServiceResult {
  containerService?: ContainerService | undefined;
}
export interface CreateContainerServiceDeploymentRequest {
  serviceName: string;
  containers?: { [key: string]: Container | undefined } | undefined;
  publicEndpoint?: EndpointRequest | undefined;
}
export interface CreateContainerServiceDeploymentResult {
  containerService?: ContainerService | undefined;
}
export interface CreateContainerServiceRegistryLoginRequest {}
export type SensitiveString = redacted.Redacted<string>;
export interface ContainerServiceRegistryLogin {
  username?: string | undefined;
  password?: redacted.Redacted<string> | undefined;
  expiresAt?: Date | undefined;
  registry?: string | undefined;
}
export interface CreateContainerServiceRegistryLoginResult {
  registryLogin?: ContainerServiceRegistryLogin | undefined;
}
export type AddOnType = "AutoSnapshot" | "StopInstanceOnIdle" | (string & {});
export type TimeOfDay = string;
export interface AutoSnapshotAddOnRequest {
  snapshotTimeOfDay?: string | undefined;
}
export interface StopInstanceOnIdleRequest {
  threshold?: string | undefined;
  duration?: string | undefined;
}
export interface AddOnRequest {
  addOnType: AddOnType;
  autoSnapshotAddOnRequest?: AutoSnapshotAddOnRequest | undefined;
  stopInstanceOnIdleRequest?: StopInstanceOnIdleRequest | undefined;
}
export type AddOnRequestList = AddOnRequest[];
export interface CreateDiskRequest {
  diskName: string;
  availabilityZone: string;
  sizeInGb: number;
  tags?: Tag[] | undefined;
  addOns?: AddOnRequest[] | undefined;
}
export interface CreateDiskResult {
  operations?: Operation[] | undefined;
}
export interface CreateDiskFromSnapshotRequest {
  diskName: string;
  diskSnapshotName?: string | undefined;
  availabilityZone: string;
  sizeInGb: number;
  tags?: Tag[] | undefined;
  addOns?: AddOnRequest[] | undefined;
  sourceDiskName?: string | undefined;
  restoreDate?: string | undefined;
  useLatestRestorableAutoSnapshot?: boolean | undefined;
}
export interface CreateDiskFromSnapshotResult {
  operations?: Operation[] | undefined;
}
export interface CreateDiskSnapshotRequest {
  diskName?: string | undefined;
  diskSnapshotName: string;
  instanceName?: string | undefined;
  tags?: Tag[] | undefined;
}
export interface CreateDiskSnapshotResult {
  operations?: Operation[] | undefined;
}
export type OriginProtocolPolicyEnum = "http-only" | "https-only" | (string & {});
export type OriginIpAddressTypeEnum = "ipv4" | "ipv6" | "dualstack" | (string & {});
export interface InputOrigin {
  name?: string | undefined;
  regionName?: RegionName | undefined;
  protocolPolicy?: OriginProtocolPolicyEnum | undefined;
  responseTimeout?: number | undefined;
  ipAddressType?: OriginIpAddressTypeEnum | undefined;
}
export type BehaviorEnum = "dont-cache" | "cache" | (string & {});
export interface CacheBehavior {
  behavior?: BehaviorEnum | undefined;
}
export type ForwardValues = "none" | "allow-list" | "all" | (string & {});
export interface CookieObject {
  option?: ForwardValues | undefined;
  cookiesAllowList?: string[] | undefined;
}
export type HeaderEnum =
  | "Accept"
  | "Accept-Charset"
  | "Accept-Datetime"
  | "Accept-Encoding"
  | "Accept-Language"
  | "Authorization"
  | "CloudFront-Forwarded-Proto"
  | "CloudFront-Is-Desktop-Viewer"
  | "CloudFront-Is-Mobile-Viewer"
  | "CloudFront-Is-SmartTV-Viewer"
  | "CloudFront-Is-Tablet-Viewer"
  | "CloudFront-Viewer-Country"
  | "Host"
  | "Origin"
  | "Referer"
  | (string & {});
export type HeaderForwardList = HeaderEnum[];
export interface HeaderObject {
  option?: ForwardValues | undefined;
  headersAllowList?: HeaderEnum[] | undefined;
}
export interface QueryStringObject {
  option?: boolean | undefined;
  queryStringsAllowList?: string[] | undefined;
}
export interface CacheSettings {
  defaultTTL?: number | undefined;
  minimumTTL?: number | undefined;
  maximumTTL?: number | undefined;
  allowedHTTPMethods?: string | undefined;
  cachedHTTPMethods?: string | undefined;
  forwardedCookies?: CookieObject | undefined;
  forwardedHeaders?: HeaderObject | undefined;
  forwardedQueryStrings?: QueryStringObject | undefined;
}
export interface CacheBehaviorPerPath {
  path?: string | undefined;
  behavior?: BehaviorEnum | undefined;
}
export type CacheBehaviorList = CacheBehaviorPerPath[];
export type IpAddressType = "dualstack" | "ipv4" | "ipv6" | (string & {});
export type ViewerMinimumTlsProtocolVersionEnum =
  | "TLSv1.1_2016"
  | "TLSv1.2_2018"
  | "TLSv1.2_2019"
  | "TLSv1.2_2021"
  | (string & {});
export interface DistributionCustomErrorResponse {
  errorCode?: number | undefined;
  responseCode?: string | undefined;
  responsePagePath?: string | undefined;
  errorCachingMinTTL?: number | undefined;
}
export type DistributionCustomErrorResponseList = DistributionCustomErrorResponse[];
export type WafPayloadTypeEnum = "JSON" | "FORM_ENCODED" | (string & {});
export type WafStatusCodeList = number[];
export interface WafResponseInspection {
  successCodes?: number[] | undefined;
  failureCodes?: number[] | undefined;
}
export interface WafAtpConfig {
  loginPath?: string | undefined;
  payloadType?: WafPayloadTypeEnum | undefined;
  usernameField?: string | undefined;
  passwordField?: string | undefined;
  responseInspection?: WafResponseInspection | undefined;
}
export interface WafAcfpConfig {
  payloadType?: WafPayloadTypeEnum | undefined;
  creationPath?: string | undefined;
  registrationPagePath?: string | undefined;
  responseInspection?: WafResponseInspection | undefined;
}
export type WafInspectionLevelEnum = "COMMON" | "TARGETED" | (string & {});
export interface WafBotControlConfig {
  inspectionLevel?: WafInspectionLevelEnum | undefined;
}
export interface WafRule {
  name: string;
  atpConfig?: WafAtpConfig | undefined;
  acfpConfig?: WafAcfpConfig | undefined;
  botControlConfig?: WafBotControlConfig | undefined;
}
export type WafRuleList = WafRule[];
export interface CreateDistributionRequest {
  distributionName: string;
  origin: InputOrigin;
  defaultCacheBehavior: CacheBehavior;
  cacheBehaviorSettings?: CacheSettings | undefined;
  cacheBehaviors?: CacheBehaviorPerPath[] | undefined;
  bundleId: string;
  ipAddressType?: IpAddressType | undefined;
  tags?: Tag[] | undefined;
  certificateName?: string | undefined;
  viewerMinimumTlsProtocolVersion?: ViewerMinimumTlsProtocolVersionEnum | undefined;
  enablePrivateOriginAccess?: boolean | undefined;
  defaultRootObject?: string | undefined;
  customErrorResponses?: DistributionCustomErrorResponse[] | undefined;
  enableWaf?: boolean | undefined;
  wafRules?: WafRule[] | undefined;
  subdomainName?: string | undefined;
}
export interface Origin {
  name?: string | undefined;
  resourceType?: ResourceType | undefined;
  regionName?: RegionName | undefined;
  protocolPolicy?: OriginProtocolPolicyEnum | undefined;
  responseTimeout?: number | undefined;
  ipAddressType?: OriginIpAddressTypeEnum | undefined;
  isPrivateOriginAccessEnabled?: boolean | undefined;
}
export interface WafConfig {
  isWafEnabled?: boolean | undefined;
  wafRules?: WafRule[] | undefined;
}
export type LightsailDistributionSubdomainStateEnum =
  | "Creating"
  | "Attaching"
  | "Attached"
  | "Error"
  | (string & {});
export interface LightsailDistributionSubdomain {
  name: string;
  state: LightsailDistributionSubdomainStateEnum;
  errorCode?: string | undefined;
  errorDetails?: string | undefined;
}
export interface LightsailDistribution {
  name?: string | undefined;
  arn?: string | undefined;
  supportCode?: string | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  resourceType?: ResourceType | undefined;
  alternativeDomainNames?: string[] | undefined;
  status?: string | undefined;
  isEnabled?: boolean | undefined;
  domainName?: string | undefined;
  bundleId?: string | undefined;
  certificateName?: string | undefined;
  origin?: Origin | undefined;
  originPublicDNS?: string | undefined;
  defaultCacheBehavior?: CacheBehavior | undefined;
  cacheBehaviorSettings?: CacheSettings | undefined;
  cacheBehaviors?: CacheBehaviorPerPath[] | undefined;
  ableToUpdateBundle?: boolean | undefined;
  ipAddressType?: IpAddressType | undefined;
  tags?: Tag[] | undefined;
  viewerMinimumTlsProtocolVersion?: string | undefined;
  defaultRootObject?: string | undefined;
  customErrorResponses?: DistributionCustomErrorResponse[] | undefined;
  waf?: WafConfig | undefined;
  subdomain?: LightsailDistributionSubdomain | undefined;
}
export interface CreateDistributionResult {
  distribution?: LightsailDistribution | undefined;
  operation?: Operation | undefined;
}
export interface CreateDomainRequest {
  domainName: string;
  tags?: Tag[] | undefined;
}
export interface CreateDomainResult {
  operation?: Operation | undefined;
}
export type DomainEntryType = string;
export type DomainEntryOptionsKeys = string;
export type DomainEntryOptions = { [key: string]: string | undefined };
export interface DomainEntry {
  id?: string | undefined;
  name?: string | undefined;
  target?: string | undefined;
  isAlias?: boolean | undefined;
  type?: string | undefined;
  options?: { [key: string]: string | undefined } | undefined;
}
export interface CreateDomainEntryRequest {
  domainName: string;
  domainEntry: DomainEntry;
}
export interface CreateDomainEntryResult {
  operation?: Operation | undefined;
}
export interface CreateGUISessionAccessDetailsRequest {
  resourceName: string;
}
export type Status =
  | "startExpired"
  | "notStarted"
  | "started"
  | "starting"
  | "stopped"
  | "stopping"
  | "settingUpInstance"
  | "failedInstanceCreation"
  | "failedStartingGUISession"
  | "failedStoppingGUISession"
  | (string & {});
export interface Session {
  name?: string | undefined;
  url?: redacted.Redacted<string> | undefined;
  isPrimary?: boolean | undefined;
}
export type Sessions = Session[];
export interface CreateGUISessionAccessDetailsResult {
  resourceName?: string | undefined;
  status?: Status | undefined;
  percentageComplete?: number | undefined;
  failureReason?: string | undefined;
  sessions?: Session[] | undefined;
}
export interface CreateInstancesRequest {
  instanceNames: string[];
  availabilityZone: string;
  customImageName?: string | undefined;
  blueprintId: string;
  bundleId: string;
  userData?: string | undefined;
  keyPairName?: string | undefined;
  tags?: Tag[] | undefined;
  addOns?: AddOnRequest[] | undefined;
  ipAddressType?: IpAddressType | undefined;
}
export interface CreateInstancesResult {
  operations?: Operation[] | undefined;
}
export interface DiskMap {
  originalDiskPath?: string | undefined;
  newDiskName?: string | undefined;
}
export type DiskMapList = DiskMap[];
export type AttachedDiskMap = { [key: string]: DiskMap[] | undefined };
export interface CreateInstancesFromSnapshotRequest {
  instanceNames: string[];
  attachedDiskMapping?: { [key: string]: DiskMap[] | undefined } | undefined;
  availabilityZone: string;
  instanceSnapshotName?: string | undefined;
  bundleId: string;
  userData?: string | undefined;
  keyPairName?: string | undefined;
  tags?: Tag[] | undefined;
  addOns?: AddOnRequest[] | undefined;
  ipAddressType?: IpAddressType | undefined;
  sourceInstanceName?: string | undefined;
  restoreDate?: string | undefined;
  useLatestRestorableAutoSnapshot?: boolean | undefined;
}
export interface CreateInstancesFromSnapshotResult {
  operations?: Operation[] | undefined;
}
export interface CreateInstanceSnapshotRequest {
  instanceSnapshotName: string;
  instanceName: string;
  tags?: Tag[] | undefined;
}
export interface CreateInstanceSnapshotResult {
  operations?: Operation[] | undefined;
}
export interface CreateKeyPairRequest {
  keyPairName: string;
  tags?: Tag[] | undefined;
}
export type Base64 = string;
export interface KeyPair {
  name?: string | undefined;
  arn?: string | undefined;
  supportCode?: string | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  resourceType?: ResourceType | undefined;
  tags?: Tag[] | undefined;
  fingerprint?: string | undefined;
}
export type SensitiveBase64 = redacted.Redacted<string>;
export interface CreateKeyPairResult {
  keyPair?: KeyPair | undefined;
  publicKeyBase64?: string | undefined;
  privateKeyBase64?: redacted.Redacted<string> | undefined;
  operation?: Operation | undefined;
}
export type DomainNameList = string[];
export interface CreateLoadBalancerRequest {
  loadBalancerName: string;
  instancePort: number;
  healthCheckPath?: string | undefined;
  certificateName?: string | undefined;
  certificateDomainName?: string | undefined;
  certificateAlternativeNames?: string[] | undefined;
  tags?: Tag[] | undefined;
  ipAddressType?: IpAddressType | undefined;
  tlsPolicyName?: string | undefined;
}
export interface CreateLoadBalancerResult {
  operations?: Operation[] | undefined;
}
export interface CreateLoadBalancerTlsCertificateRequest {
  loadBalancerName: string;
  certificateName: string;
  certificateDomainName: string;
  certificateAlternativeNames?: string[] | undefined;
  tags?: Tag[] | undefined;
}
export interface CreateLoadBalancerTlsCertificateResult {
  operations?: Operation[] | undefined;
}
export interface CreateRelationalDatabaseRequest {
  relationalDatabaseName: string;
  availabilityZone?: string | undefined;
  relationalDatabaseBlueprintId: string;
  relationalDatabaseBundleId: string;
  masterDatabaseName: string;
  masterUsername: string;
  masterUserPassword?: redacted.Redacted<string> | undefined;
  preferredBackupWindow?: string | undefined;
  preferredMaintenanceWindow?: string | undefined;
  publiclyAccessible?: boolean | undefined;
  tags?: Tag[] | undefined;
}
export interface CreateRelationalDatabaseResult {
  operations?: Operation[] | undefined;
}
export interface CreateRelationalDatabaseFromSnapshotRequest {
  relationalDatabaseName: string;
  availabilityZone?: string | undefined;
  publiclyAccessible?: boolean | undefined;
  relationalDatabaseSnapshotName?: string | undefined;
  relationalDatabaseBundleId?: string | undefined;
  sourceRelationalDatabaseName?: string | undefined;
  restoreTime?: Date | undefined;
  useLatestRestorableTime?: boolean | undefined;
  tags?: Tag[] | undefined;
}
export interface CreateRelationalDatabaseFromSnapshotResult {
  operations?: Operation[] | undefined;
}
export interface CreateRelationalDatabaseSnapshotRequest {
  relationalDatabaseName: string;
  relationalDatabaseSnapshotName: string;
  tags?: Tag[] | undefined;
}
export interface CreateRelationalDatabaseSnapshotResult {
  operations?: Operation[] | undefined;
}
export interface CreateSubdomainRequest {
  subdomainName: string;
  tags?: Tag[] | undefined;
}
export type SubdomainState =
  | "CREATING"
  | "CREATE_FAILED"
  | "UNATTACHED"
  | "ATTACHING"
  | "ATTACHED"
  | "DETACHING"
  | "TRANSFERRING"
  | "IMPLICIT"
  | (string & {});
export interface SubdomainAttachableResource {
  arn?: string | undefined;
  name?: string | undefined;
  attachedAt?: Date | undefined;
}
export type SubdomainList = Subdomain[];
export interface Subdomain {
  subdomainName?: string | undefined;
  arn?: string | undefined;
  fqdn?: string | undefined;
  depth?: number | undefined;
  state?: SubdomainState | undefined;
  attachedResource?: SubdomainAttachableResource | undefined;
  attachingResource?: SubdomainAttachableResource | undefined;
  location?: ResourceLocation | undefined;
  createdAt?: Date | undefined;
  parentFqdn?: string | undefined;
  children?: Subdomain[] | undefined;
  tags?: Tag[] | undefined;
}
export interface CreateSubdomainResult {
  subdomain?: Subdomain | undefined;
  operation?: Operation | undefined;
}
export interface DeleteAlarmRequest {
  alarmName: string;
}
export interface DeleteAlarmResult {
  operations?: Operation[] | undefined;
}
export type AutoSnapshotDate = string;
export interface DeleteAutoSnapshotRequest {
  resourceName: string;
  date: string;
}
export interface DeleteAutoSnapshotResult {
  operations?: Operation[] | undefined;
}
export interface DeleteBucketRequest {
  bucketName: string;
  forceDelete?: boolean | undefined;
}
export interface DeleteBucketResult {
  operations?: Operation[] | undefined;
}
export interface DeleteBucketAccessKeyRequest {
  bucketName: string;
  accessKeyId: string;
}
export interface DeleteBucketAccessKeyResult {
  operations?: Operation[] | undefined;
}
export interface DeleteCertificateRequest {
  certificateName: string;
}
export interface DeleteCertificateResult {
  operations?: Operation[] | undefined;
}
export interface DeleteContactMethodRequest {
  protocol: ContactProtocol;
}
export interface DeleteContactMethodResult {
  operations?: Operation[] | undefined;
}
export interface DeleteContainerImageRequest {
  serviceName: string;
  image: string;
}
export interface DeleteContainerImageResult {}
export interface DeleteContainerServiceRequest {
  serviceName: string;
}
export interface DeleteContainerServiceResult {}
export interface DeleteDiskRequest {
  diskName: string;
  forceDeleteAddOns?: boolean | undefined;
}
export interface DeleteDiskResult {
  operations?: Operation[] | undefined;
}
export interface DeleteDiskSnapshotRequest {
  diskSnapshotName: string;
}
export interface DeleteDiskSnapshotResult {
  operations?: Operation[] | undefined;
}
export interface DeleteDistributionRequest {
  distributionName?: string | undefined;
}
export interface DeleteDistributionResult {
  operation?: Operation | undefined;
}
export interface DeleteDomainRequest {
  domainName: string;
}
export interface DeleteDomainResult {
  operation?: Operation | undefined;
}
export interface DeleteDomainEntryRequest {
  domainName: string;
  domainEntry: DomainEntry;
}
export interface DeleteDomainEntryResult {
  operation?: Operation | undefined;
}
export interface DeleteInstanceRequest {
  instanceName: string;
  forceDeleteAddOns?: boolean | undefined;
}
export interface DeleteInstanceResult {
  operations?: Operation[] | undefined;
}
export interface DeleteInstanceSnapshotRequest {
  instanceSnapshotName: string;
}
export interface DeleteInstanceSnapshotResult {
  operations?: Operation[] | undefined;
}
export interface DeleteKeyPairRequest {
  keyPairName: string;
  expectedFingerprint?: string | undefined;
}
export interface DeleteKeyPairResult {
  operation?: Operation | undefined;
}
export interface DeleteKnownHostKeysRequest {
  instanceName: string;
}
export interface DeleteKnownHostKeysResult {
  operations?: Operation[] | undefined;
}
export interface DeleteLoadBalancerRequest {
  loadBalancerName: string;
}
export interface DeleteLoadBalancerResult {
  operations?: Operation[] | undefined;
}
export interface DeleteLoadBalancerTlsCertificateRequest {
  loadBalancerName: string;
  certificateName: string;
  force?: boolean | undefined;
}
export interface DeleteLoadBalancerTlsCertificateResult {
  operations?: Operation[] | undefined;
}
export interface DeleteRelationalDatabaseRequest {
  relationalDatabaseName: string;
  skipFinalSnapshot?: boolean | undefined;
  finalRelationalDatabaseSnapshotName?: string | undefined;
}
export interface DeleteRelationalDatabaseResult {
  operations?: Operation[] | undefined;
}
export interface DeleteRelationalDatabaseSnapshotRequest {
  relationalDatabaseSnapshotName: string;
}
export interface DeleteRelationalDatabaseSnapshotResult {
  operations?: Operation[] | undefined;
}
export interface DeleteSubdomainRequest {
  subdomainName: string;
}
export interface DeleteSubdomainResult {
  subdomain?: Subdomain | undefined;
  operation?: Operation | undefined;
}
export interface DetachCertificateFromDistributionRequest {
  distributionName: string;
}
export interface DetachCertificateFromDistributionResult {
  operation?: Operation | undefined;
}
export interface DetachDiskRequest {
  diskName: string;
}
export interface DetachDiskResult {
  operations?: Operation[] | undefined;
}
export interface DetachInstancesFromLoadBalancerRequest {
  loadBalancerName: string;
  instanceNames: string[];
}
export interface DetachInstancesFromLoadBalancerResult {
  operations?: Operation[] | undefined;
}
export interface DetachStaticIpRequest {
  staticIpName: string;
}
export interface DetachStaticIpResult {
  operations?: Operation[] | undefined;
}
export interface DisableAddOnRequest {
  addOnType: AddOnType;
  resourceName: string;
}
export interface DisableAddOnResult {
  operations?: Operation[] | undefined;
}
export interface DownloadDefaultKeyPairRequest {}
export interface DownloadDefaultKeyPairResult {
  publicKeyBase64?: string | undefined;
  privateKeyBase64?: redacted.Redacted<string> | undefined;
  createdAt?: Date | undefined;
}
export interface EnableAddOnRequest {
  resourceName: string;
  addOnRequest: AddOnRequest;
}
export interface EnableAddOnResult {
  operations?: Operation[] | undefined;
}
export interface ExportSnapshotRequest {
  sourceSnapshotName: string;
}
export interface ExportSnapshotResult {
  operations?: Operation[] | undefined;
}
export interface GetActiveNamesRequest {
  pageToken?: string | undefined;
}
export interface GetActiveNamesResult {
  activeNames?: string[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetAlarmsRequest {
  alarmName?: string | undefined;
  pageToken?: string | undefined;
  monitoredResourceName?: string | undefined;
}
export type ResourceArn = string;
export interface MonitoredResourceInfo {
  arn?: string | undefined;
  name?: string | undefined;
  resourceType?: ResourceType | undefined;
}
export type ComparisonOperator =
  | "GreaterThanOrEqualToThreshold"
  | "GreaterThanThreshold"
  | "LessThanThreshold"
  | "LessThanOrEqualToThreshold"
  | (string & {});
export type MetricPeriod = number;
export type TreatMissingData = "breaching" | "notBreaching" | "ignore" | "missing" | (string & {});
export type MetricStatistic =
  | "Minimum"
  | "Maximum"
  | "Sum"
  | "Average"
  | "SampleCount"
  | (string & {});
export type MetricName =
  | "CPUUtilization"
  | "NetworkIn"
  | "NetworkOut"
  | "StatusCheckFailed"
  | "StatusCheckFailed_Instance"
  | "StatusCheckFailed_System"
  | "ClientTLSNegotiationErrorCount"
  | "HealthyHostCount"
  | "UnhealthyHostCount"
  | "HTTPCode_LB_4XX_Count"
  | "HTTPCode_LB_5XX_Count"
  | "HTTPCode_Instance_2XX_Count"
  | "HTTPCode_Instance_3XX_Count"
  | "HTTPCode_Instance_4XX_Count"
  | "HTTPCode_Instance_5XX_Count"
  | "InstanceResponseTime"
  | "RejectedConnectionCount"
  | "RequestCount"
  | "DatabaseConnections"
  | "DiskQueueDepth"
  | "FreeStorageSpace"
  | "NetworkReceiveThroughput"
  | "NetworkTransmitThroughput"
  | "FreeableMemory"
  | "SwapUsage"
  | "BurstCapacityTime"
  | "BurstCapacityPercentage"
  | "DiskReadOps"
  | "DiskWriteOps"
  | "DiskReadBytes"
  | "DiskWriteBytes"
  | "DiskTotalReadTime"
  | "DiskTotalWriteTime"
  | "DiskQueueLength"
  | (string & {});
export type AlarmState = "OK" | "ALARM" | "INSUFFICIENT_DATA" | (string & {});
export type MetricUnit =
  | "Seconds"
  | "Microseconds"
  | "Milliseconds"
  | "Bytes"
  | "Kilobytes"
  | "Megabytes"
  | "Gigabytes"
  | "Terabytes"
  | "Bits"
  | "Kilobits"
  | "Megabits"
  | "Gigabits"
  | "Terabits"
  | "Percent"
  | "Count"
  | "Bytes/Second"
  | "Kilobytes/Second"
  | "Megabytes/Second"
  | "Gigabytes/Second"
  | "Terabytes/Second"
  | "Bits/Second"
  | "Kilobits/Second"
  | "Megabits/Second"
  | "Gigabits/Second"
  | "Terabits/Second"
  | "Count/Second"
  | "None"
  | (string & {});
export type ContactProtocolsList = ContactProtocol[];
export type NotificationTriggerList = AlarmState[];
export interface Alarm {
  name?: string | undefined;
  arn?: string | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  resourceType?: ResourceType | undefined;
  supportCode?: string | undefined;
  monitoredResourceInfo?: MonitoredResourceInfo | undefined;
  comparisonOperator?: ComparisonOperator | undefined;
  evaluationPeriods?: number | undefined;
  period?: number | undefined;
  threshold?: number | undefined;
  datapointsToAlarm?: number | undefined;
  treatMissingData?: TreatMissingData | undefined;
  statistic?: MetricStatistic | undefined;
  metricName?: MetricName | undefined;
  state?: AlarmState | undefined;
  unit?: MetricUnit | undefined;
  contactProtocols?: ContactProtocol[] | undefined;
  notificationTriggers?: AlarmState[] | undefined;
  notificationEnabled?: boolean | undefined;
  tags?: Tag[] | undefined;
}
export type AlarmsList = Alarm[];
export interface GetAlarmsResult {
  alarms?: Alarm[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetAutoSnapshotsRequest {
  resourceName: string;
}
export type AutoSnapshotStatus = "Success" | "Failed" | "InProgress" | "NotFound" | (string & {});
export interface AttachedDisk {
  path?: string | undefined;
  sizeInGb?: number | undefined;
}
export type AttachedDiskList = AttachedDisk[];
export interface AutoSnapshotDetails {
  date?: string | undefined;
  createdAt?: Date | undefined;
  status?: AutoSnapshotStatus | undefined;
  fromAttachedDisks?: AttachedDisk[] | undefined;
}
export type AutoSnapshotDetailsList = AutoSnapshotDetails[];
export interface GetAutoSnapshotsResult {
  resourceName?: string | undefined;
  resourceType?: ResourceType | undefined;
  autoSnapshots?: AutoSnapshotDetails[] | undefined;
}
export type AppCategory = "LfR" | (string & {});
export interface GetBlueprintsRequest {
  includeInactive?: boolean | undefined;
  pageToken?: string | undefined;
  appCategory?: AppCategory | undefined;
}
export type BlueprintType = "os" | "app" | (string & {});
export type InstancePlatform = "LINUX_UNIX" | "WINDOWS" | (string & {});
export interface Blueprint {
  blueprintId?: string | undefined;
  name?: string | undefined;
  group?: string | undefined;
  type?: BlueprintType | undefined;
  description?: string | undefined;
  isActive?: boolean | undefined;
  minPower?: number | undefined;
  version?: string | undefined;
  versionCode?: string | undefined;
  productUrl?: string | undefined;
  licenseUrl?: string | undefined;
  platform?: InstancePlatform | undefined;
  appCategory?: AppCategory | undefined;
}
export type BlueprintList = Blueprint[];
export interface GetBlueprintsResult {
  blueprints?: Blueprint[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetBucketAccessKeysRequest {
  bucketName: string;
}
export type AccessKeyList = AccessKey[];
export interface GetBucketAccessKeysResult {
  accessKeys?: AccessKey[] | undefined;
}
export interface GetBucketBundlesRequest {
  includeInactive?: boolean | undefined;
}
export interface BucketBundle {
  bundleId?: string | undefined;
  name?: string | undefined;
  price?: number | undefined;
  storagePerMonthInGb?: number | undefined;
  transferPerMonthInGb?: number | undefined;
  isActive?: boolean | undefined;
}
export type BucketBundleList = BucketBundle[];
export interface GetBucketBundlesResult {
  bundles?: BucketBundle[] | undefined;
}
export type BucketMetricName = "BucketSizeBytes" | "NumberOfObjects" | (string & {});
export type MetricStatisticList = MetricStatistic[];
export interface GetBucketMetricDataRequest {
  bucketName: string;
  metricName: BucketMetricName;
  startTime: Date;
  endTime: Date;
  period: number;
  statistics: MetricStatistic[];
  unit: MetricUnit;
}
export interface MetricDatapoint {
  average?: number | undefined;
  maximum?: number | undefined;
  minimum?: number | undefined;
  sampleCount?: number | undefined;
  sum?: number | undefined;
  timestamp?: Date | undefined;
  unit?: MetricUnit | undefined;
}
export type MetricDatapointList = MetricDatapoint[];
export interface GetBucketMetricDataResult {
  metricName?: BucketMetricName | undefined;
  metricData?: MetricDatapoint[] | undefined;
}
export interface GetBucketsRequest {
  bucketName?: string | undefined;
  pageToken?: string | undefined;
  includeConnectedResources?: boolean | undefined;
  includeCors?: boolean | undefined;
}
export type BucketList = Bucket[];
export type AccountLevelBpaSyncStatus =
  | "InSync"
  | "Failed"
  | "NeverSynced"
  | "Defaulted"
  | (string & {});
export type BPAStatusMessage =
  | "DEFAULTED_FOR_SLR_MISSING"
  | "SYNC_ON_HOLD"
  | "DEFAULTED_FOR_SLR_MISSING_ON_HOLD"
  | "Unknown"
  | (string & {});
export interface AccountLevelBpaSync {
  status?: AccountLevelBpaSyncStatus | undefined;
  lastSyncedAt?: Date | undefined;
  message?: BPAStatusMessage | undefined;
  bpaImpactsLightsail?: boolean | undefined;
}
export interface GetBucketsResult {
  buckets?: Bucket[] | undefined;
  nextPageToken?: string | undefined;
  accountLevelBpaSync?: AccountLevelBpaSync | undefined;
}
export interface GetBundlesRequest {
  includeInactive?: boolean | undefined;
  pageToken?: string | undefined;
  appCategory?: AppCategory | undefined;
}
export type InstancePlatformList = InstancePlatform[];
export type AppCategoryList = AppCategory[];
export interface Bundle {
  price?: number | undefined;
  cpuCount?: number | undefined;
  diskSizeInGb?: number | undefined;
  bundleId?: string | undefined;
  instanceType?: string | undefined;
  isActive?: boolean | undefined;
  name?: string | undefined;
  power?: number | undefined;
  ramSizeInGb?: number | undefined;
  transferPerMonthInGb?: number | undefined;
  supportedPlatforms?: InstancePlatform[] | undefined;
  supportedAppCategories?: AppCategory[] | undefined;
  publicIpv4AddressCount?: number | undefined;
}
export type BundleList = Bundle[];
export interface GetBundlesResult {
  bundles?: Bundle[] | undefined;
  nextPageToken?: string | undefined;
}
export type CertificateStatusList = CertificateStatus[];
export type IncludeCertificateDetails = boolean;
export interface GetCertificatesRequest {
  certificateStatuses?: CertificateStatus[] | undefined;
  includeCertificateDetails?: boolean | undefined;
  certificateName?: string | undefined;
  pageToken?: string | undefined;
}
export type CertificateSummaryList = CertificateSummary[];
export interface GetCertificatesResult {
  certificates?: CertificateSummary[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetCloudFormationStackRecordsRequest {
  pageToken?: string | undefined;
}
export type RecordState = "Started" | "Succeeded" | "Failed" | (string & {});
export type CloudFormationStackRecordSourceType = "ExportSnapshotRecord" | (string & {});
export interface CloudFormationStackRecordSourceInfo {
  resourceType?: CloudFormationStackRecordSourceType | undefined;
  name?: string | undefined;
  arn?: string | undefined;
}
export type CloudFormationStackRecordSourceInfoList = CloudFormationStackRecordSourceInfo[];
export interface DestinationInfo {
  id?: string | undefined;
  service?: string | undefined;
}
export interface CloudFormationStackRecord {
  name?: string | undefined;
  arn?: string | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  resourceType?: ResourceType | undefined;
  state?: RecordState | undefined;
  sourceInfo?: CloudFormationStackRecordSourceInfo[] | undefined;
  destinationInfo?: DestinationInfo | undefined;
}
export type CloudFormationStackRecordList = CloudFormationStackRecord[];
export interface GetCloudFormationStackRecordsResult {
  cloudFormationStackRecords?: CloudFormationStackRecord[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetContactMethodsRequest {
  protocols?: ContactProtocol[] | undefined;
}
export type ContactMethodStatus = "PendingVerification" | "Valid" | "Invalid" | (string & {});
export interface ContactMethod {
  contactEndpoint?: string | undefined;
  status?: ContactMethodStatus | undefined;
  protocol?: ContactProtocol | undefined;
  name?: string | undefined;
  arn?: string | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  resourceType?: ResourceType | undefined;
  supportCode?: string | undefined;
  tags?: Tag[] | undefined;
}
export type ContactMethodsList = ContactMethod[];
export interface GetContactMethodsResult {
  contactMethods?: ContactMethod[] | undefined;
}
export interface GetContainerAPIMetadataRequest {}
export type ContainerServiceMetadataEntry = { [key: string]: string | undefined };
export type ContainerServiceMetadataEntryList = { [key: string]: string | undefined }[];
export interface GetContainerAPIMetadataResult {
  metadata?: { [key: string]: string | undefined }[] | undefined;
}
export interface GetContainerImagesRequest {
  serviceName: string;
}
export interface ContainerImage {
  image?: string | undefined;
  digest?: string | undefined;
  createdAt?: Date | undefined;
}
export type ContainerImageList = ContainerImage[];
export interface GetContainerImagesResult {
  containerImages?: ContainerImage[] | undefined;
}
export interface GetContainerLogRequest {
  serviceName: string;
  containerName: string;
  startTime?: Date | undefined;
  endTime?: Date | undefined;
  filterPattern?: string | undefined;
  pageToken?: string | undefined;
}
export interface ContainerServiceLogEvent {
  createdAt?: Date | undefined;
  message?: string | undefined;
}
export type ContainerServiceLogEventList = ContainerServiceLogEvent[];
export interface GetContainerLogResult {
  logEvents?: ContainerServiceLogEvent[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetContainerServiceDeploymentsRequest {
  serviceName: string;
}
export type ContainerServiceDeploymentList = ContainerServiceDeployment[];
export interface GetContainerServiceDeploymentsResult {
  deployments?: ContainerServiceDeployment[] | undefined;
}
export type ContainerServiceMetricName = "CPUUtilization" | "MemoryUtilization" | (string & {});
export interface GetContainerServiceMetricDataRequest {
  serviceName: string;
  metricName: ContainerServiceMetricName;
  startTime: Date;
  endTime: Date;
  period: number;
  statistics: MetricStatistic[];
}
export interface GetContainerServiceMetricDataResult {
  metricName?: ContainerServiceMetricName | undefined;
  metricData?: MetricDatapoint[] | undefined;
}
export interface GetContainerServicePowersRequest {}
export interface ContainerServicePower {
  powerId?: string | undefined;
  price?: number | undefined;
  cpuCount?: number | undefined;
  ramSizeInGb?: number | undefined;
  name?: string | undefined;
  isActive?: boolean | undefined;
}
export type ContainerServicePowerList = ContainerServicePower[];
export interface GetContainerServicePowersResult {
  powers?: ContainerServicePower[] | undefined;
}
export interface GetContainerServicesRequest {
  serviceName?: string | undefined;
}
export type ContainerServiceList = ContainerService[];
export interface ContainerServicesListResult {
  containerServices?: ContainerService[] | undefined;
}
export interface GetCostEstimateRequest {
  resourceName: string;
  startTime: Date;
  endTime: Date;
}
export type PricingUnit = "GB" | "Hrs" | "GB-Mo" | "Bundles" | "Queries" | (string & {});
export type Currency = "USD" | (string & {});
export interface TimePeriod {
  start?: Date | undefined;
  end?: Date | undefined;
}
export interface EstimateByTime {
  usageCost?: number | undefined;
  pricingUnit?: PricingUnit | undefined;
  unit?: number | undefined;
  currency?: Currency | undefined;
  timePeriod?: TimePeriod | undefined;
}
export type EstimatesByTime = EstimateByTime[];
export interface CostEstimate {
  usageType?: string | undefined;
  resultsByTime?: EstimateByTime[] | undefined;
}
export type CostEstimates = CostEstimate[];
export interface ResourceBudgetEstimate {
  resourceName?: string | undefined;
  resourceType?: ResourceType | undefined;
  costEstimates?: CostEstimate[] | undefined;
  startTime?: Date | undefined;
  endTime?: Date | undefined;
}
export type ResourcesBudgetEstimate = ResourceBudgetEstimate[];
export interface GetCostEstimateResult {
  resourcesBudgetEstimate?: ResourceBudgetEstimate[] | undefined;
}
export interface GetDiskRequest {
  diskName: string;
}
export interface AddOn {
  name?: string | undefined;
  status?: string | undefined;
  snapshotTimeOfDay?: string | undefined;
  nextSnapshotTimeOfDay?: string | undefined;
  threshold?: string | undefined;
  duration?: string | undefined;
}
export type AddOnList = AddOn[];
export type DiskState = "pending" | "error" | "available" | "in-use" | "unknown" | (string & {});
export type AutoMountStatus = "Failed" | "Pending" | "Mounted" | "NotMounted" | (string & {});
export interface Disk {
  name?: string | undefined;
  arn?: string | undefined;
  supportCode?: string | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  resourceType?: ResourceType | undefined;
  tags?: Tag[] | undefined;
  addOns?: AddOn[] | undefined;
  sizeInGb?: number | undefined;
  isSystemDisk?: boolean | undefined;
  iops?: number | undefined;
  path?: string | undefined;
  state?: DiskState | undefined;
  attachedTo?: string | undefined;
  isAttached?: boolean | undefined;
  attachmentState?: string | undefined;
  gbInUse?: number | undefined;
  autoMountStatus?: AutoMountStatus | undefined;
}
export interface GetDiskResult {
  disk?: Disk | undefined;
}
export interface GetDisksRequest {
  pageToken?: string | undefined;
}
export type DiskList = Disk[];
export interface GetDisksResult {
  disks?: Disk[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetDiskSnapshotRequest {
  diskSnapshotName: string;
}
export type DiskSnapshotState = "pending" | "completed" | "error" | "unknown" | (string & {});
export interface DiskSnapshot {
  name?: string | undefined;
  arn?: string | undefined;
  supportCode?: string | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  resourceType?: ResourceType | undefined;
  tags?: Tag[] | undefined;
  sizeInGb?: number | undefined;
  state?: DiskSnapshotState | undefined;
  progress?: string | undefined;
  fromDiskName?: string | undefined;
  fromDiskArn?: string | undefined;
  fromInstanceName?: string | undefined;
  fromInstanceArn?: string | undefined;
  isFromAutoSnapshot?: boolean | undefined;
  fullSnapshotSizeInBytes?: number | undefined;
}
export interface GetDiskSnapshotResult {
  diskSnapshot?: DiskSnapshot | undefined;
}
export interface GetDiskSnapshotsRequest {
  pageToken?: string | undefined;
}
export type DiskSnapshotList = DiskSnapshot[];
export interface GetDiskSnapshotsResult {
  diskSnapshots?: DiskSnapshot[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetDistributionBundlesRequest {}
export interface DistributionBundle {
  bundleId?: string | undefined;
  name?: string | undefined;
  price?: number | undefined;
  transferPerMonthInGb?: number | undefined;
  isActive?: boolean | undefined;
}
export type DistributionBundleList = DistributionBundle[];
export interface GetDistributionBundlesResult {
  bundles?: DistributionBundle[] | undefined;
}
export interface GetDistributionLatestCacheResetRequest {
  distributionName?: string | undefined;
}
export interface GetDistributionLatestCacheResetResult {
  status?: string | undefined;
  createTime?: Date | undefined;
}
export type DistributionMetricName =
  | "Requests"
  | "BytesDownloaded"
  | "BytesUploaded"
  | "TotalErrorRate"
  | "Http4xxErrorRate"
  | "Http5xxErrorRate"
  | "WafAllowedRequests"
  | "WafBlockedRequests"
  | (string & {});
export interface GetDistributionMetricDataRequest {
  distributionName: string;
  metricName: DistributionMetricName;
  startTime: Date;
  endTime: Date;
  period: number;
  unit: MetricUnit;
  statistics: MetricStatistic[];
}
export interface GetDistributionMetricDataResult {
  metricName?: DistributionMetricName | undefined;
  metricData?: MetricDatapoint[] | undefined;
}
export interface GetDistributionsRequest {
  distributionName?: string | undefined;
  pageToken?: string | undefined;
}
export type DistributionList = LightsailDistribution[];
export interface GetDistributionsResult {
  distributions?: LightsailDistribution[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetDomainRequest {
  domainName: string;
}
export type DomainEntryList = DomainEntry[];
export type NameServersUpdateStateCode =
  | "SUCCEEDED"
  | "PENDING"
  | "FAILED"
  | "STARTED"
  | (string & {});
export interface NameServersUpdateState {
  code?: NameServersUpdateStateCode | undefined;
  message?: string | undefined;
}
export type R53HostedZoneDeletionStateCode =
  | "SUCCEEDED"
  | "PENDING"
  | "FAILED"
  | "STARTED"
  | (string & {});
export interface R53HostedZoneDeletionState {
  code?: R53HostedZoneDeletionStateCode | undefined;
  message?: string | undefined;
}
export interface RegisteredDomainDelegationInfo {
  nameServersUpdateState?: NameServersUpdateState | undefined;
  r53HostedZoneDeletionState?: R53HostedZoneDeletionState | undefined;
}
export interface Domain {
  name?: string | undefined;
  arn?: string | undefined;
  supportCode?: string | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  resourceType?: ResourceType | undefined;
  tags?: Tag[] | undefined;
  domainEntries?: DomainEntry[] | undefined;
  registeredDomainDelegationInfo?: RegisteredDomainDelegationInfo | undefined;
}
export interface GetDomainResult {
  domain?: Domain | undefined;
}
export interface GetDomainsRequest {
  pageToken?: string | undefined;
}
export type DomainList = Domain[];
export interface GetDomainsResult {
  domains?: Domain[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetExportSnapshotRecordsRequest {
  pageToken?: string | undefined;
}
export type ExportSnapshotRecordSourceType = "InstanceSnapshot" | "DiskSnapshot" | (string & {});
export interface DiskInfo {
  name?: string | undefined;
  path?: string | undefined;
  sizeInGb?: number | undefined;
  isSystemDisk?: boolean | undefined;
}
export type DiskInfoList = DiskInfo[];
export interface InstanceSnapshotInfo {
  fromBundleId?: string | undefined;
  fromBlueprintId?: string | undefined;
  fromDiskInfo?: DiskInfo[] | undefined;
}
export interface DiskSnapshotInfo {
  sizeInGb?: number | undefined;
}
export interface ExportSnapshotRecordSourceInfo {
  resourceType?: ExportSnapshotRecordSourceType | undefined;
  createdAt?: Date | undefined;
  name?: string | undefined;
  arn?: string | undefined;
  fromResourceName?: string | undefined;
  fromResourceArn?: string | undefined;
  instanceSnapshotInfo?: InstanceSnapshotInfo | undefined;
  diskSnapshotInfo?: DiskSnapshotInfo | undefined;
}
export interface ExportSnapshotRecord {
  name?: string | undefined;
  arn?: string | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  resourceType?: ResourceType | undefined;
  state?: RecordState | undefined;
  sourceInfo?: ExportSnapshotRecordSourceInfo | undefined;
  destinationInfo?: DestinationInfo | undefined;
}
export type ExportSnapshotRecordList = ExportSnapshotRecord[];
export interface GetExportSnapshotRecordsResult {
  exportSnapshotRecords?: ExportSnapshotRecord[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetInstanceRequest {
  instanceName: string;
  includeHealthStatus?: boolean | undefined;
}
export type IpAddress = string;
export type Ipv6Address = string;
export type Ipv6AddressList = string[];
export interface InstanceHardware {
  cpuCount?: number | undefined;
  disks?: Disk[] | undefined;
  ramSizeInGb?: number | undefined;
}
export interface MonthlyTransfer {
  gbPerMonthAllocated?: number | undefined;
}
export type PortAccessType = "Public" | "Private" | (string & {});
export type AccessDirection = "inbound" | "outbound" | (string & {});
export interface InstancePortInfo {
  fromPort?: number | undefined;
  toPort?: number | undefined;
  protocol?: NetworkProtocol | undefined;
  accessFrom?: string | undefined;
  accessType?: PortAccessType | undefined;
  commonName?: string | undefined;
  accessDirection?: AccessDirection | undefined;
  cidrs?: string[] | undefined;
  ipv6Cidrs?: string[] | undefined;
  cidrListAliases?: string[] | undefined;
}
export type InstancePortInfoList = InstancePortInfo[];
export interface InstanceNetworking {
  monthlyTransfer?: MonthlyTransfer | undefined;
  ports?: InstancePortInfo[] | undefined;
}
export interface InstanceState {
  code?: number | undefined;
  name?: string | undefined;
}
export type InstanceMetadataState = "pending" | "applied" | (string & {});
export type HttpTokens = "optional" | "required" | (string & {});
export type HttpEndpoint = "disabled" | "enabled" | (string & {});
export type HttpProtocolIpv6 = "disabled" | "enabled" | (string & {});
export interface InstanceMetadataOptions {
  state?: InstanceMetadataState | undefined;
  httpTokens?: HttpTokens | undefined;
  httpEndpoint?: HttpEndpoint | undefined;
  httpPutResponseHopLimit?: number | undefined;
  httpProtocolIpv6?: HttpProtocolIpv6 | undefined;
}
export type InstanceHealthStatusValue =
  | "ok"
  | "impaired"
  | "initializing"
  | "insufficient-data"
  | "not-applicable"
  | (string & {});
export type InstanceHealthStatusDetailName = "reachability" | (string & {});
export type InstanceHealthStatusDetailValue =
  | "passed"
  | "failed"
  | "insufficient-data"
  | "initializing"
  | (string & {});
export interface InstanceHealthStatusDetail {
  name?: InstanceHealthStatusDetailName | undefined;
  status?: InstanceHealthStatusDetailValue | undefined;
  impairedSince?: Date | undefined;
}
export type InstanceHealthStatusDetailList = InstanceHealthStatusDetail[];
export interface InstanceHealthStatus {
  status?: InstanceHealthStatusValue | undefined;
  details?: InstanceHealthStatusDetail[] | undefined;
}
export interface Instance {
  name?: string | undefined;
  arn?: string | undefined;
  supportCode?: string | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  resourceType?: ResourceType | undefined;
  tags?: Tag[] | undefined;
  blueprintId?: string | undefined;
  blueprintName?: string | undefined;
  bundleId?: string | undefined;
  addOns?: AddOn[] | undefined;
  isStaticIp?: boolean | undefined;
  privateIpAddress?: string | undefined;
  publicIpAddress?: string | undefined;
  ipv6Addresses?: string[] | undefined;
  ipAddressType?: IpAddressType | undefined;
  hardware?: InstanceHardware | undefined;
  networking?: InstanceNetworking | undefined;
  state?: InstanceState | undefined;
  username?: string | undefined;
  sshKeyName?: string | undefined;
  metadataOptions?: InstanceMetadataOptions | undefined;
  instanceStatus?: InstanceHealthStatus | undefined;
  systemStatus?: InstanceHealthStatus | undefined;
}
export interface GetInstanceResult {
  instance?: Instance | undefined;
}
export type InstanceAccessProtocol = "ssh" | "rdp" | (string & {});
export interface GetInstanceAccessDetailsRequest {
  instanceName: string;
  protocol?: InstanceAccessProtocol | undefined;
}
export interface PasswordData {
  ciphertext?: redacted.Redacted<string> | undefined;
  keyPairName?: string | undefined;
}
export interface HostKeyAttributes {
  algorithm?: string | undefined;
  publicKey?: string | undefined;
  witnessedAt?: Date | undefined;
  fingerprintSHA1?: string | undefined;
  fingerprintSHA256?: string | undefined;
  notValidBefore?: Date | undefined;
  notValidAfter?: Date | undefined;
}
export type HostKeysList = HostKeyAttributes[];
export interface InstanceAccessDetails {
  certKey?: string | undefined;
  expiresAt?: Date | undefined;
  ipAddress?: string | undefined;
  ipv6Addresses?: string[] | undefined;
  password?: redacted.Redacted<string> | undefined;
  passwordData?: PasswordData | undefined;
  privateKey?: redacted.Redacted<string> | undefined;
  protocol?: InstanceAccessProtocol | undefined;
  instanceName?: string | undefined;
  username?: string | undefined;
  hostKeys?: HostKeyAttributes[] | undefined;
}
export interface GetInstanceAccessDetailsResult {
  accessDetails?: InstanceAccessDetails | undefined;
}
export type InstanceMetricName =
  | "CPUUtilization"
  | "NetworkIn"
  | "NetworkOut"
  | "StatusCheckFailed"
  | "StatusCheckFailed_Instance"
  | "StatusCheckFailed_System"
  | "BurstCapacityTime"
  | "BurstCapacityPercentage"
  | "MetadataNoToken"
  | "DiskReadOps"
  | "DiskWriteOps"
  | "DiskReadBytes"
  | "DiskWriteBytes"
  | "DiskTotalReadTime"
  | "DiskTotalWriteTime"
  | "DiskQueueLength"
  | (string & {});
export interface GetInstanceMetricDataRequest {
  instanceName: string;
  metricName: InstanceMetricName;
  period: number;
  startTime: Date;
  endTime: Date;
  unit: MetricUnit;
  statistics: MetricStatistic[];
}
export interface GetInstanceMetricDataResult {
  metricName?: InstanceMetricName | undefined;
  metricData?: MetricDatapoint[] | undefined;
}
export interface GetInstancePortStatesRequest {
  instanceName: string;
}
export type PortState = "open" | "closed" | (string & {});
export interface InstancePortState {
  fromPort?: number | undefined;
  toPort?: number | undefined;
  protocol?: NetworkProtocol | undefined;
  state?: PortState | undefined;
  cidrs?: string[] | undefined;
  ipv6Cidrs?: string[] | undefined;
  cidrListAliases?: string[] | undefined;
}
export type InstancePortStateList = InstancePortState[];
export interface GetInstancePortStatesResult {
  portStates?: InstancePortState[] | undefined;
}
export interface GetInstancesRequest {
  pageToken?: string | undefined;
  includeHealthStatus?: boolean | undefined;
}
export type InstanceList = Instance[];
export interface GetInstancesResult {
  instances?: Instance[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetInstanceSnapshotRequest {
  instanceSnapshotName: string;
}
export type InstanceSnapshotState = "pending" | "error" | "available" | (string & {});
export interface InstanceSnapshot {
  name?: string | undefined;
  arn?: string | undefined;
  supportCode?: string | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  resourceType?: ResourceType | undefined;
  tags?: Tag[] | undefined;
  state?: InstanceSnapshotState | undefined;
  progress?: string | undefined;
  fromAttachedDisks?: Disk[] | undefined;
  fromInstanceName?: string | undefined;
  fromInstanceArn?: string | undefined;
  fromBlueprintId?: string | undefined;
  fromBundleId?: string | undefined;
  isFromAutoSnapshot?: boolean | undefined;
  sizeInGb?: number | undefined;
  fullSnapshotSizeInBytes?: number | undefined;
}
export interface GetInstanceSnapshotResult {
  instanceSnapshot?: InstanceSnapshot | undefined;
}
export interface GetInstanceSnapshotsRequest {
  pageToken?: string | undefined;
}
export type InstanceSnapshotList = InstanceSnapshot[];
export interface GetInstanceSnapshotsResult {
  instanceSnapshots?: InstanceSnapshot[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetInstanceStateRequest {
  instanceName: string;
}
export interface GetInstanceStateResult {
  state?: InstanceState | undefined;
}
export interface GetKeyPairRequest {
  keyPairName: string;
}
export interface GetKeyPairResult {
  keyPair?: KeyPair | undefined;
}
export interface GetKeyPairsRequest {
  pageToken?: string | undefined;
  includeDefaultKeyPair?: boolean | undefined;
}
export type KeyPairList = KeyPair[];
export interface GetKeyPairsResult {
  keyPairs?: KeyPair[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetLoadBalancerRequest {
  loadBalancerName: string;
}
export type LoadBalancerState =
  | "active"
  | "provisioning"
  | "active_impaired"
  | "failed"
  | "unknown"
  | (string & {});
export type LoadBalancerProtocol = "HTTP_HTTPS" | "HTTP" | (string & {});
export type PortList = number[];
export type InstanceHealthState =
  | "initial"
  | "healthy"
  | "unhealthy"
  | "unused"
  | "draining"
  | "unavailable"
  | (string & {});
export type InstanceHealthReason =
  | "Lb.RegistrationInProgress"
  | "Lb.InitialHealthChecking"
  | "Lb.InternalError"
  | "Instance.ResponseCodeMismatch"
  | "Instance.Timeout"
  | "Instance.FailedHealthChecks"
  | "Instance.NotRegistered"
  | "Instance.NotInUse"
  | "Instance.DeregistrationInProgress"
  | "Instance.InvalidState"
  | "Instance.IpUnusable"
  | (string & {});
export interface InstanceHealthSummary {
  instanceName?: string | undefined;
  instanceHealth?: InstanceHealthState | undefined;
  instanceHealthReason?: InstanceHealthReason | undefined;
}
export type InstanceHealthSummaryList = InstanceHealthSummary[];
export interface LoadBalancerTlsCertificateSummary {
  name?: string | undefined;
  isAttached?: boolean | undefined;
}
export type LoadBalancerTlsCertificateSummaryList = LoadBalancerTlsCertificateSummary[];
export type LoadBalancerAttributeName =
  | "HealthCheckPath"
  | "SessionStickinessEnabled"
  | "SessionStickiness_LB_CookieDurationSeconds"
  | "HttpsRedirectionEnabled"
  | "TlsPolicyName"
  | (string & {});
export type LoadBalancerConfigurationOptions = {
  [key in LoadBalancerAttributeName]?: string | undefined;
};
export interface LoadBalancer {
  name?: string | undefined;
  arn?: string | undefined;
  supportCode?: string | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  resourceType?: ResourceType | undefined;
  tags?: Tag[] | undefined;
  dnsName?: string | undefined;
  state?: LoadBalancerState | undefined;
  protocol?: LoadBalancerProtocol | undefined;
  publicPorts?: number[] | undefined;
  healthCheckPath?: string | undefined;
  instancePort?: number | undefined;
  instanceHealthSummary?: InstanceHealthSummary[] | undefined;
  tlsCertificateSummaries?: LoadBalancerTlsCertificateSummary[] | undefined;
  configurationOptions?: { [key: string]: string | undefined } | undefined;
  ipAddressType?: IpAddressType | undefined;
  httpsRedirectionEnabled?: boolean | undefined;
  tlsPolicyName?: string | undefined;
}
export interface GetLoadBalancerResult {
  loadBalancer?: LoadBalancer | undefined;
}
export type LoadBalancerMetricName =
  | "ClientTLSNegotiationErrorCount"
  | "HealthyHostCount"
  | "UnhealthyHostCount"
  | "HTTPCode_LB_4XX_Count"
  | "HTTPCode_LB_5XX_Count"
  | "HTTPCode_Instance_2XX_Count"
  | "HTTPCode_Instance_3XX_Count"
  | "HTTPCode_Instance_4XX_Count"
  | "HTTPCode_Instance_5XX_Count"
  | "InstanceResponseTime"
  | "RejectedConnectionCount"
  | "RequestCount"
  | (string & {});
export interface GetLoadBalancerMetricDataRequest {
  loadBalancerName: string;
  metricName: LoadBalancerMetricName;
  period: number;
  startTime: Date;
  endTime: Date;
  unit: MetricUnit;
  statistics: MetricStatistic[];
}
export interface GetLoadBalancerMetricDataResult {
  metricName?: LoadBalancerMetricName | undefined;
  metricData?: MetricDatapoint[] | undefined;
}
export interface GetLoadBalancersRequest {
  pageToken?: string | undefined;
}
export type LoadBalancerList = LoadBalancer[];
export interface GetLoadBalancersResult {
  loadBalancers?: LoadBalancer[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetLoadBalancerTlsCertificatesRequest {
  loadBalancerName: string;
}
export type LoadBalancerTlsCertificateStatus =
  | "PENDING_VALIDATION"
  | "ISSUED"
  | "INACTIVE"
  | "EXPIRED"
  | "VALIDATION_TIMED_OUT"
  | "REVOKED"
  | "FAILED"
  | "UNKNOWN"
  | (string & {});
export type LoadBalancerTlsCertificateDomainStatus =
  | "PENDING_VALIDATION"
  | "FAILED"
  | "SUCCESS"
  | (string & {});
export type LoadBalancerTlsCertificateDnsRecordCreationStateCode =
  | "SUCCEEDED"
  | "STARTED"
  | "FAILED"
  | (string & {});
export interface LoadBalancerTlsCertificateDnsRecordCreationState {
  code?: LoadBalancerTlsCertificateDnsRecordCreationStateCode | undefined;
  message?: string | undefined;
}
export interface LoadBalancerTlsCertificateDomainValidationRecord {
  name?: string | undefined;
  type?: string | undefined;
  value?: string | undefined;
  validationStatus?: LoadBalancerTlsCertificateDomainStatus | undefined;
  domainName?: string | undefined;
  dnsRecordCreationState?: LoadBalancerTlsCertificateDnsRecordCreationState | undefined;
}
export type LoadBalancerTlsCertificateDomainValidationRecordList =
  LoadBalancerTlsCertificateDomainValidationRecord[];
export type LoadBalancerTlsCertificateFailureReason =
  | "NO_AVAILABLE_CONTACTS"
  | "ADDITIONAL_VERIFICATION_REQUIRED"
  | "DOMAIN_NOT_ALLOWED"
  | "INVALID_PUBLIC_DOMAIN"
  | "OTHER"
  | (string & {});
export type LoadBalancerTlsCertificateRenewalStatus =
  | "PENDING_AUTO_RENEWAL"
  | "PENDING_VALIDATION"
  | "SUCCESS"
  | "FAILED"
  | (string & {});
export interface LoadBalancerTlsCertificateDomainValidationOption {
  domainName?: string | undefined;
  validationStatus?: LoadBalancerTlsCertificateDomainStatus | undefined;
}
export type LoadBalancerTlsCertificateDomainValidationOptionList =
  LoadBalancerTlsCertificateDomainValidationOption[];
export interface LoadBalancerTlsCertificateRenewalSummary {
  renewalStatus?: LoadBalancerTlsCertificateRenewalStatus | undefined;
  domainValidationOptions?: LoadBalancerTlsCertificateDomainValidationOption[] | undefined;
}
export type LoadBalancerTlsCertificateRevocationReason =
  | "UNSPECIFIED"
  | "KEY_COMPROMISE"
  | "CA_COMPROMISE"
  | "AFFILIATION_CHANGED"
  | "SUPERCEDED"
  | "CESSATION_OF_OPERATION"
  | "CERTIFICATE_HOLD"
  | "REMOVE_FROM_CRL"
  | "PRIVILEGE_WITHDRAWN"
  | "A_A_COMPROMISE"
  | (string & {});
export interface LoadBalancerTlsCertificate {
  name?: string | undefined;
  arn?: string | undefined;
  supportCode?: string | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  resourceType?: ResourceType | undefined;
  tags?: Tag[] | undefined;
  loadBalancerName?: string | undefined;
  isAttached?: boolean | undefined;
  status?: LoadBalancerTlsCertificateStatus | undefined;
  domainName?: string | undefined;
  domainValidationRecords?: LoadBalancerTlsCertificateDomainValidationRecord[] | undefined;
  failureReason?: LoadBalancerTlsCertificateFailureReason | undefined;
  issuedAt?: Date | undefined;
  issuer?: string | undefined;
  keyAlgorithm?: string | undefined;
  notAfter?: Date | undefined;
  notBefore?: Date | undefined;
  renewalSummary?: LoadBalancerTlsCertificateRenewalSummary | undefined;
  revocationReason?: LoadBalancerTlsCertificateRevocationReason | undefined;
  revokedAt?: Date | undefined;
  serial?: string | undefined;
  signatureAlgorithm?: string | undefined;
  subject?: string | undefined;
  subjectAlternativeNames?: string[] | undefined;
}
export type LoadBalancerTlsCertificateList = LoadBalancerTlsCertificate[];
export interface GetLoadBalancerTlsCertificatesResult {
  tlsCertificates?: LoadBalancerTlsCertificate[] | undefined;
}
export interface GetLoadBalancerTlsPoliciesRequest {
  pageToken?: string | undefined;
}
export interface LoadBalancerTlsPolicy {
  name?: string | undefined;
  isDefault?: boolean | undefined;
  description?: string | undefined;
  protocols?: string[] | undefined;
  ciphers?: string[] | undefined;
}
export type LoadBalancerTlsPolicyList = LoadBalancerTlsPolicy[];
export interface GetLoadBalancerTlsPoliciesResult {
  tlsPolicies?: LoadBalancerTlsPolicy[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetOperationRequest {
  operationId: string;
}
export interface GetOperationResult {
  operation?: Operation | undefined;
}
export interface GetOperationsRequest {
  pageToken?: string | undefined;
}
export interface GetOperationsResult {
  operations?: Operation[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetOperationsForResourceRequest {
  resourceName: string;
  pageToken?: string | undefined;
}
export interface GetOperationsForResourceResult {
  operations?: Operation[] | undefined;
  nextPageCount?: string | undefined;
  nextPageToken?: string | undefined;
}
export interface GetProfileRequest {}
export type ProfileType = "Lightsailor" | "LightsailPartner" | (string & {});
export type TierName = "Essential" | "Growth" | "Accelerate" | "Premier" | (string & {});
export type PartnerStatus = "Active" | "Suspended" | (string & {});
export interface PartnerInfo {
  enrolledAt: Date;
  tierName?: TierName | undefined;
  status: PartnerStatus;
}
export interface GetProfileResult {
  profileType: ProfileType;
  partner?: PartnerInfo | undefined;
}
export interface GetRegionsRequest {
  includeAvailabilityZones?: boolean | undefined;
  includeRelationalDatabaseAvailabilityZones?: boolean | undefined;
}
export interface AvailabilityZone {
  zoneName?: string | undefined;
  state?: string | undefined;
}
export type AvailabilityZoneList = AvailabilityZone[];
export interface Region {
  continentCode?: string | undefined;
  description?: string | undefined;
  displayName?: string | undefined;
  name?: RegionName | undefined;
  availabilityZones?: AvailabilityZone[] | undefined;
  relationalDatabaseAvailabilityZones?: AvailabilityZone[] | undefined;
}
const Region = /*@__PURE__*/ __L.at(__c184, 2) as any as S.Schema<Region>;
export type RegionList = Region[];
export interface GetRegionsResult {
  regions?: Region[] | undefined;
}
export interface GetRelationalDatabaseRequest {
  relationalDatabaseName: string;
}
export interface RelationalDatabaseHardware {
  cpuCount?: number | undefined;
  diskSizeInGb?: number | undefined;
  ramSizeInGb?: number | undefined;
}
export interface PendingModifiedRelationalDatabaseValues {
  masterUserPassword?: redacted.Redacted<string> | undefined;
  engineVersion?: string | undefined;
  backupRetentionEnabled?: boolean | undefined;
}
export interface RelationalDatabaseEndpoint {
  port?: number | undefined;
  address?: string | undefined;
}
export interface PendingMaintenanceAction {
  action?: string | undefined;
  description?: string | undefined;
  currentApplyDate?: Date | undefined;
}
export type PendingMaintenanceActionList = PendingMaintenanceAction[];
export interface RelationalDatabase {
  name?: string | undefined;
  arn?: string | undefined;
  supportCode?: string | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  resourceType?: ResourceType | undefined;
  tags?: Tag[] | undefined;
  relationalDatabaseBlueprintId?: string | undefined;
  relationalDatabaseBundleId?: string | undefined;
  masterDatabaseName?: string | undefined;
  hardware?: RelationalDatabaseHardware | undefined;
  state?: string | undefined;
  secondaryAvailabilityZone?: string | undefined;
  backupRetentionEnabled?: boolean | undefined;
  pendingModifiedValues?: PendingModifiedRelationalDatabaseValues | undefined;
  engine?: string | undefined;
  engineVersion?: string | undefined;
  latestRestorableTime?: Date | undefined;
  masterUsername?: string | undefined;
  parameterApplyStatus?: string | undefined;
  preferredBackupWindow?: string | undefined;
  preferredMaintenanceWindow?: string | undefined;
  publiclyAccessible?: boolean | undefined;
  masterEndpoint?: RelationalDatabaseEndpoint | undefined;
  pendingMaintenanceActions?: PendingMaintenanceAction[] | undefined;
  caCertificateIdentifier?: string | undefined;
}
export interface GetRelationalDatabaseResult {
  relationalDatabase?: RelationalDatabase | undefined;
}
export interface GetRelationalDatabaseBlueprintsRequest {
  pageToken?: string | undefined;
}
export type RelationalDatabaseEngine = "mysql" | (string & {});
export interface RelationalDatabaseBlueprint {
  blueprintId?: string | undefined;
  engine?: RelationalDatabaseEngine | undefined;
  engineVersion?: string | undefined;
  engineDescription?: string | undefined;
  engineVersionDescription?: string | undefined;
  isEngineDefault?: boolean | undefined;
}
export type RelationalDatabaseBlueprintList = RelationalDatabaseBlueprint[];
export interface GetRelationalDatabaseBlueprintsResult {
  blueprints?: RelationalDatabaseBlueprint[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetRelationalDatabaseBundlesRequest {
  pageToken?: string | undefined;
  includeInactive?: boolean | undefined;
}
export interface RelationalDatabaseBundle {
  bundleId?: string | undefined;
  name?: string | undefined;
  price?: number | undefined;
  ramSizeInGb?: number | undefined;
  diskSizeInGb?: number | undefined;
  transferPerMonthInGb?: number | undefined;
  cpuCount?: number | undefined;
  isEncrypted?: boolean | undefined;
  isActive?: boolean | undefined;
}
export type RelationalDatabaseBundleList = RelationalDatabaseBundle[];
export interface GetRelationalDatabaseBundlesResult {
  bundles?: RelationalDatabaseBundle[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetRelationalDatabaseEventsRequest {
  relationalDatabaseName: string;
  durationInMinutes?: number | undefined;
  pageToken?: string | undefined;
}
export interface RelationalDatabaseEvent {
  resource?: string | undefined;
  createdAt?: Date | undefined;
  message?: string | undefined;
  eventCategories?: string[] | undefined;
}
export type RelationalDatabaseEventList = RelationalDatabaseEvent[];
export interface GetRelationalDatabaseEventsResult {
  relationalDatabaseEvents?: RelationalDatabaseEvent[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetRelationalDatabaseLogEventsRequest {
  relationalDatabaseName: string;
  logStreamName: string;
  startTime?: Date | undefined;
  endTime?: Date | undefined;
  startFromHead?: boolean | undefined;
  pageToken?: string | undefined;
}
export interface LogEvent {
  createdAt?: Date | undefined;
  message?: string | undefined;
}
export type LogEventList = LogEvent[];
export interface GetRelationalDatabaseLogEventsResult {
  resourceLogEvents?: LogEvent[] | undefined;
  nextBackwardToken?: string | undefined;
  nextForwardToken?: string | undefined;
}
export interface GetRelationalDatabaseLogStreamsRequest {
  relationalDatabaseName: string;
}
export interface GetRelationalDatabaseLogStreamsResult {
  logStreams?: string[] | undefined;
}
export type RelationalDatabasePasswordVersion = "CURRENT" | "PREVIOUS" | "PENDING" | (string & {});
export interface GetRelationalDatabaseMasterUserPasswordRequest {
  relationalDatabaseName: string;
  passwordVersion?: RelationalDatabasePasswordVersion | undefined;
}
export interface GetRelationalDatabaseMasterUserPasswordResult {
  masterUserPassword?: redacted.Redacted<string> | undefined;
  createdAt?: Date | undefined;
}
export type RelationalDatabaseMetricName =
  | "CPUUtilization"
  | "DatabaseConnections"
  | "DiskQueueDepth"
  | "FreeStorageSpace"
  | "NetworkReceiveThroughput"
  | "NetworkTransmitThroughput"
  | "FreeableMemory"
  | "SwapUsage"
  | (string & {});
export interface GetRelationalDatabaseMetricDataRequest {
  relationalDatabaseName: string;
  metricName: RelationalDatabaseMetricName;
  period: number;
  startTime: Date;
  endTime: Date;
  unit: MetricUnit;
  statistics: MetricStatistic[];
}
export interface GetRelationalDatabaseMetricDataResult {
  metricName?: RelationalDatabaseMetricName | undefined;
  metricData?: MetricDatapoint[] | undefined;
}
export interface GetRelationalDatabaseParametersRequest {
  relationalDatabaseName: string;
  pageToken?: string | undefined;
}
export interface RelationalDatabaseParameter {
  allowedValues?: string | undefined;
  applyMethod?: string | undefined;
  applyType?: string | undefined;
  dataType?: string | undefined;
  description?: string | undefined;
  isModifiable?: boolean | undefined;
  parameterName?: string | undefined;
  parameterValue?: string | undefined;
}
export type RelationalDatabaseParameterList = RelationalDatabaseParameter[];
export interface GetRelationalDatabaseParametersResult {
  parameters?: RelationalDatabaseParameter[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetRelationalDatabasesRequest {
  pageToken?: string | undefined;
}
export type RelationalDatabaseList = RelationalDatabase[];
export interface GetRelationalDatabasesResult {
  relationalDatabases?: RelationalDatabase[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetRelationalDatabaseSnapshotRequest {
  relationalDatabaseSnapshotName: string;
}
export interface RelationalDatabaseSnapshot {
  name?: string | undefined;
  arn?: string | undefined;
  supportCode?: string | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  resourceType?: ResourceType | undefined;
  tags?: Tag[] | undefined;
  engine?: string | undefined;
  engineVersion?: string | undefined;
  sizeInGb?: number | undefined;
  state?: string | undefined;
  fromRelationalDatabaseName?: string | undefined;
  fromRelationalDatabaseArn?: string | undefined;
  fromRelationalDatabaseBundleId?: string | undefined;
  fromRelationalDatabaseBlueprintId?: string | undefined;
}
export interface GetRelationalDatabaseSnapshotResult {
  relationalDatabaseSnapshot?: RelationalDatabaseSnapshot | undefined;
}
export interface GetRelationalDatabaseSnapshotsRequest {
  pageToken?: string | undefined;
}
export type RelationalDatabaseSnapshotList = RelationalDatabaseSnapshot[];
export interface GetRelationalDatabaseSnapshotsResult {
  relationalDatabaseSnapshots?: RelationalDatabaseSnapshot[] | undefined;
  nextPageToken?: string | undefined;
}
export type SetupHistoryPageToken = string;
export interface GetSetupHistoryRequest {
  resourceName: string;
  pageToken?: string | undefined;
}
export type SetupDomainName = string;
export type SetupDomainNameList = string[];
export type CertificateProvider = "LetsEncrypt" | (string & {});
export interface SetupRequest {
  instanceName?: string | undefined;
  domainNames?: string[] | undefined;
  certificateProvider?: CertificateProvider | undefined;
}
export interface SetupHistoryResource {
  name?: string | undefined;
  arn?: string | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  resourceType?: ResourceType | undefined;
}
export type SetupStatus = "succeeded" | "failed" | "inProgress" | (string & {});
export interface SetupExecutionDetails {
  command?: string | undefined;
  dateTime?: Date | undefined;
  name?: string | undefined;
  status?: SetupStatus | undefined;
  standardError?: string | undefined;
  standardOutput?: string | undefined;
  version?: string | undefined;
}
export type SetupExecutionDetailsList = SetupExecutionDetails[];
export interface SetupHistory {
  operationId?: string | undefined;
  request?: SetupRequest | undefined;
  resource?: SetupHistoryResource | undefined;
  executionDetails?: SetupExecutionDetails[] | undefined;
  status?: SetupStatus | undefined;
}
export type SetupHistoryList = SetupHistory[];
export interface GetSetupHistoryResult {
  setupHistory?: SetupHistory[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetStaticIpRequest {
  staticIpName: string;
}
export interface StaticIp {
  name?: string | undefined;
  arn?: string | undefined;
  supportCode?: string | undefined;
  createdAt?: Date | undefined;
  location?: ResourceLocation | undefined;
  resourceType?: ResourceType | undefined;
  ipAddress?: string | undefined;
  attachedTo?: string | undefined;
  isAttached?: boolean | undefined;
}
export interface GetStaticIpResult {
  staticIp?: StaticIp | undefined;
}
export interface GetStaticIpsRequest {
  pageToken?: string | undefined;
}
export type StaticIpList = StaticIp[];
export interface GetStaticIpsResult {
  staticIps?: StaticIp[] | undefined;
  nextPageToken?: string | undefined;
}
export interface GetSubdomainsRequest {
  subdomainName?: string | undefined;
  pageToken?: string | undefined;
}
export interface GetSubdomainsResult {
  subdomains?: Subdomain[] | undefined;
  nextPageToken?: string | undefined;
}
export interface ImportKeyPairRequest {
  keyPairName: string;
  publicKeyBase64: string;
}
export interface ImportKeyPairResult {
  operation?: Operation | undefined;
}
export interface IsVpcPeeredRequest {}
export interface IsVpcPeeredResult {
  isPeered?: boolean | undefined;
}
export interface OpenInstancePublicPortsRequest {
  portInfo: PortInfo;
  instanceName: string;
}
export interface OpenInstancePublicPortsResult {
  operation?: Operation | undefined;
}
export interface PeerVpcRequest {}
export interface PeerVpcResult {
  operation?: Operation | undefined;
}
export interface PutAlarmRequest {
  alarmName: string;
  metricName: MetricName;
  monitoredResourceName: string;
  comparisonOperator: ComparisonOperator;
  threshold: number;
  evaluationPeriods: number;
  datapointsToAlarm?: number | undefined;
  treatMissingData?: TreatMissingData | undefined;
  contactProtocols?: ContactProtocol[] | undefined;
  notificationTriggers?: AlarmState[] | undefined;
  notificationEnabled?: boolean | undefined;
  tags?: Tag[] | undefined;
}
export interface PutAlarmResult {
  operations?: Operation[] | undefined;
}
export type PortInfoList = PortInfo[];
export interface PutInstancePublicPortsRequest {
  portInfos: PortInfo[];
  instanceName: string;
}
export interface PutInstancePublicPortsResult {
  operation?: Operation | undefined;
}
export interface RebootInstanceRequest {
  instanceName: string;
}
export interface RebootInstanceResult {
  operations?: Operation[] | undefined;
}
export interface RebootRelationalDatabaseRequest {
  relationalDatabaseName: string;
}
export interface RebootRelationalDatabaseResult {
  operations?: Operation[] | undefined;
}
export type ContainerLabel = string;
export interface RegisterContainerImageRequest {
  serviceName: string;
  label: string;
  digest: string;
}
export interface RegisterContainerImageResult {
  containerImage?: ContainerImage | undefined;
}
export interface ReleaseStaticIpRequest {
  staticIpName: string;
}
export interface ReleaseStaticIpResult {
  operations?: Operation[] | undefined;
}
export interface ResetDistributionCacheRequest {
  distributionName?: string | undefined;
}
export interface ResetDistributionCacheResult {
  status?: string | undefined;
  createTime?: Date | undefined;
  operation?: Operation | undefined;
}
export type ContactMethodVerificationProtocol = "Email" | (string & {});
export interface SendContactMethodVerificationRequest {
  protocol: ContactMethodVerificationProtocol;
}
export interface SendContactMethodVerificationResult {
  operations?: Operation[] | undefined;
}
export interface SetIpAddressTypeRequest {
  resourceType: ResourceType;
  resourceName: string;
  ipAddressType: IpAddressType;
  acceptBundleUpdate?: boolean | undefined;
}
export interface SetIpAddressTypeResult {
  operations?: Operation[] | undefined;
}
export type ResourceBucketAccess = "allow" | "deny" | (string & {});
export interface SetResourceAccessForBucketRequest {
  resourceName: string;
  bucketName: string;
  access: ResourceBucketAccess;
}
export interface SetResourceAccessForBucketResult {
  operations?: Operation[] | undefined;
}
export type EmailAddress = redacted.Redacted<string>;
export interface SetupInstanceHttpsRequest {
  instanceName: string;
  emailAddress: redacted.Redacted<string>;
  domainNames: string[];
  certificateProvider: CertificateProvider;
}
export interface SetupInstanceHttpsResult {
  operations?: Operation[] | undefined;
}
export interface StartGUISessionRequest {
  resourceName: string;
}
export interface StartGUISessionResult {
  operations?: Operation[] | undefined;
}
export interface InstanceAttributeUpdates {
  bundleId?: string | undefined;
}
export interface StartInstanceRequest {
  instanceName: string;
  attributeUpdates?: InstanceAttributeUpdates | undefined;
}
export interface StartInstanceResult {
  operations?: Operation[] | undefined;
}
export interface StartRelationalDatabaseRequest {
  relationalDatabaseName: string;
}
export interface StartRelationalDatabaseResult {
  operations?: Operation[] | undefined;
}
export interface StopGUISessionRequest {
  resourceName: string;
}
export interface StopGUISessionResult {
  operations?: Operation[] | undefined;
}
export interface StopInstanceRequest {
  instanceName: string;
  force?: boolean | undefined;
}
export interface StopInstanceResult {
  operations?: Operation[] | undefined;
}
export interface StopRelationalDatabaseRequest {
  relationalDatabaseName: string;
  relationalDatabaseSnapshotName?: string | undefined;
}
export interface StopRelationalDatabaseResult {
  operations?: Operation[] | undefined;
}
export interface TagResourceRequest {
  resourceName: string;
  resourceArn?: string | undefined;
  tags: Tag[];
}
export interface TagResourceResult {
  operations?: Operation[] | undefined;
}
export interface TestAlarmRequest {
  alarmName: string;
  state: AlarmState;
}
export interface TestAlarmResult {
  operations?: Operation[] | undefined;
}
export interface UnpeerVpcRequest {}
export interface UnpeerVpcResult {
  operation?: Operation | undefined;
}
export type TagKeyList = string[];
export interface UntagResourceRequest {
  resourceName: string;
  resourceArn?: string | undefined;
  tagKeys: string[];
}
export interface UntagResourceResult {
  operations?: Operation[] | undefined;
}
export interface UpdateBucketRequest {
  bucketName: string;
  accessRules?: AccessRules | undefined;
  versioning?: string | undefined;
  readonlyAccessAccounts?: string[] | undefined;
  accessLogConfig?: BucketAccessLogConfig | undefined;
  cors?: BucketCorsConfig | undefined;
}
export interface UpdateBucketResult {
  bucket?: Bucket | undefined;
  operations?: Operation[] | undefined;
}
export interface UpdateBucketBundleRequest {
  bucketName: string;
  bundleId: string;
}
export interface UpdateBucketBundleResult {
  operations?: Operation[] | undefined;
}
export interface UpdateContainerServiceRequest {
  serviceName: string;
  power?: ContainerServicePowerName | undefined;
  scale?: number | undefined;
  isDisabled?: boolean | undefined;
  publicDomainNames?: { [key: string]: string[] | undefined } | undefined;
  privateRegistryAccess?: PrivateRegistryAccessRequest | undefined;
}
export interface UpdateContainerServiceResult {
  containerService?: ContainerService | undefined;
}
export interface UpdateDistributionRequest {
  distributionName: string;
  origin?: InputOrigin | undefined;
  defaultCacheBehavior?: CacheBehavior | undefined;
  cacheBehaviorSettings?: CacheSettings | undefined;
  cacheBehaviors?: CacheBehaviorPerPath[] | undefined;
  isEnabled?: boolean | undefined;
  viewerMinimumTlsProtocolVersion?: ViewerMinimumTlsProtocolVersionEnum | undefined;
  certificateName?: string | undefined;
  useDefaultCertificate?: boolean | undefined;
  enablePrivateOriginAccess?: boolean | undefined;
  defaultRootObject?: string | undefined;
  customErrorResponses?: DistributionCustomErrorResponse[] | undefined;
  enableWaf?: boolean | undefined;
  wafRules?: WafRule[] | undefined;
}
export interface UpdateDistributionResult {
  operation?: Operation | undefined;
}
export interface UpdateDistributionBundleRequest {
  distributionName?: string | undefined;
  bundleId?: string | undefined;
}
export interface UpdateDistributionBundleResult {
  operation?: Operation | undefined;
}
export interface UpdateDomainEntryRequest {
  domainName: string;
  domainEntry: DomainEntry;
}
export interface UpdateDomainEntryResult {
  operations?: Operation[] | undefined;
}
export interface UpdateInstanceMetadataOptionsRequest {
  instanceName: string;
  httpTokens?: HttpTokens | undefined;
  httpEndpoint?: HttpEndpoint | undefined;
  httpPutResponseHopLimit?: number | undefined;
  httpProtocolIpv6?: HttpProtocolIpv6 | undefined;
}
export interface UpdateInstanceMetadataOptionsResult {
  operation?: Operation | undefined;
}
export interface UpdateLoadBalancerAttributeRequest {
  loadBalancerName: string;
  attributeName: LoadBalancerAttributeName;
  attributeValue: string;
}
export interface UpdateLoadBalancerAttributeResult {
  operations?: Operation[] | undefined;
}
export interface UpdateRelationalDatabaseRequest {
  relationalDatabaseName: string;
  masterUserPassword?: redacted.Redacted<string> | undefined;
  rotateMasterUserPassword?: boolean | undefined;
  preferredBackupWindow?: string | undefined;
  preferredMaintenanceWindow?: string | undefined;
  enableBackupRetention?: boolean | undefined;
  disableBackupRetention?: boolean | undefined;
  publiclyAccessible?: boolean | undefined;
  applyImmediately?: boolean | undefined;
  caCertificateIdentifier?: string | undefined;
  relationalDatabaseBlueprintId?: string | undefined;
}
export interface UpdateRelationalDatabaseResult {
  operations?: Operation[] | undefined;
}
export interface UpdateRelationalDatabaseParametersRequest {
  relationalDatabaseName: string;
  parameters: RelationalDatabaseParameter[];
}
export interface UpdateRelationalDatabaseParametersResult {
  operations?: Operation[] | undefined;
}
export type SubdomainAssociationAction = "ASSOCIATE" | "DISASSOCIATE" | "TRANSFER" | (string & {});
export interface UpdateSubdomainAssociationRequest {
  subdomainName: string;
  action: SubdomainAssociationAction;
  targetResourceArn?: string | undefined;
}
export interface UpdateSubdomainAssociationResult {
  subdomain?: Subdomain | undefined;
  operation?: Operation | undefined;
}
export type AllocateStaticIpError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Allocates a static IP address.
 */
export const allocateStaticIp: API.OperationMethod<
  AllocateStaticIpRequest & RegionInput,
  AllocateStaticIpResult,
  AllocateStaticIpError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2896, __c181, 0) as any as S.Schema<AllocateStaticIpRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<AllocateStaticIpResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AllocateStaticIp",
  telemetry: TELEMETRY,
  span: "AllocateStaticIp",
}));

export type AttachCertificateToDistributionError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Attaches an SSL/TLS certificate to your Amazon Lightsail content delivery network (CDN)
 * distribution.
 *
 * After the certificate is attached, your distribution accepts HTTPS traffic for all of the
 * domains that are associated with the certificate.
 *
 * Use the `CreateCertificate` action to create a certificate that you can attach
 * to your distribution.
 *
 * Only certificates created in the `us-east-1`
 * Amazon Web Services Region can be attached to Lightsail distributions. Lightsail
 * distributions are global resources that can reference an origin in any Amazon Web Services
 * Region, and distribute its content globally. However, all distributions are located in the
 * `us-east-1` Region.
 */
export const attachCertificateToDistribution: API.OperationMethod<
  AttachCertificateToDistributionRequest & RegionInput,
  AttachCertificateToDistributionResult,
  AttachCertificateToDistributionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3200, __c200, 0) as any as S.Schema<AttachCertificateToDistributionRequest>,
  output: __S(3216, __c201, 0) as any as S.Schema<AttachCertificateToDistributionResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AttachCertificateToDistribution",
  telemetry: TELEMETRY,
  span: "AttachCertificateToDistribution",
}));

export type AttachDiskError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Attaches a block storage disk to a running or stopped Lightsail instance and exposes it
 * to the instance with the specified disk name.
 *
 * The `attach disk` operation supports tag-based access control via resource tags
 * applied to the resource identified by `disk name`. For more information, see the
 * Amazon Lightsail Developer Guide.
 */
export const attachDisk: API.OperationMethod<
  AttachDiskRequest & RegionInput,
  AttachDiskResult,
  AttachDiskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<AttachDiskRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<AttachDiskResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AttachDisk",
  telemetry: TELEMETRY,
  span: "AttachDisk",
}));

export type AttachInstancesToLoadBalancerError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Attaches one or more Lightsail instances to a load balancer.
 *
 * After some time, the instances are attached to the load balancer and the health check
 * status is available.
 *
 * The `attach instances to load balancer` operation supports tag-based access
 * control via resource tags applied to the resource identified by load balancer
 * name. For more information, see the Lightsail Developer Guide.
 */
export const attachInstancesToLoadBalancer: API.OperationMethod<
  AttachInstancesToLoadBalancerRequest & RegionInput,
  AttachInstancesToLoadBalancerResult,
  AttachInstancesToLoadBalancerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(240, __c15, 0) as any as S.Schema<AttachInstancesToLoadBalancerRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<AttachInstancesToLoadBalancerResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AttachInstancesToLoadBalancer",
  telemetry: TELEMETRY,
  span: "AttachInstancesToLoadBalancer",
}));

export type AttachLoadBalancerTlsCertificateError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Attaches a Transport Layer Security (TLS) certificate to your load balancer. TLS is just
 * an updated, more secure version of Secure Socket Layer (SSL).
 *
 * Once you create and validate your certificate, you can attach it to your load balancer.
 * You can also use this API to rotate the certificates on your account. Use the
 * `AttachLoadBalancerTlsCertificate` action with the non-attached certificate, and
 * it will replace the existing one and become the attached certificate.
 *
 * The `AttachLoadBalancerTlsCertificate` operation supports tag-based access
 * control via resource tags applied to the resource identified by load balancer
 * name. For more information, see the Amazon Lightsail Developer Guide.
 */
export const attachLoadBalancerTlsCertificate: API.OperationMethod<
  AttachLoadBalancerTlsCertificateRequest & RegionInput,
  AttachLoadBalancerTlsCertificateResult,
  AttachLoadBalancerTlsCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c28, 0) as any as S.Schema<AttachLoadBalancerTlsCertificateRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<AttachLoadBalancerTlsCertificateResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AttachLoadBalancerTlsCertificate",
  telemetry: TELEMETRY,
  span: "AttachLoadBalancerTlsCertificate",
}));

export type AttachStaticIpError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Attaches a static IP address to a specific Amazon Lightsail instance.
 */
export const attachStaticIp: API.OperationMethod<
  AttachStaticIpRequest & RegionInput,
  AttachStaticIpResult,
  AttachStaticIpError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(640, __c40, 0) as any as S.Schema<AttachStaticIpRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<AttachStaticIpResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AttachStaticIp",
  telemetry: TELEMETRY,
  span: "AttachStaticIp",
}));

export type CheckSubdomainAvailabilityError =
  | AccessDeniedException
  | InvalidInputException
  | OperationFailureException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Checks whether a Lightsail subdomain is available to create. Optionally, reserves the
 * subdomain for your account for 15 minutes.
 *
 * If you don't reserve the subdomain, another account can create it before you do.
 */
export const checkSubdomainAvailability: API.OperationMethod<
  CheckSubdomainAvailabilityRequest & RegionInput,
  CheckSubdomainAvailabilityResult,
  CheckSubdomainAvailabilityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(864, __c54, 0) as any as S.Schema<CheckSubdomainAvailabilityRequest>,
  output: __S(865, __c54, 1) as any as S.Schema<CheckSubdomainAvailabilityResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    OperationFailureException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CheckSubdomainAvailability",
  telemetry: TELEMETRY,
  span: "CheckSubdomainAvailability",
}));

export type CloseInstancePublicPortsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Closes ports for a specific Amazon Lightsail instance.
 *
 * The `CloseInstancePublicPorts` action supports tag-based access control via
 * resource tags applied to the resource identified by `instanceName`. For more
 * information, see the Amazon Lightsail Developer Guide.
 */
export const closeInstancePublicPorts: API.OperationMethod<
  CloseInstancePublicPortsRequest & RegionInput,
  CloseInstancePublicPortsResult,
  CloseInstancePublicPortsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1040, __c65, 0) as any as S.Schema<CloseInstancePublicPortsRequest>,
  output: __S(3216, __c201, 0) as any as S.Schema<CloseInstancePublicPortsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CloseInstancePublicPorts",
  telemetry: TELEMETRY,
  span: "CloseInstancePublicPorts",
}));

export type CopySnapshotError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Copies a manual snapshot of an instance or disk as another manual snapshot, or copies an
 * automatic snapshot of an instance or disk as a manual snapshot. This operation can also be
 * used to copy a manual or automatic snapshot of an instance or a disk from one Amazon Web Services Region to another in Amazon Lightsail.
 *
 * When copying a *manual snapshot*, be sure to define the source
 * region, `source snapshot name`, and `target snapshot name`
 * parameters.
 *
 * When copying an *automatic snapshot*, be sure to define the
 * `source region`, `source resource name`, target snapshot
 * name, and either the `restore date` or the use latest restorable
 * auto snapshot parameters.
 */
export const copySnapshot: API.OperationMethod<
  CopySnapshotRequest & RegionInput,
  CopySnapshotResult,
  CopySnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1232, __c77, 0) as any as S.Schema<CopySnapshotRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<CopySnapshotResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CopySnapshot",
  telemetry: TELEMETRY,
  span: "CopySnapshot",
}));

export type CreateBucketError =
  | AccessDeniedException
  | InvalidInputException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates an Amazon Lightsail bucket.
 *
 * A bucket is a cloud storage resource available in the Lightsail object storage service.
 * Use buckets to store objects such as data and its descriptive metadata. For more information
 * about buckets, see Buckets in Amazon Lightsail in the Amazon Lightsail Developer
 * Guide.
 */
export const createBucket: API.OperationMethod<
  CreateBucketRequest & RegionInput,
  CreateBucketResult,
  CreateBucketError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1408, __c88, 0) as any as S.Schema<CreateBucketRequest>,
  output: __S(1424, __c89, 0) as any as S.Schema<CreateBucketResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateBucket",
  telemetry: TELEMETRY,
  span: "CreateBucket",
}));

export type CreateBucketAccessKeyError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates a new access key for the specified Amazon Lightsail bucket. Access keys consist of
 * an access key ID and corresponding secret access key.
 *
 * Access keys grant full programmatic access to the specified bucket and its objects. You
 * can have a maximum of two access keys per bucket. Use the GetBucketAccessKeys action to get a list of current access keys for a specific bucket. For more
 * information about access keys, see Creating access keys for a bucket in Amazon Lightsail in the
 * *Amazon Lightsail Developer Guide*.
 *
 * The `secretAccessKey` value is returned only in response to the
 * `CreateBucketAccessKey` action. You can get a secret access key only when you
 * first create an access key; you cannot get the secret access key later. If you lose the
 * secret access key, you must create a new access key.
 */
export const createBucketAccessKey: API.OperationMethod<
  CreateBucketAccessKeyRequest & RegionInput,
  CreateBucketAccessKeyResult,
  CreateBucketAccessKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1552, __c97, 0) as any as S.Schema<CreateBucketAccessKeyRequest>,
  output: __S(1553, __c97, 1) as any as S.Schema<CreateBucketAccessKeyResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateBucketAccessKey",
  telemetry: TELEMETRY,
  span: "CreateBucketAccessKey",
}));

export type CreateCertificateError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates an SSL/TLS certificate for an Amazon Lightsail content delivery network (CDN)
 * distribution and a container service.
 *
 * After the certificate is valid, use the `AttachCertificateToDistribution`
 * action to use the certificate and its domains with your distribution. Or use the
 * `UpdateContainerService` action to use the certificate and its domains with your
 * container service.
 *
 * Only certificates created in the `us-east-1`
 * Amazon Web Services Region can be attached to Lightsail distributions. Lightsail
 * distributions are global resources that can reference an origin in any Amazon Web Services
 * Region, and distribute its content globally. However, all distributions are located in the
 * `us-east-1` Region.
 */
export const createCertificate: API.OperationMethod<
  CreateCertificateRequest & RegionInput,
  CreateCertificateResult,
  CreateCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1584, __c99, 0) as any as S.Schema<CreateCertificateRequest>,
  output: __S(1585, __c99, 1) as any as S.Schema<CreateCertificateResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateCertificate",
  telemetry: TELEMETRY,
  span: "CreateCertificate",
}));

export type CreateCloudFormationStackError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates an AWS CloudFormation stack, which creates a new Amazon EC2 instance from an exported
 * Amazon Lightsail snapshot. This operation results in a CloudFormation stack record that can be
 * used to track the AWS CloudFormation stack created. Use the get cloud formation stack
 * records operation to get a list of the CloudFormation stacks created.
 *
 * Wait until after your new Amazon EC2 instance is created before running the create
 * cloud formation stack operation again with the same export snapshot record.
 */
export const createCloudFormationStack: API.OperationMethod<
  CreateCloudFormationStackRequest & RegionInput,
  CreateCloudFormationStackResult,
  CreateCloudFormationStackError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1634, __c102, 2) as any as S.Schema<CreateCloudFormationStackRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<CreateCloudFormationStackResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateCloudFormationStack",
  telemetry: TELEMETRY,
  span: "CreateCloudFormationStack",
}));

export type CreateContactMethodError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates an email or SMS text message contact method.
 *
 * A contact method is used to send you notifications about your Amazon Lightsail resources.
 * You can add one email address and one mobile phone number contact method in each Amazon Web Services Region. However, SMS text messaging is not supported in some Amazon Web Services
 * Regions, and SMS text messages cannot be sent to some countries/regions. For more information,
 * see Notifications in Amazon Lightsail.
 *
 * The `create contact method` operation supports tag-based access control via request
 * tags. For more information, see the Lightsail Developer Guide.
 */
export const createContactMethod: API.OperationMethod<
  CreateContactMethodRequest & RegionInput,
  CreateContactMethodResult,
  CreateContactMethodError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1648, __c103, 0) as any as S.Schema<CreateContactMethodRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<CreateContactMethodResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateContactMethod",
  telemetry: TELEMETRY,
  span: "CreateContactMethod",
}));

export type CreateContainerServiceError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates an Amazon Lightsail container service.
 *
 * A Lightsail container service is a compute resource to which you can deploy containers.
 * For more information, see Container services in Amazon Lightsail in the Lightsail Dev
 * Guide.
 */
export const createContainerService: API.OperationMethod<
  CreateContainerServiceRequest & RegionInput,
  CreateContainerServiceResult,
  CreateContainerServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1665, __c104, 1) as any as S.Schema<CreateContainerServiceRequest>,
  output: __S(1712, __c107, 0) as any as S.Schema<CreateContainerServiceResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateContainerService",
  telemetry: TELEMETRY,
  span: "CreateContainerService",
}));

export type CreateContainerServiceDeploymentError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates a deployment for your Amazon Lightsail container service.
 *
 * A deployment specifies the containers that will be launched on the container service and
 * their settings, such as the ports to open, the environment variables to apply, and the launch
 * command to run. It also specifies the container that will serve as the public endpoint of the
 * deployment and its settings, such as the HTTP or HTTPS port to use, and the health check
 * configuration.
 *
 * You can deploy containers to your container service using container images from a public
 * registry such as Amazon ECR Public, or from your local machine. For more information, see
 * Creating container images for your Amazon Lightsail container services in the
 * *Amazon Lightsail Developer Guide*.
 *
 * Amazon Lightsail container services run on the `x86_64` architecture. The
 * container images you deploy must be built for the `linux/amd64` platform. This
 * matters most if you build on an `arm64` machine, such as a Mac with Apple silicon
 * or a Graviton instance. Add the `--platform linux/amd64` option to your
 * `docker build` command. Containers built for another platform fail to start, and
 * the deployment fails.
 */
export const createContainerServiceDeployment: API.OperationMethod<
  CreateContainerServiceDeploymentRequest & RegionInput,
  CreateContainerServiceDeploymentResult,
  CreateContainerServiceDeploymentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1776, __c111, 0) as any as S.Schema<CreateContainerServiceDeploymentRequest>,
  output: __S(1712, __c107, 0) as any as S.Schema<CreateContainerServiceDeploymentResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateContainerServiceDeployment",
  telemetry: TELEMETRY,
  span: "CreateContainerServiceDeployment",
}));

export type CreateContainerServiceRegistryLoginError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates a temporary set of log in credentials that you can use to log in to the Docker
 * process on your local machine. After you're logged in, you can use the native Docker commands
 * to push your local container images to the container image registry of your Amazon Lightsail
 * account so that you can use them with your Lightsail container service. The log in
 * credentials expire 12 hours after they are created, at which point you will need to create a
 * new set of log in credentials.
 *
 * You can only push container images to the container service registry of your Lightsail
 * account. You cannot pull container images or perform any other container image management
 * actions on the container service registry.
 *
 * After you push your container images to the container image registry of your Lightsail
 * account, use the `RegisterContainerImage` action to register the pushed images to a
 * specific Lightsail container service.
 *
 * This action is not required if you install and use the Lightsail Control
 * (lightsailctl) plugin to push container images to your Lightsail container service. For
 * more information, see Pushing and managing container images on your Amazon Lightsail container services
 * in the *Amazon Lightsail Developer Guide*.
 */
export const createContainerServiceRegistryLogin: API.OperationMethod<
  CreateContainerServiceRegistryLoginRequest & RegionInput,
  CreateContainerServiceRegistryLoginResult,
  CreateContainerServiceRegistryLoginError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1792, __c112, 0) as any as S.Schema<CreateContainerServiceRegistryLoginRequest>,
  output: __S(1794, __c112, 2) as any as S.Schema<CreateContainerServiceRegistryLoginResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateContainerServiceRegistryLogin",
  telemetry: TELEMETRY,
  span: "CreateContainerServiceRegistryLogin",
}));

export type CreateDiskError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates a block storage disk that can be attached to an Amazon Lightsail instance in the
 * same Availability Zone (`us-east-2a`).
 *
 * The `create disk` operation supports tag-based access control via request tags.
 * For more information, see the Amazon Lightsail Developer Guide.
 */
export const createDisk: API.OperationMethod<
  CreateDiskRequest & RegionInput,
  CreateDiskResult,
  CreateDiskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1808, __c113, 0) as any as S.Schema<CreateDiskRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<CreateDiskResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDisk",
  telemetry: TELEMETRY,
  span: "CreateDisk",
}));

export type CreateDiskFromSnapshotError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates a block storage disk from a manual or automatic snapshot of a disk. The resulting
 * disk can be attached to an Amazon Lightsail instance in the same Availability Zone
 * (`us-east-2a`).
 *
 * The `create disk from snapshot` operation supports tag-based access control via
 * request tags and resource tags applied to the resource identified by disk snapshot
 * name. For more information, see the Amazon Lightsail Developer Guide.
 */
export const createDiskFromSnapshot: API.OperationMethod<
  CreateDiskFromSnapshotRequest & RegionInput,
  CreateDiskFromSnapshotResult,
  CreateDiskFromSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1856, __c116, 0) as any as S.Schema<CreateDiskFromSnapshotRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<CreateDiskFromSnapshotResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDiskFromSnapshot",
  telemetry: TELEMETRY,
  span: "CreateDiskFromSnapshot",
}));

export type CreateDiskSnapshotError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates a snapshot of a block storage disk. You can use snapshots for backups, to make
 * copies of disks, and to save data before shutting down a Lightsail instance.
 *
 * You can take a snapshot of an attached disk that is in use; however, snapshots only
 * capture data that has been written to your disk at the time the snapshot command is issued.
 * This may exclude any data that has been cached by any applications or the operating system. If
 * you can pause any file systems on the disk long enough to take a snapshot, your snapshot
 * should be complete. Nevertheless, if you cannot pause all file writes to the disk, you should
 * unmount the disk from within the Lightsail instance, issue the create disk snapshot command,
 * and then remount the disk to ensure a consistent and complete snapshot. You may remount and
 * use your disk while the snapshot status is pending.
 *
 * You can also use this operation to create a snapshot of an instance's system volume. You
 * might want to do this, for example, to recover data from the system volume of a botched
 * instance or to create a backup of the system volume like you would for a block storage disk.
 * To create a snapshot of a system volume, just define the `instance name` parameter
 * when issuing the snapshot command, and a snapshot of the defined instance's system volume will
 * be created. After the snapshot is available, you can create a block storage disk from the
 * snapshot and attach it to a running instance to access the data on the disk.
 *
 * The `create disk snapshot` operation supports tag-based access control via
 * request tags. For more information, see the Amazon Lightsail Developer Guide.
 */
export const createDiskSnapshot: API.OperationMethod<
  CreateDiskSnapshotRequest & RegionInput,
  CreateDiskSnapshotResult,
  CreateDiskSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1872, __c117, 0) as any as S.Schema<CreateDiskSnapshotRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<CreateDiskSnapshotResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDiskSnapshot",
  telemetry: TELEMETRY,
  span: "CreateDiskSnapshot",
}));

export type CreateDistributionError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates an Amazon Lightsail content delivery network (CDN) distribution.
 *
 * A distribution is a globally distributed network of caching servers that improve the
 * performance of your website or web application hosted on a Lightsail instance. For more
 * information, see Content delivery networks in Amazon Lightsail.
 */
export const createDistribution: API.OperationMethod<
  CreateDistributionRequest & RegionInput,
  CreateDistributionResult,
  CreateDistributionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1888, __c118, 0) as any as S.Schema<CreateDistributionRequest>,
  output: __S(1889, __c118, 1) as any as S.Schema<CreateDistributionResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDistribution",
  telemetry: TELEMETRY,
  span: "CreateDistribution",
}));

export type CreateDomainError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates a domain resource for the specified domain (example.com).
 *
 * The `create domain` operation supports tag-based access control via request
 * tags. For more information, see the Amazon Lightsail Developer Guide.
 */
export const createDomain: API.OperationMethod<
  CreateDomainRequest & RegionInput,
  CreateDomainResult,
  CreateDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1984, __c124, 0) as any as S.Schema<CreateDomainRequest>,
  output: __S(3216, __c201, 0) as any as S.Schema<CreateDomainResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDomain",
  telemetry: TELEMETRY,
  span: "CreateDomain",
}));

export type CreateDomainEntryError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates one of the following domain name system (DNS) records in a domain DNS zone:
 * Address (A), canonical name (CNAME), mail exchanger (MX), name server (NS), start of authority
 * (SOA), service locator (SRV), or text (TXT).
 *
 * The `create domain entry` operation supports tag-based access control via
 * resource tags applied to the resource identified by `domain name`. For more
 * information, see the Amazon Lightsail Developer Guide.
 */
export const createDomainEntry: API.OperationMethod<
  CreateDomainEntryRequest & RegionInput,
  CreateDomainEntryResult,
  CreateDomainEntryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2000, __c125, 0) as any as S.Schema<CreateDomainEntryRequest>,
  output: __S(3216, __c201, 0) as any as S.Schema<CreateDomainEntryResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDomainEntry",
  telemetry: TELEMETRY,
  span: "CreateDomainEntry",
}));

export type CreateGUISessionAccessDetailsError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates two URLs that are used to access a virtual computer's graphical user interface
 * (GUI) session. The primary URL initiates a web-based Amazon DCV session to the virtual
 * computer's application. The secondary URL initiates a web-based Amazon DCV session to the
 * virtual computer's operating session.
 *
 * Use `StartGUISession` to open the session.
 */
export const createGUISessionAccessDetails: API.OperationMethod<
  CreateGUISessionAccessDetailsRequest & RegionInput,
  CreateGUISessionAccessDetailsResult,
  CreateGUISessionAccessDetailsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2032, __c127, 0) as any as S.Schema<CreateGUISessionAccessDetailsRequest>,
  output: __S(2035, __c127, 3) as any as S.Schema<CreateGUISessionAccessDetailsResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateGUISessionAccessDetails",
  telemetry: TELEMETRY,
  span: "CreateGUISessionAccessDetails",
}));

export type CreateInstancesError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates one or more Amazon Lightsail instances.
 *
 * The `create instances` operation supports tag-based access control via request
 * tags. For more information, see the Lightsail Developer Guide.
 */
export const createInstances: API.OperationMethod<
  CreateInstancesRequest & RegionInput,
  CreateInstancesResult,
  CreateInstancesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2048, __c128, 0) as any as S.Schema<CreateInstancesRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<CreateInstancesResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateInstances",
  telemetry: TELEMETRY,
  span: "CreateInstances",
}));

export type CreateInstancesFromSnapshotError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates one or more new instances from a manual or automatic snapshot of an
 * instance.
 *
 * The `create instances from snapshot` operation supports tag-based access
 * control via request tags and resource tags applied to the resource identified by
 * `instance snapshot name`. For more information, see the Amazon Lightsail Developer Guide.
 */
export const createInstancesFromSnapshot: API.OperationMethod<
  CreateInstancesFromSnapshotRequest & RegionInput,
  CreateInstancesFromSnapshotResult,
  CreateInstancesFromSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2067, __c129, 3) as any as S.Schema<CreateInstancesFromSnapshotRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<CreateInstancesFromSnapshotResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateInstancesFromSnapshot",
  telemetry: TELEMETRY,
  span: "CreateInstancesFromSnapshot",
}));

export type CreateInstanceSnapshotError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates a snapshot of a specific virtual private server, or *instance*.
 * You can use a snapshot to create a new instance that is based on that snapshot.
 *
 * The `create instance snapshot` operation supports tag-based access control via
 * request tags. For more information, see the Amazon Lightsail Developer Guide.
 */
export const createInstanceSnapshot: API.OperationMethod<
  CreateInstanceSnapshotRequest & RegionInput,
  CreateInstanceSnapshotResult,
  CreateInstanceSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2080, __c130, 0) as any as S.Schema<CreateInstanceSnapshotRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<CreateInstanceSnapshotResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateInstanceSnapshot",
  telemetry: TELEMETRY,
  span: "CreateInstanceSnapshot",
}));

export type CreateKeyPairError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates a custom SSH key pair that you can use with an Amazon Lightsail
 * instance.
 *
 * Use the DownloadDefaultKeyPair action to create a Lightsail default key
 * pair in an Amazon Web Services Region where a default key pair does not currently
 * exist.
 *
 * The `create key pair` operation supports tag-based access control via request
 * tags. For more information, see the Amazon Lightsail Developer Guide.
 */
export const createKeyPair: API.OperationMethod<
  CreateKeyPairRequest & RegionInput,
  CreateKeyPairResult,
  CreateKeyPairError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2096, __c131, 0) as any as S.Schema<CreateKeyPairRequest>,
  output: __S(2097, __c131, 1) as any as S.Schema<CreateKeyPairResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateKeyPair",
  telemetry: TELEMETRY,
  span: "CreateKeyPair",
}));

export type CreateLoadBalancerError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates a Lightsail load balancer. To learn more about deciding whether to load balance
 * your application, see Configure your Lightsail instances for load balancing. You can create up to 10
 * load balancers per AWS Region in your account.
 *
 * When you create a load balancer, you can specify a unique name and port settings. To
 * change additional load balancer settings, use the `UpdateLoadBalancerAttribute`
 * operation.
 *
 * The `create load balancer` operation supports tag-based access control via
 * request tags. For more information, see the Amazon Lightsail Developer Guide.
 */
export const createLoadBalancer: API.OperationMethod<
  CreateLoadBalancerRequest & RegionInput,
  CreateLoadBalancerResult,
  CreateLoadBalancerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2128, __c133, 0) as any as S.Schema<CreateLoadBalancerRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<CreateLoadBalancerResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateLoadBalancer",
  telemetry: TELEMETRY,
  span: "CreateLoadBalancer",
}));

export type CreateLoadBalancerTlsCertificateError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates an SSL/TLS certificate for an Amazon Lightsail load balancer.
 *
 * TLS is just an updated, more secure version of Secure Socket Layer (SSL).
 *
 * The `CreateLoadBalancerTlsCertificate` operation supports tag-based access
 * control via resource tags applied to the resource identified by load balancer
 * name. For more information, see the Amazon Lightsail Developer Guide.
 */
export const createLoadBalancerTlsCertificate: API.OperationMethod<
  CreateLoadBalancerTlsCertificateRequest & RegionInput,
  CreateLoadBalancerTlsCertificateResult,
  CreateLoadBalancerTlsCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2144, __c134, 0) as any as S.Schema<CreateLoadBalancerTlsCertificateRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<CreateLoadBalancerTlsCertificateResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateLoadBalancerTlsCertificate",
  telemetry: TELEMETRY,
  span: "CreateLoadBalancerTlsCertificate",
}));

export type CreateRelationalDatabaseError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates a new database in Amazon Lightsail.
 *
 * The `create relational database` operation supports tag-based access control
 * via request tags. For more information, see the Amazon Lightsail Developer Guide.
 */
export const createRelationalDatabase: API.OperationMethod<
  CreateRelationalDatabaseRequest & RegionInput,
  CreateRelationalDatabaseResult,
  CreateRelationalDatabaseError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2160, __c135, 0) as any as S.Schema<CreateRelationalDatabaseRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<CreateRelationalDatabaseResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateRelationalDatabase",
  telemetry: TELEMETRY,
  span: "CreateRelationalDatabase",
}));

export type CreateRelationalDatabaseFromSnapshotError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates a new database from an existing database snapshot in Amazon Lightsail.
 *
 * You can create a new database from a snapshot in if something goes wrong with your
 * original database, or to change it to a different plan, such as a high availability or
 * standard plan.
 *
 * The `create relational database from snapshot` operation supports tag-based
 * access control via request tags and resource tags applied to the resource identified by
 * relationalDatabaseSnapshotName. For more information, see the Amazon Lightsail Developer Guide.
 */
export const createRelationalDatabaseFromSnapshot: API.OperationMethod<
  CreateRelationalDatabaseFromSnapshotRequest & RegionInput,
  CreateRelationalDatabaseFromSnapshotResult,
  CreateRelationalDatabaseFromSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2176, __c136, 0) as any as S.Schema<CreateRelationalDatabaseFromSnapshotRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<CreateRelationalDatabaseFromSnapshotResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateRelationalDatabaseFromSnapshot",
  telemetry: TELEMETRY,
  span: "CreateRelationalDatabaseFromSnapshot",
}));

export type CreateRelationalDatabaseSnapshotError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates a snapshot of your database in Amazon Lightsail. You can use snapshots for backups,
 * to make copies of a database, and to save data before deleting a database.
 *
 * The `create relational database snapshot` operation supports tag-based access
 * control via request tags. For more information, see the Amazon Lightsail Developer Guide.
 */
export const createRelationalDatabaseSnapshot: API.OperationMethod<
  CreateRelationalDatabaseSnapshotRequest & RegionInput,
  CreateRelationalDatabaseSnapshotResult,
  CreateRelationalDatabaseSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2192, __c137, 0) as any as S.Schema<CreateRelationalDatabaseSnapshotRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<CreateRelationalDatabaseSnapshotResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateRelationalDatabaseSnapshot",
  telemetry: TELEMETRY,
  span: "CreateRelationalDatabaseSnapshot",
}));

export type CreateSubdomainError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates a Lightsail subdomain, such as `mysite`, with the web address
 * `mysite.amazonlightsail.com`. After the subdomain is created, use the
 * `UpdateSubdomainAssociation` action to associate it with a Lightsail
 * resource.
 *
 * When you create a nested subdomain, such as `blog.mysite`, and you don't
 * already have the top-level subdomain (`mysite`), Lightsail adds the top-level
 * subdomain to your account in the `IMPLICIT` state.
 *
 * You can have up to 30 subdomains in your account. Nested subdomains, subdomains in the
 * `CREATE_FAILED` state, and deleted subdomains that other accounts can't create yet
 * count toward this quota. Subdomains in the `IMPLICIT` state don't count toward this
 * quota.
 */
export const createSubdomain: API.OperationMethod<
  CreateSubdomainRequest & RegionInput,
  CreateSubdomainResult,
  CreateSubdomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2208, __c138, 0) as any as S.Schema<CreateSubdomainRequest>,
  output: __S(2240, __c140, 0) as any as S.Schema<CreateSubdomainResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateSubdomain",
  telemetry: TELEMETRY,
  span: "CreateSubdomain",
}));

export type DeleteAlarmError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes an alarm.
 *
 * An alarm is used to monitor a single metric for one of your resources. When a metric
 * condition is met, the alarm can notify you by email, SMS text message, and a banner displayed
 * on the Amazon Lightsail console. For more information, see Alarms
 * in Amazon Lightsail.
 */
export const deleteAlarm: API.OperationMethod<
  DeleteAlarmRequest & RegionInput,
  DeleteAlarmResult,
  DeleteAlarmError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2256, __c141, 0) as any as S.Schema<DeleteAlarmRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DeleteAlarmResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAlarm",
  telemetry: TELEMETRY,
  span: "DeleteAlarm",
}));

export type DeleteAutoSnapshotError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes an automatic snapshot of an instance or disk. For more information, see the Amazon Lightsail Developer Guide.
 */
export const deleteAutoSnapshot: API.OperationMethod<
  DeleteAutoSnapshotRequest & RegionInput,
  DeleteAutoSnapshotResult,
  DeleteAutoSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2272, __c142, 0) as any as S.Schema<DeleteAutoSnapshotRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DeleteAutoSnapshotResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAutoSnapshot",
  telemetry: TELEMETRY,
  span: "DeleteAutoSnapshot",
}));

export type DeleteBucketError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes a Amazon Lightsail bucket.
 *
 * When you delete your bucket, the bucket name is released and can be reused for a new
 * bucket in your account or another Amazon Web Services account.
 */
export const deleteBucket: API.OperationMethod<
  DeleteBucketRequest & RegionInput,
  DeleteBucketResult,
  DeleteBucketError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2288, __c143, 0) as any as S.Schema<DeleteBucketRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DeleteBucketResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteBucket",
  telemetry: TELEMETRY,
  span: "DeleteBucket",
}));

export type DeleteBucketAccessKeyError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes an access key for the specified Amazon Lightsail bucket.
 *
 * We recommend that you delete an access key if the secret access key is compromised.
 *
 * For more information about access keys, see Creating access keys for a bucket in Amazon Lightsail in the
 * *Amazon Lightsail Developer Guide*.
 */
export const deleteBucketAccessKey: API.OperationMethod<
  DeleteBucketAccessKeyRequest & RegionInput,
  DeleteBucketAccessKeyResult,
  DeleteBucketAccessKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2304, __c144, 0) as any as S.Schema<DeleteBucketAccessKeyRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DeleteBucketAccessKeyResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteBucketAccessKey",
  telemetry: TELEMETRY,
  span: "DeleteBucketAccessKey",
}));

export type DeleteCertificateError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes an SSL/TLS certificate for your Amazon Lightsail content delivery network (CDN)
 * distribution.
 *
 * Certificates that are currently attached to a distribution cannot be deleted. Use the
 * `DetachCertificateFromDistribution` action to detach a certificate from a
 * distribution.
 */
export const deleteCertificate: API.OperationMethod<
  DeleteCertificateRequest & RegionInput,
  DeleteCertificateResult,
  DeleteCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2320, __c145, 0) as any as S.Schema<DeleteCertificateRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DeleteCertificateResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteCertificate",
  telemetry: TELEMETRY,
  span: "DeleteCertificate",
}));

export type DeleteContactMethodError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes a contact method.
 *
 * A contact method is used to send you notifications about your Amazon Lightsail resources.
 * You can add one email address and one mobile phone number contact method in each Amazon Web Services Region. However, SMS text messaging is not supported in some Amazon Web Services
 * Regions, and SMS text messages cannot be sent to some countries/regions. For more information,
 * see Notifications in Amazon Lightsail.
 */
export const deleteContactMethod: API.OperationMethod<
  DeleteContactMethodRequest & RegionInput,
  DeleteContactMethodResult,
  DeleteContactMethodError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2336, __c146, 0) as any as S.Schema<DeleteContactMethodRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DeleteContactMethodResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteContactMethod",
  telemetry: TELEMETRY,
  span: "DeleteContactMethod",
}));

export type DeleteContainerImageError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes a container image that is registered to your Amazon Lightsail container
 * service.
 */
export const deleteContainerImage: API.OperationMethod<
  DeleteContainerImageRequest & RegionInput,
  DeleteContainerImageResult,
  DeleteContainerImageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2352, __c147, 0) as any as S.Schema<DeleteContainerImageRequest>,
  output: __S(2368, __c148, 0) as any as S.Schema<DeleteContainerImageResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteContainerImage",
  telemetry: TELEMETRY,
  span: "DeleteContainerImage",
}));

export type DeleteContainerServiceError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes your Amazon Lightsail container service.
 */
export const deleteContainerService: API.OperationMethod<
  DeleteContainerServiceRequest & RegionInput,
  DeleteContainerServiceResult,
  DeleteContainerServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2384, __c149, 0) as any as S.Schema<DeleteContainerServiceRequest>,
  output: __S(2368, __c148, 0) as any as S.Schema<DeleteContainerServiceResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteContainerService",
  telemetry: TELEMETRY,
  span: "DeleteContainerService",
}));

export type DeleteDiskError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes the specified block storage disk. The disk must be in the `available`
 * state (not attached to a Lightsail instance).
 *
 * The disk may remain in the `deleting` state for several minutes.
 *
 * The `delete disk` operation supports tag-based access control via resource tags
 * applied to the resource identified by `disk name`. For more information, see the
 * Amazon Lightsail Developer Guide.
 */
export const deleteDisk: API.OperationMethod<
  DeleteDiskRequest & RegionInput,
  DeleteDiskResult,
  DeleteDiskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2400, __c150, 0) as any as S.Schema<DeleteDiskRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DeleteDiskResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDisk",
  telemetry: TELEMETRY,
  span: "DeleteDisk",
}));

export type DeleteDiskSnapshotError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes the specified disk snapshot.
 *
 * When you make periodic snapshots of a disk, the snapshots are incremental, and only the
 * blocks on the device that have changed since your last snapshot are saved in the new snapshot.
 * When you delete a snapshot, only the data not needed for any other snapshot is removed. So
 * regardless of which prior snapshots have been deleted, all active snapshots will have access
 * to all the information needed to restore the disk.
 *
 * The `delete disk snapshot` operation supports tag-based access control via
 * resource tags applied to the resource identified by `disk snapshot name`. For more
 * information, see the Amazon Lightsail Developer Guide.
 */
export const deleteDiskSnapshot: API.OperationMethod<
  DeleteDiskSnapshotRequest & RegionInput,
  DeleteDiskSnapshotResult,
  DeleteDiskSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2416, __c151, 0) as any as S.Schema<DeleteDiskSnapshotRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DeleteDiskSnapshotResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDiskSnapshot",
  telemetry: TELEMETRY,
  span: "DeleteDiskSnapshot",
}));

export type DeleteDistributionError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes your Amazon Lightsail content delivery network (CDN) distribution.
 */
export const deleteDistribution: API.OperationMethod<
  DeleteDistributionRequest & RegionInput,
  DeleteDistributionResult,
  DeleteDistributionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2432, __c152, 0) as any as S.Schema<DeleteDistributionRequest>,
  output: __S(3216, __c201, 0) as any as S.Schema<DeleteDistributionResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDistribution",
  telemetry: TELEMETRY,
  span: "DeleteDistribution",
}));

export type DeleteDomainError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes the specified domain recordset and all of its domain records.
 *
 * The `delete domain` operation supports tag-based access control via resource
 * tags applied to the resource identified by `domain name`. For more information, see
 * the Amazon Lightsail Developer Guide.
 */
export const deleteDomain: API.OperationMethod<
  DeleteDomainRequest & RegionInput,
  DeleteDomainResult,
  DeleteDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2448, __c153, 0) as any as S.Schema<DeleteDomainRequest>,
  output: __S(3216, __c201, 0) as any as S.Schema<DeleteDomainResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDomain",
  telemetry: TELEMETRY,
  span: "DeleteDomain",
}));

export type DeleteDomainEntryError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes a specific domain entry.
 *
 * The `delete domain entry` operation supports tag-based access control via
 * resource tags applied to the resource identified by `domain name`. For more
 * information, see the Amazon Lightsail Developer Guide.
 */
export const deleteDomainEntry: API.OperationMethod<
  DeleteDomainEntryRequest & RegionInput,
  DeleteDomainEntryResult,
  DeleteDomainEntryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2464, __c154, 0) as any as S.Schema<DeleteDomainEntryRequest>,
  output: __S(3216, __c201, 0) as any as S.Schema<DeleteDomainEntryResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDomainEntry",
  telemetry: TELEMETRY,
  span: "DeleteDomainEntry",
}));

export type DeleteInstanceError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes an Amazon Lightsail instance.
 *
 * The `delete instance` operation supports tag-based access control via resource
 * tags applied to the resource identified by `instance name`. For more information,
 * see the Amazon Lightsail Developer Guide.
 */
export const deleteInstance: API.OperationMethod<
  DeleteInstanceRequest & RegionInput,
  DeleteInstanceResult,
  DeleteInstanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2480, __c155, 0) as any as S.Schema<DeleteInstanceRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DeleteInstanceResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteInstance",
  telemetry: TELEMETRY,
  span: "DeleteInstance",
}));

export type DeleteInstanceSnapshotError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes a specific snapshot of a virtual private server (or
 * *instance*).
 *
 * The `delete instance snapshot` operation supports tag-based access control via
 * resource tags applied to the resource identified by `instance snapshot name`. For
 * more information, see the Amazon Lightsail Developer Guide.
 */
export const deleteInstanceSnapshot: API.OperationMethod<
  DeleteInstanceSnapshotRequest & RegionInput,
  DeleteInstanceSnapshotResult,
  DeleteInstanceSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2496, __c156, 0) as any as S.Schema<DeleteInstanceSnapshotRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DeleteInstanceSnapshotResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteInstanceSnapshot",
  telemetry: TELEMETRY,
  span: "DeleteInstanceSnapshot",
}));

export type DeleteKeyPairError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes the specified key pair by removing the public key from Amazon Lightsail.
 *
 * You can delete key pairs that were created using the ImportKeyPair and
 * CreateKeyPair actions, as well as the Lightsail default key pair. A new default
 * key pair will not be created unless you launch an instance without specifying a custom key
 * pair, or you call the DownloadDefaultKeyPair API.
 *
 * The `delete key pair` operation supports tag-based access control via resource
 * tags applied to the resource identified by `key pair name`. For more information,
 * see the Amazon Lightsail Developer Guide.
 */
export const deleteKeyPair: API.OperationMethod<
  DeleteKeyPairRequest & RegionInput,
  DeleteKeyPairResult,
  DeleteKeyPairError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2512, __c157, 0) as any as S.Schema<DeleteKeyPairRequest>,
  output: __S(3216, __c201, 0) as any as S.Schema<DeleteKeyPairResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteKeyPair",
  telemetry: TELEMETRY,
  span: "DeleteKeyPair",
}));

export type DeleteKnownHostKeysError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes the known host key or certificate used by the Amazon Lightsail browser-based SSH or
 * RDP clients to authenticate an instance. This operation enables the Lightsail browser-based
 * SSH or RDP clients to connect to the instance after a host key mismatch.
 *
 * Perform this operation only if you were expecting the host key or certificate mismatch
 * or if you are familiar with the new host key or certificate on the instance. For more
 * information, see Troubleshooting connection issues when using the Amazon Lightsail browser-based SSH or RDP
 * client.
 */
export const deleteKnownHostKeys: API.OperationMethod<
  DeleteKnownHostKeysRequest & RegionInput,
  DeleteKnownHostKeysResult,
  DeleteKnownHostKeysError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2528, __c158, 0) as any as S.Schema<DeleteKnownHostKeysRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DeleteKnownHostKeysResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteKnownHostKeys",
  telemetry: TELEMETRY,
  span: "DeleteKnownHostKeys",
}));

export type DeleteLoadBalancerError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes a Lightsail load balancer and all its associated SSL/TLS certificates. Once the
 * load balancer is deleted, you will need to create a new load balancer, create a new
 * certificate, and verify domain ownership again.
 *
 * The `delete load balancer` operation supports tag-based access control via
 * resource tags applied to the resource identified by `load balancer name`. For more
 * information, see the Amazon Lightsail Developer Guide.
 */
export const deleteLoadBalancer: API.OperationMethod<
  DeleteLoadBalancerRequest & RegionInput,
  DeleteLoadBalancerResult,
  DeleteLoadBalancerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2544, __c159, 0) as any as S.Schema<DeleteLoadBalancerRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DeleteLoadBalancerResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteLoadBalancer",
  telemetry: TELEMETRY,
  span: "DeleteLoadBalancer",
}));

export type DeleteLoadBalancerTlsCertificateError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes an SSL/TLS certificate associated with a Lightsail load balancer.
 *
 * The `DeleteLoadBalancerTlsCertificate` operation supports tag-based access
 * control via resource tags applied to the resource identified by load balancer
 * name. For more information, see the Amazon Lightsail Developer Guide.
 */
export const deleteLoadBalancerTlsCertificate: API.OperationMethod<
  DeleteLoadBalancerTlsCertificateRequest & RegionInput,
  DeleteLoadBalancerTlsCertificateResult,
  DeleteLoadBalancerTlsCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2560, __c160, 0) as any as S.Schema<DeleteLoadBalancerTlsCertificateRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DeleteLoadBalancerTlsCertificateResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteLoadBalancerTlsCertificate",
  telemetry: TELEMETRY,
  span: "DeleteLoadBalancerTlsCertificate",
}));

export type DeleteRelationalDatabaseError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes a database in Amazon Lightsail.
 *
 * The `delete relational database` operation supports tag-based access control
 * via resource tags applied to the resource identified by relationalDatabaseName. For more
 * information, see the Amazon Lightsail Developer Guide.
 */
export const deleteRelationalDatabase: API.OperationMethod<
  DeleteRelationalDatabaseRequest & RegionInput,
  DeleteRelationalDatabaseResult,
  DeleteRelationalDatabaseError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2576, __c161, 0) as any as S.Schema<DeleteRelationalDatabaseRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DeleteRelationalDatabaseResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteRelationalDatabase",
  telemetry: TELEMETRY,
  span: "DeleteRelationalDatabase",
}));

export type DeleteRelationalDatabaseSnapshotError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes a database snapshot in Amazon Lightsail.
 *
 * The `delete relational database snapshot` operation supports tag-based access
 * control via resource tags applied to the resource identified by relationalDatabaseName. For
 * more information, see the Amazon Lightsail Developer Guide.
 */
export const deleteRelationalDatabaseSnapshot: API.OperationMethod<
  DeleteRelationalDatabaseSnapshotRequest & RegionInput,
  DeleteRelationalDatabaseSnapshotResult,
  DeleteRelationalDatabaseSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2592, __c162, 0) as any as S.Schema<DeleteRelationalDatabaseSnapshotRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DeleteRelationalDatabaseSnapshotResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteRelationalDatabaseSnapshot",
  telemetry: TELEMETRY,
  span: "DeleteRelationalDatabaseSnapshot",
}));

export type DeleteSubdomainError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes a Lightsail subdomain.
 *
 * The subdomain must be in the `UNATTACHED` or `CREATE_FAILED`
 * state. To delete a subdomain that's associated with a resource, first disassociate it by using
 * the `UpdateSubdomainAssociation` action.
 *
 * When you delete a top-level subdomain that has nested subdomains, the nested subdomains
 * continue to work, and the top-level subdomain changes to the `IMPLICIT`
 * state.
 *
 * After you delete a subdomain that was associated with a resource, the subdomain isn't
 * available to other accounts for at least 30 days.
 */
export const deleteSubdomain: API.OperationMethod<
  DeleteSubdomainRequest & RegionInput,
  DeleteSubdomainResult,
  DeleteSubdomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2608, __c163, 0) as any as S.Schema<DeleteSubdomainRequest>,
  output: __S(2240, __c140, 0) as any as S.Schema<DeleteSubdomainResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteSubdomain",
  telemetry: TELEMETRY,
  span: "DeleteSubdomain",
}));

export type DetachCertificateFromDistributionError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Detaches an SSL/TLS certificate from your Amazon Lightsail content delivery network (CDN)
 * distribution.
 *
 * After the certificate is detached, your distribution stops accepting traffic for all of
 * the domains that are associated with the certificate.
 */
export const detachCertificateFromDistribution: API.OperationMethod<
  DetachCertificateFromDistributionRequest & RegionInput,
  DetachCertificateFromDistributionResult,
  DetachCertificateFromDistributionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2624, __c164, 0) as any as S.Schema<DetachCertificateFromDistributionRequest>,
  output: __S(3216, __c201, 0) as any as S.Schema<DetachCertificateFromDistributionResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DetachCertificateFromDistribution",
  telemetry: TELEMETRY,
  span: "DetachCertificateFromDistribution",
}));

export type DetachDiskError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Detaches a stopped block storage disk from a Lightsail instance. Make sure to unmount
 * any file systems on the device within your operating system before stopping the instance and
 * detaching the disk.
 *
 * The `detach disk` operation supports tag-based access control via resource tags
 * applied to the resource identified by `disk name`. For more information, see the
 * Amazon Lightsail Developer Guide.
 */
export const detachDisk: API.OperationMethod<
  DetachDiskRequest & RegionInput,
  DetachDiskResult,
  DetachDiskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2640, __c165, 0) as any as S.Schema<DetachDiskRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DetachDiskResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DetachDisk",
  telemetry: TELEMETRY,
  span: "DetachDisk",
}));

export type DetachInstancesFromLoadBalancerError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Detaches the specified instances from a Lightsail load balancer.
 *
 * This operation waits until the instances are no longer needed before they are detached
 * from the load balancer.
 *
 * The `detach instances from load balancer` operation supports tag-based access
 * control via resource tags applied to the resource identified by load balancer
 * name. For more information, see the Amazon Lightsail Developer Guide.
 */
export const detachInstancesFromLoadBalancer: API.OperationMethod<
  DetachInstancesFromLoadBalancerRequest & RegionInput,
  DetachInstancesFromLoadBalancerResult,
  DetachInstancesFromLoadBalancerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2656, __c166, 0) as any as S.Schema<DetachInstancesFromLoadBalancerRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DetachInstancesFromLoadBalancerResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DetachInstancesFromLoadBalancer",
  telemetry: TELEMETRY,
  span: "DetachInstancesFromLoadBalancer",
}));

export type DetachStaticIpError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Detaches a static IP from the Amazon Lightsail instance to which it is attached.
 */
export const detachStaticIp: API.OperationMethod<
  DetachStaticIpRequest & RegionInput,
  DetachStaticIpResult,
  DetachStaticIpError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2672, __c167, 0) as any as S.Schema<DetachStaticIpRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DetachStaticIpResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DetachStaticIp",
  telemetry: TELEMETRY,
  span: "DetachStaticIp",
}));

export type DisableAddOnError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Disables an add-on for an Amazon Lightsail resource. For more information, see the Amazon Lightsail Developer Guide.
 */
export const disableAddOn: API.OperationMethod<
  DisableAddOnRequest & RegionInput,
  DisableAddOnResult,
  DisableAddOnError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2688, __c168, 0) as any as S.Schema<DisableAddOnRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<DisableAddOnResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisableAddOn",
  telemetry: TELEMETRY,
  span: "DisableAddOn",
}));

export type DownloadDefaultKeyPairError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Downloads the regional Amazon Lightsail default key pair.
 *
 * This action also creates a Lightsail default key pair if a default key pair
 * does not currently exist in the Amazon Web Services Region.
 */
export const downloadDefaultKeyPair: API.OperationMethod<
  DownloadDefaultKeyPairRequest & RegionInput,
  DownloadDefaultKeyPairResult,
  DownloadDefaultKeyPairError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2704, __c169, 0) as any as S.Schema<DownloadDefaultKeyPairRequest>,
  output: __S(2705, __c169, 1) as any as S.Schema<DownloadDefaultKeyPairResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DownloadDefaultKeyPair",
  telemetry: TELEMETRY,
  span: "DownloadDefaultKeyPair",
}));

export type EnableAddOnError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Enables or modifies an add-on for an Amazon Lightsail resource. For more information, see
 * the Amazon Lightsail Developer Guide.
 */
export const enableAddOn: API.OperationMethod<
  EnableAddOnRequest & RegionInput,
  EnableAddOnResult,
  EnableAddOnError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2720, __c170, 0) as any as S.Schema<EnableAddOnRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<EnableAddOnResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "EnableAddOn",
  telemetry: TELEMETRY,
  span: "EnableAddOn",
}));

export type ExportSnapshotError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Exports an Amazon Lightsail instance or block storage disk snapshot to Amazon Elastic Compute Cloud (Amazon EC2).
 * This operation results in an export snapshot record that can be used with the create
 * cloud formation stack operation to create new Amazon EC2 instances.
 *
 * Exported instance snapshots appear in Amazon EC2 as Amazon Machine Images (AMIs), and the
 * instance system disk appears as an Amazon Elastic Block Store (Amazon EBS) volume. Exported disk snapshots appear in
 * Amazon EC2 as Amazon EBS volumes. Snapshots are exported to the same Amazon Web Services Region in
 * Amazon EC2 as the source Lightsail snapshot.
 *
 * The `export snapshot` operation supports tag-based access control via resource
 * tags applied to the resource identified by `source snapshot name`. For more
 * information, see the Amazon Lightsail Developer Guide.
 *
 * Use the `get instance snapshots` or `get disk snapshots`
 * operations to get a list of snapshots that you can export to Amazon EC2.
 */
export const exportSnapshot: API.OperationMethod<
  ExportSnapshotRequest & RegionInput,
  ExportSnapshotResult,
  ExportSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2736, __c171, 0) as any as S.Schema<ExportSnapshotRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<ExportSnapshotResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ExportSnapshot",
  telemetry: TELEMETRY,
  span: "ExportSnapshot",
}));

export type GetActiveNamesError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the names of all active (not deleted) resources.
 */
export const getActiveNames: API.OperationMethod<
  GetActiveNamesRequest & RegionInput,
  GetActiveNamesResult,
  GetActiveNamesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2752, __c172, 0) as any as S.Schema<GetActiveNamesRequest>,
  output: __S(2753, __c172, 1) as any as S.Schema<GetActiveNamesResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetActiveNames",
  telemetry: TELEMETRY,
  span: "GetActiveNames",
}));

export type GetAlarmsError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about the configured alarms. Specify an alarm name in your request to
 * return information about a specific alarm, or specify a monitored resource name to return
 * information about all alarms for a specific resource.
 *
 * An alarm is used to monitor a single metric for one of your resources. When a metric
 * condition is met, the alarm can notify you by email, SMS text message, and a banner displayed
 * on the Amazon Lightsail console. For more information, see Alarms
 * in Amazon Lightsail.
 */
export const getAlarms: API.OperationMethod<
  GetAlarmsRequest & RegionInput,
  GetAlarmsResult,
  GetAlarmsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2768, __c173, 0) as any as S.Schema<GetAlarmsRequest>,
  output: __S(2772, __c173, 4) as any as S.Schema<GetAlarmsResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAlarms",
  telemetry: TELEMETRY,
  span: "GetAlarms",
}));

export type GetAutoSnapshotsError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the available automatic snapshots for an instance or disk. For more information,
 * see the Amazon Lightsail Developer Guide.
 */
export const getAutoSnapshots: API.OperationMethod<
  GetAutoSnapshotsRequest & RegionInput,
  GetAutoSnapshotsResult,
  GetAutoSnapshotsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2784, __c174, 0) as any as S.Schema<GetAutoSnapshotsRequest>,
  output: __S(2789, __c174, 5) as any as S.Schema<GetAutoSnapshotsResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAutoSnapshots",
  telemetry: TELEMETRY,
  span: "GetAutoSnapshots",
}));

export type GetBlueprintsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the list of available instance images, or *blueprints*. You can
 * use a blueprint to create a new instance already running a specific operating system, as well
 * as a preinstalled app or development stack. The software each instance is running depends on
 * the blueprint image you choose.
 *
 * Use active blueprints when creating new instances. Inactive blueprints are listed to
 * support customers with existing instances and are not necessarily available to create new
 * instances. Blueprints are marked inactive when they become outdated due to operating system
 * updates or new application releases.
 */
export const getBlueprints: API.OperationMethod<
  GetBlueprintsRequest & RegionInput,
  GetBlueprintsResult,
  GetBlueprintsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2800, __c175, 0) as any as S.Schema<GetBlueprintsRequest>,
  output: __S(2803, __c175, 3) as any as S.Schema<GetBlueprintsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetBlueprints",
  telemetry: TELEMETRY,
  span: "GetBlueprints",
}));

export type GetBucketAccessKeysError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the existing access key IDs for the specified Amazon Lightsail bucket.
 *
 * This action does not return the secret access key value of an access key. You can get a
 * secret access key only when you create it from the response of the CreateBucketAccessKey action. If you lose the secret access key, you must create
 * a new access key.
 */
export const getBucketAccessKeys: API.OperationMethod<
  GetBucketAccessKeysRequest & RegionInput,
  GetBucketAccessKeysResult,
  GetBucketAccessKeysError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2816, __c176, 0) as any as S.Schema<GetBucketAccessKeysRequest>,
  output: __S(2818, __c176, 2) as any as S.Schema<GetBucketAccessKeysResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetBucketAccessKeys",
  telemetry: TELEMETRY,
  span: "GetBucketAccessKeys",
}));

export type GetBucketBundlesError =
  | AccessDeniedException
  | InvalidInputException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the bundles that you can apply to a Amazon Lightsail bucket.
 *
 * The bucket bundle specifies the monthly cost, storage quota, and data transfer quota for a
 * bucket.
 *
 * Use the UpdateBucketBundle action to update the
 * bundle for a bucket.
 */
export const getBucketBundles: API.OperationMethod<
  GetBucketBundlesRequest & RegionInput,
  GetBucketBundlesResult,
  GetBucketBundlesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2832, __c177, 0) as any as S.Schema<GetBucketBundlesRequest>,
  output: __S(2835, __c177, 3) as any as S.Schema<GetBucketBundlesResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetBucketBundles",
  telemetry: TELEMETRY,
  span: "GetBucketBundles",
}));

export type GetBucketMetricDataError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the data points of a specific metric for an Amazon Lightsail bucket.
 *
 * Metrics report the utilization of a bucket. View and collect metric data regularly to
 * monitor the number of objects stored in a bucket (including object versions) and the storage
 * space used by those objects.
 */
export const getBucketMetricData: API.OperationMethod<
  GetBucketMetricDataRequest & RegionInput,
  GetBucketMetricDataResult,
  GetBucketMetricDataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2848, __c178, 0) as any as S.Schema<GetBucketMetricDataRequest>,
  output: __S(2866, __c179, 2) as any as S.Schema<GetBucketMetricDataResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetBucketMetricData",
  telemetry: TELEMETRY,
  span: "GetBucketMetricData",
}));

export type GetBucketsError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about one or more Amazon Lightsail buckets. The information returned
 * includes the synchronization status of the Amazon Simple Storage Service (Amazon S3)
 * account-level block public access feature for your Lightsail buckets.
 *
 * For more information about buckets, see Buckets in Amazon Lightsail in the Amazon Lightsail Developer
 * Guide.
 */
export const getBuckets: API.OperationMethod<
  GetBucketsRequest & RegionInput,
  GetBucketsResult,
  GetBucketsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2880, __c180, 0) as any as S.Schema<GetBucketsRequest>,
  output: __S(2883, __c180, 3) as any as S.Schema<GetBucketsResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetBuckets",
  telemetry: TELEMETRY,
  span: "GetBuckets",
}));

export type GetBundlesError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the bundles that you can apply to an Amazon Lightsail instance when you create
 * it.
 *
 * A bundle describes the specifications of an instance, such as the monthly cost, amount of
 * memory, the number of vCPUs, amount of storage space, and monthly network data transfer
 * quota.
 *
 * Bundles are referred to as *instance plans* in the Lightsail
 * console.
 */
export const getBundles: API.OperationMethod<
  GetBundlesRequest & RegionInput,
  GetBundlesResult,
  GetBundlesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2992, __c187, 0) as any as S.Schema<GetBundlesRequest>,
  output: __S(2995, __c187, 3) as any as S.Schema<GetBundlesResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetBundles",
  telemetry: TELEMETRY,
  span: "GetBundles",
}));

export type GetCertificatesError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about one or more Amazon Lightsail SSL/TLS certificates.
 *
 * To get a summary of a certificate, omit `includeCertificateDetails` from your
 * request. The response will include only the certificate Amazon Resource Name (ARN),
 * certificate name, domain name, and tags.
 */
export const getCertificates: API.OperationMethod<
  GetCertificatesRequest & RegionInput,
  GetCertificatesResult,
  GetCertificatesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3008, __c188, 0) as any as S.Schema<GetCertificatesRequest>,
  output: __S(3010, __c188, 2) as any as S.Schema<GetCertificatesResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCertificates",
  telemetry: TELEMETRY,
  span: "GetCertificates",
}));

export type GetCloudFormationStackRecordsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the CloudFormation stack record created as a result of the create cloud
 * formation stack operation.
 *
 * An AWS CloudFormation stack is used to create a new Amazon EC2 instance from an exported Lightsail
 * snapshot.
 */
export const getCloudFormationStackRecords: API.OperationMethod<
  GetCloudFormationStackRecordsRequest & RegionInput,
  GetCloudFormationStackRecordsResult,
  GetCloudFormationStackRecordsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3024, __c189, 0) as any as S.Schema<GetCloudFormationStackRecordsRequest>,
  output: __S(3029, __c189, 5) as any as S.Schema<GetCloudFormationStackRecordsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCloudFormationStackRecords",
  telemetry: TELEMETRY,
  span: "GetCloudFormationStackRecords",
}));

export type GetContactMethodsError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about the configured contact methods. Specify a protocol in your
 * request to return information about a specific contact method.
 *
 * A contact method is used to send you notifications about your Amazon Lightsail resources.
 * You can add one email address and one mobile phone number contact method in each Amazon Web Services Region. However, SMS text messaging is not supported in some Amazon Web Services
 * Regions, and SMS text messages cannot be sent to some countries/regions. For more information,
 * see Notifications in Amazon Lightsail.
 */
export const getContactMethods: API.OperationMethod<
  GetContactMethodsRequest & RegionInput,
  GetContactMethodsResult,
  GetContactMethodsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3056, __c191, 0) as any as S.Schema<GetContactMethodsRequest>,
  output: __S(3059, __c191, 3) as any as S.Schema<GetContactMethodsResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetContactMethods",
  telemetry: TELEMETRY,
  span: "GetContactMethods",
}));

export type GetContainerAPIMetadataError =
  | AccessDeniedException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about Amazon Lightsail containers, such as the current version of the
 * Lightsail Control (lightsailctl) plugin.
 */
export const getContainerAPIMetadata: API.OperationMethod<
  GetContainerAPIMetadataRequest & RegionInput,
  GetContainerAPIMetadataResult,
  GetContainerAPIMetadataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3072, __c192, 0) as any as S.Schema<GetContainerAPIMetadataRequest>,
  output: __S(3074, __c192, 2) as any as S.Schema<GetContainerAPIMetadataResult>,
  errors: [
    AccessDeniedException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetContainerAPIMetadata",
  telemetry: TELEMETRY,
  span: "GetContainerAPIMetadata",
}));

export type GetContainerImagesError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the container images that are registered to your Amazon Lightsail container
 * service.
 *
 * If you created a deployment on your Lightsail container service that uses container
 * images from a public registry like Docker Hub, those images are not returned as part of this
 * action. Those images are not registered to your Lightsail container service.
 */
export const getContainerImages: API.OperationMethod<
  GetContainerImagesRequest & RegionInput,
  GetContainerImagesResult,
  GetContainerImagesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3088, __c193, 0) as any as S.Schema<GetContainerImagesRequest>,
  output: __S(3090, __c193, 2) as any as S.Schema<GetContainerImagesResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetContainerImages",
  telemetry: TELEMETRY,
  span: "GetContainerImages",
}));

export type GetContainerLogError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the log events of a container of your Amazon Lightsail container service.
 *
 * If your container service has more than one node (i.e., a scale greater than 1), then the
 * log events that are returned for the specified container are merged from all nodes on your
 * container service.
 *
 * Container logs are retained for a certain amount of time. For more information, see
 * Amazon Lightsail
 * endpoints and quotas in the Amazon Web Services General
 * Reference.
 */
export const getContainerLog: API.OperationMethod<
  GetContainerLogRequest & RegionInput,
  GetContainerLogResult,
  GetContainerLogError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3120, __c195, 0) as any as S.Schema<GetContainerLogRequest>,
  output: __S(3121, __c195, 1) as any as S.Schema<GetContainerLogResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetContainerLog",
  telemetry: TELEMETRY,
  span: "GetContainerLog",
}));

export type GetContainerServiceDeploymentsError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the deployments for your Amazon Lightsail container service
 *
 * A deployment specifies the settings, such as the ports and launch command, of containers
 * that are deployed to your container service.
 *
 * The deployments are ordered by version in ascending order. The newest version is listed at
 * the top of the response.
 *
 * A set number of deployments are kept before the oldest one is replaced with the newest
 * one. For more information, see Amazon Lightsail
 * endpoints and quotas in the Amazon Web Services General
 * Reference.
 */
export const getContainerServiceDeployments: API.OperationMethod<
  GetContainerServiceDeploymentsRequest & RegionInput,
  GetContainerServiceDeploymentsResult,
  GetContainerServiceDeploymentsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3152, __c197, 0) as any as S.Schema<GetContainerServiceDeploymentsRequest>,
  output: __S(3154, __c197, 2) as any as S.Schema<GetContainerServiceDeploymentsResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetContainerServiceDeployments",
  telemetry: TELEMETRY,
  span: "GetContainerServiceDeployments",
}));

export type GetContainerServiceMetricDataError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the data points of a specific metric of your Amazon Lightsail container
 * service.
 *
 * Metrics report the utilization of your resources. Monitor and collect metric data
 * regularly to maintain the reliability, availability, and performance of your resources.
 */
export const getContainerServiceMetricData: API.OperationMethod<
  GetContainerServiceMetricDataRequest & RegionInput,
  GetContainerServiceMetricDataResult,
  GetContainerServiceMetricDataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3168, __c198, 0) as any as S.Schema<GetContainerServiceMetricDataRequest>,
  output: __S(2866, __c179, 2) as any as S.Schema<GetContainerServiceMetricDataResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetContainerServiceMetricData",
  telemetry: TELEMETRY,
  span: "GetContainerServiceMetricData",
}));

export type GetContainerServicePowersError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the list of powers that can be specified for your Amazon Lightsail container
 * services.
 *
 * The power specifies the amount of memory, the number of vCPUs, and the base price of the
 * container service.
 */
export const getContainerServicePowers: API.OperationMethod<
  GetContainerServicePowersRequest & RegionInput,
  GetContainerServicePowersResult,
  GetContainerServicePowersError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3184, __c199, 0) as any as S.Schema<GetContainerServicePowersRequest>,
  output: __S(3187, __c199, 3) as any as S.Schema<GetContainerServicePowersResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetContainerServicePowers",
  telemetry: TELEMETRY,
  span: "GetContainerServicePowers",
}));

export type GetContainerServicesError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about one or more of your Amazon Lightsail container services.
 */
export const getContainerServices: API.OperationMethod<
  GetContainerServicesRequest & RegionInput,
  ContainerServicesListResult,
  GetContainerServicesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3232, __c202, 0) as any as S.Schema<GetContainerServicesRequest>,
  output: __S(3234, __c202, 2) as any as S.Schema<ContainerServicesListResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetContainerServices",
  telemetry: TELEMETRY,
  span: "GetContainerServices",
}));

export type GetCostEstimateError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Retrieves information about the cost estimate for a specified resource. A cost estimate
 * will not generate for a resource that has been deleted.
 */
export const getCostEstimate: API.OperationMethod<
  GetCostEstimateRequest & RegionInput,
  GetCostEstimateResult,
  GetCostEstimateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3248, __c203, 0) as any as S.Schema<GetCostEstimateRequest>,
  output: __S(3256, __c203, 8) as any as S.Schema<GetCostEstimateResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCostEstimate",
  telemetry: TELEMETRY,
  span: "GetCostEstimate",
}));

export type GetDiskError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about a specific block storage disk.
 */
export const getDisk: API.OperationMethod<
  GetDiskRequest & RegionInput,
  GetDiskResult,
  GetDiskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3264, __c204, 0) as any as S.Schema<GetDiskRequest>,
  output: __S(3265, __c204, 1) as any as S.Schema<GetDiskResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDisk",
  telemetry: TELEMETRY,
  span: "GetDisk",
}));

export type GetDisksError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about all block storage disks in your AWS account and region.
 */
export const getDisks: API.OperationMethod<
  GetDisksRequest & RegionInput,
  GetDisksResult,
  GetDisksError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3296, __c206, 0) as any as S.Schema<GetDisksRequest>,
  output: __S(3297, __c206, 1) as any as S.Schema<GetDisksResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDisks",
  telemetry: TELEMETRY,
  span: "GetDisks",
}));

export type GetDiskSnapshotError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about a specific block storage disk snapshot.
 */
export const getDiskSnapshot: API.OperationMethod<
  GetDiskSnapshotRequest & RegionInput,
  GetDiskSnapshotResult,
  GetDiskSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3328, __c208, 0) as any as S.Schema<GetDiskSnapshotRequest>,
  output: __S(3329, __c208, 1) as any as S.Schema<GetDiskSnapshotResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDiskSnapshot",
  telemetry: TELEMETRY,
  span: "GetDiskSnapshot",
}));

export type GetDiskSnapshotsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about all block storage disk snapshots in your AWS account and
 * region.
 */
export const getDiskSnapshots: API.OperationMethod<
  GetDiskSnapshotsRequest & RegionInput,
  GetDiskSnapshotsResult,
  GetDiskSnapshotsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3360, __c210, 0) as any as S.Schema<GetDiskSnapshotsRequest>,
  output: __S(3362, __c210, 2) as any as S.Schema<GetDiskSnapshotsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDiskSnapshots",
  telemetry: TELEMETRY,
  span: "GetDiskSnapshots",
}));

export type GetDistributionBundlesError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the bundles that can be applied to your Amazon Lightsail content delivery network
 * (CDN) distributions.
 *
 * A distribution bundle specifies the monthly network transfer quota and monthly cost of
 * your distribution.
 */
export const getDistributionBundles: API.OperationMethod<
  GetDistributionBundlesRequest & RegionInput,
  GetDistributionBundlesResult,
  GetDistributionBundlesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3376, __c211, 0) as any as S.Schema<GetDistributionBundlesRequest>,
  output: __S(3379, __c211, 3) as any as S.Schema<GetDistributionBundlesResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDistributionBundles",
  telemetry: TELEMETRY,
  span: "GetDistributionBundles",
}));

export type GetDistributionLatestCacheResetError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the timestamp and status of the last cache reset of a specific Amazon Lightsail
 * content delivery network (CDN) distribution.
 */
export const getDistributionLatestCacheReset: API.OperationMethod<
  GetDistributionLatestCacheResetRequest & RegionInput,
  GetDistributionLatestCacheResetResult,
  GetDistributionLatestCacheResetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3392, __c212, 0) as any as S.Schema<GetDistributionLatestCacheResetRequest>,
  output: __S(3393, __c212, 1) as any as S.Schema<GetDistributionLatestCacheResetResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDistributionLatestCacheReset",
  telemetry: TELEMETRY,
  span: "GetDistributionLatestCacheReset",
}));

export type GetDistributionMetricDataError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the data points of a specific metric for an Amazon Lightsail content delivery
 * network (CDN) distribution.
 *
 * Metrics report the utilization of your resources, and the error counts generated by them.
 * Monitor and collect metric data regularly to maintain the reliability, availability, and
 * performance of your resources.
 */
export const getDistributionMetricData: API.OperationMethod<
  GetDistributionMetricDataRequest & RegionInput,
  GetDistributionMetricDataResult,
  GetDistributionMetricDataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3408, __c213, 0) as any as S.Schema<GetDistributionMetricDataRequest>,
  output: __S(2866, __c179, 2) as any as S.Schema<GetDistributionMetricDataResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDistributionMetricData",
  telemetry: TELEMETRY,
  span: "GetDistributionMetricData",
}));

export type GetDistributionsError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about one or more of your Amazon Lightsail content delivery network
 * (CDN) distributions.
 *
 * The `defaultRootObject` and `customErrorResponses` values are
 * returned only when you specify `distributionName` to retrieve a single
 * distribution. When you call `GetDistributions` without a distribution name to
 * list all distributions, these two fields aren't included in the response.
 */
export const getDistributions: API.OperationMethod<
  GetDistributionsRequest & RegionInput,
  GetDistributionsResult,
  GetDistributionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3424, __c214, 0) as any as S.Schema<GetDistributionsRequest>,
  output: __S(3426, __c214, 2) as any as S.Schema<GetDistributionsResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDistributions",
  telemetry: TELEMETRY,
  span: "GetDistributions",
}));

export type GetDomainError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about a specific domain recordset.
 */
export const getDomain: API.OperationMethod<
  GetDomainRequest & RegionInput,
  GetDomainResult,
  GetDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(16, __c1, 0) as any as S.Schema<GetDomainRequest>,
  output: __S(17, __c1, 1) as any as S.Schema<GetDomainResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDomain",
  telemetry: TELEMETRY,
  span: "GetDomain",
}));

export type GetDomainsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns a list of all domains in the user's account.
 */
export const getDomains: API.OperationMethod<
  GetDomainsRequest & RegionInput,
  GetDomainsResult,
  GetDomainsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(48, __c3, 0) as any as S.Schema<GetDomainsRequest>,
  output: __S(50, __c3, 2) as any as S.Schema<GetDomainsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDomains",
  telemetry: TELEMETRY,
  span: "GetDomains",
}));

export type GetExportSnapshotRecordsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns all export snapshot records created as a result of the export
 * snapshot operation.
 *
 * An export snapshot record can be used to create a new Amazon EC2 instance and its related
 * resources with the CreateCloudFormationStack
 * action.
 */
export const getExportSnapshotRecords: API.OperationMethod<
  GetExportSnapshotRecordsRequest & RegionInput,
  GetExportSnapshotRecordsResult,
  GetExportSnapshotRecordsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c4, 0) as any as S.Schema<GetExportSnapshotRecordsRequest>,
  output: __S(72, __c4, 8) as any as S.Schema<GetExportSnapshotRecordsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetExportSnapshotRecords",
  telemetry: TELEMETRY,
  span: "GetExportSnapshotRecords",
}));

export type GetInstanceError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about a specific Amazon Lightsail instance, which is a virtual private
 * server.
 */
export const getInstance: API.OperationMethod<
  GetInstanceRequest & RegionInput,
  GetInstanceResult,
  GetInstanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(80, __c5, 0) as any as S.Schema<GetInstanceRequest>,
  output: __S(81, __c5, 1) as any as S.Schema<GetInstanceResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetInstance",
  telemetry: TELEMETRY,
  span: "GetInstance",
}));

export type GetInstanceAccessDetailsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns temporary SSH keys you can use to connect to a specific virtual private server, or
 * *instance*.
 *
 * The `get instance access details` operation supports tag-based access control
 * via resource tags applied to the resource identified by `instance name`. For more
 * information, see the Amazon Lightsail Developer Guide.
 */
export const getInstanceAccessDetails: API.OperationMethod<
  GetInstanceAccessDetailsRequest & RegionInput,
  GetInstanceAccessDetailsResult,
  GetInstanceAccessDetailsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c8, 0) as any as S.Schema<GetInstanceAccessDetailsRequest>,
  output: __S(133, __c8, 5) as any as S.Schema<GetInstanceAccessDetailsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetInstanceAccessDetails",
  telemetry: TELEMETRY,
  span: "GetInstanceAccessDetails",
}));

export type GetInstanceMetricDataError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the data points for the specified Amazon Lightsail instance metric, given an
 * instance name.
 *
 * Metrics report the utilization of your resources, and the error counts generated by them.
 * Monitor and collect metric data regularly to maintain the reliability, availability, and
 * performance of your resources.
 */
export const getInstanceMetricData: API.OperationMethod<
  GetInstanceMetricDataRequest & RegionInput,
  GetInstanceMetricDataResult,
  GetInstanceMetricDataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(144, __c9, 0) as any as S.Schema<GetInstanceMetricDataRequest>,
  output: __S(2866, __c179, 2) as any as S.Schema<GetInstanceMetricDataResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetInstanceMetricData",
  telemetry: TELEMETRY,
  span: "GetInstanceMetricData",
}));

export type GetInstancePortStatesError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the firewall port states for a specific Amazon Lightsail instance, the IP addresses
 * allowed to connect to the instance through the ports, and the protocol.
 */
export const getInstancePortStates: API.OperationMethod<
  GetInstancePortStatesRequest & RegionInput,
  GetInstancePortStatesResult,
  GetInstancePortStatesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c10, 0) as any as S.Schema<GetInstancePortStatesRequest>,
  output: __S(163, __c10, 3) as any as S.Schema<GetInstancePortStatesResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetInstancePortStates",
  telemetry: TELEMETRY,
  span: "GetInstancePortStates",
}));

export type GetInstancesError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about all Amazon Lightsail virtual private servers, or
 * *instances*.
 */
export const getInstances: API.OperationMethod<
  GetInstancesRequest & RegionInput,
  GetInstancesResult,
  GetInstancesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(176, __c11, 0) as any as S.Schema<GetInstancesRequest>,
  output: __S(178, __c11, 2) as any as S.Schema<GetInstancesResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetInstances",
  telemetry: TELEMETRY,
  span: "GetInstances",
}));

export type GetInstanceSnapshotError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about a specific instance snapshot.
 */
export const getInstanceSnapshot: API.OperationMethod<
  GetInstanceSnapshotRequest & RegionInput,
  GetInstanceSnapshotResult,
  GetInstanceSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c12, 0) as any as S.Schema<GetInstanceSnapshotRequest>,
  output: __S(193, __c12, 1) as any as S.Schema<GetInstanceSnapshotResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetInstanceSnapshot",
  telemetry: TELEMETRY,
  span: "GetInstanceSnapshot",
}));

export type GetInstanceSnapshotsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns all instance snapshots for the user's account.
 */
export const getInstanceSnapshots: API.OperationMethod<
  GetInstanceSnapshotsRequest & RegionInput,
  GetInstanceSnapshotsResult,
  GetInstanceSnapshotsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c14, 0) as any as S.Schema<GetInstanceSnapshotsRequest>,
  output: __S(226, __c14, 2) as any as S.Schema<GetInstanceSnapshotsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetInstanceSnapshots",
  telemetry: TELEMETRY,
  span: "GetInstanceSnapshots",
}));

export type GetInstanceStateError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the state of a specific instance. Works on one instance at a time.
 */
export const getInstanceState: API.OperationMethod<
  GetInstanceStateRequest & RegionInput,
  GetInstanceStateResult,
  GetInstanceStateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(272, __c17, 0) as any as S.Schema<GetInstanceStateRequest>,
  output: __S(273, __c17, 1) as any as S.Schema<GetInstanceStateResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetInstanceState",
  telemetry: TELEMETRY,
  span: "GetInstanceState",
}));

export type GetKeyPairError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about a specific key pair.
 */
export const getKeyPair: API.OperationMethod<
  GetKeyPairRequest & RegionInput,
  GetKeyPairResult,
  GetKeyPairError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(288, __c18, 0) as any as S.Schema<GetKeyPairRequest>,
  output: __S(289, __c18, 1) as any as S.Schema<GetKeyPairResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetKeyPair",
  telemetry: TELEMETRY,
  span: "GetKeyPair",
}));

export type GetKeyPairsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about all key pairs in the user's account.
 */
export const getKeyPairs: API.OperationMethod<
  GetKeyPairsRequest & RegionInput,
  GetKeyPairsResult,
  GetKeyPairsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(304, __c19, 0) as any as S.Schema<GetKeyPairsRequest>,
  output: __S(306, __c19, 2) as any as S.Schema<GetKeyPairsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetKeyPairs",
  telemetry: TELEMETRY,
  span: "GetKeyPairs",
}));

export type GetLoadBalancerError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about the specified Lightsail load balancer.
 */
export const getLoadBalancer: API.OperationMethod<
  GetLoadBalancerRequest & RegionInput,
  GetLoadBalancerResult,
  GetLoadBalancerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(320, __c20, 0) as any as S.Schema<GetLoadBalancerRequest>,
  output: __S(321, __c20, 1) as any as S.Schema<GetLoadBalancerResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetLoadBalancer",
  telemetry: TELEMETRY,
  span: "GetLoadBalancer",
}));

export type GetLoadBalancerMetricDataError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about health metrics for your Lightsail load balancer.
 *
 * Metrics report the utilization of your resources, and the error counts generated by them.
 * Monitor and collect metric data regularly to maintain the reliability, availability, and
 * performance of your resources.
 */
export const getLoadBalancerMetricData: API.OperationMethod<
  GetLoadBalancerMetricDataRequest & RegionInput,
  GetLoadBalancerMetricDataResult,
  GetLoadBalancerMetricDataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c22, 0) as any as S.Schema<GetLoadBalancerMetricDataRequest>,
  output: __S(2866, __c179, 2) as any as S.Schema<GetLoadBalancerMetricDataResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetLoadBalancerMetricData",
  telemetry: TELEMETRY,
  span: "GetLoadBalancerMetricData",
}));

export type GetLoadBalancersError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about all load balancers in an account.
 */
export const getLoadBalancers: API.OperationMethod<
  GetLoadBalancersRequest & RegionInput,
  GetLoadBalancersResult,
  GetLoadBalancersError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(368, __c23, 0) as any as S.Schema<GetLoadBalancersRequest>,
  output: __S(370, __c23, 2) as any as S.Schema<GetLoadBalancersResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetLoadBalancers",
  telemetry: TELEMETRY,
  span: "GetLoadBalancers",
}));

export type GetLoadBalancerTlsCertificatesError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about the TLS certificates that are associated with the specified
 * Lightsail load balancer.
 *
 * TLS is just an updated, more secure version of Secure Socket Layer (SSL).
 *
 * You can have a maximum of 2 certificates associated with a Lightsail load balancer. One
 * is active and the other is inactive.
 */
export const getLoadBalancerTlsCertificates: API.OperationMethod<
  GetLoadBalancerTlsCertificatesRequest & RegionInput,
  GetLoadBalancerTlsCertificatesResult,
  GetLoadBalancerTlsCertificatesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(384, __c24, 0) as any as S.Schema<GetLoadBalancerTlsCertificatesRequest>,
  output: __S(392, __c24, 8) as any as S.Schema<GetLoadBalancerTlsCertificatesResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetLoadBalancerTlsCertificates",
  telemetry: TELEMETRY,
  span: "GetLoadBalancerTlsCertificates",
}));

export type GetLoadBalancerTlsPoliciesError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns a list of TLS security policies that you can apply to Lightsail load
 * balancers.
 *
 * For more information about load balancer TLS security policies, see Configuring TLS security policies on your Amazon Lightsail load
 * balancers in the *Amazon Lightsail Developer Guide*.
 */
export const getLoadBalancerTlsPolicies: API.OperationMethod<
  GetLoadBalancerTlsPoliciesRequest & RegionInput,
  GetLoadBalancerTlsPoliciesResult,
  GetLoadBalancerTlsPoliciesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(400, __c25, 0) as any as S.Schema<GetLoadBalancerTlsPoliciesRequest>,
  output: __S(403, __c25, 3) as any as S.Schema<GetLoadBalancerTlsPoliciesResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetLoadBalancerTlsPolicies",
  telemetry: TELEMETRY,
  span: "GetLoadBalancerTlsPolicies",
}));

export type GetOperationError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about a specific operation. Operations include events such as when you
 * create an instance, allocate a static IP, attach a static IP, and so on.
 */
export const getOperation: API.OperationMethod<
  GetOperationRequest & RegionInput,
  GetOperationResult,
  GetOperationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c26, 0) as any as S.Schema<GetOperationRequest>,
  output: __S(3216, __c201, 0) as any as S.Schema<GetOperationResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOperation",
  telemetry: TELEMETRY,
  span: "GetOperation",
}));

export type GetOperationsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about all operations.
 *
 * Results are returned from oldest to newest, up to a maximum of 200. Results can be paged
 * by making each subsequent call to `GetOperations` use the maximum (last)
 * `statusChangedAt` value from the previous request.
 */
export const getOperations: API.OperationMethod<
  GetOperationsRequest & RegionInput,
  GetOperationsResult,
  GetOperationsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(432, __c27, 0) as any as S.Schema<GetOperationsRequest>,
  output: __S(433, __c27, 1) as any as S.Schema<GetOperationsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOperations",
  telemetry: TELEMETRY,
  span: "GetOperations",
}));

export type GetOperationsForResourceError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Gets operations for a specific resource (an instance or a static IP).
 */
export const getOperationsForResource: API.OperationMethod<
  GetOperationsForResourceRequest & RegionInput,
  GetOperationsForResourceResult,
  GetOperationsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(464, __c29, 0) as any as S.Schema<GetOperationsForResourceRequest>,
  output: __S(465, __c29, 1) as any as S.Schema<GetOperationsForResourceResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOperationsForResource",
  telemetry: TELEMETRY,
  span: "GetOperationsForResource",
}));

export type GetProfileError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about the profile of the Amazon Lightsail account that makes the
 * request. The response includes the profile type and, for accounts enrolled in the Lightsail
 * partner program, the partner membership details.
 */
export const getProfile: API.OperationMethod<
  GetProfileRequest & RegionInput,
  GetProfileResult,
  GetProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c30, 0) as any as S.Schema<GetProfileRequest>,
  output: __S(482, __c30, 2) as any as S.Schema<GetProfileResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetProfile",
  telemetry: TELEMETRY,
  span: "GetProfile",
}));

export type GetRegionsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns a list of all valid regions for Amazon Lightsail. Use the include
 * availability zones parameter to also return the Availability Zones in a
 * region.
 */
export const getRegions: API.OperationMethod<
  GetRegionsRequest & RegionInput,
  GetRegionsResult,
  GetRegionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(496, __c31, 0) as any as S.Schema<GetRegionsRequest>,
  output: __S(498, __c31, 2) as any as S.Schema<GetRegionsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRegions",
  telemetry: TELEMETRY,
  span: "GetRegions",
}));

export type GetRelationalDatabaseError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about a specific database in Amazon Lightsail.
 */
export const getRelationalDatabase: API.OperationMethod<
  GetRelationalDatabaseRequest & RegionInput,
  GetRelationalDatabaseResult,
  GetRelationalDatabaseError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c32, 0) as any as S.Schema<GetRelationalDatabaseRequest>,
  output: __S(513, __c32, 1) as any as S.Schema<GetRelationalDatabaseResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRelationalDatabase",
  telemetry: TELEMETRY,
  span: "GetRelationalDatabase",
}));

export type GetRelationalDatabaseBlueprintsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns a list of available database blueprints in Amazon Lightsail. A blueprint describes
 * the major engine version of a database.
 *
 * You can use a blueprint ID to create a new database that runs a specific database
 * engine.
 */
export const getRelationalDatabaseBlueprints: API.OperationMethod<
  GetRelationalDatabaseBlueprintsRequest & RegionInput,
  GetRelationalDatabaseBlueprintsResult,
  GetRelationalDatabaseBlueprintsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c34, 0) as any as S.Schema<GetRelationalDatabaseBlueprintsRequest>,
  output: __S(547, __c34, 3) as any as S.Schema<GetRelationalDatabaseBlueprintsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRelationalDatabaseBlueprints",
  telemetry: TELEMETRY,
  span: "GetRelationalDatabaseBlueprints",
}));

export type GetRelationalDatabaseBundlesError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the list of bundles that are available in Amazon Lightsail. A bundle describes the
 * performance specifications for a database.
 *
 * You can use a bundle ID to create a new database with explicit performance
 * specifications.
 */
export const getRelationalDatabaseBundles: API.OperationMethod<
  GetRelationalDatabaseBundlesRequest & RegionInput,
  GetRelationalDatabaseBundlesResult,
  GetRelationalDatabaseBundlesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(560, __c35, 0) as any as S.Schema<GetRelationalDatabaseBundlesRequest>,
  output: __S(563, __c35, 3) as any as S.Schema<GetRelationalDatabaseBundlesResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRelationalDatabaseBundles",
  telemetry: TELEMETRY,
  span: "GetRelationalDatabaseBundles",
}));

export type GetRelationalDatabaseEventsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns a list of events for a specific database in Amazon Lightsail.
 */
export const getRelationalDatabaseEvents: API.OperationMethod<
  GetRelationalDatabaseEventsRequest & RegionInput,
  GetRelationalDatabaseEventsResult,
  GetRelationalDatabaseEventsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(576, __c36, 0) as any as S.Schema<GetRelationalDatabaseEventsRequest>,
  output: __S(579, __c36, 3) as any as S.Schema<GetRelationalDatabaseEventsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRelationalDatabaseEvents",
  telemetry: TELEMETRY,
  span: "GetRelationalDatabaseEvents",
}));

export type GetRelationalDatabaseLogEventsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns a list of log events for a database in Amazon Lightsail.
 */
export const getRelationalDatabaseLogEvents: API.OperationMethod<
  GetRelationalDatabaseLogEventsRequest & RegionInput,
  GetRelationalDatabaseLogEventsResult,
  GetRelationalDatabaseLogEventsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(592, __c37, 0) as any as S.Schema<GetRelationalDatabaseLogEventsRequest>,
  output: __S(593, __c37, 1) as any as S.Schema<GetRelationalDatabaseLogEventsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRelationalDatabaseLogEvents",
  telemetry: TELEMETRY,
  span: "GetRelationalDatabaseLogEvents",
}));

export type GetRelationalDatabaseLogStreamsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns a list of available log streams for a specific database in Amazon Lightsail.
 */
export const getRelationalDatabaseLogStreams: API.OperationMethod<
  GetRelationalDatabaseLogStreamsRequest & RegionInput,
  GetRelationalDatabaseLogStreamsResult,
  GetRelationalDatabaseLogStreamsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c38, 0) as any as S.Schema<GetRelationalDatabaseLogStreamsRequest>,
  output: __S(609, __c38, 1) as any as S.Schema<GetRelationalDatabaseLogStreamsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRelationalDatabaseLogStreams",
  telemetry: TELEMETRY,
  span: "GetRelationalDatabaseLogStreams",
}));

export type GetRelationalDatabaseMasterUserPasswordError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the current, previous, or pending versions of the master user password for a
 * Lightsail database.
 *
 * The `GetRelationalDatabaseMasterUserPassword` operation supports tag-based
 * access control via resource tags applied to the resource identified by
 * relationalDatabaseName.
 */
export const getRelationalDatabaseMasterUserPassword: API.OperationMethod<
  GetRelationalDatabaseMasterUserPasswordRequest & RegionInput,
  GetRelationalDatabaseMasterUserPasswordResult,
  GetRelationalDatabaseMasterUserPasswordError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(624, __c39, 0) as any as S.Schema<GetRelationalDatabaseMasterUserPasswordRequest>,
  output: __S(625, __c39, 1) as any as S.Schema<GetRelationalDatabaseMasterUserPasswordResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRelationalDatabaseMasterUserPassword",
  telemetry: TELEMETRY,
  span: "GetRelationalDatabaseMasterUserPassword",
}));

export type GetRelationalDatabaseMetricDataError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns the data points of the specified metric for a database in Amazon Lightsail.
 *
 * Metrics report the utilization of your resources, and the error counts generated by them.
 * Monitor and collect metric data regularly to maintain the reliability, availability, and
 * performance of your resources.
 */
export const getRelationalDatabaseMetricData: API.OperationMethod<
  GetRelationalDatabaseMetricDataRequest & RegionInput,
  GetRelationalDatabaseMetricDataResult,
  GetRelationalDatabaseMetricDataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(656, __c41, 0) as any as S.Schema<GetRelationalDatabaseMetricDataRequest>,
  output: __S(2866, __c179, 2) as any as S.Schema<GetRelationalDatabaseMetricDataResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRelationalDatabaseMetricData",
  telemetry: TELEMETRY,
  span: "GetRelationalDatabaseMetricData",
}));

export type GetRelationalDatabaseParametersError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns all of the runtime parameters offered by the underlying database software, or
 * engine, for a specific database in Amazon Lightsail.
 *
 * In addition to the parameter names and values, this operation returns other information
 * about each parameter. This information includes whether changes require a reboot, whether the
 * parameter is modifiable, the allowed values, and the data types.
 */
export const getRelationalDatabaseParameters: API.OperationMethod<
  GetRelationalDatabaseParametersRequest & RegionInput,
  GetRelationalDatabaseParametersResult,
  GetRelationalDatabaseParametersError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(672, __c42, 0) as any as S.Schema<GetRelationalDatabaseParametersRequest>,
  output: __S(673, __c42, 1) as any as S.Schema<GetRelationalDatabaseParametersResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRelationalDatabaseParameters",
  telemetry: TELEMETRY,
  span: "GetRelationalDatabaseParameters",
}));

export type GetRelationalDatabasesError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about all of your databases in Amazon Lightsail.
 */
export const getRelationalDatabases: API.OperationMethod<
  GetRelationalDatabasesRequest & RegionInput,
  GetRelationalDatabasesResult,
  GetRelationalDatabasesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(704, __c44, 0) as any as S.Schema<GetRelationalDatabasesRequest>,
  output: __S(706, __c44, 2) as any as S.Schema<GetRelationalDatabasesResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRelationalDatabases",
  telemetry: TELEMETRY,
  span: "GetRelationalDatabases",
}));

export type GetRelationalDatabaseSnapshotError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about a specific database snapshot in Amazon Lightsail.
 */
export const getRelationalDatabaseSnapshot: API.OperationMethod<
  GetRelationalDatabaseSnapshotRequest & RegionInput,
  GetRelationalDatabaseSnapshotResult,
  GetRelationalDatabaseSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(720, __c45, 0) as any as S.Schema<GetRelationalDatabaseSnapshotRequest>,
  output: __S(721, __c45, 1) as any as S.Schema<GetRelationalDatabaseSnapshotResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRelationalDatabaseSnapshot",
  telemetry: TELEMETRY,
  span: "GetRelationalDatabaseSnapshot",
}));

export type GetRelationalDatabaseSnapshotsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about all of your database snapshots in Amazon Lightsail.
 */
export const getRelationalDatabaseSnapshots: API.OperationMethod<
  GetRelationalDatabaseSnapshotsRequest & RegionInput,
  GetRelationalDatabaseSnapshotsResult,
  GetRelationalDatabaseSnapshotsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(752, __c47, 0) as any as S.Schema<GetRelationalDatabaseSnapshotsRequest>,
  output: __S(754, __c47, 2) as any as S.Schema<GetRelationalDatabaseSnapshotsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRelationalDatabaseSnapshots",
  telemetry: TELEMETRY,
  span: "GetRelationalDatabaseSnapshots",
}));

export type GetSetupHistoryError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns detailed information for five of the most recent `SetupInstanceHttps`
 * requests that were ran on the target instance.
 */
export const getSetupHistory: API.OperationMethod<
  GetSetupHistoryRequest & RegionInput,
  GetSetupHistoryResult,
  GetSetupHistoryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(768, __c48, 0) as any as S.Schema<GetSetupHistoryRequest>,
  output: __S(775, __c48, 7) as any as S.Schema<GetSetupHistoryResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSetupHistory",
  telemetry: TELEMETRY,
  span: "GetSetupHistory",
}));

export type GetStaticIpError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about an Amazon Lightsail static IP.
 */
export const getStaticIp: API.OperationMethod<
  GetStaticIpRequest & RegionInput,
  GetStaticIpResult,
  GetStaticIpError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(784, __c49, 0) as any as S.Schema<GetStaticIpRequest>,
  output: __S(785, __c49, 1) as any as S.Schema<GetStaticIpResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetStaticIp",
  telemetry: TELEMETRY,
  span: "GetStaticIp",
}));

export type GetStaticIpsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about all static IPs in the user's account.
 */
export const getStaticIps: API.OperationMethod<
  GetStaticIpsRequest & RegionInput,
  GetStaticIpsResult,
  GetStaticIpsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(816, __c51, 0) as any as S.Schema<GetStaticIpsRequest>,
  output: __S(818, __c51, 2) as any as S.Schema<GetStaticIpsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetStaticIps",
  telemetry: TELEMETRY,
  span: "GetStaticIps",
}));

export type GetSubdomainsError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns information about one or more of your Lightsail subdomains.
 *
 * When you don't specify a subdomain, the response lists your top-level subdomains, and
 * each top-level subdomain includes its nested subdomains.
 *
 * The results are paginated. To get the next page of results, use the `pageToken`
 * parameter.
 */
export const getSubdomains: API.OperationMethod<
  GetSubdomainsRequest & RegionInput,
  GetSubdomainsResult,
  GetSubdomainsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(832, __c52, 0) as any as S.Schema<GetSubdomainsRequest>,
  output: __S(833, __c52, 1) as any as S.Schema<GetSubdomainsResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSubdomains",
  telemetry: TELEMETRY,
  span: "GetSubdomains",
}));

export type ImportKeyPairError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Imports a public SSH key from a specific key pair.
 */
export const importKeyPair: API.OperationMethod<
  ImportKeyPairRequest & RegionInput,
  ImportKeyPairResult,
  ImportKeyPairError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(848, __c53, 0) as any as S.Schema<ImportKeyPairRequest>,
  output: __S(3216, __c201, 0) as any as S.Schema<ImportKeyPairResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ImportKeyPair",
  telemetry: TELEMETRY,
  span: "ImportKeyPair",
}));

export type IsVpcPeeredError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Returns a Boolean value indicating whether your Lightsail VPC is peered.
 */
export const isVpcPeered: API.OperationMethod<
  IsVpcPeeredRequest & RegionInput,
  IsVpcPeeredResult,
  IsVpcPeeredError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(880, __c55, 0) as any as S.Schema<IsVpcPeeredRequest>,
  output: __S(881, __c55, 1) as any as S.Schema<IsVpcPeeredResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "IsVpcPeered",
  telemetry: TELEMETRY,
  span: "IsVpcPeered",
}));

export type OpenInstancePublicPortsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Opens ports for a specific Amazon Lightsail instance, and specifies the IP addresses
 * allowed to connect to the instance through the ports, and the protocol.
 *
 * The `OpenInstancePublicPorts` action supports tag-based access control via
 * resource tags applied to the resource identified by `instanceName`. For more
 * information, see the Amazon Lightsail Developer Guide.
 */
export const openInstancePublicPorts: API.OperationMethod<
  OpenInstancePublicPortsRequest & RegionInput,
  OpenInstancePublicPortsResult,
  OpenInstancePublicPortsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(896, __c56, 0) as any as S.Schema<OpenInstancePublicPortsRequest>,
  output: __S(3216, __c201, 0) as any as S.Schema<OpenInstancePublicPortsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "OpenInstancePublicPorts",
  telemetry: TELEMETRY,
  span: "OpenInstancePublicPorts",
}));

export type PeerVpcError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Peers the Lightsail VPC with the user's default VPC.
 */
export const peerVpc: API.OperationMethod<
  PeerVpcRequest & RegionInput,
  PeerVpcResult,
  PeerVpcError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(912, __c57, 0) as any as S.Schema<PeerVpcRequest>,
  output: __S(3216, __c201, 0) as any as S.Schema<PeerVpcResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PeerVpc",
  telemetry: TELEMETRY,
  span: "PeerVpc",
}));

export type PutAlarmError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates or updates an alarm, and associates it with the specified metric.
 *
 * An alarm is used to monitor a single metric for one of your resources. When a metric
 * condition is met, the alarm can notify you by email, SMS text message, and a banner displayed
 * on the Amazon Lightsail console. For more information, see Alarms
 * in Amazon Lightsail.
 *
 * When this action creates an alarm, the alarm state is immediately set to
 * `INSUFFICIENT_DATA`. The alarm is then evaluated and its state is set
 * appropriately. Any actions associated with the new state are then executed.
 *
 * When you update an existing alarm, its state is left unchanged, but the update completely
 * overwrites the previous configuration of the alarm. The alarm is then evaluated with the
 * updated configuration.
 *
 * The `put alarm` operation supports tag-based access control via request
 * tags. For more information, see the Lightsail Developer Guide.
 */
export const putAlarm: API.OperationMethod<
  PutAlarmRequest & RegionInput,
  PutAlarmResult,
  PutAlarmError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(928, __c58, 0) as any as S.Schema<PutAlarmRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<PutAlarmResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutAlarm",
  telemetry: TELEMETRY,
  span: "PutAlarm",
}));

export type PutInstancePublicPortsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Opens ports for a specific Amazon Lightsail instance, and specifies the IP addresses
 * allowed to connect to the instance through the ports, and the protocol. This action also
 * closes all currently open ports that are not included in the request. Include all of the ports
 * and the protocols you want to open in your `PutInstancePublicPorts`request. Or use
 * the `OpenInstancePublicPorts` action to open ports without closing currently open
 * ports.
 *
 * The `PutInstancePublicPorts` action supports tag-based access control via
 * resource tags applied to the resource identified by `instanceName`. For more
 * information, see the Amazon Lightsail Developer Guide.
 */
export const putInstancePublicPorts: API.OperationMethod<
  PutInstancePublicPortsRequest & RegionInput,
  PutInstancePublicPortsResult,
  PutInstancePublicPortsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(945, __c59, 1) as any as S.Schema<PutInstancePublicPortsRequest>,
  output: __S(3216, __c201, 0) as any as S.Schema<PutInstancePublicPortsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutInstancePublicPorts",
  telemetry: TELEMETRY,
  span: "PutInstancePublicPorts",
}));

export type RebootInstanceError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Restarts a specific instance.
 *
 * The `reboot instance` operation supports tag-based access control via resource
 * tags applied to the resource identified by `instance name`. For more information,
 * see the Amazon Lightsail Developer Guide.
 */
export const rebootInstance: API.OperationMethod<
  RebootInstanceRequest & RegionInput,
  RebootInstanceResult,
  RebootInstanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(960, __c60, 0) as any as S.Schema<RebootInstanceRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<RebootInstanceResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RebootInstance",
  telemetry: TELEMETRY,
  span: "RebootInstance",
}));

export type RebootRelationalDatabaseError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Restarts a specific database in Amazon Lightsail.
 *
 * The `reboot relational database` operation supports tag-based access control
 * via resource tags applied to the resource identified by relationalDatabaseName. For more
 * information, see the Amazon Lightsail Developer Guide.
 */
export const rebootRelationalDatabase: API.OperationMethod<
  RebootRelationalDatabaseRequest & RegionInput,
  RebootRelationalDatabaseResult,
  RebootRelationalDatabaseError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(976, __c61, 0) as any as S.Schema<RebootRelationalDatabaseRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<RebootRelationalDatabaseResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RebootRelationalDatabase",
  telemetry: TELEMETRY,
  span: "RebootRelationalDatabase",
}));

export type RegisterContainerImageError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Registers a container image to your Amazon Lightsail container service.
 *
 * This action is not required if you install and use the Lightsail Control
 * (lightsailctl) plugin to push container images to your Lightsail container service. For
 * more information, see Pushing and managing container images on your Amazon Lightsail container services
 * in the *Amazon Lightsail Developer Guide*.
 *
 * Amazon Lightsail container services run on the `x86_64` architecture. You
 * must build a `linux/amd64` image. This matters most if you build on
 * an `arm64` machine, such as a Mac with Apple silicon or a Graviton instance. Add
 * the `--platform linux/amd64` option to your `docker build` command.
 * Containers built for another platform fail to start, and the deployment fails.
 */
export const registerContainerImage: API.OperationMethod<
  RegisterContainerImageRequest & RegionInput,
  RegisterContainerImageResult,
  RegisterContainerImageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(992, __c62, 0) as any as S.Schema<RegisterContainerImageRequest>,
  output: __S(993, __c62, 1) as any as S.Schema<RegisterContainerImageResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RegisterContainerImage",
  telemetry: TELEMETRY,
  span: "RegisterContainerImage",
}));

export type ReleaseStaticIpError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes a specific static IP from your account.
 */
export const releaseStaticIp: API.OperationMethod<
  ReleaseStaticIpRequest & RegionInput,
  ReleaseStaticIpResult,
  ReleaseStaticIpError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1008, __c63, 0) as any as S.Schema<ReleaseStaticIpRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<ReleaseStaticIpResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ReleaseStaticIp",
  telemetry: TELEMETRY,
  span: "ReleaseStaticIp",
}));

export type ResetDistributionCacheError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes currently cached content from your Amazon Lightsail content delivery network (CDN)
 * distribution.
 *
 * After resetting the cache, the next time a content request is made, your distribution
 * pulls, serves, and caches it from the origin.
 */
export const resetDistributionCache: API.OperationMethod<
  ResetDistributionCacheRequest & RegionInput,
  ResetDistributionCacheResult,
  ResetDistributionCacheError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1024, __c64, 0) as any as S.Schema<ResetDistributionCacheRequest>,
  output: __S(1025, __c64, 1) as any as S.Schema<ResetDistributionCacheResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ResetDistributionCache",
  telemetry: TELEMETRY,
  span: "ResetDistributionCache",
}));

export type SendContactMethodVerificationError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Sends a verification request to an email contact method to ensure it's owned by the
 * requester. SMS contact methods don't need to be verified.
 *
 * A contact method is used to send you notifications about your Amazon Lightsail resources.
 * You can add one email address and one mobile phone number contact method in each Amazon Web Services Region. However, SMS text messaging is not supported in some Amazon Web Services
 * Regions, and SMS text messages cannot be sent to some countries/regions. For more information,
 * see Notifications in Amazon Lightsail.
 *
 * A verification request is sent to the contact method when you initially create it. Use
 * this action to send another verification request if a previous verification request was
 * deleted, or has expired.
 *
 * Notifications are not sent to an email contact method until after it is verified, and
 * confirmed as valid.
 */
export const sendContactMethodVerification: API.OperationMethod<
  SendContactMethodVerificationRequest & RegionInput,
  SendContactMethodVerificationResult,
  SendContactMethodVerificationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1072, __c67, 0) as any as S.Schema<SendContactMethodVerificationRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<SendContactMethodVerificationResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SendContactMethodVerification",
  telemetry: TELEMETRY,
  span: "SendContactMethodVerification",
}));

export type SetIpAddressTypeError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Sets the IP address type for an Amazon Lightsail resource.
 *
 * Use this action to enable dual-stack for a resource, which enables IPv4 and IPv6 for the
 * specified resource. Alternately, you can use this action to disable dual-stack, and enable
 * IPv4 only.
 */
export const setIpAddressType: API.OperationMethod<
  SetIpAddressTypeRequest & RegionInput,
  SetIpAddressTypeResult,
  SetIpAddressTypeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1088, __c68, 0) as any as S.Schema<SetIpAddressTypeRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<SetIpAddressTypeResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetIpAddressType",
  telemetry: TELEMETRY,
  span: "SetIpAddressType",
}));

export type SetResourceAccessForBucketError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Sets the Amazon Lightsail resources that can access the specified Lightsail
 * bucket.
 *
 * Lightsail buckets currently support setting access for Lightsail instances in the same
 * Amazon Web Services Region.
 */
export const setResourceAccessForBucket: API.OperationMethod<
  SetResourceAccessForBucketRequest & RegionInput,
  SetResourceAccessForBucketResult,
  SetResourceAccessForBucketError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1104, __c69, 0) as any as S.Schema<SetResourceAccessForBucketRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<SetResourceAccessForBucketResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetResourceAccessForBucket",
  telemetry: TELEMETRY,
  span: "SetResourceAccessForBucket",
}));

export type SetupInstanceHttpsError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Creates an SSL/TLS certificate that secures traffic for your website. After the
 * certificate is created, it is installed on the specified Lightsail instance.
 *
 * If you provide more than one domain name in the request, at least one name must be less
 * than or equal to 63 characters in length.
 */
export const setupInstanceHttps: API.OperationMethod<
  SetupInstanceHttpsRequest & RegionInput,
  SetupInstanceHttpsResult,
  SetupInstanceHttpsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1120, __c70, 0) as any as S.Schema<SetupInstanceHttpsRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<SetupInstanceHttpsResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetupInstanceHttps",
  telemetry: TELEMETRY,
  span: "SetupInstanceHttps",
}));

export type StartGUISessionError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Initiates a graphical user interface (GUI) session that's used to access a virtual
 * computer's operating system and application. The session will be active for 1 hour. Use this
 * action to resume the session after it expires.
 */
export const startGUISession: API.OperationMethod<
  StartGUISessionRequest & RegionInput,
  StartGUISessionResult,
  StartGUISessionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1136, __c71, 0) as any as S.Schema<StartGUISessionRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<StartGUISessionResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartGUISession",
  telemetry: TELEMETRY,
  span: "StartGUISession",
}));

export type StartInstanceError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Starts a specific Amazon Lightsail instance from a stopped state. To restart an instance,
 * use the `reboot instance` operation.
 *
 * When you start a stopped instance, Lightsail assigns a new public IP address to the
 * instance. To use the same IP address after stopping and starting an instance, create a
 * static IP address and attach it to the instance. For more information, see the Amazon Lightsail Developer Guide.
 *
 * The `start instance` operation supports tag-based access control via resource
 * tags applied to the resource identified by `instance name`. For more information,
 * see the Amazon Lightsail Developer Guide.
 */
export const startInstance: API.OperationMethod<
  StartInstanceRequest & RegionInput,
  StartInstanceResult,
  StartInstanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1153, __c72, 1) as any as S.Schema<StartInstanceRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<StartInstanceResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartInstance",
  telemetry: TELEMETRY,
  span: "StartInstance",
}));

export type StartRelationalDatabaseError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Starts a specific database from a stopped state in Amazon Lightsail. To restart a database,
 * use the `reboot relational database` operation.
 *
 * The `start relational database` operation supports tag-based access control via
 * resource tags applied to the resource identified by relationalDatabaseName. For more
 * information, see the Amazon Lightsail Developer Guide.
 */
export const startRelationalDatabase: API.OperationMethod<
  StartRelationalDatabaseRequest & RegionInput,
  StartRelationalDatabaseResult,
  StartRelationalDatabaseError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1168, __c73, 0) as any as S.Schema<StartRelationalDatabaseRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<StartRelationalDatabaseResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartRelationalDatabase",
  telemetry: TELEMETRY,
  span: "StartRelationalDatabase",
}));

export type StopGUISessionError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Terminates a web-based Amazon DCV session that's used to access a virtual computer's
 * operating system or application. The session will close and any unsaved data will be
 * lost.
 */
export const stopGUISession: API.OperationMethod<
  StopGUISessionRequest & RegionInput,
  StopGUISessionResult,
  StopGUISessionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1184, __c74, 0) as any as S.Schema<StopGUISessionRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<StopGUISessionResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopGUISession",
  telemetry: TELEMETRY,
  span: "StopGUISession",
}));

export type StopInstanceError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Stops a specific Amazon Lightsail instance that is currently running.
 *
 * When you start a stopped instance, Lightsail assigns a new public IP address to the
 * instance. To use the same IP address after stopping and starting an instance, create a
 * static IP address and attach it to the instance. For more information, see the Amazon Lightsail Developer Guide.
 *
 * The `stop instance` operation supports tag-based access control via resource
 * tags applied to the resource identified by `instance name`. For more information,
 * see the Amazon Lightsail Developer Guide.
 */
export const stopInstance: API.OperationMethod<
  StopInstanceRequest & RegionInput,
  StopInstanceResult,
  StopInstanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1200, __c75, 0) as any as S.Schema<StopInstanceRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<StopInstanceResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopInstance",
  telemetry: TELEMETRY,
  span: "StopInstance",
}));

export type StopRelationalDatabaseError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Stops a specific database that is currently running in Amazon Lightsail.
 *
 * If you don't manually start your database instance after it has been stopped for seven
 * consecutive days, Amazon Lightsail automatically starts it for you. This action helps ensure
 * that your database instance doesn't fall behind on any required maintenance updates.
 *
 * The `stop relational database` operation supports tag-based access control via
 * resource tags applied to the resource identified by relationalDatabaseName. For more
 * information, see the Amazon Lightsail Developer Guide.
 */
export const stopRelationalDatabase: API.OperationMethod<
  StopRelationalDatabaseRequest & RegionInput,
  StopRelationalDatabaseResult,
  StopRelationalDatabaseError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1216, __c76, 0) as any as S.Schema<StopRelationalDatabaseRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<StopRelationalDatabaseResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopRelationalDatabase",
  telemetry: TELEMETRY,
  span: "StopRelationalDatabase",
}));

export type TagResourceError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Adds one or more tags to the specified Amazon Lightsail resource. Each resource can have a
 * maximum of 50 tags. Each tag consists of a key and an optional value. Tag keys must be unique
 * per resource. For more information about tags, see the Amazon Lightsail Developer Guide.
 *
 * The `tag resource` operation supports tag-based access control via request tags
 * and resource tags applied to the resource identified by `resource name`. For more
 * information, see the Amazon Lightsail Developer Guide.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResult,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1248, __c78, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<TagResourceResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagResource",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type TestAlarmError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Tests an alarm by displaying a banner on the Amazon Lightsail console. If a notification
 * trigger is configured for the specified alarm, the test also sends a notification to the
 * notification protocol (`Email` and/or `SMS`) configured for the
 * alarm.
 *
 * An alarm is used to monitor a single metric for one of your resources. When a metric
 * condition is met, the alarm can notify you by email, SMS text message, and a banner displayed
 * on the Amazon Lightsail console. For more information, see Alarms
 * in Amazon Lightsail.
 */
export const testAlarm: API.OperationMethod<
  TestAlarmRequest & RegionInput,
  TestAlarmResult,
  TestAlarmError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1264, __c79, 0) as any as S.Schema<TestAlarmRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<TestAlarmResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TestAlarm",
  telemetry: TELEMETRY,
  span: "TestAlarm",
}));

export type UnpeerVpcError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Unpeers the Lightsail VPC from the user's default VPC.
 */
export const unpeerVpc: API.OperationMethod<
  UnpeerVpcRequest & RegionInput,
  UnpeerVpcResult,
  UnpeerVpcError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1280, __c80, 0) as any as S.Schema<UnpeerVpcRequest>,
  output: __S(3216, __c201, 0) as any as S.Schema<UnpeerVpcResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UnpeerVpc",
  telemetry: TELEMETRY,
  span: "UnpeerVpc",
}));

export type UntagResourceError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Deletes the specified set of tag keys and their values from the specified Amazon Lightsail
 * resource.
 *
 * The `untag resource` operation supports tag-based access control via request
 * tags and resource tags applied to the resource identified by `resource name`. For
 * more information, see the Amazon Lightsail Developer Guide.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResult,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1296, __c81, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<UntagResourceResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateBucketError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Updates an existing Amazon Lightsail bucket.
 *
 * Use this action to update the configuration of an existing bucket, such as versioning,
 * public accessibility, and the Amazon Web Services accounts that can access the bucket.
 */
export const updateBucket: API.OperationMethod<
  UpdateBucketRequest & RegionInput,
  UpdateBucketResult,
  UpdateBucketError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1312, __c82, 0) as any as S.Schema<UpdateBucketRequest>,
  output: __S(1424, __c89, 0) as any as S.Schema<UpdateBucketResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateBucket",
  telemetry: TELEMETRY,
  span: "UpdateBucket",
}));

export type UpdateBucketBundleError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Updates the bundle, or storage plan, of an existing Amazon Lightsail bucket.
 *
 * A bucket bundle specifies the monthly cost, storage space, and data transfer quota for a
 * bucket. You can update a bucket's bundle only one time within a monthly Amazon Web Services
 * billing cycle. To determine if you can update a bucket's bundle, use the GetBuckets action. The
 * `ableToUpdateBundle` parameter in the response will indicate whether you can
 * currently update a bucket's bundle.
 *
 * Update a bucket's bundle if it's consistently going over its storage space or data
 * transfer quota, or if a bucket's usage is consistently in the lower range of its storage space
 * or data transfer quota. Due to the unpredictable usage fluctuations that a bucket might
 * experience, we strongly recommend that you update a bucket's bundle only as a long-term
 * strategy, instead of as a short-term, monthly cost-cutting measure. Choose a bucket bundle
 * that will provide the bucket with ample storage space and data transfer for a long time to
 * come.
 */
export const updateBucketBundle: API.OperationMethod<
  UpdateBucketBundleRequest & RegionInput,
  UpdateBucketBundleResult,
  UpdateBucketBundleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1328, __c83, 0) as any as S.Schema<UpdateBucketBundleRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<UpdateBucketBundleResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateBucketBundle",
  telemetry: TELEMETRY,
  span: "UpdateBucketBundle",
}));

export type UpdateContainerServiceError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Updates the configuration of your Amazon Lightsail container service, such as its power,
 * scale, and public domain names.
 */
export const updateContainerService: API.OperationMethod<
  UpdateContainerServiceRequest & RegionInput,
  UpdateContainerServiceResult,
  UpdateContainerServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1344, __c84, 0) as any as S.Schema<UpdateContainerServiceRequest>,
  output: __S(1712, __c107, 0) as any as S.Schema<UpdateContainerServiceResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateContainerService",
  telemetry: TELEMETRY,
  span: "UpdateContainerService",
}));

export type UpdateDistributionError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Updates an existing Amazon Lightsail content delivery network (CDN) distribution.
 *
 * Use this action to update the configuration of your existing distribution.
 */
export const updateDistribution: API.OperationMethod<
  UpdateDistributionRequest & RegionInput,
  UpdateDistributionResult,
  UpdateDistributionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1360, __c85, 0) as any as S.Schema<UpdateDistributionRequest>,
  output: __S(3216, __c201, 0) as any as S.Schema<UpdateDistributionResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateDistribution",
  telemetry: TELEMETRY,
  span: "UpdateDistribution",
}));

export type UpdateDistributionBundleError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Updates the bundle of your Amazon Lightsail content delivery network (CDN)
 * distribution.
 *
 * A distribution bundle specifies the monthly network transfer quota and monthly cost of
 * your distribution.
 *
 * Update your distribution's bundle if your distribution is going over its monthly network
 * transfer quota and is incurring an overage fee.
 *
 * You can update your distribution's bundle only one time within your monthly Amazon Web Services billing cycle. To determine if you can update your distribution's bundle, use the
 * `GetDistributions` action. The `ableToUpdateBundle` parameter in the
 * result will indicate whether you can currently update your distribution's bundle.
 */
export const updateDistributionBundle: API.OperationMethod<
  UpdateDistributionBundleRequest & RegionInput,
  UpdateDistributionBundleResult,
  UpdateDistributionBundleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1376, __c86, 0) as any as S.Schema<UpdateDistributionBundleRequest>,
  output: __S(3216, __c201, 0) as any as S.Schema<UpdateDistributionBundleResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateDistributionBundle",
  telemetry: TELEMETRY,
  span: "UpdateDistributionBundle",
}));

export type UpdateDomainEntryError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Updates a domain recordset after it is created.
 *
 * The `update domain entry` operation supports tag-based access control via
 * resource tags applied to the resource identified by `domain name`. For more
 * information, see the Amazon Lightsail Developer Guide.
 */
export const updateDomainEntry: API.OperationMethod<
  UpdateDomainEntryRequest & RegionInput,
  UpdateDomainEntryResult,
  UpdateDomainEntryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1392, __c87, 0) as any as S.Schema<UpdateDomainEntryRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<UpdateDomainEntryResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateDomainEntry",
  telemetry: TELEMETRY,
  span: "UpdateDomainEntry",
}));

export type UpdateInstanceMetadataOptionsError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Modifies the Amazon Lightsail instance metadata parameters on a running or stopped
 * instance. When you modify the parameters on a running instance, the `GetInstance`
 * or `GetInstances` API operation initially responds with a state of
 * `pending`. After the parameter modifications are successfully applied, the state
 * changes to `applied` in subsequent `GetInstance` or
 * `GetInstances` API calls. For more information, see Use IMDSv2 with an Amazon Lightsail instance in the *Amazon Lightsail Developer Guide*.
 */
export const updateInstanceMetadataOptions: API.OperationMethod<
  UpdateInstanceMetadataOptionsRequest & RegionInput,
  UpdateInstanceMetadataOptionsResult,
  UpdateInstanceMetadataOptionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1472, __c92, 0) as any as S.Schema<UpdateInstanceMetadataOptionsRequest>,
  output: __S(3216, __c201, 0) as any as S.Schema<UpdateInstanceMetadataOptionsResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateInstanceMetadataOptions",
  telemetry: TELEMETRY,
  span: "UpdateInstanceMetadataOptions",
}));

export type UpdateLoadBalancerAttributeError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Updates the specified attribute for a load balancer. You can only update one attribute at
 * a time.
 *
 * The `update load balancer attribute` operation supports tag-based access
 * control via resource tags applied to the resource identified by load balancer
 * name. For more information, see the Amazon Lightsail Developer Guide.
 */
export const updateLoadBalancerAttribute: API.OperationMethod<
  UpdateLoadBalancerAttributeRequest & RegionInput,
  UpdateLoadBalancerAttributeResult,
  UpdateLoadBalancerAttributeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1488, __c93, 0) as any as S.Schema<UpdateLoadBalancerAttributeRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<UpdateLoadBalancerAttributeResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateLoadBalancerAttribute",
  telemetry: TELEMETRY,
  span: "UpdateLoadBalancerAttribute",
}));

export type UpdateRelationalDatabaseError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Allows the update of one or more attributes of a database in Amazon Lightsail.
 *
 * Updates are applied immediately, or in cases where the updates could result in an outage,
 * are applied during the database's predefined maintenance window.
 *
 * The `update relational database` operation supports tag-based access control
 * via resource tags applied to the resource identified by relationalDatabaseName. For more
 * information, see the Amazon Lightsail Developer Guide.
 */
export const updateRelationalDatabase: API.OperationMethod<
  UpdateRelationalDatabaseRequest & RegionInput,
  UpdateRelationalDatabaseResult,
  UpdateRelationalDatabaseError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1504, __c94, 0) as any as S.Schema<UpdateRelationalDatabaseRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<UpdateRelationalDatabaseResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateRelationalDatabase",
  telemetry: TELEMETRY,
  span: "UpdateRelationalDatabase",
}));

export type UpdateRelationalDatabaseParametersError =
  | AccessDeniedException
  | AccountSetupInProgressException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | RegionSetupInProgressException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Allows the update of one or more parameters of a database in Amazon Lightsail.
 *
 * Parameter updates don't cause outages; therefore, their application is not subject to the
 * preferred maintenance window. However, there are two ways in which parameter updates are
 * applied: `dynamic` or `pending-reboot`. Parameters marked with a
 * `dynamic` apply type are applied immediately. Parameters marked with a
 * `pending-reboot` apply type are applied only after the database is rebooted using
 * the `reboot relational database` operation.
 *
 * The `update relational database parameters` operation supports tag-based access
 * control via resource tags applied to the resource identified by relationalDatabaseName. For
 * more information, see the Amazon Lightsail Developer Guide.
 */
export const updateRelationalDatabaseParameters: API.OperationMethod<
  UpdateRelationalDatabaseParametersRequest & RegionInput,
  UpdateRelationalDatabaseParametersResult,
  UpdateRelationalDatabaseParametersError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1520, __c95, 0) as any as S.Schema<UpdateRelationalDatabaseParametersRequest>,
  output: __S(2928, __c183, 0) as any as S.Schema<UpdateRelationalDatabaseParametersResult>,
  errors: [
    AccessDeniedException,
    AccountSetupInProgressException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    RegionSetupInProgressException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateRelationalDatabaseParameters",
  telemetry: TELEMETRY,
  span: "UpdateRelationalDatabaseParameters",
}));

export type UpdateSubdomainAssociationError =
  | AccessDeniedException
  | InvalidInputException
  | NotFoundException
  | OperationFailureException
  | ServiceException
  | UnauthenticatedException
  | CommonErrors;
/**
 * Associates a Lightsail subdomain with a resource, disassociates it from a resource, or
 * moves it from one resource to another resource.
 *
 * Currently, you can associate a subdomain only with a Lightsail content delivery network
 * (CDN) distribution. A resource can be associated with only one subdomain at a time.
 *
 * When you associate a subdomain with a distribution, Lightsail attaches the subdomain's
 * certificate to the distribution. You can't associate a subdomain with a distribution that uses
 * a custom domain, which is a distribution that has a Lightsail certificate attached.
 *
 * You can transfer each subdomain to another resource only once in a 24-hour period.
 *
 * The update is asynchronous. The response returns the subdomain in the
 * `ATTACHING`, `DETACHING`, or `TRANSFERRING` state, and an
 * operation. To check when the update is complete, use the `GetSubdomains`
 * action.
 */
export const updateSubdomainAssociation: API.OperationMethod<
  UpdateSubdomainAssociationRequest & RegionInput,
  UpdateSubdomainAssociationResult,
  UpdateSubdomainAssociationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1536, __c96, 0) as any as S.Schema<UpdateSubdomainAssociationRequest>,
  output: __S(2240, __c140, 0) as any as S.Schema<UpdateSubdomainAssociationResult>,
  errors: [
    AccessDeniedException,
    InvalidInputException,
    NotFoundException,
    OperationFailureException,
    ServiceException,
    UnauthenticatedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateSubdomainAssociation",
  telemetry: TELEMETRY,
  span: "UpdateSubdomainAssociation",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          diskName: S.String,
          instanceName: S.String,
          diskPath: S.String,
          autoMounting: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/AttachDisk" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AttachDiskRequest" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ domainName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetDomain" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDomainRequest" });
    case 1:
      return S.suspend(() => S.Struct({ domain: S.optional(__S(34, __c2, 2)) })).annotate({
        identifier: "GetDomainResult",
      });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(2016, __c126, 0));
    case 1:
      return S.suspend(() =>
        S.Struct({
          nameServersUpdateState: S.optional(__S(1600, __c100, 0)),
          r53HostedZoneDeletionState: S.optional(__S(1600, __c100, 0)),
        }),
      ).annotate({ identifier: "RegisteredDomainDelegationInfo" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          arn: S.optional(S.String),
          supportCode: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          resourceType: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
          domainEntries: S.optional(__S(32, __c2, 0)),
          registeredDomainDelegationInfo: S.optional(__S(33, __c2, 1)),
        }),
      ).annotate({ identifier: "Domain" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetDomains" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDomainsRequest" });
    case 1:
      return S.Array(__S(34, __c2, 2));
    case 2:
      return S.suspend(() =>
        S.Struct({ domains: S.optional(__S(49, __c3, 1)), nextPageToken: S.optional(S.String) }),
      ).annotate({ identifier: "GetDomainsResult" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetExportSnapshotRecords" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetExportSnapshotRecordsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          path: S.optional(S.String),
          sizeInGb: S.optional(S.Number),
          isSystemDisk: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "DiskInfo" });
    case 2:
      return S.Array(__S(65, __c4, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          fromBundleId: S.optional(S.String),
          fromBlueprintId: S.optional(S.String),
          fromDiskInfo: S.optional(__S(66, __c4, 2)),
        }),
      ).annotate({ identifier: "InstanceSnapshotInfo" });
    case 4:
      return S.suspend(() => S.Struct({ sizeInGb: S.optional(S.Number) })).annotate({
        identifier: "DiskSnapshotInfo",
      });
    case 5:
      return S.suspend(() =>
        S.Struct({
          resourceType: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          name: S.optional(S.String),
          arn: S.optional(S.String),
          fromResourceName: S.optional(S.String),
          fromResourceArn: S.optional(S.String),
          instanceSnapshotInfo: S.optional(__S(67, __c4, 3)),
          diskSnapshotInfo: S.optional(__S(68, __c4, 4)),
        }),
      ).annotate({ identifier: "ExportSnapshotRecordSourceInfo" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          arn: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          resourceType: S.optional(S.String),
          state: S.optional(S.String),
          sourceInfo: S.optional(__S(69, __c4, 5)),
          destinationInfo: S.optional(__S(3040, __c190, 0)),
        }),
      ).annotate({ identifier: "ExportSnapshotRecord" });
    case 7:
      return S.Array(__S(70, __c4, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          exportSnapshotRecords: S.optional(__S(71, __c4, 7)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetExportSnapshotRecordsResult" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ instanceName: S.String, includeHealthStatus: S.optional(S.Boolean) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetInstance" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetInstanceRequest" });
    case 1:
      return S.suspend(() => S.Struct({ instance: S.optional(__S(105, __c6, 9)) })).annotate({
        identifier: "GetInstanceResult",
      });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cpuCount: S.optional(S.Number),
          disks: S.optional(__S(3312, __c207, 0)),
          ramSizeInGb: S.optional(S.Number),
        }),
      ).annotate({ identifier: "InstanceHardware" });
    case 1:
      return S.suspend(() => S.Struct({ gbPerMonthAllocated: S.optional(S.Number) })).annotate({
        identifier: "MonthlyTransfer",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          fromPort: S.optional(S.Number),
          toPort: S.optional(S.Number),
          protocol: S.optional(S.String),
          accessFrom: S.optional(S.String),
          accessType: S.optional(S.String),
          commonName: S.optional(S.String),
          accessDirection: S.optional(S.String),
          cidrs: S.optional(__S(256, __c16, 0)),
          ipv6Cidrs: S.optional(__S(256, __c16, 0)),
          cidrListAliases: S.optional(__S(256, __c16, 0)),
        }),
      ).annotate({ identifier: "InstancePortInfo" });
    case 3:
      return S.Array(__S(98, __c6, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          monthlyTransfer: S.optional(__S(97, __c6, 1)),
          ports: S.optional(__S(99, __c6, 3)),
        }),
      ).annotate({ identifier: "InstanceNetworking" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          state: S.optional(S.String),
          httpTokens: S.optional(S.String),
          httpEndpoint: S.optional(S.String),
          httpPutResponseHopLimit: S.optional(S.Number),
          httpProtocolIpv6: S.optional(S.String),
        }),
      ).annotate({ identifier: "InstanceMetadataOptions" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          status: S.optional(S.String),
          impairedSince: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "InstanceHealthStatusDetail" });
    case 7:
      return S.Array(__S(102, __c6, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({ status: S.optional(S.String), details: S.optional(__S(103, __c6, 7)) }),
      ).annotate({ identifier: "InstanceHealthStatus" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          arn: S.optional(S.String),
          supportCode: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          resourceType: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
          blueprintId: S.optional(S.String),
          blueprintName: S.optional(S.String),
          bundleId: S.optional(S.String),
          addOns: S.optional(__S(3281, __c205, 1)),
          isStaticIp: S.optional(S.Boolean),
          privateIpAddress: S.optional(S.String),
          publicIpAddress: S.optional(S.String),
          ipv6Addresses: S.optional(__S(256, __c16, 0)),
          ipAddressType: S.optional(S.String),
          hardware: S.optional(__S(96, __c6, 0)),
          networking: S.optional(__S(100, __c6, 4)),
          state: S.optional(__S(112, __c7, 0)),
          username: S.optional(S.String),
          sshKeyName: S.optional(S.String),
          metadataOptions: S.optional(__S(101, __c6, 5)),
          instanceStatus: S.optional(__S(104, __c6, 8)),
          systemStatus: S.optional(__S(104, __c6, 8)),
        }),
      ).annotate({ identifier: "Instance" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ code: S.optional(S.Number), name: S.optional(S.String) }),
      ).annotate({ identifier: "InstanceState" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ instanceName: S.String, protocol: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetInstanceAccessDetails" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetInstanceAccessDetailsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ciphertext: S.optional(SensitiveString), keyPairName: S.optional(S.String) }),
      ).annotate({ identifier: "PasswordData" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          algorithm: S.optional(S.String),
          publicKey: S.optional(S.String),
          witnessedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          fingerprintSHA1: S.optional(S.String),
          fingerprintSHA256: S.optional(S.String),
          notValidBefore: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          notValidAfter: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "HostKeyAttributes" });
    case 3:
      return S.Array(__S(130, __c8, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          certKey: S.optional(S.String),
          expiresAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ipAddress: S.optional(S.String),
          ipv6Addresses: S.optional(__S(256, __c16, 0)),
          password: S.optional(SensitiveString),
          passwordData: S.optional(__S(129, __c8, 1)),
          privateKey: S.optional(SensitiveString),
          protocol: S.optional(S.String),
          instanceName: S.optional(S.String),
          username: S.optional(S.String),
          hostKeys: S.optional(__S(131, __c8, 3)),
        }),
      ).annotate({ identifier: "InstanceAccessDetails" });
    case 5:
      return S.suspend(() => S.Struct({ accessDetails: S.optional(__S(132, __c8, 4)) })).annotate({
        identifier: "GetInstanceAccessDetailsResult",
      });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          instanceName: S.String,
          metricName: S.String,
          period: S.Number,
          startTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          endTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          unit: S.String,
          statistics: __S(1920, __c120, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetInstanceMetricData" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetInstanceMetricDataRequest" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ instanceName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetInstancePortStates" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetInstancePortStatesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          fromPort: S.optional(S.Number),
          toPort: S.optional(S.Number),
          protocol: S.optional(S.String),
          state: S.optional(S.String),
          cidrs: S.optional(__S(256, __c16, 0)),
          ipv6Cidrs: S.optional(__S(256, __c16, 0)),
          cidrListAliases: S.optional(__S(256, __c16, 0)),
        }),
      ).annotate({ identifier: "InstancePortState" });
    case 2:
      return S.Array(__S(161, __c10, 1));
    case 3:
      return S.suspend(() => S.Struct({ portStates: S.optional(__S(162, __c10, 2)) })).annotate({
        identifier: "GetInstancePortStatesResult",
      });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          pageToken: S.optional(S.String),
          includeHealthStatus: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetInstances" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetInstancesRequest" });
    case 1:
      return S.Array(__S(105, __c6, 9));
    case 2:
      return S.suspend(() =>
        S.Struct({
          instances: S.optional(__S(177, __c11, 1)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetInstancesResult" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ instanceSnapshotName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetInstanceSnapshot" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetInstanceSnapshotRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ instanceSnapshot: S.optional(__S(208, __c13, 0)) }),
      ).annotate({ identifier: "GetInstanceSnapshotResult" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          arn: S.optional(S.String),
          supportCode: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          resourceType: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
          state: S.optional(S.String),
          progress: S.optional(S.String),
          fromAttachedDisks: S.optional(__S(3312, __c207, 0)),
          fromInstanceName: S.optional(S.String),
          fromInstanceArn: S.optional(S.String),
          fromBlueprintId: S.optional(S.String),
          fromBundleId: S.optional(S.String),
          isFromAutoSnapshot: S.optional(S.Boolean),
          sizeInGb: S.optional(S.Number),
          fullSnapshotSizeInBytes: S.optional(S.Number),
        }),
      ).annotate({ identifier: "InstanceSnapshot" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetInstanceSnapshots" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetInstanceSnapshotsRequest" });
    case 1:
      return S.Array(__S(208, __c13, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          instanceSnapshots: S.optional(__S(225, __c14, 1)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetInstanceSnapshotsResult" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ loadBalancerName: S.String, instanceNames: __S(256, __c16, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/AttachInstancesToLoadBalancer" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AttachInstancesToLoadBalancerRequest" });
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
      return S.suspend(() =>
        S.Struct({ instanceName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetInstanceState" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetInstanceStateRequest" });
    case 1:
      return S.suspend(() => S.Struct({ state: S.optional(__S(112, __c7, 0)) })).annotate({
        identifier: "GetInstanceStateResult",
      });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ keyPairName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetKeyPair" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetKeyPairRequest" });
    case 1:
      return S.suspend(() => S.Struct({ keyPair: S.optional(__S(2112, __c132, 0)) })).annotate({
        identifier: "GetKeyPairResult",
      });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          pageToken: S.optional(S.String),
          includeDefaultKeyPair: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetKeyPairs" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetKeyPairsRequest" });
    case 1:
      return S.Array(__S(2112, __c132, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ keyPairs: S.optional(__S(305, __c19, 1)), nextPageToken: S.optional(S.String) }),
      ).annotate({ identifier: "GetKeyPairsResult" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ loadBalancerName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetLoadBalancer" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetLoadBalancerRequest" });
    case 1:
      return S.suspend(() => S.Struct({ loadBalancer: S.optional(__S(341, __c21, 5)) })).annotate({
        identifier: "GetLoadBalancerResult",
      });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          instanceName: S.optional(S.String),
          instanceHealth: S.optional(S.String),
          instanceHealthReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "InstanceHealthSummary" });
    case 1:
      return S.Array(__S(336, __c21, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ name: S.optional(S.String), isAttached: S.optional(S.Boolean) }),
      ).annotate({ identifier: "LoadBalancerTlsCertificateSummary" });
    case 3:
      return S.Array(__S(338, __c21, 2));
    case 4:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
    case 5:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          arn: S.optional(S.String),
          supportCode: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          resourceType: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
          dnsName: S.optional(S.String),
          state: S.optional(S.String),
          protocol: S.optional(S.String),
          publicPorts: S.optional(__S(1952, __c122, 0)),
          healthCheckPath: S.optional(S.String),
          instancePort: S.optional(S.Number),
          instanceHealthSummary: S.optional(__S(337, __c21, 1)),
          tlsCertificateSummaries: S.optional(__S(339, __c21, 3)),
          configurationOptions: S.optional(__S(340, __c21, 4)),
          ipAddressType: S.optional(S.String),
          httpsRedirectionEnabled: S.optional(S.Boolean),
          tlsPolicyName: S.optional(S.String),
        }),
      ).annotate({ identifier: "LoadBalancer" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          loadBalancerName: S.String,
          metricName: S.String,
          period: S.Number,
          startTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          endTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          unit: S.String,
          statistics: __S(1920, __c120, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetLoadBalancerMetricData" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetLoadBalancerMetricDataRequest" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetLoadBalancers" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetLoadBalancersRequest" });
    case 1:
      return S.Array(__S(341, __c21, 5));
    case 2:
      return S.suspend(() =>
        S.Struct({
          loadBalancers: S.optional(__S(369, __c23, 1)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetLoadBalancersResult" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ loadBalancerName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetLoadBalancerTlsCertificates" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetLoadBalancerTlsCertificatesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          type: S.optional(S.String),
          value: S.optional(S.String),
          validationStatus: S.optional(S.String),
          domainName: S.optional(S.String),
          dnsRecordCreationState: S.optional(__S(1600, __c100, 0)),
        }),
      ).annotate({ identifier: "LoadBalancerTlsCertificateDomainValidationRecord" });
    case 2:
      return S.Array(__S(385, __c24, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ domainName: S.optional(S.String), validationStatus: S.optional(S.String) }),
      ).annotate({ identifier: "LoadBalancerTlsCertificateDomainValidationOption" });
    case 4:
      return S.Array(__S(387, __c24, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          renewalStatus: S.optional(S.String),
          domainValidationOptions: S.optional(__S(388, __c24, 4)),
        }),
      ).annotate({ identifier: "LoadBalancerTlsCertificateRenewalSummary" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          arn: S.optional(S.String),
          supportCode: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          resourceType: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
          loadBalancerName: S.optional(S.String),
          isAttached: S.optional(S.Boolean),
          status: S.optional(S.String),
          domainName: S.optional(S.String),
          domainValidationRecords: S.optional(__S(386, __c24, 2)),
          failureReason: S.optional(S.String),
          issuedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          issuer: S.optional(S.String),
          keyAlgorithm: S.optional(S.String),
          notAfter: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          notBefore: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          renewalSummary: S.optional(__S(389, __c24, 5)),
          revocationReason: S.optional(S.String),
          revokedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          serial: S.optional(S.String),
          signatureAlgorithm: S.optional(S.String),
          subject: S.optional(S.String),
          subjectAlternativeNames: S.optional(__S(256, __c16, 0)),
        }),
      ).annotate({ identifier: "LoadBalancerTlsCertificate" });
    case 7:
      return S.Array(__S(390, __c24, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({ tlsCertificates: S.optional(__S(391, __c24, 7)) }),
      ).annotate({ identifier: "GetLoadBalancerTlsCertificatesResult" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetLoadBalancerTlsPolicies" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetLoadBalancerTlsPoliciesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          isDefault: S.optional(S.Boolean),
          description: S.optional(S.String),
          protocols: S.optional(__S(256, __c16, 0)),
          ciphers: S.optional(__S(256, __c16, 0)),
        }),
      ).annotate({ identifier: "LoadBalancerTlsPolicy" });
    case 2:
      return S.Array(__S(401, __c25, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          tlsPolicies: S.optional(__S(402, __c25, 2)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetLoadBalancerTlsPoliciesResult" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ operationId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetOperation" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetOperationRequest" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetOperations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetOperationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          operations: S.optional(__S(2912, __c182, 0)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetOperationsResult" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ loadBalancerName: S.String, certificateName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/AttachLoadBalancerTlsCertificate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AttachLoadBalancerTlsCertificateRequest" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceName: S.String, pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetOperationsForResource" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetOperationsForResourceRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          operations: S.optional(__S(2912, __c182, 0)),
          nextPageCount: S.optional(S.String),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetOperationsForResourceResult" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/ls/api/2016-11-28/GetProfile" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetProfileRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          enrolledAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          tierName: S.optional(S.String),
          status: S.String,
        }),
      ).annotate({ identifier: "PartnerInfo" });
    case 2:
      return S.suspend(() =>
        S.Struct({ profileType: S.String, partner: S.optional(__S(481, __c30, 1)) }),
      ).annotate({ identifier: "GetProfileResult" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          includeAvailabilityZones: S.optional(S.Boolean),
          includeRelationalDatabaseAvailabilityZones: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetRegions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRegionsRequest" });
    case 1:
      return S.Array(Region);
    case 2:
      return S.suspend(() => S.Struct({ regions: S.optional(__S(497, __c31, 1)) })).annotate({
        identifier: "GetRegionsResult",
      });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ relationalDatabaseName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetRelationalDatabase" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRelationalDatabaseRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ relationalDatabase: S.optional(__S(533, __c33, 5)) }),
      ).annotate({ identifier: "GetRelationalDatabaseResult" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cpuCount: S.optional(S.Number),
          diskSizeInGb: S.optional(S.Number),
          ramSizeInGb: S.optional(S.Number),
        }),
      ).annotate({ identifier: "RelationalDatabaseHardware" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          masterUserPassword: S.optional(SensitiveString),
          engineVersion: S.optional(S.String),
          backupRetentionEnabled: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "PendingModifiedRelationalDatabaseValues" });
    case 2:
      return S.suspend(() =>
        S.Struct({ port: S.optional(S.Number), address: S.optional(S.String) }),
      ).annotate({ identifier: "RelationalDatabaseEndpoint" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          action: S.optional(S.String),
          description: S.optional(S.String),
          currentApplyDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "PendingMaintenanceAction" });
    case 4:
      return S.Array(__S(531, __c33, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          arn: S.optional(S.String),
          supportCode: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          resourceType: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
          relationalDatabaseBlueprintId: S.optional(S.String),
          relationalDatabaseBundleId: S.optional(S.String),
          masterDatabaseName: S.optional(S.String),
          hardware: S.optional(__S(528, __c33, 0)),
          state: S.optional(S.String),
          secondaryAvailabilityZone: S.optional(S.String),
          backupRetentionEnabled: S.optional(S.Boolean),
          pendingModifiedValues: S.optional(__S(529, __c33, 1)),
          engine: S.optional(S.String),
          engineVersion: S.optional(S.String),
          latestRestorableTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          masterUsername: S.optional(S.String),
          parameterApplyStatus: S.optional(S.String),
          preferredBackupWindow: S.optional(S.String),
          preferredMaintenanceWindow: S.optional(S.String),
          publiclyAccessible: S.optional(S.Boolean),
          masterEndpoint: S.optional(__S(530, __c33, 2)),
          pendingMaintenanceActions: S.optional(__S(532, __c33, 4)),
          caCertificateIdentifier: S.optional(S.String),
        }),
      ).annotate({ identifier: "RelationalDatabase" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetRelationalDatabaseBlueprints" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRelationalDatabaseBlueprintsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          blueprintId: S.optional(S.String),
          engine: S.optional(S.String),
          engineVersion: S.optional(S.String),
          engineDescription: S.optional(S.String),
          engineVersionDescription: S.optional(S.String),
          isEngineDefault: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "RelationalDatabaseBlueprint" });
    case 2:
      return S.Array(__S(545, __c34, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          blueprints: S.optional(__S(546, __c34, 2)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetRelationalDatabaseBlueprintsResult" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pageToken: S.optional(S.String), includeInactive: S.optional(S.Boolean) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetRelationalDatabaseBundles" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRelationalDatabaseBundlesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          bundleId: S.optional(S.String),
          name: S.optional(S.String),
          price: S.optional(S.Number),
          ramSizeInGb: S.optional(S.Number),
          diskSizeInGb: S.optional(S.Number),
          transferPerMonthInGb: S.optional(S.Number),
          cpuCount: S.optional(S.Number),
          isEncrypted: S.optional(S.Boolean),
          isActive: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "RelationalDatabaseBundle" });
    case 2:
      return S.Array(__S(561, __c35, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ bundles: S.optional(__S(562, __c35, 2)), nextPageToken: S.optional(S.String) }),
      ).annotate({ identifier: "GetRelationalDatabaseBundlesResult" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          relationalDatabaseName: S.String,
          durationInMinutes: S.optional(S.Number),
          pageToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetRelationalDatabaseEvents" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRelationalDatabaseEventsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          resource: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          message: S.optional(S.String),
          eventCategories: S.optional(__S(256, __c16, 0)),
        }),
      ).annotate({ identifier: "RelationalDatabaseEvent" });
    case 2:
      return S.Array(__S(577, __c36, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          relationalDatabaseEvents: S.optional(__S(578, __c36, 2)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetRelationalDatabaseEventsResult" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          relationalDatabaseName: S.String,
          logStreamName: S.String,
          startTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          endTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          startFromHead: S.optional(S.Boolean),
          pageToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetRelationalDatabaseLogEvents" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRelationalDatabaseLogEventsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          resourceLogEvents: S.optional(__S(3137, __c196, 1)),
          nextBackwardToken: S.optional(S.String),
          nextForwardToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetRelationalDatabaseLogEventsResult" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ relationalDatabaseName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetRelationalDatabaseLogStreams" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRelationalDatabaseLogStreamsRequest" });
    case 1:
      return S.suspend(() => S.Struct({ logStreams: S.optional(__S(256, __c16, 0)) })).annotate({
        identifier: "GetRelationalDatabaseLogStreamsResult",
      });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ relationalDatabaseName: S.String, passwordVersion: S.optional(S.String) }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/ls/api/2016-11-28/GetRelationalDatabaseMasterUserPassword",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRelationalDatabaseMasterUserPasswordRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          masterUserPassword: S.optional(SensitiveString),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GetRelationalDatabaseMasterUserPasswordResult" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ staticIpName: S.String, instanceName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/AttachStaticIp" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AttachStaticIpRequest" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          relationalDatabaseName: S.String,
          metricName: S.String,
          period: S.Number,
          startTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          endTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          unit: S.String,
          statistics: __S(1920, __c120, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetRelationalDatabaseMetricData" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRelationalDatabaseMetricDataRequest" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ relationalDatabaseName: S.String, pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetRelationalDatabaseParameters" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRelationalDatabaseParametersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          parameters: S.optional(__S(689, __c43, 1)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetRelationalDatabaseParametersResult" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          allowedValues: S.optional(S.String),
          applyMethod: S.optional(S.String),
          applyType: S.optional(S.String),
          dataType: S.optional(S.String),
          description: S.optional(S.String),
          isModifiable: S.optional(S.Boolean),
          parameterName: S.optional(S.String),
          parameterValue: S.optional(S.String),
        }),
      ).annotate({ identifier: "RelationalDatabaseParameter" });
    case 1:
      return S.Array(__S(688, __c43, 0));
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetRelationalDatabases" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRelationalDatabasesRequest" });
    case 1:
      return S.Array(__S(533, __c33, 5));
    case 2:
      return S.suspend(() =>
        S.Struct({
          relationalDatabases: S.optional(__S(705, __c44, 1)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetRelationalDatabasesResult" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ relationalDatabaseSnapshotName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetRelationalDatabaseSnapshot" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRelationalDatabaseSnapshotRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ relationalDatabaseSnapshot: S.optional(__S(736, __c46, 0)) }),
      ).annotate({ identifier: "GetRelationalDatabaseSnapshotResult" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          arn: S.optional(S.String),
          supportCode: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          resourceType: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
          engine: S.optional(S.String),
          engineVersion: S.optional(S.String),
          sizeInGb: S.optional(S.Number),
          state: S.optional(S.String),
          fromRelationalDatabaseName: S.optional(S.String),
          fromRelationalDatabaseArn: S.optional(S.String),
          fromRelationalDatabaseBundleId: S.optional(S.String),
          fromRelationalDatabaseBlueprintId: S.optional(S.String),
        }),
      ).annotate({ identifier: "RelationalDatabaseSnapshot" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetRelationalDatabaseSnapshots" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRelationalDatabaseSnapshotsRequest" });
    case 1:
      return S.Array(__S(736, __c46, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          relationalDatabaseSnapshots: S.optional(__S(753, __c47, 1)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetRelationalDatabaseSnapshotsResult" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceName: S.String, pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/get-setup-history" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSetupHistoryRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          instanceName: S.optional(S.String),
          domainNames: S.optional(__S(256, __c16, 0)),
          certificateProvider: S.optional(S.String),
        }),
      ).annotate({ identifier: "SetupRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          arn: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          resourceType: S.optional(S.String),
        }),
      ).annotate({ identifier: "SetupHistoryResource" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          command: S.optional(S.String),
          dateTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          name: S.optional(S.String),
          status: S.optional(S.String),
          standardError: S.optional(S.String),
          standardOutput: S.optional(S.String),
          version: S.optional(S.String),
        }),
      ).annotate({ identifier: "SetupExecutionDetails" });
    case 4:
      return S.Array(__S(771, __c48, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          operationId: S.optional(S.String),
          request: S.optional(__S(769, __c48, 1)),
          resource: S.optional(__S(770, __c48, 2)),
          executionDetails: S.optional(__S(772, __c48, 4)),
          status: S.optional(S.String),
        }),
      ).annotate({ identifier: "SetupHistory" });
    case 6:
      return S.Array(__S(773, __c48, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          setupHistory: S.optional(__S(774, __c48, 6)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetSetupHistoryResult" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ staticIpName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetStaticIp" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetStaticIpRequest" });
    case 1:
      return S.suspend(() => S.Struct({ staticIp: S.optional(__S(800, __c50, 0)) })).annotate({
        identifier: "GetStaticIpResult",
      });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          arn: S.optional(S.String),
          supportCode: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          resourceType: S.optional(S.String),
          ipAddress: S.optional(S.String),
          attachedTo: S.optional(S.String),
          isAttached: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "StaticIp" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetStaticIps" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetStaticIpsRequest" });
    case 1:
      return S.Array(__S(800, __c50, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          staticIps: S.optional(__S(817, __c51, 1)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetStaticIpsResult" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ subdomainName: S.optional(S.String), pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetSubdomains" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSubdomainsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          subdomains: S.optional(__S(2225, __c139, 1)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetSubdomainsResult" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ keyPairName: S.String, publicKeyBase64: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/ImportKeyPair" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ImportKeyPairRequest" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ subdomainName: S.String, reserve: S.optional(S.Boolean) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CheckSubdomainAvailability" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CheckSubdomainAvailabilityRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          available: S.optional(S.Boolean),
          reservationExpiresAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          subdomainName: S.optional(S.String),
        }),
      ).annotate({ identifier: "CheckSubdomainAvailabilityResult" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/IsVpcPeered" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "IsVpcPeeredRequest" });
    case 1:
      return S.suspend(() => S.Struct({ isPeered: S.optional(S.Boolean) })).annotate({
        identifier: "IsVpcPeeredResult",
      });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ portInfo: __S(1056, __c66, 0), instanceName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/OpenInstancePublicPorts" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "OpenInstancePublicPortsRequest" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/PeerVpc" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PeerVpcRequest" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          alarmName: S.String,
          metricName: S.String,
          monitoredResourceName: S.String,
          comparisonOperator: S.String,
          threshold: S.Number,
          evaluationPeriods: S.Number,
          datapointsToAlarm: S.optional(S.Number),
          treatMissingData: S.optional(S.String),
          contactProtocols: S.optional(__S(1920, __c120, 0)),
          notificationTriggers: S.optional(__S(1920, __c120, 0)),
          notificationEnabled: S.optional(S.Boolean),
          tags: S.optional(__S(1441, __c90, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/PutAlarm" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutAlarmRequest" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(1056, __c66, 0));
    case 1:
      return S.suspend(() =>
        S.Struct({ portInfos: __S(944, __c59, 0), instanceName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/PutInstancePublicPorts" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutInstancePublicPortsRequest" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ instanceName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/RebootInstance" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RebootInstanceRequest" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ relationalDatabaseName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/RebootRelationalDatabase" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RebootRelationalDatabaseRequest" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceName: S.String.pipe(T.HttpLabel("serviceName")),
          label: S.String,
          digest: S.String,
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/ls/api/2016-11-28/container-services/{serviceName}/images",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RegisterContainerImageRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ containerImage: S.optional(__S(3104, __c194, 0)) }),
      ).annotate({ identifier: "RegisterContainerImageResult" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ staticIpName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/ReleaseStaticIp" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ReleaseStaticIpRequest" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ distributionName: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/ResetDistributionCache" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ResetDistributionCacheRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          status: S.optional(S.String),
          createTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          operation: S.optional(__S(2976, __c186, 0)),
        }),
      ).annotate({ identifier: "ResetDistributionCacheResult" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ portInfo: __S(1056, __c66, 0), instanceName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CloseInstancePublicPorts" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CloseInstancePublicPortsRequest" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          fromPort: S.optional(S.Number),
          toPort: S.optional(S.Number),
          protocol: S.optional(S.String),
          cidrs: S.optional(__S(256, __c16, 0)),
          ipv6Cidrs: S.optional(__S(256, __c16, 0)),
          cidrListAliases: S.optional(__S(256, __c16, 0)),
        }),
      ).annotate({ identifier: "PortInfo" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ protocol: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/SendContactMethodVerification" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "SendContactMethodVerificationRequest" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceType: S.String,
          resourceName: S.String,
          ipAddressType: S.String,
          acceptBundleUpdate: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/SetIpAddressType" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "SetIpAddressTypeRequest" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceName: S.String, bucketName: S.String, access: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/SetResourceAccessForBucket" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "SetResourceAccessForBucketRequest" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          instanceName: S.String,
          emailAddress: SensitiveString,
          domainNames: __S(256, __c16, 0),
          certificateProvider: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/setup-instance-https" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "SetupInstanceHttpsRequest" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/start-gui-session" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartGUISessionRequest" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ bundleId: S.optional(S.String) })).annotate({
        identifier: "InstanceAttributeUpdates",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          instanceName: S.String,
          attributeUpdates: S.optional(__S(1152, __c72, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/StartInstance" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartInstanceRequest" });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ relationalDatabaseName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/StartRelationalDatabase" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartRelationalDatabaseRequest" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/stop-gui-session" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StopGUISessionRequest" });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ instanceName: S.String, force: S.optional(S.Boolean) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/StopInstance" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StopInstanceRequest" });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          relationalDatabaseName: S.String,
          relationalDatabaseSnapshotName: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/StopRelationalDatabase" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StopRelationalDatabaseRequest" });
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceSnapshotName: S.optional(S.String),
          sourceResourceName: S.optional(S.String),
          restoreDate: S.optional(S.String),
          useLatestRestorableAutoSnapshot: S.optional(S.Boolean),
          targetSnapshotName: S.String,
          sourceRegion: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CopySnapshot" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CopySnapshotRequest" });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceName: S.String,
          resourceArn: S.optional(S.String),
          tags: __S(1441, __c90, 1),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/TagResource" }),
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
          alarmName: S.String.pipe(T.HttpLabel("alarmName")),
          state: S.String.pipe(T.HttpQuery("state")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/ls/api/2016-11-28/TestAlarm/{alarmName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "TestAlarmRequest" });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/UnpeerVpc" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UnpeerVpcRequest" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceName: S.String,
          resourceArn: S.optional(S.String),
          tagKeys: __S(256, __c16, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/UntagResource" }),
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
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          bucketName: S.String,
          accessRules: S.optional(__S(1456, __c91, 0)),
          versioning: S.optional(S.String),
          readonlyAccessAccounts: S.optional(__S(256, __c16, 0)),
          accessLogConfig: S.optional(__S(1460, __c91, 4)),
          cors: S.optional(__S(1463, __c91, 7)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/UpdateBucket" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateBucketRequest" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ bucketName: S.String, bundleId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/UpdateBucketBundle" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateBucketBundleRequest" });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceName: S.String.pipe(T.HttpLabel("serviceName")),
          power: S.optional(S.String),
          scale: S.optional(S.Number),
          isDisabled: S.optional(S.Boolean),
          publicDomainNames: S.optional(__S(1760, __c110, 0)),
          privateRegistryAccess: S.optional(__S(1681, __c105, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/ls/api/2016-11-28/container-services/{serviceName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateContainerServiceRequest" });
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          distributionName: S.String,
          origin: S.optional(__S(1904, __c119, 0)),
          defaultCacheBehavior: S.optional(__S(1968, __c123, 0)),
          cacheBehaviorSettings: S.optional(__S(1972, __c123, 4)),
          cacheBehaviors: S.optional(__S(1974, __c123, 6)),
          isEnabled: S.optional(S.Boolean),
          viewerMinimumTlsProtocolVersion: S.optional(S.String),
          certificateName: S.optional(S.String),
          useDefaultCertificate: S.optional(S.Boolean),
          enablePrivateOriginAccess: S.optional(S.Boolean),
          defaultRootObject: S.optional(S.String),
          customErrorResponses: S.optional(__S(1976, __c123, 8)),
          enableWaf: S.optional(S.Boolean),
          wafRules: S.optional(__S(1982, __c123, 14)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/UpdateDistribution" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateDistributionRequest" });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ distributionName: S.optional(S.String), bundleId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/UpdateDistributionBundle" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateDistributionBundleRequest" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ domainName: S.String, domainEntry: __S(2016, __c126, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/UpdateDomainEntry" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateDomainEntryRequest" });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          bucketName: S.String,
          bundleId: S.String,
          tags: S.optional(__S(1441, __c90, 1)),
          enableObjectVersioning: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateBucket" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateBucketRequest" });
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          bucket: S.optional(__S(1464, __c91, 8)),
          operations: S.optional(__S(2912, __c182, 0)),
        }),
      ).annotate({ identifier: "CreateBucketResult" });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ key: S.optional(S.String), value: S.optional(S.String) }),
      ).annotate({ identifier: "Tag" });
    case 1:
      return S.Array(__S(1440, __c90, 0));
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ getObject: S.optional(S.String), allowPublicOverrides: S.optional(S.Boolean) }),
      ).annotate({ identifier: "AccessRules" });
    case 1:
      return S.suspend(() =>
        S.Struct({ name: S.optional(S.String), resourceType: S.optional(S.String) }),
      ).annotate({ identifier: "ResourceReceivingAccess" });
    case 2:
      return S.Array(__S(1457, __c91, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ code: S.optional(S.String), message: S.optional(S.String) }),
      ).annotate({ identifier: "BucketState" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          enabled: S.Boolean,
          destination: S.optional(S.String),
          prefix: S.optional(S.String),
        }),
      ).annotate({ identifier: "BucketAccessLogConfig" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          allowedMethods: __S(256, __c16, 0),
          allowedOrigins: __S(256, __c16, 0),
          allowedHeaders: S.optional(__S(256, __c16, 0)),
          exposeHeaders: S.optional(__S(256, __c16, 0)),
          maxAgeSeconds: S.optional(S.Number),
        }),
      ).annotate({ identifier: "BucketCorsRule" });
    case 6:
      return S.Array(__S(1461, __c91, 5));
    case 7:
      return S.suspend(() => S.Struct({ rules: S.optional(__S(1462, __c91, 6)) })).annotate({
        identifier: "BucketCorsConfig",
      });
    case 8:
      return S.suspend(() =>
        S.Struct({
          resourceType: S.optional(S.String),
          accessRules: S.optional(__S(1456, __c91, 0)),
          arn: S.optional(S.String),
          bundleId: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          url: S.optional(S.String),
          location: S.optional(__S(2960, __c185, 0)),
          name: S.optional(S.String),
          supportCode: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
          objectVersioning: S.optional(S.String),
          ableToUpdateBundle: S.optional(S.Boolean),
          readonlyAccessAccounts: S.optional(__S(256, __c16, 0)),
          resourcesReceivingAccess: S.optional(__S(1458, __c91, 2)),
          state: S.optional(__S(1459, __c91, 3)),
          accessLogConfig: S.optional(__S(1460, __c91, 4)),
          cors: S.optional(__S(1463, __c91, 7)),
        }),
      ).annotate({ identifier: "Bucket" });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          instanceName: S.String,
          httpTokens: S.optional(S.String),
          httpEndpoint: S.optional(S.String),
          httpPutResponseHopLimit: S.optional(S.Number),
          httpProtocolIpv6: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/UpdateInstanceMetadataOptions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateInstanceMetadataOptionsRequest" });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          loadBalancerName: S.String,
          attributeName: S.String,
          attributeValue: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/UpdateLoadBalancerAttribute" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateLoadBalancerAttributeRequest" });
  }
}
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          relationalDatabaseName: S.String,
          masterUserPassword: S.optional(SensitiveString),
          rotateMasterUserPassword: S.optional(S.Boolean),
          preferredBackupWindow: S.optional(S.String),
          preferredMaintenanceWindow: S.optional(S.String),
          enableBackupRetention: S.optional(S.Boolean),
          disableBackupRetention: S.optional(S.Boolean),
          publiclyAccessible: S.optional(S.Boolean),
          applyImmediately: S.optional(S.Boolean),
          caCertificateIdentifier: S.optional(S.String),
          relationalDatabaseBlueprintId: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/UpdateRelationalDatabase" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateRelationalDatabaseRequest" });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ relationalDatabaseName: S.String, parameters: __S(689, __c43, 1) }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/ls/api/2016-11-28/UpdateRelationalDatabaseParameters",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateRelationalDatabaseParametersRequest" });
  }
}
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          subdomainName: S.String,
          action: S.String,
          targetResourceArn: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/UpdateSubdomainAssociation" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateSubdomainAssociationRequest" });
  }
}
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ bucketName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateBucketAccessKey" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateBucketAccessKeyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          accessKey: S.optional(__S(1569, __c98, 1)),
          operations: S.optional(__S(2912, __c182, 0)),
        }),
      ).annotate({ identifier: "CreateBucketAccessKeyResult" });
  }
}
function __c98(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          lastUsedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          region: S.optional(S.String),
          serviceName: S.optional(S.String),
        }),
      ).annotate({ identifier: "AccessKeyLastUsed" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          accessKeyId: S.optional(SensitiveString),
          secretAccessKey: S.optional(SensitiveString),
          status: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          lastUsed: S.optional(__S(1568, __c98, 0)),
        }),
      ).annotate({ identifier: "AccessKey" });
  }
}
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          certificateName: S.String,
          domainName: S.String,
          subjectAlternativeNames: S.optional(__S(256, __c16, 0)),
          tags: S.optional(__S(1441, __c90, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateCertificate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateCertificateRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          certificate: S.optional(__S(1621, __c101, 5)),
          operations: S.optional(__S(2912, __c182, 0)),
        }),
      ).annotate({ identifier: "CreateCertificateResult" });
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ code: S.optional(S.String), message: S.optional(S.String) }),
      ).annotate({ identifier: "DnsRecordCreationState" });
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          type: S.optional(S.String),
          value: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResourceRecord" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          domainName: S.optional(S.String),
          resourceRecord: S.optional(__S(1616, __c101, 0)),
          dnsRecordCreationState: S.optional(__S(1600, __c100, 0)),
          validationStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "DomainValidationRecord" });
    case 2:
      return S.Array(__S(1617, __c101, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          domainValidationRecords: S.optional(__S(1618, __c101, 2)),
          renewalStatus: S.optional(S.String),
          renewalStatusReason: S.optional(S.String),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "RenewalSummary" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          name: S.optional(S.String),
          domainName: S.optional(S.String),
          status: S.optional(S.String),
          serialNumber: S.optional(S.String),
          subjectAlternativeNames: S.optional(__S(256, __c16, 0)),
          domainValidationRecords: S.optional(__S(1618, __c101, 2)),
          requestFailureReason: S.optional(S.String),
          inUseResourceCount: S.optional(S.Number),
          keyAlgorithm: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          issuedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          issuerCA: S.optional(S.String),
          notBefore: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          notAfter: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          eligibleToRenew: S.optional(S.String),
          renewalSummary: S.optional(__S(1619, __c101, 3)),
          revokedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          revocationReason: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
          supportCode: S.optional(S.String),
        }),
      ).annotate({ identifier: "Certificate" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          certificateArn: S.optional(S.String),
          certificateName: S.optional(S.String),
          domainName: S.optional(S.String),
          certificateDetail: S.optional(__S(1620, __c101, 4)),
          tags: S.optional(__S(1441, __c90, 1)),
        }),
      ).annotate({ identifier: "CertificateSummary" });
  }
}
function __c102(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceName: S.String,
          instanceType: S.String,
          portInfoSource: S.String,
          userData: S.optional(S.String),
          availabilityZone: S.String,
        }),
      ).annotate({ identifier: "InstanceEntry" });
    case 1:
      return S.Array(__S(1632, __c102, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ instances: __S(1633, __c102, 1) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateCloudFormationStack" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateCloudFormationStackRequest" });
  }
}
function __c103(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          protocol: S.String,
          contactEndpoint: S.String,
          tags: S.optional(__S(1441, __c90, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateContactMethod" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateContactMethodRequest" });
  }
}
function __c104(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          containers: S.optional(__S(1746, __c109, 2)),
          publicEndpoint: S.optional(__S(1696, __c106, 0)),
        }),
      ).annotate({ identifier: "ContainerServiceDeploymentRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          serviceName: S.String,
          power: S.String,
          scale: S.Number,
          tags: S.optional(__S(1441, __c90, 1)),
          publicDomainNames: S.optional(__S(1760, __c110, 0)),
          deployment: S.optional(__S(1664, __c104, 0)),
          privateRegistryAccess: S.optional(__S(1681, __c105, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/container-services" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateContainerServiceRequest" });
  }
}
function __c105(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ isActive: S.optional(S.Boolean) })).annotate({
        identifier: "ContainerServiceECRImagePullerRoleRequest",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({ ecrImagePullerRole: S.optional(__S(1680, __c105, 0)) }),
      ).annotate({ identifier: "PrivateRegistryAccessRequest" });
  }
}
function __c106(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          containerName: S.String,
          containerPort: S.Number,
          healthCheck: S.optional(__S(1747, __c109, 3)),
        }),
      ).annotate({ identifier: "EndpointRequest" });
  }
}
function __c107(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ containerService: S.optional(__S(1763, __c110, 3)) }),
      ).annotate({ identifier: "CreateContainerServiceResult" });
  }
}
function __c108(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c109(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
    case 1:
      return S.suspend(() =>
        S.Struct({
          image: S.optional(S.String),
          command: S.optional(__S(256, __c16, 0)),
          environment: S.optional(__S(1728, __c108, 0)),
          ports: S.optional(__S(1744, __c109, 0)),
        }),
      ).annotate({ identifier: "Container" });
    case 2:
      return S.Record(S.String, /*@__PURE__*/ __S(1745, __c109, 1).pipe(S.optional));
    case 3:
      return S.suspend(() =>
        S.Struct({
          healthyThreshold: S.optional(S.Number),
          unhealthyThreshold: S.optional(S.Number),
          timeoutSeconds: S.optional(S.Number),
          intervalSeconds: S.optional(S.Number),
          path: S.optional(S.String),
          successCodes: S.optional(S.String),
        }),
      ).annotate({ identifier: "ContainerServiceHealthCheckConfig" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          containerName: S.optional(S.String),
          containerPort: S.optional(S.Number),
          healthCheck: S.optional(__S(1747, __c109, 3)),
        }),
      ).annotate({ identifier: "ContainerServiceEndpoint" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          version: S.optional(S.Number),
          state: S.optional(S.String),
          containers: S.optional(__S(1746, __c109, 2)),
          publicEndpoint: S.optional(__S(1748, __c109, 4)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ContainerServiceDeployment" });
  }
}
function __c110(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ __S(256, __c16, 0).pipe(S.optional));
    case 1:
      return S.suspend(() =>
        S.Struct({ isActive: S.optional(S.Boolean), principalArn: S.optional(S.String) }),
      ).annotate({ identifier: "ContainerServiceECRImagePullerRole" });
    case 2:
      return S.suspend(() =>
        S.Struct({ ecrImagePullerRole: S.optional(__S(1761, __c110, 1)) }),
      ).annotate({ identifier: "PrivateRegistryAccess" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          containerServiceName: S.optional(S.String),
          arn: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          resourceType: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
          power: S.optional(S.String),
          powerId: S.optional(S.String),
          state: S.optional(S.String),
          stateDetail: S.optional(__S(1600, __c100, 0)),
          scale: S.optional(S.Number),
          currentDeployment: S.optional(__S(1749, __c109, 5)),
          nextDeployment: S.optional(__S(1749, __c109, 5)),
          isDisabled: S.optional(S.Boolean),
          principalArn: S.optional(S.String),
          privateDomainName: S.optional(S.String),
          publicDomainNames: S.optional(__S(1760, __c110, 0)),
          url: S.optional(S.String),
          privateRegistryAccess: S.optional(__S(1762, __c110, 2)),
        }),
      ).annotate({ identifier: "ContainerService" });
  }
}
function __c111(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceName: S.String.pipe(T.HttpLabel("serviceName")),
          containers: S.optional(__S(1746, __c109, 2)),
          publicEndpoint: S.optional(__S(1696, __c106, 0)),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/ls/api/2016-11-28/container-services/{serviceName}/deployments",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateContainerServiceDeploymentRequest" });
  }
}
function __c112(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/container-registry-login" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateContainerServiceRegistryLoginRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          username: S.optional(S.String),
          password: S.optional(SensitiveString),
          expiresAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          registry: S.optional(S.String),
        }),
      ).annotate({ identifier: "ContainerServiceRegistryLogin" });
    case 2:
      return S.suspend(() =>
        S.Struct({ registryLogin: S.optional(__S(1793, __c112, 1)) }),
      ).annotate({ identifier: "CreateContainerServiceRegistryLoginResult" });
  }
}
function __c113(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          diskName: S.String,
          availabilityZone: S.String,
          sizeInGb: S.Number,
          tags: S.optional(__S(1441, __c90, 1)),
          addOns: S.optional(__S(1824, __c114, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateDisk" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateDiskRequest" });
  }
}
function __c114(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(1842, __c115, 2));
  }
}
function __c115(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ snapshotTimeOfDay: S.optional(S.String) })).annotate({
        identifier: "AutoSnapshotAddOnRequest",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({ threshold: S.optional(S.String), duration: S.optional(S.String) }),
      ).annotate({ identifier: "StopInstanceOnIdleRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          addOnType: S.String,
          autoSnapshotAddOnRequest: S.optional(__S(1840, __c115, 0)),
          stopInstanceOnIdleRequest: S.optional(__S(1841, __c115, 1)),
        }),
      ).annotate({ identifier: "AddOnRequest" });
  }
}
function __c116(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          diskName: S.String,
          diskSnapshotName: S.optional(S.String),
          availabilityZone: S.String,
          sizeInGb: S.Number,
          tags: S.optional(__S(1441, __c90, 1)),
          addOns: S.optional(__S(1824, __c114, 0)),
          sourceDiskName: S.optional(S.String),
          restoreDate: S.optional(S.String),
          useLatestRestorableAutoSnapshot: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateDiskFromSnapshot" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateDiskFromSnapshotRequest" });
  }
}
function __c117(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          diskName: S.optional(S.String),
          diskSnapshotName: S.String,
          instanceName: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateDiskSnapshot" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateDiskSnapshotRequest" });
  }
}
function __c118(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          distributionName: S.String,
          origin: __S(1904, __c119, 0),
          defaultCacheBehavior: __S(1968, __c123, 0),
          cacheBehaviorSettings: S.optional(__S(1972, __c123, 4)),
          cacheBehaviors: S.optional(__S(1974, __c123, 6)),
          bundleId: S.String,
          ipAddressType: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
          certificateName: S.optional(S.String),
          viewerMinimumTlsProtocolVersion: S.optional(S.String),
          enablePrivateOriginAccess: S.optional(S.Boolean),
          defaultRootObject: S.optional(S.String),
          customErrorResponses: S.optional(__S(1976, __c123, 8)),
          enableWaf: S.optional(S.Boolean),
          wafRules: S.optional(__S(1982, __c123, 14)),
          subdomainName: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateDistribution" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateDistributionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          distribution: S.optional(__S(1939, __c121, 3)),
          operation: S.optional(__S(2976, __c186, 0)),
        }),
      ).annotate({ identifier: "CreateDistributionResult" });
  }
}
function __c119(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          regionName: S.optional(S.String),
          protocolPolicy: S.optional(S.String),
          responseTimeout: S.optional(S.Number),
          ipAddressType: S.optional(S.String),
        }),
      ).annotate({ identifier: "InputOrigin" });
  }
}
function __c120(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c121(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          resourceType: S.optional(S.String),
          regionName: S.optional(S.String),
          protocolPolicy: S.optional(S.String),
          responseTimeout: S.optional(S.Number),
          ipAddressType: S.optional(S.String),
          isPrivateOriginAccessEnabled: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "Origin" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          isWafEnabled: S.optional(S.Boolean),
          wafRules: S.optional(__S(1982, __c123, 14)),
        }),
      ).annotate({ identifier: "WafConfig" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          state: S.String,
          errorCode: S.optional(S.String),
          errorDetails: S.optional(S.String),
        }),
      ).annotate({ identifier: "LightsailDistributionSubdomain" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          arn: S.optional(S.String),
          supportCode: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          resourceType: S.optional(S.String),
          alternativeDomainNames: S.optional(__S(256, __c16, 0)),
          status: S.optional(S.String),
          isEnabled: S.optional(S.Boolean),
          domainName: S.optional(S.String),
          bundleId: S.optional(S.String),
          certificateName: S.optional(S.String),
          origin: S.optional(__S(1936, __c121, 0)),
          originPublicDNS: S.optional(S.String),
          defaultCacheBehavior: S.optional(__S(1968, __c123, 0)),
          cacheBehaviorSettings: S.optional(__S(1972, __c123, 4)),
          cacheBehaviors: S.optional(__S(1974, __c123, 6)),
          ableToUpdateBundle: S.optional(S.Boolean),
          ipAddressType: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
          viewerMinimumTlsProtocolVersion: S.optional(S.String),
          defaultRootObject: S.optional(S.String),
          customErrorResponses: S.optional(__S(1976, __c123, 8)),
          waf: S.optional(__S(1937, __c121, 1)),
          subdomain: S.optional(__S(1938, __c121, 2)),
        }),
      ).annotate({ identifier: "LightsailDistribution" });
  }
}
function __c122(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.Number);
  }
}
function __c123(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ behavior: S.optional(S.String) })).annotate({
        identifier: "CacheBehavior",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          option: S.optional(S.String),
          cookiesAllowList: S.optional(__S(256, __c16, 0)),
        }),
      ).annotate({ identifier: "CookieObject" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          option: S.optional(S.String),
          headersAllowList: S.optional(__S(1920, __c120, 0)),
        }),
      ).annotate({ identifier: "HeaderObject" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          option: S.optional(S.Boolean),
          queryStringsAllowList: S.optional(__S(256, __c16, 0)),
        }),
      ).annotate({ identifier: "QueryStringObject" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          defaultTTL: S.optional(S.Number),
          minimumTTL: S.optional(S.Number),
          maximumTTL: S.optional(S.Number),
          allowedHTTPMethods: S.optional(S.String),
          cachedHTTPMethods: S.optional(S.String),
          forwardedCookies: S.optional(__S(1969, __c123, 1)),
          forwardedHeaders: S.optional(__S(1970, __c123, 2)),
          forwardedQueryStrings: S.optional(__S(1971, __c123, 3)),
        }),
      ).annotate({ identifier: "CacheSettings" });
    case 5:
      return S.suspend(() =>
        S.Struct({ path: S.optional(S.String), behavior: S.optional(S.String) }),
      ).annotate({ identifier: "CacheBehaviorPerPath" });
    case 6:
      return S.Array(__S(1973, __c123, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          errorCode: S.optional(S.Number),
          responseCode: S.optional(S.String),
          responsePagePath: S.optional(S.String),
          errorCachingMinTTL: S.optional(S.Number),
        }),
      ).annotate({ identifier: "DistributionCustomErrorResponse" });
    case 8:
      return S.Array(__S(1975, __c123, 7));
    case 9:
      return S.suspend(() =>
        S.Struct({
          successCodes: S.optional(__S(1952, __c122, 0)),
          failureCodes: S.optional(__S(1952, __c122, 0)),
        }),
      ).annotate({ identifier: "WafResponseInspection" });
    case 10:
      return S.suspend(() =>
        S.Struct({
          loginPath: S.optional(S.String),
          payloadType: S.optional(S.String),
          usernameField: S.optional(S.String),
          passwordField: S.optional(S.String),
          responseInspection: S.optional(__S(1977, __c123, 9)),
        }),
      ).annotate({ identifier: "WafAtpConfig" });
    case 11:
      return S.suspend(() =>
        S.Struct({
          payloadType: S.optional(S.String),
          creationPath: S.optional(S.String),
          registrationPagePath: S.optional(S.String),
          responseInspection: S.optional(__S(1977, __c123, 9)),
        }),
      ).annotate({ identifier: "WafAcfpConfig" });
    case 12:
      return S.suspend(() => S.Struct({ inspectionLevel: S.optional(S.String) })).annotate({
        identifier: "WafBotControlConfig",
      });
    case 13:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          atpConfig: S.optional(__S(1978, __c123, 10)),
          acfpConfig: S.optional(__S(1979, __c123, 11)),
          botControlConfig: S.optional(__S(1980, __c123, 12)),
        }),
      ).annotate({ identifier: "WafRule" });
    case 14:
      return S.Array(__S(1981, __c123, 13));
  }
}
function __c124(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ domainName: S.String, tags: S.optional(__S(1441, __c90, 1)) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateDomain" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateDomainRequest" });
  }
}
function __c125(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ domainName: S.String, domainEntry: __S(2016, __c126, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateDomainEntry" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateDomainEntryRequest" });
  }
}
function __c126(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          name: S.optional(S.String),
          target: S.optional(S.String),
          isAlias: S.optional(S.Boolean),
          type: S.optional(S.String),
          options: S.optional(__S(1728, __c108, 0)),
        }),
      ).annotate({ identifier: "DomainEntry" });
  }
}
function __c127(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/create-gui-session-access-details" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateGUISessionAccessDetailsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          url: S.optional(SensitiveString),
          isPrimary: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "Session" });
    case 2:
      return S.Array(__S(2033, __c127, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          resourceName: S.optional(S.String),
          status: S.optional(S.String),
          percentageComplete: S.optional(S.Number),
          failureReason: S.optional(S.String),
          sessions: S.optional(__S(2034, __c127, 2)),
        }),
      ).annotate({ identifier: "CreateGUISessionAccessDetailsResult" });
  }
}
function __c128(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          instanceNames: __S(256, __c16, 0),
          availabilityZone: S.String,
          customImageName: S.optional(S.String),
          blueprintId: S.String,
          bundleId: S.String,
          userData: S.optional(S.String),
          keyPairName: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
          addOns: S.optional(__S(1824, __c114, 0)),
          ipAddressType: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateInstances" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateInstancesRequest" });
  }
}
function __c129(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ originalDiskPath: S.optional(S.String), newDiskName: S.optional(S.String) }),
      ).annotate({ identifier: "DiskMap" });
    case 1:
      return S.Array(__S(2064, __c129, 0));
    case 2:
      return S.Record(S.String, /*@__PURE__*/ __S(2065, __c129, 1).pipe(S.optional));
    case 3:
      return S.suspend(() =>
        S.Struct({
          instanceNames: __S(256, __c16, 0),
          attachedDiskMapping: S.optional(__S(2066, __c129, 2)),
          availabilityZone: S.String,
          instanceSnapshotName: S.optional(S.String),
          bundleId: S.String,
          userData: S.optional(S.String),
          keyPairName: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
          addOns: S.optional(__S(1824, __c114, 0)),
          ipAddressType: S.optional(S.String),
          sourceInstanceName: S.optional(S.String),
          restoreDate: S.optional(S.String),
          useLatestRestorableAutoSnapshot: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateInstancesFromSnapshot" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateInstancesFromSnapshotRequest" });
  }
}
function __c130(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          instanceSnapshotName: S.String,
          instanceName: S.String,
          tags: S.optional(__S(1441, __c90, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateInstanceSnapshot" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateInstanceSnapshotRequest" });
  }
}
function __c131(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ keyPairName: S.String, tags: S.optional(__S(1441, __c90, 1)) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateKeyPair" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateKeyPairRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          keyPair: S.optional(__S(2112, __c132, 0)),
          publicKeyBase64: S.optional(S.String),
          privateKeyBase64: S.optional(SensitiveString),
          operation: S.optional(__S(2976, __c186, 0)),
        }),
      ).annotate({ identifier: "CreateKeyPairResult" });
  }
}
function __c132(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          arn: S.optional(S.String),
          supportCode: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          resourceType: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
          fingerprint: S.optional(S.String),
        }),
      ).annotate({ identifier: "KeyPair" });
  }
}
function __c133(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          loadBalancerName: S.String,
          instancePort: S.Number,
          healthCheckPath: S.optional(S.String),
          certificateName: S.optional(S.String),
          certificateDomainName: S.optional(S.String),
          certificateAlternativeNames: S.optional(__S(256, __c16, 0)),
          tags: S.optional(__S(1441, __c90, 1)),
          ipAddressType: S.optional(S.String),
          tlsPolicyName: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateLoadBalancer" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateLoadBalancerRequest" });
  }
}
function __c134(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          loadBalancerName: S.String,
          certificateName: S.String,
          certificateDomainName: S.String,
          certificateAlternativeNames: S.optional(__S(256, __c16, 0)),
          tags: S.optional(__S(1441, __c90, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateLoadBalancerTlsCertificate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateLoadBalancerTlsCertificateRequest" });
  }
}
function __c135(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          relationalDatabaseName: S.String,
          availabilityZone: S.optional(S.String),
          relationalDatabaseBlueprintId: S.String,
          relationalDatabaseBundleId: S.String,
          masterDatabaseName: S.String,
          masterUsername: S.String,
          masterUserPassword: S.optional(SensitiveString),
          preferredBackupWindow: S.optional(S.String),
          preferredMaintenanceWindow: S.optional(S.String),
          publiclyAccessible: S.optional(S.Boolean),
          tags: S.optional(__S(1441, __c90, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateRelationalDatabase" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateRelationalDatabaseRequest" });
  }
}
function __c136(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          relationalDatabaseName: S.String,
          availabilityZone: S.optional(S.String),
          publiclyAccessible: S.optional(S.Boolean),
          relationalDatabaseSnapshotName: S.optional(S.String),
          relationalDatabaseBundleId: S.optional(S.String),
          sourceRelationalDatabaseName: S.optional(S.String),
          restoreTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          useLatestRestorableTime: S.optional(S.Boolean),
          tags: S.optional(__S(1441, __c90, 1)),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/ls/api/2016-11-28/CreateRelationalDatabaseFromSnapshot",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateRelationalDatabaseFromSnapshotRequest" });
  }
}
function __c137(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          relationalDatabaseName: S.String,
          relationalDatabaseSnapshotName: S.String,
          tags: S.optional(__S(1441, __c90, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateRelationalDatabaseSnapshot" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateRelationalDatabaseSnapshotRequest" });
  }
}
function __c138(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ subdomainName: S.String, tags: S.optional(__S(1441, __c90, 1)) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/CreateSubdomain" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateSubdomainRequest" });
  }
}
function __c139(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          name: S.optional(S.String),
          attachedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "SubdomainAttachableResource" });
    case 1:
      return S.Array(
        /*@__PURE__*/ S.suspend((): S.Schema<Subdomain> => __S(2226, __c139, 2)).annotate({
          identifier: "Subdomain",
        }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          subdomainName: S.optional(S.String),
          arn: S.optional(S.String),
          fqdn: S.optional(S.String),
          depth: S.optional(S.Number),
          state: S.optional(S.String),
          attachedResource: S.optional(__S(2224, __c139, 0)),
          attachingResource: S.optional(__S(2224, __c139, 0)),
          location: S.optional(__S(2960, __c185, 0)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          parentFqdn: S.optional(S.String),
          children: S.optional(
            S.suspend(() => __S(2225, __c139, 1)).annotate({ identifier: "SubdomainList" }),
          ),
          tags: S.optional(__S(1441, __c90, 1)),
        }),
      ).annotate({ identifier: "Subdomain" });
  }
}
function __c140(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          subdomain: S.optional(__S(2226, __c139, 2)),
          operation: S.optional(__S(2976, __c186, 0)),
        }),
      ).annotate({ identifier: "CreateSubdomainResult" });
  }
}
function __c141(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ alarmName: S.String.pipe(T.HttpLabel("alarmName")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/ls/api/2016-11-28/DeleteAlarm/{alarmName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAlarmRequest" });
  }
}
function __c142(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceName: S.String, date: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteAutoSnapshot" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAutoSnapshotRequest" });
  }
}
function __c143(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ bucketName: S.String, forceDelete: S.optional(S.Boolean) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteBucket" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteBucketRequest" });
  }
}
function __c144(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ bucketName: S.String, accessKeyId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteBucketAccessKey" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteBucketAccessKeyRequest" });
  }
}
function __c145(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ certificateName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteCertificate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteCertificateRequest" });
  }
}
function __c146(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ protocol: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteContactMethod" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteContactMethodRequest" });
  }
}
function __c147(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceName: S.String.pipe(T.HttpLabel("serviceName")),
          image: S.String.pipe(T.HttpLabel("image")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/ls/api/2016-11-28/container-services/{serviceName}/images/{image}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteContainerImageRequest" });
  }
}
function __c148(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "DeleteContainerImageResult" });
  }
}
function __c149(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceName: S.String.pipe(T.HttpLabel("serviceName")) }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/ls/api/2016-11-28/container-services/{serviceName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteContainerServiceRequest" });
  }
}
function __c150(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ diskName: S.String, forceDeleteAddOns: S.optional(S.Boolean) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteDisk" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteDiskRequest" });
  }
}
function __c151(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ diskSnapshotName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteDiskSnapshot" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteDiskSnapshotRequest" });
  }
}
function __c152(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ distributionName: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteDistribution" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteDistributionRequest" });
  }
}
function __c153(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ domainName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteDomain" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteDomainRequest" });
  }
}
function __c154(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ domainName: S.String, domainEntry: __S(2016, __c126, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteDomainEntry" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteDomainEntryRequest" });
  }
}
function __c155(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ instanceName: S.String, forceDeleteAddOns: S.optional(S.Boolean) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteInstance" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteInstanceRequest" });
  }
}
function __c156(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ instanceSnapshotName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteInstanceSnapshot" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteInstanceSnapshotRequest" });
  }
}
function __c157(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ keyPairName: S.String, expectedFingerprint: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteKeyPair" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteKeyPairRequest" });
  }
}
function __c158(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ instanceName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteKnownHostKeys" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteKnownHostKeysRequest" });
  }
}
function __c159(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ loadBalancerName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteLoadBalancer" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteLoadBalancerRequest" });
  }
}
function __c160(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          loadBalancerName: S.String,
          certificateName: S.String,
          force: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteLoadBalancerTlsCertificate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteLoadBalancerTlsCertificateRequest" });
  }
}
function __c161(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          relationalDatabaseName: S.String,
          skipFinalSnapshot: S.optional(S.Boolean),
          finalRelationalDatabaseSnapshotName: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteRelationalDatabase" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteRelationalDatabaseRequest" });
  }
}
function __c162(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ relationalDatabaseSnapshotName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteRelationalDatabaseSnapshot" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteRelationalDatabaseSnapshotRequest" });
  }
}
function __c163(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ subdomainName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DeleteSubdomain" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteSubdomainRequest" });
  }
}
function __c164(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ distributionName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DetachCertificateFromDistribution" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DetachCertificateFromDistributionRequest" });
  }
}
function __c165(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ diskName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DetachDisk" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DetachDiskRequest" });
  }
}
function __c166(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ loadBalancerName: S.String, instanceNames: __S(256, __c16, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DetachInstancesFromLoadBalancer" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DetachInstancesFromLoadBalancerRequest" });
  }
}
function __c167(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ staticIpName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DetachStaticIp" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DetachStaticIpRequest" });
  }
}
function __c168(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ addOnType: S.String, resourceName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DisableAddOn" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DisableAddOnRequest" });
  }
}
function __c169(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/DownloadDefaultKeyPair" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DownloadDefaultKeyPairRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          publicKeyBase64: S.optional(S.String),
          privateKeyBase64: S.optional(SensitiveString),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "DownloadDefaultKeyPairResult" });
  }
}
function __c170(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceName: S.String, addOnRequest: __S(1842, __c115, 2) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/EnableAddOn" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "EnableAddOnRequest" });
  }
}
function __c171(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sourceSnapshotName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/ExportSnapshot" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ExportSnapshotRequest" });
  }
}
function __c172(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetActiveNames" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetActiveNamesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          activeNames: S.optional(__S(256, __c16, 0)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetActiveNamesResult" });
  }
}
function __c173(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          alarmName: S.optional(S.String).pipe(T.HttpQuery("alarmName")),
          pageToken: S.optional(S.String).pipe(T.HttpQuery("pageToken")),
          monitoredResourceName: S.optional(S.String).pipe(T.HttpQuery("monitoredResourceName")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/ls/api/2016-11-28/GetAlarms" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAlarmsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          name: S.optional(S.String),
          resourceType: S.optional(S.String),
        }),
      ).annotate({ identifier: "MonitoredResourceInfo" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          arn: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          resourceType: S.optional(S.String),
          supportCode: S.optional(S.String),
          monitoredResourceInfo: S.optional(__S(2769, __c173, 1)),
          comparisonOperator: S.optional(S.String),
          evaluationPeriods: S.optional(S.Number),
          period: S.optional(S.Number),
          threshold: S.optional(S.Number),
          datapointsToAlarm: S.optional(S.Number),
          treatMissingData: S.optional(S.String),
          statistic: S.optional(S.String),
          metricName: S.optional(S.String),
          state: S.optional(S.String),
          unit: S.optional(S.String),
          contactProtocols: S.optional(__S(1920, __c120, 0)),
          notificationTriggers: S.optional(__S(1920, __c120, 0)),
          notificationEnabled: S.optional(S.Boolean),
          tags: S.optional(__S(1441, __c90, 1)),
        }),
      ).annotate({ identifier: "Alarm" });
    case 3:
      return S.Array(__S(2770, __c173, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ alarms: S.optional(__S(2771, __c173, 3)), nextPageToken: S.optional(S.String) }),
      ).annotate({ identifier: "GetAlarmsResult" });
  }
}
function __c174(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetAutoSnapshots" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAutoSnapshotsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ path: S.optional(S.String), sizeInGb: S.optional(S.Number) }),
      ).annotate({ identifier: "AttachedDisk" });
    case 2:
      return S.Array(__S(2785, __c174, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          date: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          status: S.optional(S.String),
          fromAttachedDisks: S.optional(__S(2786, __c174, 2)),
        }),
      ).annotate({ identifier: "AutoSnapshotDetails" });
    case 4:
      return S.Array(__S(2787, __c174, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          resourceName: S.optional(S.String),
          resourceType: S.optional(S.String),
          autoSnapshots: S.optional(__S(2788, __c174, 4)),
        }),
      ).annotate({ identifier: "GetAutoSnapshotsResult" });
  }
}
function __c175(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          includeInactive: S.optional(S.Boolean),
          pageToken: S.optional(S.String),
          appCategory: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetBlueprints" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetBlueprintsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          blueprintId: S.optional(S.String),
          name: S.optional(S.String),
          group: S.optional(S.String),
          type: S.optional(S.String),
          description: S.optional(S.String),
          isActive: S.optional(S.Boolean),
          minPower: S.optional(S.Number),
          version: S.optional(S.String),
          versionCode: S.optional(S.String),
          productUrl: S.optional(S.String),
          licenseUrl: S.optional(S.String),
          platform: S.optional(S.String),
          appCategory: S.optional(S.String),
        }),
      ).annotate({ identifier: "Blueprint" });
    case 2:
      return S.Array(__S(2801, __c175, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          blueprints: S.optional(__S(2802, __c175, 2)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetBlueprintsResult" });
  }
}
function __c176(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ bucketName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetBucketAccessKeys" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetBucketAccessKeysRequest" });
    case 1:
      return S.Array(__S(1569, __c98, 1));
    case 2:
      return S.suspend(() => S.Struct({ accessKeys: S.optional(__S(2817, __c176, 1)) })).annotate({
        identifier: "GetBucketAccessKeysResult",
      });
  }
}
function __c177(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ includeInactive: S.optional(S.Boolean) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetBucketBundles" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetBucketBundlesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          bundleId: S.optional(S.String),
          name: S.optional(S.String),
          price: S.optional(S.Number),
          storagePerMonthInGb: S.optional(S.Number),
          transferPerMonthInGb: S.optional(S.Number),
          isActive: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "BucketBundle" });
    case 2:
      return S.Array(__S(2833, __c177, 1));
    case 3:
      return S.suspend(() => S.Struct({ bundles: S.optional(__S(2834, __c177, 2)) })).annotate({
        identifier: "GetBucketBundlesResult",
      });
  }
}
function __c178(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          bucketName: S.String,
          metricName: S.String,
          startTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          endTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          period: S.Number,
          statistics: __S(1920, __c120, 0),
          unit: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetBucketMetricData" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetBucketMetricDataRequest" });
  }
}
function __c179(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          average: S.optional(S.Number),
          maximum: S.optional(S.Number),
          minimum: S.optional(S.Number),
          sampleCount: S.optional(S.Number),
          sum: S.optional(S.Number),
          timestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          unit: S.optional(S.String),
        }),
      ).annotate({ identifier: "MetricDatapoint" });
    case 1:
      return S.Array(__S(2864, __c179, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          metricName: S.optional(S.String),
          metricData: S.optional(__S(2865, __c179, 1)),
        }),
      ).annotate({ identifier: "GetBucketMetricDataResult" });
  }
}
function __c180(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          bucketName: S.optional(S.String),
          pageToken: S.optional(S.String),
          includeConnectedResources: S.optional(S.Boolean),
          includeCors: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetBuckets" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetBucketsRequest" });
    case 1:
      return S.Array(__S(1464, __c91, 8));
    case 2:
      return S.suspend(() =>
        S.Struct({
          status: S.optional(S.String),
          lastSyncedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          message: S.optional(S.String),
          bpaImpactsLightsail: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "AccountLevelBpaSync" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          buckets: S.optional(__S(2881, __c180, 1)),
          nextPageToken: S.optional(S.String),
          accountLevelBpaSync: S.optional(__S(2882, __c180, 2)),
        }),
      ).annotate({ identifier: "GetBucketsResult" });
  }
}
function __c181(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ staticIpName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/AllocateStaticIp" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AllocateStaticIpRequest" });
  }
}
function __c182(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(2976, __c186, 0));
  }
}
function __c183(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ operations: S.optional(__S(2912, __c182, 0)) })).annotate({
        identifier: "AllocateStaticIpResult",
      });
  }
}
function __c184(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ zoneName: S.optional(S.String), state: S.optional(S.String) }),
      ).annotate({ identifier: "AvailabilityZone" });
    case 1:
      return S.Array(__S(2944, __c184, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          continentCode: S.optional(S.String),
          description: S.optional(S.String),
          displayName: S.optional(S.String),
          name: S.optional(S.String),
          availabilityZones: S.optional(__S(2945, __c184, 1)),
          relationalDatabaseAvailabilityZones: S.optional(__S(2945, __c184, 1)),
        }),
      ).annotate({ identifier: "Region" });
  }
}
function __c185(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ availabilityZone: S.optional(S.String), regionName: S.optional(S.String) }),
      ).annotate({ identifier: "ResourceLocation" });
  }
}
function __c186(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          resourceName: S.optional(S.String),
          resourceType: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          isTerminal: S.optional(S.Boolean),
          operationDetails: S.optional(S.String),
          operationType: S.optional(S.String),
          status: S.optional(S.String),
          statusChangedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          errorCode: S.optional(S.String),
          errorDetails: S.optional(S.String),
        }),
      ).annotate({ identifier: "Operation" });
  }
}
function __c187(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          includeInactive: S.optional(S.Boolean),
          pageToken: S.optional(S.String),
          appCategory: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetBundles" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetBundlesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          price: S.optional(S.Number),
          cpuCount: S.optional(S.Number),
          diskSizeInGb: S.optional(S.Number),
          bundleId: S.optional(S.String),
          instanceType: S.optional(S.String),
          isActive: S.optional(S.Boolean),
          name: S.optional(S.String),
          power: S.optional(S.Number),
          ramSizeInGb: S.optional(S.Number),
          transferPerMonthInGb: S.optional(S.Number),
          supportedPlatforms: S.optional(__S(1920, __c120, 0)),
          supportedAppCategories: S.optional(__S(1920, __c120, 0)),
          publicIpv4AddressCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "Bundle" });
    case 2:
      return S.Array(__S(2993, __c187, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          bundles: S.optional(__S(2994, __c187, 2)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetBundlesResult" });
  }
}
function __c188(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          certificateStatuses: S.optional(__S(1920, __c120, 0)),
          includeCertificateDetails: S.optional(S.Boolean),
          certificateName: S.optional(S.String),
          pageToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetCertificates" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCertificatesRequest" });
    case 1:
      return S.Array(__S(1621, __c101, 5));
    case 2:
      return S.suspend(() =>
        S.Struct({
          certificates: S.optional(__S(3009, __c188, 1)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetCertificatesResult" });
  }
}
function __c189(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetCloudFormationStackRecords" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCloudFormationStackRecordsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          resourceType: S.optional(S.String),
          name: S.optional(S.String),
          arn: S.optional(S.String),
        }),
      ).annotate({ identifier: "CloudFormationStackRecordSourceInfo" });
    case 2:
      return S.Array(__S(3025, __c189, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          arn: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          resourceType: S.optional(S.String),
          state: S.optional(S.String),
          sourceInfo: S.optional(__S(3026, __c189, 2)),
          destinationInfo: S.optional(__S(3040, __c190, 0)),
        }),
      ).annotate({ identifier: "CloudFormationStackRecord" });
    case 4:
      return S.Array(__S(3027, __c189, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          cloudFormationStackRecords: S.optional(__S(3028, __c189, 4)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetCloudFormationStackRecordsResult" });
  }
}
function __c190(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.optional(S.String), service: S.optional(S.String) }),
      ).annotate({ identifier: "DestinationInfo" });
  }
}
function __c191(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          protocols: S.optional(__S(1920, __c120, 0)).pipe(T.HttpQuery("protocols")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/ls/api/2016-11-28/GetContactMethods" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetContactMethodsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          contactEndpoint: S.optional(S.String),
          status: S.optional(S.String),
          protocol: S.optional(S.String),
          name: S.optional(S.String),
          arn: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          resourceType: S.optional(S.String),
          supportCode: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
        }),
      ).annotate({ identifier: "ContactMethod" });
    case 2:
      return S.Array(__S(3057, __c191, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ contactMethods: S.optional(__S(3058, __c191, 2)) }),
      ).annotate({ identifier: "GetContactMethodsResult" });
  }
}
function __c192(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/ls/api/2016-11-28/container-api-metadata" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetContainerAPIMetadataRequest" });
    case 1:
      return S.Array(__S(1728, __c108, 0));
    case 2:
      return S.suspend(() => S.Struct({ metadata: S.optional(__S(3073, __c192, 1)) })).annotate({
        identifier: "GetContainerAPIMetadataResult",
      });
  }
}
function __c193(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceName: S.String.pipe(T.HttpLabel("serviceName")) }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/ls/api/2016-11-28/container-services/{serviceName}/images",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetContainerImagesRequest" });
    case 1:
      return S.Array(__S(3104, __c194, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ containerImages: S.optional(__S(3089, __c193, 1)) }),
      ).annotate({ identifier: "GetContainerImagesResult" });
  }
}
function __c194(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          image: S.optional(S.String),
          digest: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ContainerImage" });
  }
}
function __c195(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceName: S.String.pipe(T.HttpLabel("serviceName")),
          containerName: S.String.pipe(T.HttpLabel("containerName")),
          startTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("startTime"),
          ),
          endTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("endTime"),
          ),
          filterPattern: S.optional(S.String).pipe(T.HttpQuery("filterPattern")),
          pageToken: S.optional(S.String).pipe(T.HttpQuery("pageToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/ls/api/2016-11-28/container-services/{serviceName}/containers/{containerName}/log",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetContainerLogRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          logEvents: S.optional(__S(3137, __c196, 1)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetContainerLogResult" });
  }
}
function __c196(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          message: S.optional(S.String),
        }),
      ).annotate({ identifier: "ContainerServiceLogEvent" });
    case 1:
      return S.Array(__S(3136, __c196, 0));
  }
}
function __c197(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceName: S.String.pipe(T.HttpLabel("serviceName")) }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/ls/api/2016-11-28/container-services/{serviceName}/deployments",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetContainerServiceDeploymentsRequest" });
    case 1:
      return S.Array(__S(1749, __c109, 5));
    case 2:
      return S.suspend(() => S.Struct({ deployments: S.optional(__S(3153, __c197, 1)) })).annotate({
        identifier: "GetContainerServiceDeploymentsResult",
      });
  }
}
function __c198(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceName: S.String.pipe(T.HttpLabel("serviceName")),
          metricName: S.String.pipe(T.HttpQuery("metricName")),
          startTime: T.DateFromString.pipe(T.TimestampFormat("date-time")).pipe(
            T.HttpQuery("startTime"),
          ),
          endTime: T.DateFromString.pipe(T.TimestampFormat("date-time")).pipe(
            T.HttpQuery("endTime"),
          ),
          period: S.Number.pipe(T.HttpQuery("period")),
          statistics: __S(1920, __c120, 0).pipe(T.HttpQuery("statistics")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/ls/api/2016-11-28/container-services/{serviceName}/metrics",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetContainerServiceMetricDataRequest" });
  }
}
function __c199(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/ls/api/2016-11-28/container-service-powers" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetContainerServicePowersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          powerId: S.optional(S.String),
          price: S.optional(S.Number),
          cpuCount: S.optional(S.Number),
          ramSizeInGb: S.optional(S.Number),
          name: S.optional(S.String),
          isActive: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "ContainerServicePower" });
    case 2:
      return S.Array(__S(3185, __c199, 1));
    case 3:
      return S.suspend(() => S.Struct({ powers: S.optional(__S(3186, __c199, 2)) })).annotate({
        identifier: "GetContainerServicePowersResult",
      });
  }
}
function __c200(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ distributionName: S.String, certificateName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/AttachCertificateToDistribution" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AttachCertificateToDistributionRequest" });
  }
}
function __c201(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ operation: S.optional(__S(2976, __c186, 0)) })).annotate({
        identifier: "AttachCertificateToDistributionResult",
      });
  }
}
function __c202(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceName: S.optional(S.String).pipe(T.HttpQuery("serviceName")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/ls/api/2016-11-28/container-services" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetContainerServicesRequest" });
    case 1:
      return S.Array(__S(1763, __c110, 3));
    case 2:
      return S.suspend(() =>
        S.Struct({ containerServices: S.optional(__S(3233, __c202, 1)) }),
      ).annotate({ identifier: "ContainerServicesListResult" });
  }
}
function __c203(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceName: S.String,
          startTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          endTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/budgettracker/getCostEstimate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCostEstimateRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          start: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          end: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "TimePeriod" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          usageCost: S.optional(S.Number),
          pricingUnit: S.optional(S.String),
          unit: S.optional(S.Number),
          currency: S.optional(S.String),
          timePeriod: S.optional(__S(3249, __c203, 1)),
        }),
      ).annotate({ identifier: "EstimateByTime" });
    case 3:
      return S.Array(__S(3250, __c203, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          usageType: S.optional(S.String),
          resultsByTime: S.optional(__S(3251, __c203, 3)),
        }),
      ).annotate({ identifier: "CostEstimate" });
    case 5:
      return S.Array(__S(3252, __c203, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          resourceName: S.optional(S.String),
          resourceType: S.optional(S.String),
          costEstimates: S.optional(__S(3253, __c203, 5)),
          startTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          endTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ResourceBudgetEstimate" });
    case 7:
      return S.Array(__S(3254, __c203, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({ resourcesBudgetEstimate: S.optional(__S(3255, __c203, 7)) }),
      ).annotate({ identifier: "GetCostEstimateResult" });
  }
}
function __c204(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ diskName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetDisk" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDiskRequest" });
    case 1:
      return S.suspend(() => S.Struct({ disk: S.optional(__S(3282, __c205, 2)) })).annotate({
        identifier: "GetDiskResult",
      });
  }
}
function __c205(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          status: S.optional(S.String),
          snapshotTimeOfDay: S.optional(S.String),
          nextSnapshotTimeOfDay: S.optional(S.String),
          threshold: S.optional(S.String),
          duration: S.optional(S.String),
        }),
      ).annotate({ identifier: "AddOn" });
    case 1:
      return S.Array(__S(3280, __c205, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          arn: S.optional(S.String),
          supportCode: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          resourceType: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
          addOns: S.optional(__S(3281, __c205, 1)),
          sizeInGb: S.optional(S.Number),
          isSystemDisk: S.optional(S.Boolean),
          iops: S.optional(S.Number),
          path: S.optional(S.String),
          state: S.optional(S.String),
          attachedTo: S.optional(S.String),
          isAttached: S.optional(S.Boolean),
          attachmentState: S.optional(S.String),
          gbInUse: S.optional(S.Number),
          autoMountStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "Disk" });
  }
}
function __c206(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetDisks" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDisksRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ disks: S.optional(__S(3312, __c207, 0)), nextPageToken: S.optional(S.String) }),
      ).annotate({ identifier: "GetDisksResult" });
  }
}
function __c207(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(3282, __c205, 2));
  }
}
function __c208(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ diskSnapshotName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetDiskSnapshot" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDiskSnapshotRequest" });
    case 1:
      return S.suspend(() => S.Struct({ diskSnapshot: S.optional(__S(3344, __c209, 0)) })).annotate(
        { identifier: "GetDiskSnapshotResult" },
      );
  }
}
function __c209(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          arn: S.optional(S.String),
          supportCode: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          location: S.optional(__S(2960, __c185, 0)),
          resourceType: S.optional(S.String),
          tags: S.optional(__S(1441, __c90, 1)),
          sizeInGb: S.optional(S.Number),
          state: S.optional(S.String),
          progress: S.optional(S.String),
          fromDiskName: S.optional(S.String),
          fromDiskArn: S.optional(S.String),
          fromInstanceName: S.optional(S.String),
          fromInstanceArn: S.optional(S.String),
          isFromAutoSnapshot: S.optional(S.Boolean),
          fullSnapshotSizeInBytes: S.optional(S.Number),
        }),
      ).annotate({ identifier: "DiskSnapshot" });
  }
}
function __c210(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetDiskSnapshots" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDiskSnapshotsRequest" });
    case 1:
      return S.Array(__S(3344, __c209, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          diskSnapshots: S.optional(__S(3361, __c210, 1)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetDiskSnapshotsResult" });
  }
}
function __c211(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetDistributionBundles" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDistributionBundlesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          bundleId: S.optional(S.String),
          name: S.optional(S.String),
          price: S.optional(S.Number),
          transferPerMonthInGb: S.optional(S.Number),
          isActive: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "DistributionBundle" });
    case 2:
      return S.Array(__S(3377, __c211, 1));
    case 3:
      return S.suspend(() => S.Struct({ bundles: S.optional(__S(3378, __c211, 2)) })).annotate({
        identifier: "GetDistributionBundlesResult",
      });
  }
}
function __c212(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ distributionName: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetDistributionLatestCacheReset" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDistributionLatestCacheResetRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          status: S.optional(S.String),
          createTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GetDistributionLatestCacheResetResult" });
  }
}
function __c213(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          distributionName: S.String,
          metricName: S.String,
          startTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          endTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          period: S.Number,
          unit: S.String,
          statistics: __S(1920, __c120, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetDistributionMetricData" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDistributionMetricDataRequest" });
  }
}
function __c214(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ distributionName: S.optional(S.String), pageToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ls/api/2016-11-28/GetDistributions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDistributionsRequest" });
    case 1:
      return S.Array(__S(1939, __c121, 3));
    case 2:
      return S.suspend(() =>
        S.Struct({
          distributions: S.optional(__S(3425, __c214, 1)),
          nextPageToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetDistributionsResult" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
