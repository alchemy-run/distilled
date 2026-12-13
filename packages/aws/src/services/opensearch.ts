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
const ns = /*@__PURE__*/ T.XmlNamespace("http://es.amazonaws.com/doc/2021-01-01/");
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "OpenSearch",
  serviceShapeName: "AmazonOpenSearchService",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "es" });
const ver = /*@__PURE__*/ T.ServiceVersion("2021-01-01");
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
              `https://es-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(`https://es-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            if ("aws" === _.getAttr(PartitionResult, "name")) {
              return e(`https://aos.${Region}.api.aws`);
            }
            if ("aws-cn" === _.getAttr(PartitionResult, "name")) {
              return e(`https://aos.${Region}.api.amazonwebservices.com.cn`);
            }
            if ("aws-us-gov" === _.getAttr(PartitionResult, "name")) {
              return e(`https://aos.${Region}.api.aws`);
            }
            return e(`https://es.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`);
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://es.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://es.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "OpenSearch",
  service: "OpenSearch",
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class BaseException
  extends /*@__PURE__*/ S.TaggedError<BaseException>()("BaseException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()(
    "ConflictException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class DependencyFailureException
  extends /*@__PURE__*/ S.TaggedError<DependencyFailureException>()(
    "DependencyFailureException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(424),
  ) {}
export class DisabledOperationException
  extends /*@__PURE__*/ S.TaggedError<DisabledOperationException>()(
    "DisabledOperationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class InternalException
  extends /*@__PURE__*/ S.TaggedError<InternalException>()(
    "InternalException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(500),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class InvalidPaginationTokenException
  extends /*@__PURE__*/ S.TaggedError<InvalidPaginationTokenException>()(
    "InvalidPaginationTokenException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class InvalidTypeException
  extends /*@__PURE__*/ S.TaggedError<InvalidTypeException>()(
    "InvalidTypeException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class LimitExceededException
  extends /*@__PURE__*/ S.TaggedError<LimitExceededException>()(
    "LimitExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError, C.withThrottlingError, C.withRetryableError) {}
export class ResourceAlreadyExistsException
  extends /*@__PURE__*/ S.TaggedError<ResourceAlreadyExistsException>()(
    "ResourceAlreadyExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError, C.withAlreadyExistsError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(402),
  ).pipe(C.withQuotaError) {}
export class SlotNotAvailableException
  extends /*@__PURE__*/ S.TaggedError<SlotNotAvailableException>()(
    "SlotNotAvailableException",
    {
      SlotSuggestions: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => __S(704, __c22, 0)).annotate({ identifier: "SlotList" }),
      ),
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
    },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(429),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type ConnectionId = string;
export interface AcceptInboundConnectionRequest {
  ConnectionId: string;
}
export type OwnerId = string;
export type DomainName = string;
export type Region = string;
export interface AWSDomainInformation {
  OwnerId?: string | undefined;
  DomainName: string;
  Region?: string | undefined;
}
export interface DomainInformationContainer {
  AWSDomainInformation?: AWSDomainInformation | undefined;
}
export type InboundConnectionStatusCode =
  | "PENDING_ACCEPTANCE"
  | "APPROVED"
  | "PROVISIONING"
  | "ACTIVE"
  | "REJECTING"
  | "REJECTED"
  | "DELETING"
  | "DELETED"
  | (string & {});
export type ConnectionStatusMessage = string;
export interface InboundConnectionStatus {
  StatusCode?: InboundConnectionStatusCode | undefined;
  Message?: string | undefined;
}
export type ConnectionMode = "DIRECT" | "VPC_ENDPOINT" | (string & {});
export interface InboundConnection {
  LocalDomainInfo?: DomainInformationContainer | undefined;
  RemoteDomainInfo?: DomainInformationContainer | undefined;
  ConnectionId?: string | undefined;
  ConnectionStatus?: InboundConnectionStatus | undefined;
  ConnectionMode?: ConnectionMode | undefined;
}
export interface AcceptInboundConnectionResponse {
  Connection?: InboundConnection | undefined;
}
export type DataSourceName = string;
export type RoleArn = string;
export interface S3GlueDataCatalog {
  RoleArn?: string | undefined;
}
export type DataSourceType = { S3GlueDataCatalog: S3GlueDataCatalog };
export type DataSourceDescription = string;
export interface AddDataSourceRequest {
  DomainName: string;
  Name: string;
  DataSourceType: DataSourceType;
  Description?: string | undefined;
}
export interface AddDataSourceResponse {
  Message?: string | undefined;
}
export type DirectQueryDataSourceName = string;
export type DirectQueryDataSourceRoleArn = string;
export interface CloudWatchDirectQueryDataSource {
  RoleArn: string;
}
export interface SecurityLakeDirectQueryDataSource {
  RoleArn: string;
}
export type AMPWorkspaceArn = string;
export interface PrometheusDirectQueryDataSource {
  RoleArn: string;
  WorkspaceArn: string;
}
export type DirectQueryDataSourceType =
  | {
      CloudWatchLog: CloudWatchDirectQueryDataSource;
      SecurityLake?: undefined;
      Prometheus?: undefined;
    }
  | {
      CloudWatchLog?: undefined;
      SecurityLake: SecurityLakeDirectQueryDataSource;
      Prometheus?: undefined;
    }
  | {
      CloudWatchLog?: undefined;
      SecurityLake?: undefined;
      Prometheus: PrometheusDirectQueryDataSource;
    };
export type DirectQueryDataSourceDescription = string;
export type ARN = string;
export type DirectQueryOpenSearchARNList = string[];
export type PolicyDocument = string;
export type TagKey = string;
export type TagValue = string;
export interface Tag {
  Key: string;
  Value: string;
}
export type TagList = Tag[];
export interface AddDirectQueryDataSourceRequest {
  DataSourceName: string;
  DataSourceType: DirectQueryDataSourceType;
  Description?: string | undefined;
  OpenSearchArns?: string[] | undefined;
  DataSourceAccessPolicy?: string | undefined;
  TagList?: Tag[] | undefined;
}
export interface AddDirectQueryDataSourceResponse {
  DataSourceArn?: string | undefined;
}
export type DomainArn = string;
export interface AddReplicationPeerRequest {
  DomainName: string;
  PeerDomainArn: string;
  DryRun?: boolean | undefined;
}
export type ReplicationStatus =
  | "PENDING_SETUP"
  | "ACTIVE"
  | "SWITCHING_OVER"
  | "FAILING_OVER"
  | "PENDING_REMOVAL"
  | "DETACHED"
  | "EJECTED"
  | "FAILED"
  | (string & {});
export interface AddReplicationPeerResponse {
  DomainArn?: string | undefined;
  Status?: ReplicationStatus | undefined;
}
export interface AddTagsRequest {
  ARN: string;
  TagList: Tag[];
}
export interface AddTagsResponse {}
export type PackageID = string;
export type PackageIDList = string[];
export interface KeyStoreAccessOption {
  KeyAccessRoleArn?: string | undefined;
  KeyStoreAccessEnabled: boolean;
}
export interface PackageAssociationConfiguration {
  KeyStoreAccessOption?: KeyStoreAccessOption | undefined;
}
export interface AssociatePackageRequest {
  PackageID: string;
  DomainName: string;
  PrerequisitePackageIDList?: string[] | undefined;
  AssociationConfiguration?: PackageAssociationConfiguration | undefined;
}
export type PackageName = string;
export type PackageType =
  | "TXT-DICTIONARY"
  | "ZIP-PLUGIN"
  | "PACKAGE-LICENSE"
  | "PACKAGE-CONFIG"
  | (string & {});
export type LastUpdated = Date;
export type DomainPackageStatus =
  | "ASSOCIATING"
  | "ASSOCIATION_FAILED"
  | "ACTIVE"
  | "DISSOCIATING"
  | "DISSOCIATION_FAILED"
  | (string & {});
export type PackageVersion = string;
export type ReferencePath = string;
export type ErrorType = string;
export type ErrorMessage = string;
export interface ErrorDetails {
  ErrorType?: string | undefined;
  ErrorMessage?: string | undefined;
}
export interface DomainPackageDetails {
  PackageID?: string | undefined;
  PackageName?: string | undefined;
  PackageType?: PackageType | undefined;
  LastUpdated?: Date | undefined;
  DomainName?: string | undefined;
  DomainPackageStatus?: DomainPackageStatus | undefined;
  PackageVersion?: string | undefined;
  PrerequisitePackageIDList?: string[] | undefined;
  ReferencePath?: string | undefined;
  ErrorDetails?: ErrorDetails | undefined;
  AssociationConfiguration?: PackageAssociationConfiguration | undefined;
}
export interface AssociatePackageResponse {
  DomainPackageDetails?: DomainPackageDetails | undefined;
}
export interface PackageDetailsForAssociation {
  PackageID: string;
  PrerequisitePackageIDList?: string[] | undefined;
  AssociationConfiguration?: PackageAssociationConfiguration | undefined;
}
export type PackageDetailsForAssociationList = PackageDetailsForAssociation[];
export interface AssociatePackagesRequest {
  PackageList: PackageDetailsForAssociation[];
  DomainName: string;
}
export type DomainPackageDetailsList = DomainPackageDetails[];
export interface AssociatePackagesResponse {
  DomainPackageDetailsList?: DomainPackageDetails[] | undefined;
}
export type Id = string;
export interface WorkspaceConfigurationInput {
  name: string;
  workspaceType: string;
}
export type ClientToken = string;
export interface AttachDataSourceRequest {
  id: string;
  dataSourceArn: string;
  workspaceId?: string | undefined;
  workspaceConfiguration?: WorkspaceConfigurationInput | undefined;
  clientToken?: string | undefined;
}
export type DataSourceAttachmentStatus = "PENDING" | "ATTACHED" | "FAILED" | (string & {});
export interface AttachDataSourceResponse {
  attachmentId?: string | undefined;
  id?: string | undefined;
  arn?: string | undefined;
  dataSourceArn?: string | undefined;
  status?: DataSourceAttachmentStatus | undefined;
}
export type AWSAccount = string;
export type AWSServicePrincipal = "application.opensearchservice.amazonaws.com" | (string & {});
export type RegionsList = string[];
export interface ServiceOptions {
  SupportedRegions?: string[] | undefined;
}
export interface AuthorizeVpcEndpointAccessRequest {
  DomainName: string;
  Account?: string | undefined;
  Service?: AWSServicePrincipal | undefined;
  ServiceOptions?: ServiceOptions | undefined;
}
export type PrincipalType = "AWS_ACCOUNT" | "AWS_SERVICE" | (string & {});
export interface AuthorizedPrincipal {
  PrincipalType?: PrincipalType | undefined;
  Principal?: string | undefined;
  ServiceOptions?: ServiceOptions | undefined;
}
export interface AuthorizeVpcEndpointAccessResponse {
  AuthorizedPrincipal: AuthorizedPrincipal;
}
export type DryRun = boolean;
export interface CancelDomainConfigChangeRequest {
  DomainName: string;
  DryRun?: boolean | undefined;
}
export type GUID = string;
export type GUIDList = string[];
export interface CancelledChangeProperty {
  PropertyName?: string | undefined;
  CancelledValue?: string | undefined;
  ActiveValue?: string | undefined;
}
export type CancelledChangePropertyList = CancelledChangeProperty[];
export interface CancelDomainConfigChangeResponse {
  CancelledChangeIds?: string[] | undefined;
  CancelledChangeProperties?: CancelledChangeProperty[] | undefined;
  DryRun?: boolean | undefined;
}
export type IngestionJobId = string;
export interface CancelIngestionJobRequest {
  DomainName: string;
  IngestionJobId: string;
}
export type IngestionJobName = string;
export type IngestionJobStatus =
  | "CREATING"
  | "ACTIVE"
  | "COMPLETED"
  | "CANCELLING"
  | "CANCELLED"
  | "FAILED"
  | "CREATE_FAILED"
  | "CANCEL_FAILED"
  | (string & {});
export interface CancelIngestionJobResponse {
  IngestionJobId?: string | undefined;
  DomainName?: string | undefined;
  IngestionJobName?: string | undefined;
  Status?: IngestionJobStatus | undefined;
}
export interface CancelServiceSoftwareUpdateRequest {
  DomainName: string;
}
export type DeploymentStatus =
  | "PENDING_UPDATE"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "NOT_ELIGIBLE"
  | "ELIGIBLE"
  | (string & {});
export type DeploymentCloseDateTimeStamp = Date;
export interface ServiceSoftwareOptions {
  CurrentVersion?: string | undefined;
  NewVersion?: string | undefined;
  UpdateAvailable?: boolean | undefined;
  Cancellable?: boolean | undefined;
  UpdateStatus?: DeploymentStatus | undefined;
  Description?: string | undefined;
  AutomatedUpdateDate?: Date | undefined;
  OptionalDeployment?: boolean | undefined;
}
export interface CancelServiceSoftwareUpdateResponse {
  ServiceSoftwareOptions?: ServiceSoftwareOptions | undefined;
}
export type MetadataCategory = string;
export type MetadataCategoryList = string[];
export interface CompareDomainConfigurationRequest {
  SourceDomainArn: string;
  TargetDomainArn: string;
  Categories: string[];
}
export type DiffStatus = "compared" | "error" | (string & {});
export type DiffCount = number;
export type DiffItemName = string;
export type DiffItemNameList = string[];
export type DiffFieldPath = string;
export type DiffFieldValue = string;
export type DiffFieldPolicy = "redacted" | (string & {});
export interface DivergentField {
  Path?: string | undefined;
  SourceValue?: string | undefined;
  TargetValue?: string | undefined;
  Policy?: DiffFieldPolicy | undefined;
}
export type DivergentFieldList = DivergentField[];
export interface DivergentItem {
  Name?: string | undefined;
  Fields?: DivergentField[] | undefined;
}
export type DivergentItemList = DivergentItem[];
export interface DiffItems {
  SourceOnly?: string[] | undefined;
  TargetOnly?: string[] | undefined;
  Diverged?: DivergentItem[] | undefined;
}
export interface CategoryDiffResult {
  Status?: DiffStatus | undefined;
  InSync?: number | undefined;
  SourceOnly?: number | undefined;
  TargetOnly?: number | undefined;
  Diverged?: number | undefined;
  Items?: DiffItems | undefined;
  Truncated?: boolean | undefined;
}
export type CompareDomainConfigurationCategoryMap = {
  [key: string]: CategoryDiffResult | undefined;
};
export interface CompareDomainConfigurationResponse {
  SourceDomainArn?: string | undefined;
  TargetDomainArn?: string | undefined;
  Categories?: { [key: string]: CategoryDiffResult | undefined } | undefined;
}
export type ApplicationName = string;
export interface DataSource {
  dataSourceArn?: string | undefined;
  dataSourceDescription?: string | undefined;
  iamRoleForDataSourceArn?: string | undefined;
}
export type DataSources = DataSource[];
export interface IamIdentityCenterOptionsInput {
  enabled?: boolean | undefined;
  iamIdentityCenterInstanceArn?: string | undefined;
  iamRoleForIdentityCenterApplicationArn?: string | undefined;
}
export type AppConfigType =
  | "opensearchDashboards.dashboardAdmin.users"
  | "opensearchDashboards.dashboardAdmin.groups"
  | (string & {});
export type AppConfigValue = string;
export interface AppConfig {
  key?: AppConfigType | undefined;
  value?: string | undefined;
}
export type AppConfigs = AppConfig[];
export type KmsKeyArn = string;
export interface CreateApplicationRequest {
  clientToken?: string | undefined;
  name: string;
  dataSources?: DataSource[] | undefined;
  iamIdentityCenterOptions?: IamIdentityCenterOptionsInput | undefined;
  appConfigs?: AppConfig[] | undefined;
  tagList?: Tag[] | undefined;
  kmsKeyArn?: string | undefined;
}
export interface IamIdentityCenterOptions {
  enabled?: boolean | undefined;
  iamIdentityCenterInstanceArn?: string | undefined;
  iamRoleForIdentityCenterApplicationArn?: string | undefined;
  iamIdentityCenterApplicationArn?: string | undefined;
}
export interface CreateApplicationResponse {
  id?: string | undefined;
  name?: string | undefined;
  arn?: string | undefined;
  dataSources?: DataSource[] | undefined;
  iamIdentityCenterOptions?: IamIdentityCenterOptions | undefined;
  appConfigs?: AppConfig[] | undefined;
  tagList?: Tag[] | undefined;
  createdAt?: Date | undefined;
  kmsKeyArn?: string | undefined;
}
export type VersionString = string;
export type OpenSearchPartitionInstanceType =
  | "m3.medium.search"
  | "m3.large.search"
  | "m3.xlarge.search"
  | "m3.2xlarge.search"
  | "m4.large.search"
  | "m4.xlarge.search"
  | "m4.2xlarge.search"
  | "m4.4xlarge.search"
  | "m4.10xlarge.search"
  | "m5.large.search"
  | "m5.xlarge.search"
  | "m5.2xlarge.search"
  | "m5.4xlarge.search"
  | "m5.12xlarge.search"
  | "m5.24xlarge.search"
  | "r5.large.search"
  | "r5.xlarge.search"
  | "r5.2xlarge.search"
  | "r5.4xlarge.search"
  | "r5.12xlarge.search"
  | "r5.24xlarge.search"
  | "c5.large.search"
  | "c5.xlarge.search"
  | "c5.2xlarge.search"
  | "c5.4xlarge.search"
  | "c5.9xlarge.search"
  | "c5.18xlarge.search"
  | "t3.nano.search"
  | "t3.micro.search"
  | "t3.small.search"
  | "t3.medium.search"
  | "t3.large.search"
  | "t3.xlarge.search"
  | "t3.2xlarge.search"
  | "or1.medium.search"
  | "or1.large.search"
  | "or1.xlarge.search"
  | "or1.2xlarge.search"
  | "or1.4xlarge.search"
  | "or1.8xlarge.search"
  | "or1.12xlarge.search"
  | "or1.16xlarge.search"
  | "ultrawarm1.medium.search"
  | "ultrawarm1.large.search"
  | "ultrawarm1.xlarge.search"
  | "t2.micro.search"
  | "t2.small.search"
  | "t2.medium.search"
  | "r3.large.search"
  | "r3.xlarge.search"
  | "r3.2xlarge.search"
  | "r3.4xlarge.search"
  | "r3.8xlarge.search"
  | "i2.xlarge.search"
  | "i2.2xlarge.search"
  | "d2.xlarge.search"
  | "d2.2xlarge.search"
  | "d2.4xlarge.search"
  | "d2.8xlarge.search"
  | "c4.large.search"
  | "c4.xlarge.search"
  | "c4.2xlarge.search"
  | "c4.4xlarge.search"
  | "c4.8xlarge.search"
  | "r4.large.search"
  | "r4.xlarge.search"
  | "r4.2xlarge.search"
  | "r4.4xlarge.search"
  | "r4.8xlarge.search"
  | "r4.16xlarge.search"
  | "i3.large.search"
  | "i3.xlarge.search"
  | "i3.2xlarge.search"
  | "i3.4xlarge.search"
  | "i3.8xlarge.search"
  | "i3.16xlarge.search"
  | "r6g.large.search"
  | "r6g.xlarge.search"
  | "r6g.2xlarge.search"
  | "r6g.4xlarge.search"
  | "r6g.8xlarge.search"
  | "r6g.12xlarge.search"
  | "m6g.large.search"
  | "m6g.xlarge.search"
  | "m6g.2xlarge.search"
  | "m6g.4xlarge.search"
  | "m6g.8xlarge.search"
  | "m6g.12xlarge.search"
  | "c6g.large.search"
  | "c6g.xlarge.search"
  | "c6g.2xlarge.search"
  | "c6g.4xlarge.search"
  | "c6g.8xlarge.search"
  | "c6g.12xlarge.search"
  | "r6gd.large.search"
  | "r6gd.xlarge.search"
  | "r6gd.2xlarge.search"
  | "r6gd.4xlarge.search"
  | "r6gd.8xlarge.search"
  | "r6gd.12xlarge.search"
  | "r6gd.16xlarge.search"
  | "t4g.small.search"
  | "t4g.medium.search"
  | (string & {});
export type IntegerClass = number;
export interface ZoneAwarenessConfig {
  AvailabilityZoneCount?: number | undefined;
}
export type OpenSearchWarmPartitionInstanceType =
  | "ultrawarm1.medium.search"
  | "ultrawarm1.large.search"
  | "ultrawarm1.xlarge.search"
  | (string & {});
export interface ColdStorageOptions {
  Enabled: boolean;
}
export type NodeOptionsNodeType = "coordinator" | (string & {});
export interface NodeConfig {
  Enabled?: boolean | undefined;
  Type?: OpenSearchPartitionInstanceType | undefined;
  Count?: number | undefined;
}
export interface NodeOption {
  NodeType?: NodeOptionsNodeType | undefined;
  NodeConfig?: NodeConfig | undefined;
}
export type NodeOptionsList = NodeOption[];
export interface ClusterConfig {
  InstanceType?: OpenSearchPartitionInstanceType | undefined;
  InstanceCount?: number | undefined;
  DedicatedMasterEnabled?: boolean | undefined;
  ZoneAwarenessEnabled?: boolean | undefined;
  ZoneAwarenessConfig?: ZoneAwarenessConfig | undefined;
  DedicatedMasterType?: OpenSearchPartitionInstanceType | undefined;
  DedicatedMasterCount?: number | undefined;
  WarmEnabled?: boolean | undefined;
  WarmType?: OpenSearchWarmPartitionInstanceType | undefined;
  WarmCount?: number | undefined;
  ColdStorageOptions?: ColdStorageOptions | undefined;
  MultiAZWithStandbyEnabled?: boolean | undefined;
  NodeOptions?: NodeOption[] | undefined;
}
export type VolumeType = "standard" | "gp2" | "io1" | "gp3" | (string & {});
export interface EBSOptions {
  EBSEnabled?: boolean | undefined;
  VolumeType?: VolumeType | undefined;
  VolumeSize?: number | undefined;
  Iops?: number | undefined;
  Throughput?: number | undefined;
}
export type IPAddressType = "ipv4" | "dualstack" | (string & {});
export interface SnapshotOptions {
  AutomatedSnapshotStartHour?: number | undefined;
}
export type StringList = string[];
export interface VPCOptions {
  SubnetIds?: string[] | undefined;
  SecurityGroupIds?: string[] | undefined;
  EgressEnabled?: boolean | undefined;
}
export type UserPoolId = string;
export type IdentityPoolId = string;
export interface CognitoOptions {
  Enabled?: boolean | undefined;
  UserPoolId?: string | undefined;
  IdentityPoolId?: string | undefined;
  RoleArn?: string | undefined;
}
export type KmsKeyId = string;
export type EncryptionMode = "DISK" | "NATIVE" | (string & {});
export interface EncryptionAtRestOptions {
  Enabled?: boolean | undefined;
  KmsKeyId?: string | undefined;
  EncryptionMode?: EncryptionMode | undefined;
}
export interface NodeToNodeEncryptionOptions {
  Enabled?: boolean | undefined;
}
export type AdvancedOptions = { [key: string]: string | undefined };
export type LogType =
  | "INDEX_SLOW_LOGS"
  | "SEARCH_SLOW_LOGS"
  | "ES_APPLICATION_LOGS"
  | "AUDIT_LOGS"
  | (string & {});
export type CloudWatchLogsLogGroupArn = string;
export interface LogPublishingOption {
  CloudWatchLogsLogGroupArn?: string | undefined;
  Enabled?: boolean | undefined;
}
export type LogPublishingOptions = { [key in LogType]?: LogPublishingOption | undefined };
export interface S3TablesEncryptionConfiguration {
  Enabled?: boolean | undefined;
  KmsKeyArn?: string | undefined;
}
export interface ServiceManagedS3TablesCatalog {
  EncryptionConfiguration?: S3TablesEncryptionConfiguration | undefined;
}
export type CatalogConfiguration = { ServiceManagedS3Tables: ServiceManagedS3TablesCatalog };
export interface CatalogOptions {
  Enabled: boolean;
  Catalog?: CatalogConfiguration | undefined;
}
export type TLSSecurityPolicy =
  | "Policy-Min-TLS-1-0-2019-07"
  | "Policy-Min-TLS-1-2-2019-07"
  | "Policy-Min-TLS-1-2-PFS-2023-10"
  | "Policy-Min-TLS-1-2-RFC9151-FIPS-2024-08"
  | "Policy-Min-TLS-1-2-FIPS-PQ-2026-10"
  | (string & {});
export type DomainNameFqdn = string;
export interface DomainEndpointOptions {
  EnforceHTTPS?: boolean | undefined;
  TLSSecurityPolicy?: TLSSecurityPolicy | undefined;
  CustomEndpointEnabled?: boolean | undefined;
  CustomEndpoint?: string | undefined;
  CustomEndpointCertificateArn?: string | undefined;
}
export type Username = string | redacted.Redacted<string>;
export type Password = string | redacted.Redacted<string>;
export interface MasterUserOptions {
  MasterUserARN?: string | undefined;
  MasterUserName?: string | redacted.Redacted<string> | undefined;
  MasterUserPassword?: string | redacted.Redacted<string> | undefined;
}
export type SAMLMetadata = string;
export type SAMLEntityId = string;
export interface SAMLIdp {
  MetadataContent: string;
  EntityId: string;
}
export type BackendRole = string;
export interface SAMLOptionsInput {
  Enabled?: boolean | undefined;
  Idp?: SAMLIdp | undefined;
  MasterUserName?: string | redacted.Redacted<string> | undefined;
  MasterBackendRole?: string | undefined;
  SubjectKey?: string | undefined;
  RolesKey?: string | undefined;
  SessionTimeoutMinutes?: number | undefined;
}
export type SubjectKey = string;
export type RolesKey = string;
export type JwksUrl = string;
export interface JWTOptionsInput {
  Enabled?: boolean | undefined;
  SubjectKey?: string | undefined;
  RolesKey?: string | undefined;
  JwksUrl?: string | undefined;
  PublicKey?: string | undefined;
}
export type IAMFederationSubjectKey = string;
export type IAMFederationRolesKey = string;
export interface IAMFederationOptionsInput {
  Enabled?: boolean | undefined;
  SubjectKey?: string | undefined;
  RolesKey?: string | undefined;
}
export interface AdvancedSecurityOptionsInput {
  Enabled?: boolean | undefined;
  InternalUserDatabaseEnabled?: boolean | undefined;
  MasterUserOptions?: MasterUserOptions | undefined;
  SAMLOptions?: SAMLOptionsInput | undefined;
  JWTOptions?: JWTOptionsInput | undefined;
  IAMFederationOptions?: IAMFederationOptionsInput | undefined;
  AnonymousAuthEnabled?: boolean | undefined;
}
export type IdentityCenterInstanceARN = string;
export type SubjectKeyIdCOption = "UserName" | "UserId" | "Email" | (string & {});
export type RolesKeyIdCOption = "GroupName" | "GroupId" | (string & {});
export interface IdentityCenterOptionsInput {
  EnabledAPIAccess?: boolean | undefined;
  IdentityCenterInstanceARN?: string | undefined;
  IdentityCenterInstanceRegion?: string | undefined;
  SubjectKey?: SubjectKeyIdCOption | undefined;
  RolesKey?: RolesKeyIdCOption | undefined;
}
export type AutoTuneDesiredState = "ENABLED" | "DISABLED" | (string & {});
export type StartAt = Date;
export type DurationValue = number;
export type TimeUnit = "HOURS" | (string & {});
export interface Duration {
  Value?: number | undefined;
  Unit?: TimeUnit | undefined;
}
export interface AutoTuneMaintenanceSchedule {
  StartAt?: Date | undefined;
  Duration?: Duration | undefined;
  CronExpressionForRecurrence?: string | undefined;
}
export type AutoTuneMaintenanceScheduleList = AutoTuneMaintenanceSchedule[];
export interface AutoTuneOptionsInput {
  DesiredState?: AutoTuneDesiredState | undefined;
  MaintenanceSchedules?: AutoTuneMaintenanceSchedule[] | undefined;
  UseOffPeakWindow?: boolean | undefined;
}
export type StartTimeHours = number;
export type StartTimeMinutes = number;
export interface WindowStartTime {
  Hours: number;
  Minutes: number;
}
export interface OffPeakWindow {
  WindowStartTime?: WindowStartTime | undefined;
}
export interface OffPeakWindowOptions {
  Enabled?: boolean | undefined;
  OffPeakWindow?: OffPeakWindow | undefined;
}
export interface SoftwareUpdateOptions {
  AutoSoftwareUpdateEnabled?: boolean | undefined;
  UseLatestServiceSoftwareForBlueGreen?: boolean | undefined;
}
export type NaturalLanguageQueryGenerationDesiredState = "ENABLED" | "DISABLED" | (string & {});
export interface NaturalLanguageQueryGenerationOptionsInput {
  DesiredState?: NaturalLanguageQueryGenerationDesiredState | undefined;
}
export interface S3VectorsEngine {
  Enabled?: boolean | undefined;
}
export interface ServerlessVectorAcceleration {
  Enabled?: boolean | undefined;
}
export interface AIMLOptionsInput {
  NaturalLanguageQueryGenerationOptions?: NaturalLanguageQueryGenerationOptionsInput | undefined;
  S3VectorsEngine?: S3VectorsEngine | undefined;
  ServerlessVectorAcceleration?: ServerlessVectorAcceleration | undefined;
}
export type DeploymentStrategy = "Default" | "CapacityOptimized" | (string & {});
export interface DeploymentStrategyOptions {
  DeploymentStrategy: DeploymentStrategy;
}
export interface AutomatedSnapshotPauseRequestOptions {
  Enabled: boolean;
  StartTime?: Date | undefined;
  EndTime?: Date | undefined;
}
export type DomainUseCase = "SEARCH" | "VECTOR" | "OBSERVABILITY" | "MIXED" | (string & {});
export type EngineMode = "GENERAL" | "OPTIMIZED" | (string & {});
export interface CreateDomainRequest {
  DomainName: string;
  EngineVersion?: string | undefined;
  ClusterConfig?: ClusterConfig | undefined;
  EBSOptions?: EBSOptions | undefined;
  AccessPolicies?: string | undefined;
  IPAddressType?: IPAddressType | undefined;
  SnapshotOptions?: SnapshotOptions | undefined;
  VPCOptions?: VPCOptions | undefined;
  CognitoOptions?: CognitoOptions | undefined;
  EncryptionAtRestOptions?: EncryptionAtRestOptions | undefined;
  NodeToNodeEncryptionOptions?: NodeToNodeEncryptionOptions | undefined;
  AdvancedOptions?: { [key: string]: string | undefined } | undefined;
  LogPublishingOptions?: { [key: string]: LogPublishingOption | undefined } | undefined;
  CatalogOptions?: CatalogOptions | undefined;
  DomainEndpointOptions?: DomainEndpointOptions | undefined;
  AdvancedSecurityOptions?: AdvancedSecurityOptionsInput | undefined;
  IdentityCenterOptions?: IdentityCenterOptionsInput | undefined;
  TagList?: Tag[] | undefined;
  AutoTuneOptions?: AutoTuneOptionsInput | undefined;
  OffPeakWindowOptions?: OffPeakWindowOptions | undefined;
  SoftwareUpdateOptions?: SoftwareUpdateOptions | undefined;
  AIMLOptions?: AIMLOptionsInput | undefined;
  DeploymentStrategyOptions?: DeploymentStrategyOptions | undefined;
  AutomatedSnapshotPauseOptions?: AutomatedSnapshotPauseRequestOptions | undefined;
  UseCase?: DomainUseCase | undefined;
  EngineMode?: EngineMode | undefined;
}
export type DomainId = string;
export type ServiceUrl = string;
export type EndpointsMap = { [key: string]: string | undefined };
export type HostedZoneId = string;
export interface VPCDerivedInfo {
  VPCId?: string | undefined;
  SubnetIds?: string[] | undefined;
  AvailabilityZones?: string[] | undefined;
  SecurityGroupIds?: string[] | undefined;
  EgressEnabled?: boolean | undefined;
}
export interface SAMLOptionsOutput {
  Enabled?: boolean | undefined;
  Idp?: SAMLIdp | undefined;
  SubjectKey?: string | undefined;
  RolesKey?: string | undefined;
  SessionTimeoutMinutes?: number | undefined;
}
export interface JWTOptionsOutput {
  Enabled?: boolean | undefined;
  SubjectKey?: string | undefined;
  RolesKey?: string | undefined;
  JwksUrl?: string | undefined;
  PublicKey?: string | undefined;
}
export interface IAMFederationOptionsOutput {
  Enabled?: boolean | undefined;
  SubjectKey?: string | undefined;
  RolesKey?: string | undefined;
}
export type DisableTimestamp = Date;
export interface AdvancedSecurityOptions {
  Enabled?: boolean | undefined;
  InternalUserDatabaseEnabled?: boolean | undefined;
  SAMLOptions?: SAMLOptionsOutput | undefined;
  JWTOptions?: JWTOptionsOutput | undefined;
  IAMFederationOptions?: IAMFederationOptionsOutput | undefined;
  AnonymousAuthDisableDate?: Date | undefined;
  AnonymousAuthEnabled?: boolean | undefined;
}
export type IdentityCenterApplicationARN = string;
export type IdentityStoreId = string;
export interface IdentityCenterOptions {
  EnabledAPIAccess?: boolean | undefined;
  IdentityCenterInstanceARN?: string | undefined;
  IdentityCenterInstanceRegion?: string | undefined;
  SubjectKey?: SubjectKeyIdCOption | undefined;
  RolesKey?: RolesKeyIdCOption | undefined;
  IdentityCenterApplicationARN?: string | undefined;
  IdentityStoreId?: string | undefined;
}
export type AutoTuneState =
  | "ENABLED"
  | "DISABLED"
  | "ENABLE_IN_PROGRESS"
  | "DISABLE_IN_PROGRESS"
  | "DISABLED_AND_ROLLBACK_SCHEDULED"
  | "DISABLED_AND_ROLLBACK_IN_PROGRESS"
  | "DISABLED_AND_ROLLBACK_COMPLETE"
  | "DISABLED_AND_ROLLBACK_ERROR"
  | "ERROR"
  | (string & {});
export interface AutoTuneOptionsOutput {
  State?: AutoTuneState | undefined;
  ErrorMessage?: string | undefined;
  UseOffPeakWindow?: boolean | undefined;
}
export type Message = string;
export type ConfigChangeStatus =
  | "Pending"
  | "Initializing"
  | "Validating"
  | "ValidationFailed"
  | "ApplyingChanges"
  | "Completed"
  | "PendingUserInput"
  | "Cancelled"
  | (string & {});
export type InitiatedBy = "CUSTOMER" | "SERVICE" | (string & {});
export type UpdateTimestamp = Date;
export interface ChangeProgressDetails {
  ChangeId?: string | undefined;
  Message?: string | undefined;
  ConfigChangeStatus?: ConfigChangeStatus | undefined;
  InitiatedBy?: InitiatedBy | undefined;
  StartTime?: Date | undefined;
  LastUpdatedTime?: Date | undefined;
}
export type DomainProcessingStatusType =
  | "Creating"
  | "Active"
  | "Modifying"
  | "UpgradingEngineVersion"
  | "UpdatingServiceSoftware"
  | "Isolated"
  | "Deleting"
  | (string & {});
export type PropertyValueType = "PLAIN_TEXT" | "STRINGIFIED_JSON" | (string & {});
export interface ModifyingProperties {
  Name?: string | undefined;
  ActiveValue?: string | undefined;
  PendingValue?: string | undefined;
  ValueType?: PropertyValueType | undefined;
}
export type ModifyingPropertiesList = ModifyingProperties[];
export type NaturalLanguageQueryGenerationCurrentState =
  | "NOT_ENABLED"
  | "ENABLE_COMPLETE"
  | "ENABLE_IN_PROGRESS"
  | "ENABLE_FAILED"
  | "DISABLE_COMPLETE"
  | "DISABLE_IN_PROGRESS"
  | "DISABLE_FAILED"
  | (string & {});
export interface NaturalLanguageQueryGenerationOptionsOutput {
  DesiredState?: NaturalLanguageQueryGenerationDesiredState | undefined;
  CurrentState?: NaturalLanguageQueryGenerationCurrentState | undefined;
}
export interface AIMLOptionsOutput {
  NaturalLanguageQueryGenerationOptions?: NaturalLanguageQueryGenerationOptionsOutput | undefined;
  S3VectorsEngine?: S3VectorsEngine | undefined;
  ServerlessVectorAcceleration?: ServerlessVectorAcceleration | undefined;
}
export type PauseState = "Active" | "Completed" | "Scheduled" | "Disabled" | (string & {});
export interface AutomatedSnapshotPauseOptions {
  Enabled: boolean;
  StartTime?: Date | undefined;
  EndTime?: Date | undefined;
  State?: PauseState | undefined;
}
export interface DomainStatus {
  DomainId: string;
  DomainName: string;
  ARN: string;
  Created?: boolean | undefined;
  Deleted?: boolean | undefined;
  Endpoint?: string | undefined;
  EndpointV2?: string | undefined;
  Endpoints?: { [key: string]: string | undefined } | undefined;
  DomainEndpointV2HostedZoneId?: string | undefined;
  Processing?: boolean | undefined;
  UpgradeProcessing?: boolean | undefined;
  EngineVersion?: string | undefined;
  ClusterConfig: ClusterConfig;
  EBSOptions?: EBSOptions | undefined;
  AccessPolicies?: string | undefined;
  IPAddressType?: IPAddressType | undefined;
  SnapshotOptions?: SnapshotOptions | undefined;
  VPCOptions?: VPCDerivedInfo | undefined;
  CognitoOptions?: CognitoOptions | undefined;
  EncryptionAtRestOptions?: EncryptionAtRestOptions | undefined;
  NodeToNodeEncryptionOptions?: NodeToNodeEncryptionOptions | undefined;
  AdvancedOptions?: { [key: string]: string | undefined } | undefined;
  LogPublishingOptions?: { [key: string]: LogPublishingOption | undefined } | undefined;
  CatalogOptions?: CatalogOptions | undefined;
  ServiceSoftwareOptions?: ServiceSoftwareOptions | undefined;
  DomainEndpointOptions?: DomainEndpointOptions | undefined;
  AdvancedSecurityOptions?: AdvancedSecurityOptions | undefined;
  IdentityCenterOptions?: IdentityCenterOptions | undefined;
  AutoTuneOptions?: AutoTuneOptionsOutput | undefined;
  ChangeProgressDetails?: ChangeProgressDetails | undefined;
  OffPeakWindowOptions?: OffPeakWindowOptions | undefined;
  SoftwareUpdateOptions?: SoftwareUpdateOptions | undefined;
  DomainProcessingStatus?: DomainProcessingStatusType | undefined;
  ModifyingProperties?: ModifyingProperties[] | undefined;
  AIMLOptions?: AIMLOptionsOutput | undefined;
  DeploymentStrategyOptions?: DeploymentStrategyOptions | undefined;
  AutomatedSnapshotPauseOptions?: AutomatedSnapshotPauseOptions | undefined;
  UseCase?: DomainUseCase | undefined;
  EngineMode?: EngineMode | undefined;
}
export interface CreateDomainResponse {
  DomainStatus?: DomainStatus | undefined;
}
export type IndexName = string;
export type IndexSchema = unknown;
export interface CreateIndexRequest {
  DomainName: string;
  IndexName: string;
  IndexSchema: any;
}
export type IndexStatus = "CREATED" | "UPDATED" | "DELETED" | (string & {});
export interface CreateIndexResponse {
  Status: IndexStatus;
}
export type IngestionIndexName = string;
export type IngestionS3BucketNameOrArn = string;
export type IngestionBucketOwnerAccountId = string;
export type IngestionS3KeyPrefix = string;
export interface IngestionJobS3Source {
  Bucket: string;
  BucketOwnerAccountId?: string | undefined;
  KeyPrefix?: string | undefined;
}
export interface IngestionJobSource {
  S3: IngestionJobS3Source;
}
export interface CreateIngestionJobRequest {
  DomainName: string;
  IngestionJobName: string;
  IndexName: string;
  FailureIndexName?: string | undefined;
  Source: IngestionJobSource;
  TagList?: Tag[] | undefined;
}
export type IngestionJobArn = string;
export type IngestionState =
  | "STARTING"
  | "SCANNING"
  | "INGESTION_IN_PROGRESS"
  | "INGESTION_COMPLETE"
  | "STOPPED"
  | "FAILED"
  | (string & {});
export interface IngestionS3Statistics {
  ObjectsDiscovered?: number | undefined;
  ObjectsIngested?: number | undefined;
  ObjectsFailed?: number | undefined;
}
export interface IngestionStatistics {
  S3?: IngestionS3Statistics | undefined;
}
export type IngestionIssueCode =
  | "SOURCE_ACCESS_DENIED"
  | "SOURCE_RESOURCE_NOT_FOUND"
  | "DESTINATION_ACCESS_DENIED"
  | "DESTINATION_RESOURCE_NOT_FOUND"
  | "INTERNAL_SERVER_ERROR"
  | (string & {});
export interface IngestionIssue {
  Code?: IngestionIssueCode | undefined;
  Message?: string | undefined;
}
export type IngestionIssues = IngestionIssue[];
export interface IngestionJobDetail {
  IngestionJobId?: string | undefined;
  Arn?: string | undefined;
  DomainArn?: string | undefined;
  DomainName?: string | undefined;
  IngestionJobName?: string | undefined;
  IndexName?: string | undefined;
  FailureIndexName?: string | undefined;
  Source?: IngestionJobSource | undefined;
  Status?: IngestionJobStatus | undefined;
  CreatedAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
  State?: IngestionState | undefined;
  Statistics?: IngestionStatistics | undefined;
  FailureReasons?: IngestionIssue[] | undefined;
  ActiveAlerts?: IngestionIssue[] | undefined;
}
export interface CreateIngestionJobResponse {
  IngestionJobDetail?: IngestionJobDetail | undefined;
}
export type IngestionStreamName = string;
export type IngestionSqsArn = string;
export type IngestionInitialScan = "ENABLED" | "DISABLED" | (string & {});
export interface IngestionStreamBucketConfig {
  Bucket: string;
  BucketOwnerAccountId?: string | undefined;
  InitialScan?: IngestionInitialScan | undefined;
}
export type IngestionStreamBucketConfigs = IngestionStreamBucketConfig[];
export interface IngestionStreamS3Source {
  SqsArn: string;
  Buckets?: IngestionStreamBucketConfig[] | undefined;
}
export interface IngestionStreamSource {
  S3: IngestionStreamS3Source;
}
export type IngestionRoleArn = string;
export interface CreateIngestionStreamRequest {
  DomainName: string;
  IngestionStreamName: string;
  IndexName: string;
  FailureIndexName?: string | undefined;
  Source: IngestionStreamSource;
  RoleArn: string;
  TagList?: Tag[] | undefined;
}
export type IngestionStreamId = string;
export type IngestionStreamArn = string;
export type IngestionStreamStatus =
  | "CREATING"
  | "ACTIVE"
  | "DELETING"
  | "DELETED"
  | "CREATE_FAILED"
  | "DELETE_FAILED"
  | (string & {});
export interface IngestionStreamDetail {
  IngestionStreamId?: string | undefined;
  Arn?: string | undefined;
  DomainArn?: string | undefined;
  DomainName?: string | undefined;
  IngestionStreamName?: string | undefined;
  IndexName?: string | undefined;
  FailureIndexName?: string | undefined;
  Source?: IngestionStreamSource | undefined;
  RoleArn?: string | undefined;
  Status?: IngestionStreamStatus | undefined;
  CreatedAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
  State?: IngestionState | undefined;
  Statistics?: IngestionStatistics | undefined;
  FailureReasons?: IngestionIssue[] | undefined;
  ActiveAlerts?: IngestionIssue[] | undefined;
}
export interface CreateIngestionStreamResponse {
  IngestionStreamDetail?: IngestionStreamDetail | undefined;
}
export type ConnectionAlias = string;
export type Endpoint = string;
export type SkipUnavailableStatus = "ENABLED" | "DISABLED" | (string & {});
export interface CrossClusterSearchConnectionProperties {
  SkipUnavailable?: SkipUnavailableStatus | undefined;
}
export interface ConnectionProperties {
  Endpoint?: string | undefined;
  CrossClusterSearch?: CrossClusterSearchConnectionProperties | undefined;
}
export interface CreateOutboundConnectionRequest {
  LocalDomainInfo: DomainInformationContainer;
  RemoteDomainInfo: DomainInformationContainer;
  ConnectionAlias: string;
  ConnectionMode?: ConnectionMode | undefined;
  ConnectionProperties?: ConnectionProperties | undefined;
}
export type OutboundConnectionStatusCode =
  | "VALIDATING"
  | "VALIDATION_FAILED"
  | "PENDING_ACCEPTANCE"
  | "APPROVED"
  | "PROVISIONING"
  | "ACTIVE"
  | "REJECTING"
  | "REJECTED"
  | "DELETING"
  | "DELETED"
  | (string & {});
export interface OutboundConnectionStatus {
  StatusCode?: OutboundConnectionStatusCode | undefined;
  Message?: string | undefined;
}
export interface CreateOutboundConnectionResponse {
  LocalDomainInfo?: DomainInformationContainer | undefined;
  RemoteDomainInfo?: DomainInformationContainer | undefined;
  ConnectionAlias?: string | undefined;
  ConnectionStatus?: OutboundConnectionStatus | undefined;
  ConnectionId?: string | undefined;
  ConnectionMode?: ConnectionMode | undefined;
  ConnectionProperties?: ConnectionProperties | undefined;
}
export type PackageDescription = string;
export type S3BucketName = string;
export type S3Key = string;
export interface PackageSource {
  S3BucketName?: string | undefined;
  S3Key?: string | undefined;
}
export type RequirementLevel = "REQUIRED" | "OPTIONAL" | "NONE" | (string & {});
export type LicenseFilepath = string;
export interface PackageConfiguration {
  LicenseRequirement: RequirementLevel;
  LicenseFilepath?: string | undefined;
  ConfigurationRequirement: RequirementLevel;
  RequiresRestartForConfigurationUpdate?: boolean | undefined;
}
export type EngineVersion = string;
export interface PackageVendingOptions {
  VendingEnabled: boolean;
}
export interface PackageEncryptionOptions {
  KmsKeyIdentifier?: string | undefined;
  EncryptionEnabled: boolean;
}
export interface CreatePackageRequest {
  PackageName: string;
  PackageType: PackageType;
  PackageDescription?: string | undefined;
  PackageSource: PackageSource;
  PackageConfiguration?: PackageConfiguration | undefined;
  EngineVersion?: string | undefined;
  PackageVendingOptions?: PackageVendingOptions | undefined;
  PackageEncryptionOptions?: PackageEncryptionOptions | undefined;
}
export type PackageStatus =
  | "COPYING"
  | "COPY_FAILED"
  | "VALIDATING"
  | "VALIDATION_FAILED"
  | "AVAILABLE"
  | "DELETING"
  | "DELETED"
  | "DELETE_FAILED"
  | (string & {});
export type CreatedAt = Date;
export type PluginName = string;
export type PluginDescription = string;
export type PluginVersion = string;
export type PluginClassName = string;
export type UncompressedPluginSizeInBytes = number;
export interface PluginProperties {
  Name?: string | undefined;
  Description?: string | undefined;
  Version?: string | undefined;
  ClassName?: string | undefined;
  UncompressedSizeInBytes?: number | undefined;
}
export type PackageUser = string;
export type PackageUserList = string[];
export type PackageOwner = string;
export interface PackageDetails {
  PackageID?: string | undefined;
  PackageName?: string | undefined;
  PackageType?: PackageType | undefined;
  PackageDescription?: string | undefined;
  PackageStatus?: PackageStatus | undefined;
  CreatedAt?: Date | undefined;
  LastUpdatedAt?: Date | undefined;
  AvailablePackageVersion?: string | undefined;
  ErrorDetails?: ErrorDetails | undefined;
  EngineVersion?: string | undefined;
  AvailablePluginProperties?: PluginProperties | undefined;
  AvailablePackageConfiguration?: PackageConfiguration | undefined;
  AllowListedUserList?: string[] | undefined;
  PackageOwner?: string | undefined;
  PackageVendingOptions?: PackageVendingOptions | undefined;
  PackageEncryptionOptions?: PackageEncryptionOptions | undefined;
}
export interface CreatePackageResponse {
  PackageDetails?: PackageDetails | undefined;
}
export interface CreateVpcEndpointRequest {
  DomainArn: string;
  VpcOptions: VPCOptions;
  ClientToken?: string | undefined;
}
export type VpcEndpointId = string;
export type VpcEndpointStatus =
  | "CREATING"
  | "CREATE_FAILED"
  | "ACTIVE"
  | "UPDATING"
  | "UPDATE_FAILED"
  | "DELETING"
  | "DELETE_FAILED"
  | (string & {});
export interface VpcEndpoint {
  VpcEndpointId?: string | undefined;
  VpcEndpointOwner?: string | undefined;
  DomainArn?: string | undefined;
  VpcOptions?: VPCDerivedInfo | undefined;
  Status?: VpcEndpointStatus | undefined;
  Endpoint?: string | undefined;
}
export interface CreateVpcEndpointResponse {
  VpcEndpoint: VpcEndpoint;
}
export interface DeleteApplicationRequest {
  id: string;
}
export interface DeleteApplicationResponse {}
export interface DeleteDataSourceRequest {
  DomainName: string;
  Name: string;
}
export interface DeleteDataSourceResponse {
  Message?: string | undefined;
}
export interface DeleteDirectQueryDataSourceRequest {
  DataSourceName: string;
}
export interface DeleteDirectQueryDataSourceResponse {}
export interface DeleteDomainRequest {
  DomainName: string;
}
export interface DeleteDomainResponse {
  DomainStatus?: DomainStatus | undefined;
}
export interface DeleteInboundConnectionRequest {
  ConnectionId: string;
}
export interface DeleteInboundConnectionResponse {
  Connection?: InboundConnection | undefined;
}
export interface DeleteIndexRequest {
  DomainName: string;
  IndexName: string;
}
export interface DeleteIndexResponse {
  Status: IndexStatus;
}
export interface DeleteIngestionStreamRequest {
  DomainName: string;
  IngestionStreamId: string;
}
export interface DeleteIngestionStreamResponse {
  IngestionStreamId?: string | undefined;
  DomainName?: string | undefined;
  IngestionStreamName?: string | undefined;
  Status?: IngestionStreamStatus | undefined;
}
export interface DeleteOutboundConnectionRequest {
  ConnectionId: string;
}
export interface OutboundConnection {
  LocalDomainInfo?: DomainInformationContainer | undefined;
  RemoteDomainInfo?: DomainInformationContainer | undefined;
  ConnectionId?: string | undefined;
  ConnectionAlias?: string | undefined;
  ConnectionStatus?: OutboundConnectionStatus | undefined;
  ConnectionMode?: ConnectionMode | undefined;
  ConnectionProperties?: ConnectionProperties | undefined;
}
export interface DeleteOutboundConnectionResponse {
  Connection?: OutboundConnection | undefined;
}
export interface DeletePackageRequest {
  PackageID: string;
}
export interface DeletePackageResponse {
  PackageDetails?: PackageDetails | undefined;
}
export interface DeleteVpcEndpointRequest {
  VpcEndpointId: string;
}
export interface VpcEndpointSummary {
  VpcEndpointId?: string | undefined;
  VpcEndpointOwner?: string | undefined;
  DomainArn?: string | undefined;
  Status?: VpcEndpointStatus | undefined;
}
export interface DeleteVpcEndpointResponse {
  VpcEndpointSummary: VpcEndpointSummary;
}
export type ApplicationId = string;
export type CapabilityName = string;
export interface DeregisterCapabilityRequest {
  applicationId: string;
  capabilityName: string;
}
export type CapabilityStatus =
  | "creating"
  | "create_failed"
  | "active"
  | "updating"
  | "update_failed"
  | "deleting"
  | "delete_failed"
  | (string & {});
export interface DeregisterCapabilityResponse {
  status?: CapabilityStatus | undefined;
}
export interface DescribeDataSourceAttachmentRequest {
  id: string;
  dataSourceArn: string;
}
export interface DescribeDataSourceAttachmentResponse {
  attachmentId?: string | undefined;
  id?: string | undefined;
  arn?: string | undefined;
  dataSourceArn?: string | undefined;
  status?: DataSourceAttachmentStatus | undefined;
}
export interface DescribeDomainRequest {
  DomainName: string;
}
export interface DescribeDomainResponse {
  DomainStatus: DomainStatus;
}
export type MaxResults = number;
export type NextToken = string;
export interface DescribeDomainAutoTunesRequest {
  DomainName: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type AutoTuneType = "SCHEDULED_ACTION" | (string & {});
export type AutoTuneDate = Date;
export type ScheduledAutoTuneActionType =
  | "JVM_HEAP_SIZE_TUNING"
  | "JVM_YOUNG_GEN_TUNING"
  | (string & {});
export type ScheduledAutoTuneDescription = string;
export type ScheduledAutoTuneSeverityType = "LOW" | "MEDIUM" | "HIGH" | (string & {});
export interface ScheduledAutoTuneDetails {
  Date?: Date | undefined;
  ActionType?: ScheduledAutoTuneActionType | undefined;
  Action?: string | undefined;
  Severity?: ScheduledAutoTuneSeverityType | undefined;
}
export interface AutoTuneDetails {
  ScheduledAutoTuneDetails?: ScheduledAutoTuneDetails | undefined;
}
export interface AutoTune {
  AutoTuneType?: AutoTuneType | undefined;
  AutoTuneDetails?: AutoTuneDetails | undefined;
}
export type AutoTuneList = AutoTune[];
export interface DescribeDomainAutoTunesResponse {
  AutoTunes?: AutoTune[] | undefined;
  NextToken?: string | undefined;
}
export interface DescribeDomainChangeProgressRequest {
  DomainName: string;
  ChangeId?: string | undefined;
}
export type OverallChangeStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED" | (string & {});
export type TotalNumberOfStages = number;
export type ChangeProgressStageName = string;
export type ChangeProgressStageStatus = string;
export type Description = string;
export interface ChangeProgressStage {
  Name?: string | undefined;
  Status?: string | undefined;
  Description?: string | undefined;
  LastUpdated?: Date | undefined;
}
export type ChangeProgressStageList = ChangeProgressStage[];
export type TrafficPercent = number;
export interface TrafficPercents {
  PrimaryReadTrafficPercent: number;
  CloneReadTrafficPercent: number;
}
export type ClonedBlueGreenScheduledActionType =
  | "AutomaticCutoverToPrimaryCluster"
  | "DeletePrimaryCluster"
  | (string & {});
export interface ClonedBlueGreenScheduledAction {
  Action?: ClonedBlueGreenScheduledActionType | undefined;
  ScheduledTime?: Date | undefined;
}
export interface ClonedBlueGreenUpgradeDetails {
  TrafficSplit?: TrafficPercents | undefined;
  ScheduledAction?: ClonedBlueGreenScheduledAction | undefined;
  RetentionInHours?: number | undefined;
}
export type ValidationFailureSeverity = "Critical" | "Warning" | (string & {});
export interface ValidationFailure {
  Code?: string | undefined;
  Message?: string | undefined;
  Severity?: ValidationFailureSeverity | undefined;
}
export type ValidationFailures = ValidationFailure[];
export type AcceptedWarningsList = string[];
export interface ChangeProgressStatusDetails {
  ChangeId?: string | undefined;
  StartTime?: Date | undefined;
  Status?: OverallChangeStatus | undefined;
  PendingProperties?: string[] | undefined;
  CompletedProperties?: string[] | undefined;
  TotalNumberOfStages?: number | undefined;
  ChangeProgressStages?: ChangeProgressStage[] | undefined;
  LastUpdatedTime?: Date | undefined;
  ConfigChangeStatus?: ConfigChangeStatus | undefined;
  InitiatedBy?: InitiatedBy | undefined;
  ClonedBlueGreenUpgradeDetails?: ClonedBlueGreenUpgradeDetails | undefined;
  ValidationFailures?: ValidationFailure[] | undefined;
  AcceptedWarnings?: string[] | undefined;
}
export interface DescribeDomainChangeProgressResponse {
  ChangeProgressStatus?: ChangeProgressStatusDetails | undefined;
}
export interface DescribeDomainConfigRequest {
  DomainName: string;
}
export type UIntValue = number;
export type OptionState = "RequiresIndexDocuments" | "Processing" | "Active" | (string & {});
export interface OptionStatus {
  CreationDate: Date;
  UpdateDate: Date;
  UpdateVersion?: number | undefined;
  State: OptionState;
  PendingDeletion?: boolean | undefined;
}
export interface VersionStatus {
  Options: string;
  Status: OptionStatus;
}
export interface ClusterConfigStatus {
  Options: ClusterConfig;
  Status: OptionStatus;
}
export interface EBSOptionsStatus {
  Options: EBSOptions;
  Status: OptionStatus;
}
export interface AccessPoliciesStatus {
  Options: string;
  Status: OptionStatus;
}
export interface IPAddressTypeStatus {
  Options: IPAddressType;
  Status: OptionStatus;
}
export interface SnapshotOptionsStatus {
  Options: SnapshotOptions;
  Status: OptionStatus;
}
export interface VPCDerivedInfoStatus {
  Options: VPCDerivedInfo;
  Status: OptionStatus;
}
export interface CognitoOptionsStatus {
  Options: CognitoOptions;
  Status: OptionStatus;
}
export interface EncryptionAtRestOptionsStatus {
  Options: EncryptionAtRestOptions;
  Status: OptionStatus;
}
export interface NodeToNodeEncryptionOptionsStatus {
  Options: NodeToNodeEncryptionOptions;
  Status: OptionStatus;
}
export interface AdvancedOptionsStatus {
  Options: { [key: string]: string | undefined };
  Status: OptionStatus;
}
export interface LogPublishingOptionsStatus {
  Options?: { [key: string]: LogPublishingOption | undefined } | undefined;
  Status?: OptionStatus | undefined;
}
export interface CatalogOptionsStatus {
  Options?: CatalogOptions | undefined;
  Status?: OptionStatus | undefined;
}
export interface DomainEndpointOptionsStatus {
  Options: DomainEndpointOptions;
  Status: OptionStatus;
}
export interface AdvancedSecurityOptionsStatus {
  Options: AdvancedSecurityOptions;
  Status: OptionStatus;
}
export interface IdentityCenterOptionsStatus {
  Options: IdentityCenterOptions;
  Status: OptionStatus;
}
export type RollbackOnDisable = "NO_ROLLBACK" | "DEFAULT_ROLLBACK" | (string & {});
export interface AutoTuneOptions {
  DesiredState?: AutoTuneDesiredState | undefined;
  RollbackOnDisable?: RollbackOnDisable | undefined;
  MaintenanceSchedules?: AutoTuneMaintenanceSchedule[] | undefined;
  UseOffPeakWindow?: boolean | undefined;
}
export interface AutoTuneStatus {
  CreationDate: Date;
  UpdateDate: Date;
  UpdateVersion?: number | undefined;
  State: AutoTuneState;
  ErrorMessage?: string | undefined;
  PendingDeletion?: boolean | undefined;
}
export interface AutoTuneOptionsStatus {
  Options?: AutoTuneOptions | undefined;
  Status?: AutoTuneStatus | undefined;
}
export interface OffPeakWindowOptionsStatus {
  Options?: OffPeakWindowOptions | undefined;
  Status?: OptionStatus | undefined;
}
export interface SoftwareUpdateOptionsStatus {
  Options?: SoftwareUpdateOptions | undefined;
  Status?: OptionStatus | undefined;
}
export interface AIMLOptionsStatus {
  Options?: AIMLOptionsOutput | undefined;
  Status?: OptionStatus | undefined;
}
export interface DeploymentStrategyOptionsStatus {
  Options: DeploymentStrategyOptions;
  Status: OptionStatus;
}
export interface AutomatedSnapshotPauseOptionsStatus {
  Options: AutomatedSnapshotPauseOptions;
  Status: OptionStatus;
}
export interface UseCaseStatus {
  Options: DomainUseCase;
  Status: OptionStatus;
}
export interface EngineModeStatus {
  Options: EngineMode;
  Status: OptionStatus;
}
export interface DomainConfig {
  EngineVersion?: VersionStatus | undefined;
  ClusterConfig?: ClusterConfigStatus | undefined;
  EBSOptions?: EBSOptionsStatus | undefined;
  AccessPolicies?: AccessPoliciesStatus | undefined;
  IPAddressType?: IPAddressTypeStatus | undefined;
  SnapshotOptions?: SnapshotOptionsStatus | undefined;
  VPCOptions?: VPCDerivedInfoStatus | undefined;
  CognitoOptions?: CognitoOptionsStatus | undefined;
  EncryptionAtRestOptions?: EncryptionAtRestOptionsStatus | undefined;
  NodeToNodeEncryptionOptions?: NodeToNodeEncryptionOptionsStatus | undefined;
  AdvancedOptions?: AdvancedOptionsStatus | undefined;
  LogPublishingOptions?: LogPublishingOptionsStatus | undefined;
  CatalogOptions?: CatalogOptionsStatus | undefined;
  DomainEndpointOptions?: DomainEndpointOptionsStatus | undefined;
  AdvancedSecurityOptions?: AdvancedSecurityOptionsStatus | undefined;
  IdentityCenterOptions?: IdentityCenterOptionsStatus | undefined;
  AutoTuneOptions?: AutoTuneOptionsStatus | undefined;
  ChangeProgressDetails?: ChangeProgressDetails | undefined;
  OffPeakWindowOptions?: OffPeakWindowOptionsStatus | undefined;
  SoftwareUpdateOptions?: SoftwareUpdateOptionsStatus | undefined;
  ModifyingProperties?: ModifyingProperties[] | undefined;
  AIMLOptions?: AIMLOptionsStatus | undefined;
  DeploymentStrategyOptions?: DeploymentStrategyOptionsStatus | undefined;
  AutomatedSnapshotPauseOptions?: AutomatedSnapshotPauseOptionsStatus | undefined;
  UseCase?: UseCaseStatus | undefined;
  EngineMode?: EngineModeStatus | undefined;
}
export interface DescribeDomainConfigResponse {
  DomainConfig: DomainConfig;
}
export interface DescribeDomainHealthRequest {
  DomainName: string;
}
export type DomainState = "Active" | "Processing" | "NotAvailable" | (string & {});
export type NumberOfAZs = string;
export type NumberOfNodes = string;
export type MasterNodeStatus = "Available" | "UnAvailable" | (string & {});
export type DomainHealth = "Red" | "Yellow" | "Green" | "NotAvailable" | (string & {});
export type NumberOfShards = string;
export type AvailabilityZone = string;
export type ZoneStatus = "Active" | "StandBy" | "NotAvailable" | (string & {});
export interface AvailabilityZoneInfo {
  AvailabilityZoneName?: string | undefined;
  ZoneStatus?: ZoneStatus | undefined;
  ConfiguredDataNodeCount?: string | undefined;
  AvailableDataNodeCount?: string | undefined;
  TotalShards?: string | undefined;
  TotalUnAssignedShards?: string | undefined;
}
export type AvailabilityZoneInfoList = AvailabilityZoneInfo[];
export interface EnvironmentInfo {
  AvailabilityZoneInformation?: AvailabilityZoneInfo[] | undefined;
}
export type EnvironmentInfoList = EnvironmentInfo[];
export interface DescribeDomainHealthResponse {
  DomainState?: DomainState | undefined;
  AvailabilityZoneCount?: string | undefined;
  ActiveAvailabilityZoneCount?: string | undefined;
  StandByAvailabilityZoneCount?: string | undefined;
  DataNodeCount?: string | undefined;
  DedicatedMaster?: boolean | undefined;
  MasterEligibleNodeCount?: string | undefined;
  WarmNodeCount?: string | undefined;
  MasterNode?: MasterNodeStatus | undefined;
  ClusterHealth?: DomainHealth | undefined;
  TotalShards?: string | undefined;
  TotalUnAssignedShards?: string | undefined;
  EnvironmentInformation?: EnvironmentInfo[] | undefined;
}
export interface DescribeDomainNodesRequest {
  DomainName: string;
}
export type NodeId = string;
export type NodeType = "Data" | "Ultrawarm" | "Master" | "Warm" | (string & {});
export type NodeStatus = "Active" | "StandBy" | "NotAvailable" | (string & {});
export type StorageTypeName = string;
export type VolumeSize = string;
export interface DomainNodesStatus {
  NodeId?: string | undefined;
  NodeType?: NodeType | undefined;
  AvailabilityZone?: string | undefined;
  InstanceType?: OpenSearchPartitionInstanceType | undefined;
  NodeStatus?: NodeStatus | undefined;
  StorageType?: string | undefined;
  StorageVolumeType?: VolumeType | undefined;
  StorageSize?: string | undefined;
}
export type DomainNodesStatusList = DomainNodesStatus[];
export interface DescribeDomainNodesResponse {
  DomainNodesStatusList?: DomainNodesStatus[] | undefined;
}
export interface DescribeDomainReplicationRequest {
  DomainName: string;
}
export type ReplicationRole = "PRIMARY" | "SECONDARY" | (string & {});
export type ReplicationStatusMessage = string;
export interface ReplicationPeer {
  PeerDomainArn?: string | undefined;
  PeerRole?: ReplicationRole | undefined;
  Status?: ReplicationStatus | undefined;
  StatusMessage?: string | undefined;
}
export type ReplicationPeerList = ReplicationPeer[];
export interface DescribeDomainReplicationResponse {
  DomainArn?: string | undefined;
  Role?: ReplicationRole | undefined;
  Peers?: ReplicationPeer[] | undefined;
}
export type DomainNameList = string[];
export interface DescribeDomainsRequest {
  DomainNames: string[];
}
export type DomainStatusList = DomainStatus[];
export interface DescribeDomainsResponse {
  DomainStatusList: DomainStatus[];
}
export interface DescribeDryRunProgressRequest {
  DomainName: string;
  DryRunId?: string | undefined;
  LoadDryRunConfig?: boolean | undefined;
}
export interface DryRunProgressStatus {
  DryRunId: string;
  DryRunStatus: string;
  CreationDate: string;
  UpdateDate: string;
  ValidationFailures?: ValidationFailure[] | undefined;
  AcceptedWarnings?: string[] | undefined;
}
export type DeploymentType = string;
export interface DryRunResults {
  DeploymentType?: string | undefined;
  Message?: string | undefined;
}
export interface DescribeDryRunProgressResponse {
  DryRunProgressStatus?: DryRunProgressStatus | undefined;
  DryRunConfig?: DomainStatus | undefined;
  DryRunResults?: DryRunResults | undefined;
}
export type NonEmptyString = string;
export type ValueStringList = string[];
export interface Filter {
  Name?: string | undefined;
  Values?: string[] | undefined;
}
export type FilterList = Filter[];
export interface DescribeInboundConnectionsRequest {
  Filters?: Filter[] | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type InboundConnections = InboundConnection[];
export interface DescribeInboundConnectionsResponse {
  Connections?: InboundConnection[] | undefined;
  NextToken?: string | undefined;
}
export type InsightEntityType = "Account" | "DomainName" | (string & {});
export type InsightEntityValue = string;
export interface InsightEntity {
  Type: InsightEntityType;
  Value?: string | undefined;
}
export interface DescribeInsightDetailsRequest {
  Entity: InsightEntity;
  InsightId: string;
  ShowHtmlContent?: boolean | undefined;
}
export type InsightFieldType = "text" | "metric" | (string & {});
export interface InsightField {
  Name: string;
  Type: InsightFieldType;
  Value: string;
}
export type InsightFieldList = InsightField[];
export interface DescribeInsightDetailsResponse {
  Fields: InsightField[];
}
export interface DescribeInstanceTypeLimitsRequest {
  DomainName?: string | undefined;
  InstanceType: OpenSearchPartitionInstanceType;
  EngineVersion: string;
}
export type InstanceRole = string;
export type StorageSubTypeName = string;
export type LimitName = string;
export type LimitValue = string;
export type LimitValueList = string[];
export interface StorageTypeLimit {
  LimitName?: string | undefined;
  LimitValues?: string[] | undefined;
}
export type StorageTypeLimitList = StorageTypeLimit[];
export interface StorageType {
  StorageTypeName?: string | undefined;
  StorageSubTypeName?: string | undefined;
  StorageTypeLimits?: StorageTypeLimit[] | undefined;
}
export type StorageTypeList = StorageType[];
export type MinimumInstanceCount = number;
export type MaximumInstanceCount = number;
export interface InstanceCountLimits {
  MinimumInstanceCount?: number | undefined;
  MaximumInstanceCount?: number | undefined;
}
export interface InstanceLimits {
  InstanceCountLimits?: InstanceCountLimits | undefined;
}
export interface AdditionalLimit {
  LimitName?: string | undefined;
  LimitValues?: string[] | undefined;
}
export type AdditionalLimitList = AdditionalLimit[];
export interface Limits {
  StorageTypes?: StorageType[] | undefined;
  InstanceLimits?: InstanceLimits | undefined;
  AdditionalLimits?: AdditionalLimit[] | undefined;
}
export type LimitsByRole = { [key: string]: Limits | undefined };
export interface DescribeInstanceTypeLimitsResponse {
  LimitsByRole?: { [key: string]: Limits | undefined } | undefined;
}
export interface DescribeOutboundConnectionsRequest {
  Filters?: Filter[] | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type OutboundConnections = OutboundConnection[];
export interface DescribeOutboundConnectionsResponse {
  Connections?: OutboundConnection[] | undefined;
  NextToken?: string | undefined;
}
export type DescribePackagesFilterName =
  | "PackageID"
  | "PackageName"
  | "PackageStatus"
  | "PackageType"
  | "EngineVersion"
  | "PackageOwner"
  | (string & {});
export type DescribePackagesFilterValue = string;
export type DescribePackagesFilterValues = string[];
export interface DescribePackagesFilter {
  Name?: DescribePackagesFilterName | undefined;
  Value?: string[] | undefined;
}
export type DescribePackagesFilterList = DescribePackagesFilter[];
export interface DescribePackagesRequest {
  Filters?: DescribePackagesFilter[] | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type PackageDetailsList = PackageDetails[];
export interface DescribePackagesResponse {
  PackageDetailsList?: PackageDetails[] | undefined;
  NextToken?: string | undefined;
}
export interface DescribeReservedInstanceOfferingsRequest {
  ReservedInstanceOfferingId?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type ReservedInstancePaymentOption =
  | "ALL_UPFRONT"
  | "PARTIAL_UPFRONT"
  | "NO_UPFRONT"
  | (string & {});
export interface RecurringCharge {
  RecurringChargeAmount?: number | undefined;
  RecurringChargeFrequency?: string | undefined;
}
export type RecurringChargeList = RecurringCharge[];
export interface ReservedInstanceOffering {
  ReservedInstanceOfferingId?: string | undefined;
  InstanceType?: OpenSearchPartitionInstanceType | undefined;
  Duration?: number | undefined;
  FixedPrice?: number | undefined;
  UsagePrice?: number | undefined;
  CurrencyCode?: string | undefined;
  PaymentOption?: ReservedInstancePaymentOption | undefined;
  RecurringCharges?: RecurringCharge[] | undefined;
}
export type ReservedInstanceOfferingList = ReservedInstanceOffering[];
export interface DescribeReservedInstanceOfferingsResponse {
  NextToken?: string | undefined;
  ReservedInstanceOfferings?: ReservedInstanceOffering[] | undefined;
}
export interface DescribeReservedInstancesRequest {
  ReservedInstanceId?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type ReservationToken = string;
export interface ReservedInstance {
  ReservationName?: string | undefined;
  ReservedInstanceId?: string | undefined;
  BillingSubscriptionId?: number | undefined;
  ReservedInstanceOfferingId?: string | undefined;
  InstanceType?: OpenSearchPartitionInstanceType | undefined;
  StartTime?: Date | undefined;
  Duration?: number | undefined;
  FixedPrice?: number | undefined;
  UsagePrice?: number | undefined;
  CurrencyCode?: string | undefined;
  InstanceCount?: number | undefined;
  State?: string | undefined;
  PaymentOption?: ReservedInstancePaymentOption | undefined;
  RecurringCharges?: RecurringCharge[] | undefined;
}
export type ReservedInstanceList = ReservedInstance[];
export interface DescribeReservedInstancesResponse {
  NextToken?: string | undefined;
  ReservedInstances?: ReservedInstance[] | undefined;
}
export type VpcEndpointIdList = string[];
export interface DescribeVpcEndpointsRequest {
  VpcEndpointIds: string[];
}
export type VpcEndpoints = VpcEndpoint[];
export type VpcEndpointErrorCode = "ENDPOINT_NOT_FOUND" | "SERVER_ERROR" | (string & {});
export interface VpcEndpointError {
  VpcEndpointId?: string | undefined;
  ErrorCode?: VpcEndpointErrorCode | undefined;
  ErrorMessage?: string | undefined;
}
export type VpcEndpointErrorList = VpcEndpointError[];
export interface DescribeVpcEndpointsResponse {
  VpcEndpoints: VpcEndpoint[];
  VpcEndpointErrors: VpcEndpointError[];
}
export interface DetachDataSourceRequest {
  id: string;
  dataSourceArn: string;
}
export interface DetachDataSourceResponse {
  id?: string | undefined;
  arn?: string | undefined;
  dataSourceArn?: string | undefined;
}
export interface DissociatePackageRequest {
  PackageID: string;
  DomainName: string;
}
export interface DissociatePackageResponse {
  DomainPackageDetails?: DomainPackageDetails | undefined;
}
export interface DissociatePackagesRequest {
  PackageList: string[];
  DomainName: string;
}
export interface DissociatePackagesResponse {
  DomainPackageDetailsList?: DomainPackageDetails[] | undefined;
}
export interface FailoverReplicationRequest {
  DomainName: string;
  PeerDomainArn: string;
  AllowDataLoss: boolean;
}
export interface FailoverReplicationResponse {
  DomainArn?: string | undefined;
  Status?: ReplicationStatus | undefined;
}
export interface GetApplicationRequest {
  id: string;
}
export type ApplicationStatus =
  | "CREATING"
  | "UPDATING"
  | "DELETING"
  | "ACTIVE"
  | "FAILED"
  | (string & {});
export interface GetApplicationResponse {
  id?: string | undefined;
  arn?: string | undefined;
  name?: string | undefined;
  endpoint?: string | undefined;
  status?: ApplicationStatus | undefined;
  iamIdentityCenterOptions?: IamIdentityCenterOptions | undefined;
  dataSources?: DataSource[] | undefined;
  appConfigs?: AppConfig[] | undefined;
  createdAt?: Date | undefined;
  lastUpdatedAt?: Date | undefined;
  kmsKeyArn?: string | undefined;
}
export interface GetCapabilityRequest {
  applicationId: string;
  capabilityName: string;
}
export interface AIConfig {}
export type CapabilityExtendedResponseConfig = { aiConfig: AIConfig };
export type CapabilityFailureReason = "KMS_KEY_INSUFFICIENT_PERMISSION" | (string & {});
export type CapabilityFailureDetails = string;
export interface CapabilityFailure {
  reason?: CapabilityFailureReason | undefined;
  details?: string | undefined;
}
export type CapabilityFailures = CapabilityFailure[];
export interface GetCapabilityResponse {
  capabilityName?: string | undefined;
  applicationId?: string | undefined;
  status?: CapabilityStatus | undefined;
  capabilityConfig?: CapabilityExtendedResponseConfig | undefined;
  failures?: CapabilityFailure[] | undefined;
}
export interface GetCompatibleVersionsRequest {
  DomainName?: string | undefined;
}
export type VersionList = string[];
export interface CompatibleVersionsMap {
  SourceVersion?: string | undefined;
  TargetVersions?: string[] | undefined;
}
export type CompatibleVersionsList = CompatibleVersionsMap[];
export interface GetCompatibleVersionsResponse {
  CompatibleVersions?: CompatibleVersionsMap[] | undefined;
}
export interface GetDataSourceRequest {
  DomainName: string;
  Name: string;
}
export type DataSourceStatus = "ACTIVE" | "DISABLED" | (string & {});
export interface GetDataSourceResponse {
  DataSourceType?: DataSourceType | undefined;
  Name?: string | undefined;
  Description?: string | undefined;
  Status?: DataSourceStatus | undefined;
}
export interface GetDefaultApplicationSettingRequest {}
export interface GetDefaultApplicationSettingResponse {
  applicationArn?: string | undefined;
}
export interface GetDirectQueryDataSourceRequest {
  DataSourceName: string;
}
export interface GetDirectQueryDataSourceResponse {
  DataSourceName?: string | undefined;
  DataSourceType?: DirectQueryDataSourceType | undefined;
  Description?: string | undefined;
  OpenSearchArns?: string[] | undefined;
  DataSourceAccessPolicy?: string | undefined;
  DataSourceArn?: string | undefined;
}
export type RequestId = string;
export interface GetDomainMaintenanceStatusRequest {
  DomainName: string;
  MaintenanceId: string;
}
export type MaintenanceStatus =
  | "PENDING"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "FAILED"
  | "TIMED_OUT"
  | (string & {});
export type MaintenanceStatusMessage = string;
export type MaintenanceType =
  | "REBOOT_NODE"
  | "RESTART_SEARCH_PROCESS"
  | "RESTART_DASHBOARD"
  | (string & {});
export interface GetDomainMaintenanceStatusResponse {
  Status?: MaintenanceStatus | undefined;
  StatusMessage?: string | undefined;
  NodeId?: string | undefined;
  Action?: MaintenanceType | undefined;
  CreatedAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
}
export interface GetIndexRequest {
  DomainName: string;
  IndexName: string;
}
export interface GetIndexResponse {
  IndexSchema: any;
}
export interface GetIngestionJobRequest {
  DomainName: string;
  IngestionJobId: string;
}
export interface GetIngestionJobResponse {
  IngestionJobDetail?: IngestionJobDetail | undefined;
}
export interface GetIngestionStreamRequest {
  DomainName: string;
  IngestionStreamId: string;
}
export interface GetIngestionStreamResponse {
  IngestionStreamDetail?: IngestionStreamDetail | undefined;
}
export interface GetMigrationRequest {
  migrationId: string;
}
export interface MigrationSource {
  datasourceArn: string;
}
export interface MigrationError {
  code?: string | undefined;
  message?: string | undefined;
}
export interface GetMigrationResponse {
  migrationId?: string | undefined;
  status?: string | undefined;
  applicationId?: string | undefined;
  source?: MigrationSource | undefined;
  exportedCount?: number | undefined;
  importedCount?: number | undefined;
  error?: MigrationError | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export interface GetPackageVersionHistoryRequest {
  PackageID: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type CommitMessage = string;
export interface PackageVersionHistory {
  PackageVersion?: string | undefined;
  CommitMessage?: string | undefined;
  CreatedAt?: Date | undefined;
  PluginProperties?: PluginProperties | undefined;
  PackageConfiguration?: PackageConfiguration | undefined;
}
export type PackageVersionHistoryList = PackageVersionHistory[];
export interface GetPackageVersionHistoryResponse {
  PackageID?: string | undefined;
  PackageVersionHistoryList?: PackageVersionHistory[] | undefined;
  NextToken?: string | undefined;
}
export interface GetUpgradeHistoryRequest {
  DomainName: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type UpgradeName = string;
export type StartTimestamp = Date;
export type UpgradeStatus =
  | "IN_PROGRESS"
  | "SUCCEEDED"
  | "SUCCEEDED_WITH_ISSUES"
  | "FAILED"
  | (string & {});
export type UpgradeStep = "PRE_UPGRADE_CHECK" | "SNAPSHOT" | "UPGRADE" | (string & {});
export type Issue = string;
export type Issues = string[];
export interface UpgradeStepItem {
  UpgradeStep?: UpgradeStep | undefined;
  UpgradeStepStatus?: UpgradeStatus | undefined;
  Issues?: string[] | undefined;
  ProgressPercent?: number | undefined;
}
export type UpgradeStepsList = UpgradeStepItem[];
export interface UpgradeHistory {
  UpgradeName?: string | undefined;
  StartTimestamp?: Date | undefined;
  UpgradeStatus?: UpgradeStatus | undefined;
  StepsList?: UpgradeStepItem[] | undefined;
}
export type UpgradeHistoryList = UpgradeHistory[];
export interface GetUpgradeHistoryResponse {
  UpgradeHistories?: UpgradeHistory[] | undefined;
  NextToken?: string | undefined;
}
export interface GetUpgradeStatusRequest {
  DomainName: string;
}
export interface GetUpgradeStatusResponse {
  UpgradeStep?: UpgradeStep | undefined;
  StepStatus?: UpgradeStatus | undefined;
  UpgradeName?: string | undefined;
}
export type InsightFeedbackEntityType = "DomainName" | (string & {});
export interface InsightFeedbackEntity {
  Type: InsightFeedbackEntityType;
  Value: string;
}
export type InsightFeedbackThumbs = "Up" | "Down" | (string & {});
export type InsightFeedbackText = string;
export interface InsightFeedbackRequest {
  Entity: InsightFeedbackEntity;
  InsightId: string;
  Thumbs: InsightFeedbackThumbs;
  FeedbackText?: string | undefined;
}
export type InsightResponseStatus = "SUCCESS" | "ERROR" | (string & {});
export interface InsightFeedbackResponse {
  Status?: InsightResponseStatus | undefined;
}
export type ApplicationStatuses = ApplicationStatus[];
export interface ListApplicationsRequest {
  nextToken?: string | undefined;
  statuses?: ApplicationStatus[] | undefined;
  maxResults?: number | undefined;
}
export interface ApplicationSummary {
  id?: string | undefined;
  arn?: string | undefined;
  name?: string | undefined;
  endpoint?: string | undefined;
  status?: ApplicationStatus | undefined;
  createdAt?: Date | undefined;
  lastUpdatedAt?: Date | undefined;
}
export type ApplicationSummaries = ApplicationSummary[];
export interface ListApplicationsResponse {
  ApplicationSummaries?: ApplicationSummary[] | undefined;
  nextToken?: string | undefined;
}
export interface ListDataSourceAttachmentsRequest {
  id: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface DataSourceAttachmentSummary {
  attachmentId?: string | undefined;
  dataSourceArn?: string | undefined;
  status?: DataSourceAttachmentStatus | undefined;
}
export type DataSourceAttachmentSummaryList = DataSourceAttachmentSummary[];
export interface ListDataSourceAttachmentsResponse {
  attachments?: DataSourceAttachmentSummary[] | undefined;
  nextToken?: string | undefined;
}
export interface ListDataSourcesRequest {
  DomainName: string;
}
export interface DataSourceDetails {
  DataSourceType?: DataSourceType | undefined;
  Name?: string | undefined;
  Description?: string | undefined;
  Status?: DataSourceStatus | undefined;
}
export type DataSourceList = DataSourceDetails[];
export interface ListDataSourcesResponse {
  DataSources?: DataSourceDetails[] | undefined;
}
export interface ListDirectQueryDataSourcesRequest {
  NextToken?: string | undefined;
}
export interface DirectQueryDataSource {
  DataSourceName?: string | undefined;
  DataSourceType?: DirectQueryDataSourceType | undefined;
  Description?: string | undefined;
  OpenSearchArns?: string[] | undefined;
  DataSourceArn?: string | undefined;
  TagList?: Tag[] | undefined;
}
export type DirectQueryDataSourceList = DirectQueryDataSource[];
export interface ListDirectQueryDataSourcesResponse {
  NextToken?: string | undefined;
  DirectQueryDataSources?: DirectQueryDataSource[] | undefined;
}
export interface ListDomainMaintenancesRequest {
  DomainName: string;
  Action?: MaintenanceType | undefined;
  Status?: MaintenanceStatus | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface DomainMaintenanceDetails {
  MaintenanceId?: string | undefined;
  DomainName?: string | undefined;
  Action?: MaintenanceType | undefined;
  NodeId?: string | undefined;
  Status?: MaintenanceStatus | undefined;
  StatusMessage?: string | undefined;
  CreatedAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
}
export type DomainMaintenanceList = DomainMaintenanceDetails[];
export interface ListDomainMaintenancesResponse {
  DomainMaintenances?: DomainMaintenanceDetails[] | undefined;
  NextToken?: string | undefined;
}
export type EngineType = "OpenSearch" | "Elasticsearch" | (string & {});
export interface ListDomainNamesRequest {
  EngineType?: EngineType | undefined;
}
export interface DomainInfo {
  DomainName?: string | undefined;
  EngineType?: EngineType | undefined;
}
export type DomainInfoList = DomainInfo[];
export interface ListDomainNamesResponse {
  DomainNames?: DomainInfo[] | undefined;
}
export interface ListDomainsForPackageRequest {
  PackageID: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ListDomainsForPackageResponse {
  DomainPackageDetailsList?: DomainPackageDetails[] | undefined;
  NextToken?: string | undefined;
}
export type IngestionMaxResults = number;
export interface ListIngestionJobsRequest {
  DomainName: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface IngestionJobSummary {
  IngestionJobId?: string | undefined;
  Arn?: string | undefined;
  IngestionJobName?: string | undefined;
  IndexName?: string | undefined;
  Status?: IngestionJobStatus | undefined;
  CreatedAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
}
export type IngestionJobSummaries = IngestionJobSummary[];
export interface ListIngestionJobsResponse {
  IngestionJobSummaries?: IngestionJobSummary[] | undefined;
  NextToken?: string | undefined;
}
export interface ListIngestionStreamsRequest {
  DomainName: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface IngestionStreamSummary {
  IngestionStreamId?: string | undefined;
  Arn?: string | undefined;
  IngestionStreamName?: string | undefined;
  IndexName?: string | undefined;
  Status?: IngestionStreamStatus | undefined;
  CreatedAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
}
export type IngestionStreamSummaries = IngestionStreamSummary[];
export interface ListIngestionStreamsResponse {
  IngestionStreamSummaries?: IngestionStreamSummary[] | undefined;
  NextToken?: string | undefined;
}
export interface InsightTimeRange {
  From: number;
  To: number;
}
export type InsightSortOrder = "ASC" | "DESC" | (string & {});
export type InsightPageSize = number;
export interface ListInsightsRequest {
  Entity: InsightEntity;
  TimeRange?: InsightTimeRange | undefined;
  SortOrder?: InsightSortOrder | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type InsightType = "EVENT" | "RECOMMENDATION" | (string & {});
export type InsightPriorityLevel = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | (string & {});
export type InsightStatus = "ACTIVE" | "RESOLVED" | "DISMISSED" | (string & {});
export interface Insight {
  InsightId?: string | undefined;
  DisplayName?: string | undefined;
  Type?: InsightType | undefined;
  Priority?: InsightPriorityLevel | undefined;
  Status?: InsightStatus | undefined;
  CreationTime?: Date | undefined;
  UpdateTime?: Date | undefined;
  IsExperimental?: boolean | undefined;
}
export type InsightList = Insight[];
export interface ListInsightsResponse {
  Insights?: Insight[] | undefined;
  NextToken?: string | undefined;
}
export type InstanceTypeString = string;
export interface ListInstanceTypeDetailsRequest {
  EngineVersion: string;
  DomainName?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  RetrieveAZs?: boolean | undefined;
  InstanceType?: string | undefined;
}
export type InstanceRoleList = string[];
export type AvailabilityZoneList = string[];
export interface InstanceTypeDetails {
  InstanceType?: OpenSearchPartitionInstanceType | undefined;
  EncryptionEnabled?: boolean | undefined;
  CognitoEnabled?: boolean | undefined;
  AppLogsEnabled?: boolean | undefined;
  AdvancedSecurityEnabled?: boolean | undefined;
  WarmEnabled?: boolean | undefined;
  InstanceRole?: string[] | undefined;
  AvailabilityZones?: string[] | undefined;
}
export type InstanceTypeDetailsList = InstanceTypeDetails[];
export interface ListInstanceTypeDetailsResponse {
  InstanceTypeDetails?: InstanceTypeDetails[] | undefined;
  NextToken?: string | undefined;
}
export interface ListMigrationsRequest {
  applicationId: string;
  status?: string | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface MigrationSummary {
  migrationId?: string | undefined;
  status?: string | undefined;
  applicationId?: string | undefined;
  source?: MigrationSource | undefined;
  exportedCount?: number | undefined;
  importedCount?: number | undefined;
  error?: MigrationError | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export type MigrationSummaryList = MigrationSummary[];
export interface ListMigrationsResponse {
  migrations?: MigrationSummary[] | undefined;
  nextToken?: string | undefined;
}
export interface ListPackagesForDomainRequest {
  DomainName: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ListPackagesForDomainResponse {
  DomainPackageDetailsList?: DomainPackageDetails[] | undefined;
  NextToken?: string | undefined;
}
export interface ListScheduledActionsRequest {
  DomainName: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type ActionType =
  | "SERVICE_SOFTWARE_UPDATE"
  | "JVM_HEAP_SIZE_TUNING"
  | "JVM_YOUNG_GEN_TUNING"
  | (string & {});
export type ActionSeverity = "HIGH" | "MEDIUM" | "LOW" | (string & {});
export type ScheduledBy = "CUSTOMER" | "SYSTEM" | (string & {});
export type ActionStatus =
  | "PENDING_UPDATE"
  | "IN_PROGRESS"
  | "FAILED"
  | "COMPLETED"
  | "NOT_ELIGIBLE"
  | "ELIGIBLE"
  | (string & {});
export interface ScheduledAction {
  Id: string;
  Type: ActionType;
  Severity: ActionSeverity;
  ScheduledTime: number;
  Description?: string | undefined;
  ScheduledBy?: ScheduledBy | undefined;
  Status?: ActionStatus | undefined;
  Mandatory?: boolean | undefined;
  Cancellable?: boolean | undefined;
}
export type ScheduledActionsList = ScheduledAction[];
export interface ListScheduledActionsResponse {
  ScheduledActions?: ScheduledAction[] | undefined;
  NextToken?: string | undefined;
}
export interface ListTagsRequest {
  ARN: string;
}
export interface ListTagsResponse {
  TagList?: Tag[] | undefined;
}
export interface ListVersionsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ListVersionsResponse {
  Versions?: string[] | undefined;
  NextToken?: string | undefined;
}
export interface ListVpcEndpointAccessRequest {
  DomainName: string;
  NextToken?: string | undefined;
}
export type AuthorizedPrincipalList = AuthorizedPrincipal[];
export interface ListVpcEndpointAccessResponse {
  AuthorizedPrincipalList: AuthorizedPrincipal[];
  NextToken: string;
}
export interface ListVpcEndpointsRequest {
  NextToken?: string | undefined;
}
export type VpcEndpointSummaryList = VpcEndpointSummary[];
export interface ListVpcEndpointsResponse {
  VpcEndpointSummaryList: VpcEndpointSummary[];
  NextToken: string;
}
export interface ListVpcEndpointsForDomainRequest {
  DomainName: string;
  NextToken?: string | undefined;
}
export interface ListVpcEndpointsForDomainResponse {
  VpcEndpointSummaryList: VpcEndpointSummary[];
  NextToken: string;
}
export type InstanceCount = number;
export interface PurchaseReservedInstanceOfferingRequest {
  ReservedInstanceOfferingId: string;
  ReservationName: string;
  InstanceCount?: number | undefined;
}
export interface PurchaseReservedInstanceOfferingResponse {
  ReservedInstanceId?: string | undefined;
  ReservationName?: string | undefined;
}
export interface PutDefaultApplicationSettingRequest {
  applicationArn: string;
  setAsDefault: boolean;
}
export interface PutDefaultApplicationSettingResponse {
  applicationArn?: string | undefined;
}
export type CapabilityBaseRequestConfig = { aiConfig: AIConfig };
export interface RegisterCapabilityRequest {
  applicationId: string;
  capabilityName: string;
  capabilityConfig: CapabilityBaseRequestConfig;
}
export type CapabilityBaseResponseConfig = { aiConfig: AIConfig };
export interface RegisterCapabilityResponse {
  capabilityName?: string | undefined;
  applicationId?: string | undefined;
  status?: CapabilityStatus | undefined;
  capabilityConfig?: CapabilityBaseResponseConfig | undefined;
}
export interface RejectInboundConnectionRequest {
  ConnectionId: string;
}
export interface RejectInboundConnectionResponse {
  Connection?: InboundConnection | undefined;
}
export interface RemoveReplicationPeerRequest {
  DomainName: string;
  PeerDomainArn: string;
}
export interface RemoveReplicationPeerResponse {
  DomainArn?: string | undefined;
  Status?: ReplicationStatus | undefined;
}
export interface RemoveTagsRequest {
  ARN: string;
  TagKeys: string[];
}
export interface RemoveTagsResponse {}
export interface RevokeVpcEndpointAccessRequest {
  DomainName: string;
  Account?: string | undefined;
  Service?: AWSServicePrincipal | undefined;
  ServiceOptions?: ServiceOptions | undefined;
}
export interface RevokeVpcEndpointAccessResponse {}
export interface RollbackServiceSoftwareUpdateRequest {
  DomainName: string;
}
export interface RollbackServiceSoftwareOptions {
  CurrentVersion?: string | undefined;
  NewVersion?: string | undefined;
  RollbackAvailable?: boolean | undefined;
  Description?: string | undefined;
}
export interface RollbackServiceSoftwareUpdateResponse {
  RollbackServiceSoftwareOptions?: RollbackServiceSoftwareOptions | undefined;
}
export interface StartDomainMaintenanceRequest {
  DomainName: string;
  Action: MaintenanceType;
  NodeId?: string | undefined;
}
export interface StartDomainMaintenanceResponse {
  MaintenanceId?: string | undefined;
}
export interface MigrationWorkspace {
  workspaceId?: string | undefined;
  createWorkspace?: boolean | undefined;
  name?: string | undefined;
  type?: string | undefined;
}
export interface SavedObjectIdentifier {
  type: string;
  id: string;
}
export type SavedObjectIdentifierList = SavedObjectIdentifier[];
export interface ExportOptions {
  types?: string[] | undefined;
  objects?: SavedObjectIdentifier[] | undefined;
  includeReferencesDeep?: boolean | undefined;
}
export interface MigrationOptions {
  source: MigrationSource;
  workspace: MigrationWorkspace;
  exportOptions?: ExportOptions | undefined;
  conflictResolution?: string | undefined;
}
export interface StartMigrationRequest {
  applicationId: string;
  migrationOptions: MigrationOptions;
  clientToken?: string | undefined;
}
export interface StartMigrationResponse {
  migrationId?: string | undefined;
  status?: string | undefined;
}
export type ScheduleAt = "NOW" | "TIMESTAMP" | "OFF_PEAK_WINDOW" | (string & {});
export interface StartServiceSoftwareUpdateRequest {
  DomainName: string;
  ScheduleAt?: ScheduleAt | undefined;
  DesiredStartTime?: number | undefined;
}
export interface StartServiceSoftwareUpdateResponse {
  ServiceSoftwareOptions?: ServiceSoftwareOptions | undefined;
}
export interface SwitchoverReplicationRequest {
  DomainName: string;
  PeerDomainArn: string;
}
export interface SwitchoverReplicationResponse {
  DomainArn?: string | undefined;
  Status?: ReplicationStatus | undefined;
}
export interface UpdateApplicationRequest {
  id: string;
  dataSources?: DataSource[] | undefined;
  appConfigs?: AppConfig[] | undefined;
  iamIdentityCenterOptions?: IamIdentityCenterOptionsInput | undefined;
}
export interface UpdateApplicationResponse {
  id?: string | undefined;
  name?: string | undefined;
  arn?: string | undefined;
  dataSources?: DataSource[] | undefined;
  iamIdentityCenterOptions?: IamIdentityCenterOptions | undefined;
  appConfigs?: AppConfig[] | undefined;
  createdAt?: Date | undefined;
  lastUpdatedAt?: Date | undefined;
}
export type TrafficStrategy = "ShiftReadTrafficPercent" | (string & {});
export interface TrafficSplitRequestOptions {
  Strategy: TrafficStrategy;
  CloneReadTrafficPercent: number;
}
export type CutoverTarget = "ClonedCluster" | "PrimaryCluster" | (string & {});
export interface CutoverRequestOptions {
  Target: CutoverTarget;
}
export type RetentionAction = "RollbackToPrimaryCluster" | "DeletePrimaryCluster" | (string & {});
export type RetentionOptions =
  | { RetentionInHours: number; RetentionAction?: undefined }
  | { RetentionInHours?: undefined; RetentionAction: RetentionAction };
export interface UpdateCloneRequest {
  DomainName: string;
  TrafficSplitOptions?: TrafficSplitRequestOptions | undefined;
  CutoverOptions?: CutoverRequestOptions | undefined;
  RetentionOptions?: RetentionOptions | undefined;
}
export type CutoverStatus = "InProgress" | "Completed" | "Failed" | (string & {});
export interface CutoverOptions {
  Target: CutoverTarget;
  Status: CutoverStatus;
}
export type TrafficSplitStatus = "InProgress" | "Completed" | "Failed" | (string & {});
export interface TrafficSplitOptions {
  Current: TrafficPercents;
  Target: TrafficPercents;
  Status: TrafficSplitStatus;
}
export interface UpdateCloneResponse {
  DomainName: string;
  ChangeId: string;
  CutoverOptions?: CutoverOptions | undefined;
  TrafficSplitOptions?: TrafficSplitOptions | undefined;
  RetentionOptions?: RetentionOptions | undefined;
}
export interface UpdateDataSourceRequest {
  DomainName: string;
  Name: string;
  DataSourceType: DataSourceType;
  Description?: string | undefined;
  Status?: DataSourceStatus | undefined;
}
export interface UpdateDataSourceResponse {
  Message?: string | undefined;
}
export interface UpdateDirectQueryDataSourceRequest {
  DataSourceName: string;
  DataSourceType: DirectQueryDataSourceType;
  Description?: string | undefined;
  OpenSearchArns?: string[] | undefined;
  DataSourceAccessPolicy?: string | undefined;
}
export interface UpdateDirectQueryDataSourceResponse {
  DataSourceArn?: string | undefined;
}
export type DryRunMode = "Basic" | "Verbose" | (string & {});
export interface UpdateDomainConfigRequest {
  DomainName: string;
  ClusterConfig?: ClusterConfig | undefined;
  EBSOptions?: EBSOptions | undefined;
  SnapshotOptions?: SnapshotOptions | undefined;
  VPCOptions?: VPCOptions | undefined;
  CognitoOptions?: CognitoOptions | undefined;
  AdvancedOptions?: { [key: string]: string | undefined } | undefined;
  AccessPolicies?: string | undefined;
  IPAddressType?: IPAddressType | undefined;
  LogPublishingOptions?: { [key: string]: LogPublishingOption | undefined } | undefined;
  CatalogOptions?: CatalogOptions | undefined;
  EncryptionAtRestOptions?: EncryptionAtRestOptions | undefined;
  DomainEndpointOptions?: DomainEndpointOptions | undefined;
  NodeToNodeEncryptionOptions?: NodeToNodeEncryptionOptions | undefined;
  AdvancedSecurityOptions?: AdvancedSecurityOptionsInput | undefined;
  IdentityCenterOptions?: IdentityCenterOptionsInput | undefined;
  AutoTuneOptions?: AutoTuneOptions | undefined;
  DryRun?: boolean | undefined;
  DryRunMode?: DryRunMode | undefined;
  OffPeakWindowOptions?: OffPeakWindowOptions | undefined;
  SoftwareUpdateOptions?: SoftwareUpdateOptions | undefined;
  AIMLOptions?: AIMLOptionsInput | undefined;
  DeploymentStrategyOptions?: DeploymentStrategyOptions | undefined;
  AutomatedSnapshotPauseOptions?: AutomatedSnapshotPauseRequestOptions | undefined;
  UseCase?: DomainUseCase | undefined;
  EngineMode?: EngineMode | undefined;
  AcceptedWarnings?: string[] | undefined;
}
export interface UpdateDomainConfigResponse {
  DomainConfig: DomainConfig;
  DryRunResults?: DryRunResults | undefined;
  DryRunProgressStatus?: DryRunProgressStatus | undefined;
}
export interface UpdateIndexRequest {
  DomainName: string;
  IndexName: string;
  IndexSchema: any;
}
export interface UpdateIndexResponse {
  Status: IndexStatus;
}
export interface UpdatePackageRequest {
  PackageID: string;
  PackageSource: PackageSource;
  PackageDescription?: string | undefined;
  CommitMessage?: string | undefined;
  PackageConfiguration?: PackageConfiguration | undefined;
  PackageEncryptionOptions?: PackageEncryptionOptions | undefined;
}
export interface UpdatePackageResponse {
  PackageDetails?: PackageDetails | undefined;
}
export type PackageScopeOperationEnum = "ADD" | "OVERRIDE" | "REMOVE" | (string & {});
export interface UpdatePackageScopeRequest {
  PackageID: string;
  Operation: PackageScopeOperationEnum;
  PackageUserList: string[];
}
export interface UpdatePackageScopeResponse {
  PackageID?: string | undefined;
  Operation?: PackageScopeOperationEnum | undefined;
  PackageUserList?: string[] | undefined;
}
export interface UpdateScheduledActionRequest {
  DomainName: string;
  ActionID: string;
  ActionType: ActionType;
  ScheduleAt: ScheduleAt;
  DesiredStartTime?: number | undefined;
}
export interface UpdateScheduledActionResponse {
  ScheduledAction?: ScheduledAction | undefined;
}
export interface UpdateVpcEndpointRequest {
  VpcEndpointId: string;
  VpcOptions: VPCOptions;
}
export interface UpdateVpcEndpointResponse {
  VpcEndpoint: VpcEndpoint;
}
export type DeploymentStrategyOverride = "ClonedBlueGreen" | (string & {});
export interface ClonedBlueGreenOptions {
  RetentionOptions?: RetentionOptions | undefined;
}
export interface DeploymentStrategyOverrideOptions {
  DeploymentStrategy: DeploymentStrategyOverride;
  ClonedBlueGreenOptions?: ClonedBlueGreenOptions | undefined;
}
export interface UpgradeDomainRequest {
  DomainName: string;
  TargetVersion: string;
  PerformCheckOnly?: boolean | undefined;
  AdvancedOptions?: { [key: string]: string | undefined } | undefined;
  DeploymentStrategyOptions?: DeploymentStrategyOverrideOptions | undefined;
}
export interface UpgradeDomainResponse {
  UpgradeId?: string | undefined;
  DomainName?: string | undefined;
  TargetVersion?: string | undefined;
  PerformCheckOnly?: boolean | undefined;
  AdvancedOptions?: { [key: string]: string | undefined } | undefined;
  DeploymentStrategyOptions?: DeploymentStrategyOverrideOptions | undefined;
  ChangeProgressDetails?: ChangeProgressDetails | undefined;
}
export type SlotList = number[];
export type AcceptInboundConnectionError =
  | DisabledOperationException
  | LimitExceededException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Allows the destination Amazon OpenSearch Service domain owner to accept an inbound
 * cross-cluster search connection request. For more information, see Cross-cluster search for Amazon OpenSearch Service.
 */
export const acceptInboundConnection: API.OperationMethod<
  AcceptInboundConnectionRequest & RegionInput,
  AcceptInboundConnectionResponse,
  AcceptInboundConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(928, __c29, 0) as any as S.Schema<AcceptInboundConnectionRequest>,
  output: __S(992, __c31, 0) as any as S.Schema<AcceptInboundConnectionResponse>,
  errors: [DisabledOperationException, LimitExceededException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AcceptInboundConnection",
  telemetry: TELEMETRY,
  span: "AcceptInboundConnection",
}));

export type AddDataSourceError =
  | BaseException
  | DependencyFailureException
  | DisabledOperationException
  | InternalException
  | LimitExceededException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new direct-query data source to the specified domain. For more information,
 * see Creating Amazon OpenSearch Service data source integrations with Amazon
 * S3.
 */
export const addDataSource: API.OperationMethod<
  AddDataSourceRequest & RegionInput,
  AddDataSourceResponse,
  AddDataSourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1056, __c33, 0) as any as S.Schema<AddDataSourceRequest>,
  output: __S(1088, __c34, 0) as any as S.Schema<AddDataSourceResponse>,
  errors: [
    BaseException,
    DependencyFailureException,
    DisabledOperationException,
    InternalException,
    LimitExceededException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddDataSource",
  telemetry: TELEMETRY,
  span: "AddDataSource",
}));

export type AddDirectQueryDataSourceError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | LimitExceededException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Adds a new data source in Amazon OpenSearch Service so that you can perform direct
 * queries on external data.
 */
export const addDirectQueryDataSource: API.OperationMethod<
  AddDirectQueryDataSourceRequest & RegionInput,
  AddDirectQueryDataSourceResponse,
  AddDirectQueryDataSourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1152, __c36, 0) as any as S.Schema<AddDirectQueryDataSourceRequest>,
  output: __S(1184, __c37, 0) as any as S.Schema<AddDirectQueryDataSourceResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    LimitExceededException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddDirectQueryDataSource",
  telemetry: TELEMETRY,
  span: "AddDirectQueryDataSource",
}));

export type AddReplicationPeerError =
  | DisabledOperationException
  | InternalException
  | ResourceAlreadyExistsException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Starts replicating a domain to a peer domain in another AWS Region. A domain can have one
 * peer. The domain you call becomes the primary and the peer becomes the secondary, which
 * receives a copy of the primary's indexes and serves read requests.
 *
 * Replication is established asynchronously. Use the `DescribeDomainReplication` operation to check whether the
 * relationship has reached the `ACTIVE` state.
 */
export const addReplicationPeer: API.OperationMethod<
  AddReplicationPeerRequest & RegionInput,
  AddReplicationPeerResponse,
  AddReplicationPeerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1312, __c41, 0) as any as S.Schema<AddReplicationPeerRequest>,
  output: __S(1344, __c42, 0) as any as S.Schema<AddReplicationPeerResponse>,
  errors: [
    DisabledOperationException,
    InternalException,
    ResourceAlreadyExistsException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddReplicationPeer",
  telemetry: TELEMETRY,
  span: "AddReplicationPeer",
}));

export type AddTagsError =
  | BaseException
  | InternalException
  | LimitExceededException
  | ValidationException
  | CommonErrors;
/**
 * Attaches tags to an existing Amazon OpenSearch Service domain, data source, or
 * application.
 *
 * Tags are a set of case-sensitive key-value pairs. A domain, data source, or
 * application can have up to 10 tags. For more information, see Tagging Amazon OpenSearch Service resources.
 */
export const addTags: API.OperationMethod<
  AddTagsRequest & RegionInput,
  AddTagsResponse,
  AddTagsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1376, __c43, 0) as any as S.Schema<AddTagsRequest>,
  output: __S(1408, __c44, 0) as any as S.Schema<AddTagsResponse>,
  errors: [BaseException, InternalException, LimitExceededException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddTags",
  telemetry: TELEMETRY,
  span: "AddTags",
}));

export type AssociatePackageError =
  | AccessDeniedException
  | BaseException
  | ConflictException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Associates a package with an Amazon OpenSearch Service domain. For more information,
 * see Custom packages
 * for Amazon OpenSearch Service.
 */
export const associatePackage: API.OperationMethod<
  AssociatePackageRequest & RegionInput,
  AssociatePackageResponse,
  AssociatePackageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1440, __c45, 0) as any as S.Schema<AssociatePackageRequest>,
  output: __S(1536, __c48, 0) as any as S.Schema<AssociatePackageResponse>,
  errors: [
    AccessDeniedException,
    BaseException,
    ConflictException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociatePackage",
  telemetry: TELEMETRY,
  span: "AssociatePackage",
}));

export type AssociatePackagesError =
  | BaseException
  | ConflictException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Operation in the Amazon OpenSearch Service API for associating multiple packages with
 * a domain simultaneously.
 */
export const associatePackages: API.OperationMethod<
  AssociatePackagesRequest & RegionInput,
  AssociatePackagesResponse,
  AssociatePackagesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1570, __c49, 2) as any as S.Schema<AssociatePackagesRequest>,
  output: __S(1600, __c50, 0) as any as S.Schema<AssociatePackagesResponse>,
  errors: [
    BaseException,
    ConflictException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociatePackages",
  telemetry: TELEMETRY,
  span: "AssociatePackages",
}));

export type AttachDataSourceError =
  | AccessDeniedException
  | ConflictException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Attaches a data source to an OpenSearch application. The data source must be an Amazon OpenSearch Service domain. If both the application and the data source are active, the attachment completes immediately with a status of `ATTACHED`. Otherwise, the operation returns `PENDING` and completes the attachment automatically once both become active. If the attachment cannot be completed, its status becomes `FAILED`. This operation is idempotent: If the data source is already attached or pending, the operation returns the existing attachment.
 */
export const attachDataSource: API.OperationMethod<
  AttachDataSourceRequest & RegionInput,
  AttachDataSourceResponse,
  AttachDataSourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1665, __c52, 1) as any as S.Schema<AttachDataSourceRequest>,
  output: __S(1696, __c53, 0) as any as S.Schema<AttachDataSourceResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AttachDataSource",
  telemetry: TELEMETRY,
  span: "AttachDataSource",
}));

