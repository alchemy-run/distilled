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
const svc = /*@__PURE__*/ T.AwsApiService({ sdkId: "Omics", serviceShapeName: "Omics" });
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "omics" });
const ver = /*@__PURE__*/ T.ServiceVersion("2022-11-28");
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
              `https://omics-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(`https://omics-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(`https://omics.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`);
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://omics.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://omics.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "Omics",
  service: "Omics",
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
export class NotSupportedOperationException
  extends /*@__PURE__*/ S.TaggedError<NotSupportedOperationException>()(
    "NotSupportedOperationException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(405),
  ).pipe(C.withBadRequestError) {}
export class RangeNotSatisfiableException
  extends /*@__PURE__*/ S.TaggedError<RangeNotSatisfiableException>()(
    "RangeNotSatisfiableException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(416), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withRetryableError) {}
export class RequestTimeoutException
  extends /*@__PURE__*/ S.TaggedError<RequestTimeoutException>()(
    "RequestTimeoutException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(408),
  ).pipe(C.withTimeoutError, C.withRetryableError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withBadRequestError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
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
export class TooManyRequestsException
  extends /*@__PURE__*/ S.TaggedError<TooManyRequestsException>()("TooManyRequestsException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withThrottlingError, C.withRetryableError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type SequenceStoreId = string;
export type UploadId = string;
export interface AbortMultipartReadSetUploadRequest {
  sequenceStoreId: string;
  uploadId: string;
}
export interface AbortMultipartReadSetUploadResponse {}
export interface AcceptShareRequest {
  shareId: string;
}
export type ShareStatus = string;
export interface AcceptShareResponse {
  status?: string | undefined;
}
export type ReadSetId = string;
export type ReadSetIdList = string[];
export interface BatchDeleteReadSetRequest {
  ids: string[];
  sequenceStoreId: string;
}
export interface ReadSetBatchError {
  id: string;
  code: string;
  message: string;
}
export type ReadSetBatchErrorList = ReadSetBatchError[];
export interface BatchDeleteReadSetResponse {
  errors?: ReadSetBatchError[] | undefined;
}
export type ResourceId = string;
export interface CancelAnnotationImportRequest {
  jobId: string;
}
export interface CancelAnnotationImportResponse {}
export type RunId = string;
export interface CancelRunRequest {
  id: string;
}
export interface CancelRunResponse {}
export type BatchId = string;
export interface CancelRunBatchRequest {
  batchId: string;
}
export interface CancelRunBatchResponse {}
export interface CancelVariantImportRequest {
  jobId: string;
}
export interface CancelVariantImportResponse {}
export type ReadSetPartSource = string;
export interface CompleteReadSetUploadPartListItem {
  partNumber: number;
  partSource: string;
  checksum: string;
}
export type CompleteReadSetUploadPartList = CompleteReadSetUploadPartListItem[];
export interface CompleteMultipartReadSetUploadRequest {
  sequenceStoreId: string;
  uploadId: string;
  parts: CompleteReadSetUploadPartListItem[];
}
export interface CompleteMultipartReadSetUploadResponse {
  readSetId: string;
}
export type ReferenceArn = string;
export type ReferenceItem = { referenceArn: string };
export type StoreName = string;
export type Description = string;
export type TagKey = string;
export type TagValue = string;
export type TagMap = { [key: string]: string | undefined };
export type VersionName = string;
export type EncryptionType = string;
export interface SseConfig {
  type: string;
  keyArn?: string | undefined;
}
export type StoreFormat = string;
export type AnnotationType = string;
export type FormatToHeaderKey = string;
export type FormatToHeader = { [key: string]: string | undefined };
export type SchemaValueType = string;
export type SchemaItem = { [key: string]: string | undefined };
export type Schema = { [key: string]: string | undefined }[];
export interface TsvStoreOptions {
  annotationType?: string | undefined;
  formatToHeader?: { [key: string]: string | undefined } | undefined;
  schema?: { [key: string]: string | undefined }[] | undefined;
}
export type StoreOptions = { tsvStoreOptions: TsvStoreOptions };
export interface CreateAnnotationStoreRequest {
  reference?: ReferenceItem | undefined;
  name?: string | undefined;
  description?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  versionName?: string | undefined;
  sseConfig?: SseConfig | undefined;
  storeFormat: string;
  storeOptions?: StoreOptions | undefined;
}
export type StoreStatus = string;
export type CreationTime = Date;
export interface CreateAnnotationStoreResponse {
  id: string;
  reference?: ReferenceItem | undefined;
  storeFormat?: string | undefined;
  storeOptions?: StoreOptions | undefined;
  status: string;
  name: string;
  versionName: string;
  creationTime: Date;
}
export interface TsvVersionOptions {
  annotationType?: string | undefined;
  formatToHeader?: { [key: string]: string | undefined } | undefined;
  schema?: { [key: string]: string | undefined }[] | undefined;
}
export type VersionOptions = { tsvVersionOptions: TsvVersionOptions };
export interface CreateAnnotationStoreVersionRequest {
  name: string;
  versionName: string;
  description?: string | undefined;
  versionOptions?: VersionOptions | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type VersionStatus = string;
export interface CreateAnnotationStoreVersionResponse {
  id: string;
  versionName: string;
  storeId: string;
  versionOptions?: VersionOptions | undefined;
  name: string;
  status: string;
  creationTime: Date;
}
export type ConfigurationName = string;
export type ConfigurationDescription = string;
export type SecurityGroupId = string;
export type SecurityGroupIds = string[];
export type SubnetId = string;
export type SubnetIds = string[];
export type AwsAccountId = string;
export interface VpcConfig {
  securityGroupIds?: string[] | undefined;
  subnetIds?: string[] | undefined;
  vpcOwnerAccountId?: string | undefined;
}
export interface RunConfigurations {
  vpcConfig?: VpcConfig | undefined;
}
export type ConfigurationRequestId = string;
export interface CreateConfigurationRequest {
  name: string;
  description?: string | undefined;
  runConfigurations: RunConfigurations;
  tags?: { [key: string]: string | undefined } | undefined;
  requestId?: string | undefined;
}
export type ConfigurationArn = string;
export type ConfigurationUuid = string;
export type VpcId = string;
export interface VpcConfigResponse {
  securityGroupIds?: string[] | undefined;
  subnetIds?: string[] | undefined;
  vpcId?: string | undefined;
  vpcOwnerAccountId?: string | undefined;
}
export interface RunConfigurationsResponse {
  vpcConfig?: VpcConfigResponse | undefined;
}
export type ConfigurationStatus = string;
export type ConfigurationTimestamp = Date;
export interface CreateConfigurationResponse {
  arn?: string | undefined;
  uuid?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  runConfigurations?: RunConfigurationsResponse | undefined;
  status?: string | undefined;
  creationTime?: Date | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type ClientToken = string;
export type FileType = string;
export type SubjectId = string;
export type SampleId = string;
export type GeneratedFrom = string;
export type ReadSetName = string;
export type ReadSetDescription = string;
export interface CreateMultipartReadSetUploadRequest {
  sequenceStoreId: string;
  clientToken?: string | undefined;
  sourceFileType: string;
  subjectId: string;
  sampleId: string;
  generatedFrom?: string | undefined;
  referenceArn?: string | undefined;
  name: string;
  description?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface CreateMultipartReadSetUploadResponse {
  sequenceStoreId: string;
  uploadId: string;
  sourceFileType: string;
  subjectId: string;
  sampleId: string;
  generatedFrom?: string | undefined;
  referenceArn: string;
  name?: string | undefined;
  description?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  creationTime: Date;
}
export type ReferenceStoreName = string;
export type ReferenceStoreDescription = string;
export interface CreateReferenceStoreRequest {
  name: string;
  description?: string | undefined;
  sseConfig?: SseConfig | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export type ReferenceStoreId = string;
export type ReferenceStoreArn = string;
export interface CreateReferenceStoreResponse {
  id: string;
  arn: string;
  name?: string | undefined;
  description?: string | undefined;
  sseConfig?: SseConfig | undefined;
  creationTime: Date;
}
export type CacheBehavior = string;
export type S3UriForBucketOrObject = string;
export type UserCustomDescription = string;
export type UserCustomName = string;
export type RunCacheRequestId = string;
export interface CreateRunCacheRequest {
  cacheBehavior?: string | undefined;
  cacheS3Location: string;
  description?: string | undefined;
  name?: string | undefined;
  requestId?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  cacheBucketOwnerId?: string | undefined;
}
export type RunCacheArn = string;
export type RunCacheId = string;
export type RunCacheStatus = string;
export interface CreateRunCacheResponse {
  arn?: string | undefined;
  id?: string | undefined;
  status?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type RunGroupName = string;
export type RunGroupRequestId = string;
export interface CreateRunGroupRequest {
  name?: string | undefined;
  maxCpus?: number | undefined;
  maxRuns?: number | undefined;
  maxDuration?: number | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  requestId?: string | undefined;
  maxGpus?: number | undefined;
}
export type RunGroupArn = string;
export type RunGroupId = string;
export interface CreateRunGroupResponse {
  arn?: string | undefined;
  id?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type SequenceStoreName = string;
export type SequenceStoreDescription = string;
export type FallbackLocation = string;
export type ETagAlgorithmFamily = string;
export type PropagatedSetLevelTags = string[];
export type AccessLogLocation = string;
export interface S3AccessConfig {
  accessLogLocation?: string | undefined;
}
export interface CreateSequenceStoreRequest {
  name: string;
  description?: string | undefined;
  sseConfig?: SseConfig | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
  fallbackLocation?: string | undefined;
  eTagAlgorithmFamily?: string | undefined;
  propagatedSetLevelTags?: string[] | undefined;
  s3AccessConfig?: S3AccessConfig | undefined;
}
export type SequenceStoreArn = string;
export type SequenceStoreStatus = string;
export type SequenceStoreStatusMessage = string;
export type S3Uri = string;
export type S3AccessPointArn = string;
export interface SequenceStoreS3Access {
  s3Uri?: string | undefined;
  s3AccessPointArn?: string | undefined;
  accessLogLocation?: string | undefined;
}
export interface CreateSequenceStoreResponse {
  id: string;
  arn: string;
  name?: string | undefined;
  description?: string | undefined;
  sseConfig?: SseConfig | undefined;
  creationTime: Date;
  fallbackLocation?: string | undefined;
  eTagAlgorithmFamily?: string | undefined;
  status?: string | undefined;
  statusMessage?: string | undefined;
  propagatedSetLevelTags?: string[] | undefined;
  s3Access?: SequenceStoreS3Access | undefined;
}
export type ShareName = string;
export interface CreateShareRequest {
  resourceArn: string;
  principalSubscriber: string;
  shareName?: string | undefined;
}
export interface CreateShareResponse {
  shareId?: string | undefined;
  status?: string | undefined;
  shareName?: string | undefined;
}
export interface CreateVariantStoreRequest {
  reference: ReferenceItem;
  name?: string | undefined;
  description?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  sseConfig?: SseConfig | undefined;
}
export interface CreateVariantStoreResponse {
  id: string;
  reference?: ReferenceItem | undefined;
  status: string;
  name: string;
  creationTime: Date;
}
export type WorkflowName = string;
export type WorkflowDescription = string;
export type WorkflowEngine = string;
export type WorkflowDefinition = string;
export type WorkflowMain = string;
export type WorkflowParameterName = string;
export type WorkflowParameterDescription = string;
export interface WorkflowParameter {
  description?: string | undefined;
  optional?: boolean | undefined;
}
export type WorkflowParameterTemplate = { [key: string]: WorkflowParameter | undefined };
export type WorkflowRequestId = string;
export type Accelerators = string;
export type StorageType = string;
export type Uri = string;
export type EcrRepositoryPrefix = string;
export type UpstreamRepositoryPrefix = string;
export type SecretArn = string;
export interface RegistryMapping {
  upstreamRegistryUrl?: string | undefined;
  ecrRepositoryPrefix?: string | undefined;
  upstreamRepositoryPrefix?: string | undefined;
  ecrAccountId?: string | undefined;
  credentialArn?: string | undefined;
}
export type RegistryMappingsList = RegistryMapping[];
export interface ImageMapping {
  sourceImage?: string | undefined;
  destinationImage?: string | undefined;
}
export type ImageMappingsList = ImageMapping[];
export interface ContainerRegistryMap {
  registryMappings?: RegistryMapping[] | undefined;
  imageMappings?: ImageMapping[] | undefined;
}
export type ReadmeMarkdown = string;
export type ParameterTemplatePath = string;
export type ReadmePath = string;
export type ConnectionArn = string;
export type FullRepositoryId = string;
export type SourceReferenceType = string;
export type SourceReferenceValue = string;
export interface SourceReference {
  type: string;
  value: string;
}
export type ExcludeFilePatternList = string[];
export interface DefinitionRepository {
  connectionArn: string;
  fullRepositoryId: string;
  sourceReference?: SourceReference | undefined;
  excludeFilePatterns?: string[] | undefined;
}
export type WorkflowBucketOwnerId = string;
export type S3UriForObject = string;
export interface CreateWorkflowRequest {
  name?: string | undefined;
  description?: string | undefined;
  engine?: string | undefined;
  definitionZip?: Uint8Array | undefined;
  definitionUri?: string | undefined;
  main?: string | undefined;
  parameterTemplate?: { [key: string]: WorkflowParameter | undefined } | undefined;
  storageCapacity?: number | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  requestId?: string | undefined;
  accelerators?: string | undefined;
  storageType?: string | undefined;
  containerRegistryMap?: ContainerRegistryMap | undefined;
  containerRegistryMapUri?: string | undefined;
  readmeMarkdown?: string | undefined;
  parameterTemplatePath?: string | undefined;
  readmePath?: string | undefined;
  definitionRepository?: DefinitionRepository | undefined;
  workflowBucketOwnerId?: string | undefined;
  readmeUri?: string | undefined;
}
export type WorkflowArn = string;
export type WorkflowId = string;
export type WorkflowStatus = string;
export type WorkflowUuid = string;
export interface CreateWorkflowResponse {
  arn?: string | undefined;
  id?: string | undefined;
  status?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  uuid?: string | undefined;
}
export type WorkflowVersionName = string;
export type WorkflowVersionDescription = string;
export interface CreateWorkflowVersionRequest {
  workflowId: string;
  versionName: string;
  definitionZip?: Uint8Array | undefined;
  definitionUri?: string | undefined;
  accelerators?: string | undefined;
  description?: string | undefined;
  engine?: string | undefined;
  main?: string | undefined;
  parameterTemplate?: { [key: string]: WorkflowParameter | undefined } | undefined;
  requestId?: string | undefined;
  storageType?: string | undefined;
  storageCapacity?: number | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  workflowBucketOwnerId?: string | undefined;
  containerRegistryMap?: ContainerRegistryMap | undefined;
  containerRegistryMapUri?: string | undefined;
  readmeMarkdown?: string | undefined;
  parameterTemplatePath?: string | undefined;
  readmePath?: string | undefined;
  definitionRepository?: DefinitionRepository | undefined;
  readmeUri?: string | undefined;
}
export type WorkflowVersionArn = string;
export interface CreateWorkflowVersionResponse {
  arn?: string | undefined;
  workflowId?: string | undefined;
  versionName?: string | undefined;
  status?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  uuid?: string | undefined;
}
export interface DeleteAnnotationStoreRequest {
  name: string;
  force?: boolean | undefined;
}
export interface DeleteAnnotationStoreResponse {
  status: string;
}
export type VersionList = string[];
export interface DeleteAnnotationStoreVersionsRequest {
  name: string;
  versions: string[];
  force?: boolean | undefined;
}
export interface VersionDeleteError {
  versionName: string;
  message: string;
}
export type VersionDeleteErrorList = VersionDeleteError[];
export interface DeleteAnnotationStoreVersionsResponse {
  errors?: VersionDeleteError[] | undefined;
}
export interface DeleteBatchRequest {
  batchId: string;
}
export interface DeleteBatchResponse {}
export interface DeleteConfigurationRequest {
  name: string;
}
export interface DeleteConfigurationResponse {}
export type ReferenceId = string;
export interface DeleteReferenceRequest {
  id: string;
  referenceStoreId: string;
}
export interface DeleteReferenceResponse {}
export interface DeleteReferenceStoreRequest {
  id: string;
}
export interface DeleteReferenceStoreResponse {}
export interface DeleteRunRequest {
  id: string;
}
export interface DeleteRunResponse {}
export interface DeleteRunBatchRequest {
  batchId: string;
}
export interface DeleteRunBatchResponse {}
export interface DeleteRunCacheRequest {
  id: string;
}
export interface DeleteRunCacheResponse {}
export interface DeleteRunGroupRequest {
  id: string;
}
export interface DeleteRunGroupResponse {}
export interface DeleteS3AccessPolicyRequest {
  s3AccessPointArn: string;
}
export interface DeleteS3AccessPolicyResponse {}
export interface DeleteSequenceStoreRequest {
  id: string;
}
export interface DeleteSequenceStoreResponse {}
export interface DeleteShareRequest {
  shareId: string;
}
export interface DeleteShareResponse {
  status?: string | undefined;
}
export interface DeleteVariantStoreRequest {
  name: string;
  force?: boolean | undefined;
}
export interface DeleteVariantStoreResponse {
  status: string;
}
export interface DeleteWorkflowRequest {
  id: string;
}
export interface DeleteWorkflowResponse {}
export interface DeleteWorkflowVersionRequest {
  workflowId: string;
  versionName: string;
}
export interface DeleteWorkflowVersionResponse {}
export interface GetAnnotationImportRequest {
  jobId: string;
}
export type Arn = string;
export type JobStatus = string;
export type JobStatusMsg = string;
export type UpdateTime = Date;
export type CompletionTime = Date;
export interface AnnotationImportItemDetail {
  source: string;
  jobStatus: string;
}
export type AnnotationImportItemDetails = AnnotationImportItemDetail[];
export type RunLeftNormalization = boolean;
export type Separator = string;
export type Encoding = string;
export type Quote = string;
export type QuoteAll = boolean;
export type EscapeChar = string;
export type EscapeQuotes = boolean;
export type CommentChar = string;
export type Header = boolean;
export type LineSep = string;
export interface ReadOptions {
  sep?: string | undefined;
  encoding?: string | undefined;
  quote?: string | undefined;
  quoteAll?: boolean | undefined;
  escape?: string | undefined;
  escapeQuotes?: boolean | undefined;
  comment?: string | undefined;
  header?: boolean | undefined;
  lineSep?: string | undefined;
}
export interface TsvOptions {
  readOptions?: ReadOptions | undefined;
}
export interface VcfOptions {
  ignoreQualField?: boolean | undefined;
  ignoreFilterField?: boolean | undefined;
}
export type FormatOptions =
  | { tsvOptions: TsvOptions; vcfOptions?: undefined }
  | { tsvOptions?: undefined; vcfOptions: VcfOptions };
export type AnnotationFieldMap = { [key: string]: string | undefined };
export interface GetAnnotationImportResponse {
  id: string;
  destinationName: string;
  versionName: string;
  roleArn: string;
  status: string;
  statusMessage: string;
  creationTime: Date;
  updateTime: Date;
  completionTime: Date;
  items: AnnotationImportItemDetail[];
  runLeftNormalization: boolean;
  formatOptions: FormatOptions;
  annotationFields?: { [key: string]: string | undefined } | undefined;
}
export interface GetAnnotationStoreRequest {
  name: string;
}
export type StatusMessage = string;
export interface GetAnnotationStoreResponse {
  id: string;
  reference: ReferenceItem;
  status: string;
  storeArn: string;
  name: string;
  description: string;
  sseConfig: SseConfig;
  creationTime: Date;
  updateTime: Date;
  tags: { [key: string]: string | undefined };
  storeOptions?: StoreOptions | undefined;
  storeFormat?: string | undefined;
  statusMessage: string;
  storeSizeBytes: number;
  numVersions: number;
}
export interface GetAnnotationStoreVersionRequest {
  name: string;
  versionName: string;
}
export interface GetAnnotationStoreVersionResponse {
  storeId: string;
  id: string;
  status: string;
  versionArn: string;
  name: string;
  versionName: string;
  description: string;
  creationTime: Date;
  updateTime: Date;
  tags: { [key: string]: string | undefined };
  versionOptions?: VersionOptions | undefined;
  statusMessage: string;
  versionSizeBytes: number;
}
export interface GetBatchRequest {
  batchId: string;
}
export type BatchArn = string;
export type BatchUuid = string;
export type BatchName = string;
export type BatchStatus = string;
export type WorkflowType = string;
export type RunRoleArn = string;
export type RunName = string;
export type NumericIdInArn = string;
export type RunParameters = unknown;
export type RunOutputUri = string;
export type RunLogLevel = string;
export type RunRetentionMode = string;
export type WorkflowOwnerId = string;
export type NetworkingMode = string;
export type SessionPolicy = string;
export type EngineSettings = unknown;
export type ScratchStorageMode = string;
export interface DefaultRunSetting {
  workflowId: string;
  workflowType?: string | undefined;
  roleArn: string;
  name?: string | undefined;
  cacheId?: string | undefined;
  cacheBehavior?: string | undefined;
  runGroupId?: string | undefined;
  priority?: number | undefined;
  parameters?: any | undefined;
  storageCapacity?: number | undefined;
  outputUri?: string | undefined;
  logLevel?: string | undefined;
  runTags?: { [key: string]: string | undefined } | undefined;
  retentionMode?: string | undefined;
  storageType?: string | undefined;
  workflowOwnerId?: string | undefined;
  outputBucketOwnerId?: string | undefined;
  workflowVersionName?: string | undefined;
  networkingMode?: string | undefined;
  configurationName?: string | undefined;
  sessionPolicy?: string | undefined;
  engineSettings?: any | undefined;
  scratchStorageMode?: string | undefined;
  requesterPaysEnabled?: boolean | undefined;
}
export interface SubmissionSummary {
  successfulStartSubmissionCount?: number | undefined;
  failedStartSubmissionCount?: number | undefined;
  pendingStartSubmissionCount?: number | undefined;
  successfulCancelSubmissionCount?: number | undefined;
  failedCancelSubmissionCount?: number | undefined;
  successfulDeleteSubmissionCount?: number | undefined;
  failedDeleteSubmissionCount?: number | undefined;
}
export interface RunSummary {
  pendingRunCount?: number | undefined;
  startingRunCount?: number | undefined;
  runningRunCount?: number | undefined;
  stoppingRunCount?: number | undefined;
  completedRunCount?: number | undefined;
  deletedRunCount?: number | undefined;
  failedRunCount?: number | undefined;
  cancelledRunCount?: number | undefined;
}
export type BatchTimestamp = Date;
export interface GetBatchResponse {
  id?: string | undefined;
  arn?: string | undefined;
  uuid?: string | undefined;
  name?: string | undefined;
  status?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  totalRuns?: number | undefined;
  defaultRunSetting?: DefaultRunSetting | undefined;
  submissionSummary?: SubmissionSummary | undefined;
  runSummary?: RunSummary | undefined;
  creationTime?: Date | undefined;
  submittedTime?: Date | undefined;
  processedTime?: Date | undefined;
  failedTime?: Date | undefined;
  failureReason?: string | undefined;
}
export interface GetConfigurationRequest {
  name: string;
}
export interface GetConfigurationResponse {
  arn?: string | undefined;
  uuid?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  runConfigurations?: RunConfigurationsResponse | undefined;
  status?: string | undefined;
  creationTime?: Date | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type ReadSetFile = string;
export interface GetReadSetRequest {
  id: string;
  sequenceStoreId: string;
  file?: string | undefined;
  partNumber: number;
}
export interface GetReadSetResponse {
  payload?: T.StreamingOutputBody | undefined;
}
export type ActivationJobId = string;
export interface GetReadSetActivationJobRequest {
  id: string;
  sequenceStoreId: string;
}
export type ReadSetActivationJobStatus = string;
export type JobStatusMessage = string;
export type ReadSetActivationJobItemStatus = string;
export interface ActivateReadSetSourceItem {
  readSetId: string;
  status: string;
  statusMessage?: string | undefined;
}
export type ActivateReadSetSourceList = ActivateReadSetSourceItem[];
export interface GetReadSetActivationJobResponse {
  id: string;
  sequenceStoreId: string;
  status: string;
  statusMessage?: string | undefined;
  creationTime: Date;
  completionTime?: Date | undefined;
  sources?: ActivateReadSetSourceItem[] | undefined;
}
export type ExportJobId = string;
export interface GetReadSetExportJobRequest {
  sequenceStoreId: string;
  id: string;
}
export type S3Destination = string;
export type ReadSetExportJobStatus = string;
export type ReadSetExportJobItemStatus = string;
export interface ExportReadSetDetail {
  id: string;
  status: string;
  statusMessage?: string | undefined;
}
export type ExportReadSetDetailList = ExportReadSetDetail[];
export interface GetReadSetExportJobResponse {
  id: string;
  sequenceStoreId: string;
  destination: string;
  status: string;
  statusMessage?: string | undefined;
  creationTime: Date;
  completionTime?: Date | undefined;
  readSets?: ExportReadSetDetail[] | undefined;
}
export type ImportJobId = string;
export interface GetReadSetImportJobRequest {
  id: string;
  sequenceStoreId: string;
}
export type RoleArn = string;
export type ReadSetImportJobStatus = string;
export interface SourceFiles {
  source1: string;
  source2?: string | undefined;
}
export type ReadSetImportJobItemStatus = string;
export interface ImportReadSetSourceItem {
  sourceFiles: SourceFiles;
  sourceFileType: string;
  status: string;
  statusMessage?: string | undefined;
  subjectId: string;
  sampleId: string;
  generatedFrom?: string | undefined;
  referenceArn?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  readSetId?: string | undefined;
}
export type ImportReadSetSourceList = ImportReadSetSourceItem[];
export interface GetReadSetImportJobResponse {
  id: string;
  sequenceStoreId: string;
  roleArn: string;
  status: string;
  statusMessage?: string | undefined;
  creationTime: Date;
  completionTime?: Date | undefined;
  sources: ImportReadSetSourceItem[];
}
export interface GetReadSetMetadataRequest {
  id: string;
  sequenceStoreId: string;
}
export type ReadSetArn = string;
export type ReadSetStatus = string;
export interface SequenceInformation {
  totalReadCount?: number | undefined;
  totalBaseCount?: number | undefined;
  generatedFrom?: string | undefined;
  alignment?: string | undefined;
}
export interface ReadSetS3Access {
  s3Uri?: string | undefined;
}
export interface FileInformation {
  totalParts?: number | undefined;
  partSize?: number | undefined;
  contentLength?: number | undefined;
  s3Access?: ReadSetS3Access | undefined;
}
export interface ReadSetFiles {
  source1?: FileInformation | undefined;
  source2?: FileInformation | undefined;
  index?: FileInformation | undefined;
}
export type ReadSetStatusMessage = string;
export type CreationType = string;
export type ETagAlgorithm = string;
export interface ETag {
  algorithm?: string | undefined;
  source1?: string | undefined;
  source2?: string | undefined;
}
export type CreationJobId = string;
export interface GetReadSetMetadataResponse {
  id: string;
  arn: string;
  sequenceStoreId: string;
  subjectId?: string | undefined;
  sampleId?: string | undefined;
  status: string;
  name?: string | undefined;
  description?: string | undefined;
  fileType: string;
  creationTime: Date;
  sequenceInformation?: SequenceInformation | undefined;
  referenceArn?: string | undefined;
  files?: ReadSetFiles | undefined;
  statusMessage?: string | undefined;
  creationType?: string | undefined;
  etag?: ETag | undefined;
  creationJobId?: string | undefined;
}
export type Range = string;
export type ReferenceFile = string;
export interface GetReferenceRequest {
  id: string;
  referenceStoreId: string;
  range?: string | undefined;
  partNumber: number;
  file?: string | undefined;
}
export interface GetReferenceResponse {
  payload?: T.StreamingOutputBody | undefined;
}
export interface GetReferenceImportJobRequest {
  id: string;
  referenceStoreId: string;
}
export type ReferenceImportJobStatus = string;
export type ReferenceImportJobItemStatus = string;
export type ReferenceName = string;
export type ReferenceDescription = string;
export interface ImportReferenceSourceItem {
  sourceFile?: string | undefined;
  status: string;
  statusMessage?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  referenceId?: string | undefined;
}
export type ImportReferenceSourceList = ImportReferenceSourceItem[];
export interface GetReferenceImportJobResponse {
  id: string;
  referenceStoreId: string;
  roleArn: string;
  status: string;
  statusMessage?: string | undefined;
  creationTime: Date;
  completionTime?: Date | undefined;
  sources: ImportReferenceSourceItem[];
}
export interface GetReferenceMetadataRequest {
  id: string;
  referenceStoreId: string;
}
export type Md5 = string;
export type ReferenceStatus = string;
export interface ReferenceFiles {
  source?: FileInformation | undefined;
  index?: FileInformation | undefined;
}
export type ReferenceCreationType = string;
export interface GetReferenceMetadataResponse {
  id: string;
  arn: string;
  referenceStoreId: string;
  md5: string;
  status?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  creationTime: Date;
  updateTime: Date;
  files?: ReferenceFiles | undefined;
  creationType?: string | undefined;
  creationJobId?: string | undefined;
}
export interface GetReferenceStoreRequest {
  id: string;
}
export interface GetReferenceStoreResponse {
  id: string;
  arn: string;
  name?: string | undefined;
  description?: string | undefined;
  sseConfig?: SseConfig | undefined;
  creationTime: Date;
}
export type RunExport = string;
export type RunExportList = string[];
export interface GetRunRequest {
  id: string;
  export?: string[] | undefined;
}
export type RunArn = string;
export type EngineVersion = string;
export type RunStatus = string;
export type WorkflowDigest = string;
export type RunResourceDigestKey = string;
export type RunResourceDigest = string;
export type RunResourceDigests = { [key: string]: string | undefined };
export type RunStartedBy = string;
export type RunTimestamp = Date;
export type RunStatusMessage = string;
export type RunFailureReason = string;
export type EngineLogStream = string;
export type RunLogStream = string;
export type ManifestLogStream = string;
export interface RunLogLocation {
  engineLogStream?: string | undefined;
  runLogStream?: string | undefined;
  manifestLogStream?: string | undefined;
}
export type RunUuid = string;
export interface ConfigurationDetails {
  name?: string | undefined;
  arn?: string | undefined;
  uuid?: string | undefined;
}
export type RunOutputUriPrefixMode = string;
export type RunParametersUriOrPresignedUrl = string;
export type RunResourceDigestsPresignedUrl = redacted.Redacted<string>;
export interface GetRunResponse {
  arn?: string | undefined;
  id?: string | undefined;
  cacheId?: string | undefined;
  cacheBehavior?: string | undefined;
  engineVersion?: string | undefined;
  status?: string | undefined;
  workflowId?: string | undefined;
  workflowType?: string | undefined;
  runId?: string | undefined;
  roleArn?: string | undefined;
  name?: string | undefined;
  runGroupId?: string | undefined;
  batchId?: string | undefined;
  priority?: number | undefined;
  definition?: string | undefined;
  digest?: string | undefined;
  parameters?: any | undefined;
  storageCapacity?: number | undefined;
  outputUri?: string | undefined;
  logLevel?: string | undefined;
  resourceDigests?: { [key: string]: string | undefined } | undefined;
  startedBy?: string | undefined;
  creationTime?: Date | undefined;
  startTime?: Date | undefined;
  stopTime?: Date | undefined;
  statusMessage?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  accelerators?: string | undefined;
  retentionMode?: string | undefined;
  failureReason?: string | undefined;
  logLocation?: RunLogLocation | undefined;
  uuid?: string | undefined;
  runOutputUri?: string | undefined;
  storageType?: string | undefined;
  workflowOwnerId?: string | undefined;
  workflowVersionName?: string | undefined;
  workflowUuid?: string | undefined;
  networkingMode?: string | undefined;
  scratchStorageMode?: string | undefined;
  configuration?: ConfigurationDetails | undefined;
  vpcConfig?: VpcConfigResponse | undefined;
  engineSettings?: any | undefined;
  sessionPolicy?: string | undefined;
  outputUriPrefixMode?: string | undefined;
  requesterPaysEnabled?: boolean | undefined;
  parametersUri?: string | undefined;
  resourceDigestsUri?: redacted.Redacted<string> | undefined;
}
export interface GetRunCacheRequest {
  id: string;
}
export type RunCacheTimestamp = Date;
export interface GetRunCacheResponse {
  arn?: string | undefined;
  cacheBehavior?: string | undefined;
  cacheBucketOwnerId?: string | undefined;
  cacheS3Uri?: string | undefined;
  creationTime?: Date | undefined;
  description?: string | undefined;
  id?: string | undefined;
  name?: string | undefined;
  status?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface GetRunGroupRequest {
  id: string;
}
export type RunGroupTimestamp = Date;
export interface GetRunGroupResponse {
  arn?: string | undefined;
  id?: string | undefined;
  name?: string | undefined;
  maxCpus?: number | undefined;
  maxRuns?: number | undefined;
  maxDuration?: number | undefined;
  creationTime?: Date | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  maxGpus?: number | undefined;
}
export type TaskId = string;
export interface GetRunTaskRequest {
  id: string;
  taskId: string;
}
export type TaskStatus = string;
export type TaskName = string;
export type TaskTimestamp = Date;
export type TaskStatusMessage = string;
export type TaskLogStream = string;
export type TaskInstanceType = string;
export type TaskFailureReason = string;
export type TaskImageDigest = string;
export interface ImageDetails {
  image?: string | undefined;
  imageDigest?: string | undefined;
  sourceImage?: string | undefined;
}
export type TaskUuid = string;
export interface GetRunTaskResponse {
  taskId?: string | undefined;
  status?: string | undefined;
  name?: string | undefined;
  cpus?: number | undefined;
  cacheHit?: boolean | undefined;
  cacheS3Uri?: string | undefined;
  memory?: number | undefined;
  creationTime?: Date | undefined;
  startTime?: Date | undefined;
  stopTime?: Date | undefined;
  statusMessage?: string | undefined;
  logStream?: string | undefined;
  gpus?: number | undefined;
  instanceType?: string | undefined;
  failureReason?: string | undefined;
  imageDetails?: ImageDetails | undefined;
  uuid?: string | undefined;
  networkingMode?: string | undefined;
  configuration?: ConfigurationDetails | undefined;
}
export interface GetS3AccessPolicyRequest {
  s3AccessPointArn: string;
}
export type StoreId = string;
export type StoreType = "SEQUENCE_STORE" | "REFERENCE_STORE" | (string & {});
export type S3AccessPolicy = string;
export interface GetS3AccessPolicyResponse {
  s3AccessPointArn?: string | undefined;
  storeId?: string | undefined;
  storeType?: StoreType | undefined;
  updateTime?: Date | undefined;
  s3AccessPolicy: string;
}
export interface GetSequenceStoreRequest {
  id: string;
}
export interface GetSequenceStoreResponse {
  id: string;
  arn: string;
  name?: string | undefined;
  description?: string | undefined;
  sseConfig?: SseConfig | undefined;
  creationTime: Date;
  fallbackLocation?: string | undefined;
  s3Access?: SequenceStoreS3Access | undefined;
  eTagAlgorithmFamily?: string | undefined;
  status?: string | undefined;
  statusMessage?: string | undefined;
  propagatedSetLevelTags?: string[] | undefined;
  updateTime?: Date | undefined;
}
export interface GetShareRequest {
  shareId: string;
}
export interface ShareDetails {
  shareId?: string | undefined;
  resourceArn?: string | undefined;
  resourceId?: string | undefined;
  principalSubscriber?: string | undefined;
  ownerId?: string | undefined;
  status?: string | undefined;
  statusMessage?: string | undefined;
  shareName?: string | undefined;
  creationTime?: Date | undefined;
  updateTime?: Date | undefined;
}
export interface GetShareResponse {
  share?: ShareDetails | undefined;
}
export interface GetVariantImportRequest {
  jobId: string;
}
export interface VariantImportItemDetail {
  source: string;
  jobStatus: string;
  statusMessage?: string | undefined;
}
export type VariantImportItemDetails = VariantImportItemDetail[];
export interface GetVariantImportResponse {
  id: string;
  destinationName: string;
  roleArn: string;
  status: string;
  statusMessage: string;
  creationTime: Date;
  updateTime: Date;
  completionTime?: Date | undefined;
  items: VariantImportItemDetail[];
  runLeftNormalization: boolean;
  annotationFields?: { [key: string]: string | undefined } | undefined;
}
export interface GetVariantStoreRequest {
  name: string;
}
export interface GetVariantStoreResponse {
  id: string;
  reference: ReferenceItem;
  status: string;
  storeArn: string;
  name: string;
  description: string;
  sseConfig: SseConfig;
  creationTime: Date;
  updateTime: Date;
  tags: { [key: string]: string | undefined };
  statusMessage: string;
  storeSizeBytes: number;
}
export type WorkflowExport = string;
export type WorkflowExportList = string[];
export interface GetWorkflowRequest {
  id: string;
  type?: string | undefined;
  export?: string[] | undefined;
  workflowOwnerId?: string | undefined;
}
export type WorkflowTimestamp = Date;
export type WorkflowStatusMessage = string;
export type WorkflowMetadataKey = string;
export type WorkflowMetadataValue = string;
export type WorkflowMetadata = { [key: string]: string | undefined };
export type ReadmeS3PresignedUrl = string;
export interface DefinitionRepositoryDetails {
  connectionArn?: string | undefined;
  fullRepositoryId?: string | undefined;
  sourceReference?: SourceReference | undefined;
  providerType?: string | undefined;
  providerEndpoint?: string | undefined;
}
export type WorkflowProfileName = string;
export type WorkflowProfileList = string[];
export type WorkflowProfileParameterTemplates = {
  [key: string]: { [key: string]: WorkflowParameter | undefined } | undefined;
};
export interface GetWorkflowResponse {
  arn?: string | undefined;
  id?: string | undefined;
  status?: string | undefined;
  type?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  engine?: string | undefined;
  definition?: string | undefined;
  main?: string | undefined;
  digest?: string | undefined;
  parameterTemplate?: { [key: string]: WorkflowParameter | undefined } | undefined;
  storageCapacity?: number | undefined;
  creationTime?: Date | undefined;
  statusMessage?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  metadata?: { [key: string]: string | undefined } | undefined;
  accelerators?: string | undefined;
  storageType?: string | undefined;
  uuid?: string | undefined;
  containerRegistryMap?:
    | (ContainerRegistryMap & {
        registryMappings: (RegistryMapping & {
          upstreamRegistryUrl: Uri;
          ecrRepositoryPrefix: EcrRepositoryPrefix;
        })[];
      })
    | undefined;
  readme?: string | undefined;
  definitionRepositoryDetails?: DefinitionRepositoryDetails | undefined;
  readmePath?: string | undefined;
  profiles?: string[] | undefined;
  profileParameterTemplates?:
    | { [key: string]: { [key: string]: WorkflowParameter | undefined } | undefined }
    | undefined;
}
export interface GetWorkflowVersionRequest {
  workflowId: string;
  versionName: string;
  type?: string | undefined;
  export?: string[] | undefined;
  workflowOwnerId?: string | undefined;
}
export interface GetWorkflowVersionResponse {
  arn?: string | undefined;
  workflowId?: string | undefined;
  versionName?: string | undefined;
  accelerators?: string | undefined;
  creationTime?: Date | undefined;
  description?: string | undefined;
  definition?: string | undefined;
  digest?: string | undefined;
  engine?: string | undefined;
  main?: string | undefined;
  metadata?: { [key: string]: string | undefined } | undefined;
  parameterTemplate?: { [key: string]: WorkflowParameter | undefined } | undefined;
  status?: string | undefined;
  statusMessage?: string | undefined;
  storageType?: string | undefined;
  storageCapacity?: number | undefined;
  type?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  uuid?: string | undefined;
  workflowBucketOwnerId?: string | undefined;
  containerRegistryMap?:
    | (ContainerRegistryMap & {
        registryMappings: (RegistryMapping & {
          upstreamRegistryUrl: Uri;
          ecrRepositoryPrefix: EcrRepositoryPrefix;
        })[];
      })
    | undefined;
  readme?: string | undefined;
  definitionRepositoryDetails?: DefinitionRepositoryDetails | undefined;
  readmePath?: string | undefined;
  profiles?: string[] | undefined;
  profileParameterTemplates?:
    | { [key: string]: { [key: string]: WorkflowParameter | undefined } | undefined }
    | undefined;
}
export type ResourceIdentifier = string;
export type IdList = string[];
export interface ListAnnotationImportJobsFilter {
  status?: string | undefined;
  storeName?: string | undefined;
}
export interface ListAnnotationImportJobsRequest {
  maxResults?: number | undefined;
  ids?: string[] | undefined;
  nextToken?: string | undefined;
  filter?: ListAnnotationImportJobsFilter | undefined;
}
export interface AnnotationImportJobItem {
  id: string;
  destinationName: string;
  versionName: string;
  roleArn: string;
  status: string;
  creationTime: Date;
  updateTime: Date;
  completionTime?: Date | undefined;
  runLeftNormalization?: boolean | undefined;
  annotationFields?: { [key: string]: string | undefined } | undefined;
}
export type AnnotationImportJobItems = AnnotationImportJobItem[];
export interface ListAnnotationImportJobsResponse {
  annotationImportJobs?: AnnotationImportJobItem[] | undefined;
  nextToken?: string | undefined;
}
export interface ListAnnotationStoresFilter {
  status?: string | undefined;
}
export interface ListAnnotationStoresRequest {
  ids?: string[] | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  filter?: ListAnnotationStoresFilter | undefined;
}
export interface AnnotationStoreItem {
  id: string;
  reference: ReferenceItem;
  status: string;
  storeArn: string;
  name: string;
  storeFormat: string;
  description: string;
  sseConfig: SseConfig;
  creationTime: Date;
  updateTime: Date;
  statusMessage: string;
  storeSizeBytes: number;
}
export type AnnotationStoreItems = AnnotationStoreItem[];
export interface ListAnnotationStoresResponse {
  annotationStores?: AnnotationStoreItem[] | undefined;
  nextToken?: string | undefined;
}
export interface ListAnnotationStoreVersionsFilter {
  status?: string | undefined;
}
export interface ListAnnotationStoreVersionsRequest {
  name: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  filter?: ListAnnotationStoreVersionsFilter | undefined;
}
export interface AnnotationStoreVersionItem {
  storeId: string;
  id: string;
  status: string;
  versionArn: string;
  name: string;
  versionName: string;
  description: string;
  creationTime: Date;
  updateTime: Date;
  statusMessage: string;
  versionSizeBytes: number;
}
export type AnnotationStoreVersionItems = AnnotationStoreVersionItem[];
export interface ListAnnotationStoreVersionsResponse {
  annotationStoreVersions?: AnnotationStoreVersionItem[] | undefined;
  nextToken?: string | undefined;
}
export type ListToken = string;
export interface ListBatchRequest {
  maxItems?: number | undefined;
  startingToken?: string | undefined;
  status?: string | undefined;
  name?: string | undefined;
  runGroupId?: string | undefined;
}
export interface BatchListItem {
  id?: string | undefined;
  name?: string | undefined;
  status?: string | undefined;
  createdAt?: Date | undefined;
  totalRuns?: number | undefined;
  workflowId?: string | undefined;
}
export type BatchList = BatchListItem[];
export interface ListBatchResponse {
  items?: BatchListItem[] | undefined;
  nextToken?: string | undefined;
}
export type ConfigurationListToken = string;
export interface ListConfigurationsRequest {
  maxResults?: number | undefined;
  startingToken?: string | undefined;
}
export interface ConfigurationListItem {
  arn?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  status?: string | undefined;
  creationTime?: Date | undefined;
}
export type ConfigurationList = ConfigurationListItem[];
export interface ListConfigurationsResponse {
  items?: ConfigurationListItem[] | undefined;
  nextToken?: string | undefined;
}
export type NextToken = string;
export interface ListMultipartReadSetUploadsRequest {
  sequenceStoreId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface MultipartReadSetUploadListItem {
  sequenceStoreId: string;
  uploadId: string;
  sourceFileType: string;
  subjectId: string;
  sampleId: string;
  generatedFrom: string;
  referenceArn: string;
  name?: string | undefined;
  description?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  creationTime: Date;
}
export type MultipartReadSetUploadList = MultipartReadSetUploadListItem[];
export interface ListMultipartReadSetUploadsResponse {
  nextToken?: string | undefined;
  uploads?: MultipartReadSetUploadListItem[] | undefined;
}
export interface ActivateReadSetFilter {
  status?: string | undefined;
  createdAfter?: Date | undefined;
  createdBefore?: Date | undefined;
}
export interface ListReadSetActivationJobsRequest {
  sequenceStoreId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  filter?: ActivateReadSetFilter | undefined;
}
export interface ActivateReadSetJobItem {
  id: string;
  sequenceStoreId: string;
  status: string;
  creationTime: Date;
  completionTime?: Date | undefined;
}
export type ActivateReadSetJobList = ActivateReadSetJobItem[];
export interface ListReadSetActivationJobsResponse {
  nextToken?: string | undefined;
  activationJobs?: ActivateReadSetJobItem[] | undefined;
}
export interface ExportReadSetFilter {
  status?: string | undefined;
  createdAfter?: Date | undefined;
  createdBefore?: Date | undefined;
}
export interface ListReadSetExportJobsRequest {
  sequenceStoreId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  filter?: ExportReadSetFilter | undefined;
}
export interface ExportReadSetJobDetail {
  id: string;
  sequenceStoreId: string;
  destination: string;
  status: string;
  creationTime: Date;
  completionTime?: Date | undefined;
}
export type ExportReadSetJobDetailList = ExportReadSetJobDetail[];
export interface ListReadSetExportJobsResponse {
  nextToken?: string | undefined;
  exportJobs?: ExportReadSetJobDetail[] | undefined;
}
export interface ImportReadSetFilter {
  status?: string | undefined;
  createdAfter?: Date | undefined;
  createdBefore?: Date | undefined;
}
export interface ListReadSetImportJobsRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  sequenceStoreId: string;
  filter?: ImportReadSetFilter | undefined;
}
export interface ImportReadSetJobItem {
  id: string;
  sequenceStoreId: string;
  roleArn: string;
  status: string;
  creationTime: Date;
  completionTime?: Date | undefined;
}
export type ImportReadSetJobList = ImportReadSetJobItem[];
export interface ListReadSetImportJobsResponse {
  nextToken?: string | undefined;
  importJobs?: ImportReadSetJobItem[] | undefined;
}
export type ReferenceArnFilter = string;
export interface ReadSetFilter {
  name?: string | undefined;
  status?: string | undefined;
  referenceArn?: string | undefined;
  createdAfter?: Date | undefined;
  createdBefore?: Date | undefined;
  sampleId?: string | undefined;
  subjectId?: string | undefined;
  generatedFrom?: string | undefined;
  creationType?: string | undefined;
}
export interface ListReadSetsRequest {
  sequenceStoreId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  filter?: ReadSetFilter | undefined;
}
export interface ReadSetListItem {
  id: string;
  arn: string;
  sequenceStoreId: string;
  subjectId?: string | undefined;
  sampleId?: string | undefined;
  status: string;
  name?: string | undefined;
  description?: string | undefined;
  referenceArn?: string | undefined;
  fileType: string;
  sequenceInformation?: SequenceInformation | undefined;
  creationTime: Date;
  statusMessage?: string | undefined;
  creationType?: string | undefined;
  etag?: ETag | undefined;
}
export type ReadSetList = ReadSetListItem[];
export interface ListReadSetsResponse {
  nextToken?: string | undefined;
  readSets: ReadSetListItem[];
}
export interface ReadSetUploadPartListFilter {
  createdAfter?: Date | undefined;
  createdBefore?: Date | undefined;
}
export interface ListReadSetUploadPartsRequest {
  sequenceStoreId: string;
  uploadId: string;
  partSource: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  filter?: ReadSetUploadPartListFilter | undefined;
}
export interface ReadSetUploadPartListItem {
  partNumber: number;
  partSize: number;
  partSource: string;
  checksum: string;
  creationTime?: Date | undefined;
  lastUpdatedTime?: Date | undefined;
}
export type ReadSetUploadPartList = ReadSetUploadPartListItem[];
export interface ListReadSetUploadPartsResponse {
  nextToken?: string | undefined;
  parts?: ReadSetUploadPartListItem[] | undefined;
}
export interface ImportReferenceFilter {
  status?: string | undefined;
  createdAfter?: Date | undefined;
  createdBefore?: Date | undefined;
}
export interface ListReferenceImportJobsRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  referenceStoreId: string;
  filter?: ImportReferenceFilter | undefined;
}
export interface ImportReferenceJobItem {
  id: string;
  referenceStoreId: string;
  roleArn: string;
  status: string;
  creationTime: Date;
  completionTime?: Date | undefined;
}
export type ImportReferenceJobList = ImportReferenceJobItem[];
export interface ListReferenceImportJobsResponse {
  nextToken?: string | undefined;
  importJobs?: ImportReferenceJobItem[] | undefined;
}
export interface ReferenceFilter {
  name?: string | undefined;
  md5?: string | undefined;
  createdAfter?: Date | undefined;
  createdBefore?: Date | undefined;
}
export interface ListReferencesRequest {
  referenceStoreId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  filter?: ReferenceFilter | undefined;
}
export interface ReferenceListItem {
  id: string;
  arn: string;
  referenceStoreId: string;
  md5: string;
  status?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  creationTime: Date;
  updateTime: Date;
}
export type ReferenceList = ReferenceListItem[];
export interface ListReferencesResponse {
  nextToken?: string | undefined;
  references: ReferenceListItem[];
}
export interface ReferenceStoreFilter {
  name?: string | undefined;
  createdAfter?: Date | undefined;
  createdBefore?: Date | undefined;
}
export interface ListReferenceStoresRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  filter?: ReferenceStoreFilter | undefined;
}
export interface ReferenceStoreDetail {
  arn: string;
  id: string;
  name?: string | undefined;
  description?: string | undefined;
  sseConfig?: SseConfig | undefined;
  creationTime: Date;
}
export type ReferenceStoreDetailList = ReferenceStoreDetail[];
export interface ListReferenceStoresResponse {
  nextToken?: string | undefined;
  referenceStores: ReferenceStoreDetail[];
}
export interface ListRunCachesRequest {
  maxResults?: number | undefined;
  startingToken?: string | undefined;
}
export interface RunCacheListItem {
  arn?: string | undefined;
  cacheBehavior?: string | undefined;
  cacheS3Uri?: string | undefined;
  creationTime?: Date | undefined;
  id?: string | undefined;
  name?: string | undefined;
  status?: string | undefined;
}
export type RunCacheList = RunCacheListItem[];
export interface ListRunCachesResponse {
  items?: RunCacheListItem[] | undefined;
  nextToken?: string | undefined;
}
export type RunGroupListToken = string;
export interface ListRunGroupsRequest {
  name?: string | undefined;
  startingToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface RunGroupListItem {
  arn?: string | undefined;
  id?: string | undefined;
  name?: string | undefined;
  maxCpus?: number | undefined;
  maxRuns?: number | undefined;
  maxDuration?: number | undefined;
  creationTime?: Date | undefined;
  maxGpus?: number | undefined;
}
export type RunGroupList = RunGroupListItem[];
export interface ListRunGroupsResponse {
  items?: RunGroupListItem[] | undefined;
  nextToken?: string | undefined;
}
export type RunListToken = string;
export interface ListRunsRequest {
  name?: string | undefined;
  runGroupId?: string | undefined;
  batchId?: string | undefined;
  startingToken?: string | undefined;
  maxResults?: number | undefined;
  status?: string | undefined;
}
export interface RunListItem {
  arn?: string | undefined;
  id?: string | undefined;
  status?: string | undefined;
  workflowId?: string | undefined;
  batchId?: string | undefined;
  name?: string | undefined;
  priority?: number | undefined;
  storageCapacity?: number | undefined;
  creationTime?: Date | undefined;
  startTime?: Date | undefined;
  stopTime?: Date | undefined;
  storageType?: string | undefined;
  workflowVersionName?: string | undefined;
  workflowName?: string | undefined;
}
export type RunList = RunListItem[];
export interface ListRunsResponse {
  items?: RunListItem[] | undefined;
  nextToken?: string | undefined;
}
export type SubmissionStatus = string;
export interface ListRunsInBatchRequest {
  batchId: string;
  maxItems?: number | undefined;
  startingToken?: string | undefined;
  submissionStatus?: string | undefined;
  runSettingId?: string | undefined;
  runId?: string | undefined;
}
export type RunSettingId = string;
export type SubmissionFailureReason = string;
export type SubmissionFailureMessage = string;
export interface RunBatchListItem {
  runSettingId?: string | undefined;
  runId?: string | undefined;
  runInternalUuid?: string | undefined;
  runArn?: string | undefined;
  submissionStatus?: string | undefined;
  submissionFailureReason?: string | undefined;
  submissionFailureMessage?: string | undefined;
}
export type RunBatchList = RunBatchListItem[];
export interface ListRunsInBatchResponse {
  runs?: RunBatchListItem[] | undefined;
  nextToken?: string | undefined;
}
export type TaskListToken = string;
export interface ListRunTasksRequest {
  id: string;
  status?: string | undefined;
  startingToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface TaskListItem {
  taskId?: string | undefined;
  status?: string | undefined;
  name?: string | undefined;
  cpus?: number | undefined;
  cacheHit?: boolean | undefined;
  cacheS3Uri?: string | undefined;
  memory?: number | undefined;
  creationTime?: Date | undefined;
  startTime?: Date | undefined;
  stopTime?: Date | undefined;
  gpus?: number | undefined;
  instanceType?: string | undefined;
  uuid?: string | undefined;
}
export type TaskList = TaskListItem[];
export interface ListRunTasksResponse {
  items?: TaskListItem[] | undefined;
  nextToken?: string | undefined;
}
export interface SequenceStoreFilter {
  name?: string | undefined;
  createdAfter?: Date | undefined;
  createdBefore?: Date | undefined;
  status?: string | undefined;
  updatedAfter?: Date | undefined;
  updatedBefore?: Date | undefined;
}
export interface ListSequenceStoresRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  filter?: SequenceStoreFilter | undefined;
}
export interface SequenceStoreDetail {
  arn: string;
  id: string;
  name?: string | undefined;
  description?: string | undefined;
  sseConfig?: SseConfig | undefined;
  creationTime: Date;
  fallbackLocation?: string | undefined;
  eTagAlgorithmFamily?: string | undefined;
  status?: string | undefined;
  statusMessage?: string | undefined;
  updateTime?: Date | undefined;
}
export type SequenceStoreDetailList = SequenceStoreDetail[];
export interface ListSequenceStoresResponse {
  nextToken?: string | undefined;
  sequenceStores: SequenceStoreDetail[];
}
export type ResourceOwner = string;
export type ArnList = string[];
export type StatusList = string[];
export type ShareResourceType = string;
export type TypeList = string[];
export interface Filter {
  resourceArns?: string[] | undefined;
  status?: string[] | undefined;
  type?: string[] | undefined;
}
export interface ListSharesRequest {
  resourceOwner: string;
  filter?: Filter | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type ShareDetailsList = ShareDetails[];
export interface ListSharesResponse {
  shares: ShareDetails[];
  nextToken?: string | undefined;
}
export type TagArn = string;
export interface ListTagsForResourceRequest {
  resourceArn: string;
}
export interface ListTagsForResourceResponse {
  tags: { [key: string]: string | undefined };
}
export interface ListVariantImportJobsFilter {
  status?: string | undefined;
  storeName?: string | undefined;
}
export interface ListVariantImportJobsRequest {
  maxResults?: number | undefined;
  ids?: string[] | undefined;
  nextToken?: string | undefined;
  filter?: ListVariantImportJobsFilter | undefined;
}
export interface VariantImportJobItem {
  id: string;
  destinationName: string;
  roleArn: string;
  status: string;
  creationTime: Date;
  updateTime: Date;
  completionTime?: Date | undefined;
  runLeftNormalization?: boolean | undefined;
  annotationFields?: { [key: string]: string | undefined } | undefined;
}
export type VariantImportJobItems = VariantImportJobItem[];
export interface ListVariantImportJobsResponse {
  variantImportJobs?: VariantImportJobItem[] | undefined;
  nextToken?: string | undefined;
}
export interface ListVariantStoresFilter {
  status?: string | undefined;
}
export interface ListVariantStoresRequest {
  maxResults?: number | undefined;
  ids?: string[] | undefined;
  nextToken?: string | undefined;
  filter?: ListVariantStoresFilter | undefined;
}
export interface VariantStoreItem {
  id: string;
  reference: ReferenceItem;
  status: string;
  storeArn: string;
  name: string;
  description: string;
  sseConfig: SseConfig;
  creationTime: Date;
  updateTime: Date;
  statusMessage: string;
  storeSizeBytes: number;
}
export type VariantStoreItems = VariantStoreItem[];
export interface ListVariantStoresResponse {
  variantStores?: VariantStoreItem[] | undefined;
  nextToken?: string | undefined;
}
export type WorkflowListToken = string;
export interface ListWorkflowsRequest {
  type?: string | undefined;
  name?: string | undefined;
  startingToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface WorkflowListItem {
  arn?: string | undefined;
  id?: string | undefined;
  name?: string | undefined;
  status?: string | undefined;
  type?: string | undefined;
  digest?: string | undefined;
  creationTime?: Date | undefined;
  metadata?: { [key: string]: string | undefined } | undefined;
}
export type WorkflowList = WorkflowListItem[];
export interface ListWorkflowsResponse {
  items?: WorkflowListItem[] | undefined;
  nextToken?: string | undefined;
}
export type WorkflowVersionListToken = string;
export interface ListWorkflowVersionsRequest {
  workflowId: string;
  type?: string | undefined;
  workflowOwnerId?: string | undefined;
  startingToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface WorkflowVersionListItem {
  arn?: string | undefined;
  workflowId?: string | undefined;
  versionName?: string | undefined;
  description?: string | undefined;
  status?: string | undefined;
  type?: string | undefined;
  digest?: string | undefined;
  creationTime?: Date | undefined;
  metadata?: { [key: string]: string | undefined } | undefined;
}
export type WorkflowVersionList = WorkflowVersionListItem[];
export interface ListWorkflowVersionsResponse {
  items?: WorkflowVersionListItem[] | undefined;
  nextToken?: string | undefined;
}
export interface PutS3AccessPolicyRequest {
  s3AccessPointArn: string;
  s3AccessPolicy: string;
}
export interface PutS3AccessPolicyResponse {
  s3AccessPointArn?: string | undefined;
  storeId?: string | undefined;
  storeType?: StoreType | undefined;
}
export interface AnnotationImportItemSource {
  source: string;
}
export type AnnotationImportItemSources = AnnotationImportItemSource[];
export interface StartAnnotationImportRequest {
  destinationName: string;
  roleArn: string;
  items: AnnotationImportItemSource[];
  versionName?: string | undefined;
  formatOptions?: FormatOptions | undefined;
  runLeftNormalization?: boolean | undefined;
  annotationFields?: { [key: string]: string | undefined } | undefined;
}
export interface StartAnnotationImportResponse {
  jobId: string;
}
export interface StartReadSetActivationJobSourceItem {
  readSetId: string;
}
export type StartReadSetActivationJobSourceList = StartReadSetActivationJobSourceItem[];
export interface StartReadSetActivationJobRequest {
  sequenceStoreId: string;
  clientToken?: string | undefined;
  sources: StartReadSetActivationJobSourceItem[];
}
export interface StartReadSetActivationJobResponse {
  id: string;
  sequenceStoreId: string;
  status: string;
  creationTime: Date;
}
export interface ExportReadSet {
  readSetId: string;
}
export type ExportReadSetList = ExportReadSet[];
export interface StartReadSetExportJobRequest {
  sequenceStoreId: string;
  destination: string;
  roleArn: string;
  clientToken?: string | undefined;
  sources: ExportReadSet[];
}
export interface StartReadSetExportJobResponse {
  id: string;
  sequenceStoreId: string;
  destination: string;
  status: string;
  creationTime: Date;
}
export interface StartReadSetImportJobSourceItem {
  sourceFiles: SourceFiles;
  sourceFileType: string;
  subjectId: string;
  sampleId: string;
  generatedFrom?: string | undefined;
  referenceArn?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type StartReadSetImportJobSourceList = StartReadSetImportJobSourceItem[];
export interface StartReadSetImportJobRequest {
  sequenceStoreId: string;
  roleArn: string;
  clientToken?: string | undefined;
  sources: StartReadSetImportJobSourceItem[];
}
export interface StartReadSetImportJobResponse {
  id: string;
  sequenceStoreId: string;
  roleArn: string;
  status: string;
  creationTime: Date;
}
export interface StartReferenceImportJobSourceItem {
  sourceFile: string;
  name: string;
  description?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type StartReferenceImportJobSourceList = StartReferenceImportJobSourceItem[];
export interface StartReferenceImportJobRequest {
  referenceStoreId: string;
  roleArn: string;
  clientToken?: string | undefined;
  sources: StartReferenceImportJobSourceItem[];
}
export interface StartReferenceImportJobResponse {
  id: string;
  referenceStoreId: string;
  roleArn: string;
  status: string;
  creationTime: Date;
}
export type RunRequestId = string;
export type RunParametersUri = string;
export interface StartRunRequest {
  workflowId?: string | undefined;
  workflowType?: string | undefined;
  runId?: string | undefined;
  roleArn: string;
  name?: string | undefined;
  cacheId?: string | undefined;
  cacheBehavior?: string | undefined;
  runGroupId?: string | undefined;
  priority?: number | undefined;
  parameters?: any | undefined;
  storageCapacity?: number | undefined;
  outputUri: string;
  logLevel?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  requestId?: string | undefined;
  retentionMode?: string | undefined;
  storageType?: string | undefined;
  workflowOwnerId?: string | undefined;
  workflowVersionName?: string | undefined;
  networkingMode?: string | undefined;
  scratchStorageMode?: string | undefined;
  configurationName?: string | undefined;
  sessionPolicy?: string | undefined;
  engineSettings?: any | undefined;
  outputUriPrefixMode?: string | undefined;
  requesterPaysEnabled?: boolean | undefined;
  parametersUri?: string | undefined;
}
export interface StartRunResponse {
  arn?: string | undefined;
  id?: string | undefined;
  status?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  uuid?: string | undefined;
  runOutputUri?: string | undefined;
  configuration?: ConfigurationDetails | undefined;
  networkingMode?: string | undefined;
}
export type BatchRequestId = string;
export interface InlineSetting {
  runSettingId: string;
  name?: string | undefined;
  outputUri?: string | undefined;
  priority?: number | undefined;
  parameters?: any | undefined;
  outputBucketOwnerId?: string | undefined;
  runTags?: { [key: string]: string | undefined } | undefined;
  engineSettings?: any | undefined;
  parametersUri?: string | undefined;
}
export type InlineSettings = InlineSetting[];
export type S3UriSettings = string;
export type BatchRunSettings =
  | { inlineSettings: InlineSetting[]; s3UriSettings?: undefined }
  | { inlineSettings?: undefined; s3UriSettings: string };
export interface StartRunBatchRequest {
  batchName?: string | undefined;
  requestId?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  defaultRunSetting: DefaultRunSetting;
  batchRunSettings: BatchRunSettings;
}
export interface StartRunBatchResponse {
  id?: string | undefined;
  arn?: string | undefined;
  status?: string | undefined;
  uuid?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface VariantImportItemSource {
  source: string;
}
export type VariantImportItemSources = VariantImportItemSource[];
export interface StartVariantImportRequest {
  destinationName: string;
  roleArn: string;
  items: VariantImportItemSource[];
  runLeftNormalization?: boolean | undefined;
  annotationFields?: { [key: string]: string | undefined } | undefined;
}
export interface StartVariantImportResponse {
  jobId: string;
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
export interface UpdateAnnotationStoreRequest {
  name: string;
  description?: string | undefined;
}
export interface UpdateAnnotationStoreResponse {
  id: string;
  reference: ReferenceItem;
  status: string;
  name: string;
  description: string;
  creationTime: Date;
  updateTime: Date;
  storeOptions?: StoreOptions | undefined;
  storeFormat?: string | undefined;
}
export interface UpdateAnnotationStoreVersionRequest {
  name: string;
  versionName: string;
  description?: string | undefined;
}
export interface UpdateAnnotationStoreVersionResponse {
  storeId: string;
  id: string;
  status: string;
  name: string;
  versionName: string;
  description: string;
  creationTime: Date;
  updateTime: Date;
}
export interface UpdateRunCacheRequest {
  cacheBehavior?: string | undefined;
  description?: string | undefined;
  id: string;
  name?: string | undefined;
}
export interface UpdateRunCacheResponse {}
export interface UpdateRunGroupRequest {
  id: string;
  name?: string | undefined;
  maxCpus?: number | undefined;
  maxRuns?: number | undefined;
  maxDuration?: number | undefined;
  maxGpus?: number | undefined;
}
export interface UpdateRunGroupResponse {}
export interface UpdateSequenceStoreRequest {
  id: string;
  name?: string | undefined;
  description?: string | undefined;
  clientToken?: string | undefined;
  fallbackLocation?: string | undefined;
  propagatedSetLevelTags?: string[] | undefined;
  s3AccessConfig?: S3AccessConfig | undefined;
}
export interface UpdateSequenceStoreResponse {
  id: string;
  arn: string;
  name?: string | undefined;
  description?: string | undefined;
  sseConfig?: SseConfig | undefined;
  creationTime: Date;
  updateTime?: Date | undefined;
  propagatedSetLevelTags?: string[] | undefined;
  status?: string | undefined;
  statusMessage?: string | undefined;
  fallbackLocation?: string | undefined;
  s3Access?: SequenceStoreS3Access | undefined;
  eTagAlgorithmFamily?: string | undefined;
}
export interface UpdateVariantStoreRequest {
  name: string;
  description?: string | undefined;
}
export interface UpdateVariantStoreResponse {
  id: string;
  reference: ReferenceItem;
  status: string;
  name: string;
  description: string;
  creationTime: Date;
  updateTime: Date;
}
export interface UpdateWorkflowRequest {
  id: string;
  name?: string | undefined;
  description?: string | undefined;
  storageType?: string | undefined;
  storageCapacity?: number | undefined;
  readmeMarkdown?: string | undefined;
}
export interface UpdateWorkflowResponse {}
export interface UpdateWorkflowVersionRequest {
  workflowId: string;
  versionName: string;
  description?: string | undefined;
  storageType?: string | undefined;
  storageCapacity?: number | undefined;
  readmeMarkdown?: string | undefined;
}
export interface UpdateWorkflowVersionResponse {}
export interface UploadReadSetPartRequest {
  sequenceStoreId: string;
  uploadId: string;
  partSource: string;
  partNumber: number;
  payload: T.StreamingInputBody;
}
export interface UploadReadSetPartResponse {
  checksum: string;
}
export type AbortMultipartReadSetUploadError =
  | AccessDeniedException
  | InternalServerException
  | NotSupportedOperationException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Stops a multipart read set upload into a sequence store and returns a response with no body if the operation is successful. To confirm that a multipart read set upload has been stopped, use the `ListMultipartReadSetUploads` API operation to view all active multipart read set uploads.
 */
export const abortMultipartReadSetUpload: API.OperationMethod<
  AbortMultipartReadSetUploadRequest & RegionInput,
  AbortMultipartReadSetUploadResponse,
  AbortMultipartReadSetUploadError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(88, __c11, 0) as any as S.Schema<AbortMultipartReadSetUploadRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<AbortMultipartReadSetUploadResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    NotSupportedOperationException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AbortMultipartReadSetUpload",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "AbortMultipartReadSetUpload",
}));

export type AcceptShareError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Accept a resource share request.
 */
export const acceptShare: API.OperationMethod<
  AcceptShareRequest & RegionInput,
  AcceptShareResponse,
  AcceptShareError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(168, __c21, 0) as any as S.Schema<AcceptShareRequest>,
  output: __S(176, __c22, 0) as any as S.Schema<AcceptShareResponse>,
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
  operationName: "AcceptShare",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "AcceptShare",
}));

export type BatchDeleteReadSetError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes one or more read sets. If the operation is successful, it returns a response with no body. If there is an error with deleting one of the read sets, the operation returns an error list. If the operation successfully deletes only a subset of files, it will return an error list for the remaining files that fail to be deleted. There is a limit of 100 read sets that can be deleted in each `BatchDeleteReadSet` API call.
 */
export const batchDeleteReadSet: API.OperationMethod<
  BatchDeleteReadSetRequest & RegionInput,
  BatchDeleteReadSetResponse,
  BatchDeleteReadSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(184, __c23, 0) as any as S.Schema<BatchDeleteReadSetRequest>,
  output: __S(187, __c23, 3) as any as S.Schema<BatchDeleteReadSetResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchDeleteReadSet",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "BatchDeleteReadSet",
}));

export type CancelAnnotationImportJobError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services HealthOmics variant stores and annotation stores are no longer open to new customers. Existing customers can continue to use the service as normal. For more information, see Amazon Web Services HealthOmics variant store and annotation store availability change.
 *
 * Cancels an annotation import job.
 */
export const cancelAnnotationImportJob: API.OperationMethod<
  CancelAnnotationImportRequest & RegionInput,
  CancelAnnotationImportResponse,
  CancelAnnotationImportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(200, __c25, 0) as any as S.Schema<CancelAnnotationImportRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<CancelAnnotationImportResponse>,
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
  operationName: "CancelAnnotationImportJob",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "CancelAnnotationImportJob",
}));

export type CancelRunError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Cancels a run using its ID and returns a response with no body if the operation is successful. To confirm that the run has been cancelled, use the `ListRuns` API operation to check that it is no longer listed.
 */
export const cancelRun: API.OperationMethod<
  CancelRunRequest & RegionInput,
  CancelRunResponse,
  CancelRunError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(208, __c26, 0) as any as S.Schema<CancelRunRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<CancelRunResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelRun",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "CancelRun",
}));

export type CancelRunBatchError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Cancels all runs within a specified batch. This operation prevents not-yet-submitted runs from starting and submits `CancelRun` requests for runs that have already started.
 *
 * Cancel is only allowed on batches in `PENDING`, `SUBMITTING`, or `INPROGRESS` state. Cancel operations are non-atomic and may be partially successful. Use `GetBatch` to review `successfulCancelSubmissionCount` and `failedCancelSubmissionCount` in the `submissionSummary`. Only one cancel or delete operation per batch is allowed at a time.
 */
export const cancelRunBatch: API.OperationMethod<
  CancelRunBatchRequest & RegionInput,
  CancelRunBatchResponse,
  CancelRunBatchError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(216, __c27, 0) as any as S.Schema<CancelRunBatchRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<CancelRunBatchResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelRunBatch",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "CancelRunBatch",
}));