export type AuthorizeVpcEndpointAccessError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | LimitExceededException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Provides access to an Amazon OpenSearch Service domain through the use of an interface
 * VPC endpoint.
 */
export const authorizeVpcEndpointAccess: API.OperationMethod<
  AuthorizeVpcEndpointAccessRequest & RegionInput,
  AuthorizeVpcEndpointAccessResponse,
  AuthorizeVpcEndpointAccessError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1728, __c54, 0) as any as S.Schema<AuthorizeVpcEndpointAccessRequest>,
  output: __S(1729, __c54, 1) as any as S.Schema<AuthorizeVpcEndpointAccessResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    LimitExceededException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AuthorizeVpcEndpointAccess",
  telemetry: TELEMETRY,
  span: "AuthorizeVpcEndpointAccess",
}));

export type CancelDomainConfigChangeError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Cancels a pending configuration change on an Amazon OpenSearch Service domain.
 */
export const cancelDomainConfigChange: API.OperationMethod<
  CancelDomainConfigChangeRequest & RegionInput,
  CancelDomainConfigChangeResponse,
  CancelDomainConfigChangeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1824, __c57, 0) as any as S.Schema<CancelDomainConfigChangeRequest>,
  output: __S(1827, __c57, 3) as any as S.Schema<CancelDomainConfigChangeResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelDomainConfigChange",
  telemetry: TELEMETRY,
  span: "CancelDomainConfigChange",
}));

export type CancelIngestionJobError =
  | AccessDeniedException
  | ConflictException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Cancels an in-progress ingestion job. Documents that were already indexed before the
 * cancellation remain in the index.
 */
export const cancelIngestionJob: API.OperationMethod<
  CancelIngestionJobRequest & RegionInput,
  CancelIngestionJobResponse,
  CancelIngestionJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1856, __c58, 0) as any as S.Schema<CancelIngestionJobRequest>,
  output: __S(1857, __c58, 1) as any as S.Schema<CancelIngestionJobResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelIngestionJob",
  telemetry: TELEMETRY,
  span: "CancelIngestionJob",
}));

export type CancelServiceSoftwareUpdateError =
  | BaseException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Cancels a scheduled service software update for an Amazon OpenSearch Service domain.
 * You can only perform this operation before the `AutomatedUpdateDate` and when
 * the domain's `UpdateStatus` is `PENDING_UPDATE`. For more
 * information, see Service
 * software updates in Amazon OpenSearch Service.
 */
export const cancelServiceSoftwareUpdate: API.OperationMethod<
  CancelServiceSoftwareUpdateRequest & RegionInput,
  CancelServiceSoftwareUpdateResponse,
  CancelServiceSoftwareUpdateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1888, __c59, 0) as any as S.Schema<CancelServiceSoftwareUpdateRequest>,
  output: __S(1920, __c60, 0) as any as S.Schema<CancelServiceSoftwareUpdateResponse>,
  errors: [BaseException, InternalException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelServiceSoftwareUpdate",
  telemetry: TELEMETRY,
  span: "CancelServiceSoftwareUpdate",
}));