export type CancelVariantImportJobError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services HealthOmics variant stores and annotation stores are no longer open to new customers. Existing customers can continue to use the service as normal. For more information, see Amazon Web Services HealthOmics variant store and annotation store availability change.
 *
 * Cancels a variant import job.
 */
export const cancelVariantImportJob: API.OperationMethod<
  CancelVariantImportRequest & RegionInput,
  CancelVariantImportResponse,
  CancelVariantImportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c28, 0) as any as S.Schema<CancelVariantImportRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<CancelVariantImportResponse>,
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
  operationName: "CancelVariantImportJob",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "CancelVariantImportJob",
}));

export type CompleteMultipartReadSetUploadError =
  | AccessDeniedException
  | InternalServerException
  | NotSupportedOperationException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Completes a multipart read set upload into a sequence store after you have initiated the upload process with `CreateMultipartReadSetUpload` and uploaded all read set parts using `UploadReadSetPart`. You must specify the parts you uploaded using the parts parameter. If the operation is successful, it returns the read set ID(s) of the uploaded read set(s).
 *
 * For more information, see Direct upload to a sequence store in the *Amazon Web Services HealthOmics User Guide*.
 */
export const completeMultipartReadSetUpload: API.OperationMethod<
  CompleteMultipartReadSetUploadRequest & RegionInput,
  CompleteMultipartReadSetUploadResponse,
  CompleteMultipartReadSetUploadError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(234, __c29, 2) as any as S.Schema<CompleteMultipartReadSetUploadRequest>,
  output: __S(240, __c30, 0) as any as S.Schema<CompleteMultipartReadSetUploadResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    NotSupportedOperationException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CompleteMultipartReadSetUpload",
  endpointHostPrefix: "storage-",
  telemetry: TELEMETRY,
  span: "CompleteMultipartReadSetUpload",
}));