export type CompareDomainConfigurationError =
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Compares the metadata of two domains and reports where they differ. Use this operation to
 * check that a secondary domain is configured consistently with its primary before you rely on
 * it, because replication copies index data but does not copy domain metadata such as index
 * templates, ingest pipelines, or security roles.
 *
 * You choose which categories to compare. The response reports, for each category, how many
 * items match, how many exist on only one domain, and which fields diverge.
 */
export const compareDomainConfiguration: API.OperationMethod<
  CompareDomainConfigurationRequest & RegionInput,
  CompareDomainConfigurationResponse,
  CompareDomainConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1984, __c62, 0) as any as S.Schema<CompareDomainConfigurationRequest>,
  output: __S(1992, __c62, 8) as any as S.Schema<CompareDomainConfigurationResponse>,
  errors: [
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CompareDomainConfiguration",
  telemetry: TELEMETRY,
  span: "CompareDomainConfiguration",
}));

export type CreateApplicationError =
  | AccessDeniedException
  | BaseException
  | ConflictException
  | DisabledOperationException
  | InternalException
  | ValidationException
  | CommonErrors;
/**
 * Creates an OpenSearch UI application. For more information, see Using the OpenSearch user interface in Amazon OpenSearch Service.
 */
export const createApplication: API.OperationMethod<
  CreateApplicationRequest & RegionInput,
  CreateApplicationResponse,
  CreateApplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2016, __c63, 0) as any as S.Schema<CreateApplicationRequest>,
  output: __S(2017, __c63, 1) as any as S.Schema<CreateApplicationResponse>,
  errors: [
    AccessDeniedException,
    BaseException,
    ConflictException,
    DisabledOperationException,
    InternalException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateApplication",
  telemetry: TELEMETRY,
  span: "CreateApplication",
}));

export type CreateDomainError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | InvalidTypeException
  | LimitExceededException
  | ResourceAlreadyExistsException
  | ValidationException
  | CommonErrors;
/**
 * Creates an Amazon OpenSearch Service domain. For more information, see Creating and
 * managing Amazon OpenSearch Service domains.
 */
export const createDomain: API.OperationMethod<
  CreateDomainRequest & RegionInput,
  CreateDomainResponse,
  CreateDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2113, __c66, 1) as any as S.Schema<CreateDomainRequest>,
  output: __S(2240, __c70, 0) as any as S.Schema<CreateDomainResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    InvalidTypeException,
    LimitExceededException,
    ResourceAlreadyExistsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDomain",
  telemetry: TELEMETRY,
  span: "CreateDomain",
}));

export type CreateIndexError =
  | AccessDeniedException
  | DependencyFailureException
  | DisabledOperationException
  | InternalException
  | ResourceAlreadyExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an OpenSearch index with optional automatic semantic enrichment for specified text fields. Automatic semantic enrichment enables semantic search capabilities without requiring machine learning expertise, improving search relevance by up to 20% by understanding search intent and contextual meaning beyond keyword matching. The semantic enrichment process has zero impact on search latency as sparse encodings are stored directly within the index during indexing. For more information, see Automatic semantic enrichment.
 */
export const createIndex: API.OperationMethod<
  CreateIndexRequest & RegionInput,
  CreateIndexResponse,
  CreateIndexError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2432, __c76, 0) as any as S.Schema<CreateIndexRequest>,
  output: __S(2464, __c77, 0) as any as S.Schema<CreateIndexResponse>,
  errors: [
    AccessDeniedException,
    DependencyFailureException,
    DisabledOperationException,
    InternalException,
    ResourceAlreadyExistsException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateIndex",
  telemetry: TELEMETRY,
  span: "CreateIndex",
}));

export type CreateIngestionJobError =
  | AccessDeniedException
  | ConflictException
  | DependencyFailureException
  | DisabledOperationException
  | InternalException
  | LimitExceededException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an ingestion job that performs a one-time bulk ingestion of data from an
 * Amazon S3 bucket into an index in an OpenSearch Service domain. An ingestion job scans
 * the source bucket, indexes the documents it finds, and then completes. To continuously
 * ingest new data as it arrives, use `CreateIngestionStream` instead.
 */
export const createIngestionJob: API.OperationMethod<
  CreateIngestionJobRequest & RegionInput,
  CreateIngestionJobResponse,
  CreateIngestionJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2496, __c78, 0) as any as S.Schema<CreateIngestionJobRequest>,
  output: __S(2563, __c80, 3) as any as S.Schema<CreateIngestionJobResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DependencyFailureException,
    DisabledOperationException,
    InternalException,
    LimitExceededException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateIngestionJob",
  telemetry: TELEMETRY,
  span: "CreateIngestionJob",
}));

export type CreateIngestionStreamError =
  | AccessDeniedException
  | ConflictException
  | DependencyFailureException
  | DisabledOperationException
  | InternalException
  | LimitExceededException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an ingestion stream that continuously ingests data from Amazon S3 buckets
 * into an index in an OpenSearch Service domain. An ingestion stream processes Amazon S3
 * event notifications delivered to an Amazon SQS queue and ingests new objects as they
 * arrive. The stream continues to ingest data until you delete it. To perform a one-time
 * bulk ingestion instead, use `CreateIngestionJob`.
 */
export const createIngestionStream: API.OperationMethod<
  CreateIngestionStreamRequest & RegionInput,
  CreateIngestionStreamResponse,
  CreateIngestionStreamError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2592, __c81, 0) as any as S.Schema<CreateIngestionStreamRequest>,
  output: __S(2629, __c82, 5) as any as S.Schema<CreateIngestionStreamResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DependencyFailureException,
    DisabledOperationException,
    InternalException,
    LimitExceededException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateIngestionStream",
  telemetry: TELEMETRY,
  span: "CreateIngestionStream",
}));

export type CreateOutboundConnectionError =
  | DisabledOperationException
  | InternalException
  | LimitExceededException
  | ResourceAlreadyExistsException
  | CommonErrors;
/**
 * Creates a new cross-cluster search connection from a source Amazon OpenSearch Service domain
 * to a destination domain. For more information, see Cross-cluster search
 * for Amazon OpenSearch Service.
 */
export const createOutboundConnection: API.OperationMethod<
  CreateOutboundConnectionRequest & RegionInput,
  CreateOutboundConnectionResponse,
  CreateOutboundConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2656, __c83, 0) as any as S.Schema<CreateOutboundConnectionRequest>,
  output: __S(2657, __c83, 1) as any as S.Schema<CreateOutboundConnectionResponse>,
  errors: [
    DisabledOperationException,
    InternalException,
    LimitExceededException,
    ResourceAlreadyExistsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateOutboundConnection",
  telemetry: TELEMETRY,
  span: "CreateOutboundConnection",
}));

export type CreatePackageError =
  | AccessDeniedException
  | BaseException
  | InternalException
  | InvalidTypeException
  | LimitExceededException
  | ResourceAlreadyExistsException
  | ValidationException
  | CommonErrors;
/**
 * Creates a package for use with Amazon OpenSearch Service domains. For more
 * information, see Custom packages
 * for Amazon OpenSearch Service.
 */
export const createPackage: API.OperationMethod<
  CreatePackageRequest & RegionInput,
  CreatePackageResponse,
  CreatePackageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2720, __c85, 0) as any as S.Schema<CreatePackageRequest>,
  output: __S(2784, __c87, 0) as any as S.Schema<CreatePackageResponse>,
  errors: [
    AccessDeniedException,
    BaseException,
    InternalException,
    InvalidTypeException,
    LimitExceededException,
    ResourceAlreadyExistsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreatePackage",
  telemetry: TELEMETRY,
  span: "CreatePackage",
}));

export type CreateVpcEndpointError =
  | BaseException
  | ConflictException
  | DisabledOperationException
  | InternalException
  | LimitExceededException
  | ValidationException
  | CommonErrors;
/**
 * Creates an Amazon OpenSearch Service-managed VPC endpoint.
 */
export const createVpcEndpoint: API.OperationMethod<
  CreateVpcEndpointRequest & RegionInput,
  CreateVpcEndpointResponse,
  CreateVpcEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2880, __c90, 0) as any as S.Schema<CreateVpcEndpointRequest>,
  output: __S(2912, __c91, 0) as any as S.Schema<CreateVpcEndpointResponse>,
  errors: [
    BaseException,
    ConflictException,
    DisabledOperationException,
    InternalException,
    LimitExceededException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateVpcEndpoint",
  telemetry: TELEMETRY,
  span: "CreateVpcEndpoint",
}));

export type DeleteApplicationError =
  | AccessDeniedException
  | BaseException
  | ConflictException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a specified OpenSearch application.
 */
export const deleteApplication: API.OperationMethod<
  DeleteApplicationRequest & RegionInput,
  DeleteApplicationResponse,
  DeleteApplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2976, __c93, 0) as any as S.Schema<DeleteApplicationRequest>,
  output: __S(1408, __c44, 0) as any as S.Schema<DeleteApplicationResponse>,
  errors: [
    AccessDeniedException,
    BaseException,
    ConflictException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteApplication",
  telemetry: TELEMETRY,
  span: "DeleteApplication",
}));

export type DeleteDataSourceError =
  | BaseException
  | DependencyFailureException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a direct-query data source. For more information, see Deleting
 * an Amazon OpenSearch Service data source with Amazon S3.
 */
export const deleteDataSource: API.OperationMethod<
  DeleteDataSourceRequest & RegionInput,
  DeleteDataSourceResponse,
  DeleteDataSourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3008, __c94, 0) as any as S.Schema<DeleteDataSourceRequest>,
  output: __S(1088, __c34, 0) as any as S.Schema<DeleteDataSourceResponse>,
  errors: [
    BaseException,
    DependencyFailureException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDataSource",
  telemetry: TELEMETRY,
  span: "DeleteDataSource",
}));

export type DeleteDirectQueryDataSourceError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a previously configured direct query data source from Amazon OpenSearch
 * Service.
 */
export const deleteDirectQueryDataSource: API.OperationMethod<
  DeleteDirectQueryDataSourceRequest & RegionInput,
  DeleteDirectQueryDataSourceResponse,
  DeleteDirectQueryDataSourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3040, __c95, 0) as any as S.Schema<DeleteDirectQueryDataSourceRequest>,
  output: __S(1408, __c44, 0) as any as S.Schema<DeleteDirectQueryDataSourceResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDirectQueryDataSource",
  telemetry: TELEMETRY,
  span: "DeleteDirectQueryDataSource",
}));

export type DeleteDomainError =
  | BaseException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an Amazon OpenSearch Service domain and all of its data. You can't recover a
 * domain after you delete it.
 */
export const deleteDomain: API.OperationMethod<
  DeleteDomainRequest & RegionInput,
  DeleteDomainResponse,
  DeleteDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3072, __c96, 0) as any as S.Schema<DeleteDomainRequest>,
  output: __S(2240, __c70, 0) as any as S.Schema<DeleteDomainResponse>,
  errors: [BaseException, InternalException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDomain",
  telemetry: TELEMETRY,
  span: "DeleteDomain",
}));

export type DeleteInboundConnectionError =
  | DisabledOperationException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Allows the destination Amazon OpenSearch Service domain owner to delete an existing
 * inbound cross-cluster search connection. For more information, see Cross-cluster search for Amazon OpenSearch Service.
 */
export const deleteInboundConnection: API.OperationMethod<
  DeleteInboundConnectionRequest & RegionInput,
  DeleteInboundConnectionResponse,
  DeleteInboundConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3104, __c97, 0) as any as S.Schema<DeleteInboundConnectionRequest>,
  output: __S(992, __c31, 0) as any as S.Schema<DeleteInboundConnectionResponse>,
  errors: [DisabledOperationException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteInboundConnection",
  telemetry: TELEMETRY,
  span: "DeleteInboundConnection",
}));

export type DeleteIndexError =
  | AccessDeniedException
  | DependencyFailureException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an OpenSearch index. This operation permanently removes the index and cannot be undone.
 */
export const deleteIndex: API.OperationMethod<
  DeleteIndexRequest & RegionInput,
  DeleteIndexResponse,
  DeleteIndexError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3136, __c98, 0) as any as S.Schema<DeleteIndexRequest>,
  output: __S(2464, __c77, 0) as any as S.Schema<DeleteIndexResponse>,
  errors: [
    AccessDeniedException,
    DependencyFailureException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteIndex",
  telemetry: TELEMETRY,
  span: "DeleteIndex",
}));

export type DeleteIngestionStreamError =
  | AccessDeniedException
  | ConflictException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an ingestion stream. Documents that were already indexed by the stream remain
 * in the index.
 */
export const deleteIngestionStream: API.OperationMethod<
  DeleteIngestionStreamRequest & RegionInput,
  DeleteIngestionStreamResponse,
  DeleteIngestionStreamError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3168, __c99, 0) as any as S.Schema<DeleteIngestionStreamRequest>,
  output: __S(3169, __c99, 1) as any as S.Schema<DeleteIngestionStreamResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteIngestionStream",
  telemetry: TELEMETRY,
  span: "DeleteIngestionStream",
}));

export type DeleteOutboundConnectionError =
  | DisabledOperationException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Allows the source Amazon OpenSearch Service domain owner to delete an existing
 * outbound cross-cluster search connection. For more information, see Cross-cluster search for Amazon OpenSearch Service.
 */
export const deleteOutboundConnection: API.OperationMethod<
  DeleteOutboundConnectionRequest & RegionInput,
  DeleteOutboundConnectionResponse,
  DeleteOutboundConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3200, __c100, 0) as any as S.Schema<DeleteOutboundConnectionRequest>,
  output: __S(3201, __c100, 1) as any as S.Schema<DeleteOutboundConnectionResponse>,
  errors: [DisabledOperationException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteOutboundConnection",
  telemetry: TELEMETRY,
  span: "DeleteOutboundConnection",
}));

export type DeletePackageError =
  | AccessDeniedException
  | BaseException
  | ConflictException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an Amazon OpenSearch Service package. For more information, see Custom packages
 * for Amazon OpenSearch Service.
 */
export const deletePackage: API.OperationMethod<
  DeletePackageRequest & RegionInput,
  DeletePackageResponse,
  DeletePackageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3264, __c102, 0) as any as S.Schema<DeletePackageRequest>,
  output: __S(2784, __c87, 0) as any as S.Schema<DeletePackageResponse>,
  errors: [
    AccessDeniedException,
    BaseException,
    ConflictException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeletePackage",
  telemetry: TELEMETRY,
  span: "DeletePackage",
}));

export type DeleteVpcEndpointError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Deletes an Amazon OpenSearch Service-managed interface VPC endpoint.
 */
export const deleteVpcEndpoint: API.OperationMethod<
  DeleteVpcEndpointRequest & RegionInput,
  DeleteVpcEndpointResponse,
  DeleteVpcEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3296, __c103, 0) as any as S.Schema<DeleteVpcEndpointRequest>,
  output: __S(3297, __c103, 1) as any as S.Schema<DeleteVpcEndpointResponse>,
  errors: [BaseException, DisabledOperationException, InternalException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteVpcEndpoint",
  telemetry: TELEMETRY,
  span: "DeleteVpcEndpoint",
}));

export type DeregisterCapabilityError =
  | AccessDeniedException
  | ConflictException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deregisters a capability from an OpenSearch UI application. This operation removes the capability and its associated configuration.
 */
export const deregisterCapability: API.OperationMethod<
  DeregisterCapabilityRequest & RegionInput,
  DeregisterCapabilityResponse,
  DeregisterCapabilityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3360, __c105, 0) as any as S.Schema<DeregisterCapabilityRequest>,
  output: __S(3361, __c105, 1) as any as S.Schema<DeregisterCapabilityResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeregisterCapability",
  telemetry: TELEMETRY,
  span: "DeregisterCapability",
}));

export type DescribeDataSourceAttachmentError =
  | AccessDeniedException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Returns the current status and details of a specific data source attachment for an OpenSearch application. Throws a `ResourceNotFoundException` if no attachment record exists for the specified application and data source combination.
 */
export const describeDataSourceAttachment: API.OperationMethod<
  DescribeDataSourceAttachmentRequest & RegionInput,
  DescribeDataSourceAttachmentResponse,
  DescribeDataSourceAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3392, __c106, 0) as any as S.Schema<DescribeDataSourceAttachmentRequest>,
  output: __S(1696, __c53, 0) as any as S.Schema<DescribeDataSourceAttachmentResponse>,
  errors: [
    AccessDeniedException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDataSourceAttachment",
  telemetry: TELEMETRY,
  span: "DescribeDataSourceAttachment",
}));

export type DescribeDomainError =
  | BaseException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Describes the domain configuration for the specified Amazon OpenSearch Service domain,
 * including the domain ID, domain service endpoint, and domain ARN.
 */
export const describeDomain: API.OperationMethod<
  DescribeDomainRequest & RegionInput,
  DescribeDomainResponse,
  DescribeDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3424, __c107, 0) as any as S.Schema<DescribeDomainRequest>,
  output: __S(3425, __c107, 1) as any as S.Schema<DescribeDomainResponse>,
  errors: [BaseException, InternalException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDomain",
  telemetry: TELEMETRY,
  span: "DescribeDomain",
}));

export type DescribeDomainAutoTunesError =
  | BaseException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Returns the list of optimizations that Auto-Tune has made to an Amazon OpenSearch
 * Service domain. For more information, see Auto-Tune for Amazon
 * OpenSearch Service.
 */
export const describeDomainAutoTunes: API.PaginatedOperationMethod<
  DescribeDomainAutoTunesRequest & RegionInput,
  DescribeDomainAutoTunesResponse,
  DescribeDomainAutoTunesError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3456, __c108, 0) as any as S.Schema<DescribeDomainAutoTunesRequest>,
  output: __S(3461, __c108, 5) as any as S.Schema<DescribeDomainAutoTunesResponse>,
  errors: [BaseException, InternalException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDomainAutoTunes",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDomainAutoTunes",
})) as any;

export type DescribeDomainChangeProgressError =
  | BaseException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about the current blue/green deployment happening on an Amazon
 * OpenSearch Service domain. For more information, see Making configuration changes in Amazon OpenSearch Service.
 */
export const describeDomainChangeProgress: API.OperationMethod<
  DescribeDomainChangeProgressRequest & RegionInput,
  DescribeDomainChangeProgressResponse,
  DescribeDomainChangeProgressError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3488, __c109, 0) as any as S.Schema<DescribeDomainChangeProgressRequest>,
  output: __S(3494, __c109, 6) as any as S.Schema<DescribeDomainChangeProgressResponse>,
  errors: [BaseException, InternalException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDomainChangeProgress",
  telemetry: TELEMETRY,
  span: "DescribeDomainChangeProgress",
}));

export type DescribeDomainConfigError =
  | BaseException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Returns the configuration of an Amazon OpenSearch Service domain.
 */
export const describeDomainConfig: API.OperationMethod<
  DescribeDomainConfigRequest & RegionInput,
  DescribeDomainConfigResponse,
  DescribeDomainConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3584, __c112, 0) as any as S.Schema<DescribeDomainConfigRequest>,
  output: __S(3585, __c112, 1) as any as S.Schema<DescribeDomainConfigResponse>,
  errors: [BaseException, InternalException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDomainConfig",
  telemetry: TELEMETRY,
  span: "DescribeDomainConfig",
}));

export type DescribeDomainHealthError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about domain and node health, the standby Availability Zone,
 * number of nodes per Availability Zone, and shard count per node.
 */
export const describeDomainHealth: API.OperationMethod<
  DescribeDomainHealthRequest & RegionInput,
  DescribeDomainHealthResponse,
  DescribeDomainHealthError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3648, __c114, 0) as any as S.Schema<DescribeDomainHealthRequest>,
  output: __S(3653, __c114, 5) as any as S.Schema<DescribeDomainHealthResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDomainHealth",
  telemetry: TELEMETRY,
  span: "DescribeDomainHealth",
}));

export type DescribeDomainNodesError =
  | BaseException
  | DependencyFailureException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about domain and nodes, including data nodes, master nodes,
 * ultrawarm nodes, Availability Zone(s), standby nodes, node configurations, and node
 * states.
 */
export const describeDomainNodes: API.OperationMethod<
  DescribeDomainNodesRequest & RegionInput,
  DescribeDomainNodesResponse,
  DescribeDomainNodesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3680, __c115, 0) as any as S.Schema<DescribeDomainNodesRequest>,
  output: __S(3683, __c115, 3) as any as S.Schema<DescribeDomainNodesResponse>,
  errors: [
    BaseException,
    DependencyFailureException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDomainNodes",
  telemetry: TELEMETRY,
  span: "DescribeDomainNodes",
}));

export type DescribeDomainReplicationError =
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Describes the replication arrangement that a domain participates in, including the domain's
 * role and the state of its relationship with each peer.
 *
 * A domain that is not replicating is returned with an empty `Peers` list and no
 * `Role`. Returns `ResourceNotFoundException` if the domain does not
 * exist.
 */
export const describeDomainReplication: API.OperationMethod<
  DescribeDomainReplicationRequest & RegionInput,
  DescribeDomainReplicationResponse,
  DescribeDomainReplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3712, __c116, 0) as any as S.Schema<DescribeDomainReplicationRequest>,
  output: __S(3715, __c116, 3) as any as S.Schema<DescribeDomainReplicationResponse>,
  errors: [
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDomainReplication",
  telemetry: TELEMETRY,
  span: "DescribeDomainReplication",
}));

export type DescribeDomainsError =
  | BaseException
  | InternalException
  | ValidationException
  | CommonErrors;
/**
 * Returns domain configuration information about the specified Amazon OpenSearch Service
 * domains.
 */
export const describeDomains: API.OperationMethod<
  DescribeDomainsRequest & RegionInput,
  DescribeDomainsResponse,
  DescribeDomainsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3744, __c117, 0) as any as S.Schema<DescribeDomainsRequest>,
  output: __S(3746, __c117, 2) as any as S.Schema<DescribeDomainsResponse>,
  errors: [BaseException, InternalException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDomains",
  telemetry: TELEMETRY,
  span: "DescribeDomains",
}));

export type DescribeDryRunProgressError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Describes the progress of a pre-update dry run analysis on an Amazon OpenSearch
 * Service domain. For more information, see Determining whether a change will cause a blue/green deployment.
 */
export const describeDryRunProgress: API.OperationMethod<
  DescribeDryRunProgressRequest & RegionInput,
  DescribeDryRunProgressResponse,
  DescribeDryRunProgressError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3776, __c118, 0) as any as S.Schema<DescribeDryRunProgressRequest>,
  output: __S(3777, __c118, 1) as any as S.Schema<DescribeDryRunProgressResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDryRunProgress",
  telemetry: TELEMETRY,
  span: "DescribeDryRunProgress",
}));

export type DescribeInboundConnectionsError =
  | DisabledOperationException
  | InvalidPaginationTokenException
  | CommonErrors;
/**
 * Lists all the inbound cross-cluster search connections for a destination (remote)
 * Amazon OpenSearch Service domain. For more information, see Cross-cluster search for Amazon OpenSearch Service.
 */
export const describeInboundConnections: API.PaginatedOperationMethod<
  DescribeInboundConnectionsRequest & RegionInput,
  DescribeInboundConnectionsResponse,
  DescribeInboundConnectionsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3840, __c120, 0) as any as S.Schema<DescribeInboundConnectionsRequest>,
  output: __S(3842, __c120, 2) as any as S.Schema<DescribeInboundConnectionsResponse>,
  errors: [DisabledOperationException, InvalidPaginationTokenException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeInboundConnections",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeInboundConnections",
})) as any;

export type DescribeInsightDetailsError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | LimitExceededException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Describes the details of an existing insight for an Amazon OpenSearch Service domain.
 * Returns detailed fields associated with the specified insight, such as text descriptions
 * and metric data.
 */
export const describeInsightDetails: API.OperationMethod<
  DescribeInsightDetailsRequest & RegionInput,
  DescribeInsightDetailsResponse,
  DescribeInsightDetailsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3904, __c122, 0) as any as S.Schema<DescribeInsightDetailsRequest>,
  output: __S(3907, __c122, 3) as any as S.Schema<DescribeInsightDetailsResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    LimitExceededException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeInsightDetails",
  telemetry: TELEMETRY,
  span: "DescribeInsightDetails",
}));

export type DescribeInstanceTypeLimitsError =
  | BaseException
  | InternalException
  | InvalidTypeException
  | LimitExceededException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Describes the instance count, storage, and master node limits for a given OpenSearch
 * or Elasticsearch version and instance type.
 */
export const describeInstanceTypeLimits: API.OperationMethod<
  DescribeInstanceTypeLimitsRequest & RegionInput,
  DescribeInstanceTypeLimitsResponse,
  DescribeInstanceTypeLimitsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3968, __c124, 0) as any as S.Schema<DescribeInstanceTypeLimitsRequest>,
  output: __S(3977, __c124, 9) as any as S.Schema<DescribeInstanceTypeLimitsResponse>,
  errors: [
    BaseException,
    InternalException,
    InvalidTypeException,
    LimitExceededException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeInstanceTypeLimits",
  telemetry: TELEMETRY,
  span: "DescribeInstanceTypeLimits",
}));

export type DescribeOutboundConnectionsError =
  | DisabledOperationException
  | InvalidPaginationTokenException
  | CommonErrors;
/**
 * Lists all the outbound cross-cluster connections for a local (source) Amazon
 * OpenSearch Service domain. For more information, see Cross-cluster search for Amazon OpenSearch Service.
 */
export const describeOutboundConnections: API.PaginatedOperationMethod<
  DescribeOutboundConnectionsRequest & RegionInput,
  DescribeOutboundConnectionsResponse,
  DescribeOutboundConnectionsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4000, __c125, 0) as any as S.Schema<DescribeOutboundConnectionsRequest>,
  output: __S(4002, __c125, 2) as any as S.Schema<DescribeOutboundConnectionsResponse>,
  errors: [DisabledOperationException, InvalidPaginationTokenException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeOutboundConnections",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeOutboundConnections",
})) as any;

export type DescribePackagesError =
  | AccessDeniedException
  | BaseException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Describes all packages available to OpenSearch Service. For more information, see
 * Custom packages
 * for Amazon OpenSearch Service.
 */
export const describePackages: API.PaginatedOperationMethod<
  DescribePackagesRequest & RegionInput,
  DescribePackagesResponse,
  DescribePackagesError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4034, __c126, 2) as any as S.Schema<DescribePackagesRequest>,
  output: __S(4036, __c126, 4) as any as S.Schema<DescribePackagesResponse>,
  errors: [
    AccessDeniedException,
    BaseException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribePackages",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribePackages",
})) as any;

export type DescribeReservedInstanceOfferingsError =
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Describes the available Amazon OpenSearch Service Reserved Instance offerings for a
 * given Region. For more information, see Reserved Instances in Amazon
 * OpenSearch Service.
 */
export const describeReservedInstanceOfferings: API.PaginatedOperationMethod<
  DescribeReservedInstanceOfferingsRequest & RegionInput,
  DescribeReservedInstanceOfferingsResponse,
  DescribeReservedInstanceOfferingsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4064, __c127, 0) as any as S.Schema<DescribeReservedInstanceOfferingsRequest>,
  output: __S(4067, __c127, 3) as any as S.Schema<DescribeReservedInstanceOfferingsResponse>,
  errors: [
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeReservedInstanceOfferings",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeReservedInstanceOfferings",
})) as any;

export type DescribeReservedInstancesError =
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Describes the Amazon OpenSearch Service instances that you have reserved in a given
 * Region. For more information, see Reserved Instances in Amazon
 * OpenSearch Service.
 */
export const describeReservedInstances: API.PaginatedOperationMethod<
  DescribeReservedInstancesRequest & RegionInput,
  DescribeReservedInstancesResponse,
  DescribeReservedInstancesError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4128, __c129, 0) as any as S.Schema<DescribeReservedInstancesRequest>,
  output: __S(4131, __c129, 3) as any as S.Schema<DescribeReservedInstancesResponse>,
  errors: [
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeReservedInstances",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeReservedInstances",
})) as any;

export type DescribeVpcEndpointsError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ValidationException
  | CommonErrors;
/**
 * Describes one or more Amazon OpenSearch Service-managed VPC endpoints.
 */
export const describeVpcEndpoints: API.OperationMethod<
  DescribeVpcEndpointsRequest & RegionInput,
  DescribeVpcEndpointsResponse,
  DescribeVpcEndpointsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4160, __c130, 0) as any as S.Schema<DescribeVpcEndpointsRequest>,
  output: __S(4164, __c130, 4) as any as S.Schema<DescribeVpcEndpointsResponse>,
  errors: [BaseException, DisabledOperationException, InternalException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeVpcEndpoints",
  telemetry: TELEMETRY,
  span: "DescribeVpcEndpoints",
}));

export type DetachDataSourceError =
  | AccessDeniedException
  | ConflictException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Removes a data source from an OpenSearch application. The application must be in the `ACTIVE` state. This operation removes the data source saved object from the application and deletes the attachment record. Throws a `ConflictException` if the specified data source has a `PENDING` attachment, and a `ResourceNotFoundException` if the data source is not currently attached to the application.
 */
export const detachDataSource: API.OperationMethod<
  DetachDataSourceRequest & RegionInput,
  DetachDataSourceResponse,
  DetachDataSourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4192, __c131, 0) as any as S.Schema<DetachDataSourceRequest>,
  output: __S(4193, __c131, 1) as any as S.Schema<DetachDataSourceResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DetachDataSource",
  telemetry: TELEMETRY,
  span: "DetachDataSource",
}));

export type DissociatePackageError =
  | AccessDeniedException
  | BaseException
  | ConflictException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Removes a package from the specified Amazon OpenSearch Service domain. The package
 * can't be in use with any OpenSearch index for the dissociation to succeed. The package
 * is still available in OpenSearch Service for association later. For more information,
 * see Custom packages
 * for Amazon OpenSearch Service.
 */
export const dissociatePackage: API.OperationMethod<
  DissociatePackageRequest & RegionInput,
  DissociatePackageResponse,
  DissociatePackageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4224, __c132, 0) as any as S.Schema<DissociatePackageRequest>,
  output: __S(1536, __c48, 0) as any as S.Schema<DissociatePackageResponse>,
  errors: [
    AccessDeniedException,
    BaseException,
    ConflictException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DissociatePackage",
  telemetry: TELEMETRY,
  span: "DissociatePackage",
}));

export type DissociatePackagesError =
  | BaseException
  | ConflictException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Dissociates multiple packages from a domain simultaneously.
 */
export const dissociatePackages: API.OperationMethod<
  DissociatePackagesRequest & RegionInput,
  DissociatePackagesResponse,
  DissociatePackagesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4256, __c133, 0) as any as S.Schema<DissociatePackagesRequest>,
  output: __S(1600, __c50, 0) as any as S.Schema<DissociatePackagesResponse>,
  errors: [
    BaseException,
    ConflictException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DissociatePackages",
  telemetry: TELEMETRY,
  span: "DissociatePackages",
}));

export type FailoverReplicationError =
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Promotes a secondary domain to primary without coordinating with the current primary. Use
 * this operation when the primary is unreachable and you cannot wait for it to recover.
 *
 * Writes that had not yet replicated when the primary became unreachable are lost. You must
 * set `AllowDataLoss` to acknowledge this. To promote a domain without losing writes,
 * use the `SwitchoverReplication` operation instead.
 *
 * Call this operation in the Region of the domain you want to promote.
 */
export const failoverReplication: API.OperationMethod<
  FailoverReplicationRequest & RegionInput,
  FailoverReplicationResponse,
  FailoverReplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4288, __c134, 0) as any as S.Schema<FailoverReplicationRequest>,
  output: __S(1344, __c42, 0) as any as S.Schema<FailoverReplicationResponse>,
  errors: [
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "FailoverReplication",
  telemetry: TELEMETRY,
  span: "FailoverReplication",
}));

export type GetApplicationError =
  | AccessDeniedException
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the configuration and status of an existing OpenSearch application.
 */
export const getApplication: API.OperationMethod<
  GetApplicationRequest & RegionInput,
  GetApplicationResponse,
  GetApplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4320, __c135, 0) as any as S.Schema<GetApplicationRequest>,
  output: __S(4321, __c135, 1) as any as S.Schema<GetApplicationResponse>,
  errors: [
    AccessDeniedException,
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetApplication",
  telemetry: TELEMETRY,
  span: "GetApplication",
}));

export type GetCapabilityError =
  | AccessDeniedException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a registered capability for an OpenSearch UI application, including its configuration and current status.
 */
export const getCapability: API.OperationMethod<
  GetCapabilityRequest & RegionInput,
  GetCapabilityResponse,
  GetCapabilityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4352, __c136, 0) as any as S.Schema<GetCapabilityRequest>,
  output: __S(4355, __c136, 3) as any as S.Schema<GetCapabilityResponse>,
  errors: [
    AccessDeniedException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCapability",
  telemetry: TELEMETRY,
  span: "GetCapability",
}));

export type GetCompatibleVersionsError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Returns a map of OpenSearch or Elasticsearch versions and the versions you can upgrade
 * them to.
 */
export const getCompatibleVersions: API.OperationMethod<
  GetCompatibleVersionsRequest & RegionInput,
  GetCompatibleVersionsResponse,
  GetCompatibleVersionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4416, __c138, 0) as any as S.Schema<GetCompatibleVersionsRequest>,
  output: __S(4419, __c138, 3) as any as S.Schema<GetCompatibleVersionsResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCompatibleVersions",
  telemetry: TELEMETRY,
  span: "GetCompatibleVersions",
}));

export type GetDataSourceError =
  | BaseException
  | DependencyFailureException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a direct query data source.
 */
export const getDataSource: API.OperationMethod<
  GetDataSourceRequest & RegionInput,
  GetDataSourceResponse,
  GetDataSourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4448, __c139, 0) as any as S.Schema<GetDataSourceRequest>,
  output: __S(4449, __c139, 1) as any as S.Schema<GetDataSourceResponse>,
  errors: [
    BaseException,
    DependencyFailureException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDataSource",
  telemetry: TELEMETRY,
  span: "GetDataSource",
}));

export type GetDefaultApplicationSettingError =
  | AccessDeniedException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Gets the ARN of the current default application.
 *
 * If the default application isn't set, the operation returns a resource not found
 * error.
 */
export const getDefaultApplicationSetting: API.OperationMethod<
  GetDefaultApplicationSettingRequest & RegionInput,
  GetDefaultApplicationSettingResponse,
  GetDefaultApplicationSettingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4480, __c140, 0) as any as S.Schema<GetDefaultApplicationSettingRequest>,
  output: __S(4512, __c141, 0) as any as S.Schema<GetDefaultApplicationSettingResponse>,
  errors: [
    AccessDeniedException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDefaultApplicationSetting",
  telemetry: TELEMETRY,
  span: "GetDefaultApplicationSetting",
}));

export type GetDirectQueryDataSourceError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Returns detailed configuration information for a specific direct query data source in
 * Amazon OpenSearch Service.
 */
export const getDirectQueryDataSource: API.OperationMethod<
  GetDirectQueryDataSourceRequest & RegionInput,
  GetDirectQueryDataSourceResponse,
  GetDirectQueryDataSourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4544, __c142, 0) as any as S.Schema<GetDirectQueryDataSourceRequest>,
  output: __S(4545, __c142, 1) as any as S.Schema<GetDirectQueryDataSourceResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDirectQueryDataSource",
  telemetry: TELEMETRY,
  span: "GetDirectQueryDataSource",
}));

export type GetDomainMaintenanceStatusError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * The status of the maintenance action.
 */
export const getDomainMaintenanceStatus: API.OperationMethod<
  GetDomainMaintenanceStatusRequest & RegionInput,
  GetDomainMaintenanceStatusResponse,
  GetDomainMaintenanceStatusError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4576, __c143, 0) as any as S.Schema<GetDomainMaintenanceStatusRequest>,
  output: __S(4577, __c143, 1) as any as S.Schema<GetDomainMaintenanceStatusResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDomainMaintenanceStatus",
  telemetry: TELEMETRY,
  span: "GetDomainMaintenanceStatus",
}));

export type GetIndexError =
  | AccessDeniedException
  | DependencyFailureException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about an OpenSearch index including its schema and semantic enrichment configuration. Use this operation to view the current index structure and semantic search settings.
 */
export const getIndex: API.OperationMethod<
  GetIndexRequest & RegionInput,
  GetIndexResponse,
  GetIndexError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4608, __c144, 0) as any as S.Schema<GetIndexRequest>,
  output: __S(4609, __c144, 1) as any as S.Schema<GetIndexResponse>,
  errors: [
    AccessDeniedException,
    DependencyFailureException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetIndex",
  telemetry: TELEMETRY,
  span: "GetIndex",
}));

export type GetIngestionJobError =
  | AccessDeniedException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about an ingestion job, including its configuration, status, and
 * processing state.
 */
export const getIngestionJob: API.OperationMethod<
  GetIngestionJobRequest & RegionInput,
  GetIngestionJobResponse,
  GetIngestionJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4640, __c145, 0) as any as S.Schema<GetIngestionJobRequest>,
  output: __S(2563, __c80, 3) as any as S.Schema<GetIngestionJobResponse>,
  errors: [
    AccessDeniedException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetIngestionJob",
  telemetry: TELEMETRY,
  span: "GetIngestionJob",
}));

export type GetIngestionStreamError =
  | AccessDeniedException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about an ingestion stream, including its configuration, status,
 * and processing state.
 */
export const getIngestionStream: API.OperationMethod<
  GetIngestionStreamRequest & RegionInput,
  GetIngestionStreamResponse,
  GetIngestionStreamError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4672, __c146, 0) as any as S.Schema<GetIngestionStreamRequest>,
  output: __S(2629, __c82, 5) as any as S.Schema<GetIngestionStreamResponse>,
  errors: [
    AccessDeniedException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetIngestionStream",
  telemetry: TELEMETRY,
  span: "GetIngestionStream",
}));

export type GetMigrationError =
  | AccessDeniedException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the current status and progress of a migration job, including the number of exported and imported objects and error details if the migration failed.
 */
export const getMigration: API.OperationMethod<
  GetMigrationRequest & RegionInput,
  GetMigrationResponse,
  GetMigrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4704, __c147, 0) as any as S.Schema<GetMigrationRequest>,
  output: __S(4705, __c147, 1) as any as S.Schema<GetMigrationResponse>,
  errors: [
    AccessDeniedException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetMigration",
  telemetry: TELEMETRY,
  span: "GetMigration",
}));

export type GetPackageVersionHistoryError =
  | AccessDeniedException
  | BaseException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of Amazon OpenSearch Service package versions, along with their creation
 * time, commit message, and plugin properties (if the package is a zip plugin package). For more
 * information, see Custom packages for Amazon
 * OpenSearch Service.
 */
export const getPackageVersionHistory: API.PaginatedOperationMethod<
  GetPackageVersionHistoryRequest & RegionInput,
  GetPackageVersionHistoryResponse,
  GetPackageVersionHistoryError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4800, __c150, 0) as any as S.Schema<GetPackageVersionHistoryRequest>,
  output: __S(4803, __c150, 3) as any as S.Schema<GetPackageVersionHistoryResponse>,
  errors: [
    AccessDeniedException,
    BaseException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPackageVersionHistory",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetPackageVersionHistory",
})) as any;

export type GetUpgradeHistoryError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the complete history of the last 10 upgrades performed on an Amazon OpenSearch
 * Service domain.
 */
export const getUpgradeHistory: API.PaginatedOperationMethod<
  GetUpgradeHistoryRequest & RegionInput,
  GetUpgradeHistoryResponse,
  GetUpgradeHistoryError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4832, __c151, 0) as any as S.Schema<GetUpgradeHistoryRequest>,
  output: __S(4837, __c151, 5) as any as S.Schema<GetUpgradeHistoryResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetUpgradeHistory",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetUpgradeHistory",
})) as any;

export type GetUpgradeStatusError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Returns the most recent status of the last upgrade or upgrade eligibility check performed on
 * an Amazon OpenSearch Service domain.
 */
export const getUpgradeStatus: API.OperationMethod<
  GetUpgradeStatusRequest & RegionInput,
  GetUpgradeStatusResponse,
  GetUpgradeStatusError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4864, __c152, 0) as any as S.Schema<GetUpgradeStatusRequest>,
  output: __S(4865, __c152, 1) as any as S.Schema<GetUpgradeStatusResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetUpgradeStatus",
  telemetry: TELEMETRY,
  span: "GetUpgradeStatus",
}));

export type InsightFeedbackError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | LimitExceededException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Submits feedback for an existing insight in an Amazon OpenSearch Service domain.
 * Allows users to provide a thumbs up or thumbs down rating and optional text feedback
 * for a specific insight.
 */
export const insightFeedback: API.OperationMethod<
  InsightFeedbackRequest & RegionInput,
  InsightFeedbackResponse,
  InsightFeedbackError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4897, __c153, 1) as any as S.Schema<InsightFeedbackRequest>,
  output: __S(4898, __c153, 2) as any as S.Schema<InsightFeedbackResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    LimitExceededException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "InsightFeedback",
  telemetry: TELEMETRY,
  span: "InsightFeedback",
}));

export type ListApplicationsError =
  | AccessDeniedException
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists all OpenSearch applications under your account.
 */
export const listApplications: API.PaginatedOperationMethod<
  ListApplicationsRequest & RegionInput,
  ListApplicationsResponse,
  ListApplicationsError,
  Credentials | HttpClient.HttpClient,
  ApplicationSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4929, __c154, 1) as any as S.Schema<ListApplicationsRequest>,
  output: __S(4932, __c154, 4) as any as S.Schema<ListApplicationsResponse>,
  errors: [
    AccessDeniedException,
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListApplications",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "ApplicationSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListApplications",
})) as any;

export type ListDataSourceAttachmentsError =
  | AccessDeniedException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Returns a paginated list of all data source attachments for an OpenSearch application, including attachments in all states (`PENDING`, `ATTACHED`, and `FAILED`).
 */
export const listDataSourceAttachments: API.OperationMethod<
  ListDataSourceAttachmentsRequest & RegionInput,
  ListDataSourceAttachmentsResponse,
  ListDataSourceAttachmentsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4960, __c155, 0) as any as S.Schema<ListDataSourceAttachmentsRequest>,
  output: __S(4963, __c155, 3) as any as S.Schema<ListDataSourceAttachmentsResponse>,
  errors: [
    AccessDeniedException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDataSourceAttachments",
  telemetry: TELEMETRY,
  span: "ListDataSourceAttachments",
}));

export type ListDataSourcesError =
  | BaseException
  | DependencyFailureException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists direct-query data sources for a specific domain. For more information, see For
 * more information, see Working with
 * Amazon OpenSearch Service direct queries with Amazon S3.
 */
export const listDataSources: API.OperationMethod<
  ListDataSourcesRequest & RegionInput,
  ListDataSourcesResponse,
  ListDataSourcesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4992, __c156, 0) as any as S.Schema<ListDataSourcesRequest>,
  output: __S(4995, __c156, 3) as any as S.Schema<ListDataSourcesResponse>,
  errors: [
    BaseException,
    DependencyFailureException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDataSources",
  telemetry: TELEMETRY,
  span: "ListDataSources",
}));

export type ListDirectQueryDataSourcesError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists an inventory of all the direct query data sources that you have configured
 * within Amazon OpenSearch Service.
 */
export const listDirectQueryDataSources: API.OperationMethod<
  ListDirectQueryDataSourcesRequest & RegionInput,
  ListDirectQueryDataSourcesResponse,
  ListDirectQueryDataSourcesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5024, __c157, 0) as any as S.Schema<ListDirectQueryDataSourcesRequest>,
  output: __S(5027, __c157, 3) as any as S.Schema<ListDirectQueryDataSourcesResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDirectQueryDataSources",
  telemetry: TELEMETRY,
  span: "ListDirectQueryDataSources",
}));

export type ListDomainMaintenancesError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * A list of maintenance actions for the domain.
 */
export const listDomainMaintenances: API.PaginatedOperationMethod<
  ListDomainMaintenancesRequest & RegionInput,
  ListDomainMaintenancesResponse,
  ListDomainMaintenancesError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5056, __c158, 0) as any as S.Schema<ListDomainMaintenancesRequest>,
  output: __S(5059, __c158, 3) as any as S.Schema<ListDomainMaintenancesResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDomainMaintenances",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDomainMaintenances",
})) as any;

export type ListDomainNamesError = BaseException | ValidationException | CommonErrors;
/**
 * Returns the names of all Amazon OpenSearch Service domains owned by the current user
 * in the active Region.
 */
export const listDomainNames: API.OperationMethod<
  ListDomainNamesRequest & RegionInput,
  ListDomainNamesResponse,
  ListDomainNamesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5088, __c159, 0) as any as S.Schema<ListDomainNamesRequest>,
  output: __S(5091, __c159, 3) as any as S.Schema<ListDomainNamesResponse>,
  errors: [BaseException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDomainNames",
  telemetry: TELEMETRY,
  span: "ListDomainNames",
}));

export type ListDomainsForPackageError =
  | AccessDeniedException
  | BaseException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists all Amazon OpenSearch Service domains associated with a given package. For more
 * information, see Custom packages
 * for Amazon OpenSearch Service.
 */
export const listDomainsForPackage: API.PaginatedOperationMethod<
  ListDomainsForPackageRequest & RegionInput,
  ListDomainsForPackageResponse,
  ListDomainsForPackageError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5120, __c160, 0) as any as S.Schema<ListDomainsForPackageRequest>,
  output: __S(5152, __c161, 0) as any as S.Schema<ListDomainsForPackageResponse>,
  errors: [
    AccessDeniedException,
    BaseException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDomainsForPackage",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDomainsForPackage",
})) as any;

export type ListIngestionJobsError =
  | AccessDeniedException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of ingestion jobs in a domain.
 */
export const listIngestionJobs: API.PaginatedOperationMethod<
  ListIngestionJobsRequest & RegionInput,
  ListIngestionJobsResponse,
  ListIngestionJobsError,
  Credentials | HttpClient.HttpClient,
  IngestionJobSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5184, __c162, 0) as any as S.Schema<ListIngestionJobsRequest>,
  output: __S(5187, __c162, 3) as any as S.Schema<ListIngestionJobsResponse>,
  errors: [
    AccessDeniedException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListIngestionJobs",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "IngestionJobSummaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListIngestionJobs",
})) as any;

export type ListIngestionStreamsError =
  | AccessDeniedException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of ingestion streams in a domain.
 */
export const listIngestionStreams: API.PaginatedOperationMethod<
  ListIngestionStreamsRequest & RegionInput,
  ListIngestionStreamsResponse,
  ListIngestionStreamsError,
  Credentials | HttpClient.HttpClient,
  IngestionStreamSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5216, __c163, 0) as any as S.Schema<ListIngestionStreamsRequest>,
  output: __S(5219, __c163, 3) as any as S.Schema<ListIngestionStreamsResponse>,
  errors: [
    AccessDeniedException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListIngestionStreams",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "IngestionStreamSummaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListIngestionStreams",
})) as any;

export type ListInsightsError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | LimitExceededException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists insights for an Amazon OpenSearch Service domain or Amazon Web Services account.
 * Returns a paginated list of insights based on the specified entity, filters, time range,
 * and sort order.
 */
export const listInsights: API.OperationMethod<
  ListInsightsRequest & RegionInput,
  ListInsightsResponse,
  ListInsightsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5249, __c164, 1) as any as S.Schema<ListInsightsRequest>,
  output: __S(5252, __c164, 4) as any as S.Schema<ListInsightsResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    LimitExceededException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListInsights",
  telemetry: TELEMETRY,
  span: "ListInsights",
}));

export type ListInstanceTypeDetailsError =
  | BaseException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists all instance types and available features for a given OpenSearch or
 * Elasticsearch version.
 */
export const listInstanceTypeDetails: API.PaginatedOperationMethod<
  ListInstanceTypeDetailsRequest & RegionInput,
  ListInstanceTypeDetailsResponse,
  ListInstanceTypeDetailsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5280, __c165, 0) as any as S.Schema<ListInstanceTypeDetailsRequest>,
  output: __S(5283, __c165, 3) as any as S.Schema<ListInstanceTypeDetailsResponse>,
  errors: [BaseException, InternalException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListInstanceTypeDetails",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListInstanceTypeDetails",
})) as any;

export type ListMigrationsError =
  | AccessDeniedException
  | DisabledOperationException
  | InternalException
  | ValidationException
  | CommonErrors;
/**
 * Lists migration jobs for an Amazon OpenSearch Service application. You can filter results by migration status. Use pagination to ensure that the operation returns quickly and successfully.
 */
export const listMigrations: API.OperationMethod<
  ListMigrationsRequest & RegionInput,
  ListMigrationsResponse,
  ListMigrationsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5312, __c166, 0) as any as S.Schema<ListMigrationsRequest>,
  output: __S(5315, __c166, 3) as any as S.Schema<ListMigrationsResponse>,
  errors: [
    AccessDeniedException,
    DisabledOperationException,
    InternalException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListMigrations",
  telemetry: TELEMETRY,
  span: "ListMigrations",
}));

export type ListPackagesForDomainError =
  | AccessDeniedException
  | BaseException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists all packages associated with an Amazon OpenSearch Service domain. For more
 * information, see Custom packages
 * for Amazon OpenSearch Service.
 */
export const listPackagesForDomain: API.PaginatedOperationMethod<
  ListPackagesForDomainRequest & RegionInput,
  ListPackagesForDomainResponse,
  ListPackagesForDomainError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5344, __c167, 0) as any as S.Schema<ListPackagesForDomainRequest>,
  output: __S(5152, __c161, 0) as any as S.Schema<ListPackagesForDomainResponse>,
  errors: [
    AccessDeniedException,
    BaseException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPackagesForDomain",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPackagesForDomain",
})) as any;

export type ListScheduledActionsError =
  | BaseException
  | InternalException
  | InvalidPaginationTokenException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of configuration changes that are scheduled for a domain. These
 * changes can be service
 * software updates or blue/green Auto-Tune enhancements.
 */
export const listScheduledActions: API.PaginatedOperationMethod<
  ListScheduledActionsRequest & RegionInput,
  ListScheduledActionsResponse,
  ListScheduledActionsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5376, __c168, 0) as any as S.Schema<ListScheduledActionsRequest>,
  output: __S(5378, __c168, 2) as any as S.Schema<ListScheduledActionsResponse>,
  errors: [
    BaseException,
    InternalException,
    InvalidPaginationTokenException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListScheduledActions",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListScheduledActions",
})) as any;

export type ListTagsError =
  | BaseException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Returns all resource tags for an Amazon OpenSearch Service domain, data source, or
 * application. For more information, see Tagging Amazon OpenSearch Service resources.
 */
export const listTags: API.OperationMethod<
  ListTagsRequest & RegionInput,
  ListTagsResponse,
  ListTagsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5440, __c170, 0) as any as S.Schema<ListTagsRequest>,
  output: __S(5441, __c170, 1) as any as S.Schema<ListTagsResponse>,
  errors: [BaseException, InternalException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTags",
  telemetry: TELEMETRY,
  span: "ListTags",
}));

export type ListVersionsError =
  | BaseException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists all versions of OpenSearch and Elasticsearch that Amazon OpenSearch Service
 * supports.
 */
export const listVersions: API.PaginatedOperationMethod<
  ListVersionsRequest & RegionInput,
  ListVersionsResponse,
  ListVersionsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5472, __c171, 0) as any as S.Schema<ListVersionsRequest>,
  output: __S(5473, __c171, 1) as any as S.Schema<ListVersionsResponse>,
  errors: [BaseException, InternalException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListVersions",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListVersions",
})) as any;

export type ListVpcEndpointAccessError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Retrieves information about each Amazon Web Services principal that is allowed to
 * access a given Amazon OpenSearch Service domain through the use of an interface VPC
 * endpoint.
 */
export const listVpcEndpointAccess: API.OperationMethod<
  ListVpcEndpointAccessRequest & RegionInput,
  ListVpcEndpointAccessResponse,
  ListVpcEndpointAccessError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<ListVpcEndpointAccessRequest>,
  output: __S(2, __c0, 2) as any as S.Schema<ListVpcEndpointAccessResponse>,
  errors: [BaseException, DisabledOperationException, InternalException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListVpcEndpointAccess",
  telemetry: TELEMETRY,
  span: "ListVpcEndpointAccess",
}));

export type ListVpcEndpointsError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | CommonErrors;
/**
 * Retrieves all Amazon OpenSearch Service-managed VPC endpoints in the current Amazon Web Services account and Region.
 */
export const listVpcEndpoints: API.OperationMethod<
  ListVpcEndpointsRequest & RegionInput,
  ListVpcEndpointsResponse,
  ListVpcEndpointsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c1, 0) as any as S.Schema<ListVpcEndpointsRequest>,
  output: __S(65, __c2, 1) as any as S.Schema<ListVpcEndpointsResponse>,
  errors: [BaseException, DisabledOperationException, InternalException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListVpcEndpoints",
  telemetry: TELEMETRY,
  span: "ListVpcEndpoints",
}));

export type ListVpcEndpointsForDomainError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Retrieves all Amazon OpenSearch Service-managed VPC endpoints associated with a
 * particular domain.
 */
export const listVpcEndpointsForDomain: API.OperationMethod<
  ListVpcEndpointsForDomainRequest & RegionInput,
  ListVpcEndpointsForDomainResponse,
  ListVpcEndpointsForDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c3, 0) as any as S.Schema<ListVpcEndpointsForDomainRequest>,
  output: __S(65, __c2, 1) as any as S.Schema<ListVpcEndpointsForDomainResponse>,
  errors: [BaseException, DisabledOperationException, InternalException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListVpcEndpointsForDomain",
  telemetry: TELEMETRY,
  span: "ListVpcEndpointsForDomain",
}));

export type PurchaseReservedInstanceOfferingError =
  | DisabledOperationException
  | InternalException
  | LimitExceededException
  | ResourceAlreadyExistsException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Allows you to purchase Amazon OpenSearch Service Reserved Instances.
 */
export const purchaseReservedInstanceOffering: API.OperationMethod<
  PurchaseReservedInstanceOfferingRequest & RegionInput,
  PurchaseReservedInstanceOfferingResponse,
  PurchaseReservedInstanceOfferingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c4, 0) as any as S.Schema<PurchaseReservedInstanceOfferingRequest>,
  output: __S(129, __c4, 1) as any as S.Schema<PurchaseReservedInstanceOfferingResponse>,
  errors: [
    DisabledOperationException,
    InternalException,
    LimitExceededException,
    ResourceAlreadyExistsException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PurchaseReservedInstanceOffering",
  telemetry: TELEMETRY,
  span: "PurchaseReservedInstanceOffering",
}));

export type PutDefaultApplicationSettingError =
  | AccessDeniedException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Sets the default application to the application with the specified ARN.
 *
 * To remove the default application, use the `GetDefaultApplicationSetting`
 * operation to get the current default and then call the
 * `PutDefaultApplicationSetting` with the current applications ARN and the
 * `setAsDefault` parameter set to `false`.
 */
export const putDefaultApplicationSetting: API.OperationMethod<
  PutDefaultApplicationSettingRequest & RegionInput,
  PutDefaultApplicationSettingResponse,
  PutDefaultApplicationSettingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c5, 0) as any as S.Schema<PutDefaultApplicationSettingRequest>,
  output: __S(4512, __c141, 0) as any as S.Schema<PutDefaultApplicationSettingResponse>,
  errors: [
    AccessDeniedException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutDefaultApplicationSetting",
  telemetry: TELEMETRY,
  span: "PutDefaultApplicationSetting",
}));

export type RegisterCapabilityError =
  | AccessDeniedException
  | ConflictException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | CommonErrors;
/**
 * Registers a capability for an OpenSearch UI application. Use this operation to enable specific capabilities, such as AI features, for a given application. The capability configuration defines the type and settings of the capability to register. For more information about the AI features, see Agentic AI for OpenSearch UI.
 */
export const registerCapability: API.OperationMethod<
  RegisterCapabilityRequest & RegionInput,
  RegisterCapabilityResponse,
  RegisterCapabilityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c6, 0) as any as S.Schema<RegisterCapabilityRequest>,
  output: __S(193, __c6, 1) as any as S.Schema<RegisterCapabilityResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RegisterCapability",
  telemetry: TELEMETRY,
  span: "RegisterCapability",
}));

export type RejectInboundConnectionError =
  | DisabledOperationException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Allows the remote Amazon OpenSearch Service domain owner to reject an inbound
 * cross-cluster connection request.
 */
export const rejectInboundConnection: API.OperationMethod<
  RejectInboundConnectionRequest & RegionInput,
  RejectInboundConnectionResponse,
  RejectInboundConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c7, 0) as any as S.Schema<RejectInboundConnectionRequest>,
  output: __S(992, __c31, 0) as any as S.Schema<RejectInboundConnectionResponse>,
  errors: [DisabledOperationException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RejectInboundConnection",
  telemetry: TELEMETRY,
  span: "RejectInboundConnection",
}));

export type RemoveReplicationPeerError =
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Stops replicating a domain to its peer. Replication ends for both domains, and each domain
 * keeps the data it holds at that point. Neither domain is deleted.
 */
export const removeReplicationPeer: API.OperationMethod<
  RemoveReplicationPeerRequest & RegionInput,
  RemoveReplicationPeerResponse,
  RemoveReplicationPeerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(256, __c8, 0) as any as S.Schema<RemoveReplicationPeerRequest>,
  output: __S(1344, __c42, 0) as any as S.Schema<RemoveReplicationPeerResponse>,
  errors: [
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveReplicationPeer",
  telemetry: TELEMETRY,
  span: "RemoveReplicationPeer",
}));

export type RemoveTagsError =
  | BaseException
  | InternalException
  | ValidationException
  | CommonErrors;
/**
 * Removes the specified set of tags from an Amazon OpenSearch Service domain, data
 * source, or application. For more information, see Tagging Amazon OpenSearch Service resources.
 */
export const removeTags: API.OperationMethod<
  RemoveTagsRequest & RegionInput,
  RemoveTagsResponse,
  RemoveTagsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(288, __c9, 0) as any as S.Schema<RemoveTagsRequest>,
  output: __S(1408, __c44, 0) as any as S.Schema<RemoveTagsResponse>,
  errors: [BaseException, InternalException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveTags",
  telemetry: TELEMETRY,
  span: "RemoveTags",
}));

export type RevokeVpcEndpointAccessError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Revokes access to an Amazon OpenSearch Service domain that was provided through an
 * interface VPC endpoint.
 */
export const revokeVpcEndpointAccess: API.OperationMethod<
  RevokeVpcEndpointAccessRequest & RegionInput,
  RevokeVpcEndpointAccessResponse,
  RevokeVpcEndpointAccessError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(320, __c10, 0) as any as S.Schema<RevokeVpcEndpointAccessRequest>,
  output: __S(1408, __c44, 0) as any as S.Schema<RevokeVpcEndpointAccessResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RevokeVpcEndpointAccess",
  telemetry: TELEMETRY,
  span: "RevokeVpcEndpointAccess",
}));

export type RollbackServiceSoftwareUpdateError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Rolls back a service software update for a domain to the previous version. For more
 * information, see Service
 * software updates in Amazon OpenSearch Service.
 */