export type CreateAnnotationStoreError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services HealthOmics variant stores and annotation stores are no longer open to new customers. Existing customers can continue to use the service as normal. For more information, see Amazon Web Services HealthOmics variant store and annotation store availability change.
 *
 * Creates an annotation store.
 */
export const createAnnotationStore: API.OperationMethod<
  CreateAnnotationStoreRequest & RegionInput,
  CreateAnnotationStoreResponse,
  CreateAnnotationStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(248, __c31, 0) as any as S.Schema<CreateAnnotationStoreRequest>,
  output: __S(249, __c31, 1) as any as S.Schema<CreateAnnotationStoreResponse>,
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
  operationName: "CreateAnnotationStore",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "CreateAnnotationStore",
}));

export type CreateAnnotationStoreVersionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new version of an annotation store.
 */
export const createAnnotationStoreVersion: API.OperationMethod<
  CreateAnnotationStoreVersionRequest & RegionInput,
  CreateAnnotationStoreVersionResponse,
  CreateAnnotationStoreVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(296, __c37, 0) as any as S.Schema<CreateAnnotationStoreVersionRequest>,
  output: __S(297, __c37, 1) as any as S.Schema<CreateAnnotationStoreVersionResponse>,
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
  operationName: "CreateAnnotationStoreVersion",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "CreateAnnotationStoreVersion",
}));

export type CreateConfigurationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Create a new configuration.
 */
export const createConfiguration: API.OperationMethod<
  CreateConfigurationRequest & RegionInput,
  CreateConfigurationResponse,
  CreateConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(314, __c39, 2) as any as S.Schema<CreateConfigurationRequest>,
  output: __S(321, __c40, 1) as any as S.Schema<CreateConfigurationResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateConfiguration",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "CreateConfiguration",
}));

export type CreateMultipartReadSetUploadError =
  | AccessDeniedException
  | InternalServerException
  | NotSupportedOperationException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Initiates a multipart read set upload for uploading partitioned source files into a sequence store. You can directly import source files from an EC2 instance and other local compute, or from an S3 bucket. To separate these source files into parts, use the `split` operation. Each part cannot be larger than 100 MB. If the operation is successful, it provides an `uploadId` which is required by the `UploadReadSetPart` API operation to upload parts into a sequence store.
 *
 * To continue uploading a multipart read set into your sequence store, you must use the `UploadReadSetPart` API operation to upload each part individually following the steps below:
 *
 * - Specify the `uploadId` obtained from the previous call to `CreateMultipartReadSetUpload`.
 *
 * - Upload parts for that `uploadId`.
 *
 * When you have finished uploading parts, use the `CompleteMultipartReadSetUpload` API to complete the multipart read set upload and to retrieve the final read set IDs in the response.
 *
 * To learn more about creating parts and the `split` operation, see Direct upload to a sequence store in the *Amazon Web Services HealthOmics User Guide*.
 */
export const createMultipartReadSetUpload: API.OperationMethod<
  CreateMultipartReadSetUploadRequest & RegionInput,
  CreateMultipartReadSetUploadResponse,
  CreateMultipartReadSetUploadError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(336, __c42, 0) as any as S.Schema<CreateMultipartReadSetUploadRequest>,
  output: __S(337, __c42, 1) as any as S.Schema<CreateMultipartReadSetUploadResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    NotSupportedOperationException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateMultipartReadSetUpload",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "CreateMultipartReadSetUpload",
}));

export type CreateReferenceStoreError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a reference store and returns metadata in JSON format. Reference stores are used to store reference genomes in FASTA format. A reference store is created when the first reference genome is imported. To import additional reference genomes from an Amazon S3 bucket, use the `StartReferenceImportJob` API operation.
 *
 * For more information, see Creating a HealthOmics reference store in the *Amazon Web Services HealthOmics User Guide*.
 */
export const createReferenceStore: API.OperationMethod<
  CreateReferenceStoreRequest & RegionInput,
  CreateReferenceStoreResponse,
  CreateReferenceStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(344, __c43, 0) as any as S.Schema<CreateReferenceStoreRequest>,
  output: __S(352, __c44, 0) as any as S.Schema<CreateReferenceStoreResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateReferenceStore",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "CreateReferenceStore",
}));

export type CreateRunCacheError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a run cache to store and reference task outputs from completed private runs. Specify an Amazon S3 location where Amazon Web Services HealthOmics saves the cached data. This data must be immediately accessible and not in an archived state. You can save intermediate task files to a run cache if they are declared as task outputs in the workflow definition file.
 *
 * For more information, see Call caching and Creating a run cache in the *Amazon Web Services HealthOmics User Guide*.
 */