export const rollbackServiceSoftwareUpdate: API.OperationMethod<
  RollbackServiceSoftwareUpdateRequest & RegionInput,
  RollbackServiceSoftwareUpdateResponse,
  RollbackServiceSoftwareUpdateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c11, 0) as any as S.Schema<RollbackServiceSoftwareUpdateRequest>,
  output: __S(354, __c11, 2) as any as S.Schema<RollbackServiceSoftwareUpdateResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RollbackServiceSoftwareUpdate",
  telemetry: TELEMETRY,
  span: "RollbackServiceSoftwareUpdate",
}));

export type StartDomainMaintenanceError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Starts the node maintenance process on the data node. These processes can include a
 * node reboot, an Opensearch or Elasticsearch process restart, or a Dashboard or Kibana
 * restart.
 */
export const startDomainMaintenance: API.OperationMethod<
  StartDomainMaintenanceRequest & RegionInput,
  StartDomainMaintenanceResponse,
  StartDomainMaintenanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(384, __c12, 0) as any as S.Schema<StartDomainMaintenanceRequest>,
  output: __S(385, __c12, 1) as any as S.Schema<StartDomainMaintenanceResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartDomainMaintenance",
  telemetry: TELEMETRY,
  span: "StartDomainMaintenance",
}));

export type StartMigrationError =
  | AccessDeniedException
  | ConflictException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Initiates a migration job to migrate saved objects from a data source to an Amazon OpenSearch Service application workspace. Saved objects include dashboards, visualizations, index patterns, and searches. You can specify export filters to control the scope of the migration and a conflict resolution strategy for handling existing objects in the target workspace.
 */
export const startMigration: API.OperationMethod<
  StartMigrationRequest & RegionInput,
  StartMigrationResponse,
  StartMigrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(421, __c13, 5) as any as S.Schema<StartMigrationRequest>,
  output: __S(422, __c13, 6) as any as S.Schema<StartMigrationResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartMigration",
  telemetry: TELEMETRY,
  span: "StartMigration",
}));

export type StartServiceSoftwareUpdateError =
  | BaseException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Schedules a service software update for an Amazon OpenSearch Service domain. For more
 * information, see Service
 * software updates in Amazon OpenSearch Service.
 */
export const startServiceSoftwareUpdate: API.OperationMethod<
  StartServiceSoftwareUpdateRequest & RegionInput,
  StartServiceSoftwareUpdateResponse,
  StartServiceSoftwareUpdateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c14, 0) as any as S.Schema<StartServiceSoftwareUpdateRequest>,
  output: __S(1920, __c60, 0) as any as S.Schema<StartServiceSoftwareUpdateResponse>,
  errors: [BaseException, InternalException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartServiceSoftwareUpdate",
  telemetry: TELEMETRY,
  span: "StartServiceSoftwareUpdate",
}));

export type SwitchoverReplicationError =
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Promotes a secondary domain to primary, coordinating with the current primary so that no
 * writes are lost. Use this operation for planned role changes, such as testing your recovery
 * procedure or moving write traffic to another Region.
 *
 * Call this operation in the Region of the domain you want to promote. If the current primary
 * is unreachable, use the `FailoverReplication` operation
 * instead.
 */
export const switchoverReplication: API.OperationMethod<
  SwitchoverReplicationRequest & RegionInput,
  SwitchoverReplicationResponse,
  SwitchoverReplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c15, 0) as any as S.Schema<SwitchoverReplicationRequest>,
  output: __S(1344, __c42, 0) as any as S.Schema<SwitchoverReplicationResponse>,
  errors: [
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SwitchoverReplication",
  telemetry: TELEMETRY,
  span: "SwitchoverReplication",
}));

export type UpdateApplicationError =
  | AccessDeniedException
  | BaseException
  | ConflictException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates the configuration and settings of an existing OpenSearch application.
 */
export const updateApplication: API.OperationMethod<
  UpdateApplicationRequest & RegionInput,
  UpdateApplicationResponse,
  UpdateApplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c16, 0) as any as S.Schema<UpdateApplicationRequest>,
  output: __S(513, __c16, 1) as any as S.Schema<UpdateApplicationResponse>,
  errors: [
    AccessDeniedException,
    BaseException,
    ConflictException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateApplication",
  telemetry: TELEMETRY,
  span: "UpdateApplication",
}));

export type UpdateCloneError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Manages a cloned blue/green upgrade that is in progress on a domain. Use it to shift a percentage of search traffic to the cloned cluster, to cut over to the cloned cluster or back to the primary cluster, or to change the retention period. Specify exactly one of `TrafficSplitOptions`, `CutoverOptions`, or `RetentionOptions` in each request.
 */
export const updateClone: API.OperationMethod<
  UpdateCloneRequest & RegionInput,
  UpdateCloneResponse,
  UpdateCloneError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(546, __c17, 2) as any as S.Schema<UpdateCloneRequest>,
  output: __S(549, __c17, 5) as any as S.Schema<UpdateCloneResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateClone",
  telemetry: TELEMETRY,
  span: "UpdateClone",
}));

export type UpdateDataSourceError =
  | BaseException
  | DependencyFailureException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates a direct-query data source. For more information, see Working
 * with Amazon OpenSearch Service data source integrations with Amazon
 * S3.
 */
export const updateDataSource: API.OperationMethod<
  UpdateDataSourceRequest & RegionInput,
  UpdateDataSourceResponse,
  UpdateDataSourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c19, 0) as any as S.Schema<UpdateDataSourceRequest>,
  output: __S(1088, __c34, 0) as any as S.Schema<UpdateDataSourceResponse>,
  errors: [
    BaseException,
    DependencyFailureException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateDataSource",
  telemetry: TELEMETRY,
  span: "UpdateDataSource",
}));

export type UpdateDirectQueryDataSourceError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | LimitExceededException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates the configuration or properties of an existing direct query data source in
 * Amazon OpenSearch Service.
 */
export const updateDirectQueryDataSource: API.OperationMethod<
  UpdateDirectQueryDataSourceRequest & RegionInput,
  UpdateDirectQueryDataSourceResponse,
  UpdateDirectQueryDataSourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(640, __c20, 0) as any as S.Schema<UpdateDirectQueryDataSourceRequest>,
  output: __S(1184, __c37, 0) as any as S.Schema<UpdateDirectQueryDataSourceResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    LimitExceededException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateDirectQueryDataSource",
  telemetry: TELEMETRY,
  span: "UpdateDirectQueryDataSource",
}));

export type UpdateDomainConfigError =
  | BaseException
  | InternalException
  | InvalidTypeException
  | LimitExceededException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Modifies the cluster configuration of the specified Amazon OpenSearch Service
 * domain.
 */
export const updateDomainConfig: API.OperationMethod<
  UpdateDomainConfigRequest & RegionInput,
  UpdateDomainConfigResponse,
  UpdateDomainConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(672, __c21, 0) as any as S.Schema<UpdateDomainConfigRequest>,
  output: __S(673, __c21, 1) as any as S.Schema<UpdateDomainConfigResponse>,
  errors: [
    BaseException,
    InternalException,
    InvalidTypeException,
    LimitExceededException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateDomainConfig",
  telemetry: TELEMETRY,
  span: "UpdateDomainConfig",
}));

export type UpdateIndexError =
  | AccessDeniedException
  | DependencyFailureException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing OpenSearch index schema and semantic enrichment configuration. This operation allows modification of field mappings and semantic search settings for text fields. Changes to semantic enrichment configuration will apply to newly ingested documents.
 */
export const updateIndex: API.OperationMethod<
  UpdateIndexRequest & RegionInput,
  UpdateIndexResponse,
  UpdateIndexError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(736, __c23, 0) as any as S.Schema<UpdateIndexRequest>,
  output: __S(2464, __c77, 0) as any as S.Schema<UpdateIndexResponse>,
  errors: [
    AccessDeniedException,
    DependencyFailureException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateIndex",
  telemetry: TELEMETRY,
  span: "UpdateIndex",
}));

export type UpdatePackageError =
  | AccessDeniedException
  | BaseException
  | InternalException
  | LimitExceededException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates a package for use with Amazon OpenSearch Service domains. For more
 * information, see Custom packages
 * for Amazon OpenSearch Service.
 */
export const updatePackage: API.OperationMethod<
  UpdatePackageRequest & RegionInput,
  UpdatePackageResponse,
  UpdatePackageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(768, __c24, 0) as any as S.Schema<UpdatePackageRequest>,
  output: __S(2784, __c87, 0) as any as S.Schema<UpdatePackageResponse>,
  errors: [
    AccessDeniedException,
    BaseException,
    InternalException,
    LimitExceededException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdatePackage",
  telemetry: TELEMETRY,
  span: "UpdatePackage",
}));

export type UpdatePackageScopeError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates the scope of a package. Scope of the package defines users who can view and
 * associate a package.
 */
export const updatePackageScope: API.OperationMethod<
  UpdatePackageScopeRequest & RegionInput,
  UpdatePackageScopeResponse,
  UpdatePackageScopeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c25, 0) as any as S.Schema<UpdatePackageScopeRequest>,
  output: __S(801, __c25, 1) as any as S.Schema<UpdatePackageScopeResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdatePackageScope",
  telemetry: TELEMETRY,
  span: "UpdatePackageScope",
}));

export type UpdateScheduledActionError =
  | BaseException
  | ConflictException
  | InternalException
  | LimitExceededException
  | ResourceNotFoundException
  | SlotNotAvailableException
  | ValidationException
  | CommonErrors;
/**
 * Reschedules a planned domain configuration change for a later time. This change can be
 * a scheduled service
 * software update or a blue/green Auto-Tune enhancement.
 */
export const updateScheduledAction: API.OperationMethod<
  UpdateScheduledActionRequest & RegionInput,
  UpdateScheduledActionResponse,
  UpdateScheduledActionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(832, __c26, 0) as any as S.Schema<UpdateScheduledActionRequest>,
  output: __S(833, __c26, 1) as any as S.Schema<UpdateScheduledActionResponse>,
  errors: [
    BaseException,
    ConflictException,
    InternalException,
    LimitExceededException,
    ResourceNotFoundException,
    SlotNotAvailableException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateScheduledAction",
  telemetry: TELEMETRY,
  span: "UpdateScheduledAction",
}));

export type UpdateVpcEndpointError =
  | BaseException
  | ConflictException
  | DisabledOperationException
  | InternalException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Modifies an Amazon OpenSearch Service-managed interface VPC endpoint.
 */
export const updateVpcEndpoint: API.OperationMethod<
  UpdateVpcEndpointRequest & RegionInput,
  UpdateVpcEndpointResponse,
  UpdateVpcEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(864, __c27, 0) as any as S.Schema<UpdateVpcEndpointRequest>,
  output: __S(2912, __c91, 0) as any as S.Schema<UpdateVpcEndpointResponse>,
  errors: [
    BaseException,
    ConflictException,
    DisabledOperationException,
    InternalException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateVpcEndpoint",
  telemetry: TELEMETRY,
  span: "UpdateVpcEndpoint",
}));

export type UpgradeDomainError =
  | BaseException
  | DisabledOperationException
  | InternalException
  | ResourceAlreadyExistsException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Allows you to either upgrade your Amazon OpenSearch Service domain or perform an
 * upgrade eligibility check to a compatible version of OpenSearch or Elasticsearch.
 */