export const createRunCache: API.OperationMethod<
  CreateRunCacheRequest & RegionInput,
  CreateRunCacheResponse,
  CreateRunCacheError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(360, __c45, 0) as any as S.Schema<CreateRunCacheRequest>,
  output: __S(361, __c45, 1) as any as S.Schema<CreateRunCacheResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateRunCache",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "CreateRunCache",
}));

export type CreateRunGroupError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a run group to limit the compute resources for the runs that are added to the group. Returns an ARN, ID, and tags for the run group.
 */
export const createRunGroup: API.OperationMethod<
  CreateRunGroupRequest & RegionInput,
  CreateRunGroupResponse,
  CreateRunGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(368, __c46, 0) as any as S.Schema<CreateRunGroupRequest>,
  output: __S(369, __c46, 1) as any as S.Schema<CreateRunGroupResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateRunGroup",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "CreateRunGroup",
}));

export type CreateSequenceStoreError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a sequence store and returns its metadata. Sequence stores are used to store sequence data files called read sets that are saved in FASTQ, BAM, uBAM, or CRAM formats. For aligned formats (BAM and CRAM), a sequence store can only use one reference genome. For unaligned formats (FASTQ and uBAM), a reference genome is not required. You can create multiple sequence stores per region per account.
 *
 * The following are optional parameters you can specify for your sequence store:
 *
 * - Use `s3AccessConfig` to configure your sequence store with S3 access logs (recommended).
 *
 * - Use `sseConfig` to define your own KMS key for encryption.
 *
 * - Use `eTagAlgorithmFamily` to define which algorithm to use for the HealthOmics eTag on objects.
 *
 * - Use `fallbackLocation` to define a backup location for storing files that have failed a direct upload.
 *
 * - Use `propagatedSetLevelTags` to configure tags that propagate to all objects in your store.
 *
 * For more information, see Creating a HealthOmics sequence store in the *Amazon Web Services HealthOmics User Guide*.
 */
export const createSequenceStore: API.OperationMethod<
  CreateSequenceStoreRequest & RegionInput,
  CreateSequenceStoreResponse,
  CreateSequenceStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(376, __c47, 0) as any as S.Schema<CreateSequenceStoreRequest>,
  output: __S(377, __c47, 1) as any as S.Schema<CreateSequenceStoreResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateSequenceStore",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "CreateSequenceStore",
}));

export type CreateShareError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a cross-account shared resource. The resource owner makes an offer to share the resource with the principal subscriber (an Amazon Web Services user with a different account than the resource owner).
 *
 * The following resources support cross-account sharing:
 *
 * - HealthOmics variant stores
 *
 * - HealthOmics annotation stores
 *
 * - Private workflows
 */
export const createShare: API.OperationMethod<
  CreateShareRequest & RegionInput,
  CreateShareResponse,
  CreateShareError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(400, __c50, 0) as any as S.Schema<CreateShareRequest>,
  output: __S(401, __c50, 1) as any as S.Schema<CreateShareResponse>,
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
  operationName: "CreateShare",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "CreateShare",
}));

export type CreateVariantStoreError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services HealthOmics variant stores and annotation stores are no longer open to new customers. Existing customers can continue to use the service as normal. For more information, see Amazon Web Services HealthOmics variant store and annotation store availability change.
 *
 * Creates a variant store.
 */
export const createVariantStore: API.OperationMethod<
  CreateVariantStoreRequest & RegionInput,
  CreateVariantStoreResponse,
  CreateVariantStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(408, __c51, 0) as any as S.Schema<CreateVariantStoreRequest>,
  output: __S(409, __c51, 1) as any as S.Schema<CreateVariantStoreResponse>,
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
  operationName: "CreateVariantStore",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "CreateVariantStore",
}));

export type CreateWorkflowError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a private workflow. Before you create a private workflow, you must create and configure these required resources:
 *
 * - *Workflow definition file:* A workflow definition file written in WDL, Nextflow, or CWL. The workflow definition specifies the inputs and outputs for runs that use the workflow. It also includes specifications for the runs and run tasks for your workflow, including compute and memory requirements. The workflow definition file must be in `.zip` format. For more information, see Workflow definition files in Amazon Web Services HealthOmics.
 *
 * - You can use Amazon Q CLI to build and validate your workflow definition files in WDL, Nextflow, and CWL. For more information, see Example prompts for Amazon Q CLI and the Amazon Web Services HealthOmics Agentic generative AI tutorial on GitHub.
 *
 * - *(Optional) Parameter template file:* A parameter template file written in JSON. Create the file to define the run parameters, or Amazon Web Services HealthOmics generates the parameter template for you. For more information, see Parameter template files for HealthOmics workflows.
 *
 * - *ECR container images:* Create container images for the workflow in a private ECR repository, or synchronize images from a supported upstream registry with your Amazon ECR private repository.
 *
 * - *(Optional) Sentieon licenses:* Request a Sentieon license to use the Sentieon software in private workflows.
 *
 * For more information, see Creating or updating a private workflow in Amazon Web Services HealthOmics in the *Amazon Web Services HealthOmics User Guide*.
 */
export const createWorkflow: API.OperationMethod<
  CreateWorkflowRequest & RegionInput,
  CreateWorkflowResponse,
  CreateWorkflowError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c52, 0) as any as S.Schema<CreateWorkflowRequest>,
  output: __S(417, __c52, 1) as any as S.Schema<CreateWorkflowResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateWorkflow",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "CreateWorkflow",
}));

export type CreateWorkflowVersionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new workflow version for the workflow that you specify with the `workflowId` parameter.
 *
 * When you create a new version of a workflow, you need to specify the configuration for the new version. It doesn't inherit any configuration values from the workflow.
 *
 * Provide a version name that is unique for this workflow. You cannot change the name after HealthOmics creates the version.
 *
 * Don't include any personally identifiable information (PII) in the version name. Version names appear in the workflow version ARN.
 *
 * For more information, see Workflow versioning in Amazon Web Services HealthOmics in the *Amazon Web Services HealthOmics User Guide*.
 */
export const createWorkflowVersion: API.OperationMethod<
  CreateWorkflowVersionRequest & RegionInput,
  CreateWorkflowVersionResponse,
  CreateWorkflowVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(440, __c55, 0) as any as S.Schema<CreateWorkflowVersionRequest>,
  output: __S(441, __c55, 1) as any as S.Schema<CreateWorkflowVersionResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateWorkflowVersion",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "CreateWorkflowVersion",
}));

export type DeleteAnnotationStoreError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services HealthOmics variant stores and annotation stores are no longer open to new customers. Existing customers can continue to use the service as normal. For more information, see Amazon Web Services HealthOmics variant store and annotation store availability change.
 *
 * Deletes an annotation store.
 */
export const deleteAnnotationStore: API.OperationMethod<
  DeleteAnnotationStoreRequest & RegionInput,
  DeleteAnnotationStoreResponse,
  DeleteAnnotationStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c56, 0) as any as S.Schema<DeleteAnnotationStoreRequest>,
  output: __S(456, __c57, 0) as any as S.Schema<DeleteAnnotationStoreResponse>,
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
  operationName: "DeleteAnnotationStore",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "DeleteAnnotationStore",
}));

export type DeleteAnnotationStoreVersionsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes one or multiple versions of an annotation store.
 */
export const deleteAnnotationStoreVersions: API.OperationMethod<
  DeleteAnnotationStoreVersionsRequest & RegionInput,
  DeleteAnnotationStoreVersionsResponse,
  DeleteAnnotationStoreVersionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(464, __c58, 0) as any as S.Schema<DeleteAnnotationStoreVersionsRequest>,
  output: __S(467, __c58, 3) as any as S.Schema<DeleteAnnotationStoreVersionsResponse>,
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
  operationName: "DeleteAnnotationStoreVersions",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "DeleteAnnotationStoreVersions",
}));

export type DeleteBatchError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a run batch resource and its associated metadata. This operation does not delete the individual workflow runs. To delete the runs, call `DeleteRunBatch` before calling `DeleteBatch`.
 *
 * `DeleteBatch` requires the batch to be in a terminal state: `PROCESSED`, `FAILED`, `CANCELLED`, `RUNS_DELETE_FAILED`, or `RUNS_DELETED`. After `DeleteBatch` completes, the batch metadata is no longer accessible. You cannot call `GetBatch`, `ListRunsInBatch`, `DeleteRunBatch`, or `CancelRunBatch` on a deleted batch.
 */
export const deleteBatch: API.OperationMethod<
  DeleteBatchRequest & RegionInput,
  DeleteBatchResponse,
  DeleteBatchError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(472, __c59, 0) as any as S.Schema<DeleteBatchRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<DeleteBatchResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteBatch",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "DeleteBatch",
}));

export type DeleteConfigurationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Delete an existing configuration.
 */
export const deleteConfiguration: API.OperationMethod<
  DeleteConfigurationRequest & RegionInput,
  DeleteConfigurationResponse,
  DeleteConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c60, 0) as any as S.Schema<DeleteConfigurationRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<DeleteConfigurationResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteConfiguration",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "DeleteConfiguration",
}));

export type DeleteReferenceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a reference genome and returns a response with no body if the operation is successful. The read set associated with the reference genome must first be deleted before deleting the reference genome. After the reference genome is deleted, you can delete the reference store using the `DeleteReferenceStore` API operation.
 *
 * For more information, see Deleting HealthOmics reference and sequence stores in the *Amazon Web Services HealthOmics User Guide*.
 */
export const deleteReference: API.OperationMethod<
  DeleteReferenceRequest & RegionInput,
  DeleteReferenceResponse,
  DeleteReferenceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(488, __c61, 0) as any as S.Schema<DeleteReferenceRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<DeleteReferenceResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteReference",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "DeleteReference",
}));

export type DeleteReferenceStoreError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a reference store and returns a response with no body if the operation is successful. You can only delete a reference store when it does not contain any reference genomes. To empty a reference store, use `DeleteReference`.
 *
 * For more information about your workflow status, see Deleting HealthOmics reference and sequence stores in the *Amazon Web Services HealthOmics User Guide*.
 */
export const deleteReferenceStore: API.OperationMethod<
  DeleteReferenceStoreRequest & RegionInput,
  DeleteReferenceStoreResponse,
  DeleteReferenceStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(496, __c62, 0) as any as S.Schema<DeleteReferenceStoreRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<DeleteReferenceStoreResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteReferenceStore",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "DeleteReferenceStore",
}));

export type DeleteRunError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a run and returns a response with no body if the operation is successful. You can only delete a run that has reached a `COMPLETED`, `FAILED`, or `CANCELLED` stage. A completed run has delivered an output, or was cancelled and resulted in no output. When you delete a run, only the metadata associated with the run is deleted. The run outputs remain in Amazon S3 and logs remain in CloudWatch.
 *
 * To verify that the workflow is deleted:
 *
 * - Use `ListRuns` to confirm the workflow no longer appears in the list.
 *
 * - Use `GetRun` to verify the workflow cannot be found.
 */
export const deleteRun: API.OperationMethod<
  DeleteRunRequest & RegionInput,
  DeleteRunResponse,
  DeleteRunError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(504, __c63, 0) as any as S.Schema<DeleteRunRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<DeleteRunResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteRun",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "DeleteRun",
}));

export type DeleteRunBatchError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the individual workflow runs within a batch. This operation is separate from `DeleteBatch`, which removes the batch metadata.
 *
 * Delete is only allowed on batches in `PROCESSED` or `CANCELLED` state. Delete operations are non-atomic and may be partially successful. Use `GetBatch` to review `successfulDeleteSubmissionCount` and `failedDeleteSubmissionCount` in the `submissionSummary`. Only one cancel or delete operation per batch is allowed at a time.
 */
export const deleteRunBatch: API.OperationMethod<
  DeleteRunBatchRequest & RegionInput,
  DeleteRunBatchResponse,
  DeleteRunBatchError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c64, 0) as any as S.Schema<DeleteRunBatchRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<DeleteRunBatchResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteRunBatch",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "DeleteRunBatch",
}));

export type DeleteRunCacheError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a run cache and returns a response with no body if the operation is successful. This action removes the cache metadata stored in the service account, but does not delete the data in Amazon S3. You can access the cache data in Amazon S3, for inspection or to troubleshoot issues. You can remove old cache data using standard S3 `Delete` operations.
 *
 * For more information, see Deleting a run cache in the *Amazon Web Services HealthOmics User Guide*.
 */
export const deleteRunCache: API.OperationMethod<
  DeleteRunCacheRequest & RegionInput,
  DeleteRunCacheResponse,
  DeleteRunCacheError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(520, __c65, 0) as any as S.Schema<DeleteRunCacheRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<DeleteRunCacheResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteRunCache",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "DeleteRunCache",
}));

export type DeleteRunGroupError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a run group and returns a response with no body if the operation is successful.
 *
 * To verify that the run group is deleted:
 *
 * - Use `ListRunGroups` to confirm the workflow no longer appears in the list.
 *
 * - Use `GetRunGroup` to verify the workflow cannot be found.
 */
export const deleteRunGroup: API.OperationMethod<
  DeleteRunGroupRequest & RegionInput,
  DeleteRunGroupResponse,
  DeleteRunGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(528, __c66, 0) as any as S.Schema<DeleteRunGroupRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<DeleteRunGroupResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteRunGroup",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "DeleteRunGroup",
}));

export type DeleteS3AccessPolicyError =
  | AccessDeniedException
  | InternalServerException
  | NotSupportedOperationException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an access policy for the specified store.
 */
export const deleteS3AccessPolicy: API.OperationMethod<
  DeleteS3AccessPolicyRequest & RegionInput,
  DeleteS3AccessPolicyResponse,
  DeleteS3AccessPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(536, __c67, 0) as any as S.Schema<DeleteS3AccessPolicyRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<DeleteS3AccessPolicyResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    NotSupportedOperationException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteS3AccessPolicy",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "DeleteS3AccessPolicy",
}));

export type DeleteSequenceStoreError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a sequence store and returns a response with no body if the operation is successful. You can only delete a sequence store when it does not contain any read sets.
 *
 * Use the `BatchDeleteReadSet` API operation to ensure that all read sets in the sequence store are deleted. When a sequence store is deleted, all tags associated with the store are also deleted.
 *
 * For more information, see Deleting HealthOmics reference and sequence stores in the *Amazon Web Services HealthOmics User Guide*.
 */
export const deleteSequenceStore: API.OperationMethod<
  DeleteSequenceStoreRequest & RegionInput,
  DeleteSequenceStoreResponse,
  DeleteSequenceStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c68, 0) as any as S.Schema<DeleteSequenceStoreRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<DeleteSequenceStoreResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteSequenceStore",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "DeleteSequenceStore",
}));

export type DeleteShareError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a resource share. If you are the resource owner, the subscriber will no longer have access to the shared resource. If you are the subscriber, this operation deletes your access to the share.
 */
export const deleteShare: API.OperationMethod<
  DeleteShareRequest & RegionInput,
  DeleteShareResponse,
  DeleteShareError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(552, __c69, 0) as any as S.Schema<DeleteShareRequest>,
  output: __S(176, __c22, 0) as any as S.Schema<DeleteShareResponse>,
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
  operationName: "DeleteShare",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "DeleteShare",
}));

export type DeleteVariantStoreError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services HealthOmics variant stores and annotation stores are no longer open to new customers. Existing customers can continue to use the service as normal. For more information, see Amazon Web Services HealthOmics variant store and annotation store availability change.
 *
 * Deletes a variant store.
 */
export const deleteVariantStore: API.OperationMethod<
  DeleteVariantStoreRequest & RegionInput,
  DeleteVariantStoreResponse,
  DeleteVariantStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(560, __c70, 0) as any as S.Schema<DeleteVariantStoreRequest>,
  output: __S(456, __c57, 0) as any as S.Schema<DeleteVariantStoreResponse>,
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
  operationName: "DeleteVariantStore",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "DeleteVariantStore",
}));

export type DeleteWorkflowError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a workflow by specifying its ID. This operation returns a response with no body if the deletion is successful.
 *
 * To verify that the workflow is deleted:
 *
 * - Use `ListWorkflows` to confirm the workflow no longer appears in the list.
 *
 * - Use `GetWorkflow` to verify the workflow cannot be found.
 */
export const deleteWorkflow: API.OperationMethod<
  DeleteWorkflowRequest & RegionInput,
  DeleteWorkflowResponse,
  DeleteWorkflowError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(568, __c71, 0) as any as S.Schema<DeleteWorkflowRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<DeleteWorkflowResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteWorkflow",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "DeleteWorkflow",
}));

export type DeleteWorkflowVersionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a workflow version. Deleting a workflow version doesn't affect any ongoing runs that are using the workflow version.
 *
 * For more information, see Workflow versioning in Amazon Web Services HealthOmics in the *Amazon Web Services HealthOmics User Guide*.
 */
export const deleteWorkflowVersion: API.OperationMethod<
  DeleteWorkflowVersionRequest & RegionInput,
  DeleteWorkflowVersionResponse,
  DeleteWorkflowVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(576, __c72, 0) as any as S.Schema<DeleteWorkflowVersionRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<DeleteWorkflowVersionResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteWorkflowVersion",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "DeleteWorkflowVersion",
}));

export type GetAnnotationImportJobError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services HealthOmics variant stores and annotation stores are no longer open to new customers. Existing customers can continue to use the service as normal. For more information, see Amazon Web Services HealthOmics variant store and annotation store availability change.
 *
 * Gets information about an annotation import job.
 */
export const getAnnotationImportJob: API.OperationMethod<
  GetAnnotationImportRequest & RegionInput,
  GetAnnotationImportResponse,
  GetAnnotationImportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(584, __c73, 0) as any as S.Schema<GetAnnotationImportRequest>,
  output: __S(587, __c73, 3) as any as S.Schema<GetAnnotationImportResponse>,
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
  operationName: "GetAnnotationImportJob",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "GetAnnotationImportJob",
}));

export type GetAnnotationStoreError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services HealthOmics variant stores and annotation stores are no longer open to new customers. Existing customers can continue to use the service as normal. For more information, see Amazon Web Services HealthOmics variant store and annotation store availability change.
 *
 * Gets information about an annotation store.
 */
export const getAnnotationStore: API.OperationMethod<
  GetAnnotationStoreRequest & RegionInput,
  GetAnnotationStoreResponse,
  GetAnnotationStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(600, __c75, 0) as any as S.Schema<GetAnnotationStoreRequest>,
  output: __S(601, __c75, 1) as any as S.Schema<GetAnnotationStoreResponse>,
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
  operationName: "GetAnnotationStore",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "GetAnnotationStore",
}));

export type GetAnnotationStoreVersionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the metadata for an annotation store version.
 */
export const getAnnotationStoreVersion: API.OperationMethod<
  GetAnnotationStoreVersionRequest & RegionInput,
  GetAnnotationStoreVersionResponse,
  GetAnnotationStoreVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c76, 0) as any as S.Schema<GetAnnotationStoreVersionRequest>,
  output: __S(609, __c76, 1) as any as S.Schema<GetAnnotationStoreVersionResponse>,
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
  operationName: "GetAnnotationStoreVersion",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "GetAnnotationStoreVersion",
}));

export type GetBatchError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves details and current status for a specific run batch, including submission progress and run execution counts.
 */
export const getBatch: API.OperationMethod<
  GetBatchRequest & RegionInput,
  GetBatchResponse,
  GetBatchError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(616, __c77, 0) as any as S.Schema<GetBatchRequest>,
  output: __S(619, __c77, 3) as any as S.Schema<GetBatchResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetBatch",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "GetBatch",
}));

export type GetConfigurationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieve configuration details for specified name.
 */
export const getConfiguration: API.OperationMethod<
  GetConfigurationRequest & RegionInput,
  GetConfigurationResponse,
  GetConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(632, __c79, 0) as any as S.Schema<GetConfigurationRequest>,
  output: __S(321, __c40, 1) as any as S.Schema<GetConfigurationResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetConfiguration",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "GetConfiguration",
}));

export type GetReadSetError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RangeNotSatisfiableException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves detailed information from parts of a read set and returns the read set in the same format that it was uploaded. You must have read sets uploaded to your sequence store in order to run this operation.
 */
export const getReadSet: API.OperationMethod<
  GetReadSetRequest & RegionInput,
  GetReadSetResponse,
  GetReadSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(640, __c80, 0) as any as S.Schema<GetReadSetRequest>,
  output: __S(648, __c81, 0) as any as S.Schema<GetReadSetResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RangeNotSatisfiableException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetReadSet",
  endpointHostPrefix: "storage-",
  telemetry: TELEMETRY,
  span: "GetReadSet",
}));

export type GetReadSetActivationJobError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns detailed information about the status of a read set activation job in JSON format.
 */
export const getReadSetActivationJob: API.OperationMethod<
  GetReadSetActivationJobRequest & RegionInput,
  GetReadSetActivationJobResponse,
  GetReadSetActivationJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(656, __c82, 0) as any as S.Schema<GetReadSetActivationJobRequest>,
  output: __S(659, __c82, 3) as any as S.Schema<GetReadSetActivationJobResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetReadSetActivationJob",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "GetReadSetActivationJob",
}));

export type GetReadSetExportJobError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves status information about a read set export job and returns the data in JSON format. Use this operation to actively monitor the progress of an export job.
 */
export const getReadSetExportJob: API.OperationMethod<
  GetReadSetExportJobRequest & RegionInput,
  GetReadSetExportJobResponse,
  GetReadSetExportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(664, __c83, 0) as any as S.Schema<GetReadSetExportJobRequest>,
  output: __S(667, __c83, 3) as any as S.Schema<GetReadSetExportJobResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetReadSetExportJob",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "GetReadSetExportJob",
}));

export type GetReadSetImportJobError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets detailed and status information about a read set import job and returns the data in JSON format.
 */
export const getReadSetImportJob: API.OperationMethod<
  GetReadSetImportJobRequest & RegionInput,
  GetReadSetImportJobResponse,
  GetReadSetImportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(672, __c84, 0) as any as S.Schema<GetReadSetImportJobRequest>,
  output: __S(675, __c84, 3) as any as S.Schema<GetReadSetImportJobResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetReadSetImportJob",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "GetReadSetImportJob",
}));

export type GetReadSetMetadataError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the metadata for a read set from a sequence store in JSON format. This operation does not return tags. To retrieve the list of tags for a read set, use the `ListTagsForResource` API operation.
 */
export const getReadSetMetadata: API.OperationMethod<
  GetReadSetMetadataRequest & RegionInput,
  GetReadSetMetadataResponse,
  GetReadSetMetadataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(688, __c86, 0) as any as S.Schema<GetReadSetMetadataRequest>,
  output: __S(690, __c86, 2) as any as S.Schema<GetReadSetMetadataResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetReadSetMetadata",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "GetReadSetMetadata",
}));

export type GetReferenceError =
  | AccessDeniedException
  | InternalServerException
  | RangeNotSatisfiableException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Downloads parts of data from a reference genome and returns the reference file in the same format that it was uploaded.
 *
 * For more information, see Creating a HealthOmics reference store in the *Amazon Web Services HealthOmics User Guide*.
 */
export const getReference: API.OperationMethod<
  GetReferenceRequest & RegionInput,
  GetReferenceResponse,
  GetReferenceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(712, __c89, 0) as any as S.Schema<GetReferenceRequest>,
  output: __S(648, __c81, 0) as any as S.Schema<GetReferenceResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RangeNotSatisfiableException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetReference",
  endpointHostPrefix: "storage-",
  telemetry: TELEMETRY,
  span: "GetReference",
}));

export type GetReferenceImportJobError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Monitors the status of a reference import job. This operation can be called after calling the `StartReferenceImportJob` operation.
 */
export const getReferenceImportJob: API.OperationMethod<
  GetReferenceImportJobRequest & RegionInput,
  GetReferenceImportJobResponse,
  GetReferenceImportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(720, __c90, 0) as any as S.Schema<GetReferenceImportJobRequest>,
  output: __S(723, __c90, 3) as any as S.Schema<GetReferenceImportJobResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetReferenceImportJob",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "GetReferenceImportJob",
}));

export type GetReferenceMetadataError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves metadata for a reference genome. This operation returns the number of parts, part size, and MD5 of an entire file. This operation does not return tags. To retrieve the list of tags for a read set, use the `ListTagsForResource` API operation.
 */
export const getReferenceMetadata: API.OperationMethod<
  GetReferenceMetadataRequest & RegionInput,
  GetReferenceMetadataResponse,
  GetReferenceMetadataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(728, __c91, 0) as any as S.Schema<GetReferenceMetadataRequest>,
  output: __S(730, __c91, 2) as any as S.Schema<GetReferenceMetadataResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetReferenceMetadata",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "GetReferenceMetadata",
}));

export type GetReferenceStoreError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets information about a reference store.
 */
export const getReferenceStore: API.OperationMethod<
  GetReferenceStoreRequest & RegionInput,
  GetReferenceStoreResponse,
  GetReferenceStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(736, __c92, 0) as any as S.Schema<GetReferenceStoreRequest>,
  output: __S(352, __c44, 0) as any as S.Schema<GetReferenceStoreResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetReferenceStore",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "GetReferenceStore",
}));

export type GetRunError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets detailed information about a specific run using its ID.
 *
 * Amazon Web Services HealthOmics stores a configurable number of runs, as determined by service limits, that are available to the console and API. If `GetRun` does not return the requested run, you can find all run logs in the CloudWatch logs. For more information about viewing the run logs, see CloudWatch logs in the *Amazon Web Services HealthOmics User Guide*.
 */
export const getRun: API.OperationMethod<
  GetRunRequest & RegionInput,
  GetRunResponse,
  GetRunError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(744, __c93, 0) as any as S.Schema<GetRunRequest>,
  output: __S(746, __c93, 2) as any as S.Schema<GetRunResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRun",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "GetRun",
}));