export const upgradeDomain: API.OperationMethod<
  UpgradeDomainRequest & RegionInput,
  UpgradeDomainResponse,
  UpgradeDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(898, __c28, 2) as any as S.Schema<UpgradeDomainRequest>,
  output: __S(899, __c28, 3) as any as S.Schema<UpgradeDomainResponse>,
  errors: [
    BaseException,
    DisabledOperationException,
    InternalException,
    ResourceAlreadyExistsException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpgradeDomain",
  telemetry: TELEMETRY,
  span: "UpgradeDomain",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "GET",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/listVpcEndpointAccess",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListVpcEndpointAccessRequest" });
    case 1:
      return S.Array(__S(1760, __c55, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ AuthorizedPrincipalList: __S(1, __c0, 1), NextToken: S.String }).pipe(ns),
      ).annotate({ identifier: "ListVpcEndpointAccessResponse" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")) }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/vpcEndpoints" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListVpcEndpointsRequest" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(3328, __c104, 0));
    case 1:
      return S.suspend(() =>
        S.Struct({ VpcEndpointSummaryList: __S(64, __c2, 0), NextToken: S.String }).pipe(ns),
      ).annotate({ identifier: "ListVpcEndpointsResponse" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "GET",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/vpcEndpoints",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListVpcEndpointsForDomainRequest" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ReservedInstanceOfferingId: S.String,
          ReservationName: S.String,
          InstanceCount: S.optional(S.Number),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/purchaseReservedInstanceOffering",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PurchaseReservedInstanceOfferingRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ReservedInstanceId: S.optional(S.String),
          ReservationName: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "PurchaseReservedInstanceOfferingResponse" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ applicationArn: S.String, setAsDefault: S.Boolean }).pipe(
          T.all(
            ns,
            T.Http({ method: "PUT", uri: "/2021-01-01/opensearch/defaultApplicationSetting" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutDefaultApplicationSettingRequest" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          applicationId: S.String.pipe(T.HttpLabel("applicationId")),
          capabilityName: S.String,
          capabilityConfig: __S(4385, __c137, 1),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/application/{applicationId}/capability/register",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RegisterCapabilityRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          capabilityName: S.optional(S.String),
          applicationId: S.optional(S.String),
          status: S.optional(S.String),
          capabilityConfig: S.optional(__S(4385, __c137, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "RegisterCapabilityResponse" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ConnectionId: S.String.pipe(T.HttpLabel("ConnectionId")) }).pipe(
          T.all(
            ns,
            T.Http({
              method: "PUT",
              uri: "/2021-01-01/opensearch/cc/inboundConnection/{ConnectionId}/reject",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RejectInboundConnectionRequest" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          PeerDomainArn: S.String,
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/replication/removePeer",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RemoveReplicationPeerRequest" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ARN: S.String, TagKeys: __S(1248, __c39, 0) }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/tags-removal" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RemoveTagsRequest" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          Account: S.optional(S.String),
          Service: S.optional(S.String),
          ServiceOptions: S.optional(__S(1792, __c56, 0)),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/revokeVpcEndpointAccess",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RevokeVpcEndpointAccessRequest" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DomainName: S.String }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/serviceSoftwareUpdate/rollback",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RollbackServiceSoftwareUpdateRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CurrentVersion: S.optional(S.String),
          NewVersion: S.optional(S.String),
          RollbackAvailable: S.optional(S.Boolean),
          Description: S.optional(S.String),
        }),
      ).annotate({ identifier: "RollbackServiceSoftwareOptions" });
    case 2:
      return S.suspend(() =>
        S.Struct({ RollbackServiceSoftwareOptions: S.optional(__S(353, __c11, 1)) }).pipe(ns),
      ).annotate({ identifier: "RollbackServiceSoftwareUpdateResponse" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          Action: S.String,
          NodeId: S.optional(S.String),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/domainMaintenance",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartDomainMaintenanceRequest" });
    case 1:
      return S.suspend(() => S.Struct({ MaintenanceId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "StartDomainMaintenanceResponse",
      });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceId: S.optional(S.String),
          createWorkspace: S.optional(S.Boolean),
          name: S.optional(S.String),
          type: S.optional(S.String),
        }),
      ).annotate({ identifier: "MigrationWorkspace" });
    case 1:
      return S.suspend(() => S.Struct({ type: S.String, id: S.String })).annotate({
        identifier: "SavedObjectIdentifier",
      });
    case 2:
      return S.Array(__S(417, __c13, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          types: S.optional(__S(1248, __c39, 0)),
          objects: S.optional(__S(418, __c13, 2)),
          includeReferencesDeep: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "ExportOptions" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          source: __S(4768, __c149, 0),
          workspace: __S(416, __c13, 0),
          exportOptions: S.optional(__S(419, __c13, 3)),
          conflictResolution: S.optional(S.String),
        }),
      ).annotate({ identifier: "MigrationOptions" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          applicationId: S.String,
          migrationOptions: __S(420, __c13, 4),
          clientToken: S.optional(S.String),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/app-migrations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartMigrationRequest" });
    case 6:
      return S.suspend(() =>
        S.Struct({ migrationId: S.optional(S.String), status: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "StartMigrationResponse" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String,
          ScheduleAt: S.optional(S.String),
          DesiredStartTime: S.optional(S.Number),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/serviceSoftwareUpdate/start" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartServiceSoftwareUpdateRequest" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          PeerDomainArn: S.String,
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/replication/switchover",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "SwitchoverReplicationRequest" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String.pipe(T.HttpLabel("id")),
          dataSources: S.optional(__S(2081, __c65, 1)),
          appConfigs: S.optional(__S(2083, __c65, 3)),
          iamIdentityCenterOptions: S.optional(__S(2048, __c64, 0)),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "PUT", uri: "/2021-01-01/opensearch/application/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateApplicationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          name: S.optional(S.String),
          arn: S.optional(S.String),
          dataSources: S.optional(__S(2081, __c65, 1)),
          iamIdentityCenterOptions: S.optional(__S(2084, __c65, 4)),
          appConfigs: S.optional(__S(2083, __c65, 3)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          lastUpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }).pipe(ns),
      ).annotate({ identifier: "UpdateApplicationResponse" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Strategy: S.String, CloneReadTrafficPercent: S.Number }),
      ).annotate({ identifier: "TrafficSplitRequestOptions" });
    case 1:
      return S.suspend(() => S.Struct({ Target: S.String })).annotate({
        identifier: "CutoverRequestOptions",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          TrafficSplitOptions: S.optional(__S(544, __c17, 0)),
          CutoverOptions: S.optional(__S(545, __c17, 1)),
          RetentionOptions: S.optional(__S(576, __c18, 0)),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/domain/{DomainName}/clone" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateCloneRequest" });
    case 3:
      return S.suspend(() => S.Struct({ Target: S.String, Status: S.String })).annotate({
        identifier: "CutoverOptions",
      });
    case 4:
      return S.suspend(() =>
        S.Struct({ Current: __S(3520, __c110, 0), Target: __S(3520, __c110, 0), Status: S.String }),
      ).annotate({ identifier: "TrafficSplitOptions" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String,
          ChangeId: S.String,
          CutoverOptions: S.optional(__S(547, __c17, 3)),
          TrafficSplitOptions: S.optional(__S(548, __c17, 4)),
          RetentionOptions: S.optional(__S(576, __c18, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "UpdateCloneResponse" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ RetentionInHours: S.Number }),
        /*@__PURE__*/ S.Struct({ RetentionAction: S.String }),
      ]);
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          Name: S.String.pipe(T.HttpLabel("Name")),
          DataSourceType: __S(1121, __c35, 1),
          Description: S.optional(S.String),
          Status: S.optional(S.String),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "PUT",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/dataSource/{Name}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateDataSourceRequest" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DataSourceName: S.String.pipe(T.HttpLabel("DataSourceName")),
          DataSourceType: __S(1282, __c40, 2),
          Description: S.optional(S.String),
          OpenSearchArns: S.optional(__S(1248, __c39, 0)),
          DataSourceAccessPolicy: S.optional(S.String),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "PUT",
              uri: "/2021-01-01/opensearch/directQueryDataSource/{DataSourceName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateDirectQueryDataSourceRequest" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          ClusterConfig: S.optional(__S(2277, __c71, 5)),
          EBSOptions: S.optional(__S(2278, __c71, 6)),
          SnapshotOptions: S.optional(__S(2279, __c71, 7)),
          VPCOptions: S.optional(__S(2176, __c68, 0)),
          CognitoOptions: S.optional(__S(2280, __c71, 8)),
          AdvancedOptions: S.optional(__S(2336, __c73, 0)),
          AccessPolicies: S.optional(S.String),
          IPAddressType: S.optional(S.String),
          LogPublishingOptions: S.optional(__S(2284, __c71, 12)),
          CatalogOptions: S.optional(__S(2288, __c71, 16)),
          EncryptionAtRestOptions: S.optional(__S(2281, __c71, 9)),
          DomainEndpointOptions: S.optional(__S(2289, __c71, 17)),
          NodeToNodeEncryptionOptions: S.optional(__S(2282, __c71, 10)),
          AdvancedSecurityOptions: S.optional(__S(2146, __c67, 2)),
          IdentityCenterOptions: S.optional(__S(2147, __c67, 3)),
          AutoTuneOptions: S.optional(__S(3632, __c113, 16)),
          DryRun: S.optional(S.Boolean),
          DryRunMode: S.optional(S.String),
          OffPeakWindowOptions: S.optional(__S(2295, __c71, 23)),
          SoftwareUpdateOptions: S.optional(__S(2296, __c71, 24)),
          AIMLOptions: S.optional(__S(2149, __c67, 5)),
          DeploymentStrategyOptions: S.optional(__S(2297, __c71, 25)),
          AutomatedSnapshotPauseOptions: S.optional(__S(2150, __c67, 6)),
          UseCase: S.optional(S.String),
          EngineMode: S.optional(S.String),
          AcceptedWarnings: S.optional(__S(1248, __c39, 0)),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/domain/{DomainName}/config" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateDomainConfigRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DomainConfig: __S(3640, __c113, 24),
          DryRunResults: S.optional(__S(3809, __c119, 1)),
          DryRunProgressStatus: S.optional(__S(3808, __c119, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "UpdateDomainConfigResponse" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.Number);
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          IndexName: S.String.pipe(T.HttpLabel("IndexName")),
          IndexSchema: S.Any,
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "PUT",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/index/{IndexName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateIndexRequest" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PackageID: S.String,
          PackageSource: __S(2752, __c86, 0),
          PackageDescription: S.optional(S.String),
          CommitMessage: S.optional(S.String),
          PackageConfiguration: S.optional(__S(2848, __c89, 0)),
          PackageEncryptionOptions: S.optional(__S(2817, __c88, 1)),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/packages/update" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdatePackageRequest" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PackageID: S.String,
          Operation: S.String,
          PackageUserList: __S(1248, __c39, 0),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/packages/updateScope" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdatePackageScopeRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PackageID: S.optional(S.String),
          Operation: S.optional(S.String),
          PackageUserList: S.optional(__S(1248, __c39, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "UpdatePackageScopeResponse" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          ActionID: S.String,
          ActionType: S.String,
          ScheduleAt: S.String,
          DesiredStartTime: S.optional(S.Number),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "PUT",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/scheduledAction/update",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateScheduledActionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ScheduledAction: S.optional(__S(5408, __c169, 0)) }).pipe(ns),
      ).annotate({ identifier: "UpdateScheduledActionResponse" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ VpcEndpointId: S.String, VpcOptions: __S(2176, __c68, 0) }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/vpcEndpoints/update" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateVpcEndpointRequest" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RetentionOptions: S.optional(__S(576, __c18, 0)) }),
      ).annotate({ identifier: "ClonedBlueGreenOptions" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DeploymentStrategy: S.String,
          ClonedBlueGreenOptions: S.optional(__S(896, __c28, 0)),
        }),
      ).annotate({ identifier: "DeploymentStrategyOverrideOptions" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String,
          TargetVersion: S.String,
          PerformCheckOnly: S.optional(S.Boolean),
          AdvancedOptions: S.optional(__S(2336, __c73, 0)),
          DeploymentStrategyOptions: S.optional(__S(897, __c28, 1)),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/upgradeDomain" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpgradeDomainRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          UpgradeId: S.optional(S.String),
          DomainName: S.optional(S.String),
          TargetVersion: S.optional(S.String),
          PerformCheckOnly: S.optional(S.Boolean),
          AdvancedOptions: S.optional(__S(2336, __c73, 0)),
          DeploymentStrategyOptions: S.optional(__S(897, __c28, 1)),
          ChangeProgressDetails: S.optional(__S(2337, __c73, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "UpgradeDomainResponse" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ConnectionId: S.String.pipe(T.HttpLabel("ConnectionId")) }).pipe(
          T.all(
            ns,
            T.Http({
              method: "PUT",
              uri: "/2021-01-01/opensearch/cc/inboundConnection/{ConnectionId}/accept",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AcceptInboundConnectionRequest" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OwnerId: S.optional(S.String),
          DomainName: S.String,
          Region: S.optional(S.String),
        }),
      ).annotate({ identifier: "AWSDomainInformation" });
    case 1:
      return S.suspend(() =>
        S.Struct({ AWSDomainInformation: S.optional(__S(960, __c30, 0)) }),
      ).annotate({ identifier: "DomainInformationContainer" });
    case 2:
      return S.suspend(() =>
        S.Struct({ StatusCode: S.optional(S.String), Message: S.optional(S.String) }),
      ).annotate({ identifier: "InboundConnectionStatus" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Connection: S.optional(__S(1024, __c32, 0)) }).pipe(ns),
      ).annotate({ identifier: "AcceptInboundConnectionResponse" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          LocalDomainInfo: S.optional(__S(961, __c30, 1)),
          RemoteDomainInfo: S.optional(__S(961, __c30, 1)),
          ConnectionId: S.optional(S.String),
          ConnectionStatus: S.optional(__S(962, __c30, 2)),
          ConnectionMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "InboundConnection" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          Name: S.String,
          DataSourceType: __S(1121, __c35, 1),
          Description: S.optional(S.String),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/dataSource",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AddDataSourceRequest" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Message: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "AddDataSourceResponse",
      });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ RoleArn: S.optional(S.String) })).annotate({
        identifier: "S3GlueDataCatalog",
      });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ S3GlueDataCatalog: __S(1120, __c35, 0) })]);
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DataSourceName: S.String,
          DataSourceType: __S(1282, __c40, 2),
          Description: S.optional(S.String),
          OpenSearchArns: S.optional(__S(1248, __c39, 0)),
          DataSourceAccessPolicy: S.optional(S.String),
          TagList: S.optional(__S(1217, __c38, 1)),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/directQueryDataSource" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AddDirectQueryDataSourceRequest" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ DataSourceArn: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "AddDirectQueryDataSourceResponse",
      });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Key: S.String, Value: S.String })).annotate({
        identifier: "Tag",
      });
    case 1:
      return S.Array(__S(1216, __c38, 0));
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ RoleArn: S.String })).annotate({
        identifier: "CloudWatchDirectQueryDataSource",
      });
    case 1:
      return S.suspend(() => S.Struct({ RoleArn: S.String, WorkspaceArn: S.String })).annotate({
        identifier: "PrometheusDirectQueryDataSource",
      });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ CloudWatchLog: __S(1280, __c40, 0) }),
        /*@__PURE__*/ S.Struct({ SecurityLake: __S(1280, __c40, 0) }),
        /*@__PURE__*/ S.Struct({ Prometheus: __S(1281, __c40, 1) }),
      ]);
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          PeerDomainArn: S.String,
          DryRun: S.optional(S.Boolean),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/replication/addPeer",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AddReplicationPeerRequest" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DomainArn: S.optional(S.String), Status: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "AddReplicationPeerResponse" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ARN: S.String, TagList: __S(1217, __c38, 1) }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/tags" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AddTagsRequest" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "AddTagsResponse" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PackageID: S.String.pipe(T.HttpLabel("PackageID")),
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          PrerequisitePackageIDList: S.optional(__S(1248, __c39, 0)),
          AssociationConfiguration: S.optional(__S(1505, __c47, 1)),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/packages/associate/{PackageID}/{DomainName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AssociatePackageRequest" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ErrorType: S.optional(S.String), ErrorMessage: S.optional(S.String) }),
      ).annotate({ identifier: "ErrorDetails" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyAccessRoleArn: S.optional(S.String), KeyStoreAccessEnabled: S.Boolean }),
      ).annotate({ identifier: "KeyStoreAccessOption" });
    case 1:
      return S.suspend(() =>
        S.Struct({ KeyStoreAccessOption: S.optional(__S(1504, __c47, 0)) }),
      ).annotate({ identifier: "PackageAssociationConfiguration" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          PackageID: S.optional(S.String),
          PackageName: S.optional(S.String),
          PackageType: S.optional(S.String),
          LastUpdated: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          DomainName: S.optional(S.String),
          DomainPackageStatus: S.optional(S.String),
          PackageVersion: S.optional(S.String),
          PrerequisitePackageIDList: S.optional(__S(1248, __c39, 0)),
          ReferencePath: S.optional(S.String),
          ErrorDetails: S.optional(__S(1472, __c46, 0)),
          AssociationConfiguration: S.optional(__S(1505, __c47, 1)),
        }),
      ).annotate({ identifier: "DomainPackageDetails" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DomainPackageDetails: S.optional(__S(1506, __c47, 2)) }).pipe(ns),
      ).annotate({ identifier: "AssociatePackageResponse" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PackageID: S.String,
          PrerequisitePackageIDList: S.optional(__S(1248, __c39, 0)),
          AssociationConfiguration: S.optional(__S(1505, __c47, 1)),
        }),
      ).annotate({ identifier: "PackageDetailsForAssociation" });
    case 1:
      return S.Array(__S(1568, __c49, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ PackageList: __S(1569, __c49, 1), DomainName: S.String }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/packages/associateMultiple" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AssociatePackagesRequest" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DomainPackageDetailsList: S.optional(__S(1632, __c51, 0)) }).pipe(ns),
      ).annotate({ identifier: "AssociatePackagesResponse" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(1506, __c47, 2));
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ name: S.String, workspaceType: S.String })).annotate({
        identifier: "WorkspaceConfigurationInput",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String.pipe(T.HttpLabel("id")),
          dataSourceArn: S.String,
          workspaceId: S.optional(S.String),
          workspaceConfiguration: S.optional(__S(1664, __c52, 0)),
          clientToken: S.optional(S.String),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/application/{id}/attachDataSource",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AttachDataSourceRequest" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          attachmentId: S.optional(S.String),
          id: S.optional(S.String),
          arn: S.optional(S.String),
          dataSourceArn: S.optional(S.String),
          status: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "AttachDataSourceResponse" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          Account: S.optional(S.String),
          Service: S.optional(S.String),
          ServiceOptions: S.optional(__S(1792, __c56, 0)),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/authorizeVpcEndpointAccess",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AuthorizeVpcEndpointAccessRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ AuthorizedPrincipal: __S(1760, __c55, 0) }).pipe(ns),
      ).annotate({ identifier: "AuthorizeVpcEndpointAccessResponse" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PrincipalType: S.optional(S.String),
          Principal: S.optional(S.String),
          ServiceOptions: S.optional(__S(1792, __c56, 0)),
        }),
      ).annotate({ identifier: "AuthorizedPrincipal" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SupportedRegions: S.optional(__S(1248, __c39, 0)) }),
      ).annotate({ identifier: "ServiceOptions" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          DryRun: S.optional(S.Boolean),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/config/cancel",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CancelDomainConfigChangeRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PropertyName: S.optional(S.String),
          CancelledValue: S.optional(S.String),
          ActiveValue: S.optional(S.String),
        }),
      ).annotate({ identifier: "CancelledChangeProperty" });
    case 2:
      return S.Array(__S(1825, __c57, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          CancelledChangeIds: S.optional(__S(1248, __c39, 0)),
          CancelledChangeProperties: S.optional(__S(1826, __c57, 2)),
          DryRun: S.optional(S.Boolean),
        }).pipe(ns),
      ).annotate({ identifier: "CancelDomainConfigChangeResponse" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          IngestionJobId: S.String.pipe(T.HttpLabel("IngestionJobId")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/ingestionJob/{IngestionJobId}/cancel",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CancelIngestionJobRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          IngestionJobId: S.optional(S.String),
          DomainName: S.optional(S.String),
          IngestionJobName: S.optional(S.String),
          Status: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "CancelIngestionJobResponse" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DomainName: S.String }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/serviceSoftwareUpdate/cancel" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CancelServiceSoftwareUpdateRequest" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ServiceSoftwareOptions: S.optional(__S(1952, __c61, 0)) }).pipe(ns),
      ).annotate({ identifier: "CancelServiceSoftwareUpdateResponse" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CurrentVersion: S.optional(S.String),
          NewVersion: S.optional(S.String),
          UpdateAvailable: S.optional(S.Boolean),
          Cancellable: S.optional(S.Boolean),
          UpdateStatus: S.optional(S.String),
          Description: S.optional(S.String),
          AutomatedUpdateDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          OptionalDeployment: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "ServiceSoftwareOptions" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SourceDomainArn: S.String,
          TargetDomainArn: S.String,
          Categories: __S(1248, __c39, 0),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/compareDomainConfiguration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CompareDomainConfigurationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Path: S.optional(S.String),
          SourceValue: S.optional(S.String),
          TargetValue: S.optional(S.String),
          Policy: S.optional(S.String),
        }),
      ).annotate({ identifier: "DivergentField" });
    case 2:
      return S.Array(__S(1985, __c62, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), Fields: S.optional(__S(1986, __c62, 2)) }),
      ).annotate({ identifier: "DivergentItem" });
    case 4:
      return S.Array(__S(1987, __c62, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          SourceOnly: S.optional(__S(1248, __c39, 0)),
          TargetOnly: S.optional(__S(1248, __c39, 0)),
          Diverged: S.optional(__S(1988, __c62, 4)),
        }),
      ).annotate({ identifier: "DiffItems" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          Status: S.optional(S.String),
          InSync: S.optional(S.Number),
          SourceOnly: S.optional(S.Number),
          TargetOnly: S.optional(S.Number),
          Diverged: S.optional(S.Number),
          Items: S.optional(__S(1989, __c62, 5)),
          Truncated: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "CategoryDiffResult" });
    case 7:
      return S.Record(S.String, /*@__PURE__*/ __S(1990, __c62, 6).pipe(S.optional));
    case 8:
      return S.suspend(() =>
        S.Struct({
          SourceDomainArn: S.optional(S.String),
          TargetDomainArn: S.optional(S.String),
          Categories: S.optional(__S(1991, __c62, 7)),
        }).pipe(ns),
      ).annotate({ identifier: "CompareDomainConfigurationResponse" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          name: S.String,
          dataSources: S.optional(__S(2081, __c65, 1)),
          iamIdentityCenterOptions: S.optional(__S(2048, __c64, 0)),
          appConfigs: S.optional(__S(2083, __c65, 3)),
          tagList: S.optional(__S(1217, __c38, 1)),
          kmsKeyArn: S.optional(S.String),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/application" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateApplicationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          name: S.optional(S.String),
          arn: S.optional(S.String),
          dataSources: S.optional(__S(2081, __c65, 1)),
          iamIdentityCenterOptions: S.optional(__S(2084, __c65, 4)),
          appConfigs: S.optional(__S(2083, __c65, 3)),
          tagList: S.optional(__S(1217, __c38, 1)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          kmsKeyArn: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "CreateApplicationResponse" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          enabled: S.optional(S.Boolean),
          iamIdentityCenterInstanceArn: S.optional(S.String),
          iamRoleForIdentityCenterApplicationArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "IamIdentityCenterOptionsInput" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          dataSourceArn: S.optional(S.String),
          dataSourceDescription: S.optional(S.String),
          iamRoleForDataSourceArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "DataSource" });
    case 1:
      return S.Array(__S(2080, __c65, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ key: S.optional(S.String), value: S.optional(S.String) }),
      ).annotate({ identifier: "AppConfig" });
    case 3:
      return S.Array(__S(2082, __c65, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          enabled: S.optional(S.Boolean),
          iamIdentityCenterInstanceArn: S.optional(S.String),
          iamRoleForIdentityCenterApplicationArn: S.optional(S.String),
          iamIdentityCenterApplicationArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "IamIdentityCenterOptions" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DesiredState: S.optional(S.String),
          MaintenanceSchedules: S.optional(__S(2402, __c75, 2)),
          UseOffPeakWindow: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "AutoTuneOptionsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String,
          EngineVersion: S.optional(S.String),
          ClusterConfig: S.optional(__S(2277, __c71, 5)),
          EBSOptions: S.optional(__S(2278, __c71, 6)),
          AccessPolicies: S.optional(S.String),
          IPAddressType: S.optional(S.String),
          SnapshotOptions: S.optional(__S(2279, __c71, 7)),
          VPCOptions: S.optional(__S(2176, __c68, 0)),
          CognitoOptions: S.optional(__S(2280, __c71, 8)),
          EncryptionAtRestOptions: S.optional(__S(2281, __c71, 9)),
          NodeToNodeEncryptionOptions: S.optional(__S(2282, __c71, 10)),
          AdvancedOptions: S.optional(__S(2336, __c73, 0)),
          LogPublishingOptions: S.optional(__S(2284, __c71, 12)),
          CatalogOptions: S.optional(__S(2288, __c71, 16)),
          DomainEndpointOptions: S.optional(__S(2289, __c71, 17)),
          AdvancedSecurityOptions: S.optional(__S(2146, __c67, 2)),
          IdentityCenterOptions: S.optional(__S(2147, __c67, 3)),
          TagList: S.optional(__S(1217, __c38, 1)),
          AutoTuneOptions: S.optional(__S(2112, __c66, 0)),
          OffPeakWindowOptions: S.optional(__S(2295, __c71, 23)),
          SoftwareUpdateOptions: S.optional(__S(2296, __c71, 24)),
          AIMLOptions: S.optional(__S(2149, __c67, 5)),
          DeploymentStrategyOptions: S.optional(__S(2297, __c71, 25)),
          AutomatedSnapshotPauseOptions: S.optional(__S(2150, __c67, 6)),
          UseCase: S.optional(S.String),
          EngineMode: S.optional(S.String),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/domain" }),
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
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MasterUserARN: S.optional(S.String),
          MasterUserName: S.optional(SensitiveString),
          MasterUserPassword: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "MasterUserOptions" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Enabled: S.optional(S.Boolean),
          Idp: S.optional(__S(2290, __c71, 18)),
          MasterUserName: S.optional(SensitiveString),
          MasterBackendRole: S.optional(S.String),
          SubjectKey: S.optional(S.String),
          RolesKey: S.optional(S.String),
          SessionTimeoutMinutes: S.optional(S.Number),
        }),
      ).annotate({ identifier: "SAMLOptionsInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          Enabled: S.optional(S.Boolean),
          InternalUserDatabaseEnabled: S.optional(S.Boolean),
          MasterUserOptions: S.optional(__S(2144, __c67, 0)),
          SAMLOptions: S.optional(__S(2145, __c67, 1)),
          JWTOptions: S.optional(__S(2291, __c71, 19)),
          IAMFederationOptions: S.optional(__S(2292, __c71, 20)),
          AnonymousAuthEnabled: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "AdvancedSecurityOptionsInput" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          EnabledAPIAccess: S.optional(S.Boolean),
          IdentityCenterInstanceARN: S.optional(S.String),
          IdentityCenterInstanceRegion: S.optional(S.String),
          SubjectKey: S.optional(S.String),
          RolesKey: S.optional(S.String),
        }),
      ).annotate({ identifier: "IdentityCenterOptionsInput" });
    case 4:
      return S.suspend(() => S.Struct({ DesiredState: S.optional(S.String) })).annotate({
        identifier: "NaturalLanguageQueryGenerationOptionsInput",
      });
    case 5:
      return S.suspend(() =>
        S.Struct({
          NaturalLanguageQueryGenerationOptions: S.optional(__S(2148, __c67, 4)),
          S3VectorsEngine: S.optional(__S(2282, __c71, 10)),
          ServerlessVectorAcceleration: S.optional(__S(2282, __c71, 10)),
        }),
      ).annotate({ identifier: "AIMLOptionsInput" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          Enabled: S.Boolean,
          StartTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          EndTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "AutomatedSnapshotPauseRequestOptions" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SubnetIds: S.optional(__S(1248, __c39, 0)),
          SecurityGroupIds: S.optional(__S(1248, __c39, 0)),
          EgressEnabled: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "VPCOptions" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          VPCId: S.optional(S.String),
          SubnetIds: S.optional(__S(1248, __c39, 0)),
          AvailabilityZones: S.optional(__S(1248, __c39, 0)),
          SecurityGroupIds: S.optional(__S(1248, __c39, 0)),
          EgressEnabled: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "VPCDerivedInfo" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DomainStatus: S.optional(__S(2369, __c74, 1)) }).pipe(ns),
      ).annotate({ identifier: "CreateDomainResponse" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ AvailabilityZoneCount: S.optional(S.Number) })).annotate({
        identifier: "ZoneAwarenessConfig",
      });
    case 1:
      return S.suspend(() => S.Struct({ Enabled: S.Boolean })).annotate({
        identifier: "ColdStorageOptions",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          Enabled: S.optional(S.Boolean),
          Type: S.optional(S.String),
          Count: S.optional(S.Number),
        }),
      ).annotate({ identifier: "NodeConfig" });
    case 3:
      return S.suspend(() =>
        S.Struct({ NodeType: S.optional(S.String), NodeConfig: S.optional(__S(2274, __c71, 2)) }),
      ).annotate({ identifier: "NodeOption" });
    case 4:
      return S.Array(__S(2275, __c71, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          InstanceType: S.optional(S.String),
          InstanceCount: S.optional(S.Number),
          DedicatedMasterEnabled: S.optional(S.Boolean),
          ZoneAwarenessEnabled: S.optional(S.Boolean),
          ZoneAwarenessConfig: S.optional(__S(2272, __c71, 0)),
          DedicatedMasterType: S.optional(S.String),
          DedicatedMasterCount: S.optional(S.Number),
          WarmEnabled: S.optional(S.Boolean),
          WarmType: S.optional(S.String),
          WarmCount: S.optional(S.Number),
          ColdStorageOptions: S.optional(__S(2273, __c71, 1)),
          MultiAZWithStandbyEnabled: S.optional(S.Boolean),
          NodeOptions: S.optional(__S(2276, __c71, 4)),
        }),
      ).annotate({ identifier: "ClusterConfig" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          EBSEnabled: S.optional(S.Boolean),
          VolumeType: S.optional(S.String),
          VolumeSize: S.optional(S.Number),
          Iops: S.optional(S.Number),
          Throughput: S.optional(S.Number),
        }),
      ).annotate({ identifier: "EBSOptions" });
    case 7:
      return S.suspend(() =>
        S.Struct({ AutomatedSnapshotStartHour: S.optional(S.Number) }),
      ).annotate({ identifier: "SnapshotOptions" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          Enabled: S.optional(S.Boolean),
          UserPoolId: S.optional(S.String),
          IdentityPoolId: S.optional(S.String),
          RoleArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "CognitoOptions" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          Enabled: S.optional(S.Boolean),
          KmsKeyId: S.optional(S.String),
          EncryptionMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "EncryptionAtRestOptions" });
    case 10:
      return S.suspend(() => S.Struct({ Enabled: S.optional(S.Boolean) })).annotate({
        identifier: "NodeToNodeEncryptionOptions",
      });
    case 11:
      return S.suspend(() =>
        S.Struct({
          CloudWatchLogsLogGroupArn: S.optional(S.String),
          Enabled: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "LogPublishingOption" });
    case 12:
      return S.Record(S.String, /*@__PURE__*/ __S(2283, __c71, 11).pipe(S.optional));
    case 13:
      return S.suspend(() =>
        S.Struct({ Enabled: S.optional(S.Boolean), KmsKeyArn: S.optional(S.String) }),
      ).annotate({ identifier: "S3TablesEncryptionConfiguration" });
    case 14:
      return S.suspend(() =>
        S.Struct({ EncryptionConfiguration: S.optional(__S(2285, __c71, 13)) }),
      ).annotate({ identifier: "ServiceManagedS3TablesCatalog" });
    case 15:
      return S.Union([/*@__PURE__*/ S.Struct({ ServiceManagedS3Tables: __S(2286, __c71, 14) })]);
    case 16:
      return S.suspend(() =>
        S.Struct({ Enabled: S.Boolean, Catalog: S.optional(__S(2287, __c71, 15)) }),
      ).annotate({ identifier: "CatalogOptions" });
    case 17:
      return S.suspend(() =>
        S.Struct({
          EnforceHTTPS: S.optional(S.Boolean),
          TLSSecurityPolicy: S.optional(S.String),
          CustomEndpointEnabled: S.optional(S.Boolean),
          CustomEndpoint: S.optional(S.String),
          CustomEndpointCertificateArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "DomainEndpointOptions" });
    case 18:
      return S.suspend(() => S.Struct({ MetadataContent: S.String, EntityId: S.String })).annotate({
        identifier: "SAMLIdp",
      });
    case 19:
      return S.suspend(() =>
        S.Struct({
          Enabled: S.optional(S.Boolean),
          SubjectKey: S.optional(S.String),
          RolesKey: S.optional(S.String),
          JwksUrl: S.optional(S.String),
          PublicKey: S.optional(S.String),
        }),
      ).annotate({ identifier: "JWTOptionsInput" });
    case 20:
      return S.suspend(() =>
        S.Struct({
          Enabled: S.optional(S.Boolean),
          SubjectKey: S.optional(S.String),
          RolesKey: S.optional(S.String),
        }),
      ).annotate({ identifier: "IAMFederationOptionsInput" });
    case 21:
      return S.suspend(() => S.Struct({ Hours: S.Number, Minutes: S.Number })).annotate({
        identifier: "WindowStartTime",
      });
    case 22:
      return S.suspend(() =>
        S.Struct({ WindowStartTime: S.optional(__S(2293, __c71, 21)) }),
      ).annotate({ identifier: "OffPeakWindow" });
    case 23:
      return S.suspend(() =>
        S.Struct({
          Enabled: S.optional(S.Boolean),
          OffPeakWindow: S.optional(__S(2294, __c71, 22)),
        }),
      ).annotate({ identifier: "OffPeakWindowOptions" });
    case 24:
      return S.suspend(() =>
        S.Struct({
          AutoSoftwareUpdateEnabled: S.optional(S.Boolean),
          UseLatestServiceSoftwareForBlueGreen: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "SoftwareUpdateOptions" });
    case 25:
      return S.suspend(() => S.Struct({ DeploymentStrategy: S.String })).annotate({
        identifier: "DeploymentStrategyOptions",
      });
    case 26:
      return S.suspend(() =>
        S.Struct({
          Enabled: S.optional(S.Boolean),
          Idp: S.optional(__S(2290, __c71, 18)),
          SubjectKey: S.optional(S.String),
          RolesKey: S.optional(S.String),
          SessionTimeoutMinutes: S.optional(S.Number),
        }),
      ).annotate({ identifier: "SAMLOptionsOutput" });
    case 27:
      return S.suspend(() =>
        S.Struct({
          Enabled: S.optional(S.Boolean),
          InternalUserDatabaseEnabled: S.optional(S.Boolean),
          SAMLOptions: S.optional(__S(2298, __c71, 26)),
          JWTOptions: S.optional(__S(2291, __c71, 19)),
          IAMFederationOptions: S.optional(__S(2292, __c71, 20)),
          AnonymousAuthDisableDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          AnonymousAuthEnabled: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "AdvancedSecurityOptions" });
    case 28:
      return S.suspend(() =>
        S.Struct({
          EnabledAPIAccess: S.optional(S.Boolean),
          IdentityCenterInstanceARN: S.optional(S.String),
          IdentityCenterInstanceRegion: S.optional(S.String),
          SubjectKey: S.optional(S.String),
          RolesKey: S.optional(S.String),
          IdentityCenterApplicationARN: S.optional(S.String),
          IdentityStoreId: S.optional(S.String),
        }),
      ).annotate({ identifier: "IdentityCenterOptions" });
    case 29:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          ActiveValue: S.optional(S.String),
          PendingValue: S.optional(S.String),
          ValueType: S.optional(S.String),
        }),
      ).annotate({ identifier: "ModifyingProperties" });
    case 30:
      return S.Array(__S(2301, __c71, 29));
    case 31:
      return S.suspend(() =>
        S.Struct({ DesiredState: S.optional(S.String), CurrentState: S.optional(S.String) }),
      ).annotate({ identifier: "NaturalLanguageQueryGenerationOptionsOutput" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NaturalLanguageQueryGenerationOptions: S.optional(__S(2303, __c71, 31)),
          S3VectorsEngine: S.optional(__S(2282, __c71, 10)),
          ServerlessVectorAcceleration: S.optional(__S(2282, __c71, 10)),
        }),
      ).annotate({ identifier: "AIMLOptionsOutput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Enabled: S.Boolean,
          StartTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          EndTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          State: S.optional(S.String),
        }),
      ).annotate({ identifier: "AutomatedSnapshotPauseOptions" });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
    case 1:
      return S.suspend(() =>
        S.Struct({
          ChangeId: S.optional(S.String),
          Message: S.optional(S.String),
          ConfigChangeStatus: S.optional(S.String),
          InitiatedBy: S.optional(S.String),
          StartTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastUpdatedTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ChangeProgressDetails" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          State: S.optional(S.String),
          ErrorMessage: S.optional(S.String),
          UseOffPeakWindow: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "AutoTuneOptionsOutput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DomainId: S.String,
          DomainName: S.String,
          ARN: S.String,
          Created: S.optional(S.Boolean),
          Deleted: S.optional(S.Boolean),
          Endpoint: S.optional(S.String),
          EndpointV2: S.optional(S.String),
          Endpoints: S.optional(__S(2336, __c73, 0)),
          DomainEndpointV2HostedZoneId: S.optional(S.String),
          Processing: S.optional(S.Boolean),
          UpgradeProcessing: S.optional(S.Boolean),
          EngineVersion: S.optional(S.String),
          ClusterConfig: __S(2277, __c71, 5),
          EBSOptions: S.optional(__S(2278, __c71, 6)),
          AccessPolicies: S.optional(S.String),
          IPAddressType: S.optional(S.String),
          SnapshotOptions: S.optional(__S(2279, __c71, 7)),
          VPCOptions: S.optional(__S(2208, __c69, 0)),
          CognitoOptions: S.optional(__S(2280, __c71, 8)),
          EncryptionAtRestOptions: S.optional(__S(2281, __c71, 9)),
          NodeToNodeEncryptionOptions: S.optional(__S(2282, __c71, 10)),
          AdvancedOptions: S.optional(__S(2336, __c73, 0)),
          LogPublishingOptions: S.optional(__S(2284, __c71, 12)),
          CatalogOptions: S.optional(__S(2288, __c71, 16)),
          ServiceSoftwareOptions: S.optional(__S(1952, __c61, 0)),
          DomainEndpointOptions: S.optional(__S(2289, __c71, 17)),
          AdvancedSecurityOptions: S.optional(__S(2299, __c71, 27)),
          IdentityCenterOptions: S.optional(__S(2300, __c71, 28)),
          AutoTuneOptions: S.optional(__S(2368, __c74, 0)),
          ChangeProgressDetails: S.optional(__S(2337, __c73, 1)),
          OffPeakWindowOptions: S.optional(__S(2295, __c71, 23)),
          SoftwareUpdateOptions: S.optional(__S(2296, __c71, 24)),
          DomainProcessingStatus: S.optional(S.String),
          ModifyingProperties: S.optional(__S(2302, __c71, 30)),
          AIMLOptions: S.optional(__S(2304, __c72, 0)),
          DeploymentStrategyOptions: S.optional(__S(2297, __c71, 25)),
          AutomatedSnapshotPauseOptions: S.optional(__S(2305, __c72, 1)),
          UseCase: S.optional(S.String),
          EngineMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "DomainStatus" });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Value: S.optional(S.Number), Unit: S.optional(S.String) }),
      ).annotate({ identifier: "Duration" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          StartAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Duration: S.optional(__S(2400, __c75, 0)),
          CronExpressionForRecurrence: S.optional(S.String),
        }),
      ).annotate({ identifier: "AutoTuneMaintenanceSchedule" });
    case 2:
      return S.Array(__S(2401, __c75, 1));
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          IndexName: S.String,
          IndexSchema: S.Any,
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/domain/{DomainName}/index" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateIndexRequest" });
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Status: S.String }).pipe(ns)).annotate({
        identifier: "CreateIndexResponse",
      });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          IngestionJobName: S.String,
          IndexName: S.String,
          FailureIndexName: S.optional(S.String),
          Source: __S(2561, __c80, 1),
          TagList: S.optional(__S(1217, __c38, 1)),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/ingestionJob",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateIngestionJobRequest" });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ObjectsDiscovered: S.optional(S.Number),
          ObjectsIngested: S.optional(S.Number),
          ObjectsFailed: S.optional(S.Number),
        }),
      ).annotate({ identifier: "IngestionS3Statistics" });
    case 1:
      return S.suspend(() => S.Struct({ S3: S.optional(__S(2528, __c79, 0)) })).annotate({
        identifier: "IngestionStatistics",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({ Code: S.optional(S.String), Message: S.optional(S.String) }),
      ).annotate({ identifier: "IngestionIssue" });
    case 3:
      return S.Array(__S(2530, __c79, 2));
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Bucket: S.String,
          BucketOwnerAccountId: S.optional(S.String),
          KeyPrefix: S.optional(S.String),
        }),
      ).annotate({ identifier: "IngestionJobS3Source" });
    case 1:
      return S.suspend(() => S.Struct({ S3: __S(2560, __c80, 0) })).annotate({
        identifier: "IngestionJobSource",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          IngestionJobId: S.optional(S.String),
          Arn: S.optional(S.String),
          DomainArn: S.optional(S.String),
          DomainName: S.optional(S.String),
          IngestionJobName: S.optional(S.String),
          IndexName: S.optional(S.String),
          FailureIndexName: S.optional(S.String),
          Source: S.optional(__S(2561, __c80, 1)),
          Status: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          State: S.optional(S.String),
          Statistics: S.optional(__S(2529, __c79, 1)),
          FailureReasons: S.optional(__S(2531, __c79, 3)),
          ActiveAlerts: S.optional(__S(2531, __c79, 3)),
        }),
      ).annotate({ identifier: "IngestionJobDetail" });
    case 3:
      return S.suspend(() =>
        S.Struct({ IngestionJobDetail: S.optional(__S(2562, __c80, 2)) }).pipe(ns),
      ).annotate({ identifier: "CreateIngestionJobResponse" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          IngestionStreamName: S.String,
          IndexName: S.String,
          FailureIndexName: S.optional(S.String),
          Source: __S(2627, __c82, 3),
          RoleArn: S.String,
          TagList: S.optional(__S(1217, __c38, 1)),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/ingestionStream",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateIngestionStreamRequest" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Bucket: S.String,
          BucketOwnerAccountId: S.optional(S.String),
          InitialScan: S.optional(S.String),
        }),
      ).annotate({ identifier: "IngestionStreamBucketConfig" });
    case 1:
      return S.Array(__S(2624, __c82, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ SqsArn: S.String, Buckets: S.optional(__S(2625, __c82, 1)) }),
      ).annotate({ identifier: "IngestionStreamS3Source" });
    case 3:
      return S.suspend(() => S.Struct({ S3: __S(2626, __c82, 2) })).annotate({
        identifier: "IngestionStreamSource",
      });
    case 4:
      return S.suspend(() =>
        S.Struct({
          IngestionStreamId: S.optional(S.String),
          Arn: S.optional(S.String),
          DomainArn: S.optional(S.String),
          DomainName: S.optional(S.String),
          IngestionStreamName: S.optional(S.String),
          IndexName: S.optional(S.String),
          FailureIndexName: S.optional(S.String),
          Source: S.optional(__S(2627, __c82, 3)),
          RoleArn: S.optional(S.String),
          Status: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          State: S.optional(S.String),
          Statistics: S.optional(__S(2529, __c79, 1)),
          FailureReasons: S.optional(__S(2531, __c79, 3)),
          ActiveAlerts: S.optional(__S(2531, __c79, 3)),
        }),
      ).annotate({ identifier: "IngestionStreamDetail" });
    case 5:
      return S.suspend(() =>
        S.Struct({ IngestionStreamDetail: S.optional(__S(2628, __c82, 4)) }).pipe(ns),
      ).annotate({ identifier: "CreateIngestionStreamResponse" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          LocalDomainInfo: __S(961, __c30, 1),
          RemoteDomainInfo: __S(961, __c30, 1),
          ConnectionAlias: S.String,
          ConnectionMode: S.optional(S.String),
          ConnectionProperties: S.optional(__S(2689, __c84, 1)),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/cc/outboundConnection" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateOutboundConnectionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          LocalDomainInfo: S.optional(__S(961, __c30, 1)),
          RemoteDomainInfo: S.optional(__S(961, __c30, 1)),
          ConnectionAlias: S.optional(S.String),
          ConnectionStatus: S.optional(__S(962, __c30, 2)),
          ConnectionId: S.optional(S.String),
          ConnectionMode: S.optional(S.String),
          ConnectionProperties: S.optional(__S(2689, __c84, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "CreateOutboundConnectionResponse" });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ SkipUnavailable: S.optional(S.String) })).annotate({
        identifier: "CrossClusterSearchConnectionProperties",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Endpoint: S.optional(S.String),
          CrossClusterSearch: S.optional(__S(2688, __c84, 0)),
        }),
      ).annotate({ identifier: "ConnectionProperties" });
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PackageName: S.String,
          PackageType: S.String,
          PackageDescription: S.optional(S.String),
          PackageSource: __S(2752, __c86, 0),
          PackageConfiguration: S.optional(__S(2848, __c89, 0)),
          EngineVersion: S.optional(S.String),
          PackageVendingOptions: S.optional(__S(2816, __c88, 0)),
          PackageEncryptionOptions: S.optional(__S(2817, __c88, 1)),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/packages" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreatePackageRequest" });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ S3BucketName: S.optional(S.String), S3Key: S.optional(S.String) }),
      ).annotate({ identifier: "PackageSource" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PackageDetails: S.optional(__S(2818, __c88, 2)) }).pipe(ns),
      ).annotate({ identifier: "CreatePackageResponse" });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ VendingEnabled: S.Boolean })).annotate({
        identifier: "PackageVendingOptions",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({ KmsKeyIdentifier: S.optional(S.String), EncryptionEnabled: S.Boolean }),
      ).annotate({ identifier: "PackageEncryptionOptions" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          PackageID: S.optional(S.String),
          PackageName: S.optional(S.String),
          PackageType: S.optional(S.String),
          PackageDescription: S.optional(S.String),
          PackageStatus: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastUpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          AvailablePackageVersion: S.optional(S.String),
          ErrorDetails: S.optional(__S(1472, __c46, 0)),
          EngineVersion: S.optional(S.String),
          AvailablePluginProperties: S.optional(__S(2849, __c89, 1)),
          AvailablePackageConfiguration: S.optional(__S(2848, __c89, 0)),
          AllowListedUserList: S.optional(__S(1248, __c39, 0)),
          PackageOwner: S.optional(S.String),
          PackageVendingOptions: S.optional(__S(2816, __c88, 0)),
          PackageEncryptionOptions: S.optional(__S(2817, __c88, 1)),
        }),
      ).annotate({ identifier: "PackageDetails" });
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          LicenseRequirement: S.String,
          LicenseFilepath: S.optional(S.String),
          ConfigurationRequirement: S.String,
          RequiresRestartForConfigurationUpdate: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "PackageConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          Description: S.optional(S.String),
          Version: S.optional(S.String),
          ClassName: S.optional(S.String),
          UncompressedSizeInBytes: S.optional(S.Number),
        }),
      ).annotate({ identifier: "PluginProperties" });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainArn: S.String,
          VpcOptions: __S(2176, __c68, 0),
          ClientToken: S.optional(S.String),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/vpcEndpoints" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateVpcEndpointRequest" });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ VpcEndpoint: __S(2944, __c92, 0) }).pipe(ns)).annotate({
        identifier: "CreateVpcEndpointResponse",
      });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          VpcEndpointId: S.optional(S.String),
          VpcEndpointOwner: S.optional(S.String),
          DomainArn: S.optional(S.String),
          VpcOptions: S.optional(__S(2208, __c69, 0)),
          Status: S.optional(S.String),
          Endpoint: S.optional(S.String),
        }),
      ).annotate({ identifier: "VpcEndpoint" });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")) }).pipe(
          T.all(
            ns,
            T.Http({ method: "DELETE", uri: "/2021-01-01/opensearch/application/{id}" }),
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
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          Name: S.String.pipe(T.HttpLabel("Name")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "DELETE",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/dataSource/{Name}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteDataSourceRequest" });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DataSourceName: S.String.pipe(T.HttpLabel("DataSourceName")) }).pipe(
          T.all(
            ns,
            T.Http({
              method: "DELETE",
              uri: "/2021-01-01/opensearch/directQueryDataSource/{DataSourceName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteDirectQueryDataSourceRequest" });
  }
}
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DomainName: S.String.pipe(T.HttpLabel("DomainName")) }).pipe(
          T.all(
            ns,
            T.Http({ method: "DELETE", uri: "/2021-01-01/opensearch/domain/{DomainName}" }),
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
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ConnectionId: S.String.pipe(T.HttpLabel("ConnectionId")) }).pipe(
          T.all(
            ns,
            T.Http({
              method: "DELETE",
              uri: "/2021-01-01/opensearch/cc/inboundConnection/{ConnectionId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteInboundConnectionRequest" });
  }
}
function __c98(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          IndexName: S.String.pipe(T.HttpLabel("IndexName")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "DELETE",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/index/{IndexName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteIndexRequest" });
  }
}
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          IngestionStreamId: S.String.pipe(T.HttpLabel("IngestionStreamId")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "DELETE",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/ingestionStream/{IngestionStreamId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteIngestionStreamRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          IngestionStreamId: S.optional(S.String),
          DomainName: S.optional(S.String),
          IngestionStreamName: S.optional(S.String),
          Status: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DeleteIngestionStreamResponse" });
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ConnectionId: S.String.pipe(T.HttpLabel("ConnectionId")) }).pipe(
          T.all(
            ns,
            T.Http({
              method: "DELETE",
              uri: "/2021-01-01/opensearch/cc/outboundConnection/{ConnectionId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteOutboundConnectionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Connection: S.optional(__S(3232, __c101, 0)) }).pipe(ns),
      ).annotate({ identifier: "DeleteOutboundConnectionResponse" });
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          LocalDomainInfo: S.optional(__S(961, __c30, 1)),
          RemoteDomainInfo: S.optional(__S(961, __c30, 1)),
          ConnectionId: S.optional(S.String),
          ConnectionAlias: S.optional(S.String),
          ConnectionStatus: S.optional(__S(962, __c30, 2)),
          ConnectionMode: S.optional(S.String),
          ConnectionProperties: S.optional(__S(2689, __c84, 1)),
        }),
      ).annotate({ identifier: "OutboundConnection" });
  }
}
function __c102(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PackageID: S.String.pipe(T.HttpLabel("PackageID")) }).pipe(
          T.all(
            ns,
            T.Http({ method: "DELETE", uri: "/2021-01-01/packages/{PackageID}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeletePackageRequest" });
  }
}
function __c103(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ VpcEndpointId: S.String.pipe(T.HttpLabel("VpcEndpointId")) }).pipe(
          T.all(
            ns,
            T.Http({
              method: "DELETE",
              uri: "/2021-01-01/opensearch/vpcEndpoints/{VpcEndpointId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteVpcEndpointRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ VpcEndpointSummary: __S(3328, __c104, 0) }).pipe(ns),
      ).annotate({ identifier: "DeleteVpcEndpointResponse" });
  }
}
function __c104(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          VpcEndpointId: S.optional(S.String),
          VpcEndpointOwner: S.optional(S.String),
          DomainArn: S.optional(S.String),
          Status: S.optional(S.String),
        }),
      ).annotate({ identifier: "VpcEndpointSummary" });
  }
}
function __c105(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          applicationId: S.String.pipe(T.HttpLabel("applicationId")),
          capabilityName: S.String.pipe(T.HttpLabel("capabilityName")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "DELETE",
              uri: "/2021-01-01/opensearch/application/{applicationId}/capability/deregister/{capabilityName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeregisterCapabilityRequest" });
    case 1:
      return S.suspend(() => S.Struct({ status: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "DeregisterCapabilityResponse",
      });
  }
}
function __c106(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")), dataSourceArn: S.String }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/application/{id}/describeDataSourceAttachment",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeDataSourceAttachmentRequest" });
  }
}
function __c107(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DomainName: S.String.pipe(T.HttpLabel("DomainName")) }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/domain/{DomainName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeDomainRequest" });
    case 1:
      return S.suspend(() => S.Struct({ DomainStatus: __S(2369, __c74, 1) }).pipe(ns)).annotate({
        identifier: "DescribeDomainResponse",
      });
  }
}
function __c108(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/domain/{DomainName}/autoTunes" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeDomainAutoTunesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Date: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ActionType: S.optional(S.String),
          Action: S.optional(S.String),
          Severity: S.optional(S.String),
        }),
      ).annotate({ identifier: "ScheduledAutoTuneDetails" });
    case 2:
      return S.suspend(() =>
        S.Struct({ ScheduledAutoTuneDetails: S.optional(__S(3457, __c108, 1)) }),
      ).annotate({ identifier: "AutoTuneDetails" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          AutoTuneType: S.optional(S.String),
          AutoTuneDetails: S.optional(__S(3458, __c108, 2)),
        }),
      ).annotate({ identifier: "AutoTune" });
    case 4:
      return S.Array(__S(3459, __c108, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          AutoTunes: S.optional(__S(3460, __c108, 4)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDomainAutoTunesResponse" });
  }
}
function __c109(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          ChangeId: S.optional(S.String).pipe(T.HttpQuery("changeid")),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/domain/{DomainName}/progress" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeDomainChangeProgressRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          Status: S.optional(S.String),
          Description: S.optional(S.String),
          LastUpdated: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ChangeProgressStage" });
    case 2:
      return S.Array(__S(3489, __c109, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Action: S.optional(S.String),
          ScheduledTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ClonedBlueGreenScheduledAction" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          TrafficSplit: S.optional(__S(3520, __c110, 0)),
          ScheduledAction: S.optional(__S(3491, __c109, 3)),
          RetentionInHours: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ClonedBlueGreenUpgradeDetails" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          ChangeId: S.optional(S.String),
          StartTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Status: S.optional(S.String),
          PendingProperties: S.optional(__S(1248, __c39, 0)),
          CompletedProperties: S.optional(__S(1248, __c39, 0)),
          TotalNumberOfStages: S.optional(S.Number),
          ChangeProgressStages: S.optional(__S(3490, __c109, 2)),
          LastUpdatedTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ConfigChangeStatus: S.optional(S.String),
          InitiatedBy: S.optional(S.String),
          ClonedBlueGreenUpgradeDetails: S.optional(__S(3492, __c109, 4)),
          ValidationFailures: S.optional(__S(3553, __c111, 1)),
          AcceptedWarnings: S.optional(__S(1248, __c39, 0)),
        }),
      ).annotate({ identifier: "ChangeProgressStatusDetails" });
    case 6:
      return S.suspend(() =>
        S.Struct({ ChangeProgressStatus: S.optional(__S(3493, __c109, 5)) }).pipe(ns),
      ).annotate({ identifier: "DescribeDomainChangeProgressResponse" });
  }
}
function __c110(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PrimaryReadTrafficPercent: S.Number, CloneReadTrafficPercent: S.Number }),
      ).annotate({ identifier: "TrafficPercents" });
  }
}
function __c111(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Code: S.optional(S.String),
          Message: S.optional(S.String),
          Severity: S.optional(S.String),
        }),
      ).annotate({ identifier: "ValidationFailure" });
    case 1:
      return S.Array(__S(3552, __c111, 0));
  }
}
function __c112(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DomainName: S.String.pipe(T.HttpLabel("DomainName")) }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/domain/{DomainName}/config" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeDomainConfigRequest" });
    case 1:
      return S.suspend(() => S.Struct({ DomainConfig: __S(3640, __c113, 24) }).pipe(ns)).annotate({
        identifier: "DescribeDomainConfigResponse",
      });
  }
}
function __c113(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CreationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdateVersion: S.optional(S.Number),
          State: S.String,
          PendingDeletion: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "OptionStatus" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Options: S.String, Status: __S(3616, __c113, 0) }),
      ).annotate({ identifier: "VersionStatus" });
    case 2:
      return S.suspend(() =>
        S.Struct({ Options: __S(2277, __c71, 5), Status: __S(3616, __c113, 0) }),
      ).annotate({ identifier: "ClusterConfigStatus" });
    case 3:
      return S.suspend(() =>
        S.Struct({ Options: __S(2278, __c71, 6), Status: __S(3616, __c113, 0) }),
      ).annotate({ identifier: "EBSOptionsStatus" });
    case 4:
      return S.suspend(() =>
        S.Struct({ Options: S.String, Status: __S(3616, __c113, 0) }),
      ).annotate({ identifier: "IPAddressTypeStatus" });
    case 5:
      return S.suspend(() =>
        S.Struct({ Options: __S(2279, __c71, 7), Status: __S(3616, __c113, 0) }),
      ).annotate({ identifier: "SnapshotOptionsStatus" });
    case 6:
      return S.suspend(() =>
        S.Struct({ Options: __S(2208, __c69, 0), Status: __S(3616, __c113, 0) }),
      ).annotate({ identifier: "VPCDerivedInfoStatus" });
    case 7:
      return S.suspend(() =>
        S.Struct({ Options: __S(2280, __c71, 8), Status: __S(3616, __c113, 0) }),
      ).annotate({ identifier: "CognitoOptionsStatus" });
    case 8:
      return S.suspend(() =>
        S.Struct({ Options: __S(2281, __c71, 9), Status: __S(3616, __c113, 0) }),
      ).annotate({ identifier: "EncryptionAtRestOptionsStatus" });
    case 9:
      return S.suspend(() =>
        S.Struct({ Options: __S(2282, __c71, 10), Status: __S(3616, __c113, 0) }),
      ).annotate({ identifier: "NodeToNodeEncryptionOptionsStatus" });
    case 10:
      return S.suspend(() =>
        S.Struct({ Options: __S(2336, __c73, 0), Status: __S(3616, __c113, 0) }),
      ).annotate({ identifier: "AdvancedOptionsStatus" });
    case 11:
      return S.suspend(() =>
        S.Struct({
          Options: S.optional(__S(2284, __c71, 12)),
          Status: S.optional(__S(3616, __c113, 0)),
        }),
      ).annotate({ identifier: "LogPublishingOptionsStatus" });
    case 12:
      return S.suspend(() =>
        S.Struct({
          Options: S.optional(__S(2288, __c71, 16)),
          Status: S.optional(__S(3616, __c113, 0)),
        }),
      ).annotate({ identifier: "CatalogOptionsStatus" });
    case 13:
      return S.suspend(() =>
        S.Struct({ Options: __S(2289, __c71, 17), Status: __S(3616, __c113, 0) }),
      ).annotate({ identifier: "DomainEndpointOptionsStatus" });
    case 14:
      return S.suspend(() =>
        S.Struct({ Options: __S(2299, __c71, 27), Status: __S(3616, __c113, 0) }),
      ).annotate({ identifier: "AdvancedSecurityOptionsStatus" });
    case 15:
      return S.suspend(() =>
        S.Struct({ Options: __S(2300, __c71, 28), Status: __S(3616, __c113, 0) }),
      ).annotate({ identifier: "IdentityCenterOptionsStatus" });
    case 16:
      return S.suspend(() =>
        S.Struct({
          DesiredState: S.optional(S.String),
          RollbackOnDisable: S.optional(S.String),
          MaintenanceSchedules: S.optional(__S(2402, __c75, 2)),
          UseOffPeakWindow: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "AutoTuneOptions" });
    case 17:
      return S.suspend(() =>
        S.Struct({
          CreationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdateVersion: S.optional(S.Number),
          State: S.String,
          ErrorMessage: S.optional(S.String),
          PendingDeletion: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "AutoTuneStatus" });
    case 18:
      return S.suspend(() =>
        S.Struct({
          Options: S.optional(__S(3632, __c113, 16)),
          Status: S.optional(__S(3633, __c113, 17)),
        }),
      ).annotate({ identifier: "AutoTuneOptionsStatus" });
    case 19:
      return S.suspend(() =>
        S.Struct({
          Options: S.optional(__S(2295, __c71, 23)),
          Status: S.optional(__S(3616, __c113, 0)),
        }),
      ).annotate({ identifier: "OffPeakWindowOptionsStatus" });
    case 20:
      return S.suspend(() =>
        S.Struct({
          Options: S.optional(__S(2296, __c71, 24)),
          Status: S.optional(__S(3616, __c113, 0)),
        }),
      ).annotate({ identifier: "SoftwareUpdateOptionsStatus" });
    case 21:
      return S.suspend(() =>
        S.Struct({
          Options: S.optional(__S(2304, __c72, 0)),
          Status: S.optional(__S(3616, __c113, 0)),
        }),
      ).annotate({ identifier: "AIMLOptionsStatus" });
    case 22:
      return S.suspend(() =>
        S.Struct({ Options: __S(2297, __c71, 25), Status: __S(3616, __c113, 0) }),
      ).annotate({ identifier: "DeploymentStrategyOptionsStatus" });
    case 23:
      return S.suspend(() =>
        S.Struct({ Options: __S(2305, __c72, 1), Status: __S(3616, __c113, 0) }),
      ).annotate({ identifier: "AutomatedSnapshotPauseOptionsStatus" });
    case 24:
      return S.suspend(() =>
        S.Struct({
          EngineVersion: S.optional(__S(3617, __c113, 1)),
          ClusterConfig: S.optional(__S(3618, __c113, 2)),
          EBSOptions: S.optional(__S(3619, __c113, 3)),
          AccessPolicies: S.optional(__S(3617, __c113, 1)),
          IPAddressType: S.optional(__S(3620, __c113, 4)),
          SnapshotOptions: S.optional(__S(3621, __c113, 5)),
          VPCOptions: S.optional(__S(3622, __c113, 6)),
          CognitoOptions: S.optional(__S(3623, __c113, 7)),
          EncryptionAtRestOptions: S.optional(__S(3624, __c113, 8)),
          NodeToNodeEncryptionOptions: S.optional(__S(3625, __c113, 9)),
          AdvancedOptions: S.optional(__S(3626, __c113, 10)),
          LogPublishingOptions: S.optional(__S(3627, __c113, 11)),
          CatalogOptions: S.optional(__S(3628, __c113, 12)),
          DomainEndpointOptions: S.optional(__S(3629, __c113, 13)),
          AdvancedSecurityOptions: S.optional(__S(3630, __c113, 14)),
          IdentityCenterOptions: S.optional(__S(3631, __c113, 15)),
          AutoTuneOptions: S.optional(__S(3634, __c113, 18)),
          ChangeProgressDetails: S.optional(__S(2337, __c73, 1)),
          OffPeakWindowOptions: S.optional(__S(3635, __c113, 19)),
          SoftwareUpdateOptions: S.optional(__S(3636, __c113, 20)),
          ModifyingProperties: S.optional(__S(2302, __c71, 30)),
          AIMLOptions: S.optional(__S(3637, __c113, 21)),
          DeploymentStrategyOptions: S.optional(__S(3638, __c113, 22)),
          AutomatedSnapshotPauseOptions: S.optional(__S(3639, __c113, 23)),
          UseCase: S.optional(__S(3620, __c113, 4)),
          EngineMode: S.optional(__S(3620, __c113, 4)),
        }),
      ).annotate({ identifier: "DomainConfig" });
  }
}
function __c114(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DomainName: S.String.pipe(T.HttpLabel("DomainName")) }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/domain/{DomainName}/health" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeDomainHealthRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AvailabilityZoneName: S.optional(S.String),
          ZoneStatus: S.optional(S.String),
          ConfiguredDataNodeCount: S.optional(S.String),
          AvailableDataNodeCount: S.optional(S.String),
          TotalShards: S.optional(S.String),
          TotalUnAssignedShards: S.optional(S.String),
        }),
      ).annotate({ identifier: "AvailabilityZoneInfo" });
    case 2:
      return S.Array(__S(3649, __c114, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ AvailabilityZoneInformation: S.optional(__S(3650, __c114, 2)) }),
      ).annotate({ identifier: "EnvironmentInfo" });
    case 4:
      return S.Array(__S(3651, __c114, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          DomainState: S.optional(S.String),
          AvailabilityZoneCount: S.optional(S.String),
          ActiveAvailabilityZoneCount: S.optional(S.String),
          StandByAvailabilityZoneCount: S.optional(S.String),
          DataNodeCount: S.optional(S.String),
          DedicatedMaster: S.optional(S.Boolean),
          MasterEligibleNodeCount: S.optional(S.String),
          WarmNodeCount: S.optional(S.String),
          MasterNode: S.optional(S.String),
          ClusterHealth: S.optional(S.String),
          TotalShards: S.optional(S.String),
          TotalUnAssignedShards: S.optional(S.String),
          EnvironmentInformation: S.optional(__S(3652, __c114, 4)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDomainHealthResponse" });
  }
}
function __c115(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DomainName: S.String.pipe(T.HttpLabel("DomainName")) }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/domain/{DomainName}/nodes" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeDomainNodesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          NodeId: S.optional(S.String),
          NodeType: S.optional(S.String),
          AvailabilityZone: S.optional(S.String),
          InstanceType: S.optional(S.String),
          NodeStatus: S.optional(S.String),
          StorageType: S.optional(S.String),
          StorageVolumeType: S.optional(S.String),
          StorageSize: S.optional(S.String),
        }),
      ).annotate({ identifier: "DomainNodesStatus" });
    case 2:
      return S.Array(__S(3681, __c115, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ DomainNodesStatusList: S.optional(__S(3682, __c115, 2)) }).pipe(ns),
      ).annotate({ identifier: "DescribeDomainNodesResponse" });
  }
}
function __c116(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DomainName: S.String.pipe(T.HttpLabel("DomainName")) }).pipe(
          T.all(
            ns,
            T.Http({
              method: "GET",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/replication",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeDomainReplicationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PeerDomainArn: S.optional(S.String),
          PeerRole: S.optional(S.String),
          Status: S.optional(S.String),
          StatusMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "ReplicationPeer" });
    case 2:
      return S.Array(__S(3713, __c116, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          DomainArn: S.optional(S.String),
          Role: S.optional(S.String),
          Peers: S.optional(__S(3714, __c116, 2)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDomainReplicationResponse" });
  }
}
function __c117(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DomainNames: __S(1248, __c39, 0) }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/domain-info" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeDomainsRequest" });
    case 1:
      return S.Array(__S(2369, __c74, 1));
    case 2:
      return S.suspend(() =>
        S.Struct({ DomainStatusList: __S(3745, __c117, 1) }).pipe(ns),
      ).annotate({ identifier: "DescribeDomainsResponse" });
  }
}
function __c118(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          DryRunId: S.optional(S.String).pipe(T.HttpQuery("dryRunId")),
          LoadDryRunConfig: S.optional(S.Boolean).pipe(T.HttpQuery("loadDryRunConfig")),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/domain/{DomainName}/dryRun" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeDryRunProgressRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DryRunProgressStatus: S.optional(__S(3808, __c119, 0)),
          DryRunConfig: S.optional(__S(2369, __c74, 1)),
          DryRunResults: S.optional(__S(3809, __c119, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDryRunProgressResponse" });
  }
}
function __c119(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DryRunId: S.String,
          DryRunStatus: S.String,
          CreationDate: S.String,
          UpdateDate: S.String,
          ValidationFailures: S.optional(__S(3553, __c111, 1)),
          AcceptedWarnings: S.optional(__S(1248, __c39, 0)),
        }),
      ).annotate({ identifier: "DryRunProgressStatus" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DeploymentType: S.optional(S.String), Message: S.optional(S.String) }),
      ).annotate({ identifier: "DryRunResults" });
  }
}
function __c120(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Filters: S.optional(__S(3873, __c121, 1)),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/cc/inboundConnection/search" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeInboundConnectionsRequest" });
    case 1:
      return S.Array(__S(1024, __c32, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Connections: S.optional(__S(3841, __c120, 1)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeInboundConnectionsResponse" });
  }
}
function __c121(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), Values: S.optional(__S(1248, __c39, 0)) }),
      ).annotate({ identifier: "Filter" });
    case 1:
      return S.Array(__S(3872, __c121, 0));
  }
}
function __c122(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Entity: __S(3936, __c123, 0),
          InsightId: S.String,
          ShowHtmlContent: S.optional(S.Boolean),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/insight-details" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeInsightDetailsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Name: S.String, Type: S.String, Value: S.String }),
      ).annotate({ identifier: "InsightField" });
    case 2:
      return S.Array(__S(3905, __c122, 1));
    case 3:
      return S.suspend(() => S.Struct({ Fields: __S(3906, __c122, 2) }).pipe(ns)).annotate({
        identifier: "DescribeInsightDetailsResponse",
      });
  }
}
function __c123(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Type: S.String, Value: S.optional(S.String) })).annotate({
        identifier: "InsightEntity",
      });
  }
}
function __c124(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.optional(S.String).pipe(T.HttpQuery("domainName")),
          InstanceType: S.String.pipe(T.HttpLabel("InstanceType")),
          EngineVersion: S.String.pipe(T.HttpLabel("EngineVersion")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "GET",
              uri: "/2021-01-01/opensearch/instanceTypeLimits/{EngineVersion}/{InstanceType}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeInstanceTypeLimitsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ LimitName: S.optional(S.String), LimitValues: S.optional(__S(1248, __c39, 0)) }),
      ).annotate({ identifier: "StorageTypeLimit" });
    case 2:
      return S.Array(__S(3969, __c124, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          StorageTypeName: S.optional(S.String),
          StorageSubTypeName: S.optional(S.String),
          StorageTypeLimits: S.optional(__S(3970, __c124, 2)),
        }),
      ).annotate({ identifier: "StorageType" });
    case 4:
      return S.Array(__S(3971, __c124, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          MinimumInstanceCount: S.optional(S.Number),
          MaximumInstanceCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "InstanceCountLimits" });
    case 6:
      return S.suspend(() =>
        S.Struct({ InstanceCountLimits: S.optional(__S(3973, __c124, 5)) }),
      ).annotate({ identifier: "InstanceLimits" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          StorageTypes: S.optional(__S(3972, __c124, 4)),
          InstanceLimits: S.optional(__S(3974, __c124, 6)),
          AdditionalLimits: S.optional(__S(3970, __c124, 2)),
        }),
      ).annotate({ identifier: "Limits" });
    case 8:
      return S.Record(S.String, /*@__PURE__*/ __S(3975, __c124, 7).pipe(S.optional));
    case 9:
      return S.suspend(() =>
        S.Struct({ LimitsByRole: S.optional(__S(3976, __c124, 8)) }).pipe(ns),
      ).annotate({ identifier: "DescribeInstanceTypeLimitsResponse" });
  }
}
function __c125(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Filters: S.optional(__S(3873, __c121, 1)),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/cc/outboundConnection/search" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeOutboundConnectionsRequest" });
    case 1:
      return S.Array(__S(3232, __c101, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Connections: S.optional(__S(4001, __c125, 1)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeOutboundConnectionsResponse" });
  }
}
function __c126(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), Value: S.optional(__S(1248, __c39, 0)) }),
      ).annotate({ identifier: "DescribePackagesFilter" });
    case 1:
      return S.Array(__S(4032, __c126, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Filters: S.optional(__S(4033, __c126, 1)),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/packages/describe" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribePackagesRequest" });
    case 3:
      return S.Array(__S(2818, __c88, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          PackageDetailsList: S.optional(__S(4035, __c126, 3)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribePackagesResponse" });
  }
}
function __c127(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ReservedInstanceOfferingId: S.optional(S.String).pipe(T.HttpQuery("offeringId")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/reservedInstanceOfferings" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeReservedInstanceOfferingsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ReservedInstanceOfferingId: S.optional(S.String),
          InstanceType: S.optional(S.String),
          Duration: S.optional(S.Number),
          FixedPrice: S.optional(S.Number),
          UsagePrice: S.optional(S.Number),
          CurrencyCode: S.optional(S.String),
          PaymentOption: S.optional(S.String),
          RecurringCharges: S.optional(__S(4097, __c128, 1)),
        }),
      ).annotate({ identifier: "ReservedInstanceOffering" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(4065, __c127, 1)
          .pipe(/*@__PURE__*/ T.XmlName("ReservedInstanceOffering"))
          .annotate({ identifier: "ReservedInstanceOffering" }),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          ReservedInstanceOfferings: S.optional(__S(4066, __c127, 2)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeReservedInstanceOfferingsResponse" });
  }
}
function __c128(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RecurringChargeAmount: S.optional(S.Number),
          RecurringChargeFrequency: S.optional(S.String),
        }),
      ).annotate({ identifier: "RecurringCharge" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(4096, __c128, 0)
          .pipe(/*@__PURE__*/ T.XmlName("RecurringCharge"))
          .annotate({ identifier: "RecurringCharge" }),
      );
  }
}
function __c129(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ReservedInstanceId: S.optional(S.String).pipe(T.HttpQuery("reservationId")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/reservedInstances" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeReservedInstancesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ReservationName: S.optional(S.String),
          ReservedInstanceId: S.optional(S.String),
          BillingSubscriptionId: S.optional(S.Number),
          ReservedInstanceOfferingId: S.optional(S.String),
          InstanceType: S.optional(S.String),
          StartTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Duration: S.optional(S.Number),
          FixedPrice: S.optional(S.Number),
          UsagePrice: S.optional(S.Number),
          CurrencyCode: S.optional(S.String),
          InstanceCount: S.optional(S.Number),
          State: S.optional(S.String),
          PaymentOption: S.optional(S.String),
          RecurringCharges: S.optional(__S(4097, __c128, 1)),
        }),
      ).annotate({ identifier: "ReservedInstance" });
    case 2:
      return S.Array(__S(4129, __c129, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          ReservedInstances: S.optional(__S(4130, __c129, 2)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeReservedInstancesResponse" });
  }
}
function __c130(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ VpcEndpointIds: __S(1248, __c39, 0) }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/vpcEndpoints/describe" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeVpcEndpointsRequest" });
    case 1:
      return S.Array(__S(2944, __c92, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          VpcEndpointId: S.optional(S.String),
          ErrorCode: S.optional(S.String),
          ErrorMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "VpcEndpointError" });
    case 3:
      return S.Array(__S(4162, __c130, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          VpcEndpoints: __S(4161, __c130, 1),
          VpcEndpointErrors: __S(4163, __c130, 3),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeVpcEndpointsResponse" });
  }
}
function __c131(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")), dataSourceArn: S.String }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/application/{id}/detachDataSource",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DetachDataSourceRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          arn: S.optional(S.String),
          dataSourceArn: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DetachDataSourceResponse" });
  }
}
function __c132(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PackageID: S.String.pipe(T.HttpLabel("PackageID")),
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/packages/dissociate/{PackageID}/{DomainName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DissociatePackageRequest" });
  }
}
function __c133(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PackageList: __S(1248, __c39, 0), DomainName: S.String }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/packages/dissociateMultiple" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DissociatePackagesRequest" });
  }
}
function __c134(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          PeerDomainArn: S.String,
          AllowDataLoss: S.Boolean,
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/replication/failover",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "FailoverReplicationRequest" });
  }
}
function __c135(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")) }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/application/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetApplicationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          arn: S.optional(S.String),
          name: S.optional(S.String),
          endpoint: S.optional(S.String),
          status: S.optional(S.String),
          iamIdentityCenterOptions: S.optional(__S(2084, __c65, 4)),
          dataSources: S.optional(__S(2081, __c65, 1)),
          appConfigs: S.optional(__S(2083, __c65, 3)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          lastUpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          kmsKeyArn: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetApplicationResponse" });
  }
}
function __c136(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          applicationId: S.String.pipe(T.HttpLabel("applicationId")),
          capabilityName: S.String.pipe(T.HttpLabel("capabilityName")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "GET",
              uri: "/2021-01-01/opensearch/application/{applicationId}/capability/{capabilityName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCapabilityRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ reason: S.optional(S.String), details: S.optional(S.String) }),
      ).annotate({ identifier: "CapabilityFailure" });
    case 2:
      return S.Array(__S(4353, __c136, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          capabilityName: S.optional(S.String),
          applicationId: S.optional(S.String),
          status: S.optional(S.String),
          capabilityConfig: S.optional(__S(4385, __c137, 1)),
          failures: S.optional(__S(4354, __c136, 2)),
        }).pipe(ns),
      ).annotate({ identifier: "GetCapabilityResponse" });
  }
}
function __c137(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "AIConfig" });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ aiConfig: __S(4384, __c137, 0) })]);
  }
}
function __c138(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DomainName: S.optional(S.String).pipe(T.HttpQuery("domainName")) }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/compatibleVersions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCompatibleVersionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SourceVersion: S.optional(S.String),
          TargetVersions: S.optional(__S(1248, __c39, 0)),
        }),
      ).annotate({ identifier: "CompatibleVersionsMap" });
    case 2:
      return S.Array(__S(4417, __c138, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ CompatibleVersions: S.optional(__S(4418, __c138, 2)) }).pipe(ns),
      ).annotate({ identifier: "GetCompatibleVersionsResponse" });
  }
}
function __c139(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          Name: S.String.pipe(T.HttpLabel("Name")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "GET",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/dataSource/{Name}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDataSourceRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DataSourceType: S.optional(__S(1121, __c35, 1)),
          Name: S.optional(S.String),
          Description: S.optional(S.String),
          Status: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetDataSourceResponse" });
  }
}
function __c140(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/defaultApplicationSetting" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDefaultApplicationSettingRequest" });
  }
}
function __c141(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ applicationArn: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "GetDefaultApplicationSettingResponse",
      });
  }
}
function __c142(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DataSourceName: S.String.pipe(T.HttpLabel("DataSourceName")) }).pipe(
          T.all(
            ns,
            T.Http({
              method: "GET",
              uri: "/2021-01-01/opensearch/directQueryDataSource/{DataSourceName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDirectQueryDataSourceRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DataSourceName: S.optional(S.String),
          DataSourceType: S.optional(__S(1282, __c40, 2)),
          Description: S.optional(S.String),
          OpenSearchArns: S.optional(__S(1248, __c39, 0)),
          DataSourceAccessPolicy: S.optional(S.String),
          DataSourceArn: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetDirectQueryDataSourceResponse" });
  }
}
function __c143(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          MaintenanceId: S.String.pipe(T.HttpQuery("maintenanceId")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "GET",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/domainMaintenance",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDomainMaintenanceStatusRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Status: S.optional(S.String),
          StatusMessage: S.optional(S.String),
          NodeId: S.optional(S.String),
          Action: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }).pipe(ns),
      ).annotate({ identifier: "GetDomainMaintenanceStatusResponse" });
  }
}
function __c144(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          IndexName: S.String.pipe(T.HttpLabel("IndexName")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "GET",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/index/{IndexName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetIndexRequest" });
    case 1:
      return S.suspend(() => S.Struct({ IndexSchema: S.Any }).pipe(ns)).annotate({
        identifier: "GetIndexResponse",
      });
  }
}
function __c145(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          IngestionJobId: S.String.pipe(T.HttpLabel("IngestionJobId")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "GET",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/ingestionJob/{IngestionJobId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetIngestionJobRequest" });
  }
}
function __c146(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          IngestionStreamId: S.String.pipe(T.HttpLabel("IngestionStreamId")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "GET",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/ingestionStream/{IngestionStreamId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetIngestionStreamRequest" });
  }
}
function __c147(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ migrationId: S.String.pipe(T.HttpLabel("migrationId")) }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/app-migrations/{migrationId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetMigrationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          migrationId: S.optional(S.String),
          status: S.optional(S.String),
          applicationId: S.optional(S.String),
          source: S.optional(__S(4768, __c149, 0)),
          exportedCount: S.optional(S.Number),
          importedCount: S.optional(S.Number),
          error: S.optional(__S(4736, __c148, 0)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }).pipe(ns),
      ).annotate({ identifier: "GetMigrationResponse" });
  }
}
function __c148(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ code: S.optional(S.String), message: S.optional(S.String) }),
      ).annotate({ identifier: "MigrationError" });
  }
}
function __c149(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ datasourceArn: S.String })).annotate({
        identifier: "MigrationSource",
      });
  }
}
function __c150(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PackageID: S.String.pipe(T.HttpLabel("PackageID")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/packages/{PackageID}/history" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPackageVersionHistoryRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PackageVersion: S.optional(S.String),
          CommitMessage: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          PluginProperties: S.optional(__S(2849, __c89, 1)),
          PackageConfiguration: S.optional(__S(2848, __c89, 0)),
        }),
      ).annotate({ identifier: "PackageVersionHistory" });
    case 2:
      return S.Array(__S(4801, __c150, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          PackageID: S.optional(S.String),
          PackageVersionHistoryList: S.optional(__S(4802, __c150, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetPackageVersionHistoryResponse" });
  }
}
function __c151(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "GET",
              uri: "/2021-01-01/opensearch/upgradeDomain/{DomainName}/history",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetUpgradeHistoryRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          UpgradeStep: S.optional(S.String),
          UpgradeStepStatus: S.optional(S.String),
          Issues: S.optional(__S(1248, __c39, 0)),
          ProgressPercent: S.optional(S.Number),
        }),
      ).annotate({ identifier: "UpgradeStepItem" });
    case 2:
      return S.Array(__S(4833, __c151, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          UpgradeName: S.optional(S.String),
          StartTimestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpgradeStatus: S.optional(S.String),
          StepsList: S.optional(__S(4834, __c151, 2)),
        }),
      ).annotate({ identifier: "UpgradeHistory" });
    case 4:
      return S.Array(__S(4835, __c151, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          UpgradeHistories: S.optional(__S(4836, __c151, 4)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetUpgradeHistoryResponse" });
  }
}
function __c152(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DomainName: S.String.pipe(T.HttpLabel("DomainName")) }).pipe(
          T.all(
            ns,
            T.Http({
              method: "GET",
              uri: "/2021-01-01/opensearch/upgradeDomain/{DomainName}/status",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetUpgradeStatusRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          UpgradeStep: S.optional(S.String),
          StepStatus: S.optional(S.String),
          UpgradeName: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetUpgradeStatusResponse" });
  }
}
function __c153(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Type: S.String, Value: S.String })).annotate({
        identifier: "InsightFeedbackEntity",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Entity: __S(4896, __c153, 0),
          InsightId: S.String,
          Thumbs: S.String,
          FeedbackText: S.optional(S.String),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/insight-feedback" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "InsightFeedbackRequest" });
    case 2:
      return S.suspend(() => S.Struct({ Status: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "InsightFeedbackResponse",
      });
  }
}
function __c154(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          statuses: S.optional(__S(4928, __c154, 0)).pipe(T.HttpQuery("statuses")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/list-applications" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListApplicationsRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          arn: S.optional(S.String),
          name: S.optional(S.String),
          endpoint: S.optional(S.String),
          status: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          lastUpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ApplicationSummary" });
    case 3:
      return S.Array(__S(4930, __c154, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          ApplicationSummaries: S.optional(__S(4931, __c154, 3)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListApplicationsResponse" });
  }
}
function __c155(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String.pipe(T.HttpLabel("id")),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "POST",
              uri: "/2021-01-01/opensearch/application/{id}/listDataSourceAttachments",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDataSourceAttachmentsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          attachmentId: S.optional(S.String),
          dataSourceArn: S.optional(S.String),
          status: S.optional(S.String),
        }),
      ).annotate({ identifier: "DataSourceAttachmentSummary" });
    case 2:
      return S.Array(__S(4961, __c155, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          attachments: S.optional(__S(4962, __c155, 2)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListDataSourceAttachmentsResponse" });
  }
}
function __c156(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DomainName: S.String.pipe(T.HttpLabel("DomainName")) }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/domain/{DomainName}/dataSource" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDataSourcesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DataSourceType: S.optional(__S(1121, __c35, 1)),
          Name: S.optional(S.String),
          Description: S.optional(S.String),
          Status: S.optional(S.String),
        }),
      ).annotate({ identifier: "DataSourceDetails" });
    case 2:
      return S.Array(__S(4993, __c156, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ DataSources: S.optional(__S(4994, __c156, 2)) }).pipe(ns),
      ).annotate({ identifier: "ListDataSourcesResponse" });
  }
}
function __c157(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String).pipe(T.HttpQuery("nexttoken")) }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/directQueryDataSource" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDirectQueryDataSourcesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DataSourceName: S.optional(S.String),
          DataSourceType: S.optional(__S(1282, __c40, 2)),
          Description: S.optional(S.String),
          OpenSearchArns: S.optional(__S(1248, __c39, 0)),
          DataSourceArn: S.optional(S.String),
          TagList: S.optional(__S(1217, __c38, 1)),
        }),
      ).annotate({ identifier: "DirectQueryDataSource" });
    case 2:
      return S.Array(__S(5025, __c157, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          DirectQueryDataSources: S.optional(__S(5026, __c157, 2)),
        }).pipe(ns),
      ).annotate({ identifier: "ListDirectQueryDataSourcesResponse" });
  }
}
function __c158(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          Action: S.optional(S.String).pipe(T.HttpQuery("action")),
          Status: S.optional(S.String).pipe(T.HttpQuery("status")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "GET",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/domainMaintenances",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDomainMaintenancesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          MaintenanceId: S.optional(S.String),
          DomainName: S.optional(S.String),
          Action: S.optional(S.String),
          NodeId: S.optional(S.String),
          Status: S.optional(S.String),
          StatusMessage: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "DomainMaintenanceDetails" });
    case 2:
      return S.Array(__S(5057, __c158, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          DomainMaintenances: S.optional(__S(5058, __c158, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListDomainMaintenancesResponse" });
  }
}
function __c159(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ EngineType: S.optional(S.String).pipe(T.HttpQuery("engineType")) }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/domain" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDomainNamesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DomainName: S.optional(S.String), EngineType: S.optional(S.String) }),
      ).annotate({ identifier: "DomainInfo" });
    case 2:
      return S.Array(__S(5089, __c159, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ DomainNames: S.optional(__S(5090, __c159, 2)) }).pipe(ns),
      ).annotate({ identifier: "ListDomainNamesResponse" });
  }
}
function __c160(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PackageID: S.String.pipe(T.HttpLabel("PackageID")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/packages/{PackageID}/domains" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDomainsForPackageRequest" });
  }
}
function __c161(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainPackageDetailsList: S.optional(__S(1632, __c51, 0)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListDomainsForPackageResponse" });
  }
}
function __c162(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "GET",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/ingestionJobs",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListIngestionJobsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          IngestionJobId: S.optional(S.String),
          Arn: S.optional(S.String),
          IngestionJobName: S.optional(S.String),
          IndexName: S.optional(S.String),
          Status: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "IngestionJobSummary" });
    case 2:
      return S.Array(__S(5185, __c162, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          IngestionJobSummaries: S.optional(__S(5186, __c162, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListIngestionJobsResponse" });
  }
}
function __c163(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "GET",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/ingestionStreams",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListIngestionStreamsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          IngestionStreamId: S.optional(S.String),
          Arn: S.optional(S.String),
          IngestionStreamName: S.optional(S.String),
          IndexName: S.optional(S.String),
          Status: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "IngestionStreamSummary" });
    case 2:
      return S.Array(__S(5217, __c163, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          IngestionStreamSummaries: S.optional(__S(5218, __c163, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListIngestionStreamsResponse" });
  }
}
function __c164(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ From: S.Number, To: S.Number })).annotate({
        identifier: "InsightTimeRange",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Entity: __S(3936, __c123, 0),
          TimeRange: S.optional(__S(5248, __c164, 0)),
          SortOrder: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "POST", uri: "/2021-01-01/opensearch/insights" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListInsightsRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          InsightId: S.optional(S.String),
          DisplayName: S.optional(S.String),
          Type: S.optional(S.String),
          Priority: S.optional(S.String),
          Status: S.optional(S.String),
          CreationTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpdateTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          IsExperimental: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "Insight" });
    case 3:
      return S.Array(__S(5250, __c164, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          Insights: S.optional(__S(5251, __c164, 3)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListInsightsResponse" });
  }
}
function __c165(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          EngineVersion: S.String.pipe(T.HttpLabel("EngineVersion")),
          DomainName: S.optional(S.String).pipe(T.HttpQuery("domainName")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          RetrieveAZs: S.optional(S.Boolean).pipe(T.HttpQuery("retrieveAZs")),
          InstanceType: S.optional(S.String).pipe(T.HttpQuery("instanceType")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "GET",
              uri: "/2021-01-01/opensearch/instanceTypeDetails/{EngineVersion}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListInstanceTypeDetailsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          InstanceType: S.optional(S.String),
          EncryptionEnabled: S.optional(S.Boolean),
          CognitoEnabled: S.optional(S.Boolean),
          AppLogsEnabled: S.optional(S.Boolean),
          AdvancedSecurityEnabled: S.optional(S.Boolean),
          WarmEnabled: S.optional(S.Boolean),
          InstanceRole: S.optional(__S(1248, __c39, 0)),
          AvailabilityZones: S.optional(__S(1248, __c39, 0)),
        }),
      ).annotate({ identifier: "InstanceTypeDetails" });
    case 2:
      return S.Array(__S(5281, __c165, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          InstanceTypeDetails: S.optional(__S(5282, __c165, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListInstanceTypeDetailsResponse" });
  }
}
function __c166(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          applicationId: S.String.pipe(T.HttpQuery("applicationId")),
          status: S.optional(S.String).pipe(T.HttpQuery("status")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/app-migrations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListMigrationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          migrationId: S.optional(S.String),
          status: S.optional(S.String),
          applicationId: S.optional(S.String),
          source: S.optional(__S(4768, __c149, 0)),
          exportedCount: S.optional(S.Number),
          importedCount: S.optional(S.Number),
          error: S.optional(__S(4736, __c148, 0)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "MigrationSummary" });
    case 2:
      return S.Array(__S(5313, __c166, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          migrations: S.optional(__S(5314, __c166, 2)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListMigrationsResponse" });
  }
}
function __c167(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/domain/{DomainName}/packages" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPackagesForDomainRequest" });
  }
}
function __c168(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            ns,
            T.Http({
              method: "GET",
              uri: "/2021-01-01/opensearch/domain/{DomainName}/scheduledActions",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListScheduledActionsRequest" });
    case 1:
      return S.Array(__S(5408, __c169, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          ScheduledActions: S.optional(__S(5377, __c168, 1)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListScheduledActionsResponse" });
  }
}
function __c169(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Type: S.String,
          Severity: S.String,
          ScheduledTime: S.Number,
          Description: S.optional(S.String),
          ScheduledBy: S.optional(S.String),
          Status: S.optional(S.String),
          Mandatory: S.optional(S.Boolean),
          Cancellable: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "ScheduledAction" });
  }
}
function __c170(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ARN: S.String.pipe(T.HttpQuery("arn")) }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/tags" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ TagList: S.optional(__S(1217, __c38, 1)) }).pipe(ns),
      ).annotate({ identifier: "ListTagsResponse" });
  }
}
function __c171(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            ns,
            T.Http({ method: "GET", uri: "/2021-01-01/opensearch/versions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListVersionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Versions: S.optional(__S(1248, __c39, 0)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListVersionsResponse" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