export type GetRunCacheError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves detailed information about the specified run cache using its ID.
 *
 * For more information, see Call caching for Amazon Web Services HealthOmics runs in the *Amazon Web Services HealthOmics User Guide*.
 */
export const getRunCache: API.OperationMethod<
  GetRunCacheRequest & RegionInput,
  GetRunCacheResponse,
  GetRunCacheError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(760, __c95, 0) as any as S.Schema<GetRunCacheRequest>,
  output: __S(761, __c95, 1) as any as S.Schema<GetRunCacheResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRunCache",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "GetRunCache",
}));

export type GetRunGroupError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets information about a run group and returns its metadata.
 */
export const getRunGroup: API.OperationMethod<
  GetRunGroupRequest & RegionInput,
  GetRunGroupResponse,
  GetRunGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(768, __c96, 0) as any as S.Schema<GetRunGroupRequest>,
  output: __S(769, __c96, 1) as any as S.Schema<GetRunGroupResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRunGroup",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "GetRunGroup",
}));

export type GetRunTaskError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets detailed information about a run task using its ID.
 */
export const getRunTask: API.OperationMethod<
  GetRunTaskRequest & RegionInput,
  GetRunTaskResponse,
  GetRunTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(776, __c97, 0) as any as S.Schema<GetRunTaskRequest>,
  output: __S(778, __c97, 2) as any as S.Schema<GetRunTaskResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRunTask",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "GetRunTask",
}));

export type GetS3AccessPolicyError =
  | AccessDeniedException
  | InternalServerException
  | NotSupportedOperationException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves details about an access policy on a given store.
 */
export const getS3AccessPolicy: API.OperationMethod<
  GetS3AccessPolicyRequest & RegionInput,
  GetS3AccessPolicyResponse,
  GetS3AccessPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(784, __c98, 0) as any as S.Schema<GetS3AccessPolicyRequest>,
  output: __S(785, __c98, 1) as any as S.Schema<GetS3AccessPolicyResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    NotSupportedOperationException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetS3AccessPolicy",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "GetS3AccessPolicy",
}));

export type GetSequenceStoreError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves metadata for a sequence store using its ID and returns it in JSON format.
 */
export const getSequenceStore: API.OperationMethod<
  GetSequenceStoreRequest & RegionInput,
  GetSequenceStoreResponse,
  GetSequenceStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(792, __c99, 0) as any as S.Schema<GetSequenceStoreRequest>,
  output: __S(793, __c99, 1) as any as S.Schema<GetSequenceStoreResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSequenceStore",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "GetSequenceStore",
}));

export type GetShareError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the metadata for the specified resource share.
 */
export const getShare: API.OperationMethod<
  GetShareRequest & RegionInput,
  GetShareResponse,
  GetShareError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c100, 0) as any as S.Schema<GetShareRequest>,
  output: __S(801, __c100, 1) as any as S.Schema<GetShareResponse>,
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
  operationName: "GetShare",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "GetShare",
}));

export type GetVariantImportJobError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services HealthOmics variant stores and annotation stores are no longer open to new customers. Existing customers can continue to use the service as normal. For more information, see Amazon Web Services HealthOmics variant store and annotation store availability change.
 *
 * Gets information about a variant import job.
 */
export const getVariantImportJob: API.OperationMethod<
  GetVariantImportRequest & RegionInput,
  GetVariantImportResponse,
  GetVariantImportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(816, __c102, 0) as any as S.Schema<GetVariantImportRequest>,
  output: __S(819, __c102, 3) as any as S.Schema<GetVariantImportResponse>,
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
  operationName: "GetVariantImportJob",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "GetVariantImportJob",
}));

export type GetVariantStoreError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Amazon Web Services HealthOmics variant stores and annotation stores are no longer open to new customers. Existing customers can continue to use the service as normal. For more information, see Amazon Web Services HealthOmics variant store and annotation store availability change.
 *
 * Gets information about a variant store.
 */
export const getVariantStore: API.OperationMethod<
  GetVariantStoreRequest & RegionInput,
  GetVariantStoreResponse,
  GetVariantStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(824, __c103, 0) as any as S.Schema<GetVariantStoreRequest>,
  output: __S(825, __c103, 1) as any as S.Schema<GetVariantStoreResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetVariantStore",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "GetVariantStore",
}));

export type GetWorkflowError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets all information about a workflow using its ID.
 *
 * If a workflow is shared with you, you cannot export the workflow.
 *
 * For more information about your workflow status, see Verify the workflow status in the *Amazon Web Services HealthOmics User Guide*.
 */
export const getWorkflow: API.OperationMethod<
  GetWorkflowRequest & RegionInput,
  GetWorkflowResponse,
  GetWorkflowError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(832, __c104, 0) as any as S.Schema<GetWorkflowRequest>,
  output: __S(833, __c104, 1) as any as S.Schema<GetWorkflowResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetWorkflow",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "GetWorkflow",
}));

export type GetWorkflowVersionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets information about a workflow version. For more information, see Workflow versioning in Amazon Web Services HealthOmics in the *Amazon Web Services HealthOmics User Guide*.
 */
export const getWorkflowVersion: API.OperationMethod<
  GetWorkflowVersionRequest & RegionInput,
  GetWorkflowVersionResponse,
  GetWorkflowVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(848, __c106, 0) as any as S.Schema<GetWorkflowVersionRequest>,
  output: __S(849, __c106, 1) as any as S.Schema<GetWorkflowVersionResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetWorkflowVersion",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "GetWorkflowVersion",
}));

export type ListAnnotationImportJobsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services HealthOmics variant stores and annotation stores are no longer open to new customers. Existing customers can continue to use the service as normal. For more information, see Amazon Web Services HealthOmics variant store and annotation store availability change.
 *
 * Retrieves a list of annotation import jobs.
 */
export const listAnnotationImportJobs: API.PaginatedOperationMethod<
  ListAnnotationImportJobsRequest & RegionInput,
  ListAnnotationImportJobsResponse,
  ListAnnotationImportJobsError,
  Credentials | HttpClient.HttpClient,
  AnnotationImportJobItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(856, __c107, 0) as any as S.Schema<ListAnnotationImportJobsRequest>,
  output: __S(859, __c107, 3) as any as S.Schema<ListAnnotationImportJobsResponse>,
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
  operationName: "ListAnnotationImportJobs",
  endpointHostPrefix: "analytics-",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "annotationImportJobs",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAnnotationImportJobs",
})) as any;

export type ListAnnotationStoresError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services HealthOmics variant stores and annotation stores are no longer open to new customers. Existing customers can continue to use the service as normal. For more information, see Amazon Web Services HealthOmics variant store and annotation store availability change.
 *
 * Retrieves a list of annotation stores.
 */
export const listAnnotationStores: API.PaginatedOperationMethod<
  ListAnnotationStoresRequest & RegionInput,
  ListAnnotationStoresResponse,
  ListAnnotationStoresError,
  Credentials | HttpClient.HttpClient,
  AnnotationStoreItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(872, __c109, 0) as any as S.Schema<ListAnnotationStoresRequest>,
  output: __S(875, __c109, 3) as any as S.Schema<ListAnnotationStoresResponse>,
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
  operationName: "ListAnnotationStores",
  endpointHostPrefix: "analytics-",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "annotationStores",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAnnotationStores",
})) as any;

export type ListAnnotationStoreVersionsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the versions of an annotation store.
 */
export const listAnnotationStoreVersions: API.PaginatedOperationMethod<
  ListAnnotationStoreVersionsRequest & RegionInput,
  ListAnnotationStoreVersionsResponse,
  ListAnnotationStoreVersionsError,
  Credentials | HttpClient.HttpClient,
  AnnotationStoreVersionItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(880, __c110, 0) as any as S.Schema<ListAnnotationStoreVersionsRequest>,
  output: __S(883, __c110, 3) as any as S.Schema<ListAnnotationStoreVersionsResponse>,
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
  operationName: "ListAnnotationStoreVersions",
  endpointHostPrefix: "analytics-",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "annotationStoreVersions",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAnnotationStoreVersions",
})) as any;

export type ListBatchError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of run batches in your account, with optional filtering by status, name, or run group. Results are paginated. Only one filter per call is supported.
 */
export const listBatch: API.PaginatedOperationMethod<
  ListBatchRequest & RegionInput,
  ListBatchResponse,
  ListBatchError,
  Credentials | HttpClient.HttpClient,
  BatchListItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(888, __c111, 0) as any as S.Schema<ListBatchRequest>,
  output: __S(891, __c111, 3) as any as S.Schema<ListBatchResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListBatch",
  endpointHostPrefix: "workflows-",
  pagination: {
    inputToken: "startingToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListBatch",
})) as any;

export type ListConfigurationsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * List all configurations for the account.
 */
export const listConfigurations: API.PaginatedOperationMethod<
  ListConfigurationsRequest & RegionInput,
  ListConfigurationsResponse,
  ListConfigurationsError,
  Credentials | HttpClient.HttpClient,
  ConfigurationListItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(896, __c112, 0) as any as S.Schema<ListConfigurationsRequest>,
  output: __S(899, __c112, 3) as any as S.Schema<ListConfigurationsResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListConfigurations",
  endpointHostPrefix: "workflows-",
  pagination: {
    inputToken: "startingToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListConfigurations",
})) as any;

export type ListMultipartReadSetUploadsError =
  | AccessDeniedException
  | InternalServerException
  | NotSupportedOperationException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists in-progress multipart read set uploads for a sequence store and returns it in a JSON formatted output. Multipart read set uploads are initiated by the `CreateMultipartReadSetUploads` API operation. This operation returns a response with no body when the upload is complete.
 */
export const listMultipartReadSetUploads: API.PaginatedOperationMethod<
  ListMultipartReadSetUploadsRequest & RegionInput,
  ListMultipartReadSetUploadsResponse,
  ListMultipartReadSetUploadsError,
  Credentials | HttpClient.HttpClient,
  MultipartReadSetUploadListItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(904, __c113, 0) as any as S.Schema<ListMultipartReadSetUploadsRequest>,
  output: __S(907, __c113, 3) as any as S.Schema<ListMultipartReadSetUploadsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    NotSupportedOperationException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListMultipartReadSetUploads",
  endpointHostPrefix: "control-storage-",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "uploads",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListMultipartReadSetUploads",
})) as any;

export type ListReadSetActivationJobsError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of read set activation jobs and returns the metadata in a JSON formatted output. To extract metadata from a read set activation job, use the `GetReadSetActivationJob` API operation.
 */
export const listReadSetActivationJobs: API.PaginatedOperationMethod<
  ListReadSetActivationJobsRequest & RegionInput,
  ListReadSetActivationJobsResponse,
  ListReadSetActivationJobsError,
  Credentials | HttpClient.HttpClient,
  ActivateReadSetJobItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(912, __c114, 0) as any as S.Schema<ListReadSetActivationJobsRequest>,
  output: __S(915, __c114, 3) as any as S.Schema<ListReadSetActivationJobsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListReadSetActivationJobs",
  endpointHostPrefix: "control-storage-",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "activationJobs",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListReadSetActivationJobs",
})) as any;

export type ListReadSetExportJobsError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of read set export jobs in a JSON formatted response. This API operation is used to check the status of a read set export job initiated by the `StartReadSetExportJob` API operation.
 */
export const listReadSetExportJobs: API.PaginatedOperationMethod<
  ListReadSetExportJobsRequest & RegionInput,
  ListReadSetExportJobsResponse,
  ListReadSetExportJobsError,
  Credentials | HttpClient.HttpClient,
  ExportReadSetJobDetail
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(928, __c116, 0) as any as S.Schema<ListReadSetExportJobsRequest>,
  output: __S(931, __c116, 3) as any as S.Schema<ListReadSetExportJobsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListReadSetExportJobs",
  endpointHostPrefix: "control-storage-",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "exportJobs",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListReadSetExportJobs",
})) as any;

export type ListReadSetImportJobsError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of read set import jobs and returns the data in JSON format.
 */
export const listReadSetImportJobs: API.PaginatedOperationMethod<
  ListReadSetImportJobsRequest & RegionInput,
  ListReadSetImportJobsResponse,
  ListReadSetImportJobsError,
  Credentials | HttpClient.HttpClient,
  ImportReadSetJobItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(936, __c117, 0) as any as S.Schema<ListReadSetImportJobsRequest>,
  output: __S(939, __c117, 3) as any as S.Schema<ListReadSetImportJobsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListReadSetImportJobs",
  endpointHostPrefix: "control-storage-",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "importJobs",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListReadSetImportJobs",
})) as any;

export type ListReadSetsError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of read sets from a sequence store ID and returns the metadata in JSON format.
 */
export const listReadSets: API.PaginatedOperationMethod<
  ListReadSetsRequest & RegionInput,
  ListReadSetsResponse,
  ListReadSetsError,
  Credentials | HttpClient.HttpClient,
  ReadSetListItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(945, __c118, 1) as any as S.Schema<ListReadSetsRequest>,
  output: __S(948, __c118, 4) as any as S.Schema<ListReadSetsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListReadSets",
  endpointHostPrefix: "control-storage-",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "readSets",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListReadSets",
})) as any;

export type ListReadSetUploadPartsError =
  | AccessDeniedException
  | InternalServerException
  | NotSupportedOperationException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all parts in a multipart read set upload for a sequence store and returns the metadata in a JSON formatted output.
 */
export const listReadSetUploadParts: API.PaginatedOperationMethod<
  ListReadSetUploadPartsRequest & RegionInput,
  ListReadSetUploadPartsResponse,
  ListReadSetUploadPartsError,
  Credentials | HttpClient.HttpClient,
  ReadSetUploadPartListItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(953, __c119, 1) as any as S.Schema<ListReadSetUploadPartsRequest>,
  output: __S(956, __c119, 4) as any as S.Schema<ListReadSetUploadPartsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    NotSupportedOperationException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListReadSetUploadParts",
  endpointHostPrefix: "control-storage-",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "parts",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListReadSetUploadParts",
})) as any;

export type ListReferenceImportJobsError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the metadata of one or more reference import jobs for a reference store.
 */
export const listReferenceImportJobs: API.PaginatedOperationMethod<
  ListReferenceImportJobsRequest & RegionInput,
  ListReferenceImportJobsResponse,
  ListReferenceImportJobsError,
  Credentials | HttpClient.HttpClient,
  ImportReferenceJobItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(960, __c120, 0) as any as S.Schema<ListReferenceImportJobsRequest>,
  output: __S(963, __c120, 3) as any as S.Schema<ListReferenceImportJobsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListReferenceImportJobs",
  endpointHostPrefix: "control-storage-",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "importJobs",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListReferenceImportJobs",
})) as any;

export type ListReferencesError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the metadata of one or more reference genomes in a reference store.
 *
 * For more information, see Creating a reference store in the *Amazon Web Services HealthOmics User Guide*.
 */
export const listReferences: API.PaginatedOperationMethod<
  ListReferencesRequest & RegionInput,
  ListReferencesResponse,
  ListReferencesError,
  Credentials | HttpClient.HttpClient,
  ReferenceListItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(969, __c121, 1) as any as S.Schema<ListReferencesRequest>,
  output: __S(972, __c121, 4) as any as S.Schema<ListReferencesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListReferences",
  endpointHostPrefix: "control-storage-",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "references",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListReferences",
})) as any;

export type ListReferenceStoresError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of reference stores linked to your account and returns their metadata in JSON format.
 *
 * For more information, see Creating a reference store in the *Amazon Web Services HealthOmics User Guide*.
 */
export const listReferenceStores: API.PaginatedOperationMethod<
  ListReferenceStoresRequest & RegionInput,
  ListReferenceStoresResponse,
  ListReferenceStoresError,
  Credentials | HttpClient.HttpClient,
  ReferenceStoreDetail
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(977, __c122, 1) as any as S.Schema<ListReferenceStoresRequest>,
  output: __S(980, __c122, 4) as any as S.Schema<ListReferenceStoresResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListReferenceStores",
  endpointHostPrefix: "control-storage-",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "referenceStores",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListReferenceStores",
})) as any;

export type ListRunCachesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of your run caches and the metadata for each cache.
 */
export const listRunCaches: API.PaginatedOperationMethod<
  ListRunCachesRequest & RegionInput,
  ListRunCachesResponse,
  ListRunCachesError,
  Credentials | HttpClient.HttpClient,
  RunCacheListItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(984, __c123, 0) as any as S.Schema<ListRunCachesRequest>,
  output: __S(987, __c123, 3) as any as S.Schema<ListRunCachesResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRunCaches",
  endpointHostPrefix: "workflows-",
  pagination: {
    inputToken: "startingToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRunCaches",
})) as any;

export type ListRunGroupsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of all run groups and returns the metadata for each run group.
 */
export const listRunGroups: API.PaginatedOperationMethod<
  ListRunGroupsRequest & RegionInput,
  ListRunGroupsResponse,
  ListRunGroupsError,
  Credentials | HttpClient.HttpClient,
  RunGroupListItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(992, __c124, 0) as any as S.Schema<ListRunGroupsRequest>,
  output: __S(995, __c124, 3) as any as S.Schema<ListRunGroupsResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRunGroups",
  endpointHostPrefix: "workflows-",
  pagination: {
    inputToken: "startingToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRunGroups",
})) as any;

export type ListRunsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of runs and returns each run's metadata and status.
 *
 * Amazon Web Services HealthOmics stores a configurable number of runs, as determined by service limits, that are available to the console and API. If the `ListRuns` response doesn't include specific runs that you expected, you can find all run logs in the CloudWatch logs. For more information about viewing the run logs, see CloudWatch logs in the *Amazon Web Services HealthOmics User Guide*.
 */
export const listRuns: API.PaginatedOperationMethod<
  ListRunsRequest & RegionInput,
  ListRunsResponse,
  ListRunsError,
  Credentials | HttpClient.HttpClient,
  RunListItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1000, __c125, 0) as any as S.Schema<ListRunsRequest>,
  output: __S(1003, __c125, 3) as any as S.Schema<ListRunsResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRuns",
  endpointHostPrefix: "workflows-",
  pagination: {
    inputToken: "startingToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRuns",
})) as any;

export type ListRunsInBatchError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a paginated list of individual workflow runs within a specific batch. Use this operation to map each `runSettingId` to its HealthOmics-generated `runId`, and to check the submission status of each run. Only one filter per call is supported.
 */
export const listRunsInBatch: API.PaginatedOperationMethod<
  ListRunsInBatchRequest & RegionInput,
  ListRunsInBatchResponse,
  ListRunsInBatchError,
  Credentials | HttpClient.HttpClient,
  RunBatchListItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1008, __c126, 0) as any as S.Schema<ListRunsInBatchRequest>,
  output: __S(1011, __c126, 3) as any as S.Schema<ListRunsInBatchResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRunsInBatch",
  endpointHostPrefix: "workflows-",
  pagination: {
    inputToken: "startingToken",
    outputToken: "nextToken",
    items: "runs",
    pageSize: "maxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRunsInBatch",
})) as any;

export type ListRunTasksError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of tasks and status information within their specified run. Use this operation to monitor runs and to identify which specific tasks have failed.
 */
export const listRunTasks: API.PaginatedOperationMethod<
  ListRunTasksRequest & RegionInput,
  ListRunTasksResponse,
  ListRunTasksError,
  Credentials | HttpClient.HttpClient,
  TaskListItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1016, __c127, 0) as any as S.Schema<ListRunTasksRequest>,
  output: __S(1019, __c127, 3) as any as S.Schema<ListRunTasksResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRunTasks",
  endpointHostPrefix: "workflows-",
  pagination: {
    inputToken: "startingToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRunTasks",
})) as any;

export type ListSequenceStoresError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of sequence stores and returns each sequence store's metadata.
 *
 * For more information, see Creating a HealthOmics sequence store in the *Amazon Web Services HealthOmics User Guide*.
 */
export const listSequenceStores: API.PaginatedOperationMethod<
  ListSequenceStoresRequest & RegionInput,
  ListSequenceStoresResponse,
  ListSequenceStoresError,
  Credentials | HttpClient.HttpClient,
  SequenceStoreDetail
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1025, __c128, 1) as any as S.Schema<ListSequenceStoresRequest>,
  output: __S(1028, __c128, 4) as any as S.Schema<ListSequenceStoresResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSequenceStores",
  endpointHostPrefix: "control-storage-",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "sequenceStores",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSequenceStores",
})) as any;

export type ListSharesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the resource shares associated with an account. Use the filter parameter to retrieve a specific subset of the shares.
 */
export const listShares: API.PaginatedOperationMethod<
  ListSharesRequest & RegionInput,
  ListSharesResponse,
  ListSharesError,
  Credentials | HttpClient.HttpClient,
  ShareDetails
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1033, __c129, 1) as any as S.Schema<ListSharesRequest>,
  output: __S(1035, __c129, 3) as any as S.Schema<ListSharesResponse>,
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
  operationName: "ListShares",
  endpointHostPrefix: "analytics-",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "shares",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListShares",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of tags for a resource.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1040, __c130, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(1041, __c130, 1) as any as S.Schema<ListTagsForResourceResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  endpointHostPrefix: "tags-",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type ListVariantImportJobsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services HealthOmics variant stores and annotation stores are no longer open to new customers. Existing customers can continue to use the service as normal. For more information, see Amazon Web Services HealthOmics variant store and annotation store availability change.
 *
 * Retrieves a list of variant import jobs.
 */
export const listVariantImportJobs: API.PaginatedOperationMethod<
  ListVariantImportJobsRequest & RegionInput,
  ListVariantImportJobsResponse,
  ListVariantImportJobsError,
  Credentials | HttpClient.HttpClient,
  VariantImportJobItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1048, __c131, 0) as any as S.Schema<ListVariantImportJobsRequest>,
  output: __S(1051, __c131, 3) as any as S.Schema<ListVariantImportJobsResponse>,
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
  operationName: "ListVariantImportJobs",
  endpointHostPrefix: "analytics-",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "variantImportJobs",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListVariantImportJobs",
})) as any;

export type ListVariantStoresError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services HealthOmics variant stores and annotation stores are no longer open to new customers. Existing customers can continue to use the service as normal. For more information, see Amazon Web Services HealthOmics variant store and annotation store availability change.
 *
 * Retrieves a list of variant stores.
 */
export const listVariantStores: API.PaginatedOperationMethod<
  ListVariantStoresRequest & RegionInput,
  ListVariantStoresResponse,
  ListVariantStoresError,
  Credentials | HttpClient.HttpClient,
  VariantStoreItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1056, __c132, 0) as any as S.Schema<ListVariantStoresRequest>,
  output: __S(1059, __c132, 3) as any as S.Schema<ListVariantStoresResponse>,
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
  operationName: "ListVariantStores",
  endpointHostPrefix: "analytics-",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "variantStores",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListVariantStores",
})) as any;

export type ListWorkflowsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of existing workflows. You can filter for specific workflows by their name and type. Using the type parameter, specify `PRIVATE` to retrieve a list of private workflows or specify `READY2RUN` for a list of all Ready2Run workflows. If you do not specify the type of workflow, this operation returns a list of existing workflows.
 */
export const listWorkflows: API.PaginatedOperationMethod<
  ListWorkflowsRequest & RegionInput,
  ListWorkflowsResponse,
  ListWorkflowsError,
  Credentials | HttpClient.HttpClient,
  WorkflowListItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1064, __c133, 0) as any as S.Schema<ListWorkflowsRequest>,
  output: __S(1067, __c133, 3) as any as S.Schema<ListWorkflowsResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListWorkflows",
  endpointHostPrefix: "workflows-",
  pagination: {
    inputToken: "startingToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListWorkflows",
})) as any;

export type ListWorkflowVersionsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the workflow versions for the specified workflow. For more information, see Workflow versioning in Amazon Web Services HealthOmics in the *Amazon Web Services HealthOmics User Guide*.
 */
export const listWorkflowVersions: API.PaginatedOperationMethod<
  ListWorkflowVersionsRequest & RegionInput,
  ListWorkflowVersionsResponse,
  ListWorkflowVersionsError,
  Credentials | HttpClient.HttpClient,
  WorkflowVersionListItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1072, __c134, 0) as any as S.Schema<ListWorkflowVersionsRequest>,
  output: __S(1075, __c134, 3) as any as S.Schema<ListWorkflowVersionsResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListWorkflowVersions",
  endpointHostPrefix: "workflows-",
  pagination: {
    inputToken: "startingToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListWorkflowVersions",
})) as any;

export type PutS3AccessPolicyError =
  | AccessDeniedException
  | InternalServerException
  | NotSupportedOperationException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Adds an access policy to the specified store.
 */
export const putS3AccessPolicy: API.OperationMethod<
  PutS3AccessPolicyRequest & RegionInput,
  PutS3AccessPolicyResponse,
  PutS3AccessPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1080, __c135, 0) as any as S.Schema<PutS3AccessPolicyRequest>,
  output: __S(1081, __c135, 1) as any as S.Schema<PutS3AccessPolicyResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    NotSupportedOperationException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutS3AccessPolicy",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "PutS3AccessPolicy",
}));

export type StartAnnotationImportJobError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services HealthOmics variant stores and annotation stores are no longer open to new customers. Existing customers can continue to use the service as normal. For more information, see Amazon Web Services HealthOmics variant store and annotation store availability change.
 *
 * Starts an annotation import job.
 */
export const startAnnotationImportJob: API.OperationMethod<
  StartAnnotationImportRequest & RegionInput,
  StartAnnotationImportResponse,
  StartAnnotationImportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1088, __c136, 0) as any as S.Schema<StartAnnotationImportRequest>,
  output: __S(1098, __c137, 2) as any as S.Schema<StartAnnotationImportResponse>,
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
  operationName: "StartAnnotationImportJob",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "StartAnnotationImportJob",
}));

export type StartReadSetActivationJobError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Activates an archived read set and returns its metadata in a JSON formatted output. Amazon Web Services HealthOmics automatically archives unused read sets after 30 days. To monitor the status of your read set activation job, use the `GetReadSetActivationJob` operation.
 *
 * To learn more, see Activating read sets in the *Amazon Web Services HealthOmics User Guide*.
 */
export const startReadSetActivationJob: API.OperationMethod<
  StartReadSetActivationJobRequest & RegionInput,
  StartReadSetActivationJobResponse,
  StartReadSetActivationJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<StartReadSetActivationJobRequest>,
  output: __S(1, __c0, 1) as any as S.Schema<StartReadSetActivationJobResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartReadSetActivationJob",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "StartReadSetActivationJob",
}));

export type StartReadSetExportJobError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts a read set export job. When the export job is finished, the read set is exported to an Amazon S3 bucket which can be retrieved using the `GetReadSetExportJob` API operation.
 *
 * To monitor the status of the export job, use the `ListReadSetExportJobs` API operation.
 */
export const startReadSetExportJob: API.OperationMethod<
  StartReadSetExportJobRequest & RegionInput,
  StartReadSetExportJobResponse,
  StartReadSetExportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(16, __c2, 0) as any as S.Schema<StartReadSetExportJobRequest>,
  output: __S(17, __c2, 1) as any as S.Schema<StartReadSetExportJobResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartReadSetExportJob",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "StartReadSetExportJob",
}));

export type StartReadSetImportJobError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Imports a read set from the sequence store. Read set import jobs support a maximum of 100 read sets of different types. Monitor the progress of your read set import job by calling the `GetReadSetImportJob` API operation.
 */
export const startReadSetImportJob: API.OperationMethod<
  StartReadSetImportJobRequest & RegionInput,
  StartReadSetImportJobResponse,
  StartReadSetImportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(26, __c3, 2) as any as S.Schema<StartReadSetImportJobRequest>,
  output: __S(27, __c3, 3) as any as S.Schema<StartReadSetImportJobResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartReadSetImportJob",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "StartReadSetImportJob",
}));

export type StartReferenceImportJobError =
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Imports a reference genome from Amazon S3 into a specified reference store. You can have multiple reference genomes in a reference store. You can only import reference genomes one at a time into each reference store. Monitor the status of your reference import job by using the `GetReferenceImportJob` API operation.
 */
export const startReferenceImportJob: API.OperationMethod<
  StartReferenceImportJobRequest & RegionInput,
  StartReferenceImportJobResponse,
  StartReferenceImportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(34, __c4, 2) as any as S.Schema<StartReferenceImportJobRequest>,
  output: __S(35, __c4, 3) as any as S.Schema<StartReferenceImportJobResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartReferenceImportJob",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "StartReferenceImportJob",
}));

export type StartRunError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts a new run and returns details about the run, or duplicates an existing run. A run is a single invocation of a workflow. If you provide request IDs, Amazon Web Services HealthOmics identifies duplicate requests and starts the run only once. Monitor the progress of the run by calling the `GetRun` API operation.
 *
 * To start a new run, the following inputs are required:
 *
 * - A service role ARN (`roleArn`).
 *
 * - The run's workflow ID (`workflowId`, not the `uuid` or `runId`).
 *
 * - An Amazon S3 location (`outputUri`) where the run outputs will be saved.
 *
 * - All required workflow parameters (`parameter`), which can include optional parameters from the parameter template. The run cannot include any parameters that are not defined in the parameter template. To see all possible parameters, use the `GetRun` API operation.
 *
 * - For runs with a `STATIC` (default) storage type, specify the required storage capacity (in gibibytes). A storage capacity value is not required for runs that use `DYNAMIC` storage.
 *
 * `StartRun` can also duplicate an existing run using the run's default values. You can modify these default values and/or add other optional inputs. To duplicate a run, the following inputs are required:
 *
 * - A service role ARN (`roleArn`).
 *
 * - The ID of the run to duplicate (`runId`).
 *
 * - An Amazon S3 location where the run outputs will be saved (`outputUri`).
 *
 * To learn more about the optional parameters for `StartRun`, see Starting a run in the *Amazon Web Services HealthOmics User Guide*.
 *
 * Use the `retentionMode` input to control how long the metadata for each run is stored in CloudWatch. There are two retention modes:
 *
 * - Specify `REMOVE` to automatically remove the oldest runs when you reach the maximum service retention limit for runs. It is recommended that you use the `REMOVE` mode to initiate major run requests so that your runs do not fail when you reach the limit.
 *
 * - The `retentionMode` is set to the `RETAIN` mode by default, which allows you to manually remove runs after reaching the maximum service retention limit. Under this setting, you cannot create additional runs until you remove the excess runs.
 *
 * To learn more about the retention modes, see Run retention mode in the *Amazon Web Services HealthOmics User Guide*.
 *
 * You can use Amazon Q CLI to analyze run logs and make performance optimization recommendations. To get started, see the Amazon Web Services HealthOmics MCP server on GitHub.
 */
export const startRun: API.OperationMethod<
  StartRunRequest & RegionInput,
  StartRunResponse,
  StartRunError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(40, __c5, 0) as any as S.Schema<StartRunRequest>,
  output: __S(41, __c5, 1) as any as S.Schema<StartRunResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartRun",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "StartRun",
}));

export type StartRunBatchError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts a batch of workflow runs. You can group up to 100,000 runs into a single batch that share a common configuration defined in `defaultRunSetting`. Per-run overrides can be provided either inline via `inlineSettings` (up to 100 runs) or via a JSON file stored in Amazon S3 via `s3UriSettings` (up to 100,000 runs).
 *
 * `StartRunBatch` validates common fields synchronously and returns immediately with a batch ID and status `CREATING`. The batch transitions to `PENDING` once initial setup completes. Runs are then submitted gradually and asynchronously at a rate governed by your `StartRun` throughput quota.
 */
export const startRunBatch: API.OperationMethod<
  StartRunBatchRequest & RegionInput,
  StartRunBatchResponse,
  StartRunBatchError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(51, __c6, 3) as any as S.Schema<StartRunBatchRequest>,
  output: __S(52, __c6, 4) as any as S.Schema<StartRunBatchResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartRunBatch",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "StartRunBatch",
}));

export type StartVariantImportJobError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services HealthOmics variant stores and annotation stores are no longer open to new customers. Existing customers can continue to use the service as normal. For more information, see Amazon Web Services HealthOmics variant store and annotation store availability change.
 *
 * Starts a variant import job.
 */
export const startVariantImportJob: API.OperationMethod<
  StartVariantImportRequest & RegionInput,
  StartVariantImportResponse,
  StartVariantImportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(56, __c7, 0) as any as S.Schema<StartVariantImportRequest>,
  output: __S(1098, __c137, 2) as any as S.Schema<StartVariantImportResponse>,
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
  operationName: "StartVariantImportJob",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "StartVariantImportJob",
}));

export type TagResourceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Tags a resource.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c8, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<TagResourceResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagResource",
  endpointHostPrefix: "tags-",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type UntagResourceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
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
  input: __S(72, __c9, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<UntagResourceResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  endpointHostPrefix: "tags-",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateAnnotationStoreError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services HealthOmics variant stores and annotation stores are no longer open to new customers. Existing customers can continue to use the service as normal. For more information, see Amazon Web Services HealthOmics variant store and annotation store availability change.
 *
 * Updates an annotation store.
 */
export const updateAnnotationStore: API.OperationMethod<
  UpdateAnnotationStoreRequest & RegionInput,
  UpdateAnnotationStoreResponse,
  UpdateAnnotationStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(80, __c10, 0) as any as S.Schema<UpdateAnnotationStoreRequest>,
  output: __S(81, __c10, 1) as any as S.Schema<UpdateAnnotationStoreResponse>,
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
  operationName: "UpdateAnnotationStore",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "UpdateAnnotationStore",
}));

export type UpdateAnnotationStoreVersionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the description of an annotation store version.
 */
export const updateAnnotationStoreVersion: API.OperationMethod<
  UpdateAnnotationStoreVersionRequest & RegionInput,
  UpdateAnnotationStoreVersionResponse,
  UpdateAnnotationStoreVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(104, __c13, 0) as any as S.Schema<UpdateAnnotationStoreVersionRequest>,
  output: __S(105, __c13, 1) as any as S.Schema<UpdateAnnotationStoreVersionResponse>,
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
  operationName: "UpdateAnnotationStoreVersion",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "UpdateAnnotationStoreVersion",
}));

export type UpdateRunCacheError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates a run cache using its ID and returns a response with no body if the operation is successful. You can update the run cache description, name, or the default run cache behavior with `CACHE_ON_FAILURE` or `CACHE_ALWAYS`. To confirm that your run cache settings have been properly updated, use the `GetRunCache` API operation.
 *
 * For more information, see How call caching works in the *Amazon Web Services HealthOmics User Guide*.
 */
export const updateRunCache: API.OperationMethod<
  UpdateRunCacheRequest & RegionInput,
  UpdateRunCacheResponse,
  UpdateRunCacheError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(112, __c14, 0) as any as S.Schema<UpdateRunCacheRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<UpdateRunCacheResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateRunCache",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "UpdateRunCache",
}));

export type UpdateRunGroupError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the settings of a run group and returns a response with no body if the operation is successful.
 *
 * You can update the following settings with `UpdateRunGroup`:
 *
 * - Maximum number of CPUs
 *
 * - Run time (measured in minutes)
 *
 * - Number of GPUs
 *
 * - Number of concurrent runs
 *
 * - Group name
 *
 * To confirm that the settings have been successfully updated, use the `ListRunGroups` or `GetRunGroup` API operations to verify that the desired changes have been made.
 */
export const updateRunGroup: API.OperationMethod<
  UpdateRunGroupRequest & RegionInput,
  UpdateRunGroupResponse,
  UpdateRunGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(120, __c15, 0) as any as S.Schema<UpdateRunGroupRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<UpdateRunGroupResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateRunGroup",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "UpdateRunGroup",
}));

export type UpdateSequenceStoreError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Update one or more parameters for the sequence store.
 */
export const updateSequenceStore: API.OperationMethod<
  UpdateSequenceStoreRequest & RegionInput,
  UpdateSequenceStoreResponse,
  UpdateSequenceStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c16, 0) as any as S.Schema<UpdateSequenceStoreRequest>,
  output: __S(129, __c16, 1) as any as S.Schema<UpdateSequenceStoreResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateSequenceStore",
  endpointHostPrefix: "control-storage-",
  telemetry: TELEMETRY,
  span: "UpdateSequenceStore",
}));

export type UpdateVariantStoreError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services HealthOmics variant stores and annotation stores are no longer open to new customers. Existing customers can continue to use the service as normal. For more information, see Amazon Web Services HealthOmics variant store and annotation store availability change.
 *
 * Updates a variant store.
 */
export const updateVariantStore: API.OperationMethod<
  UpdateVariantStoreRequest & RegionInput,
  UpdateVariantStoreResponse,
  UpdateVariantStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(136, __c17, 0) as any as S.Schema<UpdateVariantStoreRequest>,
  output: __S(137, __c17, 1) as any as S.Schema<UpdateVariantStoreResponse>,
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
  operationName: "UpdateVariantStore",
  endpointHostPrefix: "analytics-",
  telemetry: TELEMETRY,
  span: "UpdateVariantStore",
}));

export type UpdateWorkflowError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates information about a workflow.
 *
 * You can update the following workflow information:
 *
 * - Name
 *
 * - Description
 *
 * - Default storage type
 *
 * - Default storage capacity (with workflow ID)
 *
 * This operation returns a response with no body if the operation is successful. You can check the workflow updates by calling the `GetWorkflow` API operation.
 *
 * For more information, see Update a private workflow in the *Amazon Web Services HealthOmics User Guide*.
 */
export const updateWorkflow: API.OperationMethod<
  UpdateWorkflowRequest & RegionInput,
  UpdateWorkflowResponse,
  UpdateWorkflowError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(144, __c18, 0) as any as S.Schema<UpdateWorkflowRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<UpdateWorkflowResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateWorkflow",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "UpdateWorkflow",
}));

export type UpdateWorkflowVersionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates information about the workflow version. For more information, see Workflow versioning in Amazon Web Services HealthOmics in the *Amazon Web Services HealthOmics User Guide*.
 */
export const updateWorkflowVersion: API.OperationMethod<
  UpdateWorkflowVersionRequest & RegionInput,
  UpdateWorkflowVersionResponse,
  UpdateWorkflowVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(152, __c19, 0) as any as S.Schema<UpdateWorkflowVersionRequest>,
  output: __S(96, __c12, 0) as any as S.Schema<UpdateWorkflowVersionResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateWorkflowVersion",
  endpointHostPrefix: "workflows-",
  telemetry: TELEMETRY,
  span: "UpdateWorkflowVersion",
}));

export type UploadReadSetPartError =
  | AccessDeniedException
  | InternalServerException
  | NotSupportedOperationException
  | RequestTimeoutException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Uploads a specific part of a read set into a sequence store. When you a upload a read set part with a part number that already exists, the new part replaces the existing one. This operation returns a JSON formatted response containing a string identifier that is used to confirm that parts are being added to the intended upload.
 *
 * For more information, see Direct upload to a sequence store in the *Amazon Web Services HealthOmics User Guide*.
 */
export const uploadReadSetPart: API.OperationMethod<
  UploadReadSetPartRequest & RegionInput,
  UploadReadSetPartResponse,
  UploadReadSetPartError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c20, 0) as any as S.Schema<UploadReadSetPartRequest>,
  output: __S(161, __c20, 1) as any as S.Schema<UploadReadSetPartResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    NotSupportedOperationException,
    RequestTimeoutException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UploadReadSetPart",
  endpointHostPrefix: "storage-",
  telemetry: TELEMETRY,
  span: "UploadReadSetPart",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
          clientToken: S.optional(S.String),
          sources: __S(8, __c1, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/sequencestore/{sequenceStoreId}/activationjob" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartReadSetActivationJobRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          sequenceStoreId: S.String,
          status: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "StartReadSetActivationJobResponse" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(240, __c30, 0));
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
          destination: S.String,
          roleArn: S.String,
          clientToken: S.optional(S.String),
          sources: __S(8, __c1, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/sequencestore/{sequenceStoreId}/exportjob" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartReadSetExportJobRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          sequenceStoreId: S.String,
          destination: S.String,
          status: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "StartReadSetExportJobResponse" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceFiles: __S(680, __c85, 0),
          sourceFileType: S.String,
          subjectId: S.String,
          sampleId: S.String,
          generatedFrom: S.optional(S.String),
          referenceArn: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
        }),
      ).annotate({ identifier: "StartReadSetImportJobSourceItem" });
    case 1:
      return S.Array(__S(24, __c3, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
          roleArn: S.String,
          clientToken: S.optional(S.String),
          sources: __S(25, __c3, 1),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/sequencestore/{sequenceStoreId}/importjob" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartReadSetImportJobRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          sequenceStoreId: S.String,
          roleArn: S.String,
          status: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "StartReadSetImportJobResponse" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceFile: S.String,
          name: S.String,
          description: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
        }),
      ).annotate({ identifier: "StartReferenceImportJobSourceItem" });
    case 1:
      return S.Array(__S(32, __c4, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          referenceStoreId: S.String.pipe(T.HttpLabel("referenceStoreId")),
          roleArn: S.String,
          clientToken: S.optional(S.String),
          sources: __S(33, __c4, 1),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/referencestore/{referenceStoreId}/importjob" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartReferenceImportJobRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          referenceStoreId: S.String,
          roleArn: S.String,
          status: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "StartReferenceImportJobResponse" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workflowId: S.optional(S.String),
          workflowType: S.optional(S.String),
          runId: S.optional(S.String),
          roleArn: S.String,
          name: S.optional(S.String),
          cacheId: S.optional(S.String),
          cacheBehavior: S.optional(S.String),
          runGroupId: S.optional(S.String),
          priority: S.optional(S.Number),
          parameters: S.optional(S.Any),
          storageCapacity: S.optional(S.Number),
          outputUri: S.String,
          logLevel: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
          requestId: S.optional(S.String).pipe(T.IdempotencyToken()),
          retentionMode: S.optional(S.String),
          storageType: S.optional(S.String),
          workflowOwnerId: S.optional(S.String),
          workflowVersionName: S.optional(S.String),
          networkingMode: S.optional(S.String),
          scratchStorageMode: S.optional(S.String),
          configurationName: S.optional(S.String),
          sessionPolicy: S.optional(S.String),
          engineSettings: S.optional(S.Any),
          outputUriPrefixMode: S.optional(S.String),
          requesterPaysEnabled: S.optional(S.Boolean),
          parametersUri: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/run" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StartRunRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          id: S.optional(S.String),
          status: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
          uuid: S.optional(S.String),
          runOutputUri: S.optional(S.String),
          configuration: S.optional(__S(752, __c94, 0)),
          networkingMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "StartRunResponse" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          runSettingId: S.String,
          name: S.optional(S.String),
          outputUri: S.optional(S.String),
          priority: S.optional(S.Number),
          parameters: S.optional(S.Any),
          outputBucketOwnerId: S.optional(S.String),
          runTags: S.optional(__S(256, __c32, 0)),
          engineSettings: S.optional(S.Any),
          parametersUri: S.optional(S.String),
        }),
      ).annotate({ identifier: "InlineSetting" });
    case 1:
      return S.Array(__S(48, __c6, 0));
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ inlineSettings: __S(49, __c6, 1) }),
        /*@__PURE__*/ S.Struct({ s3UriSettings: S.String }),
      ]);
    case 3:
      return S.suspend(() =>
        S.Struct({
          batchName: S.optional(S.String),
          requestId: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(256, __c32, 0)),
          defaultRunSetting: __S(624, __c78, 0),
          batchRunSettings: __S(50, __c6, 2),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/runBatch" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StartRunBatchRequest" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          arn: S.optional(S.String),
          status: S.optional(S.String),
          uuid: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
        }),
      ).annotate({ identifier: "StartRunBatchResponse" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          destinationName: S.String,
          roleArn: S.String,
          items: __S(1097, __c137, 1),
          runLeftNormalization: S.optional(S.Boolean),
          annotationFields: S.optional(__S(256, __c32, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/import/variant" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StartVariantImportRequest" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tags: __S(256, __c32, 0),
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
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tagKeys: __S(192, __c24, 0).pipe(T.HttpQuery("tagKeys")),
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
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String.pipe(T.HttpLabel("name")),
          description: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/annotationStore/{name}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAnnotationStoreRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          reference: __S(280, __c35, 0),
          status: S.String,
          name: S.String,
          description: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updateTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          storeOptions: S.optional(__S(288, __c36, 0)),
          storeFormat: S.optional(S.String),
        }),
      ).annotate({ identifier: "UpdateAnnotationStoreResponse" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
          uploadId: S.String.pipe(T.HttpLabel("uploadId")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/sequencestore/{sequenceStoreId}/upload/{uploadId}/abort",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AbortMultipartReadSetUploadRequest" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({
        identifier: "AbortMultipartReadSetUploadResponse",
      });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String.pipe(T.HttpLabel("name")),
          versionName: S.String.pipe(T.HttpLabel("versionName")),
          description: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/annotationStore/{name}/version/{versionName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAnnotationStoreVersionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          storeId: S.String,
          id: S.String,
          status: S.String,
          name: S.String,
          versionName: S.String,
          description: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updateTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "UpdateAnnotationStoreVersionResponse" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cacheBehavior: S.optional(S.String),
          description: S.optional(S.String),
          id: S.String.pipe(T.HttpLabel("id")),
          name: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/runCache/{id}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateRunCacheRequest" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String.pipe(T.HttpLabel("id")),
          name: S.optional(S.String),
          maxCpus: S.optional(S.Number),
          maxRuns: S.optional(S.Number),
          maxDuration: S.optional(S.Number),
          maxGpus: S.optional(S.Number),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/runGroup/{id}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateRunGroupRequest" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String.pipe(T.HttpLabel("id")),
          name: S.optional(S.String),
          description: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          fallbackLocation: S.optional(S.String),
          propagatedSetLevelTags: S.optional(__S(192, __c24, 0)),
          s3AccessConfig: S.optional(__S(384, __c48, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/sequencestore/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateSequenceStoreRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          arn: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
          sseConfig: S.optional(__S(272, __c34, 0)),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          propagatedSetLevelTags: S.optional(__S(192, __c24, 0)),
          status: S.optional(S.String),
          statusMessage: S.optional(S.String),
          fallbackLocation: S.optional(S.String),
          s3Access: S.optional(__S(392, __c49, 0)),
          eTagAlgorithmFamily: S.optional(S.String),
        }),
      ).annotate({ identifier: "UpdateSequenceStoreResponse" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String.pipe(T.HttpLabel("name")),
          description: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/variantStore/{name}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateVariantStoreRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          reference: __S(280, __c35, 0),
          status: S.String,
          name: S.String,
          description: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updateTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "UpdateVariantStoreResponse" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String.pipe(T.HttpLabel("id")),
          name: S.optional(S.String),
          description: S.optional(S.String),
          storageType: S.optional(S.String),
          storageCapacity: S.optional(S.Number),
          readmeMarkdown: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/workflow/{id}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateWorkflowRequest" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workflowId: S.String.pipe(T.HttpLabel("workflowId")),
          versionName: S.String.pipe(T.HttpLabel("versionName")),
          description: S.optional(S.String),
          storageType: S.optional(S.String),
          storageCapacity: S.optional(S.Number),
          readmeMarkdown: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/workflow/{workflowId}/version/{versionName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateWorkflowVersionRequest" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
          uploadId: S.String.pipe(T.HttpLabel("uploadId")),
          partSource: S.String.pipe(T.HttpQuery("partSource")),
          partNumber: S.Number.pipe(T.HttpQuery("partNumber")),
          payload: T.StreamingInput.pipe(T.RequiresLength()).pipe(T.HttpPayload()),
        }).pipe(
          T.all(
            T.Http({
              method: "PUT",
              uri: "/sequencestore/{sequenceStoreId}/upload/{uploadId}/part",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UploadReadSetPartRequest" });
    case 1:
      return S.suspend(() => S.Struct({ checksum: S.String })).annotate({
        identifier: "UploadReadSetPartResponse",
      });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ shareId: S.String.pipe(T.HttpLabel("shareId")) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/share/{shareId}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AcceptShareRequest" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ status: S.optional(S.String) })).annotate({
        identifier: "AcceptShareResponse",
      });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ids: __S(192, __c24, 0),
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/sequencestore/{sequenceStoreId}/readset/batch/delete",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchDeleteReadSetRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ id: S.String, code: S.String, message: S.String }),
      ).annotate({ identifier: "ReadSetBatchError" });
    case 2:
      return S.Array(__S(185, __c23, 1));
    case 3:
      return S.suspend(() => S.Struct({ errors: S.optional(__S(186, __c23, 2)) })).annotate({
        identifier: "BatchDeleteReadSetResponse",
      });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ jobId: S.String.pipe(T.HttpLabel("jobId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/import/annotation/{jobId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CancelAnnotationImportRequest" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/run/{id}/cancel" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CancelRunRequest" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ batchId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/runBatch/cancel" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CancelRunBatchRequest" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ jobId: S.String.pipe(T.HttpLabel("jobId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/import/variant/{jobId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CancelVariantImportRequest" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ partNumber: S.Number, partSource: S.String, checksum: S.String }),
      ).annotate({ identifier: "CompleteReadSetUploadPartListItem" });
    case 1:
      return S.Array(__S(232, __c29, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
          uploadId: S.String.pipe(T.HttpLabel("uploadId")),
          parts: __S(233, __c29, 1),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/sequencestore/{sequenceStoreId}/upload/{uploadId}/complete",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CompleteMultipartReadSetUploadRequest" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ readSetId: S.String })).annotate({
        identifier: "CompleteMultipartReadSetUploadResponse",
      });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          reference: S.optional(__S(280, __c35, 0)),
          name: S.optional(S.String),
          description: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
          versionName: S.optional(S.String),
          sseConfig: S.optional(__S(272, __c34, 0)),
          storeFormat: S.String,
          storeOptions: S.optional(__S(288, __c36, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/annotationStore" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateAnnotationStoreRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          reference: S.optional(__S(280, __c35, 0)),
          storeFormat: S.optional(S.String),
          storeOptions: S.optional(__S(288, __c36, 0)),
          status: S.String,
          name: S.String,
          versionName: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "CreateAnnotationStoreResponse" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(256, __c32, 0));
    case 1:
      return S.suspend(() =>
        S.Struct({
          annotationType: S.optional(S.String),
          formatToHeader: S.optional(__S(256, __c32, 0)),
          schema: S.optional(__S(264, __c33, 0)),
        }),
      ).annotate({ identifier: "TsvStoreOptions" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ type: S.String, keyArn: S.optional(S.String) })).annotate({
        identifier: "SseConfig",
      });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.Union([/*@__PURE__*/ S.Struct({ referenceArn: S.String })]);
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.Union([/*@__PURE__*/ S.Struct({ tsvStoreOptions: __S(265, __c33, 1) })]);
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String.pipe(T.HttpLabel("name")),
          versionName: S.String,
          description: S.optional(S.String),
          versionOptions: S.optional(__S(304, __c38, 0)),
          tags: S.optional(__S(256, __c32, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/annotationStore/{name}/version" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateAnnotationStoreVersionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          versionName: S.String,
          storeId: S.String,
          versionOptions: S.optional(__S(304, __c38, 0)),
          name: S.String,
          status: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "CreateAnnotationStoreVersionResponse" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.Union([/*@__PURE__*/ S.Struct({ tsvVersionOptions: __S(265, __c33, 1) })]);
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          securityGroupIds: S.optional(__S(192, __c24, 0)),
          subnetIds: S.optional(__S(192, __c24, 0)),
          vpcOwnerAccountId: S.optional(S.String),
        }),
      ).annotate({ identifier: "VpcConfig" });
    case 1:
      return S.suspend(() => S.Struct({ vpcConfig: S.optional(__S(312, __c39, 0)) })).annotate({
        identifier: "RunConfigurations",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          runConfigurations: __S(313, __c39, 1),
          tags: S.optional(__S(256, __c32, 0)),
          requestId: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/configuration" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateConfigurationRequest" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ vpcConfig: S.optional(__S(328, __c41, 0)) })).annotate({
        identifier: "RunConfigurationsResponse",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          uuid: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
          runConfigurations: S.optional(__S(320, __c40, 0)),
          status: S.optional(S.String),
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          tags: S.optional(__S(256, __c32, 0)),
        }),
      ).annotate({ identifier: "CreateConfigurationResponse" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          securityGroupIds: S.optional(__S(192, __c24, 0)),
          subnetIds: S.optional(__S(192, __c24, 0)),
          vpcId: S.optional(S.String),
          vpcOwnerAccountId: S.optional(S.String),
        }),
      ).annotate({ identifier: "VpcConfigResponse" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
          clientToken: S.optional(S.String),
          sourceFileType: S.String,
          subjectId: S.String,
          sampleId: S.String,
          generatedFrom: S.optional(S.String),
          referenceArn: S.optional(S.String),
          name: S.String,
          description: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/sequencestore/{sequenceStoreId}/upload" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateMultipartReadSetUploadRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          sequenceStoreId: S.String,
          uploadId: S.String,
          sourceFileType: S.String,
          subjectId: S.String,
          sampleId: S.String,
          generatedFrom: S.optional(S.String),
          referenceArn: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "CreateMultipartReadSetUploadResponse" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          sseConfig: S.optional(__S(272, __c34, 0)),
          tags: S.optional(__S(256, __c32, 0)),
          clientToken: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/referencestore" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateReferenceStoreRequest" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          arn: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
          sseConfig: S.optional(__S(272, __c34, 0)),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "CreateReferenceStoreResponse" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cacheBehavior: S.optional(S.String),
          cacheS3Location: S.String,
          description: S.optional(S.String),
          name: S.optional(S.String),
          requestId: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(256, __c32, 0)),
          cacheBucketOwnerId: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/runCache" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateRunCacheRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          id: S.optional(S.String),
          status: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
        }),
      ).annotate({ identifier: "CreateRunCacheResponse" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          maxCpus: S.optional(S.Number),
          maxRuns: S.optional(S.Number),
          maxDuration: S.optional(S.Number),
          tags: S.optional(__S(256, __c32, 0)),
          requestId: S.optional(S.String).pipe(T.IdempotencyToken()),
          maxGpus: S.optional(S.Number),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/runGroup" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateRunGroupRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          id: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
        }),
      ).annotate({ identifier: "CreateRunGroupResponse" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          sseConfig: S.optional(__S(272, __c34, 0)),
          tags: S.optional(__S(256, __c32, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          fallbackLocation: S.optional(S.String),
          eTagAlgorithmFamily: S.optional(S.String),
          propagatedSetLevelTags: S.optional(__S(192, __c24, 0)),
          s3AccessConfig: S.optional(__S(384, __c48, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/sequencestore" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateSequenceStoreRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          arn: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
          sseConfig: S.optional(__S(272, __c34, 0)),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          fallbackLocation: S.optional(S.String),
          eTagAlgorithmFamily: S.optional(S.String),
          status: S.optional(S.String),
          statusMessage: S.optional(S.String),
          propagatedSetLevelTags: S.optional(__S(192, __c24, 0)),
          s3Access: S.optional(__S(392, __c49, 0)),
        }),
      ).annotate({ identifier: "CreateSequenceStoreResponse" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ accessLogLocation: S.optional(S.String) })).annotate({
        identifier: "S3AccessConfig",
      });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          s3Uri: S.optional(S.String),
          s3AccessPointArn: S.optional(S.String),
          accessLogLocation: S.optional(S.String),
        }),
      ).annotate({ identifier: "SequenceStoreS3Access" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String,
          principalSubscriber: S.String,
          shareName: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/share" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateShareRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          shareId: S.optional(S.String),
          status: S.optional(S.String),
          shareName: S.optional(S.String),
        }),
      ).annotate({ identifier: "CreateShareResponse" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          reference: __S(280, __c35, 0),
          name: S.optional(S.String),
          description: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
          sseConfig: S.optional(__S(272, __c34, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/variantStore" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateVariantStoreRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          reference: S.optional(__S(280, __c35, 0)),
          status: S.String,
          name: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "CreateVariantStoreResponse" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          description: S.optional(S.String),
          engine: S.optional(S.String),
          definitionZip: S.optional(T.Blob),
          definitionUri: S.optional(S.String),
          main: S.optional(S.String),
          parameterTemplate: S.optional(__S(433, __c54, 1)),
          storageCapacity: S.optional(S.Number),
          tags: S.optional(__S(256, __c32, 0)),
          requestId: S.optional(S.String).pipe(T.IdempotencyToken()),
          accelerators: S.optional(S.String),
          storageType: S.optional(S.String),
          containerRegistryMap: S.optional(__S(438, __c54, 6)),
          containerRegistryMapUri: S.optional(S.String),
          readmeMarkdown: S.optional(S.String),
          parameterTemplatePath: S.optional(S.String),
          readmePath: S.optional(S.String),
          definitionRepository: S.optional(__S(424, __c53, 0)),
          workflowBucketOwnerId: S.optional(S.String),
          readmeUri: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/workflow" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateWorkflowRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          id: S.optional(S.String),
          status: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
          uuid: S.optional(S.String),
        }),
      ).annotate({ identifier: "CreateWorkflowResponse" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          connectionArn: S.String,
          fullRepositoryId: S.String,
          sourceReference: S.optional(__S(439, __c54, 7)),
          excludeFilePatterns: S.optional(__S(192, __c24, 0)),
        }),
      ).annotate({ identifier: "DefinitionRepository" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ description: S.optional(S.String), optional: S.optional(S.Boolean) }),
      ).annotate({ identifier: "WorkflowParameter" });
    case 1:
      return S.Record(S.String, /*@__PURE__*/ __S(432, __c54, 0).pipe(S.optional));
    case 2:
      return S.suspend(() =>
        S.Struct({
          upstreamRegistryUrl: S.optional(S.String),
          ecrRepositoryPrefix: S.optional(S.String),
          upstreamRepositoryPrefix: S.optional(S.String),
          ecrAccountId: S.optional(S.String),
          credentialArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "RegistryMapping" });
    case 3:
      return S.Array(__S(434, __c54, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ sourceImage: S.optional(S.String), destinationImage: S.optional(S.String) }),
      ).annotate({ identifier: "ImageMapping" });
    case 5:
      return S.Array(__S(436, __c54, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          registryMappings: S.optional(__S(435, __c54, 3)),
          imageMappings: S.optional(__S(437, __c54, 5)),
        }),
      ).annotate({ identifier: "ContainerRegistryMap" });
    case 7:
      return S.suspend(() => S.Struct({ type: S.String, value: S.String })).annotate({
        identifier: "SourceReference",
      });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workflowId: S.String.pipe(T.HttpLabel("workflowId")),
          versionName: S.String,
          definitionZip: S.optional(T.Blob),
          definitionUri: S.optional(S.String),
          accelerators: S.optional(S.String),
          description: S.optional(S.String),
          engine: S.optional(S.String),
          main: S.optional(S.String),
          parameterTemplate: S.optional(__S(433, __c54, 1)),
          requestId: S.optional(S.String).pipe(T.IdempotencyToken()),
          storageType: S.optional(S.String),
          storageCapacity: S.optional(S.Number),
          tags: S.optional(__S(256, __c32, 0)),
          workflowBucketOwnerId: S.optional(S.String),
          containerRegistryMap: S.optional(__S(438, __c54, 6)),
          containerRegistryMapUri: S.optional(S.String),
          readmeMarkdown: S.optional(S.String),
          parameterTemplatePath: S.optional(S.String),
          readmePath: S.optional(S.String),
          definitionRepository: S.optional(__S(424, __c53, 0)),
          readmeUri: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/workflow/{workflowId}/version" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateWorkflowVersionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          workflowId: S.optional(S.String),
          versionName: S.optional(S.String),
          status: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
          uuid: S.optional(S.String),
        }),
      ).annotate({ identifier: "CreateWorkflowVersionResponse" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String.pipe(T.HttpLabel("name")),
          force: S.optional(S.Boolean).pipe(T.HttpQuery("force")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/annotationStore/{name}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAnnotationStoreRequest" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ status: S.String })).annotate({
        identifier: "DeleteAnnotationStoreResponse",
      });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String.pipe(T.HttpLabel("name")),
          versions: __S(192, __c24, 0),
          force: S.optional(S.Boolean).pipe(T.HttpQuery("force")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/annotationStore/{name}/versions/delete" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAnnotationStoreVersionsRequest" });
    case 1:
      return S.suspend(() => S.Struct({ versionName: S.String, message: S.String })).annotate({
        identifier: "VersionDeleteError",
      });
    case 2:
      return S.Array(__S(465, __c58, 1));
    case 3:
      return S.suspend(() => S.Struct({ errors: S.optional(__S(466, __c58, 2)) })).annotate({
        identifier: "DeleteAnnotationStoreVersionsResponse",
      });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ batchId: S.String.pipe(T.HttpLabel("batchId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/runBatch/{batchId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteBatchRequest" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String.pipe(T.HttpLabel("name")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/configuration/{name}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteConfigurationRequest" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String.pipe(T.HttpLabel("id")),
          referenceStoreId: S.String.pipe(T.HttpLabel("referenceStoreId")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/referencestore/{referenceStoreId}/reference/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteReferenceRequest" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/referencestore/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteReferenceStoreRequest" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")) }).pipe(
          T.all(T.Http({ method: "DELETE", uri: "/run/{id}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteRunRequest" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ batchId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/runBatch/delete" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteRunBatchRequest" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")) }).pipe(
          T.all(T.Http({ method: "DELETE", uri: "/runCache/{id}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteRunCacheRequest" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")) }).pipe(
          T.all(T.Http({ method: "DELETE", uri: "/runGroup/{id}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteRunGroupRequest" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ s3AccessPointArn: S.String.pipe(T.HttpLabel("s3AccessPointArn")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/s3accesspolicy/{s3AccessPointArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteS3AccessPolicyRequest" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/sequencestore/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteSequenceStoreRequest" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ shareId: S.String.pipe(T.HttpLabel("shareId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/share/{shareId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteShareRequest" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String.pipe(T.HttpLabel("name")),
          force: S.optional(S.Boolean).pipe(T.HttpQuery("force")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/variantStore/{name}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteVariantStoreRequest" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")) }).pipe(
          T.all(T.Http({ method: "DELETE", uri: "/workflow/{id}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteWorkflowRequest" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workflowId: S.String.pipe(T.HttpLabel("workflowId")),
          versionName: S.String.pipe(T.HttpLabel("versionName")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/workflow/{workflowId}/version/{versionName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteWorkflowVersionRequest" });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ jobId: S.String.pipe(T.HttpLabel("jobId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/import/annotation/{jobId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAnnotationImportRequest" });
    case 1:
      return S.suspend(() => S.Struct({ source: S.String, jobStatus: S.String })).annotate({
        identifier: "AnnotationImportItemDetail",
      });
    case 2:
      return S.Array(__S(585, __c73, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          destinationName: S.String,
          versionName: S.String,
          roleArn: S.String,
          status: S.String,
          statusMessage: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updateTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          completionTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          items: __S(586, __c73, 2),
          runLeftNormalization: S.Boolean,
          formatOptions: __S(595, __c74, 3),
          annotationFields: S.optional(__S(256, __c32, 0)),
        }),
      ).annotate({ identifier: "GetAnnotationImportResponse" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sep: S.optional(S.String),
          encoding: S.optional(S.String),
          quote: S.optional(S.String),
          quoteAll: S.optional(S.Boolean),
          escape: S.optional(S.String),
          escapeQuotes: S.optional(S.Boolean),
          comment: S.optional(S.String),
          header: S.optional(S.Boolean),
          lineSep: S.optional(S.String),
        }),
      ).annotate({ identifier: "ReadOptions" });
    case 1:
      return S.suspend(() => S.Struct({ readOptions: S.optional(__S(592, __c74, 0)) })).annotate({
        identifier: "TsvOptions",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          ignoreQualField: S.optional(S.Boolean),
          ignoreFilterField: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "VcfOptions" });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ tsvOptions: __S(593, __c74, 1) }),
        /*@__PURE__*/ S.Struct({ vcfOptions: __S(594, __c74, 2) }),
      ]);
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String.pipe(T.HttpLabel("name")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/annotationStore/{name}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAnnotationStoreRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          reference: __S(280, __c35, 0),
          status: S.String,
          storeArn: S.String,
          name: S.String,
          description: S.String,
          sseConfig: __S(272, __c34, 0),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updateTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          tags: __S(256, __c32, 0),
          storeOptions: S.optional(__S(288, __c36, 0)),
          storeFormat: S.optional(S.String),
          statusMessage: S.String,
          storeSizeBytes: S.Number,
          numVersions: S.Number,
        }),
      ).annotate({ identifier: "GetAnnotationStoreResponse" });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String.pipe(T.HttpLabel("name")),
          versionName: S.String.pipe(T.HttpLabel("versionName")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/annotationStore/{name}/version/{versionName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAnnotationStoreVersionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          storeId: S.String,
          id: S.String,
          status: S.String,
          versionArn: S.String,
          name: S.String,
          versionName: S.String,
          description: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updateTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          tags: __S(256, __c32, 0),
          versionOptions: S.optional(__S(304, __c38, 0)),
          statusMessage: S.String,
          versionSizeBytes: S.Number,
        }),
      ).annotate({ identifier: "GetAnnotationStoreVersionResponse" });
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ batchId: S.String.pipe(T.HttpLabel("batchId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/runBatch/{batchId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetBatchRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          successfulStartSubmissionCount: S.optional(S.Number),
          failedStartSubmissionCount: S.optional(S.Number),
          pendingStartSubmissionCount: S.optional(S.Number),
          successfulCancelSubmissionCount: S.optional(S.Number),
          failedCancelSubmissionCount: S.optional(S.Number),
          successfulDeleteSubmissionCount: S.optional(S.Number),
          failedDeleteSubmissionCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "SubmissionSummary" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          pendingRunCount: S.optional(S.Number),
          startingRunCount: S.optional(S.Number),
          runningRunCount: S.optional(S.Number),
          stoppingRunCount: S.optional(S.Number),
          completedRunCount: S.optional(S.Number),
          deletedRunCount: S.optional(S.Number),
          failedRunCount: S.optional(S.Number),
          cancelledRunCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "RunSummary" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          arn: S.optional(S.String),
          uuid: S.optional(S.String),
          name: S.optional(S.String),
          status: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
          totalRuns: S.optional(S.Number),
          defaultRunSetting: S.optional(__S(624, __c78, 0)),
          submissionSummary: S.optional(__S(617, __c77, 1)),
          runSummary: S.optional(__S(618, __c77, 2)),
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          submittedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          processedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          failedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          failureReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetBatchResponse" });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workflowId: S.String,
          workflowType: S.optional(S.String),
          roleArn: S.String,
          name: S.optional(S.String),
          cacheId: S.optional(S.String),
          cacheBehavior: S.optional(S.String),
          runGroupId: S.optional(S.String),
          priority: S.optional(S.Number),
          parameters: S.optional(S.Any),
          storageCapacity: S.optional(S.Number),
          outputUri: S.optional(S.String),
          logLevel: S.optional(S.String),
          runTags: S.optional(__S(256, __c32, 0)),
          retentionMode: S.optional(S.String),
          storageType: S.optional(S.String),
          workflowOwnerId: S.optional(S.String),
          outputBucketOwnerId: S.optional(S.String),
          workflowVersionName: S.optional(S.String),
          networkingMode: S.optional(S.String),
          configurationName: S.optional(S.String),
          sessionPolicy: S.optional(S.String),
          engineSettings: S.optional(S.Any),
          scratchStorageMode: S.optional(S.String),
          requesterPaysEnabled: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "DefaultRunSetting" });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String.pipe(T.HttpLabel("name")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/configuration/{name}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetConfigurationRequest" });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String.pipe(T.HttpLabel("id")),
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
          file: S.optional(S.String).pipe(T.HttpQuery("file")),
          partNumber: S.Number.pipe(T.HttpQuery("partNumber")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/sequencestore/{sequenceStoreId}/readset/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetReadSetRequest" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ payload: S.optional(T.StreamingOutput).pipe(T.HttpPayload()) }),
      ).annotate({ identifier: "GetReadSetResponse" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String.pipe(T.HttpLabel("id")),
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/sequencestore/{sequenceStoreId}/activationjob/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetReadSetActivationJobRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ readSetId: S.String, status: S.String, statusMessage: S.optional(S.String) }),
      ).annotate({ identifier: "ActivateReadSetSourceItem" });
    case 2:
      return S.Array(__S(657, __c82, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          sequenceStoreId: S.String,
          status: S.String,
          statusMessage: S.optional(S.String),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          completionTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          sources: S.optional(__S(658, __c82, 2)),
        }),
      ).annotate({ identifier: "GetReadSetActivationJobResponse" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
          id: S.String.pipe(T.HttpLabel("id")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/sequencestore/{sequenceStoreId}/exportjob/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetReadSetExportJobRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ id: S.String, status: S.String, statusMessage: S.optional(S.String) }),
      ).annotate({ identifier: "ExportReadSetDetail" });
    case 2:
      return S.Array(__S(665, __c83, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          sequenceStoreId: S.String,
          destination: S.String,
          status: S.String,
          statusMessage: S.optional(S.String),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          completionTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          readSets: S.optional(__S(666, __c83, 2)),
        }),
      ).annotate({ identifier: "GetReadSetExportJobResponse" });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String.pipe(T.HttpLabel("id")),
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/sequencestore/{sequenceStoreId}/importjob/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetReadSetImportJobRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          sourceFiles: __S(680, __c85, 0),
          sourceFileType: S.String,
          status: S.String,
          statusMessage: S.optional(S.String),
          subjectId: S.String,
          sampleId: S.String,
          generatedFrom: S.optional(S.String),
          referenceArn: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
          readSetId: S.optional(S.String),
        }),
      ).annotate({ identifier: "ImportReadSetSourceItem" });
    case 2:
      return S.Array(__S(673, __c84, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          sequenceStoreId: S.String,
          roleArn: S.String,
          status: S.String,
          statusMessage: S.optional(S.String),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          completionTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          sources: __S(674, __c84, 2),
        }),
      ).annotate({ identifier: "GetReadSetImportJobResponse" });
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ source1: S.String, source2: S.optional(S.String) }),
      ).annotate({ identifier: "SourceFiles" });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String.pipe(T.HttpLabel("id")),
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/sequencestore/{sequenceStoreId}/readset/{id}/metadata",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetReadSetMetadataRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          source1: S.optional(__S(697, __c87, 1)),
          source2: S.optional(__S(697, __c87, 1)),
          index: S.optional(__S(697, __c87, 1)),
        }),
      ).annotate({ identifier: "ReadSetFiles" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          arn: S.String,
          sequenceStoreId: S.String,
          subjectId: S.optional(S.String),
          sampleId: S.optional(S.String),
          status: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
          fileType: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          sequenceInformation: S.optional(__S(704, __c88, 0)),
          referenceArn: S.optional(S.String),
          files: S.optional(__S(689, __c86, 1)),
          statusMessage: S.optional(S.String),
          creationType: S.optional(S.String),
          etag: S.optional(__S(705, __c88, 1)),
          creationJobId: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetReadSetMetadataResponse" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ s3Uri: S.optional(S.String) })).annotate({
        identifier: "ReadSetS3Access",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          totalParts: S.optional(S.Number),
          partSize: S.optional(S.Number),
          contentLength: S.optional(S.Number),
          s3Access: S.optional(__S(696, __c87, 0)),
        }),
      ).annotate({ identifier: "FileInformation" });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          totalReadCount: S.optional(S.Number),
          totalBaseCount: S.optional(S.Number),
          generatedFrom: S.optional(S.String),
          alignment: S.optional(S.String),
        }),
      ).annotate({ identifier: "SequenceInformation" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          algorithm: S.optional(S.String),
          source1: S.optional(S.String),
          source2: S.optional(S.String),
        }),
      ).annotate({ identifier: "ETag" });
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String.pipe(T.HttpLabel("id")),
          referenceStoreId: S.String.pipe(T.HttpLabel("referenceStoreId")),
          range: S.optional(S.String).pipe(T.HttpHeader("Range")),
          partNumber: S.Number.pipe(T.HttpQuery("partNumber")),
          file: S.optional(S.String).pipe(T.HttpQuery("file")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/referencestore/{referenceStoreId}/reference/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetReferenceRequest" });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String.pipe(T.HttpLabel("id")),
          referenceStoreId: S.String.pipe(T.HttpLabel("referenceStoreId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/referencestore/{referenceStoreId}/importjob/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetReferenceImportJobRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          sourceFile: S.optional(S.String),
          status: S.String,
          statusMessage: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
          referenceId: S.optional(S.String),
        }),
      ).annotate({ identifier: "ImportReferenceSourceItem" });
    case 2:
      return S.Array(__S(721, __c90, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          referenceStoreId: S.String,
          roleArn: S.String,
          status: S.String,
          statusMessage: S.optional(S.String),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          completionTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          sources: __S(722, __c90, 2),
        }),
      ).annotate({ identifier: "GetReferenceImportJobResponse" });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String.pipe(T.HttpLabel("id")),
          referenceStoreId: S.String.pipe(T.HttpLabel("referenceStoreId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/referencestore/{referenceStoreId}/reference/{id}/metadata",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetReferenceMetadataRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ source: S.optional(__S(697, __c87, 1)), index: S.optional(__S(697, __c87, 1)) }),
      ).annotate({ identifier: "ReferenceFiles" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          arn: S.String,
          referenceStoreId: S.String,
          md5: S.String,
          status: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updateTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          files: S.optional(__S(729, __c91, 1)),
          creationType: S.optional(S.String),
          creationJobId: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetReferenceMetadataResponse" });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/referencestore/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetReferenceStoreRequest" });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String.pipe(T.HttpLabel("id")),
          export: S.optional(__S(192, __c24, 0)).pipe(T.HttpQuery("export")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/run/{id}" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetRunRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          engineLogStream: S.optional(S.String),
          runLogStream: S.optional(S.String),
          manifestLogStream: S.optional(S.String),
        }),
      ).annotate({ identifier: "RunLogLocation" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          id: S.optional(S.String),
          cacheId: S.optional(S.String),
          cacheBehavior: S.optional(S.String),
          engineVersion: S.optional(S.String),
          status: S.optional(S.String),
          workflowId: S.optional(S.String),
          workflowType: S.optional(S.String),
          runId: S.optional(S.String),
          roleArn: S.optional(S.String),
          name: S.optional(S.String),
          runGroupId: S.optional(S.String),
          batchId: S.optional(S.String),
          priority: S.optional(S.Number),
          definition: S.optional(S.String),
          digest: S.optional(S.String),
          parameters: S.optional(S.Any),
          storageCapacity: S.optional(S.Number),
          outputUri: S.optional(S.String),
          logLevel: S.optional(S.String),
          resourceDigests: S.optional(__S(256, __c32, 0)),
          startedBy: S.optional(S.String),
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          startTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          stopTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          statusMessage: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
          accelerators: S.optional(S.String),
          retentionMode: S.optional(S.String),
          failureReason: S.optional(S.String),
          logLocation: S.optional(__S(745, __c93, 1)),
          uuid: S.optional(S.String),
          runOutputUri: S.optional(S.String),
          storageType: S.optional(S.String),
          workflowOwnerId: S.optional(S.String),
          workflowVersionName: S.optional(S.String),
          workflowUuid: S.optional(S.String),
          networkingMode: S.optional(S.String),
          scratchStorageMode: S.optional(S.String),
          configuration: S.optional(__S(752, __c94, 0)),
          vpcConfig: S.optional(__S(328, __c41, 0)),
          engineSettings: S.optional(S.Any),
          sessionPolicy: S.optional(S.String),
          outputUriPrefixMode: S.optional(S.String),
          requesterPaysEnabled: S.optional(S.Boolean),
          parametersUri: S.optional(S.String),
          resourceDigestsUri: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "GetRunResponse" });
  }
}
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          arn: S.optional(S.String),
          uuid: S.optional(S.String),
        }),
      ).annotate({ identifier: "ConfigurationDetails" });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")) }).pipe(
          T.all(T.Http({ method: "GET", uri: "/runCache/{id}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetRunCacheRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          cacheBehavior: S.optional(S.String),
          cacheBucketOwnerId: S.optional(S.String),
          cacheS3Uri: S.optional(S.String),
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          description: S.optional(S.String),
          id: S.optional(S.String),
          name: S.optional(S.String),
          status: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
        }),
      ).annotate({ identifier: "GetRunCacheResponse" });
  }
}
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")) }).pipe(
          T.all(T.Http({ method: "GET", uri: "/runGroup/{id}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetRunGroupRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          id: S.optional(S.String),
          name: S.optional(S.String),
          maxCpus: S.optional(S.Number),
          maxRuns: S.optional(S.Number),
          maxDuration: S.optional(S.Number),
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          tags: S.optional(__S(256, __c32, 0)),
          maxGpus: S.optional(S.Number),
        }),
      ).annotate({ identifier: "GetRunGroupResponse" });
  }
}
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String.pipe(T.HttpLabel("id")),
          taskId: S.String.pipe(T.HttpLabel("taskId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/run/{id}/task/{taskId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRunTaskRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          image: S.optional(S.String),
          imageDigest: S.optional(S.String),
          sourceImage: S.optional(S.String),
        }),
      ).annotate({ identifier: "ImageDetails" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          taskId: S.optional(S.String),
          status: S.optional(S.String),
          name: S.optional(S.String),
          cpus: S.optional(S.Number),
          cacheHit: S.optional(S.Boolean),
          cacheS3Uri: S.optional(S.String),
          memory: S.optional(S.Number),
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          startTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          stopTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          statusMessage: S.optional(S.String),
          logStream: S.optional(S.String),
          gpus: S.optional(S.Number),
          instanceType: S.optional(S.String),
          failureReason: S.optional(S.String),
          imageDetails: S.optional(__S(777, __c97, 1)),
          uuid: S.optional(S.String),
          networkingMode: S.optional(S.String),
          configuration: S.optional(__S(752, __c94, 0)),
        }),
      ).annotate({ identifier: "GetRunTaskResponse" });
  }
}
function __c98(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ s3AccessPointArn: S.String.pipe(T.HttpLabel("s3AccessPointArn")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/s3accesspolicy/{s3AccessPointArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetS3AccessPolicyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          s3AccessPointArn: S.optional(S.String),
          storeId: S.optional(S.String),
          storeType: S.optional(S.String),
          updateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          s3AccessPolicy: S.String,
        }),
      ).annotate({ identifier: "GetS3AccessPolicyResponse" });
  }
}
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/sequencestore/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSequenceStoreRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          arn: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
          sseConfig: S.optional(__S(272, __c34, 0)),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          fallbackLocation: S.optional(S.String),
          s3Access: S.optional(__S(392, __c49, 0)),
          eTagAlgorithmFamily: S.optional(S.String),
          status: S.optional(S.String),
          statusMessage: S.optional(S.String),
          propagatedSetLevelTags: S.optional(__S(192, __c24, 0)),
          updateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "GetSequenceStoreResponse" });
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ shareId: S.String.pipe(T.HttpLabel("shareId")) }).pipe(
          T.all(T.Http({ method: "GET", uri: "/share/{shareId}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetShareRequest" });
    case 1:
      return S.suspend(() => S.Struct({ share: S.optional(__S(808, __c101, 0)) })).annotate({
        identifier: "GetShareResponse",
      });
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          shareId: S.optional(S.String),
          resourceArn: S.optional(S.String),
          resourceId: S.optional(S.String),
          principalSubscriber: S.optional(S.String),
          ownerId: S.optional(S.String),
          status: S.optional(S.String),
          statusMessage: S.optional(S.String),
          shareName: S.optional(S.String),
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "ShareDetails" });
  }
}
function __c102(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ jobId: S.String.pipe(T.HttpLabel("jobId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/import/variant/{jobId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetVariantImportRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ source: S.String, jobStatus: S.String, statusMessage: S.optional(S.String) }),
      ).annotate({ identifier: "VariantImportItemDetail" });
    case 2:
      return S.Array(__S(817, __c102, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          destinationName: S.String,
          roleArn: S.String,
          status: S.String,
          statusMessage: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updateTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          completionTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          items: __S(818, __c102, 2),
          runLeftNormalization: S.Boolean,
          annotationFields: S.optional(__S(256, __c32, 0)),
        }),
      ).annotate({ identifier: "GetVariantImportResponse" });
  }
}
function __c103(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String.pipe(T.HttpLabel("name")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/variantStore/{name}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetVariantStoreRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          reference: __S(280, __c35, 0),
          status: S.String,
          storeArn: S.String,
          name: S.String,
          description: S.String,
          sseConfig: __S(272, __c34, 0),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updateTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          tags: __S(256, __c32, 0),
          statusMessage: S.String,
          storeSizeBytes: S.Number,
        }),
      ).annotate({ identifier: "GetVariantStoreResponse" });
  }
}
function __c104(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String.pipe(T.HttpLabel("id")),
          type: S.optional(S.String).pipe(T.HttpQuery("type")),
          export: S.optional(__S(192, __c24, 0)).pipe(T.HttpQuery("export")),
          workflowOwnerId: S.optional(S.String).pipe(T.HttpQuery("workflowOwnerId")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/workflow/{id}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetWorkflowRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          id: S.optional(S.String),
          status: S.optional(S.String),
          type: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
          engine: S.optional(S.String),
          definition: S.optional(S.String),
          main: S.optional(S.String),
          digest: S.optional(S.String),
          parameterTemplate: S.optional(__S(433, __c54, 1)),
          storageCapacity: S.optional(S.Number),
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          statusMessage: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
          metadata: S.optional(__S(256, __c32, 0)),
          accelerators: S.optional(S.String),
          storageType: S.optional(S.String),
          uuid: S.optional(S.String),
          containerRegistryMap: S.optional(__S(438, __c54, 6)),
          readme: S.optional(S.String),
          definitionRepositoryDetails: S.optional(__S(840, __c105, 0)),
          readmePath: S.optional(S.String),
          profiles: S.optional(__S(192, __c24, 0)),
          profileParameterTemplates: S.optional(__S(841, __c105, 1)),
        }),
      ).annotate({ identifier: "GetWorkflowResponse" });
  }
}
function __c105(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          connectionArn: S.optional(S.String),
          fullRepositoryId: S.optional(S.String),
          sourceReference: S.optional(__S(439, __c54, 7)),
          providerType: S.optional(S.String),
          providerEndpoint: S.optional(S.String),
        }),
      ).annotate({ identifier: "DefinitionRepositoryDetails" });
    case 1:
      return S.Record(S.String, /*@__PURE__*/ __S(433, __c54, 1).pipe(S.optional));
  }
}
function __c106(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workflowId: S.String.pipe(T.HttpLabel("workflowId")),
          versionName: S.String.pipe(T.HttpLabel("versionName")),
          type: S.optional(S.String).pipe(T.HttpQuery("type")),
          export: S.optional(__S(192, __c24, 0)).pipe(T.HttpQuery("export")),
          workflowOwnerId: S.optional(S.String).pipe(T.HttpQuery("workflowOwnerId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/workflow/{workflowId}/version/{versionName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetWorkflowVersionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          workflowId: S.optional(S.String),
          versionName: S.optional(S.String),
          accelerators: S.optional(S.String),
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          description: S.optional(S.String),
          definition: S.optional(S.String),
          digest: S.optional(S.String),
          engine: S.optional(S.String),
          main: S.optional(S.String),
          metadata: S.optional(__S(256, __c32, 0)),
          parameterTemplate: S.optional(__S(433, __c54, 1)),
          status: S.optional(S.String),
          statusMessage: S.optional(S.String),
          storageType: S.optional(S.String),
          storageCapacity: S.optional(S.Number),
          type: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
          uuid: S.optional(S.String),
          workflowBucketOwnerId: S.optional(S.String),
          containerRegistryMap: S.optional(__S(438, __c54, 6)),
          readme: S.optional(S.String),
          definitionRepositoryDetails: S.optional(__S(840, __c105, 0)),
          readmePath: S.optional(S.String),
          profiles: S.optional(__S(192, __c24, 0)),
          profileParameterTemplates: S.optional(__S(841, __c105, 1)),
        }),
      ).annotate({ identifier: "GetWorkflowVersionResponse" });
  }
}
function __c107(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          ids: S.optional(__S(192, __c24, 0)),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          filter: S.optional(__S(864, __c108, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/import/annotations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAnnotationImportJobsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          destinationName: S.String,
          versionName: S.String,
          roleArn: S.String,
          status: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updateTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          completionTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          runLeftNormalization: S.optional(S.Boolean),
          annotationFields: S.optional(__S(256, __c32, 0)),
        }),
      ).annotate({ identifier: "AnnotationImportJobItem" });
    case 2:
      return S.Array(__S(857, __c107, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          annotationImportJobs: S.optional(__S(858, __c107, 2)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListAnnotationImportJobsResponse" });
  }
}
function __c108(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ status: S.optional(S.String), storeName: S.optional(S.String) }),
      ).annotate({ identifier: "ListAnnotationImportJobsFilter" });
  }
}
function __c109(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ids: S.optional(__S(192, __c24, 0)),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          filter: S.optional(__S(176, __c22, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/annotationStores" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListAnnotationStoresRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          reference: __S(280, __c35, 0),
          status: S.String,
          storeArn: S.String,
          name: S.String,
          storeFormat: S.String,
          description: S.String,
          sseConfig: __S(272, __c34, 0),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updateTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          statusMessage: S.String,
          storeSizeBytes: S.Number,
        }),
      ).annotate({ identifier: "AnnotationStoreItem" });
    case 2:
      return S.Array(__S(873, __c109, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          annotationStores: S.optional(__S(874, __c109, 2)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListAnnotationStoresResponse" });
  }
}
function __c110(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String.pipe(T.HttpLabel("name")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          filter: S.optional(__S(176, __c22, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/annotationStore/{name}/versions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAnnotationStoreVersionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          storeId: S.String,
          id: S.String,
          status: S.String,
          versionArn: S.String,
          name: S.String,
          versionName: S.String,
          description: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updateTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          statusMessage: S.String,
          versionSizeBytes: S.Number,
        }),
      ).annotate({ identifier: "AnnotationStoreVersionItem" });
    case 2:
      return S.Array(__S(881, __c110, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          annotationStoreVersions: S.optional(__S(882, __c110, 2)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListAnnotationStoreVersionsResponse" });
  }
}
function __c111(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxItems: S.optional(S.Number).pipe(T.HttpQuery("maxItems")),
          startingToken: S.optional(S.String).pipe(T.HttpQuery("startingToken")),
          status: S.optional(S.String).pipe(T.HttpQuery("status")),
          name: S.optional(S.String).pipe(T.HttpQuery("name")),
          runGroupId: S.optional(S.String).pipe(T.HttpQuery("runGroupId")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/runBatch" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListBatchRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          name: S.optional(S.String),
          status: S.optional(S.String),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          totalRuns: S.optional(S.Number),
          workflowId: S.optional(S.String),
        }),
      ).annotate({ identifier: "BatchListItem" });
    case 2:
      return S.Array(__S(889, __c111, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(890, __c111, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListBatchResponse" });
  }
}
function __c112(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          startingToken: S.optional(S.String).pipe(T.HttpQuery("startingToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/configuration" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListConfigurationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
          status: S.optional(S.String),
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "ConfigurationListItem" });
    case 2:
      return S.Array(__S(897, __c112, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(898, __c112, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListConfigurationsResponse" });
  }
}
function __c113(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/sequencestore/{sequenceStoreId}/uploads" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListMultipartReadSetUploadsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          sequenceStoreId: S.String,
          uploadId: S.String,
          sourceFileType: S.String,
          subjectId: S.String,
          sampleId: S.String,
          generatedFrom: S.String,
          referenceArn: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
          tags: S.optional(__S(256, __c32, 0)),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "MultipartReadSetUploadListItem" });
    case 2:
      return S.Array(__S(905, __c113, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), uploads: S.optional(__S(906, __c113, 2)) }),
      ).annotate({ identifier: "ListMultipartReadSetUploadsResponse" });
  }
}
function __c114(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          filter: S.optional(__S(920, __c115, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/sequencestore/{sequenceStoreId}/activationjobs" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListReadSetActivationJobsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          sequenceStoreId: S.String,
          status: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          completionTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "ActivateReadSetJobItem" });
    case 2:
      return S.Array(__S(913, __c114, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String),
          activationJobs: S.optional(__S(914, __c114, 2)),
        }),
      ).annotate({ identifier: "ListReadSetActivationJobsResponse" });
  }
}
function __c115(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          status: S.optional(S.String),
          createdAfter: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          createdBefore: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "ActivateReadSetFilter" });
  }
}
function __c116(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          filter: S.optional(__S(920, __c115, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/sequencestore/{sequenceStoreId}/exportjobs" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListReadSetExportJobsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          sequenceStoreId: S.String,
          destination: S.String,
          status: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          completionTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "ExportReadSetJobDetail" });
    case 2:
      return S.Array(__S(929, __c116, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), exportJobs: S.optional(__S(930, __c116, 2)) }),
      ).annotate({ identifier: "ListReadSetExportJobsResponse" });
  }
}
function __c117(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
          filter: S.optional(__S(920, __c115, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/sequencestore/{sequenceStoreId}/importjobs" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListReadSetImportJobsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          sequenceStoreId: S.String,
          roleArn: S.String,
          status: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          completionTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "ImportReadSetJobItem" });
    case 2:
      return S.Array(__S(937, __c117, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), importJobs: S.optional(__S(938, __c117, 2)) }),
      ).annotate({ identifier: "ListReadSetImportJobsResponse" });
  }
}
function __c118(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          status: S.optional(S.String),
          referenceArn: S.optional(S.String),
          createdAfter: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          createdBefore: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          sampleId: S.optional(S.String),
          subjectId: S.optional(S.String),
          generatedFrom: S.optional(S.String),
          creationType: S.optional(S.String),
        }),
      ).annotate({ identifier: "ReadSetFilter" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          filter: S.optional(__S(944, __c118, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/sequencestore/{sequenceStoreId}/readsets" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListReadSetsRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          arn: S.String,
          sequenceStoreId: S.String,
          subjectId: S.optional(S.String),
          sampleId: S.optional(S.String),
          status: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
          referenceArn: S.optional(S.String),
          fileType: S.String,
          sequenceInformation: S.optional(__S(704, __c88, 0)),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          statusMessage: S.optional(S.String),
          creationType: S.optional(S.String),
          etag: S.optional(__S(705, __c88, 1)),
        }),
      ).annotate({ identifier: "ReadSetListItem" });
    case 3:
      return S.Array(__S(946, __c118, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), readSets: __S(947, __c118, 3) }),
      ).annotate({ identifier: "ListReadSetsResponse" });
  }
}
function __c119(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          createdAfter: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          createdBefore: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "ReadSetUploadPartListFilter" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          sequenceStoreId: S.String.pipe(T.HttpLabel("sequenceStoreId")),
          uploadId: S.String.pipe(T.HttpLabel("uploadId")),
          partSource: S.String,
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          filter: S.optional(__S(952, __c119, 0)),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/sequencestore/{sequenceStoreId}/upload/{uploadId}/parts",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListReadSetUploadPartsRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          partNumber: S.Number,
          partSize: S.Number,
          partSource: S.String,
          checksum: S.String,
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          lastUpdatedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "ReadSetUploadPartListItem" });
    case 3:
      return S.Array(__S(954, __c119, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), parts: S.optional(__S(955, __c119, 3)) }),
      ).annotate({ identifier: "ListReadSetUploadPartsResponse" });
  }
}
function __c120(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          referenceStoreId: S.String.pipe(T.HttpLabel("referenceStoreId")),
          filter: S.optional(__S(920, __c115, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/referencestore/{referenceStoreId}/importjobs" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListReferenceImportJobsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          referenceStoreId: S.String,
          roleArn: S.String,
          status: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          completionTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "ImportReferenceJobItem" });
    case 2:
      return S.Array(__S(961, __c120, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), importJobs: S.optional(__S(962, __c120, 2)) }),
      ).annotate({ identifier: "ListReferenceImportJobsResponse" });
  }
}
function __c121(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          md5: S.optional(S.String),
          createdAfter: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          createdBefore: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "ReferenceFilter" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          referenceStoreId: S.String.pipe(T.HttpLabel("referenceStoreId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          filter: S.optional(__S(968, __c121, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/referencestore/{referenceStoreId}/references" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListReferencesRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          arn: S.String,
          referenceStoreId: S.String,
          md5: S.String,
          status: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updateTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "ReferenceListItem" });
    case 3:
      return S.Array(__S(970, __c121, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), references: __S(971, __c121, 3) }),
      ).annotate({ identifier: "ListReferencesResponse" });
  }
}
function __c122(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          createdAfter: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          createdBefore: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "ReferenceStoreFilter" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          filter: S.optional(__S(976, __c122, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/referencestores" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListReferenceStoresRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          arn: S.String,
          id: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
          sseConfig: S.optional(__S(272, __c34, 0)),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "ReferenceStoreDetail" });
    case 3:
      return S.Array(__S(978, __c122, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), referenceStores: __S(979, __c122, 3) }),
      ).annotate({ identifier: "ListReferenceStoresResponse" });
  }
}
function __c123(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          startingToken: S.optional(S.String).pipe(T.HttpQuery("startingToken")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/runCache" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListRunCachesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          cacheBehavior: S.optional(S.String),
          cacheS3Uri: S.optional(S.String),
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          id: S.optional(S.String),
          name: S.optional(S.String),
          status: S.optional(S.String),
        }),
      ).annotate({ identifier: "RunCacheListItem" });
    case 2:
      return S.Array(__S(985, __c123, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(986, __c123, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListRunCachesResponse" });
  }
}
function __c124(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String).pipe(T.HttpQuery("name")),
          startingToken: S.optional(S.String).pipe(T.HttpQuery("startingToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/runGroup" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListRunGroupsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          id: S.optional(S.String),
          name: S.optional(S.String),
          maxCpus: S.optional(S.Number),
          maxRuns: S.optional(S.Number),
          maxDuration: S.optional(S.Number),
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          maxGpus: S.optional(S.Number),
        }),
      ).annotate({ identifier: "RunGroupListItem" });
    case 2:
      return S.Array(__S(993, __c124, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(994, __c124, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListRunGroupsResponse" });
  }
}
function __c125(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String).pipe(T.HttpQuery("name")),
          runGroupId: S.optional(S.String).pipe(T.HttpQuery("runGroupId")),
          batchId: S.optional(S.String).pipe(T.HttpQuery("batchId")),
          startingToken: S.optional(S.String).pipe(T.HttpQuery("startingToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          status: S.optional(S.String).pipe(T.HttpQuery("status")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/run" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListRunsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          id: S.optional(S.String),
          status: S.optional(S.String),
          workflowId: S.optional(S.String),
          batchId: S.optional(S.String),
          name: S.optional(S.String),
          priority: S.optional(S.Number),
          storageCapacity: S.optional(S.Number),
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          startTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          stopTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          storageType: S.optional(S.String),
          workflowVersionName: S.optional(S.String),
          workflowName: S.optional(S.String),
        }),
      ).annotate({ identifier: "RunListItem" });
    case 2:
      return S.Array(__S(1001, __c125, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(1002, __c125, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListRunsResponse" });
  }
}
function __c126(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          batchId: S.String.pipe(T.HttpLabel("batchId")),
          maxItems: S.optional(S.Number).pipe(T.HttpQuery("maxItems")),
          startingToken: S.optional(S.String).pipe(T.HttpQuery("startingToken")),
          submissionStatus: S.optional(S.String).pipe(T.HttpQuery("submissionStatus")),
          runSettingId: S.optional(S.String).pipe(T.HttpQuery("runSettingId")),
          runId: S.optional(S.String).pipe(T.HttpQuery("runId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/runBatch/{batchId}/run" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListRunsInBatchRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          runSettingId: S.optional(S.String),
          runId: S.optional(S.String),
          runInternalUuid: S.optional(S.String),
          runArn: S.optional(S.String),
          submissionStatus: S.optional(S.String),
          submissionFailureReason: S.optional(S.String),
          submissionFailureMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "RunBatchListItem" });
    case 2:
      return S.Array(__S(1009, __c126, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ runs: S.optional(__S(1010, __c126, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListRunsInBatchResponse" });
  }
}
function __c127(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String.pipe(T.HttpLabel("id")),
          status: S.optional(S.String).pipe(T.HttpQuery("status")),
          startingToken: S.optional(S.String).pipe(T.HttpQuery("startingToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/run/{id}/task" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListRunTasksRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          taskId: S.optional(S.String),
          status: S.optional(S.String),
          name: S.optional(S.String),
          cpus: S.optional(S.Number),
          cacheHit: S.optional(S.Boolean),
          cacheS3Uri: S.optional(S.String),
          memory: S.optional(S.Number),
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          startTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          stopTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          gpus: S.optional(S.Number),
          instanceType: S.optional(S.String),
          uuid: S.optional(S.String),
        }),
      ).annotate({ identifier: "TaskListItem" });
    case 2:
      return S.Array(__S(1017, __c127, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(1018, __c127, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListRunTasksResponse" });
  }
}
function __c128(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          createdAfter: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          createdBefore: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          status: S.optional(S.String),
          updatedAfter: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedBefore: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "SequenceStoreFilter" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          filter: S.optional(__S(1024, __c128, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/sequencestores" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListSequenceStoresRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          arn: S.String,
          id: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
          sseConfig: S.optional(__S(272, __c34, 0)),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          fallbackLocation: S.optional(S.String),
          eTagAlgorithmFamily: S.optional(S.String),
          status: S.optional(S.String),
          statusMessage: S.optional(S.String),
          updateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "SequenceStoreDetail" });
    case 3:
      return S.Array(__S(1026, __c128, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), sequenceStores: __S(1027, __c128, 3) }),
      ).annotate({ identifier: "ListSequenceStoresResponse" });
  }
}
function __c129(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArns: S.optional(__S(192, __c24, 0)),
          status: S.optional(__S(192, __c24, 0)),
          type: S.optional(__S(192, __c24, 0)),
        }),
      ).annotate({ identifier: "Filter" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          resourceOwner: S.String,
          filter: S.optional(__S(1032, __c129, 0)),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/shares" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListSharesRequest" });
    case 2:
      return S.Array(__S(808, __c101, 0));
    case 3:
      return S.suspend(() =>
        S.Struct({ shares: __S(1034, __c129, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListSharesResponse" });
  }
}
function __c130(j: number): any {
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
      return S.suspend(() => S.Struct({ tags: __S(256, __c32, 0) })).annotate({
        identifier: "ListTagsForResourceResponse",
      });
  }
}
function __c131(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          ids: S.optional(__S(192, __c24, 0)),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          filter: S.optional(__S(864, __c108, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/import/variants" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListVariantImportJobsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          destinationName: S.String,
          roleArn: S.String,
          status: S.String,
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updateTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          completionTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          runLeftNormalization: S.optional(S.Boolean),
          annotationFields: S.optional(__S(256, __c32, 0)),
        }),
      ).annotate({ identifier: "VariantImportJobItem" });
    case 2:
      return S.Array(__S(1049, __c131, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          variantImportJobs: S.optional(__S(1050, __c131, 2)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListVariantImportJobsResponse" });
  }
}
function __c132(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          ids: S.optional(__S(192, __c24, 0)),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          filter: S.optional(__S(176, __c22, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/variantStores" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListVariantStoresRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          reference: __S(280, __c35, 0),
          status: S.String,
          storeArn: S.String,
          name: S.String,
          description: S.String,
          sseConfig: __S(272, __c34, 0),
          creationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updateTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          statusMessage: S.String,
          storeSizeBytes: S.Number,
        }),
      ).annotate({ identifier: "VariantStoreItem" });
    case 2:
      return S.Array(__S(1057, __c132, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          variantStores: S.optional(__S(1058, __c132, 2)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListVariantStoresResponse" });
  }
}
function __c133(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          type: S.optional(S.String).pipe(T.HttpQuery("type")),
          name: S.optional(S.String).pipe(T.HttpQuery("name")),
          startingToken: S.optional(S.String).pipe(T.HttpQuery("startingToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/workflow" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListWorkflowsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          id: S.optional(S.String),
          name: S.optional(S.String),
          status: S.optional(S.String),
          type: S.optional(S.String),
          digest: S.optional(S.String),
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          metadata: S.optional(__S(256, __c32, 0)),
        }),
      ).annotate({ identifier: "WorkflowListItem" });
    case 2:
      return S.Array(__S(1065, __c133, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(1066, __c133, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListWorkflowsResponse" });
  }
}
function __c134(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workflowId: S.String.pipe(T.HttpLabel("workflowId")),
          type: S.optional(S.String).pipe(T.HttpQuery("type")),
          workflowOwnerId: S.optional(S.String).pipe(T.HttpQuery("workflowOwnerId")),
          startingToken: S.optional(S.String).pipe(T.HttpQuery("startingToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/workflow/{workflowId}/version" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListWorkflowVersionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          workflowId: S.optional(S.String),
          versionName: S.optional(S.String),
          description: S.optional(S.String),
          status: S.optional(S.String),
          type: S.optional(S.String),
          digest: S.optional(S.String),
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          metadata: S.optional(__S(256, __c32, 0)),
        }),
      ).annotate({ identifier: "WorkflowVersionListItem" });
    case 2:
      return S.Array(__S(1073, __c134, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(1074, __c134, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListWorkflowVersionsResponse" });
  }
}
function __c135(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          s3AccessPointArn: S.String.pipe(T.HttpLabel("s3AccessPointArn")),
          s3AccessPolicy: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/s3accesspolicy/{s3AccessPointArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutS3AccessPolicyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          s3AccessPointArn: S.optional(S.String),
          storeId: S.optional(S.String),
          storeType: S.optional(S.String),
        }),
      ).annotate({ identifier: "PutS3AccessPolicyResponse" });
  }
}
function __c136(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          destinationName: S.String,
          roleArn: S.String,
          items: __S(1097, __c137, 1),
          versionName: S.optional(S.String),
          formatOptions: S.optional(__S(595, __c74, 3)),
          runLeftNormalization: S.optional(S.Boolean),
          annotationFields: S.optional(__S(256, __c32, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/import/annotation" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartAnnotationImportRequest" });
  }
}
function __c137(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ source: S.String })).annotate({
        identifier: "AnnotationImportItemSource",
      });
    case 1:
      return S.Array(__S(1096, __c137, 0));
    case 2:
      return S.suspend(() => S.Struct({ jobId: S.String })).annotate({
        identifier: "StartAnnotationImportResponse",
      });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
