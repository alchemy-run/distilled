import * as API from "@distilled.cloud/core/api";
import * as S from "@distilled.cloud/core/schema-lite";
import * as __L from "@distilled.cloud/core/schema-lite";
import * as TxXray from "@distilled.cloud/core/telemetry-xray";
import type * as HttpClient from "effect/http/HttpClient";
import type * as redacted from "effect/Redacted";
import type * as stream from "effect/Stream";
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
  sdkId: "IoTSiteWise",
  serviceShapeName: "AWSIoTSiteWise",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "iotsitewise" });
const ver = /*@__PURE__*/ T.ServiceVersion("2019-12-02");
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
              `https://iotsitewise-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(
              `https://iotsitewise-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            );
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(
              `https://iotsitewise.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://iotsitewise.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://iotsitewise.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "IoTSiteWise",
  service: "IoTSiteWise",
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class ConflictingOperationException
  extends /*@__PURE__*/ S.TaggedError<ConflictingOperationException>()(
    "ConflictingOperationException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      resourceId: S.String,
      resourceArn: S.String,
    },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class InternalFailureException
  extends /*@__PURE__*/ S.TaggedError<InternalFailureException>()(
    "InternalFailureException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(500),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class InvalidRequestException
  extends /*@__PURE__*/ S.TaggedError<InvalidRequestException>()(
    "InvalidRequestException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class LimitExceededException
  extends /*@__PURE__*/ S.TaggedError<LimitExceededException>()(
    "LimitExceededException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(410),
  ).pipe(C.withNotFoundError, C.withThrottlingError, C.withRetryableError) {}
export class PreconditionFailedException
  extends /*@__PURE__*/ S.TaggedError<PreconditionFailedException>()(
    "PreconditionFailedException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      resourceId: S.String,
      resourceArn: S.String,
    },
    /*@__PURE__*/ T.HttpError(412),
  ) {}
export class QueryTimeoutException
  extends /*@__PURE__*/ S.TaggedError<QueryTimeoutException>()(
    "QueryTimeoutException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ResourceAlreadyExistsException
  extends /*@__PURE__*/ S.TaggedError<ResourceAlreadyExistsException>()(
    "ResourceAlreadyExistsException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      resourceId: S.String,
      resourceArn: S.String,
    },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError, C.withAlreadyExistsError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withNotFoundError) {}
export class ServiceUnavailableException
  extends /*@__PURE__*/ S.TaggedError<ServiceUnavailableException>()(
    "ServiceUnavailableException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(503),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(429),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class TooManyTagsException
  extends /*@__PURE__*/ S.TaggedError<TooManyTagsException>()(
    "TooManyTagsException",
    {
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      resourceName: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class UnauthorizedException
  extends /*@__PURE__*/ S.TaggedError<UnauthorizedException>()(
    "UnauthorizedException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(401),
  ).pipe(C.withAuthError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type CustomID = string;
export type ClientToken = string;
export interface AssociateAssetsRequest {
  assetId: string;
  hierarchyId: string;
  childAssetId: string;
  clientToken?: string | undefined;
}
export interface AssociateAssetsResponse {}
export type PropertyAlias = string;
export interface AssociateTimeSeriesToAssetPropertyRequest {
  alias: string;
  assetId: string;
  propertyId: string;
  clientToken?: string | undefined;
}
export interface AssociateTimeSeriesToAssetPropertyResponse {}
export type ID = string;
export type WorkspaceName = string;
export type TimeSeriesId = string;
export type TimeInSeconds = number;
export type OffsetInNanos = number;
export interface TimeInNanos {
  timeInSeconds: number;
  offsetInNanos?: number | undefined;
}
export interface AssociateDataSegmentEntry {
  sourceDatasetId: string;
  timeSeriesId: string;
  startTimestamp: TimeInNanos;
  endTimestamp: TimeInNanos;
}
export type AssociateDataSegmentEntries = AssociateDataSegmentEntry[];
export interface BatchAssociateDataSegmentsToDatasetRequest {
  datasetId: string;
  workspaceName: string;
  associateDataSegmentEntries: AssociateDataSegmentEntry[];
  clientToken?: string | undefined;
}
export type Version = string;
export type DataSegmentErrorCode =
  | "INTERNAL_FAILURE"
  | "VALIDATION_ERROR"
  | "RESOURCE_NOT_FOUND"
  | "LIMIT_EXCEEDED"
  | "CONFLICTING_OPERATION"
  | (string & {});
export type DataSegmentErrorMessage = string;
export interface FailedDataSegmentAssociation {
  sourceDatasetId: string;
  timeSeriesId: string;
  startTimestamp: TimeInNanos;
  endTimestamp: TimeInNanos;
  errorCode: DataSegmentErrorCode;
  errorMessage: string;
}
export type FailedDataSegmentAssociations = FailedDataSegmentAssociation[];
export interface BatchAssociateDataSegmentsToDatasetResponse {
  datasetId: string;
  datasetVersion: string;
  failedAssociations: FailedDataSegmentAssociation[];
}
export type IDs = string[];
export interface BatchAssociateProjectAssetsRequest {
  projectId: string;
  assetIds: string[];
  clientToken?: string | undefined;
}
export type AssetErrorCode = "INTERNAL_FAILURE" | (string & {});
export type AssetErrorMessage = string;
export interface AssetErrorDetails {
  assetId: string;
  code: AssetErrorCode;
  message: string;
}
export type BatchAssociateProjectAssetsErrors = AssetErrorDetails[];
export interface BatchAssociateProjectAssetsResponse {
  errors?: AssetErrorDetails[] | undefined;
}
export interface DeleteDataSegmentEntry {
  timeSeriesId: string;
  startTimestamp: TimeInNanos;
  endTimestamp: TimeInNanos;
}
export type DeleteDataSegmentEntries = DeleteDataSegmentEntry[];
export interface BatchDeleteDatasetDataSegmentsRequest {
  datasetId: string;
  workspaceName: string;
  deleteDataSegmentEntries: DeleteDataSegmentEntry[];
  clientToken?: string | undefined;
}
export interface FailedDataSegmentDeletion {
  timeSeriesId: string;
  startTimestamp: TimeInNanos;
  endTimestamp: TimeInNanos;
  errorCode: DataSegmentErrorCode;
  errorMessage: string;
}
export type FailedDataSegmentDeletions = FailedDataSegmentDeletion[];
export interface BatchDeleteDatasetDataSegmentsResponse {
  datasetId: string;
  datasetVersion: string;
  errors: FailedDataSegmentDeletion[];
}
export interface DisassociateDataSegmentEntry {
  sourceDatasetId: string;
  timeSeriesId: string;
  startTimestamp: TimeInNanos;
  endTimestamp: TimeInNanos;
}
export type DisassociateDataSegmentEntries = DisassociateDataSegmentEntry[];
export interface BatchDisassociateDataSegmentsFromDatasetRequest {
  datasetId: string;
  workspaceName: string;
  disassociateDataSegmentEntries: DisassociateDataSegmentEntry[];
  clientToken?: string | undefined;
}
export interface FailedDataSegmentDisassociation {
  sourceDatasetId: string;
  timeSeriesId: string;
  startTimestamp: TimeInNanos;
  endTimestamp: TimeInNanos;
  errorCode: DataSegmentErrorCode;
  errorMessage: string;
}
export type FailedDataSegmentDisassociations = FailedDataSegmentDisassociation[];
export interface BatchDisassociateDataSegmentsFromDatasetResponse {
  datasetId: string;
  datasetVersion: string;
  failedDisassociations: FailedDataSegmentDisassociation[];
}
export interface BatchDisassociateProjectAssetsRequest {
  projectId: string;
  assetIds: string[];
  clientToken?: string | undefined;
}
export type BatchDisassociateProjectAssetsErrors = AssetErrorDetails[];
export interface BatchDisassociateProjectAssetsResponse {
  errors?: AssetErrorDetails[] | undefined;
}
export type EntryId = string;
export type AssetPropertyAlias = string;
export type AggregateType =
  | "AVERAGE"
  | "COUNT"
  | "MAXIMUM"
  | "MINIMUM"
  | "SUM"
  | "STANDARD_DEVIATION"
  | (string & {});
export type AggregateTypes = AggregateType[];
export type Resolution = string;
export type Quality = "GOOD" | "BAD" | "UNCERTAIN" | (string & {});
export type Qualities = Quality[];
export type TimeOrdering = "ASCENDING" | "DESCENDING" | (string & {});
export interface BatchGetAssetPropertyAggregatesEntry {
  entryId: string;
  assetId?: string | undefined;
  propertyId?: string | undefined;
  propertyAlias?: string | undefined;
  aggregateTypes: AggregateType[];
  resolution: string;
  startDate: Date;
  endDate: Date;
  qualities?: Quality[] | undefined;
  timeOrdering?: TimeOrdering | undefined;
}
export type BatchGetAssetPropertyAggregatesEntries = BatchGetAssetPropertyAggregatesEntry[];
export type NextToken = string;
export type BatchGetAssetPropertyAggregatesMaxResults = number;
export interface BatchGetAssetPropertyAggregatesRequest {
  entries: BatchGetAssetPropertyAggregatesEntry[];
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type BatchGetAssetPropertyAggregatesErrorCode =
  | "ResourceNotFoundException"
  | "InvalidRequestException"
  | "AccessDeniedException"
  | (string & {});
export type ErrorMessage = string;
export interface BatchGetAssetPropertyAggregatesErrorEntry {
  errorCode: BatchGetAssetPropertyAggregatesErrorCode;
  errorMessage: string;
  entryId: string;
}
export type BatchGetAssetPropertyAggregatesErrorEntries =
  BatchGetAssetPropertyAggregatesErrorEntry[];
export type AggregatedDoubleValue = number;
export interface Aggregates {
  average?: number | undefined;
  count?: number | undefined;
  maximum?: number | undefined;
  minimum?: number | undefined;
  sum?: number | undefined;
  standardDeviation?: number | undefined;
}
export interface AggregatedValue {
  timestamp: Date;
  quality?: Quality | undefined;
  value: Aggregates;
}
export type AggregatedValues = AggregatedValue[];
export interface BatchGetAssetPropertyAggregatesSuccessEntry {
  entryId: string;
  aggregatedValues: AggregatedValue[];
}
export type BatchGetAssetPropertyAggregatesSuccessEntries =
  BatchGetAssetPropertyAggregatesSuccessEntry[];
export type BatchEntryCompletionStatus = "SUCCESS" | "ERROR" | (string & {});
export interface BatchGetAssetPropertyAggregatesErrorInfo {
  errorCode: BatchGetAssetPropertyAggregatesErrorCode;
  errorTimestamp: Date;
}
export interface BatchGetAssetPropertyAggregatesSkippedEntry {
  entryId: string;
  completionStatus: BatchEntryCompletionStatus;
  errorInfo?: BatchGetAssetPropertyAggregatesErrorInfo | undefined;
}
export type BatchGetAssetPropertyAggregatesSkippedEntries =
  BatchGetAssetPropertyAggregatesSkippedEntry[];
export interface BatchGetAssetPropertyAggregatesResponse {
  errorEntries: BatchGetAssetPropertyAggregatesErrorEntry[];
  successEntries: BatchGetAssetPropertyAggregatesSuccessEntry[];
  skippedEntries: BatchGetAssetPropertyAggregatesSkippedEntry[];
  nextToken?: string | undefined;
}
export interface BatchGetAssetPropertyValueEntry {
  entryId: string;
  assetId?: string | undefined;
  propertyId?: string | undefined;
  propertyAlias?: string | undefined;
}
export type BatchGetAssetPropertyValueEntries = BatchGetAssetPropertyValueEntry[];
export interface BatchGetAssetPropertyValueRequest {
  entries: BatchGetAssetPropertyValueEntry[];
  nextToken?: string | undefined;
}
export type BatchGetAssetPropertyValueErrorCode =
  | "ResourceNotFoundException"
  | "InvalidRequestException"
  | "AccessDeniedException"
  | (string & {});
export interface BatchGetAssetPropertyValueErrorEntry {
  errorCode: BatchGetAssetPropertyValueErrorCode;
  errorMessage: string;
  entryId: string;
}
export type BatchGetAssetPropertyValueErrorEntries = BatchGetAssetPropertyValueErrorEntry[];
export type PropertyValueStringValue = string;
export type PropertyValueIntegerValue = number;
export type PropertyValueDoubleValue = number;
export type PropertyValueBooleanValue = boolean;
export type RawValueType = "D" | "B" | "S" | "I" | "U" | (string & {});
export interface PropertyValueNullValue {
  valueType: RawValueType;
}
export interface Variant {
  stringValue?: string | undefined;
  integerValue?: number | undefined;
  doubleValue?: number | undefined;
  booleanValue?: boolean | undefined;
  nullValue?: PropertyValueNullValue | undefined;
}
export interface AssetPropertyValue {
  value: Variant;
  timestamp: TimeInNanos;
  quality?: Quality | undefined;
}
export interface BatchGetAssetPropertyValueSuccessEntry {
  entryId: string;
  assetPropertyValue?: AssetPropertyValue | undefined;
}
export type BatchGetAssetPropertyValueSuccessEntries = BatchGetAssetPropertyValueSuccessEntry[];
export interface BatchGetAssetPropertyValueErrorInfo {
  errorCode: BatchGetAssetPropertyValueErrorCode;
  errorTimestamp: Date;
}
export interface BatchGetAssetPropertyValueSkippedEntry {
  entryId: string;
  completionStatus: BatchEntryCompletionStatus;
  errorInfo?: BatchGetAssetPropertyValueErrorInfo | undefined;
}
export type BatchGetAssetPropertyValueSkippedEntries = BatchGetAssetPropertyValueSkippedEntry[];
export interface BatchGetAssetPropertyValueResponse {
  errorEntries: BatchGetAssetPropertyValueErrorEntry[];
  successEntries: BatchGetAssetPropertyValueSuccessEntry[];
  skippedEntries: BatchGetAssetPropertyValueSkippedEntry[];
  nextToken?: string | undefined;
}
export interface BatchGetAssetPropertyValueHistoryEntry {
  entryId: string;
  assetId?: string | undefined;
  propertyId?: string | undefined;
  propertyAlias?: string | undefined;
  startDate?: Date | undefined;
  endDate?: Date | undefined;
  qualities?: Quality[] | undefined;
  timeOrdering?: TimeOrdering | undefined;
}
export type BatchGetAssetPropertyValueHistoryEntries = BatchGetAssetPropertyValueHistoryEntry[];
export type BatchGetAssetPropertyValueHistoryMaxResults = number;
export interface BatchGetAssetPropertyValueHistoryRequest {
  entries: BatchGetAssetPropertyValueHistoryEntry[];
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type BatchGetAssetPropertyValueHistoryErrorCode =
  | "ResourceNotFoundException"
  | "InvalidRequestException"
  | "AccessDeniedException"
  | (string & {});
export interface BatchGetAssetPropertyValueHistoryErrorEntry {
  errorCode: BatchGetAssetPropertyValueHistoryErrorCode;
  errorMessage: string;
  entryId: string;
}
export type BatchGetAssetPropertyValueHistoryErrorEntries =
  BatchGetAssetPropertyValueHistoryErrorEntry[];
export type AssetPropertyValueHistory = AssetPropertyValue[];
export interface BatchGetAssetPropertyValueHistorySuccessEntry {
  entryId: string;
  assetPropertyValueHistory: AssetPropertyValue[];
}
export type BatchGetAssetPropertyValueHistorySuccessEntries =
  BatchGetAssetPropertyValueHistorySuccessEntry[];
export interface BatchGetAssetPropertyValueHistoryErrorInfo {
  errorCode: BatchGetAssetPropertyValueHistoryErrorCode;
  errorTimestamp: Date;
}
export interface BatchGetAssetPropertyValueHistorySkippedEntry {
  entryId: string;
  completionStatus: BatchEntryCompletionStatus;
  errorInfo?: BatchGetAssetPropertyValueHistoryErrorInfo | undefined;
}
export type BatchGetAssetPropertyValueHistorySkippedEntries =
  BatchGetAssetPropertyValueHistorySkippedEntry[];
export interface BatchGetAssetPropertyValueHistoryResponse {
  errorEntries: BatchGetAssetPropertyValueHistoryErrorEntry[];
  successEntries: BatchGetAssetPropertyValueHistorySuccessEntry[];
  skippedEntries: BatchGetAssetPropertyValueHistorySkippedEntry[];
  nextToken?: string | undefined;
}
export type AssetPropertyValues = AssetPropertyValue[];
export interface PutAssetPropertyValueEntry {
  entryId: string;
  assetId?: string | undefined;
  propertyId?: string | undefined;
  propertyAlias?: string | undefined;
  propertyValues: AssetPropertyValue[];
}
export type PutAssetPropertyValueEntries = PutAssetPropertyValueEntry[];
export interface BatchPutAssetPropertyValueRequest {
  enablePartialEntryProcessing?: boolean | undefined;
  entries: PutAssetPropertyValueEntry[];
}
export type BatchPutAssetPropertyValueErrorCode =
  | "ResourceNotFoundException"
  | "InvalidRequestException"
  | "InternalFailureException"
  | "ServiceUnavailableException"
  | "ThrottlingException"
  | "LimitExceededException"
  | "ConflictingOperationException"
  | "TimestampOutOfRangeException"
  | "AccessDeniedException"
  | (string & {});
export type Timestamps = TimeInNanos[];
export interface BatchPutAssetPropertyError {
  errorCode: BatchPutAssetPropertyValueErrorCode;
  errorMessage: string;
  timestamps: TimeInNanos[];
}
export type BatchPutAssetPropertyErrors = BatchPutAssetPropertyError[];
export interface BatchPutAssetPropertyErrorEntry {
  entryId: string;
  errors: BatchPutAssetPropertyError[];
}
export type BatchPutAssetPropertyErrorEntries = BatchPutAssetPropertyErrorEntry[];
export interface BatchPutAssetPropertyValueResponse {
  errorEntries: BatchPutAssetPropertyErrorEntry[];
}
export interface CancelEnrichmentJobRequest {
  workspaceName: string;
  jobId: string;
}
export type EnrichmentJobStatus =
  | "PENDING"
  | "RUNNING"
  | "COMPLETED"
  | "FAILED"
  | "TIMED_OUT"
  | "CANCELLED"
  | (string & {});
export interface CancelEnrichmentJobResponse {
  jobId: string;
  status: EnrichmentJobStatus;
}
export type ResourceName = string;
export type CancelPipelineExecutionRequestReasonString = string;
export interface CancelPipelineExecutionRequest {
  workspaceName: string;
  pipelineName: string;
  pipelineExecutionId: string;
  reason?: string | undefined;
}
export type PipelineExecutionState =
  | "NOT_STARTED"
  | "RUNNING"
  | "SUCCEEDED"
  | "FAILED"
  | "CANCELLING"
  | "CANCELLED"
  | (string & {});
export interface CancelPipelineExecutionResponse {
  state: PipelineExecutionState;
}
export type QueryId = string;
export interface CancelQueryRequest {
  workspaceName: string;
  queryId: string;
}
export type QueryStatus =
  | "SUBMITTED"
  | "RUNNING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELED"
  | "CANCELING"
  | (string & {});
export interface CancelQueryResponse {
  queryId: string;
  status: QueryStatus;
}
export type IdentityId = string;
export interface UserIdentity {
  id: string;
}
export interface GroupIdentity {
  id: string;
}
export type IamArn = string;
export interface IAMUserIdentity {
  arn: string;
}
export interface IAMRoleIdentity {
  arn: string;
}
export interface Identity {
  user?: UserIdentity | undefined;
  group?: GroupIdentity | undefined;
  iamUser?: IAMUserIdentity | undefined;
  iamRole?: IAMRoleIdentity | undefined;
}
export interface PortalResource {
  id: string;
}
export interface ProjectResource {
  id: string;
}
export interface Resource {
  portal?: PortalResource | undefined;
  project?: ProjectResource | undefined;
}
export type Permission = "ADMINISTRATOR" | "VIEWER" | (string & {});
export type TagKey = string;
export type TagValue = string;
export type TagMap = { [key: string]: string | undefined };
export interface CreateAccessPolicyRequest {
  accessPolicyIdentity: Identity;
  accessPolicyResource: Resource;
  accessPolicyPermission: Permission;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type ARN = string;
export interface CreateAccessPolicyResponse {
  accessPolicyId: string;
  accessPolicyArn: string;
}
export type ApplicationName = string;
export type Description = string;
export interface CreateApplicationRequest {
  clientToken?: string | undefined;
  idcInstanceArn: string;
  workspaceName: string;
  name: string;
  description?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type ApplicationId = string;
export type DnsSubdomain = string;
export type ApplicationStatus = "CREATING" | "ACTIVE" | "DELETING" | (string & {});
export interface CreateApplicationResponse {
  arn: string;
  id: string;
  dnsSubdomain: string;
  name: string;
  status: ApplicationStatus;
}
export type Name = string;
export type ExternalId = string;
export interface CreateAssetRequest {
  assetName: string;
  assetModelId: string;
  assetId?: string | undefined;
  assetExternalId?: string | undefined;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  assetDescription?: string | undefined;
}
export type AssetState = "CREATING" | "ACTIVE" | "UPDATING" | "DELETING" | "FAILED" | (string & {});
export type ErrorCode = "VALIDATION_ERROR" | "INTERNAL_FAILURE" | (string & {});
export type DetailedErrorCode =
  | "INCOMPATIBLE_COMPUTE_LOCATION"
  | "INCOMPATIBLE_FORWARDING_CONFIGURATION"
  | (string & {});
export type DetailedErrorMessage = string;
export interface DetailedError {
  code: DetailedErrorCode;
  message: string;
}
export type DetailedErrors = DetailedError[];
export interface ErrorDetails {
  code: ErrorCode;
  message: string;
  details?: DetailedError[] | undefined;
}
export interface AssetStatus {
  state: AssetState;
  error?: ErrorDetails | undefined;
}
export interface CreateAssetResponse {
  assetId: string;
  assetArn: string;
  assetStatus: AssetStatus;
}
export type AssetModelType = "ASSET_MODEL" | "COMPONENT_MODEL" | "INTERFACE" | (string & {});
export type PropertyDataType =
  | "STRING"
  | "INTEGER"
  | "DOUBLE"
  | "BOOLEAN"
  | "STRUCT"
  | "VIDEO"
  | "ANNOTATION"
  | "JSON"
  | (string & {});
export type PropertyUnit = string;
export type DefaultValue = string;
export interface Attribute {
  defaultValue?: string | undefined;
}
export type ForwardingConfigState = "DISABLED" | "ENABLED" | (string & {});
export interface ForwardingConfig {
  state: ForwardingConfigState;
}
export interface MeasurementProcessingConfig {
  forwardingConfig: ForwardingConfig;
}
export interface Measurement {
  processingConfig?: MeasurementProcessingConfig | undefined;
}
export type Expression = string;
export type VariableName = string;
export type Macro = string;
export interface AssetModelPropertyPathSegment {
  id?: string | undefined;
  name?: string | undefined;
}
export type AssetModelPropertyPath = AssetModelPropertyPathSegment[];
export interface VariableValue {
  propertyId?: string | undefined;
  hierarchyId?: string | undefined;
  propertyPath?: AssetModelPropertyPathSegment[] | undefined;
}
export interface ExpressionVariable {
  name: string;
  value: VariableValue;
}
export type ExpressionVariables = ExpressionVariable[];
export type ComputeLocation = "EDGE" | "CLOUD" | (string & {});
export interface TransformProcessingConfig {
  computeLocation: ComputeLocation;
  forwardingConfig?: ForwardingConfig | undefined;
}
export interface Transform {
  expression: string;
  variables: ExpressionVariable[];
  processingConfig?: TransformProcessingConfig | undefined;
}
export type Interval = string;
export type Offset = string;
export interface TumblingWindow {
  interval: string;
  offset?: string | undefined;
}
export interface MetricWindow {
  tumbling?: TumblingWindow | undefined;
}
export interface MetricProcessingConfig {
  computeLocation: ComputeLocation;
}
export interface Metric {
  expression?: string | undefined;
  variables?: ExpressionVariable[] | undefined;
  window: MetricWindow;
  processingConfig?: MetricProcessingConfig | undefined;
}
export interface PropertyType {
  attribute?: Attribute | undefined;
  measurement?: Measurement | undefined;
  transform?: Transform | undefined;
  metric?: Metric | undefined;
}
export interface AssetModelPropertyDefinition {
  id?: string | undefined;
  externalId?: string | undefined;
  name: string;
  dataType: PropertyDataType;
  dataTypeSpec?: string | undefined;
  unit?: string | undefined;
  type: PropertyType;
}
export type AssetModelPropertyDefinitions = AssetModelPropertyDefinition[];
export interface AssetModelHierarchyDefinition {
  id?: string | undefined;
  externalId?: string | undefined;
  name: string;
  childAssetModelId: string;
}
export type AssetModelHierarchyDefinitions = AssetModelHierarchyDefinition[];
export interface AssetModelCompositeModelDefinition {
  id?: string | undefined;
  externalId?: string | undefined;
  name: string;
  description?: string | undefined;
  type: string;
  properties?: AssetModelPropertyDefinition[] | undefined;
}
export type AssetModelCompositeModelDefinitions = AssetModelCompositeModelDefinition[];
export interface CreateAssetModelRequest {
  assetModelName: string;
  assetModelType?: AssetModelType | undefined;
  assetModelId?: string | undefined;
  assetModelExternalId?: string | undefined;
  assetModelDescription?: string | undefined;
  assetModelProperties?: AssetModelPropertyDefinition[] | undefined;
  assetModelHierarchies?: AssetModelHierarchyDefinition[] | undefined;
  assetModelCompositeModels?: AssetModelCompositeModelDefinition[] | undefined;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type AssetModelState =
  | "CREATING"
  | "ACTIVE"
  | "UPDATING"
  | "PROPAGATING"
  | "DELETING"
  | "FAILED"
  | (string & {});
export interface AssetModelStatus {
  state: AssetModelState;
  error?: ErrorDetails | undefined;
}
export interface CreateAssetModelResponse {
  assetModelId: string;
  assetModelArn: string;
  assetModelStatus: AssetModelStatus;
}
export type ETag = string;
export type SelectAll = string;
export type AssetModelVersionType = "LATEST" | "ACTIVE" | (string & {});
export interface CreateAssetModelCompositeModelRequest {
  assetModelId: string;
  assetModelCompositeModelExternalId?: string | undefined;
  parentAssetModelCompositeModelId?: string | undefined;
  assetModelCompositeModelId?: string | undefined;
  assetModelCompositeModelDescription?: string | undefined;
  assetModelCompositeModelName: string;
  assetModelCompositeModelType: string;
  clientToken?: string | undefined;
  composedAssetModelId?: string | undefined;
  assetModelCompositeModelProperties?: AssetModelPropertyDefinition[] | undefined;
  ifMatch?: string | undefined;
  ifNoneMatch?: string | undefined;
  matchForVersionType?: AssetModelVersionType | undefined;
}
export interface AssetModelCompositeModelPathSegment {
  id?: string | undefined;
  name?: string | undefined;
}
export type AssetModelCompositeModelPath = AssetModelCompositeModelPathSegment[];
export interface CreateAssetModelCompositeModelResponse {
  assetModelCompositeModelId: string;
  assetModelCompositeModelPath: AssetModelCompositeModelPathSegment[];
  assetModelStatus: AssetModelStatus;
  assetModelId?: string | undefined;
}
export type BulkImportJobName = string;
export type Bucket = string;
export type ColumnName =
  | "ALIAS"
  | "ASSET_ID"
  | "PROPERTY_ID"
  | "DATA_TYPE"
  | "TIMESTAMP_SECONDS"
  | "TIMESTAMP_NANO_OFFSET"
  | "QUALITY"
  | "VALUE"
  | (string & {});
export type ColumnNames = ColumnName[];
export interface Csv {
  columnNames: ColumnName[];
}
export interface Parquet {}
export interface Mp4 {}
export interface Annotation {}
export interface FileFormat {
  csv?: Csv | undefined;
  parquet?: Parquet | undefined;
  mp4?: Mp4 | undefined;
  annotation?: Annotation | undefined;
}
export interface File {
  bucket: string;
  key: string;
  versionId?: string | undefined;
  alias?: string | undefined;
  startTime?: TimeInNanos | undefined;
  fileFormat?: FileFormat | undefined;
}
export type Files = File[];
export interface ErrorReportLocation {
  bucket: string;
  prefix: string;
}
export interface JobConfiguration {
  fileFormat?: FileFormat | undefined;
}
export type AdaptiveIngestion = boolean;
export type DeleteFilesAfterImport = boolean;
export interface CreateBulkImportJobRequest {
  jobName: string;
  jobRoleArn: string;
  files: File[];
  errorReportLocation: ErrorReportLocation;
  jobConfiguration?: JobConfiguration | undefined;
  adaptiveIngestion?: boolean | undefined;
  deleteFilesAfterImport?: boolean | undefined;
  datasetId?: string | undefined;
  workspaceName?: string | undefined;
}
export type JobStatus =
  | "PENDING"
  | "CANCELLED"
  | "RUNNING"
  | "COMPLETED"
  | "FAILED"
  | "COMPLETED_WITH_FAILURES"
  | (string & {});
export interface CreateBulkImportJobResponse {
  jobId: string;
  jobName: string;
  jobStatus: JobStatus;
}
export type RestrictedName = string;
export type RestrictedDescription = string;
export type InputProperties = string;
export type ResultProperty = string;
export interface ComputationModelAnomalyDetectionConfiguration {
  inputProperties: string;
  resultProperty: string;
}
export interface ComputationModelConfiguration {
  anomalyDetection?: ComputationModelAnomalyDetectionConfiguration | undefined;
}
export type ComputationModelDataBindingVariable = string;
export interface AssetModelPropertyBindingValue {
  assetModelId: string;
  propertyId: string;
}
export interface AssetPropertyBindingValue {
  assetId: string;
  propertyId: string;
}
export type BindingValueList = ComputationModelDataBindingValue[];
export interface ComputationModelDataBindingValue {
  assetModelProperty?: AssetModelPropertyBindingValue | undefined;
  assetProperty?: AssetPropertyBindingValue | undefined;
  list?: ComputationModelDataBindingValue[] | undefined;
}
export type ComputationModelDataBinding = {
  [key: string]: ComputationModelDataBindingValue | undefined;
};
export interface CreateComputationModelRequest {
  computationModelName: string;
  computationModelDescription?: string | undefined;
  computationModelConfiguration: ComputationModelConfiguration;
  computationModelDataBinding: { [key: string]: ComputationModelDataBindingValue | undefined };
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type ComputationModelState =
  | "CREATING"
  | "ACTIVE"
  | "UPDATING"
  | "DELETING"
  | "FAILED"
  | (string & {});
export interface ComputationModelStatus {
  state: ComputationModelState;
  error?: ErrorDetails | undefined;
}
export interface CreateComputationModelResponse {
  computationModelId: string;
  computationModelArn: string;
  computationModelStatus: ComputationModelStatus;
}
export type DashboardDefinition = string;
export interface CreateDashboardRequest {
  projectId: string;
  dashboardName: string;
  dashboardDescription?: string | undefined;
  dashboardDefinition: string;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface CreateDashboardResponse {
  dashboardId: string;
  dashboardArn: string;
}
export type DatasetTypeEnum = "SESSION" | "CURATED" | "EXTERNAL" | (string & {});
export interface SessionConfig {
  sessionStartTimestamp: TimeInNanos;
  sessionEndTimestamp: TimeInNanos;
}
export interface DatasetConfig {
  session?: SessionConfig | undefined;
}
export type MetadataKey = string;
export type MetadataValue = string;
export type Metadata = { [key: string]: string | undefined };
export type DatasetSourceType = "KENDRA" | "SITEWISE" | (string & {});
export type DatasetSourceFormat = "KNOWLEDGE_BASE" | "TIMESERIES" | (string & {});
export interface KendraSourceDetail {
  knowledgeBaseArn: string;
  roleArn: string;
}
export interface SourceDetail {
  kendra?: KendraSourceDetail | undefined;
}
export interface DatasetSource {
  sourceType: DatasetSourceType;
  sourceFormat: DatasetSourceFormat;
  sourceDetail?: SourceDetail | undefined;
}
export interface CreateDatasetRequest {
  datasetId?: string | undefined;
  datasetName: string;
  datasetDescription?: string | undefined;
  datasetType?: DatasetTypeEnum | undefined;
  datasetConfig?: DatasetConfig | undefined;
  workspaceName?: string | undefined;
  metadata?: { [key: string]: string | undefined } | undefined;
  datasetSource: DatasetSource;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type DatasetState =
  | "CREATING"
  | "ACTIVE"
  | "UPDATING"
  | "DELETING"
  | "FAILED"
  | (string & {});
export interface DatasetStatus {
  state: DatasetState;
  error?: ErrorDetails | undefined;
}
export interface CreateDatasetResponse {
  datasetId: string;
  datasetArn: string;
  datasetStatus: DatasetStatus;
}
export type S3Uri = string;
export interface TrimSettings {
  startTime: TimeInNanos;
  endTime: TimeInNanos;
}
export type PositiveInteger = number;
export interface FormatSettings {
  framesPerSecond?: number | undefined;
  widthInPixels?: number | undefined;
  heightInPixels?: number | undefined;
}
export interface TimeseriesItem {
  timeSeriesId?: string | undefined;
  propertyAlias?: string | undefined;
  trimSettings?: TrimSettings | undefined;
  formatSettings?: FormatSettings | undefined;
}
export type TimeseriesList = TimeseriesItem[];
export type DatasetId = string;
export type ExportDataType = "VIDEO" | "TELEMETRY" | "ANNOTATION" | (string & {});
export type ExportDataTypeList = ExportDataType[];
export interface DatasetItem {
  datasetId: string;
  trimSettings?: TrimSettings | undefined;
  exportDataTypes?: ExportDataType[] | undefined;
}
export type ProcessingInput =
  | { timeseries: TimeseriesItem[]; dataset?: undefined }
  | { timeseries?: undefined; dataset: DatasetItem };
export type DatasetExportJobNameInput = string;
export interface ExportErrorReportLocation {
  s3Uri: string;
}
export interface CreateDatasetExportJobRequest {
  workspaceName: string;
  clientToken?: string | undefined;
  destinationS3Uri: string;
  input: ProcessingInput;
  jobName?: string | undefined;
  errorReportLocation: ExportErrorReportLocation;
}
export type DatasetExportJobId = string;
export interface CreateDatasetExportJobResponse {
  jobId: string;
  workspaceName: string;
}
export interface EnrichmentTrimSettings {
  startTime: TimeInNanos;
  endTime: TimeInNanos;
}
export interface EventDetection {
  datasetId: string;
  timeSeriesId?: string | undefined;
  propertyAlias?: string | undefined;
  trimSettings: EnrichmentTrimSettings;
}
export type EnrichmentJobConfiguration = { eventDetection: EventDetection };
export interface CreateEnrichmentJobRequest {
  workspaceName: string;
  jobConfiguration: EnrichmentJobConfiguration;
  clientToken?: string | undefined;
}
export interface CreateEnrichmentJobResponse {
  jobId: string;
  status: EnrichmentJobStatus;
  createdAt: Date;
}
export type GatewayName = string;
export interface Greengrass {
  groupArn: string;
}
export type CoreDeviceThingName = string;
export type CoreDeviceOperatingSystem =
  | "LINUX_AARCH64"
  | "LINUX_AMD64"
  | "WINDOWS_AMD64"
  | (string & {});
export interface GreengrassV2 {
  coreDeviceThingName: string;
  coreDeviceOperatingSystem?: CoreDeviceOperatingSystem | undefined;
}
export type IotCoreThingName = string;
export interface SiemensIE {
  iotCoreThingName: string;
}
export interface GatewayPlatform {
  greengrass?: Greengrass | undefined;
  greengrassV2?: GreengrassV2 | undefined;
  siemensIE?: SiemensIE | undefined;
}
export type GatewayVersion = string;
export interface CreateGatewayRequest {
  gatewayName: string;
  gatewayPlatform: GatewayPlatform;
  gatewayVersion?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface CreateGatewayResponse {
  gatewayId: string;
  gatewayArn: string;
}
export type EnvironmentVariableName = string;
export type EnvironmentVariableValue = string;
export type EnvironmentVariablesMap = { [key: string]: redacted.Redacted<string> | undefined };
export type FailedExecutionRetentionInHours = number;
export interface ArtifactsPersistenceConfiguration {
  failedExecutionRetentionInHours: number;
}
export type ComputeNodeNameList = string[];
export interface ComputeNode {
  computeNodeName: string;
  taskName: string;
  environmentVariables?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  dependsOn?: string[] | undefined;
}
export type ComputeNodeList = ComputeNode[];
export interface CreatePipelineRequest {
  workspaceName: string;
  pipelineName: string;
  description?: string | undefined;
  environmentVariables?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  artifactsPersistenceConfiguration?: ArtifactsPersistenceConfiguration | undefined;
  computations: ComputeNode[];
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export type ResourceErrorCode = "VALIDATION_ERROR" | "INTERNAL_FAILURE" | (string & {});
export interface ResourceError {
  code?: ResourceErrorCode | undefined;
  message?: string | undefined;
}
export type ResourceState =
  | "CREATING"
  | "ACTIVE"
  | "UPDATING"
  | "DELETING"
  | "FAILED"
  | (string & {});
export interface ResourceStatus {
  error?: ResourceError | undefined;
  state?: ResourceState | undefined;
}
export interface CreatePipelineResponse {
  pipelineName: string;
  pipelineArn: string;
  version: string;
  status: ResourceStatus;
}
export type Email = redacted.Redacted<string>;
export type ImageFileData = Uint8Array;
export type ImageFileType = "PNG" | (string & {});
export interface ImageFile {
  data: Uint8Array;
  type: ImageFileType;
}
export type AuthMode = "IAM" | "SSO" | (string & {});
export interface Alarms {
  alarmRoleArn: string;
  notificationLambdaArn?: string | undefined;
}
export type PortalType = "SITEWISE_PORTAL_V1" | "SITEWISE_PORTAL_V2" | (string & {});
export type PortalTypeKey = string;
export type PortalTools = string[];
export interface PortalTypeEntry {
  portalTools?: string[] | undefined;
}
export type PortalTypeConfiguration = { [key: string]: PortalTypeEntry | undefined };
export interface CreatePortalRequest {
  portalName: string;
  portalDescription?: string | undefined;
  portalContactEmail: redacted.Redacted<string>;
  clientToken?: string | undefined;
  portalLogoImageFile?: ImageFile | undefined;
  roleArn: string;
  tags?: { [key: string]: string | undefined } | undefined;
  portalAuthMode?: AuthMode | undefined;
  notificationSenderEmail?: redacted.Redacted<string> | undefined;
  alarms?: Alarms | undefined;
  portalType?: PortalType | undefined;
  portalTypeConfiguration?: { [key: string]: PortalTypeEntry | undefined } | undefined;
}
export type Url = string;
export type PortalState =
  | "CREATING"
  | "PENDING"
  | "UPDATING"
  | "DELETING"
  | "ACTIVE"
  | "FAILED"
  | (string & {});
export type MonitorErrorCode =
  | "INTERNAL_FAILURE"
  | "VALIDATION_ERROR"
  | "LIMIT_EXCEEDED"
  | (string & {});
export type MonitorErrorMessage = string;
export interface MonitorErrorDetails {
  code?: MonitorErrorCode | undefined;
  message?: string | undefined;
}
export interface PortalStatus {
  state: PortalState;
  error?: MonitorErrorDetails | undefined;
}
export type SSOApplicationId = string;
export interface CreatePortalResponse {
  portalId: string;
  portalArn: string;
  portalStartUrl: string;
  portalStatus: PortalStatus;
  ssoApplicationId: string;
}
export interface CreateProjectRequest {
  portalId: string;
  projectName: string;
  projectDescription?: string | undefined;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface CreateProjectResponse {
  projectId: string;
  projectArn: string;
}
export type EcrUri = redacted.Redacted<string>;
export type IamRoleArn = redacted.Redacted<string>;
export type ProcessingType =
  | "GENERIC_COMPUTE_PROCESSING"
  | "HARDWARE_ACCELERATED_PROCESSING"
  | (string & {});
export type ProcessingUnit =
  | "UNITS_2"
  | "UNITS_4"
  | "UNITS_8"
  | "UNITS_12"
  | "UNITS_16"
  | "UNITS_24"
  | "UNITS_32"
  | "UNITS_36"
  | "UNITS_48"
  | "UNITS_60"
  | "UNITS_64"
  | "UNITS_72"
  | "UNITS_84"
  | "UNITS_96"
  | (string & {});
export type StorageClass =
  | "STANDARD_1"
  | "STANDARD_2"
  | "THROUGHPUT_1"
  | "THROUGHPUT_2"
  | (string & {});
export type EphemeralStorageConfigurationStorageSizeInGiBInteger = number;
export interface EphemeralStorageConfiguration {
  storageClass: StorageClass;
  storageSizeInGiB: number;
}
export type CommandList = redacted.Redacted<string>[];
export type TimeoutSeconds = number;
export type MountRelativePath = string;
export type MountS3AccessPointArn = string;
export type MountS3KeyPrefix = string;
export interface S3AccessPointSource {
  accessPointArn: string;
  prefix?: string | undefined;
}
export type MountSource = { s3AccessPoint: S3AccessPointSource };
export type MountStorageType = "SHARED_STORAGE" | (string & {});
export interface Mount {
  name: string;
  relativePath: string;
  source: MountSource;
  storageType: MountStorageType;
}
export type MountList = Mount[];
export interface ContainerTaskConfiguration {
  ecrUri: redacted.Redacted<string>;
  taskExecutionRole: redacted.Redacted<string>;
  processingType: ProcessingType;
  processingUnit: ProcessingUnit;
  ephemeralStorageConfiguration?: EphemeralStorageConfiguration | undefined;
  command?: redacted.Redacted<string>[] | undefined;
  timeoutSeconds?: number | undefined;
  environmentVariables?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  mounts?: Mount[] | undefined;
}
export type TaskConfiguration = { containerTaskConfiguration: ContainerTaskConfiguration };
export interface CreateTaskRequest {
  workspaceName: string;
  taskName: string;
  description?: string | undefined;
  taskConfiguration: TaskConfiguration;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export interface CreateTaskResponse {
  taskName: string;
  taskArn: string;
  version: string;
  status: ResourceStatus;
}
export type EncryptionType = "SITEWISE_DEFAULT_ENCRYPTION" | "KMS_BASED_ENCRYPTION" | (string & {});
export type KmsKeyId = string;
export interface WorkspaceEncryptionConfiguration {
  encryptionType: EncryptionType;
  kmsKeyId?: string | undefined;
}
export interface CreateWorkspaceRequest {
  workspaceName: string;
  workspaceDescription?: string | undefined;
  encryptionConfiguration: WorkspaceEncryptionConfiguration;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export type WorkspaceState =
  | "CREATING"
  | "ACTIVE"
  | "UPDATING"
  | "DELETING"
  | "FAILED"
  | (string & {});
export interface WorkspaceErrorDetails {
  code: ErrorCode;
  message: string;
}
export interface WorkspaceStatus {
  state: WorkspaceState;
  error?: WorkspaceErrorDetails | undefined;
}
export interface CreateWorkspaceResponse {
  workspaceName: string;
  workspaceArn: string;
  workspaceStatus: WorkspaceStatus;
}
export interface DeleteAccessPolicyRequest {
  accessPolicyId: string;
  clientToken?: string | undefined;
}
export interface DeleteAccessPolicyResponse {}
export interface DeleteApplicationRequest {
  workspaceName: string;
  id: string;
}
export interface DeleteApplicationResponse {}
export interface DeleteAssetRequest {
  assetId: string;
  clientToken?: string | undefined;
}
export interface DeleteAssetResponse {
  assetId?: string | undefined;
  assetStatus: AssetStatus;
}
export interface DeleteAssetModelRequest {
  assetModelId: string;
  clientToken?: string | undefined;
  ifMatch?: string | undefined;
  ifNoneMatch?: string | undefined;
  matchForVersionType?: AssetModelVersionType | undefined;
}
export interface DeleteAssetModelResponse {
  assetModelId?: string | undefined;
  assetModelStatus: AssetModelStatus;
}
export interface DeleteAssetModelCompositeModelRequest {
  assetModelId: string;
  assetModelCompositeModelId: string;
  clientToken?: string | undefined;
  ifMatch?: string | undefined;
  ifNoneMatch?: string | undefined;
  matchForVersionType?: AssetModelVersionType | undefined;
}
export interface DeleteAssetModelCompositeModelResponse {
  assetModelStatus: AssetModelStatus;
  assetModelId?: string | undefined;
}
export interface DeleteAssetModelInterfaceRelationshipRequest {
  assetModelId: string;
  interfaceAssetModelId: string;
  clientToken?: string | undefined;
}
export interface DeleteAssetModelInterfaceRelationshipResponse {
  assetModelId: string;
  interfaceAssetModelId: string;
  assetModelArn: string;
  assetModelStatus: AssetModelStatus;
}
export interface DeleteComputationModelRequest {
  computationModelId: string;
  clientToken?: string | undefined;
}
export interface DeleteComputationModelResponse {
  computationModelStatus: ComputationModelStatus;
}
export interface DeleteDashboardRequest {
  dashboardId: string;
  clientToken?: string | undefined;
}
export interface DeleteDashboardResponse {}
export interface DeleteDatasetRequest {
  datasetId: string;
  workspaceName?: string | undefined;
  clientToken?: string | undefined;
}
export interface DeleteDatasetResponse {
  datasetStatus: DatasetStatus;
}
export interface DeleteGatewayRequest {
  gatewayId: string;
}
export interface DeleteGatewayResponse {}
export interface DeletePipelineRequest {
  workspaceName: string;
  pipelineName: string;
}
export interface DeletePipelineResponse {
  status: ResourceStatus;
}
export interface DeletePipelineExecutionArtifactsRequest {
  workspaceName: string;
  pipelineName: string;
  pipelineExecutionId: string;
}
export type ArtifactsPersistenceStatus = "AVAILABLE" | "DELETING" | "DELETED" | (string & {});
export interface DeletePipelineExecutionArtifactsResponse {
  artifactsPersistenceStatus: ArtifactsPersistenceStatus;
}
export interface DeletePortalRequest {
  portalId: string;
  clientToken?: string | undefined;
}
export interface DeletePortalResponse {
  portalStatus: PortalStatus;
}
export interface DeleteProjectRequest {
  projectId: string;
  clientToken?: string | undefined;
}
export interface DeleteProjectResponse {}
export interface DeleteTaskRequest {
  workspaceName: string;
  taskName: string;
}
export interface DeleteTaskResponse {
  status: ResourceStatus;
}
export interface DeleteTimeSeriesRequest {
  alias?: string | undefined;
  assetId?: string | undefined;
  propertyId?: string | undefined;
  clientToken?: string | undefined;
  workspaceName?: string | undefined;
}
export interface DeleteTimeSeriesResponse {}
export interface DeleteWorkspaceRequest {
  workspaceName: string;
  clientToken?: string | undefined;
}
export interface DeleteWorkspaceResponse {
  workspaceStatus: WorkspaceStatus;
}
export interface DescribeAccessPolicyRequest {
  accessPolicyId: string;
}
export interface DescribeAccessPolicyResponse {
  accessPolicyId: string;
  accessPolicyArn: string;
  accessPolicyIdentity: Identity;
  accessPolicyResource: Resource;
  accessPolicyPermission: Permission;
  accessPolicyCreationDate: Date;
  accessPolicyLastUpdateDate: Date;
}
export interface DescribeActionRequest {
  actionId: string;
}
export interface TargetResource {
  assetId?: string | undefined;
  computationModelId?: string | undefined;
}
export type ActionPayloadString = string;
export interface ActionPayload {
  stringValue: string;
}
export interface ResolveTo {
  assetId: string;
}
export interface DescribeActionResponse {
  actionId: string;
  targetResource: TargetResource;
  actionDefinitionId: string;
  actionPayload: ActionPayload;
  executionTime: Date;
  resolveTo?: ResolveTo | undefined;
}
export interface DescribeApplicationRequest {
  workspaceName: string;
  id: string;
}
export type ApplicationDescription = string;
export interface DescribeApplicationResponse {
  arn: string;
  createdAt: Date;
  dnsSubdomain: string;
  description?: string | undefined;
  id: string;
  idcApplicationArn: string;
  name: string;
  status: ApplicationStatus;
  updatedAt: Date;
  workspaceName: string;
}
export type ExcludeProperties = boolean;
export interface DescribeAssetRequest {
  assetId: string;
  excludeProperties?: boolean | undefined;
}
export type PropertyNotificationTopic = string;
export type PropertyNotificationState = "ENABLED" | "DISABLED" | (string & {});
export interface PropertyNotification {
  topic: string;
  state: PropertyNotificationState;
}
export interface AssetPropertyPathSegment {
  id?: string | undefined;
  name?: string | undefined;
}
export type AssetPropertyPath = AssetPropertyPathSegment[];
export interface AssetProperty {
  id: string;
  externalId?: string | undefined;
  name: string;
  alias?: string | undefined;
  notification?: PropertyNotification | undefined;
  dataType: PropertyDataType;
  dataTypeSpec?: string | undefined;
  unit?: string | undefined;
  path?: AssetPropertyPathSegment[] | undefined;
}
export type AssetProperties = AssetProperty[];
export interface AssetHierarchy {
  id?: string | undefined;
  externalId?: string | undefined;
  name: string;
}
export type AssetHierarchies = AssetHierarchy[];
export interface AssetCompositeModel {
  name: string;
  description?: string | undefined;
  type: string;
  properties: AssetProperty[];
  id?: string | undefined;
  externalId?: string | undefined;
}
export type AssetCompositeModels = AssetCompositeModel[];
export interface AssetCompositeModelPathSegment {
  id?: string | undefined;
  name?: string | undefined;
}
export type AssetCompositeModelPath = AssetCompositeModelPathSegment[];
export interface AssetCompositeModelSummary {
  id: string;
  externalId?: string | undefined;
  name: string;
  type: string;
  description: string;
  path: AssetCompositeModelPathSegment[];
}
export type AssetCompositeModelSummaries = AssetCompositeModelSummary[];
export interface DescribeAssetResponse {
  assetId: string;
  assetExternalId?: string | undefined;
  assetArn: string;
  assetName: string;
  assetModelId: string;
  assetProperties: AssetProperty[];
  assetHierarchies: AssetHierarchy[];
  assetCompositeModels?: AssetCompositeModel[] | undefined;
  assetCreationDate: Date;
  assetLastUpdateDate: Date;
  assetStatus: AssetStatus;
  assetDescription?: string | undefined;
  assetCompositeModelSummaries?: AssetCompositeModelSummary[] | undefined;
}
export interface DescribeAssetCompositeModelRequest {
  assetId: string;
  assetCompositeModelId: string;
}
export interface ActionDefinition {
  actionDefinitionId: string;
  actionName: string;
  actionType: string;
}
export type ActionDefinitions = ActionDefinition[];
export interface DescribeAssetCompositeModelResponse {
  assetId: string;
  assetCompositeModelId: string;
  assetCompositeModelExternalId?: string | undefined;
  assetCompositeModelPath: AssetCompositeModelPathSegment[];
  assetCompositeModelName: string;
  assetCompositeModelDescription: string;
  assetCompositeModelType: string;
  assetCompositeModelProperties: AssetProperty[];
  assetCompositeModelSummaries: AssetCompositeModelSummary[];
  actionDefinitions?: ActionDefinition[] | undefined;
}
export type AssetModelVersionFilter = string;
export interface DescribeAssetModelRequest {
  assetModelId: string;
  excludeProperties?: boolean | undefined;
  assetModelVersion?: string | undefined;
}
export interface AssetModelProperty {
  id?: string | undefined;
  externalId?: string | undefined;
  name: string;
  dataType: PropertyDataType;
  dataTypeSpec?: string | undefined;
  unit?: string | undefined;
  type: PropertyType;
  path?: AssetModelPropertyPathSegment[] | undefined;
}
export type AssetModelProperties = AssetModelProperty[];
export interface AssetModelHierarchy {
  id?: string | undefined;
  externalId?: string | undefined;
  name: string;
  childAssetModelId: string;
}
export type AssetModelHierarchies = AssetModelHierarchy[];
export interface AssetModelCompositeModel {
  name: string;
  description?: string | undefined;
  type: string;
  properties?: AssetModelProperty[] | undefined;
  id?: string | undefined;
  externalId?: string | undefined;
}
export type AssetModelCompositeModels = AssetModelCompositeModel[];
export interface AssetModelCompositeModelSummary {
  id: string;
  externalId?: string | undefined;
  name: string;
  type: string;
  description?: string | undefined;
  path?: AssetModelCompositeModelPathSegment[] | undefined;
}
export type AssetModelCompositeModelSummaries = AssetModelCompositeModelSummary[];
export interface InterfaceRelationship {
  id: string;
}
export type InterfaceDetails = InterfaceRelationship[];
export interface DescribeAssetModelResponse {
  assetModelId: string;
  assetModelExternalId?: string | undefined;
  assetModelArn: string;
  assetModelName: string;
  assetModelType?: AssetModelType | undefined;
  assetModelDescription: string;
  assetModelProperties: AssetModelProperty[];
  assetModelHierarchies: AssetModelHierarchy[];
  assetModelCompositeModels?: AssetModelCompositeModel[] | undefined;
  assetModelCompositeModelSummaries?: AssetModelCompositeModelSummary[] | undefined;
  assetModelCreationDate: Date;
  assetModelLastUpdateDate: Date;
  assetModelStatus: AssetModelStatus;
  assetModelVersion?: string | undefined;
  interfaceDetails?: InterfaceRelationship[] | undefined;
  eTag?: string | undefined;
}
export interface DescribeAssetModelCompositeModelRequest {
  assetModelId: string;
  assetModelCompositeModelId: string;
  assetModelVersion?: string | undefined;
}
export interface CompositionRelationshipItem {
  id?: string | undefined;
}
export type CompositionRelationship = CompositionRelationshipItem[];
export interface CompositionDetails {
  compositionRelationship?: CompositionRelationshipItem[] | undefined;
}
export interface DescribeAssetModelCompositeModelResponse {
  assetModelId: string;
  assetModelCompositeModelId: string;
  assetModelCompositeModelExternalId?: string | undefined;
  assetModelCompositeModelPath: AssetModelCompositeModelPathSegment[];
  assetModelCompositeModelName: string;
  assetModelCompositeModelDescription: string;
  assetModelCompositeModelType: string;
  assetModelCompositeModelProperties: AssetModelProperty[];
  compositionDetails?: CompositionDetails | undefined;
  assetModelCompositeModelSummaries: AssetModelCompositeModelSummary[];
  actionDefinitions?: ActionDefinition[] | undefined;
}
export interface DescribeAssetModelInterfaceRelationshipRequest {
  assetModelId: string;
  interfaceAssetModelId: string;
}
export interface PropertyMapping {
  assetModelPropertyId: string;
  interfaceAssetModelPropertyId: string;
}
export type PropertyMappings = PropertyMapping[];
export interface HierarchyMapping {
  assetModelHierarchyId: string;
  interfaceAssetModelHierarchyId: string;
}
export type HierarchyMappings = HierarchyMapping[];
export interface DescribeAssetModelInterfaceRelationshipResponse {
  assetModelId: string;
  interfaceAssetModelId: string;
  propertyMappings: PropertyMapping[];
  hierarchyMappings: HierarchyMapping[];
}
export interface DescribeAssetPropertyRequest {
  assetId: string;
  propertyId: string;
}
export interface Property {
  id: string;
  externalId?: string | undefined;
  name: string;
  alias?: string | undefined;
  notification?: PropertyNotification | undefined;
  dataType: PropertyDataType;
  unit?: string | undefined;
  type?: PropertyType | undefined;
  path?: AssetPropertyPathSegment[] | undefined;
}
export interface CompositeModelProperty {
  name: string;
  type: string;
  assetProperty: Property;
  id?: string | undefined;
  externalId?: string | undefined;
}
export interface DescribeAssetPropertyResponse {
  assetId: string;
  assetExternalId?: string | undefined;
  assetName: string;
  assetModelId: string;
  assetProperty?: Property | undefined;
  compositeModel?: CompositeModelProperty | undefined;
}
export interface DescribeBulkImportJobRequest {
  jobId: string;
  workspaceName?: string | undefined;
}
export interface DescribeBulkImportJobResponse {
  jobId: string;
  jobName: string;
  jobStatus: JobStatus;
  jobRoleArn: string;
  files: File[];
  errorReportLocation: ErrorReportLocation;
  jobConfiguration?: JobConfiguration | undefined;
  jobCreationDate: Date;
  jobLastUpdateDate: Date;
  adaptiveIngestion?: boolean | undefined;
  deleteFilesAfterImport?: boolean | undefined;
  datasetId?: string | undefined;
  workspaceName?: string | undefined;
}
export type ComputationModelVersionFilter = string;
export interface DescribeComputationModelRequest {
  computationModelId: string;
  computationModelVersion?: string | undefined;
}
export interface DescribeComputationModelResponse {
  computationModelId: string;
  computationModelArn: string;
  computationModelName: string;
  computationModelDescription?: string | undefined;
  computationModelConfiguration: ComputationModelConfiguration;
  computationModelDataBinding: { [key: string]: ComputationModelDataBindingValue | undefined };
  computationModelCreationDate: Date;
  computationModelLastUpdateDate: Date;
  computationModelStatus: ComputationModelStatus;
  computationModelVersion: string;
  actionDefinitions: ActionDefinition[];
}
export type ResolveToResourceType = "ASSET" | (string & {});
export interface DescribeComputationModelExecutionSummaryRequest {
  computationModelId: string;
  resolveToResourceType?: ResolveToResourceType | undefined;
  resolveToResourceId?: string | undefined;
}
export type ComputationModelExecutionSummaryKey = string;
export type ComputationModelExecutionSummaryValue = string;
export type ComputationModelExecutionSummary = { [key: string]: string | undefined };
export interface DescribeComputationModelExecutionSummaryResponse {
  computationModelId: string;
  resolveTo?: ResolveTo | undefined;
  computationModelExecutionSummary: { [key: string]: string | undefined };
}
export interface DescribeDashboardRequest {
  dashboardId: string;
}
export interface DescribeDashboardResponse {
  dashboardId: string;
  dashboardArn: string;
  dashboardName: string;
  projectId: string;
  dashboardDescription?: string | undefined;
  dashboardDefinition: string;
  dashboardCreationDate: Date;
  dashboardLastUpdateDate: Date;
}
export interface DescribeDatasetRequest {
  datasetId: string;
  workspaceName?: string | undefined;
  datasetVersion?: string | undefined;
}
export type DatasetEnrichmentStatus =
  | "FULLY_ENRICHED"
  | "PARTIALLY_ENRICHED"
  | "NOT_ENRICHED"
  | (string & {});
export interface DatasetEnrichmentEntry {
  status: DatasetEnrichmentStatus;
  lastEnrichedAt?: Date | undefined;
}
export interface DatasetEnrichment {
  video?: DatasetEnrichmentEntry | undefined;
}
export interface DescribeDatasetResponse {
  datasetId: string;
  datasetArn: string;
  datasetName: string;
  datasetDescription: string;
  datasetType?: DatasetTypeEnum | undefined;
  datasetConfig?: DatasetConfig | undefined;
  workspaceName?: string | undefined;
  metadata?: { [key: string]: string | undefined } | undefined;
  datasetSource: DatasetSource;
  datasetStatus: DatasetStatus;
  datasetCreationDate: Date;
  datasetLastUpdateDate: Date;
  datasetVersion?: string | undefined;
  enrichmentStatus?: DatasetEnrichment | undefined;
}
export interface DescribeDatasetExportJobRequest {
  workspaceName: string;
  jobId: string;
}
export type DatasetExportJobName = string;
export type DatasetExportJobStatus =
  | "SUBMITTED"
  | "RUNNING"
  | "COMPLETED"
  | "COMPLETED_WITH_ERRORS"
  | "FAILED"
  | (string & {});
export interface DescribeDatasetExportJobResponse {
  jobId: string;
  workspaceName: string;
  jobName?: string | undefined;
  status: DatasetExportJobStatus;
  startedAt: Date;
  completedAt?: Date | undefined;
  destinationS3Uri: string;
  errorReportLocation: ExportErrorReportLocation;
  input: ProcessingInput;
}
export interface DescribeDefaultEncryptionConfigurationRequest {}
export type ConfigurationState = "ACTIVE" | "UPDATE_IN_PROGRESS" | "UPDATE_FAILED" | (string & {});
export interface ConfigurationErrorDetails {
  code: ErrorCode;
  message: string;
}
export interface ConfigurationStatus {
  state: ConfigurationState;
  error?: ConfigurationErrorDetails | undefined;
}
export interface DescribeDefaultEncryptionConfigurationResponse {
  encryptionType: EncryptionType;
  kmsKeyArn?: string | undefined;
  configurationStatus: ConfigurationStatus;
}
export interface DescribeEnrichmentJobRequest {
  workspaceName: string;
  jobId: string;
}
export type JobType = "EVENT_DETECTION" | (string & {});
export interface DescribeEnrichmentJobResponse {
  jobId: string;
  status: EnrichmentJobStatus;
  workspaceName: string;
  jobType: JobType;
  jobConfiguration: EnrichmentJobConfiguration;
  createdAt: Date;
  updatedAt?: Date | undefined;
  completedAt?: Date | undefined;
  cancelledAt?: Date | undefined;
  failureMessage?: string | undefined;
}
export interface DescribeExecutionRequest {
  executionId: string;
}
export type ExecutionState = "RUNNING" | "COMPLETED" | "FAILED" | (string & {});
export interface ExecutionStatus {
  state: ExecutionState;
}
export type ExecutionResultKey = string;
export type ExecutionResultValue = string;
export type ExecutionResult = { [key: string]: string | undefined };
export type ExecutionDetailsKey = string;
export type ExecutionDetailsValue = string;
export type ExecutionDetails = { [key: string]: string | undefined };
export interface DescribeExecutionResponse {
  executionId: string;
  actionType?: string | undefined;
  targetResource: TargetResource;
  targetResourceVersion: string;
  resolveTo?: ResolveTo | undefined;
  executionStartTime: Date;
  executionEndTime?: Date | undefined;
  executionStatus: ExecutionStatus;
  executionResult?: { [key: string]: string | undefined } | undefined;
  executionDetails?: { [key: string]: string | undefined } | undefined;
  executionEntityVersion?: string | undefined;
}
export interface DescribeGatewayRequest {
  gatewayId: string;
}
export type CapabilityNamespace = string;
export type CapabilitySyncStatus =
  | "IN_SYNC"
  | "OUT_OF_SYNC"
  | "SYNC_FAILED"
  | "UNKNOWN"
  | "NOT_APPLICABLE"
  | (string & {});
export interface GatewayCapabilitySummary {
  capabilityNamespace: string;
  capabilitySyncStatus: CapabilitySyncStatus;
}
export type GatewayCapabilitySummaries = GatewayCapabilitySummary[];
export interface DescribeGatewayResponse {
  gatewayId: string;
  gatewayName: string;
  gatewayArn: string;
  gatewayPlatform?: GatewayPlatform | undefined;
  gatewayVersion?: string | undefined;
  gatewayCapabilitySummaries: GatewayCapabilitySummary[];
  creationDate: Date;
  lastUpdateDate: Date;
}
export interface DescribeGatewayCapabilityConfigurationRequest {
  gatewayId: string;
  capabilityNamespace: string;
}
export type CapabilityConfiguration = string;
export interface DescribeGatewayCapabilityConfigurationResponse {
  gatewayId: string;
  capabilityNamespace: string;
  capabilityConfiguration: string;
  capabilitySyncStatus: CapabilitySyncStatus;
}
export interface DescribeLoggingOptionsRequest {
  workspaceName?: string | undefined;
}
export type LoggingLevel = "ERROR" | "INFO" | "OFF" | (string & {});
export interface LoggingOptions {
  level: LoggingLevel;
}
export interface DescribeLoggingOptionsResponse {
  loggingOptions: LoggingOptions;
}
export interface DescribePipelineRequest {
  workspaceName: string;
  pipelineName: string;
  pipelineVersion?: string | undefined;
}
export interface DescribePipelineResponse {
  pipelineName: string;
  workspaceName: string;
  description?: string | undefined;
  pipelineArn: string;
  version: string;
  environmentVariables?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  artifactsPersistenceConfiguration?: ArtifactsPersistenceConfiguration | undefined;
  computations: ComputeNode[];
  status: ResourceStatus;
  createdAt: Date;
  updatedAt: Date;
}
export type PaginationToken = string;
export type DescribePipelineExecutionRequestMaxResultsInteger = number;
export interface DescribePipelineExecutionRequest {
  workspaceName: string;
  pipelineName: string;
  pipelineExecutionId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type PipelineErrorCode =
  | "VALIDATION_ERROR"
  | "INTERNAL_FAILURE"
  | "EXECUTION_ERROR"
  | "TIMED_OUT"
  | (string & {});
export type DetailedPipelineErrorCode =
  | "VALIDATION_ERROR"
  | "INTERNAL_FAILURE"
  | "EXECUTION_ERROR"
  | "TIMED_OUT"
  | (string & {});
export interface DetailedPipelineError {
  code: DetailedPipelineErrorCode;
  message: string;
}
export type DetailedErrorList = DetailedPipelineError[];
export interface PipelineExecutionStateDetails {
  code?: PipelineErrorCode | undefined;
  message: string;
  details?: DetailedPipelineError[] | undefined;
}
export interface PipelineExecutionStatus {
  state: PipelineExecutionState;
  stateDetails?: PipelineExecutionStateDetails | undefined;
}
export type ComputeNodeEnvironmentVariablesMap = {
  [key: string]: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
};
export interface ExecutionEnvironmentVariables {
  global?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  computeNodes?:
    | { [key: string]: { [key: string]: redacted.Redacted<string> | undefined } | undefined }
    | undefined;
}
export type ComputeNodeMountsMap = { [key: string]: Mount[] | undefined };
export interface MountOverrides {
  computeNodes: { [key: string]: Mount[] | undefined };
}
export type ExecutionPriority = number;
export type ComputeNodeExecutionDetailsAttemptNumberInteger = number;
export type ComputeNodeExecutionState =
  | "NOT_STARTED"
  | "QUEUED"
  | "RUNNING"
  | "SUCCEEDED"
  | "FAILED"
  | (string & {});
export type ComputeNodeErrorCode =
  | "VALIDATION_ERROR"
  | "INTERNAL_FAILURE"
  | "EXECUTION_ERROR"
  | "TIMED_OUT"
  | (string & {});
export interface ComputeNodeExecutionStateDetails {
  code: ComputeNodeErrorCode;
  message: string;
  details?: DetailedPipelineError[] | undefined;
}
export interface ComputeNodeExecutionStatus {
  state: ComputeNodeExecutionState;
  stateDetails?: ComputeNodeExecutionStateDetails | undefined;
}
export type ExecutionEnvironmentVariablesMapKeyString = string;
export type ExecutionEnvironmentVariablesMapValueString = string;
export type ExecutionEnvironmentVariablesMap = {
  [key: string]: redacted.Redacted<string> | undefined;
};
export interface ComputeNodeExecutionDetails {
  computeNodeName: string;
  taskName: string;
  taskArn: string;
  taskVersion: string;
  attemptNumber?: number | undefined;
  dependsOn: string[];
  status: ComputeNodeExecutionStatus;
  startTime?: Date | undefined;
  endTime?: Date | undefined;
  executionEnvironmentVariables?:
    | { [key: string]: redacted.Redacted<string> | undefined }
    | undefined;
  executionMounts?: Mount[] | undefined;
}
export type ComputeNodeExecutionDetailsList = ComputeNodeExecutionDetails[];
export interface DescribePipelineExecutionResponse {
  pipelineExecutionId: string;
  pipelineName: string;
  workspaceName: string;
  pipelineVersion: string;
  status: PipelineExecutionStatus;
  startTime?: Date | undefined;
  endTime?: Date | undefined;
  requestEnvironmentVariables: ExecutionEnvironmentVariables;
  requestMountOverrides?: MountOverrides | undefined;
  executionPriority?: number | undefined;
  artifactsPersistenceConfiguration?: ArtifactsPersistenceConfiguration | undefined;
  artifactsPersistenceStatus?: ArtifactsPersistenceStatus | undefined;
  artifactsPersistenceExpiresAt?: Date | undefined;
  computeNodeExecutionDetails: ComputeNodeExecutionDetails[];
  nextToken?: string | undefined;
}
export interface DescribePortalRequest {
  portalId: string;
}
export type PortalClientId = string;
export interface ImageLocation {
  id: string;
  url: string;
}
export interface DescribePortalResponse {
  portalId: string;
  portalArn: string;
  portalName: string;
  portalDescription?: string | undefined;
  portalClientId: string;
  portalStartUrl: string;
  portalContactEmail: redacted.Redacted<string>;
  portalStatus: PortalStatus;
  portalCreationDate: Date;
  portalLastUpdateDate: Date;
  portalLogoImageLocation?: ImageLocation | undefined;
  roleArn?: string | undefined;
  portalAuthMode?: AuthMode | undefined;
  notificationSenderEmail?: redacted.Redacted<string> | undefined;
  alarms?: Alarms | undefined;
  portalType?: PortalType | undefined;
  portalTypeConfiguration?: { [key: string]: PortalTypeEntry | undefined } | undefined;
}
export interface DescribeProjectRequest {
  projectId: string;
}
export interface DescribeProjectResponse {
  projectId: string;
  projectArn: string;
  projectName: string;
  portalId: string;
  projectDescription?: string | undefined;
  projectCreationDate: Date;
  projectLastUpdateDate: Date;
}
export interface DescribeQueryRequest {
  workspaceName: string;
  queryId: string;
}
export interface QueryStatistics {
  rowCount: number;
  bytesScanned: number;
  executionTimeInMillis: number;
}
export type QueryErrorMessage = string;
export interface DescribeQueryResponse {
  queryId: string;
  status: QueryStatus;
  submittedAt: Date;
  completedAt?: Date | undefined;
  statistics?: QueryStatistics | undefined;
  errorMessage?: string | undefined;
}
export type SearchId = string;
export interface DescribeSearchRequest {
  workspaceName: string;
  searchId: string;
}
export type SearchStatus = "QUEUED" | "RUNNING" | "SUCCEEDED" | "FAILED" | (string & {});
export type SearchQueryStatement = redacted.Redacted<string>;
export type SearchType = "DEEP" | "QUICK" | (string & {});
export type GroupId = string;
export interface DescribeSearchResponse {
  searchId: string;
  workspaceName: string;
  status: SearchStatus;
  queryStatement: redacted.Redacted<string>;
  searchType: SearchType;
  statusReason?: string | undefined;
  startedAt?: Date | undefined;
  groupId?: string | undefined;
}
export interface DescribeStorageConfigurationRequest {}
export type StorageType = "SITEWISE_DEFAULT_STORAGE" | "MULTI_LAYER_STORAGE" | (string & {});
export interface CustomerManagedS3Storage {
  s3ResourceArn: string;
  roleArn: string;
}
export interface MultiLayerStorage {
  customerManagedS3Storage: CustomerManagedS3Storage;
}
export type DisassociatedDataStorageState = "ENABLED" | "DISABLED" | (string & {});
export type NumberOfDays = number;
export type Unlimited = boolean;
export interface RetentionPeriod {
  numberOfDays?: number | undefined;
  unlimited?: boolean | undefined;
}
export type WarmTierState = "ENABLED" | "DISABLED" | (string & {});
export interface WarmTierRetentionPeriod {
  numberOfDays?: number | undefined;
  unlimited?: boolean | undefined;
}
export type DisallowIngestNullNaN = boolean;
export interface DescribeStorageConfigurationResponse {
  storageType: StorageType;
  multiLayerStorage?: MultiLayerStorage | undefined;
  disassociatedDataStorage?: DisassociatedDataStorageState | undefined;
  retentionPeriod?: RetentionPeriod | undefined;
  configurationStatus: ConfigurationStatus;
  lastUpdateDate?: Date | undefined;
  warmTier?: WarmTierState | undefined;
  warmTierRetentionPeriod?: WarmTierRetentionPeriod | undefined;
  disallowIngestNullNaN?: boolean | undefined;
}
export interface DescribeTaskRequest {
  workspaceName: string;
  taskName: string;
  taskVersion?: string | undefined;
}
export interface DescribeTaskResponse {
  workspaceName: string;
  taskName: string;
  description?: string | undefined;
  taskArn: string;
  version: string;
  taskConfiguration: TaskConfiguration;
  status: ResourceStatus;
  createdAt: Date;
  updatedAt: Date;
}
export interface DescribeTimeSeriesRequest {
  alias?: string | undefined;
  assetId?: string | undefined;
  propertyId?: string | undefined;
  workspaceName?: string | undefined;
}
export interface DescribeTimeSeriesResponse {
  assetId?: string | undefined;
  propertyId?: string | undefined;
  alias?: string | undefined;
  timeSeriesId: string;
  dataType: PropertyDataType;
  dataTypeSpec?: string | undefined;
  timeSeriesCreationDate: Date;
  timeSeriesLastUpdateDate: Date;
  timeSeriesArn: string;
  workspaceName?: string | undefined;
}
export interface DescribeWorkspaceRequest {
  workspaceName: string;
}
export interface WorkspaceEncryptionConfigurationInfo {
  encryptionType: EncryptionType;
  kmsKeyArn?: string | undefined;
}
export interface DescribeWorkspaceResponse {
  workspaceArn: string;
  workspaceName: string;
  workspaceDescription?: string | undefined;
  workspaceStatus: WorkspaceStatus;
  encryptionConfiguration?: WorkspaceEncryptionConfigurationInfo | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export interface DisassociateAssetsRequest {
  assetId: string;
  hierarchyId: string;
  childAssetId: string;
  clientToken?: string | undefined;
}
export interface DisassociateAssetsResponse {}
export interface DisassociateTimeSeriesFromAssetPropertyRequest {
  alias: string;
  assetId: string;
  propertyId: string;
  clientToken?: string | undefined;
}
export interface DisassociateTimeSeriesFromAssetPropertyResponse {}
export interface ExecuteActionRequest {
  targetResource: TargetResource;
  actionDefinitionId: string;
  actionPayload: ActionPayload;
  clientToken?: string | undefined;
  resolveTo?: ResolveTo | undefined;
}
export interface ExecuteActionResponse {
  actionId: string;
}
export type QueryStatement = redacted.Redacted<string>;
export type ExecuteQueryNextToken = string;
export type ExecuteQueryMaxResults = number;
export interface ExecuteQueryRequest {
  queryStatement: redacted.Redacted<string>;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  clientToken?: string | undefined;
}
export type ScalarType = "BOOLEAN" | "INT" | "DOUBLE" | "TIMESTAMP" | "STRING" | (string & {});
export interface ColumnType {
  scalarType?: ScalarType | undefined;
}
export interface ColumnInfo {
  name?: string | undefined;
  type?: ColumnType | undefined;
}
export type ColumnsList = ColumnInfo[];
export type ScalarValue = string;
export interface Datum {
  scalarValue?: string | undefined;
  arrayValue?: Datum[] | undefined;
  rowValue?: Row | undefined;
  nullValue?: boolean | undefined;
}
export type DatumList = Datum[];
export interface Row {
  data: Datum[];
}
export type Rows = Row[];
export interface ExecuteQueryResponse {
  columns?: ColumnInfo[] | undefined;
  rows?: Row[] | undefined;
  nextToken?: string | undefined;
}
export type GetAssetPropertyValueAggregatesMaxResults = number;
export interface GetAssetPropertyAggregatesRequest {
  assetId?: string | undefined;
  propertyId?: string | undefined;
  propertyAlias?: string | undefined;
  aggregateTypes: AggregateType[];
  resolution: string;
  qualities?: Quality[] | undefined;
  startDate: Date;
  endDate: Date;
  timeOrdering?: TimeOrdering | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface GetAssetPropertyAggregatesResponse {
  aggregatedValues: AggregatedValue[];
  nextToken?: string | undefined;
}
export interface GetAssetPropertyValueRequest {
  assetId?: string | undefined;
  propertyId?: string | undefined;
  propertyAlias?: string | undefined;
}
export interface GetAssetPropertyValueResponse {
  propertyValue?: AssetPropertyValue | undefined;
}
export type GetAssetPropertyValueHistoryMaxResults = number;
export interface GetAssetPropertyValueHistoryRequest {
  assetId?: string | undefined;
  propertyId?: string | undefined;
  propertyAlias?: string | undefined;
  startDate?: Date | undefined;
  endDate?: Date | undefined;
  qualities?: Quality[] | undefined;
  timeOrdering?: TimeOrdering | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface GetAssetPropertyValueHistoryResponse {
  assetPropertyValueHistory: AssetPropertyValue[];
  nextToken?: string | undefined;
}
export type GetCaptureDataNextToken = string;
export interface GetCaptureDataRequest {
  workspaceName: string;
  startTime: TimeInNanos;
  endTime: TimeInNanos;
  timeSeriesId?: string | undefined;
  propertyAlias?: string | undefined;
  formatSettings?: FormatSettings | undefined;
  nextToken?: string | undefined;
}
export type CaptureBlob = Uint8Array;
export type VideoDataType = "VIDEO-MP4" | (string & {});
export interface GetCaptureDataResponse {
  data: Uint8Array;
  startTime: TimeInNanos;
  endTime: TimeInNanos;
  dataType: VideoDataType;
  nextToken?: string | undefined;
}
export type IntervalInSeconds = number;
export type MaxInterpolatedResults = number;
export type InterpolationType = string;
export type IntervalWindowInSeconds = number;
export interface GetInterpolatedAssetPropertyValuesRequest {
  assetId?: string | undefined;
  propertyId?: string | undefined;
  propertyAlias?: string | undefined;
  startTimeInSeconds: number;
  startTimeOffsetInNanos?: number | undefined;
  endTimeInSeconds: number;
  endTimeOffsetInNanos?: number | undefined;
  quality: Quality;
  intervalInSeconds: number;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  type: string;
  intervalWindowInSeconds?: number | undefined;
}
export interface InterpolatedAssetPropertyValue {
  timestamp: TimeInNanos;
  value: Variant;
}
export type InterpolatedAssetPropertyValues = InterpolatedAssetPropertyValue[];
export interface GetInterpolatedAssetPropertyValuesResponse {
  interpolatedAssetPropertyValues: InterpolatedAssetPropertyValue[];
  nextToken?: string | undefined;
}
export type QueryMaxResults = number;
export type QueryNextToken = string;
export interface GetQueryResultsRequest {
  workspaceName: string;
  queryId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type ColumnLabel = string;
export type ColumnDataType = string;
export interface ColumnInformation {
  name: string;
  type: string;
}
export type ColumnInformationList = ColumnInformation[];
export type ColumnValue = string;
export type Result = (string | null)[];
export type RowList = (string | null)[][];
export interface GetQueryResultsResponse {
  columnInfo?: ColumnInformation[] | undefined;
  rows?: (string | null)[][] | undefined;
  nextToken?: string | undefined;
}
export type GetSearchResultsRequestMaxResultsInteger = number;
export interface GetSearchResultsRequest {
  searchId: string;
  workspaceName: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface SearchResult {
  searchId: string;
  workspaceName: string;
  datasetId: string;
  timeSeriesId: string;
  startTimestamp: TimeInNanos;
  endTimestamp: TimeInNanos;
  topTimestamp: TimeInNanos;
  score: number;
}
export type SearchResultList = SearchResult[];
export interface GetSearchResultsResponse {
  searchResults: SearchResult[];
  nextToken?: string | undefined;
}
export type ConversationId = string;
export type MessageInput = redacted.Redacted<string>;
export interface InvokeAssistantRequest {
  conversationId?: string | undefined;
  message: redacted.Redacted<string>;
  enableTrace?: boolean | undefined;
}
export interface Trace {
  text?: string | undefined;
}
export interface Location {
  uri?: string | undefined;
}
export interface Source {
  arn?: string | undefined;
  location?: Location | undefined;
}
export interface DataSetReference {
  datasetArn?: string | undefined;
  source?: Source | undefined;
}
export interface Reference {
  dataset?: DataSetReference | undefined;
}
export interface Content {
  text?: string | undefined;
}
export interface Citation {
  reference?: Reference | undefined;
  content?: Content | undefined;
}
export type Citations = Citation[];
export interface InvocationOutput {
  message?: string | undefined;
  citations?: Citation[] | undefined;
}
export type ResourceId = string;
export type ResourceArn = string;
export type ResponseStream =
  | {
      trace: Trace;
      output?: undefined;
      accessDeniedException?: undefined;
      conflictingOperationException?: undefined;
      internalFailureException?: undefined;
      invalidRequestException?: undefined;
      limitExceededException?: undefined;
      resourceNotFoundException?: undefined;
      throttlingException?: undefined;
    }
  | {
      trace?: undefined;
      output: InvocationOutput;
      accessDeniedException?: undefined;
      conflictingOperationException?: undefined;
      internalFailureException?: undefined;
      invalidRequestException?: undefined;
      limitExceededException?: undefined;
      resourceNotFoundException?: undefined;
      throttlingException?: undefined;
    }
  | {
      trace?: undefined;
      output?: undefined;
      accessDeniedException: AccessDeniedException;
      conflictingOperationException?: undefined;
      internalFailureException?: undefined;
      invalidRequestException?: undefined;
      limitExceededException?: undefined;
      resourceNotFoundException?: undefined;
      throttlingException?: undefined;
    }
  | {
      trace?: undefined;
      output?: undefined;
      accessDeniedException?: undefined;
      conflictingOperationException: ConflictingOperationException;
      internalFailureException?: undefined;
      invalidRequestException?: undefined;
      limitExceededException?: undefined;
      resourceNotFoundException?: undefined;
      throttlingException?: undefined;
    }
  | {
      trace?: undefined;
      output?: undefined;
      accessDeniedException?: undefined;
      conflictingOperationException?: undefined;
      internalFailureException: InternalFailureException;
      invalidRequestException?: undefined;
      limitExceededException?: undefined;
      resourceNotFoundException?: undefined;
      throttlingException?: undefined;
    }
  | {
      trace?: undefined;
      output?: undefined;
      accessDeniedException?: undefined;
      conflictingOperationException?: undefined;
      internalFailureException?: undefined;
      invalidRequestException: InvalidRequestException;
      limitExceededException?: undefined;
      resourceNotFoundException?: undefined;
      throttlingException?: undefined;
    }
  | {
      trace?: undefined;
      output?: undefined;
      accessDeniedException?: undefined;
      conflictingOperationException?: undefined;
      internalFailureException?: undefined;
      invalidRequestException?: undefined;
      limitExceededException: LimitExceededException;
      resourceNotFoundException?: undefined;
      throttlingException?: undefined;
    }
  | {
      trace?: undefined;
      output?: undefined;
      accessDeniedException?: undefined;
      conflictingOperationException?: undefined;
      internalFailureException?: undefined;
      invalidRequestException?: undefined;
      limitExceededException?: undefined;
      resourceNotFoundException: ResourceNotFoundException;
      throttlingException?: undefined;
    }
  | {
      trace?: undefined;
      output?: undefined;
      accessDeniedException?: undefined;
      conflictingOperationException?: undefined;
      internalFailureException?: undefined;
      invalidRequestException?: undefined;
      limitExceededException?: undefined;
      resourceNotFoundException?: undefined;
      throttlingException: ThrottlingException;
    };
export interface InvokeAssistantResponse {
  body: stream.Stream<ResponseStream, Error, never>;
  conversationId: string;
}
export type IdentityType = "USER" | "GROUP" | "IAM" | (string & {});
export type ResourceType = "PORTAL" | "PROJECT" | (string & {});
export type MaxResults = number;
export interface ListAccessPoliciesRequest {
  identityType?: IdentityType | undefined;
  identityId?: string | undefined;
  resourceType?: ResourceType | undefined;
  resourceId?: string | undefined;
  iamArn?: string | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface AccessPolicySummary {
  id: string;
  identity: Identity;
  resource: Resource;
  permission: Permission;
  creationDate?: Date | undefined;
  lastUpdateDate?: Date | undefined;
}
export type AccessPolicySummaries = AccessPolicySummary[];
export interface ListAccessPoliciesResponse {
  accessPolicySummaries: AccessPolicySummary[];
  nextToken?: string | undefined;
}
export type TargetResourceType = "ASSET" | "COMPUTATION_MODEL" | (string & {});
export interface ListActionsRequest {
  targetResourceType: TargetResourceType;
  targetResourceId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  resolveToResourceType?: ResolveToResourceType | undefined;
  resolveToResourceId?: string | undefined;
}
export interface ActionSummary {
  actionId?: string | undefined;
  actionDefinitionId?: string | undefined;
  targetResource?: TargetResource | undefined;
  resolveTo?: ResolveTo | undefined;
}
export type ActionSummaries = ActionSummary[];
export interface ListActionsResponse {
  actionSummaries: ActionSummary[];
  nextToken: string;
}
export interface ListApplicationsRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ApplicationSummary {
  arn: string;
  id: string;
  name: string;
  status: ApplicationStatus;
  createdAt: Date;
  workspaceName: string;
}
export type ApplicationList = ApplicationSummary[];
export interface ListApplicationsResponse {
  nextToken?: string | undefined;
  applications: ApplicationSummary[];
}
export interface ListAssetModelCompositeModelsRequest {
  assetModelId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  assetModelVersion?: string | undefined;
}
export interface ListAssetModelCompositeModelsResponse {
  assetModelCompositeModelSummaries: AssetModelCompositeModelSummary[];
  nextToken?: string | undefined;
}
export type ListAssetModelPropertiesFilter = "ALL" | "BASE" | (string & {});
export interface ListAssetModelPropertiesRequest {
  assetModelId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  filter?: ListAssetModelPropertiesFilter | undefined;
  assetModelVersion?: string | undefined;
}
export interface InterfaceSummary {
  interfaceAssetModelId: string;
  interfaceAssetModelPropertyId: string;
}
export type InterfaceSummaries = InterfaceSummary[];
export interface AssetModelPropertySummary {
  id?: string | undefined;
  externalId?: string | undefined;
  name: string;
  dataType: PropertyDataType;
  dataTypeSpec?: string | undefined;
  unit?: string | undefined;
  type: PropertyType;
  assetModelCompositeModelId?: string | undefined;
  path?: AssetModelPropertyPathSegment[] | undefined;
  interfaceSummaries?: InterfaceSummary[] | undefined;
}
export type AssetModelPropertySummaries = AssetModelPropertySummary[];
export interface ListAssetModelPropertiesResponse {
  assetModelPropertySummaries: AssetModelPropertySummary[];
  nextToken?: string | undefined;
}
export type ListAssetModelsTypeFilter = AssetModelType[];
export interface ListAssetModelsRequest {
  assetModelTypes?: AssetModelType[] | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  assetModelVersion?: string | undefined;
}
export interface AssetModelSummary {
  id: string;
  externalId?: string | undefined;
  arn: string;
  name: string;
  assetModelType?: AssetModelType | undefined;
  description?: string | undefined;
  creationDate: Date;
  lastUpdateDate: Date;
  status: AssetModelStatus;
  version?: string | undefined;
}
export type AssetModelSummaries = AssetModelSummary[];
export interface ListAssetModelsResponse {
  assetModelSummaries: AssetModelSummary[];
  nextToken?: string | undefined;
}
export type ListAssetPropertiesFilter = "ALL" | "BASE" | (string & {});
export interface ListAssetPropertiesRequest {
  assetId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  filter?: ListAssetPropertiesFilter | undefined;
}
export interface AssetPropertySummary {
  id: string;
  externalId?: string | undefined;
  alias?: string | undefined;
  unit?: string | undefined;
  notification?: PropertyNotification | undefined;
  assetCompositeModelId?: string | undefined;
  path?: AssetPropertyPathSegment[] | undefined;
}
export type AssetPropertySummaries = AssetPropertySummary[];
export interface ListAssetPropertiesResponse {
  assetPropertySummaries: AssetPropertySummary[];
  nextToken?: string | undefined;
}
export type TraversalType = "PATH_TO_ROOT" | (string & {});
export interface ListAssetRelationshipsRequest {
  assetId: string;
  traversalType: TraversalType;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface AssetHierarchyInfo {
  parentAssetId?: string | undefined;
  childAssetId?: string | undefined;
}
export type AssetRelationshipType = "HIERARCHY" | (string & {});
export interface AssetRelationshipSummary {
  hierarchyInfo?: AssetHierarchyInfo | undefined;
  relationshipType: AssetRelationshipType;
}
export type AssetRelationshipSummaries = AssetRelationshipSummary[];
export interface ListAssetRelationshipsResponse {
  assetRelationshipSummaries: AssetRelationshipSummary[];
  nextToken?: string | undefined;
}
export type ListAssetsFilter = "ALL" | "TOP_LEVEL" | (string & {});
export interface ListAssetsRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  assetModelId?: string | undefined;
  filter?: ListAssetsFilter | undefined;
}
export interface AssetSummary {
  id: string;
  externalId?: string | undefined;
  arn: string;
  name: string;
  assetModelId: string;
  creationDate: Date;
  lastUpdateDate: Date;
  status: AssetStatus;
  hierarchies: AssetHierarchy[];
  description?: string | undefined;
}
export type AssetSummaries = AssetSummary[];
export interface ListAssetsResponse {
  assetSummaries: AssetSummary[];
  nextToken?: string | undefined;
}
export type TraversalDirection = "PARENT" | "CHILD" | (string & {});
export interface ListAssociatedAssetsRequest {
  assetId: string;
  hierarchyId?: string | undefined;
  traversalDirection?: TraversalDirection | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface AssociatedAssetsSummary {
  id: string;
  externalId?: string | undefined;
  arn: string;
  name: string;
  assetModelId: string;
  creationDate: Date;
  lastUpdateDate: Date;
  status: AssetStatus;
  hierarchies: AssetHierarchy[];
  description?: string | undefined;
}
export type AssociatedAssetsSummaries = AssociatedAssetsSummary[];
export interface ListAssociatedAssetsResponse {
  assetSummaries: AssociatedAssetsSummary[];
  nextToken?: string | undefined;
}
export type ListBulkImportJobsFilter =
  | "ALL"
  | "PENDING"
  | "RUNNING"
  | "CANCELLED"
  | "FAILED"
  | "COMPLETED_WITH_FAILURES"
  | "COMPLETED"
  | (string & {});
export interface ListBulkImportJobsRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  filter?: ListBulkImportJobsFilter | undefined;
  workspaceName?: string | undefined;
}
export interface JobSummary {
  id: string;
  name: string;
  status: JobStatus;
}
export type JobSummaries = JobSummary[];
export interface ListBulkImportJobsResponse {
  jobSummaries: JobSummary[];
  nextToken?: string | undefined;
}
export interface ListCompositionRelationshipsRequest {
  assetModelId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface CompositionRelationshipSummary {
  assetModelId: string;
  assetModelCompositeModelId: string;
  assetModelCompositeModelType: string;
}
export type CompositionRelationshipSummaries = CompositionRelationshipSummary[];
export interface ListCompositionRelationshipsResponse {
  compositionRelationshipSummaries: CompositionRelationshipSummary[];
  nextToken?: string | undefined;
}
export interface AssetBindingValueFilter {
  assetId: string;
}
export interface AssetModelBindingValueFilter {
  assetModelId: string;
}
export interface AssetPropertyBindingValueFilter {
  assetId: string;
  propertyId: string;
}
export interface AssetModelPropertyBindingValueFilter {
  assetModelId: string;
  propertyId: string;
}
export interface DataBindingValueFilter {
  asset?: AssetBindingValueFilter | undefined;
  assetModel?: AssetModelBindingValueFilter | undefined;
  assetProperty?: AssetPropertyBindingValueFilter | undefined;
  assetModelProperty?: AssetModelPropertyBindingValueFilter | undefined;
}
export interface ListComputationModelDataBindingUsagesRequest {
  dataBindingValueFilter: DataBindingValueFilter;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type ComputationModelIdList = string[];
export interface DataBindingValue {
  assetModelProperty?: AssetModelPropertyBindingValue | undefined;
  assetProperty?: AssetPropertyBindingValue | undefined;
}
export interface MatchedDataBinding {
  value: DataBindingValue;
}
export interface ComputationModelDataBindingUsageSummary {
  computationModelIds: string[];
  matchedDataBinding: MatchedDataBinding;
}
export type ComputationModelDataBindingUsageSummaries = ComputationModelDataBindingUsageSummary[];
export interface ListComputationModelDataBindingUsagesResponse {
  dataBindingUsageSummaries: ComputationModelDataBindingUsageSummary[];
  nextToken?: string | undefined;
}
export interface ListComputationModelResolveToResourcesRequest {
  computationModelId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface ComputationModelResolveToResourceSummary {
  resolveTo?: ResolveTo | undefined;
}
export type ComputationModelResolveToResourceSummaries = ComputationModelResolveToResourceSummary[];
export interface ListComputationModelResolveToResourcesResponse {
  computationModelResolveToResourceSummaries: ComputationModelResolveToResourceSummary[];
  nextToken?: string | undefined;
}
export type ComputationModelType = "ANOMALY_DETECTION" | (string & {});
export interface ListComputationModelsRequest {
  computationModelType?: ComputationModelType | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface ComputationModelSummary {
  id: string;
  arn: string;
  name: string;
  description?: string | undefined;
  type: ComputationModelType;
  creationDate: Date;
  lastUpdateDate: Date;
  status: ComputationModelStatus;
  version: string;
}
export type ComputationModelSummaries = ComputationModelSummary[];
export interface ListComputationModelsResponse {
  computationModelSummaries: ComputationModelSummary[];
  nextToken?: string | undefined;
}
export interface ListDashboardsRequest {
  projectId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface DashboardSummary {
  id: string;
  name: string;
  description?: string | undefined;
  creationDate?: Date | undefined;
  lastUpdateDate?: Date | undefined;
}
export type DashboardSummaries = DashboardSummary[];
export interface ListDashboardsResponse {
  dashboardSummaries: DashboardSummary[];
  nextToken?: string | undefined;
}
export interface ListDatasetDataSegmentRelationshipsRequest {
  datasetId: string;
  workspaceName: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface DataSegmentRelationshipSummary {
  targetDatasetId: string;
  sourceDatasetId: string;
  timeSeriesId: string;
  startTimestamp: TimeInNanos;
  endTimestamp: TimeInNanos;
}
export type DataSegmentRelationshipSummaries = DataSegmentRelationshipSummary[];
export interface ListDatasetDataSegmentRelationshipsResponse {
  dataSegmentRelationshipSummaries: DataSegmentRelationshipSummary[];
  nextToken?: string | undefined;
}
export interface ListDatasetDataSegmentsRequest {
  datasetId: string;
  workspaceName: string;
  datasetVersion?: string | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type EnrichmentStatus = "ENRICHED" | "NOT_ENRICHED" | (string & {});
export interface DataSegmentEnrichment {
  status: EnrichmentStatus;
  lastEnrichedAt?: Date | undefined;
}
export interface DataSegmentSummary {
  sourceDatasetId: string;
  timeSeriesId: string;
  startTimestamp: TimeInNanos;
  endTimestamp: TimeInNanos;
  alias: string;
  dataType: PropertyDataType;
  enrichment?: DataSegmentEnrichment | undefined;
}
export type DataSegmentSummaries = DataSegmentSummary[];
export interface ListDatasetDataSegmentsResponse {
  dataSegments: DataSegmentSummary[];
  nextToken?: string | undefined;
}
export type DatasetExportJobFilter =
  | "ALL"
  | "SUBMITTED"
  | "RUNNING"
  | "COMPLETED"
  | "COMPLETED_WITH_ERRORS"
  | "FAILED"
  | (string & {});
export type ListExportJobsMaxResults = number;
export type ListExportJobsNextToken = string;
export interface ListDatasetExportJobsRequest {
  workspaceName: string;
  filter?: DatasetExportJobFilter | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ExportJobSummary {
  jobId: string;
  jobName?: string | undefined;
  status: DatasetExportJobStatus;
  startedAt: Date;
  completedAt?: Date | undefined;
  destinationS3Uri: string;
}
export type ExportJobSummaryList = ExportJobSummary[];
export interface ListDatasetExportJobsResponse {
  jobs: ExportJobSummary[];
  nextToken?: string | undefined;
}
export interface ListDatasetsRequest {
  sourceType: DatasetSourceType;
  workspaceName?: string | undefined;
  datasetType?: DatasetTypeEnum | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface DatasetSummary {
  id: string;
  arn: string;
  name: string;
  description: string;
  sourceType?: DatasetSourceType | undefined;
  datasetType?: DatasetTypeEnum | undefined;
  creationDate: Date;
  lastUpdateDate: Date;
  status: DatasetStatus;
  enrichmentStatus?: DatasetEnrichment | undefined;
}
export type DatasetSummaries = DatasetSummary[];
export interface ListDatasetsResponse {
  datasetSummaries: DatasetSummary[];
  nextToken?: string | undefined;
  workspaceName?: string | undefined;
}
export interface ListEnrichmentJobsRequest {
  workspaceName: string;
  datasetId?: string | undefined;
  propertyAlias?: string | undefined;
  timeSeriesId?: string | undefined;
  status?: EnrichmentJobStatus | undefined;
  jobType?: JobType | undefined;
  startDate?: Date | undefined;
  endDate?: Date | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface EnrichmentJobSummary {
  jobId: string;
  status: EnrichmentJobStatus;
  workspaceName: string;
  jobType: JobType;
  datasetId: string;
  propertyAlias?: string | undefined;
  timeSeriesId?: string | undefined;
  createdAt: Date;
  updatedAt?: Date | undefined;
}
export type EnrichmentJobSummaries = EnrichmentJobSummary[];
export interface ListEnrichmentJobsResponse {
  jobs: EnrichmentJobSummary[];
  nextToken?: string | undefined;
}
export interface ListExecutionsRequest {
  targetResourceType: TargetResourceType;
  targetResourceId: string;
  resolveToResourceType?: ResolveToResourceType | undefined;
  resolveToResourceId?: string | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  actionType?: string | undefined;
}
export interface ExecutionSummary {
  executionId: string;
  actionType?: string | undefined;
  targetResource: TargetResource;
  targetResourceVersion: string;
  resolveTo?: ResolveTo | undefined;
  executionStartTime: Date;
  executionEndTime?: Date | undefined;
  executionStatus: ExecutionStatus;
  executionEntityVersion?: string | undefined;
}
export type ExecutionSummaries = ExecutionSummary[];
export interface ListExecutionsResponse {
  executionSummaries: ExecutionSummary[];
  nextToken?: string | undefined;
}
export interface ListGatewaysRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface GatewaySummary {
  gatewayId: string;
  gatewayName: string;
  gatewayPlatform?: GatewayPlatform | undefined;
  gatewayVersion?: string | undefined;
  gatewayCapabilitySummaries?: GatewayCapabilitySummary[] | undefined;
  creationDate: Date;
  lastUpdateDate: Date;
}
export type GatewaySummaries = GatewaySummary[];
export interface ListGatewaysResponse {
  gatewaySummaries: GatewaySummary[];
  nextToken?: string | undefined;
}
export interface ListInterfaceRelationshipsRequest {
  interfaceAssetModelId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface InterfaceRelationshipSummary {
  id: string;
}
export type InterfaceRelationshipSummaries = InterfaceRelationshipSummary[];
export interface ListInterfaceRelationshipsResponse {
  interfaceRelationshipSummaries: InterfaceRelationshipSummary[];
  nextToken?: string | undefined;
}
export type ListPipelineExecutionsRequestMaxResultsInteger = number;
export interface ListPipelineExecutionsRequest {
  workspaceName: string;
  pipelineName: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  state?: PipelineExecutionState | undefined;
  startTimeAfter?: Date | undefined;
  startTimeBefore?: Date | undefined;
  endTimeAfter?: Date | undefined;
  endTimeBefore?: Date | undefined;
}
export interface PipelineExecutionSummary {
  pipelineExecutionId: string;
  pipelineVersion: string;
  status: PipelineExecutionStatus;
  executionPriority?: number | undefined;
  startTime?: Date | undefined;
  endTime?: Date | undefined;
}
export type PipelineExecutionSummaryList = PipelineExecutionSummary[];
export interface ListPipelineExecutionsResponse {
  pipelineExecutionSummaries: PipelineExecutionSummary[];
  nextToken?: string | undefined;
}
export type ListPipelinesRequestMaxResultsInteger = number;
export interface ListPipelinesRequest {
  workspaceName: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface PipelineSummary {
  pipelineName: string;
  description?: string | undefined;
  pipelineArn: string;
  version: string;
  status: ResourceStatus;
  createdAt: Date;
  updatedAt: Date;
}
export type PipelineSummaries = PipelineSummary[];
export interface ListPipelinesResponse {
  pipelineSummaries: PipelineSummary[];
  nextToken?: string | undefined;
}
export interface ListPortalsRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface PortalSummary {
  id: string;
  name: string;
  description?: string | undefined;
  startUrl: string;
  creationDate?: Date | undefined;
  lastUpdateDate?: Date | undefined;
  roleArn?: string | undefined;
  status: PortalStatus;
  portalType?: PortalType | undefined;
}
export type PortalSummaries = PortalSummary[];
export interface ListPortalsResponse {
  portalSummaries?: PortalSummary[] | undefined;
  nextToken?: string | undefined;
}
export interface ListProjectAssetsRequest {
  projectId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type AssetIDs = string[];
export interface ListProjectAssetsResponse {
  assetIds: string[];
  nextToken?: string | undefined;
}
export interface ListProjectsRequest {
  portalId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface ProjectSummary {
  id: string;
  name: string;
  description?: string | undefined;
  creationDate?: Date | undefined;
  lastUpdateDate?: Date | undefined;
}
export type ProjectSummaries = ProjectSummary[];
export interface ListProjectsResponse {
  projectSummaries: ProjectSummary[];
  nextToken?: string | undefined;
}
export type QueryFilter = string;
export type QueryListNextToken = string;
export interface ListQueriesRequest {
  workspaceName: string;
  filter?: string | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface QuerySummary {
  queryId: string;
  status: QueryStatus;
  submittedAt: Date;
  completedAt?: Date | undefined;
}
export type QuerySummaryList = QuerySummary[];
export interface ListQueriesResponse {
  queries: QuerySummary[];
  nextToken?: string | undefined;
}
export type ListSearchesRequestMaxResultsInteger = number;
export type SearchStatusFilterList = SearchStatus[];
export type GroupIdFilterList = string[];
export type SearchTypeFilterList = SearchType[];
export interface ListSearchesFilters {
  statusFilter?: SearchStatus[] | undefined;
  startedAfter?: Date | undefined;
  startedBefore?: Date | undefined;
  groupIdFilter?: string[] | undefined;
  searchTypeFilter?: SearchType[] | undefined;
}
export interface ListSearchesRequest {
  workspaceName: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  listSearchesFilters?: ListSearchesFilters | undefined;
}
export interface SearchSummary {
  searchId: string;
  workspaceName: string;
  status: SearchStatus;
  queryStatement: redacted.Redacted<string>;
  searchType: SearchType;
  statusReason?: string | undefined;
  startedAt?: Date | undefined;
  groupId?: string | undefined;
}
export type SearchSummaries = SearchSummary[];
export interface ListSearchesResponse {
  searchSummaries: SearchSummary[];
  nextToken?: string | undefined;
}
export type AmazonResourceName = string;
export interface ListTagsForResourceRequest {
  resourceArn: string;
}
export interface ListTagsForResourceResponse {
  tags?: { [key: string]: string | undefined } | undefined;
}
export type ListTasksRequestMaxResultsInteger = number;
export interface ListTasksRequest {
  workspaceName: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface TaskSummary {
  taskName: string;
  description?: string | undefined;
  taskArn: string;
  version: string;
  status: ResourceStatus;
  createdAt: Date;
  updatedAt: Date;
}
export type TaskSummaries = TaskSummary[];
export interface ListTasksResponse {
  taskSummaries: TaskSummary[];
  nextToken?: string | undefined;
}
export type ListTimeSeriesType = "ASSOCIATED" | "DISASSOCIATED" | (string & {});
export interface ListTimeSeriesRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  assetId?: string | undefined;
  aliasPrefix?: string | undefined;
  timeSeriesType?: ListTimeSeriesType | undefined;
  workspaceName?: string | undefined;
}
export interface TimeSeriesSummary {
  assetId?: string | undefined;
  propertyId?: string | undefined;
  alias?: string | undefined;
  timeSeriesId: string;
  dataType: PropertyDataType;
  dataTypeSpec?: string | undefined;
  timeSeriesCreationDate: Date;
  timeSeriesLastUpdateDate: Date;
  timeSeriesArn: string;
}
export type TimeSeriesSummaries = TimeSeriesSummary[];
export interface ListTimeSeriesResponse {
  TimeSeriesSummaries: TimeSeriesSummary[];
  nextToken?: string | undefined;
  workspaceName?: string | undefined;
}
export interface ListWorkspacesRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface WorkspaceSummary {
  name: string;
  arn: string;
  status: WorkspaceStatus;
  createdAt: Date;
  updatedAt: Date;
}
export type WorkspaceSummaries = WorkspaceSummary[];
export interface ListWorkspacesResponse {
  workspaceSummaries: WorkspaceSummary[];
  nextToken?: string | undefined;
}
export type MatchByPropertyName = boolean;
export type CreateMissingProperty = boolean;
export interface PropertyMappingConfiguration {
  matchByPropertyName?: boolean | undefined;
  createMissingProperty?: boolean | undefined;
  overrides?: PropertyMapping[] | undefined;
}
export interface PutAssetModelInterfaceRelationshipRequest {
  assetModelId: string;
  interfaceAssetModelId: string;
  propertyMappingConfiguration: PropertyMappingConfiguration;
  clientToken?: string | undefined;
}
export interface PutAssetModelInterfaceRelationshipResponse {
  assetModelId: string;
  interfaceAssetModelId: string;
  assetModelArn: string;
  assetModelStatus: AssetModelStatus;
}
export interface PutDefaultEncryptionConfigurationRequest {
  encryptionType: EncryptionType;
  kmsKeyId?: string | undefined;
}
export interface PutDefaultEncryptionConfigurationResponse {
  encryptionType: EncryptionType;
  kmsKeyArn?: string | undefined;
  configurationStatus: ConfigurationStatus;
}
export interface PutLoggingOptionsRequest {
  loggingOptions: LoggingOptions;
  workspaceName?: string | undefined;
}
export interface PutLoggingOptionsResponse {}
export interface PutStorageConfigurationRequest {
  storageType: StorageType;
  multiLayerStorage?: MultiLayerStorage | undefined;
  disassociatedDataStorage?: DisassociatedDataStorageState | undefined;
  retentionPeriod?: RetentionPeriod | undefined;
  warmTier?: WarmTierState | undefined;
  warmTierRetentionPeriod?: WarmTierRetentionPeriod | undefined;
  disallowIngestNullNaN?: boolean | undefined;
}
export interface PutStorageConfigurationResponse {
  storageType: StorageType;
  multiLayerStorage?: MultiLayerStorage | undefined;
  disassociatedDataStorage?: DisassociatedDataStorageState | undefined;
  retentionPeriod?: RetentionPeriod | undefined;
  configurationStatus: ConfigurationStatus;
  warmTier?: WarmTierState | undefined;
  warmTierRetentionPeriod?: WarmTierRetentionPeriod | undefined;
  disallowIngestNullNaN?: boolean | undefined;
}
export type RedriveComputeNodeNameList = string[];
export interface RedrivePipelineExecutionRequest {
  workspaceName: string;
  pipelineName: string;
  pipelineExecutionId: string;
  computeNodeNames?: string[] | undefined;
  clientToken?: string | undefined;
}
export interface RedrivePipelineExecutionResponse {
  pipelineExecutionId: string;
  computeNodeNames: string[];
}
export interface StartPipelineExecutionRequest {
  workspaceName: string;
  pipelineName: string;
  executionEnvironmentVariableOverrides?: ExecutionEnvironmentVariables | undefined;
  executionMountOverrides?: MountOverrides | undefined;
  executionPriority?: number | undefined;
  executionArtifactsPersistenceConfigurationOverrides?:
    | ArtifactsPersistenceConfiguration
    | undefined;
  clientToken?: string | undefined;
}
export interface StartPipelineExecutionResponse {
  pipelineExecutionId: string;
}
export type QueryString = redacted.Redacted<string>;
export interface StartQueryRequest {
  clientToken?: string | undefined;
  workspaceName: string;
  queryStatement: redacted.Redacted<string>;
}
export interface StartQueryResponse {
  queryId: string;
  status: QueryStatus;
}
export type TimeSeriesIdList = string[];
export type DataSetIdList = string[];
export interface TimeInterval {
  startTime: TimeInNanos;
  endTime: TimeInNanos;
}
export type TimeIntervalList = TimeInterval[];
export interface SearchFilters {
  timeSeriesIds?: string[] | undefined;
  datasetIds?: string[] | undefined;
  timeIntervals?: TimeInterval[] | undefined;
}
export interface StartSearchRequest {
  workspaceName: string;
  queryStatement: redacted.Redacted<string>;
  clientToken?: string | undefined;
  searchType?: SearchType | undefined;
  searchFilters?: SearchFilters | undefined;
  groupId?: string | undefined;
}
export interface StartSearchResponse {
  searchId: string;
  workspaceName: string;
  status: SearchStatus;
  groupId?: string | undefined;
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
export interface UpdateAccessPolicyRequest {
  accessPolicyId: string;
  accessPolicyIdentity: Identity;
  accessPolicyResource: Resource;
  accessPolicyPermission: Permission;
  clientToken?: string | undefined;
}
export interface UpdateAccessPolicyResponse {}
export interface UpdateAssetRequest {
  assetId: string;
  assetExternalId?: string | undefined;
  assetName: string;
  clientToken?: string | undefined;
  assetDescription?: string | undefined;
}
export interface UpdateAssetResponse {
  assetId?: string | undefined;
  assetStatus: AssetStatus;
}
export interface UpdateAssetModelRequest {
  assetModelId: string;
  assetModelExternalId?: string | undefined;
  assetModelName: string;
  assetModelDescription?: string | undefined;
  assetModelProperties?: AssetModelProperty[] | undefined;
  assetModelHierarchies?: AssetModelHierarchy[] | undefined;
  assetModelCompositeModels?: AssetModelCompositeModel[] | undefined;
  clientToken?: string | undefined;
  ifMatch?: string | undefined;
  ifNoneMatch?: string | undefined;
  matchForVersionType?: AssetModelVersionType | undefined;
}
export interface UpdateAssetModelResponse {
  assetModelId?: string | undefined;
  assetModelStatus: AssetModelStatus;
}
export interface UpdateAssetModelCompositeModelRequest {
  assetModelId: string;
  assetModelCompositeModelId: string;
  assetModelCompositeModelExternalId?: string | undefined;
  assetModelCompositeModelDescription?: string | undefined;
  assetModelCompositeModelName: string;
  clientToken?: string | undefined;
  assetModelCompositeModelProperties?: AssetModelProperty[] | undefined;
  ifMatch?: string | undefined;
  ifNoneMatch?: string | undefined;
  matchForVersionType?: AssetModelVersionType | undefined;
}
export interface UpdateAssetModelCompositeModelResponse {
  assetModelCompositeModelPath: AssetModelCompositeModelPathSegment[];
  assetModelStatus: AssetModelStatus;
  assetModelId?: string | undefined;
}
export interface UpdateAssetPropertyRequest {
  assetId: string;
  propertyId: string;
  propertyAlias?: string | undefined;
  propertyNotificationState?: PropertyNotificationState | undefined;
  clientToken?: string | undefined;
  propertyUnit?: string | undefined;
}
export interface UpdateAssetPropertyResponse {}
export interface UpdateComputationModelRequest {
  computationModelId: string;
  computationModelName: string;
  computationModelDescription?: string | undefined;
  computationModelConfiguration: ComputationModelConfiguration;
  computationModelDataBinding: { [key: string]: ComputationModelDataBindingValue | undefined };
  clientToken?: string | undefined;
}
export interface UpdateComputationModelResponse {
  computationModelStatus: ComputationModelStatus;
}
export interface UpdateDashboardRequest {
  dashboardId: string;
  dashboardName: string;
  dashboardDescription?: string | undefined;
  dashboardDefinition: string;
  clientToken?: string | undefined;
}
export interface UpdateDashboardResponse {}
export interface UpdateDatasetRequest {
  datasetId: string;
  workspaceName?: string | undefined;
  datasetName: string;
  datasetDescription?: string | undefined;
  datasetConfig?: DatasetConfig | undefined;
  metadata?: { [key: string]: string | undefined } | undefined;
  datasetSource: DatasetSource;
  clientToken?: string | undefined;
}
export interface UpdateDatasetResponse {
  datasetId?: string | undefined;
  datasetArn?: string | undefined;
  datasetStatus?: DatasetStatus | undefined;
}
export interface UpdateGatewayRequest {
  gatewayId: string;
  gatewayName: string;
}
export interface UpdateGatewayResponse {}
export interface UpdateGatewayCapabilityConfigurationRequest {
  gatewayId: string;
  capabilityNamespace: string;
  capabilityConfiguration: string;
}
export interface UpdateGatewayCapabilityConfigurationResponse {
  capabilityNamespace: string;
  capabilitySyncStatus: CapabilitySyncStatus;
}
export interface UpdatePipelineRequest {
  workspaceName: string;
  pipelineName: string;
  description?: string | undefined;
  environmentVariables?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  artifactsPersistenceConfiguration?: ArtifactsPersistenceConfiguration | undefined;
  computations?: ComputeNode[] | undefined;
}
export interface UpdatePipelineResponse {
  version: string;
  status: ResourceStatus;
}
export interface Image {
  id?: string | undefined;
  file?: ImageFile | undefined;
}
export interface UpdatePortalRequest {
  portalId: string;
  portalName: string;
  portalDescription?: string | undefined;
  portalContactEmail: redacted.Redacted<string>;
  portalLogoImage?: Image | undefined;
  roleArn: string;
  clientToken?: string | undefined;
  notificationSenderEmail?: redacted.Redacted<string> | undefined;
  alarms?: Alarms | undefined;
  portalType?: PortalType | undefined;
  portalTypeConfiguration?: { [key: string]: PortalTypeEntry | undefined } | undefined;
}
export interface UpdatePortalResponse {
  portalStatus: PortalStatus;
}
export interface UpdateProjectRequest {
  projectId: string;
  projectName: string;
  projectDescription?: string | undefined;
  clientToken?: string | undefined;
}
export interface UpdateProjectResponse {}
export interface UpdateTaskRequest {
  workspaceName: string;
  taskName: string;
  description?: string | undefined;
  taskConfiguration?: TaskConfiguration | undefined;
}
export interface UpdateTaskResponse {
  version: string;
  status: ResourceStatus;
}
export interface UpdateWorkspaceRequest {
  workspaceName: string;
  workspaceDescription?: string | undefined;
  encryptionConfiguration?: WorkspaceEncryptionConfiguration | undefined;
  clientToken?: string | undefined;
}
export interface UpdateWorkspaceResponse {
  workspaceStatus: WorkspaceStatus;
}
export type ExceptionMessage = string;
export type AssociateAssetsError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceAlreadyExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Associates a child asset with the given parent asset through a hierarchy defined in the
 * parent asset's model. For more information, see Associating assets in the
 * *IoT SiteWise User Guide*.
 */
export const associateAssets: API.OperationMethod<
  AssociateAssetsRequest & RegionInput,
  AssociateAssetsResponse,
  AssociateAssetsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(672, __c42, 0) as any as S.Schema<AssociateAssetsRequest>,
  output: __S(688, __c43, 0) as any as S.Schema<AssociateAssetsResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceAlreadyExistsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateAssets",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "AssociateAssets",
}));

export type AssociateTimeSeriesToAssetPropertyError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Associates a time series (data stream) with an asset property.
 */
export const associateTimeSeriesToAssetProperty: API.OperationMethod<
  AssociateTimeSeriesToAssetPropertyRequest & RegionInput,
  AssociateTimeSeriesToAssetPropertyResponse,
  AssociateTimeSeriesToAssetPropertyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(864, __c54, 0) as any as S.Schema<AssociateTimeSeriesToAssetPropertyRequest>,
  output: __S(688, __c43, 0) as any as S.Schema<AssociateTimeSeriesToAssetPropertyResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateTimeSeriesToAssetProperty",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "AssociateTimeSeriesToAssetProperty",
}));

export type BatchAssociateDataSegmentsToDatasetError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Associates a batch of data segments with a curated dataset. Data segments are
 * time-bounded slices of time series data selected from source session datasets. Data segments
 * that belong to the same time series can't overlap in time, regardless of which dataset they
 * belong to.
 */
export const batchAssociateDataSegmentsToDataset: API.OperationMethod<
  BatchAssociateDataSegmentsToDatasetRequest & RegionInput,
  BatchAssociateDataSegmentsToDatasetResponse,
  BatchAssociateDataSegmentsToDatasetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1040, __c65, 0) as any as S.Schema<BatchAssociateDataSegmentsToDatasetRequest>,
  output: __S(1041, __c65, 1) as any as S.Schema<BatchAssociateDataSegmentsToDatasetResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchAssociateDataSegmentsToDataset",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "BatchAssociateDataSegmentsToDataset",
}));

export type BatchAssociateProjectAssetsError =
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * The IoT SiteWise Monitor feature will no longer be open to new
 * customers starting November 7, 2025. If you would like to use the IoT SiteWise Monitor feature, sign up prior to that date. Existing customers can
 * continue to use the service as normal. For more information, see
 * IoT SiteWise Monitor availability change.
 *
 * Associates a group (batch) of assets with an IoT SiteWise Monitor project.
 */
export const batchAssociateProjectAssets: API.OperationMethod<
  BatchAssociateProjectAssetsRequest & RegionInput,
  BatchAssociateProjectAssetsResponse,
  BatchAssociateProjectAssetsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1184, __c74, 0) as any as S.Schema<BatchAssociateProjectAssetsRequest>,
  output: __S(1202, __c75, 2) as any as S.Schema<BatchAssociateProjectAssetsResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchAssociateProjectAssets",
  endpointHostPrefix: "monitor.",
  telemetry: TELEMETRY,
  span: "BatchAssociateProjectAssets",
}));

export type BatchDeleteDatasetDataSegmentsError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a batch of data segments from a session dataset. Deleting a data segment deletes
 * the underlying time series data for the segment's time range.
 */
export const batchDeleteDatasetDataSegments: API.OperationMethod<
  BatchDeleteDatasetDataSegmentsRequest & RegionInput,
  BatchDeleteDatasetDataSegmentsResponse,
  BatchDeleteDatasetDataSegmentsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1234, __c77, 2) as any as S.Schema<BatchDeleteDatasetDataSegmentsRequest>,
  output: __S(1237, __c77, 5) as any as S.Schema<BatchDeleteDatasetDataSegmentsResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchDeleteDatasetDataSegments",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "BatchDeleteDatasetDataSegments",
}));

export type BatchDisassociateDataSegmentsFromDatasetError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Disassociates a batch of data segments from a curated dataset. Disassociating a data
 * segment doesn't delete the underlying data in the source session dataset.
 */
export const batchDisassociateDataSegmentsFromDataset: API.OperationMethod<
  BatchDisassociateDataSegmentsFromDatasetRequest & RegionInput,
  BatchDisassociateDataSegmentsFromDatasetResponse,
  BatchDisassociateDataSegmentsFromDatasetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1248, __c78, 0) as any as S.Schema<BatchDisassociateDataSegmentsFromDatasetRequest>,
  output: __S(1249, __c78, 1) as any as S.Schema<BatchDisassociateDataSegmentsFromDatasetResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchDisassociateDataSegmentsFromDataset",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "BatchDisassociateDataSegmentsFromDataset",
}));

export type BatchDisassociateProjectAssetsError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Disassociates a group (batch) of assets from an IoT SiteWise Monitor project.
 */
export const batchDisassociateProjectAssets: API.OperationMethod<
  BatchDisassociateProjectAssetsRequest & RegionInput,
  BatchDisassociateProjectAssetsResponse,
  BatchDisassociateProjectAssetsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1264, __c79, 0) as any as S.Schema<BatchDisassociateProjectAssetsRequest>,
  output: __S(1202, __c75, 2) as any as S.Schema<BatchDisassociateProjectAssetsResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchDisassociateProjectAssets",
  endpointHostPrefix: "monitor.",
  telemetry: TELEMETRY,
  span: "BatchDisassociateProjectAssets",
}));

export type BatchGetAssetPropertyAggregatesError =
  | InternalFailureException
  | InvalidRequestException
  | ServiceUnavailableException
  | ThrottlingException
  | CommonErrors;
/**
 * Gets aggregated values (for example, average, minimum, and maximum) for one or more asset
 * properties. For more information, see Querying aggregates in the
 * *IoT SiteWise User Guide*.
 */
export const batchGetAssetPropertyAggregates: API.PaginatedOperationMethod<
  BatchGetAssetPropertyAggregatesRequest & RegionInput,
  BatchGetAssetPropertyAggregatesResponse,
  BatchGetAssetPropertyAggregatesError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1282, __c80, 2) as any as S.Schema<BatchGetAssetPropertyAggregatesRequest>,
  output: __S(1285, __c80, 5) as any as S.Schema<BatchGetAssetPropertyAggregatesResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ServiceUnavailableException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetAssetPropertyAggregates",
  endpointHostPrefix: "data.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "BatchGetAssetPropertyAggregates",
})) as any;

export type BatchGetAssetPropertyValueError =
  | InternalFailureException
  | InvalidRequestException
  | ServiceUnavailableException
  | ThrottlingException
  | CommonErrors;
/**
 * Gets the current value for one or more asset properties. For more information, see Querying
 * current values in the *IoT SiteWise User Guide*.
 */
export const batchGetAssetPropertyValue: API.PaginatedOperationMethod<
  BatchGetAssetPropertyValueRequest & RegionInput,
  BatchGetAssetPropertyValueResponse,
  BatchGetAssetPropertyValueError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1346, __c84, 2) as any as S.Schema<BatchGetAssetPropertyValueRequest>,
  output: __S(1349, __c84, 5) as any as S.Schema<BatchGetAssetPropertyValueResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ServiceUnavailableException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetAssetPropertyValue",
  endpointHostPrefix: "data.",
  pagination: { inputToken: "nextToken", outputToken: "nextToken" } as const,
  telemetry: TELEMETRY,
  span: "BatchGetAssetPropertyValue",
})) as any;

export type BatchGetAssetPropertyValueHistoryError =
  | InternalFailureException
  | InvalidRequestException
  | ServiceUnavailableException
  | ThrottlingException
  | CommonErrors;
/**
 * Gets the historical values for one or more asset properties. For more information, see
 * Querying historical values in the *IoT SiteWise User Guide*.
 */
export const batchGetAssetPropertyValueHistory: API.PaginatedOperationMethod<
  BatchGetAssetPropertyValueHistoryRequest & RegionInput,
  BatchGetAssetPropertyValueHistoryResponse,
  BatchGetAssetPropertyValueHistoryError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1394, __c87, 2) as any as S.Schema<BatchGetAssetPropertyValueHistoryRequest>,
  output: __S(1397, __c87, 5) as any as S.Schema<BatchGetAssetPropertyValueHistoryResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ServiceUnavailableException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetAssetPropertyValueHistory",
  endpointHostPrefix: "data.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "BatchGetAssetPropertyValueHistory",
})) as any;

export type BatchPutAssetPropertyValueError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ServiceUnavailableException
  | ThrottlingException
  | CommonErrors;
/**
 * Sends a list of asset property values to IoT SiteWise. Each value is a timestamp-quality-value
 * (TQV) data point. For more information, see Ingesting data using the API in the
 * *IoT SiteWise User Guide*.
 *
 * To identify an asset property, you must specify one of the following:
 *
 * - The `assetId` and `propertyId` of an asset property.
 *
 * - A `propertyAlias`, which is a data stream alias (for example,
 * `/company/windfarm/3/turbine/7/temperature`). To define an asset property's alias, see UpdateAssetProperty.
 *
 * With respect to Unix epoch time, IoT SiteWise accepts only TQVs that have a timestamp of no more
 * than 7 days in the past and no more than 10 minutes in the future. IoT SiteWise rejects timestamps
 * outside of the inclusive range of [-7 days, +10 minutes] and returns a
 * `TimestampOutOfRangeException` error.
 *
 * For each asset property, IoT SiteWise overwrites TQVs with duplicate timestamps unless the newer
 * TQV has a different quality. For example, if you store a TQV `{T1, GOOD, V1}`,
 * then storing `{T1, GOOD, V2}` replaces the existing TQV.
 *
 * IoT SiteWise authorizes access to each `BatchPutAssetPropertyValue` entry individually.
 * For more information, see BatchPutAssetPropertyValue authorization in the
 * *IoT SiteWise User Guide*.
 */
export const batchPutAssetPropertyValue: API.OperationMethod<
  BatchPutAssetPropertyValueRequest & RegionInput,
  BatchPutAssetPropertyValueResponse,
  BatchPutAssetPropertyValueError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1426, __c89, 2) as any as S.Schema<BatchPutAssetPropertyValueRequest>,
  output: __S(1432, __c89, 8) as any as S.Schema<BatchPutAssetPropertyValueResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ServiceUnavailableException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchPutAssetPropertyValue",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "BatchPutAssetPropertyValue",
}));

export type CancelEnrichmentJobError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Cancels a running or pending enrichment job. This is an idempotent operation--calling it multiple
 * times with the same jobId is safe and returns the current status.
 *
 * Behavior
 *
 * - Jobs in PENDING or RUNNING status transition to CANCELLED
 *
 * - Jobs in RUNNING state may not be cancellable once they have progressed to certain processing stages
 *
 * - Jobs already in terminal states (COMPLETED, FAILED, TIMED_OUT) cannot be cancelled;
 * the operation returns a ConflictingOperationException
 *
 * - Cancelling an already-CANCELLED job is a no-op and returns the current status (idempotent behavior)
 *
 * - The API responds immediately after recording the cancellation
 *
 * - Cleanup of job resources happens asynchronously in the background
 *
 * When to Cancel
 *
 * Cancel a job when:
 *
 * - The job is taking longer than expected
 *
 * - The job was created with incorrect parameters
 *
 * - You no longer need the results
 *
 * Idempotency
 *
 * You can safely retry cancellation requests. Calling CancelEnrichmentJob multiple times for the same
 * job returns the current status without error as long as the job is not in a terminal state other
 * than CANCELLED.
 */
export const cancelEnrichmentJob: API.OperationMethod<
  CancelEnrichmentJobRequest & RegionInput,
  CancelEnrichmentJobResponse,
  CancelEnrichmentJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1440, __c90, 0) as any as S.Schema<CancelEnrichmentJobRequest>,
  output: __S(1441, __c90, 1) as any as S.Schema<CancelEnrichmentJobResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelEnrichmentJob",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "CancelEnrichmentJob",
}));

export type CancelPipelineExecutionError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Cancels a pipeline execution in the specified workspace. If the execution
 * is not in a terminal state (such as NOT_STARTED or RUNNING), it transitions to
 * CANCELLING and asynchronously to CANCELLED. This operation is idempotent: calling
 * it on an execution that is already CANCELLING or CANCELLED returns success with
 * the current state. Calling it on a terminal execution (SUCCEEDED or FAILED)
 * returns a conflict error. You can optionally provide a reason; it is returned in
 * the stateDetails field when you describe the execution.
 */
export const cancelPipelineExecution: API.OperationMethod<
  CancelPipelineExecutionRequest & RegionInput,
  CancelPipelineExecutionResponse,
  CancelPipelineExecutionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1456, __c91, 0) as any as S.Schema<CancelPipelineExecutionRequest>,
  output: __S(1472, __c92, 0) as any as S.Schema<CancelPipelineExecutionResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelPipelineExecution",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "CancelPipelineExecution",
}));

export type CancelQueryError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Cancels a running query.
 */
export const cancelQuery: API.OperationMethod<
  CancelQueryRequest & RegionInput,
  CancelQueryResponse,
  CancelQueryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1488, __c93, 0) as any as S.Schema<CancelQueryRequest>,
  output: __S(1504, __c94, 0) as any as S.Schema<CancelQueryResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelQuery",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "CancelQuery",
}));

export type CreateAccessPolicyError =
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * The IoT SiteWise Monitor feature will no longer be open to new
 * customers starting November 7, 2025. If you would like to use the IoT SiteWise Monitor feature, sign up prior to that date. Existing customers can
 * continue to use the service as normal. For more information, see
 * IoT SiteWise Monitor availability change.
 *
 * Creates an access policy that grants the specified identity (IAM Identity Center user, IAM Identity Center group, or
 * IAM user) access to the specified IoT SiteWise Monitor portal or project resource.
 *
 * Support for access policies that use an SSO Group as the identity is not supported at this time.
 */
export const createAccessPolicy: API.OperationMethod<
  CreateAccessPolicyRequest & RegionInput,
  CreateAccessPolicyResponse,
  CreateAccessPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1520, __c95, 0) as any as S.Schema<CreateAccessPolicyRequest>,
  output: __S(1521, __c95, 1) as any as S.Schema<CreateAccessPolicyResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAccessPolicy",
  endpointHostPrefix: "monitor.",
  telemetry: TELEMETRY,
  span: "CreateAccessPolicy",
}));

export type CreateApplicationError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Creates a new application for the workspace and IdC application provided
 */
export const createApplication: API.OperationMethod<
  CreateApplicationRequest & RegionInput,
  CreateApplicationResponse,
  CreateApplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1584, __c99, 0) as any as S.Schema<CreateApplicationRequest>,
  output: __S(1585, __c99, 1) as any as S.Schema<CreateApplicationResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateApplication",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "CreateApplication",
}));

export type CreateAssetError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceAlreadyExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Creates an asset from an existing asset model. For more information, see Creating assets in the
 * *IoT SiteWise User Guide*.
 */
export const createAsset: API.OperationMethod<
  CreateAssetRequest & RegionInput,
  CreateAssetResponse,
  CreateAssetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1600, __c100, 0) as any as S.Schema<CreateAssetRequest>,
  output: __S(1601, __c100, 1) as any as S.Schema<CreateAssetResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceAlreadyExistsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAsset",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "CreateAsset",
}));

export type CreateAssetModelError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceAlreadyExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Creates an asset model from specified property and hierarchy definitions. You create
 * assets from asset models. With asset models, you can easily create assets of the same type
 * that have standardized definitions. Each asset created from a model inherits the asset model's
 * property and hierarchy definitions. For more information, see Defining asset models in the
 * *IoT SiteWise User Guide*.
 *
 * You can create three types of asset models, `ASSET_MODEL`,
 * `COMPONENT_MODEL`, or an `INTERFACE`.
 *
 * - **ASSET_MODEL** - (default) An asset model that
 * you can use to create assets. Can't be included as a component in another asset
 * model.
 *
 * - **COMPONENT_MODEL** - A reusable component that
 * you can include in the composite models of other asset models. You can't create
 * assets directly from this type of asset model.
 *
 * - **INTERFACE** - An interface is a type of model
 * that defines a standard structure that can be applied to different asset models.
 */
export const createAssetModel: API.OperationMethod<
  CreateAssetModelRequest & RegionInput,
  CreateAssetModelResponse,
  CreateAssetModelError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1682, __c105, 2) as any as S.Schema<CreateAssetModelRequest>,
  output: __S(1683, __c105, 3) as any as S.Schema<CreateAssetModelResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceAlreadyExistsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAssetModel",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "CreateAssetModel",
}));

export type CreateAssetModelCompositeModelError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | PreconditionFailedException
  | ResourceAlreadyExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Creates a custom composite model from specified property and hierarchy definitions. There
 * are two types of custom composite models, `inline` and
 * `component-model-based`.
 *
 * Use component-model-based custom composite models to define standard, reusable components.
 * A component-model-based custom composite model consists of a name, a description, and the ID
 * of the component model it references. A component-model-based custom composite model has no
 * properties of its own; its referenced component model provides its associated properties to
 * any created assets. For more information, see Custom composite models (Components)
 * in the *IoT SiteWise User Guide*.
 *
 * Use inline custom composite models to organize the properties of an asset model. The
 * properties of inline custom composite models are local to the asset model where they are
 * included and can't be used to create multiple assets.
 *
 * To create a component-model-based model, specify the `composedAssetModelId` of
 * an existing asset model with `assetModelType` of
 * `COMPONENT_MODEL`.
 *
 * To create an inline model, specify the `assetModelCompositeModelProperties` and
 * don't include an `composedAssetModelId`.
 */
export const createAssetModelCompositeModel: API.OperationMethod<
  CreateAssetModelCompositeModelRequest & RegionInput,
  CreateAssetModelCompositeModelResponse,
  CreateAssetModelCompositeModelError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1760, __c110, 0) as any as S.Schema<CreateAssetModelCompositeModelRequest>,
  output: __S(1761, __c110, 1) as any as S.Schema<CreateAssetModelCompositeModelResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    PreconditionFailedException,
    ResourceAlreadyExistsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAssetModelCompositeModel",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "CreateAssetModelCompositeModel",
}));

export type CreateBulkImportJobError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceAlreadyExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Defines a job to ingest data to IoT SiteWise from Amazon S3. For more information, see Create a
 * bulk import job (CLI) in the *Amazon Simple Storage Service User Guide*.
 *
 * Before you create a bulk import job that ingests data into time series outside of a
 * workspace, you must enable IoT SiteWise warm tier or IoT SiteWise cold tier. For more information about how
 * to configure storage settings, see PutStorageConfiguration. This requirement doesn't apply to bulk import jobs that
 * ingest data into a session dataset in a workspace (jobs that specify a
 * `workspaceName` and `datasetId`). Those jobs don't use IoT SiteWise warm or
 * cold tier storage.
 *
 * Bulk import is designed to store historical data to IoT SiteWise.
 *
 * - Newly ingested data in the hot tier triggers notifications and computations.
 *
 * - After data moves from the hot tier to the warm or cold tier based on retention
 * settings, it does not trigger computations or notifications.
 *
 * - Data older than 7 days does not trigger computations or notifications.
 */
export const createBulkImportJob: API.OperationMethod<
  CreateBulkImportJobRequest & RegionInput,
  CreateBulkImportJobResponse,
  CreateBulkImportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1776, __c111, 0) as any as S.Schema<CreateBulkImportJobRequest>,
  output: __S(1777, __c111, 1) as any as S.Schema<CreateBulkImportJobResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceAlreadyExistsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateBulkImportJob",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "CreateBulkImportJob",
}));

export type CreateComputationModelError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceAlreadyExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Create a computation model with a configuration and data binding.
 */
export const createComputationModel: API.OperationMethod<
  CreateComputationModelRequest & RegionInput,
  CreateComputationModelResponse,
  CreateComputationModelError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1808, __c113, 0) as any as S.Schema<CreateComputationModelRequest>,
  output: __S(1809, __c113, 1) as any as S.Schema<CreateComputationModelResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceAlreadyExistsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateComputationModel",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "CreateComputationModel",
}));

export type CreateDashboardError =
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * The IoT SiteWise Monitor feature will no longer be open to new
 * customers starting November 7, 2025. If you would like to use the IoT SiteWise Monitor feature, sign up prior to that date. Existing customers can
 * continue to use the service as normal. For more information, see
 * IoT SiteWise Monitor availability change.
 *
 * Creates a dashboard in an IoT SiteWise Monitor project.
 */
export const createDashboard: API.OperationMethod<
  CreateDashboardRequest & RegionInput,
  CreateDashboardResponse,
  CreateDashboardError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1856, __c116, 0) as any as S.Schema<CreateDashboardRequest>,
  output: __S(1857, __c116, 1) as any as S.Schema<CreateDashboardResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDashboard",
  endpointHostPrefix: "monitor.",
  telemetry: TELEMETRY,
  span: "CreateDashboard",
}));

export type CreateDatasetError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceAlreadyExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Creates a dataset. Session and curated datasets are created in a workspace. A session dataset contains data segments of time series data, and a curated dataset curates data segments selected from source session datasets. A dataset that connects to an external datasource is created outside of a workspace.
 */
export const createDataset: API.OperationMethod<
  CreateDatasetRequest & RegionInput,
  CreateDatasetResponse,
  CreateDatasetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1872, __c117, 0) as any as S.Schema<CreateDatasetRequest>,
  output: __S(1873, __c117, 1) as any as S.Schema<CreateDatasetResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceAlreadyExistsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDataset",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "CreateDataset",
}));

export type CreateDatasetExportJobError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Starts an asynchronous job that exports dataset and time-series data from a workspace to Amazon
 * S3. The operation returns a jobId immediately; poll DescribeDatasetExportJob to track progress and
 * ListDatasetExportJobs to enumerate a workspace's jobs.
 */
export const createDatasetExportJob: API.OperationMethod<
  CreateDatasetExportJobRequest & RegionInput,
  CreateDatasetExportJobResponse,
  CreateDatasetExportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1904, __c119, 0) as any as S.Schema<CreateDatasetExportJobRequest>,
  output: __S(1905, __c119, 1) as any as S.Schema<CreateDatasetExportJobResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDatasetExportJob",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "CreateDatasetExportJob",
}));

export type CreateEnrichmentJobError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Creates an asynchronous enrichment job to analyze time-series sensor data. The operation returns
 * immediately with job details while processing continues in the background.
 *
 * Idempotency
 *
 * Include a clientToken to make the operation idempotent. If you submit the same request with the same
 * token within the idempotency window, you receive the original job details without creating a duplicate.
 *
 * Prerequisites
 *
 * Before creating a job, ensure:
 *
 * - The workspace is in ACTIVE state (not being deleted)
 *
 * - You have IAM permissions for the workspace, dataset, and time-series resources
 *
 * - You have KMS Decrypt permission on the workspace's customer-managed encryption key
 *
 * - No duplicate job (same workspace, dataset, property, and job type) is currently running
 *
 * Workflow
 *
 * - Submit the job with configuration specifying which video data to analyze and the time range
 *
 * - Capture the jobId from the response
 *
 * - Use DescribeEnrichmentJob to monitor progress and check job status
 *
 * - When status reaches a terminal state (COMPLETED, FAILED, TIMED_OUT, CANCELLED), check results
 *
 * - For COMPLETED jobs, query IoT SiteWise for semantic search on video events
 *
 * Error Handling
 *
 * - ConflictingOperationException: A duplicate job is already running for the same configuration
 *
 * - InvalidRequestException: Invalid parameters (e.g., both timeSeriesId and propertyAlias specified)
 *
 * - AccessDeniedException: Insufficient IAM or KMS permissions
 *
 * - LimitExceededException: Too many concurrent jobs or requests
 */
export const createEnrichmentJob: API.OperationMethod<
  CreateEnrichmentJobRequest & RegionInput,
  CreateEnrichmentJobResponse,
  CreateEnrichmentJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1968, __c123, 0) as any as S.Schema<CreateEnrichmentJobRequest>,
  output: __S(1969, __c123, 1) as any as S.Schema<CreateEnrichmentJobResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateEnrichmentJob",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "CreateEnrichmentJob",
}));

export type CreateGatewayError =
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceAlreadyExistsException
  | ThrottlingException
  | CommonErrors;
/**
 * Creates a gateway, which is a virtual or edge device that delivers industrial data streams
 * from local servers to IoT SiteWise. For more information, see Ingesting data using a gateway in the
 * *IoT SiteWise User Guide*.
 */
export const createGateway: API.OperationMethod<
  CreateGatewayRequest & RegionInput,
  CreateGatewayResponse,
  CreateGatewayError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2000, __c125, 0) as any as S.Schema<CreateGatewayRequest>,
  output: __S(2001, __c125, 1) as any as S.Schema<CreateGatewayResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceAlreadyExistsException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateGateway",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "CreateGateway",
}));

export type CreatePipelineError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Creates a new pipeline in the specified workspace. A pipeline defines a
 * directed acyclic graph (DAG) of compute nodes, where each node references a task
 * and can declare dependencies on other nodes. Cyclic dependencies are not
 * allowed. Nodes without dependencies run in parallel, while nodes with dependencies
 * wait for all upstream nodes to complete successfully before starting.
 *
 * You can set environment variables at the pipeline level that are shared across all
 * compute nodes, and override them at the individual compute node level.
 */
export const createPipeline: API.OperationMethod<
  CreatePipelineRequest & RegionInput,
  CreatePipelineResponse,
  CreatePipelineError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2032, __c127, 0) as any as S.Schema<CreatePipelineRequest>,
  output: __S(2033, __c127, 1) as any as S.Schema<CreatePipelineResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreatePipeline",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "CreatePipeline",
}));

export type CreatePortalError =
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * The IoT SiteWise Monitor feature will no longer be open to new
 * customers starting November 7, 2025. If you would like to use the IoT SiteWise Monitor feature, sign up prior to that date. Existing customers can
 * continue to use the service as normal. For more information, see
 * IoT SiteWise Monitor availability change.
 *
 * Creates a portal, which can contain projects and dashboards. IoT SiteWise Monitor uses IAM Identity Center or IAM
 * to authenticate portal users and manage user permissions.
 *
 * Before you can sign in to a new portal, you must add at least one identity to that
 * portal. For more information, see Adding or removing portal
 * administrators in the *IoT SiteWise User Guide*.
 */
export const createPortal: API.OperationMethod<
  CreatePortalRequest & RegionInput,
  CreatePortalResponse,
  CreatePortalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2128, __c133, 0) as any as S.Schema<CreatePortalRequest>,
  output: __S(2129, __c133, 1) as any as S.Schema<CreatePortalResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreatePortal",
  endpointHostPrefix: "monitor.",
  telemetry: TELEMETRY,
  span: "CreatePortal",
}));

export type CreateProjectError =
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * The IoT SiteWise Monitor feature will no longer be open to new
 * customers starting November 7, 2025. If you would like to use the IoT SiteWise Monitor feature, sign up prior to that date. Existing customers can
 * continue to use the service as normal. For more information, see
 * IoT SiteWise Monitor availability change.
 *
 * Creates a project in the specified portal.
 *
 * Make sure that the project name and description don't contain confidential
 * information.
 */
export const createProject: API.OperationMethod<
  CreateProjectRequest & RegionInput,
  CreateProjectResponse,
  CreateProjectError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2192, __c137, 0) as any as S.Schema<CreateProjectRequest>,
  output: __S(2193, __c137, 1) as any as S.Schema<CreateProjectResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateProject",
  endpointHostPrefix: "monitor.",
  telemetry: TELEMETRY,
  span: "CreateProject",
}));

export type CreateTaskError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Creates a new task in the specified workspace. A task defines a reusable
 * containerized compute workload that can be referenced by one or more pipeline compute nodes.
 *
 * Specify a `containerTaskConfiguration` for custom container workloads with
 * configurable ECR image, processing type, processing unit, and environment variables.
 */
export const createTask: API.OperationMethod<
  CreateTaskRequest & RegionInput,
  CreateTaskResponse,
  CreateTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2208, __c138, 0) as any as S.Schema<CreateTaskRequest>,
  output: __S(2209, __c138, 1) as any as S.Schema<CreateTaskResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateTask",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "CreateTask",
}));

export type CreateWorkspaceError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Creates a workspace in IoT SiteWise. A workspace isolates its resources, such as datasets, time
 * series, pipelines, and tasks, and their data from other workspaces, and has its own quotas
 * and throttling limits. You must specify an encryption configuration when you create
 * a workspace. The operation returns immediately with the workspace in the
 * `CREATING` state. Provisioning completes asynchronously, after which the workspace
 * state is `ACTIVE`, or `FAILED` if provisioning doesn't complete.
 */
export const createWorkspace: API.OperationMethod<
  CreateWorkspaceRequest & RegionInput,
  CreateWorkspaceResponse,
  CreateWorkspaceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2256, __c141, 0) as any as S.Schema<CreateWorkspaceRequest>,
  output: __S(2257, __c141, 1) as any as S.Schema<CreateWorkspaceResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateWorkspace",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "CreateWorkspace",
}));

export type DeleteAccessPolicyError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes an access policy that grants the specified identity access to the specified
 * IoT SiteWise Monitor resource. You can use this operation to revoke access to an IoT SiteWise Monitor
 * resource.
 */
export const deleteAccessPolicy: API.OperationMethod<
  DeleteAccessPolicyRequest & RegionInput,
  DeleteAccessPolicyResponse,
  DeleteAccessPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2304, __c144, 0) as any as S.Schema<DeleteAccessPolicyRequest>,
  output: __S(688, __c43, 0) as any as S.Schema<DeleteAccessPolicyResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAccessPolicy",
  endpointHostPrefix: "monitor.",
  telemetry: TELEMETRY,
  span: "DeleteAccessPolicy",
}));

export type DeleteApplicationError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes an application by ID
 */
export const deleteApplication: API.OperationMethod<
  DeleteApplicationRequest & RegionInput,
  DeleteApplicationResponse,
  DeleteApplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2320, __c145, 0) as any as S.Schema<DeleteApplicationRequest>,
  output: __S(688, __c43, 0) as any as S.Schema<DeleteApplicationResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteApplication",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DeleteApplication",
}));

export type DeleteAssetError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes an asset. This action can't be undone. For more information, see Deleting assets and
 * models in the *IoT SiteWise User Guide*.
 *
 * You can't delete an asset that's associated to another asset. For more information, see
 * DisassociateAssets.
 */
export const deleteAsset: API.OperationMethod<
  DeleteAssetRequest & RegionInput,
  DeleteAssetResponse,
  DeleteAssetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2336, __c146, 0) as any as S.Schema<DeleteAssetRequest>,
  output: __S(2352, __c147, 0) as any as S.Schema<DeleteAssetResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAsset",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DeleteAsset",
}));

export type DeleteAssetModelError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | PreconditionFailedException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes an asset model. This action can't be undone. You must delete all assets created
 * from an asset model before you can delete the model. Also, you can't delete an asset model if
 * a parent asset model exists that contains a property formula expression that depends on the
 * asset model that you want to delete. For more information, see Deleting assets and models in the
 * *IoT SiteWise User Guide*.
 */
export const deleteAssetModel: API.OperationMethod<
  DeleteAssetModelRequest & RegionInput,
  DeleteAssetModelResponse,
  DeleteAssetModelError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2368, __c148, 0) as any as S.Schema<DeleteAssetModelRequest>,
  output: __S(2384, __c149, 0) as any as S.Schema<DeleteAssetModelResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    PreconditionFailedException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAssetModel",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DeleteAssetModel",
}));

export type DeleteAssetModelCompositeModelError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | PreconditionFailedException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a composite model. This action can't be undone. You must delete all assets created
 * from a composite model before you can delete the model. Also, you can't delete a composite
 * model if a parent asset model exists that contains a property formula expression that depends
 * on the asset model that you want to delete. For more information, see Deleting assets and
 * models in the *IoT SiteWise User Guide*.
 */
export const deleteAssetModelCompositeModel: API.OperationMethod<
  DeleteAssetModelCompositeModelRequest & RegionInput,
  DeleteAssetModelCompositeModelResponse,
  DeleteAssetModelCompositeModelError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2400, __c150, 0) as any as S.Schema<DeleteAssetModelCompositeModelRequest>,
  output: __S(2401, __c150, 1) as any as S.Schema<DeleteAssetModelCompositeModelResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    PreconditionFailedException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAssetModelCompositeModel",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DeleteAssetModelCompositeModel",
}));

export type DeleteAssetModelInterfaceRelationshipError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes an interface relationship between an asset model and an interface asset
 * model.
 */
export const deleteAssetModelInterfaceRelationship: API.OperationMethod<
  DeleteAssetModelInterfaceRelationshipRequest & RegionInput,
  DeleteAssetModelInterfaceRelationshipResponse,
  DeleteAssetModelInterfaceRelationshipError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2416, __c151, 0) as any as S.Schema<DeleteAssetModelInterfaceRelationshipRequest>,
  output: __S(2432, __c152, 0) as any as S.Schema<DeleteAssetModelInterfaceRelationshipResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAssetModelInterfaceRelationship",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DeleteAssetModelInterfaceRelationship",
}));

export type DeleteComputationModelError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a computation model. This action can't be undone.
 */
export const deleteComputationModel: API.OperationMethod<
  DeleteComputationModelRequest & RegionInput,
  DeleteComputationModelResponse,
  DeleteComputationModelError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2448, __c153, 0) as any as S.Schema<DeleteComputationModelRequest>,
  output: __S(2464, __c154, 0) as any as S.Schema<DeleteComputationModelResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteComputationModel",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DeleteComputationModel",
}));

export type DeleteDashboardError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a dashboard from IoT SiteWise Monitor.
 */
export const deleteDashboard: API.OperationMethod<
  DeleteDashboardRequest & RegionInput,
  DeleteDashboardResponse,
  DeleteDashboardError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2480, __c155, 0) as any as S.Schema<DeleteDashboardRequest>,
  output: __S(688, __c43, 0) as any as S.Schema<DeleteDashboardResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDashboard",
  endpointHostPrefix: "monitor.",
  telemetry: TELEMETRY,
  span: "DeleteDashboard",
}));

export type DeleteDatasetError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a dataset. This can't be undone. Deleting a session dataset also deletes the underlying time series data in the session. You can't delete a session dataset while a curated dataset references its data segments. First delete the curated dataset or disassociate the data segments. Deleting a curated dataset doesn't delete the underlying data in the source session datasets.
 */
export const deleteDataset: API.OperationMethod<
  DeleteDatasetRequest & RegionInput,
  DeleteDatasetResponse,
  DeleteDatasetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2496, __c156, 0) as any as S.Schema<DeleteDatasetRequest>,
  output: __S(2497, __c156, 1) as any as S.Schema<DeleteDatasetResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDataset",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DeleteDataset",
}));

export type DeleteGatewayError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a gateway from IoT SiteWise. When you delete a gateway, some of the gateway's files remain
 * in your gateway's file system.
 */
export const deleteGateway: API.OperationMethod<
  DeleteGatewayRequest & RegionInput,
  DeleteGatewayResponse,
  DeleteGatewayError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2512, __c157, 0) as any as S.Schema<DeleteGatewayRequest>,
  output: __S(688, __c43, 0) as any as S.Schema<DeleteGatewayResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteGateway",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DeleteGateway",
}));

export type DeletePipelineError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a pipeline from the specified workspace. A pipeline cannot be
 * deleted if it has any active executions. Wait for all executions to complete before
 * attempting to delete the pipeline, or use CancelPipelineExecution to stop a running
 * execution.
 */
export const deletePipeline: API.OperationMethod<
  DeletePipelineRequest & RegionInput,
  DeletePipelineResponse,
  DeletePipelineError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2528, __c158, 0) as any as S.Schema<DeletePipelineRequest>,
  output: __S(2544, __c159, 0) as any as S.Schema<DeletePipelineResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeletePipeline",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DeletePipeline",
}));

export type DeletePipelineExecutionArtifactsError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes the retained artifacts of a FAILED pipeline execution before their retention period ends,
 * including the shared storage that its compute nodes used. The pipeline execution remains FAILED, but
 * it can no longer be re-driven once deletion begins. This operation is asynchronous: it returns
 * DELETING while the retained artifacts are being deleted and DELETED once they are deleted. This
 * operation is idempotent: calling it when retained artifacts are already DELETING or DELETED returns
 * success with the current status. Calling it on an execution that is not FAILED returns a conflict
 * error. Use DescribePipelineExecution to check the deletion status.
 */
export const deletePipelineExecutionArtifacts: API.OperationMethod<
  DeletePipelineExecutionArtifactsRequest & RegionInput,
  DeletePipelineExecutionArtifactsResponse,
  DeletePipelineExecutionArtifactsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2560, __c160, 0) as any as S.Schema<DeletePipelineExecutionArtifactsRequest>,
  output: __S(2561, __c160, 1) as any as S.Schema<DeletePipelineExecutionArtifactsResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeletePipelineExecutionArtifacts",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "DeletePipelineExecutionArtifacts",
}));

export type DeletePortalError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a portal from IoT SiteWise Monitor.
 */
export const deletePortal: API.OperationMethod<
  DeletePortalRequest & RegionInput,
  DeletePortalResponse,
  DeletePortalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2576, __c161, 0) as any as S.Schema<DeletePortalRequest>,
  output: __S(2592, __c162, 0) as any as S.Schema<DeletePortalResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeletePortal",
  endpointHostPrefix: "monitor.",
  telemetry: TELEMETRY,
  span: "DeletePortal",
}));

export type DeleteProjectError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a project from IoT SiteWise Monitor.
 */
export const deleteProject: API.OperationMethod<
  DeleteProjectRequest & RegionInput,
  DeleteProjectResponse,
  DeleteProjectError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2608, __c163, 0) as any as S.Schema<DeleteProjectRequest>,
  output: __S(688, __c43, 0) as any as S.Schema<DeleteProjectResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteProject",
  endpointHostPrefix: "monitor.",
  telemetry: TELEMETRY,
  span: "DeleteProject",
}));

export type DeleteTaskError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a task from the specified workspace. A task cannot be deleted
 * if it is currently referenced by any existing pipeline. Remove the task from all
 * pipelines before attempting to delete it.
 */
export const deleteTask: API.OperationMethod<
  DeleteTaskRequest & RegionInput,
  DeleteTaskResponse,
  DeleteTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2624, __c164, 0) as any as S.Schema<DeleteTaskRequest>,
  output: __S(2544, __c159, 0) as any as S.Schema<DeleteTaskResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteTask",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DeleteTask",
}));

export type DeleteTimeSeriesError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a time series (data stream). If you delete a time series that's associated with an
 * asset property, the asset property still exists, but the time series will no longer be
 * associated with this asset property. You can't delete a time series until all of its data
 * segments have been deleted from session datasets.
 *
 * To identify a time series, do one of the following:
 *
 * - If the time series isn't associated with an asset property,
 * specify the `alias` of the time series.
 *
 * - If the time series is associated with an asset property,
 * specify one of the following:
 *
 * - The `alias` of the time series.
 *
 * - The `assetId` and `propertyId` that identifies the asset property.
 */
export const deleteTimeSeries: API.OperationMethod<
  DeleteTimeSeriesRequest & RegionInput,
  DeleteTimeSeriesResponse,
  DeleteTimeSeriesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2640, __c165, 0) as any as S.Schema<DeleteTimeSeriesRequest>,
  output: __S(688, __c43, 0) as any as S.Schema<DeleteTimeSeriesResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteTimeSeries",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DeleteTimeSeries",
}));

export type DeleteWorkspaceError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a workspace. Before you delete a workspace, you must delete all resources
 * contained in or associated with the workspace, such as datasets, time series, pipelines,
 * and tasks.
 */
export const deleteWorkspace: API.OperationMethod<
  DeleteWorkspaceRequest & RegionInput,
  DeleteWorkspaceResponse,
  DeleteWorkspaceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2656, __c166, 0) as any as S.Schema<DeleteWorkspaceRequest>,
  output: __S(2672, __c167, 0) as any as S.Schema<DeleteWorkspaceResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteWorkspace",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DeleteWorkspace",
}));

export type DescribeAccessPolicyError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Describes an access policy, which specifies an identity's access to an IoT SiteWise Monitor portal or
 * project.
 */
export const describeAccessPolicy: API.OperationMethod<
  DescribeAccessPolicyRequest & RegionInput,
  DescribeAccessPolicyResponse,
  DescribeAccessPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2688, __c168, 0) as any as S.Schema<DescribeAccessPolicyRequest>,
  output: __S(2689, __c168, 1) as any as S.Schema<DescribeAccessPolicyResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeAccessPolicy",
  endpointHostPrefix: "monitor.",
  telemetry: TELEMETRY,
  span: "DescribeAccessPolicy",
}));

export type DescribeActionError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about an action.
 */
export const describeAction: API.OperationMethod<
  DescribeActionRequest & RegionInput,
  DescribeActionResponse,
  DescribeActionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2704, __c169, 0) as any as S.Schema<DescribeActionRequest>,
  output: __S(2705, __c169, 1) as any as S.Schema<DescribeActionResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeAction",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeAction",
}));

export type DescribeApplicationError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves Application details based on the ID
 */
export const describeApplication: API.OperationMethod<
  DescribeApplicationRequest & RegionInput,
  DescribeApplicationResponse,
  DescribeApplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2768, __c173, 0) as any as S.Schema<DescribeApplicationRequest>,
  output: __S(2769, __c173, 1) as any as S.Schema<DescribeApplicationResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeApplication",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeApplication",
}));

export type DescribeAssetError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about an asset.
 */
export const describeAsset: API.OperationMethod<
  DescribeAssetRequest & RegionInput,
  DescribeAssetResponse,
  DescribeAssetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2784, __c174, 0) as any as S.Schema<DescribeAssetRequest>,
  output: __S(2787, __c174, 3) as any as S.Schema<DescribeAssetResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeAsset",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeAsset",
}));

export type DescribeAssetCompositeModelError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about an asset composite model (also known as an asset component).
 * An `AssetCompositeModel` is an instance of an
 * `AssetModelCompositeModel`. If you want to see information about the model this is
 * based on, call DescribeAssetModelCompositeModel.
 */
export const describeAssetCompositeModel: API.OperationMethod<
  DescribeAssetCompositeModelRequest & RegionInput,
  DescribeAssetCompositeModelResponse,
  DescribeAssetCompositeModelError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2848, __c178, 0) as any as S.Schema<DescribeAssetCompositeModelRequest>,
  output: __S(2849, __c178, 1) as any as S.Schema<DescribeAssetCompositeModelResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeAssetCompositeModel",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeAssetCompositeModel",
}));

export type DescribeAssetModelError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about an asset model. This includes details about the asset model's
 * properties, hierarchies, composite models, and any interface relationships if the asset model
 * implements interfaces.
 */
export const describeAssetModel: API.OperationMethod<
  DescribeAssetModelRequest & RegionInput,
  DescribeAssetModelResponse,
  DescribeAssetModelError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2880, __c180, 0) as any as S.Schema<DescribeAssetModelRequest>,
  output: __S(2881, __c180, 1) as any as S.Schema<DescribeAssetModelResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeAssetModel",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeAssetModel",
}));

export type DescribeAssetModelCompositeModelError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about an asset model composite model (also known as an asset model
 * component). For more information, see Custom composite models
 * (Components) in the *IoT SiteWise User Guide*.
 */
export const describeAssetModelCompositeModel: API.OperationMethod<
  DescribeAssetModelCompositeModelRequest & RegionInput,
  DescribeAssetModelCompositeModelResponse,
  DescribeAssetModelCompositeModelError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2960, __c185, 0) as any as S.Schema<DescribeAssetModelCompositeModelRequest>,
  output: __S(2964, __c185, 4) as any as S.Schema<DescribeAssetModelCompositeModelResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeAssetModelCompositeModel",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeAssetModelCompositeModel",
}));

export type DescribeAssetModelInterfaceRelationshipError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about an interface relationship between an asset model and an
 * interface asset model.
 */
export const describeAssetModelInterfaceRelationship: API.OperationMethod<
  DescribeAssetModelInterfaceRelationshipRequest & RegionInput,
  DescribeAssetModelInterfaceRelationshipResponse,
  DescribeAssetModelInterfaceRelationshipError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2976, __c186, 0) as any as S.Schema<DescribeAssetModelInterfaceRelationshipRequest>,
  output: __S(2979, __c186, 3) as any as S.Schema<DescribeAssetModelInterfaceRelationshipResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeAssetModelInterfaceRelationship",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeAssetModelInterfaceRelationship",
}));

export type DescribeAssetPropertyError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about an asset property.
 *
 * When you call this operation for an attribute property, this response includes the
 * default attribute value that you define in the asset model. If you update the default value
 * in the model, this operation's response includes the new default value.
 *
 * This operation doesn't return the value of the asset property. To get the value of an
 * asset property, use GetAssetPropertyValue.
 */
export const describeAssetProperty: API.OperationMethod<
  DescribeAssetPropertyRequest & RegionInput,
  DescribeAssetPropertyResponse,
  DescribeAssetPropertyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3008, __c188, 0) as any as S.Schema<DescribeAssetPropertyRequest>,
  output: __S(3011, __c188, 3) as any as S.Schema<DescribeAssetPropertyResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeAssetProperty",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeAssetProperty",
}));

export type DescribeBulkImportJobError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about a bulk import job request. For more information, see Describe
 * a bulk import job (CLI) in the *Amazon Simple Storage Service User Guide*.
 */
export const describeBulkImportJob: API.OperationMethod<
  DescribeBulkImportJobRequest & RegionInput,
  DescribeBulkImportJobResponse,
  DescribeBulkImportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3024, __c189, 0) as any as S.Schema<DescribeBulkImportJobRequest>,
  output: __S(3025, __c189, 1) as any as S.Schema<DescribeBulkImportJobResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeBulkImportJob",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "DescribeBulkImportJob",
}));

export type DescribeComputationModelError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about a computation model.
 */
export const describeComputationModel: API.OperationMethod<
  DescribeComputationModelRequest & RegionInput,
  DescribeComputationModelResponse,
  DescribeComputationModelError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3040, __c190, 0) as any as S.Schema<DescribeComputationModelRequest>,
  output: __S(3041, __c190, 1) as any as S.Schema<DescribeComputationModelResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeComputationModel",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeComputationModel",
}));

export type DescribeComputationModelExecutionSummaryError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about the execution summary of a computation model.
 */
export const describeComputationModelExecutionSummary: API.OperationMethod<
  DescribeComputationModelExecutionSummaryRequest & RegionInput,
  DescribeComputationModelExecutionSummaryResponse,
  DescribeComputationModelExecutionSummaryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3056, __c191, 0) as any as S.Schema<DescribeComputationModelExecutionSummaryRequest>,
  output: __S(3057, __c191, 1) as any as S.Schema<DescribeComputationModelExecutionSummaryResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeComputationModelExecutionSummary",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeComputationModelExecutionSummary",
}));

export type DescribeDashboardError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about a dashboard.
 */
export const describeDashboard: API.OperationMethod<
  DescribeDashboardRequest & RegionInput,
  DescribeDashboardResponse,
  DescribeDashboardError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3072, __c192, 0) as any as S.Schema<DescribeDashboardRequest>,
  output: __S(3073, __c192, 1) as any as S.Schema<DescribeDashboardResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDashboard",
  endpointHostPrefix: "monitor.",
  telemetry: TELEMETRY,
  span: "DescribeDashboard",
}));

export type DescribeDatasetError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about a dataset.
 */
export const describeDataset: API.OperationMethod<
  DescribeDatasetRequest & RegionInput,
  DescribeDatasetResponse,
  DescribeDatasetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3088, __c193, 0) as any as S.Schema<DescribeDatasetRequest>,
  output: __S(3089, __c193, 1) as any as S.Schema<DescribeDatasetResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDataset",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeDataset",
}));

export type DescribeDatasetExportJobError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about a dataset export job.
 */
export const describeDatasetExportJob: API.OperationMethod<
  DescribeDatasetExportJobRequest & RegionInput,
  DescribeDatasetExportJobResponse,
  DescribeDatasetExportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3136, __c196, 0) as any as S.Schema<DescribeDatasetExportJobRequest>,
  output: __S(3137, __c196, 1) as any as S.Schema<DescribeDatasetExportJobResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDatasetExportJob",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "DescribeDatasetExportJob",
}));

export type DescribeDefaultEncryptionConfigurationError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about the default encryption configuration for the Amazon Web Services account in
 * the default or specified Region. For more information, see Key management in the
 * *IoT SiteWise User Guide*.
 */
export const describeDefaultEncryptionConfiguration: API.OperationMethod<
  DescribeDefaultEncryptionConfigurationRequest & RegionInput,
  DescribeDefaultEncryptionConfigurationResponse,
  DescribeDefaultEncryptionConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3152, __c197, 0) as any as S.Schema<DescribeDefaultEncryptionConfigurationRequest>,
  output: __S(3168, __c198, 0) as any as S.Schema<DescribeDefaultEncryptionConfigurationResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDefaultEncryptionConfiguration",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeDefaultEncryptionConfiguration",
}));

export type DescribeEnrichmentJobError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves detailed information about a specific enrichment job, including its current status,
 * configuration, and timestamps.
 *
 * Use Cases
 *
 * - Monitor job progress by checking status updates with DescribeEnrichmentJob
 *
 * - Retrieve the complete job configuration submitted during creation
 *
 * - Debug failed jobs by examining the failureMessage field
 *
 * - Track job lifecycle with creation, update, completion, and cancellation timestamps
 *
 * Status Monitoring
 *
 * Jobs progress through statuses: PENDING -> RUNNING -> terminal state
 *
 * Terminal states:
 *
 * - COMPLETED: Job finished successfully; query IoT SiteWise for semantic search results
 *
 * - FAILED: Job encountered an error; check failureMessage for details
 *
 * - TIMED_OUT: Job exceeded maximum processing time
 *
 * - CANCELLED: Job was cancelled via CancelEnrichmentJob
 *
 * Response Fields
 *
 * The response includes:
 *
 * - Current job status and type
 *
 * - Full job configuration as originally submitted
 *
 * - Lifecycle timestamps (created, updated, completed, cancelled)
 *
 * - Failure details if status is FAILED
 */
export const describeEnrichmentJob: API.OperationMethod<
  DescribeEnrichmentJobRequest & RegionInput,
  DescribeEnrichmentJobResponse,
  DescribeEnrichmentJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3184, __c199, 0) as any as S.Schema<DescribeEnrichmentJobRequest>,
  output: __S(3185, __c199, 1) as any as S.Schema<DescribeEnrichmentJobResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeEnrichmentJob",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "DescribeEnrichmentJob",
}));

export type DescribeExecutionError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about the execution.
 */
export const describeExecution: API.OperationMethod<
  DescribeExecutionRequest & RegionInput,
  DescribeExecutionResponse,
  DescribeExecutionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3200, __c200, 0) as any as S.Schema<DescribeExecutionRequest>,
  output: __S(3201, __c200, 1) as any as S.Schema<DescribeExecutionResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeExecution",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeExecution",
}));

export type DescribeGatewayError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about a gateway.
 */
export const describeGateway: API.OperationMethod<
  DescribeGatewayRequest & RegionInput,
  DescribeGatewayResponse,
  DescribeGatewayError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3216, __c201, 0) as any as S.Schema<DescribeGatewayRequest>,
  output: __S(3217, __c201, 1) as any as S.Schema<DescribeGatewayResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeGateway",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeGateway",
}));

export type DescribeGatewayCapabilityConfigurationError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Each gateway capability defines data sources for a gateway. This is the namespace of the gateway capability.
 *
 * . The namespace follows the format `service:capability:version`, where:
 *
 * - `service` - The service providing the capability, or `iotsitewise`.
 *
 * - `capability` - The specific capability type. Options include: `opcuacollector` for the OPC UA data source collector, or `publisher` for data publisher capability.
 *
 * - `version` - The version number of the capability. Option include `2` for Classic streams, V2 gateways, and `3` for MQTT-enabled, V3 gateways.
 *
 * After updating a capability configuration, the sync status becomes `OUT_OF_SYNC` until the gateway processes the configuration.Use `DescribeGatewayCapabilityConfiguration` to check the sync status and verify the configuration was applied.
 *
 * A gateway can have multiple capability configurations with different namespaces.
 */
export const describeGatewayCapabilityConfiguration: API.OperationMethod<
  DescribeGatewayCapabilityConfigurationRequest & RegionInput,
  DescribeGatewayCapabilityConfigurationResponse,
  DescribeGatewayCapabilityConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3264, __c204, 0) as any as S.Schema<DescribeGatewayCapabilityConfigurationRequest>,
  output: __S(3265, __c204, 1) as any as S.Schema<DescribeGatewayCapabilityConfigurationResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeGatewayCapabilityConfiguration",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeGatewayCapabilityConfiguration",
}));

export type DescribeLoggingOptionsError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves the current IoT SiteWise logging options.
 */
export const describeLoggingOptions: API.OperationMethod<
  DescribeLoggingOptionsRequest & RegionInput,
  DescribeLoggingOptionsResponse,
  DescribeLoggingOptionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3280, __c205, 0) as any as S.Schema<DescribeLoggingOptionsRequest>,
  output: __S(3281, __c205, 1) as any as S.Schema<DescribeLoggingOptionsResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeLoggingOptions",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeLoggingOptions",
}));

export type DescribePipelineError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves detailed information about a specific pipeline in a workspace.
 */
export const describePipeline: API.OperationMethod<
  DescribePipelineRequest & RegionInput,
  DescribePipelineResponse,
  DescribePipelineError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3312, __c207, 0) as any as S.Schema<DescribePipelineRequest>,
  output: __S(3313, __c207, 1) as any as S.Schema<DescribePipelineResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribePipeline",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribePipeline",
}));

export type DescribePipelineExecutionError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves detailed information about a specific pipeline execution, including the
 * overall execution status and the status of each individual compute node. Use this
 * operation to monitor execution progress and inspect per-node results, environment
 * variables, error details, and the lifecycle of retained execution artifacts.
 */
export const describePipelineExecution: API.PaginatedOperationMethod<
  DescribePipelineExecutionRequest & RegionInput,
  DescribePipelineExecutionResponse,
  DescribePipelineExecutionError,
  Credentials | HttpClient.HttpClient,
  ComputeNodeExecutionDetails
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3328, __c208, 0) as any as S.Schema<DescribePipelineExecutionRequest>,
  output: __S(3332, __c208, 4) as any as S.Schema<DescribePipelineExecutionResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribePipelineExecution",
  endpointHostPrefix: "data.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "computeNodeExecutionDetails",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribePipelineExecution",
})) as any;

export type DescribePortalError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about a portal.
 */
export const describePortal: API.OperationMethod<
  DescribePortalRequest & RegionInput,
  DescribePortalResponse,
  DescribePortalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3376, __c211, 0) as any as S.Schema<DescribePortalRequest>,
  output: __S(3378, __c211, 2) as any as S.Schema<DescribePortalResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribePortal",
  endpointHostPrefix: "monitor.",
  telemetry: TELEMETRY,
  span: "DescribePortal",
}));

export type DescribeProjectError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about a project.
 */
export const describeProject: API.OperationMethod<
  DescribeProjectRequest & RegionInput,
  DescribeProjectResponse,
  DescribeProjectError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3392, __c212, 0) as any as S.Schema<DescribeProjectRequest>,
  output: __S(3393, __c212, 1) as any as S.Schema<DescribeProjectResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeProject",
  endpointHostPrefix: "monitor.",
  telemetry: TELEMETRY,
  span: "DescribeProject",
}));

export type DescribeQueryError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about a query, including its status.
 */
export const describeQuery: API.OperationMethod<
  DescribeQueryRequest & RegionInput,
  DescribeQueryResponse,
  DescribeQueryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3408, __c213, 0) as any as S.Schema<DescribeQueryRequest>,
  output: __S(3410, __c213, 2) as any as S.Schema<DescribeQueryResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeQuery",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "DescribeQuery",
}));

export type DescribeSearchError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Returns the current status and metadata of a single search, including the query that was
 * submitted, the search type, and -- when the search has failed -- the reason. Use this to poll a
 * search started with `StartSearch` until it reaches a terminal status (`SUCCEEDED` or
 * `FAILED`).
 */
export const describeSearch: API.OperationMethod<
  DescribeSearchRequest & RegionInput,
  DescribeSearchResponse,
  DescribeSearchError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3424, __c214, 0) as any as S.Schema<DescribeSearchRequest>,
  output: __S(3440, __c215, 0) as any as S.Schema<DescribeSearchResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeSearch",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "DescribeSearch",
}));

export type DescribeStorageConfigurationError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about the storage configuration for IoT SiteWise.
 */
export const describeStorageConfiguration: API.OperationMethod<
  DescribeStorageConfigurationRequest & RegionInput,
  DescribeStorageConfigurationResponse,
  DescribeStorageConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3456, __c216, 0) as any as S.Schema<DescribeStorageConfigurationRequest>,
  output: __S(3457, __c216, 1) as any as S.Schema<DescribeStorageConfigurationResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeStorageConfiguration",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeStorageConfiguration",
}));

export type DescribeTaskError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves detailed information about a specific task in a workspace.
 */
export const describeTask: API.OperationMethod<
  DescribeTaskRequest & RegionInput,
  DescribeTaskResponse,
  DescribeTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3488, __c218, 0) as any as S.Schema<DescribeTaskRequest>,
  output: __S(3489, __c218, 1) as any as S.Schema<DescribeTaskResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeTask",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeTask",
}));

export type DescribeTimeSeriesError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about a time series (data stream).
 *
 * To identify a time series, do one of the following:
 *
 * - If the time series isn't associated with an asset property,
 * specify the `alias` of the time series.
 *
 * - If the time series is associated with an asset property,
 * specify one of the following:
 *
 * - The `alias` of the time series.
 *
 * - The `assetId` and `propertyId` that identifies the asset property.
 */
export const describeTimeSeries: API.OperationMethod<
  DescribeTimeSeriesRequest & RegionInput,
  DescribeTimeSeriesResponse,
  DescribeTimeSeriesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3504, __c219, 0) as any as S.Schema<DescribeTimeSeriesRequest>,
  output: __S(3505, __c219, 1) as any as S.Schema<DescribeTimeSeriesResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeTimeSeries",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeTimeSeries",
}));

export type DescribeWorkspaceError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves information about a workspace.
 */
export const describeWorkspace: API.OperationMethod<
  DescribeWorkspaceRequest & RegionInput,
  DescribeWorkspaceResponse,
  DescribeWorkspaceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3520, __c220, 0) as any as S.Schema<DescribeWorkspaceRequest>,
  output: __S(3522, __c220, 2) as any as S.Schema<DescribeWorkspaceResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeWorkspace",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DescribeWorkspace",
}));

export type DisassociateAssetsError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Disassociates a child asset from the given parent asset through a hierarchy defined in the
 * parent asset's model.
 */
export const disassociateAssets: API.OperationMethod<
  DisassociateAssetsRequest & RegionInput,
  DisassociateAssetsResponse,
  DisassociateAssetsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3536, __c221, 0) as any as S.Schema<DisassociateAssetsRequest>,
  output: __S(688, __c43, 0) as any as S.Schema<DisassociateAssetsResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateAssets",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DisassociateAssets",
}));

export type DisassociateTimeSeriesFromAssetPropertyError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Disassociates a time series (data stream) from an asset property.
 */
export const disassociateTimeSeriesFromAssetProperty: API.OperationMethod<
  DisassociateTimeSeriesFromAssetPropertyRequest & RegionInput,
  DisassociateTimeSeriesFromAssetPropertyResponse,
  DisassociateTimeSeriesFromAssetPropertyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3552, __c222, 0) as any as S.Schema<DisassociateTimeSeriesFromAssetPropertyRequest>,
  output: __S(688, __c43, 0) as any as S.Schema<DisassociateTimeSeriesFromAssetPropertyResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateTimeSeriesFromAssetProperty",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "DisassociateTimeSeriesFromAssetProperty",
}));

export type ExecuteActionError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Executes an action on a target resource.
 */
export const executeAction: API.OperationMethod<
  ExecuteActionRequest & RegionInput,
  ExecuteActionResponse,
  ExecuteActionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3568, __c223, 0) as any as S.Schema<ExecuteActionRequest>,
  output: __S(3569, __c223, 1) as any as S.Schema<ExecuteActionResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ExecuteAction",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "ExecuteAction",
}));

export type ExecuteQueryError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | QueryTimeoutException
  | ServiceUnavailableException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Run SQL queries to retrieve metadata and time-series data from asset models, assets,
 * measurements, metrics, transforms, and aggregates.
 */
export const executeQuery: API.PaginatedOperationMethod<
  ExecuteQueryRequest & RegionInput,
  ExecuteQueryResponse,
  ExecuteQueryError,
  Credentials | HttpClient.HttpClient,
  Row
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3584, __c224, 0) as any as S.Schema<ExecuteQueryRequest>,
  output: __S(3592, __c224, 8) as any as S.Schema<ExecuteQueryResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    QueryTimeoutException,
    ServiceUnavailableException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ExecuteQuery",
  endpointHostPrefix: "data.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "rows",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ExecuteQuery",
})) as any;

export type GetAssetPropertyAggregatesError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ServiceUnavailableException
  | ThrottlingException
  | CommonErrors;
/**
 * Gets aggregated values for an asset property. For more information, see Querying
 * aggregates in the *IoT SiteWise User Guide*.
 *
 * To identify an asset property, you must specify one of the following:
 *
 * - The `assetId` and `propertyId` of an asset property.
 *
 * - A `propertyAlias`, which is a data stream alias (for example,
 * `/company/windfarm/3/turbine/7/temperature`). To define an asset property's alias, see UpdateAssetProperty.
 */
export const getAssetPropertyAggregates: API.PaginatedOperationMethod<
  GetAssetPropertyAggregatesRequest & RegionInput,
  GetAssetPropertyAggregatesResponse,
  GetAssetPropertyAggregatesError,
  Credentials | HttpClient.HttpClient,
  AggregatedValue
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3600, __c225, 0) as any as S.Schema<GetAssetPropertyAggregatesRequest>,
  output: __S(3601, __c225, 1) as any as S.Schema<GetAssetPropertyAggregatesResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ServiceUnavailableException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAssetPropertyAggregates",
  endpointHostPrefix: "data.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "aggregatedValues",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetAssetPropertyAggregates",
})) as any;

export type GetAssetPropertyValueError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ServiceUnavailableException
  | ThrottlingException
  | CommonErrors;
/**
 * Gets an asset property's current value. For more information, see Querying
 * current values in the *IoT SiteWise User Guide*.
 *
 * To identify an asset property, you must specify one of the following:
 *
 * - The `assetId` and `propertyId` of an asset property.
 *
 * - A `propertyAlias`, which is a data stream alias (for example,
 * `/company/windfarm/3/turbine/7/temperature`). To define an asset property's alias, see UpdateAssetProperty.
 */
export const getAssetPropertyValue: API.OperationMethod<
  GetAssetPropertyValueRequest & RegionInput,
  GetAssetPropertyValueResponse,
  GetAssetPropertyValueError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3616, __c226, 0) as any as S.Schema<GetAssetPropertyValueRequest>,
  output: __S(3617, __c226, 1) as any as S.Schema<GetAssetPropertyValueResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ServiceUnavailableException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAssetPropertyValue",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "GetAssetPropertyValue",
}));

export type GetAssetPropertyValueHistoryError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ServiceUnavailableException
  | ThrottlingException
  | CommonErrors;
/**
 * Gets the history of an asset property's values. For more information, see Querying
 * historical values in the *IoT SiteWise User Guide*.
 *
 * To identify an asset property, you must specify one of the following:
 *
 * - The `assetId` and `propertyId` of an asset property.
 *
 * - A `propertyAlias`, which is a data stream alias (for example,
 * `/company/windfarm/3/turbine/7/temperature`). To define an asset property's alias, see UpdateAssetProperty.
 */
export const getAssetPropertyValueHistory: API.PaginatedOperationMethod<
  GetAssetPropertyValueHistoryRequest & RegionInput,
  GetAssetPropertyValueHistoryResponse,
  GetAssetPropertyValueHistoryError,
  Credentials | HttpClient.HttpClient,
  AssetPropertyValue
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3632, __c227, 0) as any as S.Schema<GetAssetPropertyValueHistoryRequest>,
  output: __S(3633, __c227, 1) as any as S.Schema<GetAssetPropertyValueHistoryResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ServiceUnavailableException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAssetPropertyValueHistory",
  endpointHostPrefix: "data.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "assetPropertyValueHistory",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetAssetPropertyValueHistory",
})) as any;

export type GetCaptureDataError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves video data for a specific time range.
 */
export const getCaptureData: API.OperationMethod<
  GetCaptureDataRequest & RegionInput,
  GetCaptureDataResponse,
  GetCaptureDataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<GetCaptureDataRequest>,
  output: __S(1, __c0, 1) as any as S.Schema<GetCaptureDataResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCaptureData",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "GetCaptureData",
}));

export type GetInterpolatedAssetPropertyValuesError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ServiceUnavailableException
  | ThrottlingException
  | CommonErrors;
/**
 * Get interpolated values for an asset property for a specified time interval, during a
 * period of time. If your time series is missing data points during the specified time interval,
 * you can use interpolation to estimate the missing data.
 *
 * For example, you can use this operation to return the interpolated temperature values for
 * a wind turbine every 24 hours over a duration of 7 days.
 *
 * To identify an asset property, you must specify one of the following:
 *
 * - The `assetId` and `propertyId` of an asset property.
 *
 * - A `propertyAlias`, which is a data stream alias (for example,
 * `/company/windfarm/3/turbine/7/temperature`). To define an asset property's alias, see UpdateAssetProperty.
 */
export const getInterpolatedAssetPropertyValues: API.PaginatedOperationMethod<
  GetInterpolatedAssetPropertyValuesRequest & RegionInput,
  GetInterpolatedAssetPropertyValuesResponse,
  GetInterpolatedAssetPropertyValuesError,
  Credentials | HttpClient.HttpClient,
  InterpolatedAssetPropertyValue
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(16, __c1, 0) as any as S.Schema<GetInterpolatedAssetPropertyValuesRequest>,
  output: __S(19, __c1, 3) as any as S.Schema<GetInterpolatedAssetPropertyValuesResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ServiceUnavailableException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetInterpolatedAssetPropertyValues",
  endpointHostPrefix: "data.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "interpolatedAssetPropertyValues",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetInterpolatedAssetPropertyValues",
})) as any;

export type GetQueryResultsError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves the paginated results of a query. Returns empty rows if the query is not yet complete.
 */
export const getQueryResults: API.PaginatedOperationMethod<
  GetQueryResultsRequest & RegionInput,
  GetQueryResultsResponse,
  GetQueryResultsError,
  Credentials | HttpClient.HttpClient,
  ColumnValue[]
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(32, __c2, 0) as any as S.Schema<GetQueryResultsRequest>,
  output: __S(37, __c2, 5) as any as S.Schema<GetQueryResultsResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetQueryResults",
  endpointHostPrefix: "data.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "rows",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetQueryResults",
})) as any;

export type GetSearchResultsError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves the ranked results of a search, ordered by descending relevance score. Results are
 * available only after the search has reached the `SUCCEEDED` status. Calling this on a search
 * that exists but has not yet completed returns `InvalidRequestException`, while calling it on a
 * search that does not exist returns `ResourceNotFoundException`. The response is paginated: when
 * `nextToken` is present, pass it on a subsequent call to retrieve the next page.
 */
export const getSearchResults: API.PaginatedOperationMethod<
  GetSearchResultsRequest & RegionInput,
  GetSearchResultsResponse,
  GetSearchResultsError,
  Credentials | HttpClient.HttpClient,
  SearchResult
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(48, __c3, 0) as any as S.Schema<GetSearchResultsRequest>,
  output: __S(51, __c3, 3) as any as S.Schema<GetSearchResultsResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSearchResults",
  endpointHostPrefix: "data.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "searchResults",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetSearchResults",
})) as any;

export type InvokeAssistantError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Invokes SiteWise Assistant to start or continue a conversation.
 */
export const invokeAssistant: API.OperationMethod<
  InvokeAssistantRequest & RegionInput,
  InvokeAssistantResponse,
  InvokeAssistantError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c4, 0) as any as S.Schema<InvokeAssistantRequest>,
  output: __S(74, __c4, 10) as any as S.Schema<InvokeAssistantResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "InvokeAssistant",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "InvokeAssistant",
}));

export type ListAccessPoliciesError =
  | InternalFailureException
  | InvalidRequestException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of access policies for an identity (an IAM Identity Center user, an IAM Identity Center
 * group, or an IAM user) or an IoT SiteWise Monitor resource (a portal or project).
 */
export const listAccessPolicies: API.PaginatedOperationMethod<
  ListAccessPoliciesRequest & RegionInput,
  ListAccessPoliciesResponse,
  ListAccessPoliciesError,
  Credentials | HttpClient.HttpClient,
  AccessPolicySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(80, __c5, 0) as any as S.Schema<ListAccessPoliciesRequest>,
  output: __S(83, __c5, 3) as any as S.Schema<ListAccessPoliciesResponse>,
  errors: [InternalFailureException, InvalidRequestException, ThrottlingException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAccessPolicies",
  endpointHostPrefix: "monitor.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "accessPolicySummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAccessPolicies",
})) as any;

export type ListActionsError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of actions for a specific target resource.
 */
export const listActions: API.PaginatedOperationMethod<
  ListActionsRequest & RegionInput,
  ListActionsResponse,
  ListActionsError,
  Credentials | HttpClient.HttpClient,
  ActionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(96, __c6, 0) as any as S.Schema<ListActionsRequest>,
  output: __S(99, __c6, 3) as any as S.Schema<ListActionsResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListActions",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "actionSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListActions",
})) as any;

export type ListApplicationsError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of existing applications
 */
export const listApplications: API.PaginatedOperationMethod<
  ListApplicationsRequest & RegionInput,
  ListApplicationsResponse,
  ListApplicationsError,
  Credentials | HttpClient.HttpClient,
  ApplicationSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(112, __c7, 0) as any as S.Schema<ListApplicationsRequest>,
  output: __S(115, __c7, 3) as any as S.Schema<ListApplicationsResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListApplications",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "applications",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListApplications",
})) as any;

export type ListAssetModelCompositeModelsError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of composite models associated with the asset model
 */
export const listAssetModelCompositeModels: API.PaginatedOperationMethod<
  ListAssetModelCompositeModelsRequest & RegionInput,
  ListAssetModelCompositeModelsResponse,
  ListAssetModelCompositeModelsError,
  Credentials | HttpClient.HttpClient,
  AssetModelCompositeModelSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(128, __c8, 0) as any as S.Schema<ListAssetModelCompositeModelsRequest>,
  output: __S(129, __c8, 1) as any as S.Schema<ListAssetModelCompositeModelsResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssetModelCompositeModels",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "assetModelCompositeModelSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssetModelCompositeModels",
})) as any;

export type ListAssetModelPropertiesError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of properties associated with an asset model.
 * If you update properties associated with the model before you finish listing all the properties,
 * you need to start all over again.
 */
export const listAssetModelProperties: API.PaginatedOperationMethod<
  ListAssetModelPropertiesRequest & RegionInput,
  ListAssetModelPropertiesResponse,
  ListAssetModelPropertiesError,
  Credentials | HttpClient.HttpClient,
  AssetModelPropertySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(144, __c9, 0) as any as S.Schema<ListAssetModelPropertiesRequest>,
  output: __S(149, __c9, 5) as any as S.Schema<ListAssetModelPropertiesResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssetModelProperties",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "assetModelPropertySummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssetModelProperties",
})) as any;

export type ListAssetModelsError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of summaries of all asset models.
 */
export const listAssetModels: API.PaginatedOperationMethod<
  ListAssetModelsRequest & RegionInput,
  ListAssetModelsResponse,
  ListAssetModelsError,
  Credentials | HttpClient.HttpClient,
  AssetModelSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(160, __c10, 0) as any as S.Schema<ListAssetModelsRequest>,
  output: __S(163, __c10, 3) as any as S.Schema<ListAssetModelsResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssetModels",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "assetModelSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssetModels",
})) as any;

export type ListAssetPropertiesError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of properties associated with an asset.
 * If you update properties associated with the model before you finish listing all the properties,
 * you need to start all over again.
 */
export const listAssetProperties: API.PaginatedOperationMethod<
  ListAssetPropertiesRequest & RegionInput,
  ListAssetPropertiesResponse,
  ListAssetPropertiesError,
  Credentials | HttpClient.HttpClient,
  AssetPropertySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(176, __c11, 0) as any as S.Schema<ListAssetPropertiesRequest>,
  output: __S(179, __c11, 3) as any as S.Schema<ListAssetPropertiesResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssetProperties",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "assetPropertySummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssetProperties",
})) as any;

export type ListAssetRelationshipsError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of asset relationships for an asset. You can use this operation
 * to identify an asset's root asset and all associated assets between that asset and its
 * root.
 */
export const listAssetRelationships: API.PaginatedOperationMethod<
  ListAssetRelationshipsRequest & RegionInput,
  ListAssetRelationshipsResponse,
  ListAssetRelationshipsError,
  Credentials | HttpClient.HttpClient,
  AssetRelationshipSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(192, __c12, 0) as any as S.Schema<ListAssetRelationshipsRequest>,
  output: __S(196, __c12, 4) as any as S.Schema<ListAssetRelationshipsResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssetRelationships",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "assetRelationshipSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssetRelationships",
})) as any;

export type ListAssetsError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of asset summaries.
 *
 * You can use this operation to do the following:
 *
 * - List assets based on a specific asset model.
 *
 * - List top-level assets.
 *
 * You can't use this operation to list all assets. To retrieve summaries for all of your
 * assets, use ListAssetModels to get all of your asset model IDs. Then, use ListAssets to get all
 * assets for each asset model.
 */
export const listAssets: API.PaginatedOperationMethod<
  ListAssetsRequest & RegionInput,
  ListAssetsResponse,
  ListAssetsError,
  Credentials | HttpClient.HttpClient,
  AssetSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(208, __c13, 0) as any as S.Schema<ListAssetsRequest>,
  output: __S(226, __c14, 2) as any as S.Schema<ListAssetsResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssets",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "assetSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssets",
})) as any;

export type ListAssociatedAssetsError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of associated assets.
 *
 * You can use this operation to do the following:
 *
 * - `CHILD` - List all child assets associated to the asset.
 *
 * - `PARENT` - List the asset's parent asset.
 */
export const listAssociatedAssets: API.PaginatedOperationMethod<
  ListAssociatedAssetsRequest & RegionInput,
  ListAssociatedAssetsResponse,
  ListAssociatedAssetsError,
  Credentials | HttpClient.HttpClient,
  AssociatedAssetsSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(240, __c15, 0) as any as S.Schema<ListAssociatedAssetsRequest>,
  output: __S(226, __c14, 2) as any as S.Schema<ListAssociatedAssetsResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssociatedAssets",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "assetSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssociatedAssets",
})) as any;

export type ListBulkImportJobsError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of bulk import job requests. For more information, see List bulk
 * import jobs (CLI) in the *IoT SiteWise User Guide*.
 */
export const listBulkImportJobs: API.PaginatedOperationMethod<
  ListBulkImportJobsRequest & RegionInput,
  ListBulkImportJobsResponse,
  ListBulkImportJobsError,
  Credentials | HttpClient.HttpClient,
  JobSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(256, __c16, 0) as any as S.Schema<ListBulkImportJobsRequest>,
  output: __S(259, __c16, 3) as any as S.Schema<ListBulkImportJobsResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListBulkImportJobs",
  endpointHostPrefix: "data.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "jobSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListBulkImportJobs",
})) as any;

export type ListCompositionRelationshipsError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of composition relationships for an asset model of type
 * `COMPONENT_MODEL`.
 */
export const listCompositionRelationships: API.PaginatedOperationMethod<
  ListCompositionRelationshipsRequest & RegionInput,
  ListCompositionRelationshipsResponse,
  ListCompositionRelationshipsError,
  Credentials | HttpClient.HttpClient,
  CompositionRelationshipSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(272, __c17, 0) as any as S.Schema<ListCompositionRelationshipsRequest>,
  output: __S(275, __c17, 3) as any as S.Schema<ListCompositionRelationshipsResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCompositionRelationships",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "compositionRelationshipSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCompositionRelationships",
})) as any;

export type ListComputationModelDataBindingUsagesError =
  | InternalFailureException
  | InvalidRequestException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists all data binding usages for computation models. This allows to identify where
 * specific data bindings are being utilized across the computation models. This track
 * dependencies between data sources and computation models.
 */
export const listComputationModelDataBindingUsages: API.PaginatedOperationMethod<
  ListComputationModelDataBindingUsagesRequest & RegionInput,
  ListComputationModelDataBindingUsagesResponse,
  ListComputationModelDataBindingUsagesError,
  Credentials | HttpClient.HttpClient,
  ComputationModelDataBindingUsageSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(290, __c18, 2) as any as S.Schema<ListComputationModelDataBindingUsagesRequest>,
  output: __S(295, __c18, 7) as any as S.Schema<ListComputationModelDataBindingUsagesResponse>,
  errors: [InternalFailureException, InvalidRequestException, ThrottlingException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListComputationModelDataBindingUsages",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "dataBindingUsageSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListComputationModelDataBindingUsages",
})) as any;

export type ListComputationModelResolveToResourcesError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists all distinct resources that are resolved from the executed actions of the
 * computation model.
 */
export const listComputationModelResolveToResources: API.PaginatedOperationMethod<
  ListComputationModelResolveToResourcesRequest & RegionInput,
  ListComputationModelResolveToResourcesResponse,
  ListComputationModelResolveToResourcesError,
  Credentials | HttpClient.HttpClient,
  ComputationModelResolveToResourceSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(304, __c19, 0) as any as S.Schema<ListComputationModelResolveToResourcesRequest>,
  output: __S(307, __c19, 3) as any as S.Schema<ListComputationModelResolveToResourcesResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListComputationModelResolveToResources",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "computationModelResolveToResourceSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListComputationModelResolveToResources",
})) as any;

export type ListComputationModelsError =
  | InternalFailureException
  | InvalidRequestException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of summaries of all computation models.
 */
export const listComputationModels: API.PaginatedOperationMethod<
  ListComputationModelsRequest & RegionInput,
  ListComputationModelsResponse,
  ListComputationModelsError,
  Credentials | HttpClient.HttpClient,
  ComputationModelSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(320, __c20, 0) as any as S.Schema<ListComputationModelsRequest>,
  output: __S(323, __c20, 3) as any as S.Schema<ListComputationModelsResponse>,
  errors: [InternalFailureException, InvalidRequestException, ThrottlingException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListComputationModels",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "computationModelSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListComputationModels",
})) as any;

export type ListDashboardsError =
  | InternalFailureException
  | InvalidRequestException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of dashboards for an IoT SiteWise Monitor project.
 */
export const listDashboards: API.PaginatedOperationMethod<
  ListDashboardsRequest & RegionInput,
  ListDashboardsResponse,
  ListDashboardsError,
  Credentials | HttpClient.HttpClient,
  DashboardSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(336, __c21, 0) as any as S.Schema<ListDashboardsRequest>,
  output: __S(337, __c21, 1) as any as S.Schema<ListDashboardsResponse>,
  errors: [InternalFailureException, InvalidRequestException, ThrottlingException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDashboards",
  endpointHostPrefix: "monitor.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "dashboardSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDashboards",
})) as any;

export type ListDatasetDataSegmentRelationshipsError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of data segment relationships for a session dataset. Use this
 * operation to find the curated datasets that reference data segments of the specified session
 * dataset. Use the `nextToken` parameter to retrieve additional results.
 */
export const listDatasetDataSegmentRelationships: API.PaginatedOperationMethod<
  ListDatasetDataSegmentRelationshipsRequest & RegionInput,
  ListDatasetDataSegmentRelationshipsResponse,
  ListDatasetDataSegmentRelationshipsError,
  Credentials | HttpClient.HttpClient,
  DataSegmentRelationshipSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(368, __c23, 0) as any as S.Schema<ListDatasetDataSegmentRelationshipsRequest>,
  output: __S(371, __c23, 3) as any as S.Schema<ListDatasetDataSegmentRelationshipsResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDatasetDataSegmentRelationships",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "dataSegmentRelationshipSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDatasetDataSegmentRelationships",
})) as any;

export type ListDatasetDataSegmentsError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of data segments associated with a dataset. Use the `nextToken` parameter to retrieve additional results.
 */
export const listDatasetDataSegments: API.PaginatedOperationMethod<
  ListDatasetDataSegmentsRequest & RegionInput,
  ListDatasetDataSegmentsResponse,
  ListDatasetDataSegmentsError,
  Credentials | HttpClient.HttpClient,
  DataSegmentSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(384, __c24, 0) as any as S.Schema<ListDatasetDataSegmentsRequest>,
  output: __S(387, __c24, 3) as any as S.Schema<ListDatasetDataSegmentsResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDatasetDataSegments",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "dataSegments",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDatasetDataSegments",
})) as any;

export type ListDatasetExportJobsError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of dataset export jobs for a workspace.
 */
export const listDatasetExportJobs: API.PaginatedOperationMethod<
  ListDatasetExportJobsRequest & RegionInput,
  ListDatasetExportJobsResponse,
  ListDatasetExportJobsError,
  Credentials | HttpClient.HttpClient,
  ExportJobSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(400, __c25, 0) as any as S.Schema<ListDatasetExportJobsRequest>,
  output: __S(403, __c25, 3) as any as S.Schema<ListDatasetExportJobsResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDatasetExportJobs",
  endpointHostPrefix: "data.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "jobs",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDatasetExportJobs",
})) as any;

export type ListDatasetsError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of datasets for a specific target resource.
 */
export const listDatasets: API.PaginatedOperationMethod<
  ListDatasetsRequest & RegionInput,
  ListDatasetsResponse,
  ListDatasetsError,
  Credentials | HttpClient.HttpClient,
  DatasetSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(416, __c26, 0) as any as S.Schema<ListDatasetsRequest>,
  output: __S(419, __c26, 3) as any as S.Schema<ListDatasetsResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDatasets",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "datasetSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDatasets",
})) as any;

export type ListEnrichmentJobsError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists enrichment jobs within a workspace with optional filtering and pagination. Results are ordered
 * by createdAt timestamp descending (newest first).
 *
 * Filtering
 *
 * Combine filters to narrow results:
 *
 * - datasetId: Filter by dataset
 *
 * - propertyAlias OR timeSeriesId: Filter by time series (specify one, not both)
 *
 * - status: Filter by job status (e.g., RUNNING to find active jobs)
 *
 * - jobType: Filter by enrichment type (currently only EVENT_DETECTION)
 *
 * - startDate and endDate: Filter by job creation time range
 *
 * Important Constraints
 *
 * - You must specify either propertyAlias OR timeSeriesId, but not both
 *
 * - Attempting to specify both results in an InvalidRequestException
 *
 * - Date filters use ISO 8601 format
 *
 * - startDate is exclusive, endDate is inclusive
 *
 * Pagination
 *
 * The operation returns up to maxResults jobs per page (default 50). If more results exist, the
 * response includes a nextToken. Submit this token in a subsequent request to retrieve the next page.
 *
 * Common Use Cases
 *
 * - Find all running jobs: Filter by status=RUNNING
 *
 * - List recent jobs for a dataset: Filter by datasetId with optional date range
 *
 * - Monitor jobs for a specific sensor: Filter by propertyAlias or timeSeriesId
 *
 * - Track all event detection jobs: Filter by jobType=EVENT_DETECTION
 *
 * Performance
 *
 * Performance is optimal when filtering by supported fields (datasetId, propertyAlias, timeSeriesId, status, jobType).
 */
export const listEnrichmentJobs: API.PaginatedOperationMethod<
  ListEnrichmentJobsRequest & RegionInput,
  ListEnrichmentJobsResponse,
  ListEnrichmentJobsError,
  Credentials | HttpClient.HttpClient,
  EnrichmentJobSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(432, __c27, 0) as any as S.Schema<ListEnrichmentJobsRequest>,
  output: __S(435, __c27, 3) as any as S.Schema<ListEnrichmentJobsResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListEnrichmentJobs",
  endpointHostPrefix: "data.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "jobs",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListEnrichmentJobs",
})) as any;

export type ListExecutionsError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of summaries of all executions.
 */
export const listExecutions: API.PaginatedOperationMethod<
  ListExecutionsRequest & RegionInput,
  ListExecutionsResponse,
  ListExecutionsError,
  Credentials | HttpClient.HttpClient,
  ExecutionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(448, __c28, 0) as any as S.Schema<ListExecutionsRequest>,
  output: __S(451, __c28, 3) as any as S.Schema<ListExecutionsResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListExecutions",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "executionSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListExecutions",
})) as any;

export type ListGatewaysError =
  | InternalFailureException
  | InvalidRequestException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of gateways.
 */
export const listGateways: API.PaginatedOperationMethod<
  ListGatewaysRequest & RegionInput,
  ListGatewaysResponse,
  ListGatewaysError,
  Credentials | HttpClient.HttpClient,
  GatewaySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(464, __c29, 0) as any as S.Schema<ListGatewaysRequest>,
  output: __S(467, __c29, 3) as any as S.Schema<ListGatewaysResponse>,
  errors: [InternalFailureException, InvalidRequestException, ThrottlingException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListGateways",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "gatewaySummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGateways",
})) as any;

export type ListInterfaceRelationshipsError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of asset models that have a specific interface asset model
 * applied to them.
 */
export const listInterfaceRelationships: API.PaginatedOperationMethod<
  ListInterfaceRelationshipsRequest & RegionInput,
  ListInterfaceRelationshipsResponse,
  ListInterfaceRelationshipsError,
  Credentials | HttpClient.HttpClient,
  InterfaceRelationshipSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(480, __c30, 0) as any as S.Schema<ListInterfaceRelationshipsRequest>,
  output: __S(481, __c30, 1) as any as S.Schema<ListInterfaceRelationshipsResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListInterfaceRelationships",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "interfaceRelationshipSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListInterfaceRelationships",
})) as any;

export type ListPipelineExecutionsError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists pipeline executions for a specific pipeline in a workspace.
 * Supports filtering by state and time range. State can be combined with either
 * startTime or endTime filters. Time range filters are grouped: use startTime filters
 * (startTimeAfter, startTimeBefore) or endTime filters (endTimeAfter, endTimeBefore),
 * but not both. Combining startTime and endTime filters returns an InvalidRequestException.
 * Note: endTime filters only return executions in terminal states, as in-progress
 * executions have no endTime.
 */
export const listPipelineExecutions: API.PaginatedOperationMethod<
  ListPipelineExecutionsRequest & RegionInput,
  ListPipelineExecutionsResponse,
  ListPipelineExecutionsError,
  Credentials | HttpClient.HttpClient,
  PipelineExecutionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(496, __c31, 0) as any as S.Schema<ListPipelineExecutionsRequest>,
  output: __S(499, __c31, 3) as any as S.Schema<ListPipelineExecutionsResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPipelineExecutions",
  endpointHostPrefix: "data.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "pipelineExecutionSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPipelineExecutions",
})) as any;

export type ListPipelinesError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists pipelines in a workspace. To get complete details about a pipeline, use DescribePipeline.
 */
export const listPipelines: API.PaginatedOperationMethod<
  ListPipelinesRequest & RegionInput,
  ListPipelinesResponse,
  ListPipelinesError,
  Credentials | HttpClient.HttpClient,
  PipelineSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(512, __c32, 0) as any as S.Schema<ListPipelinesRequest>,
  output: __S(515, __c32, 3) as any as S.Schema<ListPipelinesResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPipelines",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "pipelineSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPipelines",
})) as any;

export type ListPortalsError =
  | InternalFailureException
  | InvalidRequestException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of IoT SiteWise Monitor portals.
 */
export const listPortals: API.PaginatedOperationMethod<
  ListPortalsRequest & RegionInput,
  ListPortalsResponse,
  ListPortalsError,
  Credentials | HttpClient.HttpClient,
  PortalSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(528, __c33, 0) as any as S.Schema<ListPortalsRequest>,
  output: __S(531, __c33, 3) as any as S.Schema<ListPortalsResponse>,
  errors: [InternalFailureException, InvalidRequestException, ThrottlingException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPortals",
  endpointHostPrefix: "monitor.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "portalSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPortals",
})) as any;

export type ListProjectAssetsError =
  | InternalFailureException
  | InvalidRequestException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of assets associated with an IoT SiteWise Monitor project.
 */
export const listProjectAssets: API.PaginatedOperationMethod<
  ListProjectAssetsRequest & RegionInput,
  ListProjectAssetsResponse,
  ListProjectAssetsError,
  Credentials | HttpClient.HttpClient,
  ID
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(544, __c34, 0) as any as S.Schema<ListProjectAssetsRequest>,
  output: __S(545, __c34, 1) as any as S.Schema<ListProjectAssetsResponse>,
  errors: [InternalFailureException, InvalidRequestException, ThrottlingException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListProjectAssets",
  endpointHostPrefix: "monitor.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "assetIds",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListProjectAssets",
})) as any;

export type ListProjectsError =
  | InternalFailureException
  | InvalidRequestException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of projects for an IoT SiteWise Monitor portal.
 */
export const listProjects: API.PaginatedOperationMethod<
  ListProjectsRequest & RegionInput,
  ListProjectsResponse,
  ListProjectsError,
  Credentials | HttpClient.HttpClient,
  ProjectSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(560, __c35, 0) as any as S.Schema<ListProjectsRequest>,
  output: __S(561, __c35, 1) as any as S.Schema<ListProjectsResponse>,
  errors: [InternalFailureException, InvalidRequestException, ThrottlingException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListProjects",
  endpointHostPrefix: "monitor.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "projectSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListProjects",
})) as any;

export type ListQueriesError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of queries for a workspace.
 */
export const listQueries: API.PaginatedOperationMethod<
  ListQueriesRequest & RegionInput,
  ListQueriesResponse,
  ListQueriesError,
  Credentials | HttpClient.HttpClient,
  QuerySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(576, __c36, 0) as any as S.Schema<ListQueriesRequest>,
  output: __S(579, __c36, 3) as any as S.Schema<ListQueriesResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListQueries",
  endpointHostPrefix: "data.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "queries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListQueries",
})) as any;

export type ListSearchesError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists the searches in a workspace, most recently started first. Results can be narrowed with
 * optional filters (status, search type, group, and started-at time range) and are paginated: when
 * `nextToken` is present, pass it on a subsequent call to retrieve the next page.
 */
export const listSearches: API.PaginatedOperationMethod<
  ListSearchesRequest & RegionInput,
  ListSearchesResponse,
  ListSearchesError,
  Credentials | HttpClient.HttpClient,
  SearchSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(593, __c37, 1) as any as S.Schema<ListSearchesRequest>,
  output: __S(595, __c37, 3) as any as S.Schema<ListSearchesResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSearches",
  endpointHostPrefix: "data.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "searchSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSearches",
})) as any;

export type ListTagsForResourceError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | CommonErrors;
/**
 * Retrieves the list of tags for an IoT SiteWise resource.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c38, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(609, __c38, 1) as any as S.Schema<ListTagsForResourceResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type ListTasksError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists tasks in a workspace. To get complete details about a task, use DescribeTask.
 */
export const listTasks: API.PaginatedOperationMethod<
  ListTasksRequest & RegionInput,
  ListTasksResponse,
  ListTasksError,
  Credentials | HttpClient.HttpClient,
  TaskSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(624, __c39, 0) as any as S.Schema<ListTasksRequest>,
  output: __S(627, __c39, 3) as any as S.Schema<ListTasksResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTasks",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "taskSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTasks",
})) as any;

export type ListTimeSeriesError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of time series (data streams).
 */
export const listTimeSeries: API.PaginatedOperationMethod<
  ListTimeSeriesRequest & RegionInput,
  ListTimeSeriesResponse,
  ListTimeSeriesError,
  Credentials | HttpClient.HttpClient,
  TimeSeriesSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(640, __c40, 0) as any as S.Schema<ListTimeSeriesRequest>,
  output: __S(643, __c40, 3) as any as S.Schema<ListTimeSeriesResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTimeSeries",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "TimeSeriesSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTimeSeries",
})) as any;

export type ListWorkspacesError =
  | AccessDeniedException
  | InternalFailureException
  | InvalidRequestException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a paginated list of workspaces. Use the `nextToken` parameter to retrieve additional results.
 */
export const listWorkspaces: API.PaginatedOperationMethod<
  ListWorkspacesRequest & RegionInput,
  ListWorkspacesResponse,
  ListWorkspacesError,
  Credentials | HttpClient.HttpClient,
  WorkspaceSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(656, __c41, 0) as any as S.Schema<ListWorkspacesRequest>,
  output: __S(659, __c41, 3) as any as S.Schema<ListWorkspacesResponse>,
  errors: [
    AccessDeniedException,
    InternalFailureException,
    InvalidRequestException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListWorkspaces",
  endpointHostPrefix: "api.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "workspaceSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListWorkspaces",
})) as any;

export type PutAssetModelInterfaceRelationshipError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Creates or updates an interface relationship between an asset model and an interface asset
 * model. This operation applies an interface to an asset model.
 */
export const putAssetModelInterfaceRelationship: API.OperationMethod<
  PutAssetModelInterfaceRelationshipRequest & RegionInput,
  PutAssetModelInterfaceRelationshipResponse,
  PutAssetModelInterfaceRelationshipError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(705, __c44, 1) as any as S.Schema<PutAssetModelInterfaceRelationshipRequest>,
  output: __S(2432, __c152, 0) as any as S.Schema<PutAssetModelInterfaceRelationshipResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutAssetModelInterfaceRelationship",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "PutAssetModelInterfaceRelationship",
}));

export type PutDefaultEncryptionConfigurationError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Sets the default encryption configuration for the Amazon Web Services account. For more information, see
 * Key management in
 * the *IoT SiteWise User Guide*.
 */
export const putDefaultEncryptionConfiguration: API.OperationMethod<
  PutDefaultEncryptionConfigurationRequest & RegionInput,
  PutDefaultEncryptionConfigurationResponse,
  PutDefaultEncryptionConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(720, __c45, 0) as any as S.Schema<PutDefaultEncryptionConfigurationRequest>,
  output: __S(3168, __c198, 0) as any as S.Schema<PutDefaultEncryptionConfigurationResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutDefaultEncryptionConfiguration",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "PutDefaultEncryptionConfiguration",
}));

export type PutLoggingOptionsError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Sets logging options for IoT SiteWise.
 */
export const putLoggingOptions: API.OperationMethod<
  PutLoggingOptionsRequest & RegionInput,
  PutLoggingOptionsResponse,
  PutLoggingOptionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(736, __c46, 0) as any as S.Schema<PutLoggingOptionsRequest>,
  output: __S(688, __c43, 0) as any as S.Schema<PutLoggingOptionsResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutLoggingOptions",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "PutLoggingOptions",
}));

export type PutStorageConfigurationError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceAlreadyExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Configures storage settings for IoT SiteWise.
 */
export const putStorageConfiguration: API.OperationMethod<
  PutStorageConfigurationRequest & RegionInput,
  PutStorageConfigurationResponse,
  PutStorageConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(752, __c47, 0) as any as S.Schema<PutStorageConfigurationRequest>,
  output: __S(753, __c47, 1) as any as S.Schema<PutStorageConfigurationResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceAlreadyExistsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutStorageConfiguration",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "PutStorageConfiguration",
}));

export type RedrivePipelineExecutionError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Re-runs the failed compute nodes of a pipeline execution in place, on the same pipeline
 * execution. Compute nodes that succeeded are not re-run, and compute nodes that were blocked
 * by a failure run after their parents succeed. The execution keeps its inputs.
 *
 * When computeNodeNames is omitted, every compute node that is FAILED at the time of the call
 * is re-run. When computeNodeNames is provided, only the named compute nodes are re-run. In both
 * cases the pipeline execution can be FAILED or RUNNING.
 *
 * A FAILED pipeline execution can be re-driven only while its retained artifacts have not expired or
 * been deleted. Calling it on an execution in any state other than FAILED or RUNNING returns a
 * conflict error. Calling it on a FAILED execution whose retained artifacts have expired,
 * are being deleted or have been deleted returns a conflict error. Calling it when no compute node is
 * FAILED, or when a named compute node is not FAILED (for example, because it is already being re-run),
 * returns a conflict error. This operation is asynchronous; use DescribePipelineExecution to see the
 * execution status.
 */
export const redrivePipelineExecution: API.OperationMethod<
  RedrivePipelineExecutionRequest & RegionInput,
  RedrivePipelineExecutionResponse,
  RedrivePipelineExecutionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(768, __c48, 0) as any as S.Schema<RedrivePipelineExecutionRequest>,
  output: __S(769, __c48, 1) as any as S.Schema<RedrivePipelineExecutionResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RedrivePipelineExecution",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "RedrivePipelineExecution",
}));

export type StartPipelineExecutionError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Starts execution of a pipeline in the specified workspace. Each compute node runs
 * according to the DAG dependency order defined in the pipeline. Nodes without
 * dependencies start immediately, while dependent nodes wait for all upstream nodes
 * to complete successfully.
 *
 * You can provide runtime environment variable overrides that take the highest priority
 * in the environment variable hierarchy, without modifying the pipeline definition.
 */
export const startPipelineExecution: API.OperationMethod<
  StartPipelineExecutionRequest & RegionInput,
  StartPipelineExecutionResponse,
  StartPipelineExecutionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(784, __c49, 0) as any as S.Schema<StartPipelineExecutionRequest>,
  output: __S(785, __c49, 1) as any as S.Schema<StartPipelineExecutionResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartPipelineExecution",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "StartPipelineExecution",
}));

export type StartQueryError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Starts an asynchronous SQL query against workspace telemetry, annotations, data segment, and dataset data.
 */
export const startQuery: API.OperationMethod<
  StartQueryRequest & RegionInput,
  StartQueryResponse,
  StartQueryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c50, 0) as any as S.Schema<StartQueryRequest>,
  output: __S(1504, __c94, 0) as any as S.Schema<StartQueryResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartQuery",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "StartQuery",
}));

export type StartSearchError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Starts an asynchronous search over the data in a workspace. The search runs in the background;
 * the response returns immediately with a `searchId` and an initial status of `QUEUED`. Use
 * `DescribeSearch` to poll for completion and `GetSearchResults` to retrieve the results once the
 * search reaches `SUCCEEDED`. The request is idempotent on `clientToken`: repeating a call with the
 * same token returns the original search instead of starting a new one.
 */
export const startSearch: API.OperationMethod<
  StartSearchRequest & RegionInput,
  StartSearchResponse,
  StartSearchError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(818, __c51, 2) as any as S.Schema<StartSearchRequest>,
  output: __S(819, __c51, 3) as any as S.Schema<StartSearchResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartSearch",
  endpointHostPrefix: "data.",
  telemetry: TELEMETRY,
  span: "StartSearch",
}));

export type TagResourceError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | TooManyTagsException
  | UnauthorizedException
  | CommonErrors;
/**
 * Adds tags to an IoT SiteWise resource. If a tag already exists for the resource, this operation
 * updates the tag's value.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(832, __c52, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(688, __c43, 0) as any as S.Schema<TagResourceResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
    TooManyTagsException,
    UnauthorizedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagResource",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type UntagResourceError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | CommonErrors;
/**
 * Removes a tag from an IoT SiteWise resource.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(848, __c53, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(688, __c43, 0) as any as S.Schema<UntagResourceResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateAccessPolicyError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * The IoT SiteWise Monitor feature will no longer be open to new
 * customers starting November 7, 2025. If you would like to use the IoT SiteWise Monitor feature, sign up prior to that date. Existing customers can
 * continue to use the service as normal. For more information, see
 * IoT SiteWise Monitor availability change.
 *
 * Updates an existing access policy that specifies an identity's access to an IoT SiteWise Monitor
 * portal or project resource.
 */
export const updateAccessPolicy: API.OperationMethod<
  UpdateAccessPolicyRequest & RegionInput,
  UpdateAccessPolicyResponse,
  UpdateAccessPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(880, __c55, 0) as any as S.Schema<UpdateAccessPolicyRequest>,
  output: __S(688, __c43, 0) as any as S.Schema<UpdateAccessPolicyResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAccessPolicy",
  endpointHostPrefix: "monitor.",
  telemetry: TELEMETRY,
  span: "UpdateAccessPolicy",
}));

export type UpdateAssetError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceAlreadyExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Updates an asset's name. For more information, see Updating assets and models in the
 * *IoT SiteWise User Guide*.
 */
export const updateAsset: API.OperationMethod<
  UpdateAssetRequest & RegionInput,
  UpdateAssetResponse,
  UpdateAssetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(896, __c56, 0) as any as S.Schema<UpdateAssetRequest>,
  output: __S(2352, __c147, 0) as any as S.Schema<UpdateAssetResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceAlreadyExistsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAsset",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "UpdateAsset",
}));

export type UpdateAssetModelError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | PreconditionFailedException
  | ResourceAlreadyExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Updates an asset model and all of the assets that were created from the model. Each asset
 * created from the model inherits the updated asset model's property and hierarchy definitions.
 * For more information, see Updating assets and models in the
 * *IoT SiteWise User Guide*.
 *
 * If you remove a property from an asset model, IoT SiteWise deletes all previous data for that
 * property. You can't change the type or data type of an existing property.
 *
 * To replace an existing asset model property with a new one with the same
 * `name`, do the following:
 *
 * - Submit an `UpdateAssetModel` request with the entire existing property
 * removed.
 *
 * - Submit a second `UpdateAssetModel` request that includes the new
 * property. The new asset property will have the same `name` as the previous
 * one and IoT SiteWise will generate a new unique `id`.
 */
export const updateAssetModel: API.OperationMethod<
  UpdateAssetModelRequest & RegionInput,
  UpdateAssetModelResponse,
  UpdateAssetModelError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(912, __c57, 0) as any as S.Schema<UpdateAssetModelRequest>,
  output: __S(2384, __c149, 0) as any as S.Schema<UpdateAssetModelResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    PreconditionFailedException,
    ResourceAlreadyExistsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAssetModel",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "UpdateAssetModel",
}));

export type UpdateAssetModelCompositeModelError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | PreconditionFailedException
  | ResourceAlreadyExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Updates a composite model and all of the assets that were created from the model. Each
 * asset created from the model inherits the updated asset model's property and hierarchy
 * definitions. For more information, see Updating assets and models in the
 * *IoT SiteWise User Guide*.
 *
 * If you remove a property from a composite asset model, IoT SiteWise deletes all previous data
 * for that property. You can't change the type or data type of an existing property.
 *
 * To replace an existing composite asset model property with a new one with the same
 * `name`, do the following:
 *
 * - Submit an `UpdateAssetModelCompositeModel` request with the entire
 * existing property removed.
 *
 * - Submit a second `UpdateAssetModelCompositeModel` request that includes
 * the new property. The new asset property will have the same `name` as the
 * previous one and IoT SiteWise will generate a new unique `id`.
 */
export const updateAssetModelCompositeModel: API.OperationMethod<
  UpdateAssetModelCompositeModelRequest & RegionInput,
  UpdateAssetModelCompositeModelResponse,
  UpdateAssetModelCompositeModelError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(928, __c58, 0) as any as S.Schema<UpdateAssetModelCompositeModelRequest>,
  output: __S(929, __c58, 1) as any as S.Schema<UpdateAssetModelCompositeModelResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    PreconditionFailedException,
    ResourceAlreadyExistsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAssetModelCompositeModel",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "UpdateAssetModelCompositeModel",
}));

export type UpdateAssetPropertyError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Updates an asset property's alias and notification state.
 *
 * This operation overwrites the property's existing alias and notification state. To keep
 * your existing property's alias or notification state, you must include the existing values
 * in the UpdateAssetProperty request. For more information, see DescribeAssetProperty.
 */
export const updateAssetProperty: API.OperationMethod<
  UpdateAssetPropertyRequest & RegionInput,
  UpdateAssetPropertyResponse,
  UpdateAssetPropertyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(944, __c59, 0) as any as S.Schema<UpdateAssetPropertyRequest>,
  output: __S(688, __c43, 0) as any as S.Schema<UpdateAssetPropertyResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAssetProperty",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "UpdateAssetProperty",
}));

export type UpdateComputationModelError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceAlreadyExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Updates the computation model.
 */
export const updateComputationModel: API.OperationMethod<
  UpdateComputationModelRequest & RegionInput,
  UpdateComputationModelResponse,
  UpdateComputationModelError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(960, __c60, 0) as any as S.Schema<UpdateComputationModelRequest>,
  output: __S(2464, __c154, 0) as any as S.Schema<UpdateComputationModelResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceAlreadyExistsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateComputationModel",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "UpdateComputationModel",
}));

export type UpdateDashboardError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * The IoT SiteWise Monitor feature will no longer be open to new
 * customers starting November 7, 2025. If you would like to use the IoT SiteWise Monitor feature, sign up prior to that date. Existing customers can
 * continue to use the service as normal. For more information, see
 * IoT SiteWise Monitor availability change.
 *
 * Updates an IoT SiteWise Monitor dashboard.
 */
export const updateDashboard: API.OperationMethod<
  UpdateDashboardRequest & RegionInput,
  UpdateDashboardResponse,
  UpdateDashboardError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(976, __c61, 0) as any as S.Schema<UpdateDashboardRequest>,
  output: __S(688, __c43, 0) as any as S.Schema<UpdateDashboardResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateDashboard",
  endpointHostPrefix: "monitor.",
  telemetry: TELEMETRY,
  span: "UpdateDashboard",
}));

export type UpdateDatasetError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceAlreadyExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Updates a dataset.
 */
export const updateDataset: API.OperationMethod<
  UpdateDatasetRequest & RegionInput,
  UpdateDatasetResponse,
  UpdateDatasetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(992, __c62, 0) as any as S.Schema<UpdateDatasetRequest>,
  output: __S(993, __c62, 1) as any as S.Schema<UpdateDatasetResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceAlreadyExistsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateDataset",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "UpdateDataset",
}));

export type UpdateGatewayError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Updates a gateway's name.
 */
export const updateGateway: API.OperationMethod<
  UpdateGatewayRequest & RegionInput,
  UpdateGatewayResponse,
  UpdateGatewayError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1008, __c63, 0) as any as S.Schema<UpdateGatewayRequest>,
  output: __S(688, __c43, 0) as any as S.Schema<UpdateGatewayResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateGateway",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "UpdateGateway",
}));

export type UpdateGatewayCapabilityConfigurationError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Updates a gateway capability configuration or defines a new capability configuration. Each gateway capability defines data sources for a gateway.
 *
 * Important workflow notes:
 *
 * Each gateway capability defines data sources for a gateway. This is the namespace of the gateway capability.
 *
 * . The namespace follows the format `service:capability:version`, where:
 *
 * - `service` - The service providing the capability, or `iotsitewise`.
 *
 * - `capability` - The specific capability type. Options include: `opcuacollector` for the OPC UA data source collector, or `publisher` for data publisher capability.
 *
 * - `version` - The version number of the capability. Option include `2` for Classic streams, V2 gateways, and `3` for MQTT-enabled, V3 gateways.
 *
 * After updating a capability configuration, the sync status becomes `OUT_OF_SYNC` until the gateway processes the configuration.Use `DescribeGatewayCapabilityConfiguration` to check the sync status and verify the configuration was applied.
 *
 * A gateway can have multiple capability configurations with different namespaces.
 */
export const updateGatewayCapabilityConfiguration: API.OperationMethod<
  UpdateGatewayCapabilityConfigurationRequest & RegionInput,
  UpdateGatewayCapabilityConfigurationResponse,
  UpdateGatewayCapabilityConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1024, __c64, 0) as any as S.Schema<UpdateGatewayCapabilityConfigurationRequest>,
  output: __S(3248, __c203, 0) as any as S.Schema<UpdateGatewayCapabilityConfigurationResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateGatewayCapabilityConfiguration",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "UpdateGatewayCapabilityConfiguration",
}));

export type UpdatePipelineError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Updates an existing pipeline in the specified workspace. Only the fields
 * provided in the request are updated; fields not included in the request are preserved
 * unchanged. You can update the pipeline description, environment variables, and the
 * list of compute nodes independently.
 */
export const updatePipeline: API.OperationMethod<
  UpdatePipelineRequest & RegionInput,
  UpdatePipelineResponse,
  UpdatePipelineError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1088, __c68, 0) as any as S.Schema<UpdatePipelineRequest>,
  output: __S(1104, __c69, 0) as any as S.Schema<UpdatePipelineResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdatePipeline",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "UpdatePipeline",
}));

export type UpdatePortalError =
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * The IoT SiteWise Monitor feature will no longer be open to new
 * customers starting November 7, 2025. If you would like to use the IoT SiteWise Monitor feature, sign up prior to that date. Existing customers can
 * continue to use the service as normal. For more information, see
 * IoT SiteWise Monitor availability change.
 *
 * Updates an IoT SiteWise Monitor portal.
 */
export const updatePortal: API.OperationMethod<
  UpdatePortalRequest & RegionInput,
  UpdatePortalResponse,
  UpdatePortalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1121, __c70, 1) as any as S.Schema<UpdatePortalRequest>,
  output: __S(2592, __c162, 0) as any as S.Schema<UpdatePortalResponse>,
  errors: [
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdatePortal",
  endpointHostPrefix: "monitor.",
  telemetry: TELEMETRY,
  span: "UpdatePortal",
}));

export type UpdateProjectError =
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * The IoT SiteWise Monitor feature will no longer be open to new
 * customers starting November 7, 2025. If you would like to use the IoT SiteWise Monitor feature, sign up prior to that date. Existing customers can
 * continue to use the service as normal. For more information, see
 * IoT SiteWise Monitor availability change.
 *
 * Updates an IoT SiteWise Monitor project.
 */
export const updateProject: API.OperationMethod<
  UpdateProjectRequest & RegionInput,
  UpdateProjectResponse,
  UpdateProjectError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1136, __c71, 0) as any as S.Schema<UpdateProjectRequest>,
  output: __S(688, __c43, 0) as any as S.Schema<UpdateProjectResponse>,
  errors: [
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateProject",
  endpointHostPrefix: "monitor.",
  telemetry: TELEMETRY,
  span: "UpdateProject",
}));

export type UpdateTaskError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Updates an existing task in the specified workspace. Only the fields
 * provided in the request are updated; fields not included in the request are preserved
 * unchanged.
 */
export const updateTask: API.OperationMethod<
  UpdateTaskRequest & RegionInput,
  UpdateTaskResponse,
  UpdateTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1152, __c72, 0) as any as S.Schema<UpdateTaskRequest>,
  output: __S(1104, __c69, 0) as any as S.Schema<UpdateTaskResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateTask",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "UpdateTask",
}));

export type UpdateWorkspaceError =
  | AccessDeniedException
  | ConflictingOperationException
  | InternalFailureException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Updates a workspace. You can update only workspaces in the `ACTIVE` or
 * `FAILED` state. Fields that you omit from the request are left unchanged. To
 * recover a workspace in the `FAILED` state, call this operation and supply its
 * encryption configuration again.
 */
export const updateWorkspace: API.OperationMethod<
  UpdateWorkspaceRequest & RegionInput,
  UpdateWorkspaceResponse,
  UpdateWorkspaceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1168, __c73, 0) as any as S.Schema<UpdateWorkspaceRequest>,
  output: __S(2672, __c167, 0) as any as S.Schema<UpdateWorkspaceResponse>,
  errors: [
    AccessDeniedException,
    ConflictingOperationException,
    InternalFailureException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateWorkspace",
  endpointHostPrefix: "api.",
  telemetry: TELEMETRY,
  span: "UpdateWorkspace",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          startTime: __S(1056, __c66, 0),
          endTime: __S(1056, __c66, 0),
          timeSeriesId: S.optional(S.String),
          propertyAlias: S.optional(S.String),
          formatSettings: S.optional(__S(1952, __c122, 0)),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/workspaces/{workspaceName}/get-capture-data" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCaptureDataRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          data: T.Blob,
          startTime: __S(1056, __c66, 0),
          endTime: __S(1056, __c66, 0),
          dataType: S.String,
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetCaptureDataResponse" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetId: S.optional(S.String).pipe(T.HttpQuery("assetId")),
          propertyId: S.optional(S.String).pipe(T.HttpQuery("propertyId")),
          propertyAlias: S.optional(S.String).pipe(T.HttpQuery("propertyAlias")),
          startTimeInSeconds: S.Number.pipe(T.HttpQuery("startTimeInSeconds")),
          startTimeOffsetInNanos: S.optional(S.Number).pipe(T.HttpQuery("startTimeOffsetInNanos")),
          endTimeInSeconds: S.Number.pipe(T.HttpQuery("endTimeInSeconds")),
          endTimeOffsetInNanos: S.optional(S.Number).pipe(T.HttpQuery("endTimeOffsetInNanos")),
          quality: S.String.pipe(T.HttpQuery("quality")),
          intervalInSeconds: S.Number.pipe(T.HttpQuery("intervalInSeconds")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          type: S.String.pipe(T.HttpQuery("type")),
          intervalWindowInSeconds: S.optional(S.Number).pipe(
            T.HttpQuery("intervalWindowInSeconds"),
          ),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/properties/interpolated" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetInterpolatedAssetPropertyValuesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ timestamp: __S(1056, __c66, 0), value: __S(1377, __c86, 1) }),
      ).annotate({ identifier: "InterpolatedAssetPropertyValue" });
    case 2:
      return S.Array(__S(17, __c1, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          interpolatedAssetPropertyValues: __S(18, __c1, 2),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetInterpolatedAssetPropertyValuesResponse" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          queryId: S.String.pipe(T.HttpLabel("queryId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/workspaces/{workspaceName}/queries/{queryId}/results" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetQueryResultsRequest" });
    case 1:
      return S.suspend(() => S.Struct({ name: S.String, type: S.String })).annotate({
        identifier: "ColumnInformation",
      });
    case 2:
      return S.Array(__S(33, __c2, 1));
    case 3:
      return S.Array(/*@__PURE__*/ S.NullOr(S.String)).pipe(/*@__PURE__*/ T.Sparse());
    case 4:
      return S.Array(__S(35, __c2, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          columnInfo: S.optional(__S(34, __c2, 2)),
          rows: S.optional(__S(36, __c2, 4)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetQueryResultsResponse" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          searchId: S.String.pipe(T.HttpLabel("searchId")),
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/workspaces/{workspaceName}/searches/{searchId}/results",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSearchResultsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          searchId: S.String,
          workspaceName: S.String,
          datasetId: S.String,
          timeSeriesId: S.String,
          startTimestamp: __S(1056, __c66, 0),
          endTimestamp: __S(1056, __c66, 0),
          topTimestamp: __S(1056, __c66, 0),
          score: S.Number,
        }),
      ).annotate({ identifier: "SearchResult" });
    case 2:
      return S.Array(__S(49, __c3, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ searchResults: __S(50, __c3, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "GetSearchResultsResponse" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          conversationId: S.optional(S.String),
          message: SensitiveString,
          enableTrace: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/assistant/invocation" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "InvokeAssistantRequest" });
    case 1:
      return S.suspend(() => S.Struct({ text: S.optional(S.String) })).annotate({
        identifier: "Trace",
      });
    case 2:
      return S.suspend(() => S.Struct({ uri: S.optional(S.String) })).annotate({
        identifier: "Location",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({ arn: S.optional(S.String), location: S.optional(__S(66, __c4, 2)) }),
      ).annotate({ identifier: "Source" });
    case 4:
      return S.suspend(() =>
        S.Struct({ datasetArn: S.optional(S.String), source: S.optional(__S(67, __c4, 3)) }),
      ).annotate({ identifier: "DataSetReference" });
    case 5:
      return S.suspend(() => S.Struct({ dataset: S.optional(__S(68, __c4, 4)) })).annotate({
        identifier: "Reference",
      });
    case 6:
      return S.suspend(() =>
        S.Struct({
          reference: S.optional(__S(69, __c4, 5)),
          content: S.optional(__S(65, __c4, 1)),
        }),
      ).annotate({ identifier: "Citation" });
    case 7:
      return S.Array(__S(70, __c4, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({ message: S.optional(S.String), citations: S.optional(__S(71, __c4, 7)) }),
      ).annotate({ identifier: "InvocationOutput" });
    case 9:
      return T.EventStream(
        /*@__PURE__*/ S.Union([
          /*@__PURE__*/ S.Struct({ trace: __S(65, __c4, 1) }),
          /*@__PURE__*/ S.Struct({ output: __S(72, __c4, 8) as any as S.Schema<InvocationOutput> }),
          /*@__PURE__*/ S.Struct({
            accessDeniedException: /*@__PURE__*/ S.suspend(() => AccessDeniedException).annotate({
              identifier: "AccessDeniedException",
            }),
          }),
          /*@__PURE__*/ S.Struct({
            conflictingOperationException: /*@__PURE__*/ S.suspend(
              () => ConflictingOperationException,
            ).annotate({ identifier: "ConflictingOperationException" }),
          }),
          /*@__PURE__*/ S.Struct({
            internalFailureException: /*@__PURE__*/ S.suspend(
              () => InternalFailureException,
            ).annotate({ identifier: "InternalFailureException" }),
          }),
          /*@__PURE__*/ S.Struct({
            invalidRequestException: /*@__PURE__*/ S.suspend(
              () => InvalidRequestException,
            ).annotate({ identifier: "InvalidRequestException" }),
          }),
          /*@__PURE__*/ S.Struct({
            limitExceededException: /*@__PURE__*/ S.suspend(() => LimitExceededException).annotate({
              identifier: "LimitExceededException",
            }),
          }),
          /*@__PURE__*/ S.Struct({
            resourceNotFoundException: /*@__PURE__*/ S.suspend(
              () => ResourceNotFoundException,
            ).annotate({ identifier: "ResourceNotFoundException" }),
          }),
          /*@__PURE__*/ S.Struct({
            throttlingException: /*@__PURE__*/ S.suspend(() => ThrottlingException).annotate({
              identifier: "ThrottlingException",
            }),
          }),
        ]),
      );
    case 10:
      return S.suspend(() =>
        S.Struct({
          body: __S(73, __c4, 9).pipe(T.HttpPayload()),
          conversationId: S.String.pipe(
            T.HttpHeader("x-amz-iotsitewise-assistant-conversation-id"),
          ),
        }),
      ).annotate({ identifier: "InvokeAssistantResponse" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          identityType: S.optional(S.String).pipe(T.HttpQuery("identityType")),
          identityId: S.optional(S.String).pipe(T.HttpQuery("identityId")),
          resourceType: S.optional(S.String).pipe(T.HttpQuery("resourceType")),
          resourceId: S.optional(S.String).pipe(T.HttpQuery("resourceId")),
          iamArn: S.optional(S.String).pipe(T.HttpQuery("iamArn")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/access-policies" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListAccessPoliciesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          identity: __S(1553, __c97, 1),
          resource: __S(1554, __c97, 2),
          permission: S.String,
          creationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          lastUpdateDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "AccessPolicySummary" });
    case 2:
      return S.Array(__S(81, __c5, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ accessPolicySummaries: __S(82, __c5, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAccessPoliciesResponse" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          targetResourceType: S.String.pipe(T.HttpQuery("targetResourceType")),
          targetResourceId: S.String.pipe(T.HttpQuery("targetResourceId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          resolveToResourceType: S.optional(S.String).pipe(T.HttpQuery("resolveToResourceType")),
          resolveToResourceId: S.optional(S.String).pipe(T.HttpQuery("resolveToResourceId")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/actions" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListActionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          actionId: S.optional(S.String),
          actionDefinitionId: S.optional(S.String),
          targetResource: S.optional(__S(2736, __c171, 0)),
          resolveTo: S.optional(__S(2720, __c170, 0)),
        }),
      ).annotate({ identifier: "ActionSummary" });
    case 2:
      return S.Array(__S(97, __c6, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ actionSummaries: __S(98, __c6, 2), nextToken: S.String }),
      ).annotate({ identifier: "ListActionsResponse" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/applications" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListApplicationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.String,
          id: S.String,
          name: S.String,
          status: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          workspaceName: S.String,
        }),
      ).annotate({ identifier: "ApplicationSummary" });
    case 2:
      return S.Array(__S(113, __c7, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), applications: __S(114, __c7, 2) }),
      ).annotate({ identifier: "ListApplicationsResponse" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String.pipe(T.HttpLabel("assetModelId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          assetModelVersion: S.optional(S.String).pipe(T.HttpQuery("assetModelVersion")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/asset-models/{assetModelId}/composite-models" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAssetModelCompositeModelsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          assetModelCompositeModelSummaries: __S(2929, __c183, 1),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListAssetModelCompositeModelsResponse" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String.pipe(T.HttpLabel("assetModelId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          filter: S.optional(S.String).pipe(T.HttpQuery("filter")),
          assetModelVersion: S.optional(S.String).pipe(T.HttpQuery("assetModelVersion")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/asset-models/{assetModelId}/properties" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAssetModelPropertiesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ interfaceAssetModelId: S.String, interfaceAssetModelPropertyId: S.String }),
      ).annotate({ identifier: "InterfaceSummary" });
    case 2:
      return S.Array(__S(145, __c9, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          externalId: S.optional(S.String),
          name: S.String,
          dataType: S.String,
          dataTypeSpec: S.optional(S.String),
          unit: S.optional(S.String),
          type: __S(1740, __c108, 12),
          assetModelCompositeModelId: S.optional(S.String),
          path: S.optional(__S(1713, __c107, 1)),
          interfaceSummaries: S.optional(__S(146, __c9, 2)),
        }),
      ).annotate({ identifier: "AssetModelPropertySummary" });
    case 4:
      return S.Array(__S(147, __c9, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          assetModelPropertySummaries: __S(148, __c9, 4),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListAssetModelPropertiesResponse" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetModelTypes: S.optional(__S(1312, __c82, 0)).pipe(T.HttpQuery("assetModelTypes")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          assetModelVersion: S.optional(S.String).pipe(T.HttpQuery("assetModelVersion")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/asset-models" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListAssetModelsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          externalId: S.optional(S.String),
          arn: S.String,
          name: S.String,
          assetModelType: S.optional(S.String),
          description: S.optional(S.String),
          creationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          lastUpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          status: __S(1632, __c102, 0),
          version: S.optional(S.String),
        }),
      ).annotate({ identifier: "AssetModelSummary" });
    case 2:
      return S.Array(__S(161, __c10, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ assetModelSummaries: __S(162, __c10, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAssetModelsResponse" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          filter: S.optional(S.String).pipe(T.HttpQuery("filter")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/assets/{assetId}/properties" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAssetPropertiesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          externalId: S.optional(S.String),
          alias: S.optional(S.String),
          unit: S.optional(S.String),
          notification: S.optional(__S(2832, __c177, 0)),
          assetCompositeModelId: S.optional(S.String),
          path: S.optional(__S(1713, __c107, 1)),
        }),
      ).annotate({ identifier: "AssetPropertySummary" });
    case 2:
      return S.Array(__S(177, __c11, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ assetPropertySummaries: __S(178, __c11, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAssetPropertiesResponse" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          traversalType: S.String.pipe(T.HttpQuery("traversalType")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/assets/{assetId}/assetRelationships" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAssetRelationshipsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ parentAssetId: S.optional(S.String), childAssetId: S.optional(S.String) }),
      ).annotate({ identifier: "AssetHierarchyInfo" });
    case 2:
      return S.suspend(() =>
        S.Struct({ hierarchyInfo: S.optional(__S(193, __c12, 1)), relationshipType: S.String }),
      ).annotate({ identifier: "AssetRelationshipSummary" });
    case 3:
      return S.Array(__S(194, __c12, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          assetRelationshipSummaries: __S(195, __c12, 3),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListAssetRelationshipsResponse" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          assetModelId: S.optional(S.String).pipe(T.HttpQuery("assetModelId")),
          filter: S.optional(S.String).pipe(T.HttpQuery("filter")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/assets" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAssetsRequest" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          externalId: S.optional(S.String),
          arn: S.String,
          name: S.String,
          assetModelId: S.String,
          creationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          lastUpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          status: __S(1632, __c102, 0),
          hierarchies: __S(2801, __c175, 1),
          description: S.optional(S.String),
        }),
      ).annotate({ identifier: "AssetSummary" });
    case 1:
      return S.Array(__S(224, __c14, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ assetSummaries: __S(225, __c14, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAssetsResponse" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          hierarchyId: S.optional(S.String).pipe(T.HttpQuery("hierarchyId")),
          traversalDirection: S.optional(S.String).pipe(T.HttpQuery("traversalDirection")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/assets/{assetId}/hierarchies" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAssociatedAssetsRequest" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          filter: S.optional(S.String).pipe(T.HttpQuery("filter")),
          workspaceName: S.optional(S.String).pipe(T.HttpQuery("workspaceName")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/jobs" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListBulkImportJobsRequest" });
    case 1:
      return S.suspend(() => S.Struct({ id: S.String, name: S.String, status: S.String })).annotate(
        { identifier: "JobSummary" },
      );
    case 2:
      return S.Array(__S(257, __c16, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ jobSummaries: __S(258, __c16, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListBulkImportJobsResponse" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String.pipe(T.HttpLabel("assetModelId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/asset-models/{assetModelId}/composition-relationships",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListCompositionRelationshipsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String,
          assetModelCompositeModelId: S.String,
          assetModelCompositeModelType: S.String,
        }),
      ).annotate({ identifier: "CompositionRelationshipSummary" });
    case 2:
      return S.Array(__S(273, __c17, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          compositionRelationshipSummaries: __S(274, __c17, 2),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListCompositionRelationshipsResponse" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ assetModelId: S.String })).annotate({
        identifier: "AssetModelBindingValueFilter",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          asset: S.optional(__S(2720, __c170, 0)),
          assetModel: S.optional(__S(288, __c18, 0)),
          assetProperty: S.optional(__S(1825, __c114, 1)),
          assetModelProperty: S.optional(__S(1824, __c114, 0)),
        }),
      ).annotate({ identifier: "DataBindingValueFilter" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          dataBindingValueFilter: __S(289, __c18, 1),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/computation-models/data-binding-usages" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListComputationModelDataBindingUsagesRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          assetModelProperty: S.optional(__S(1824, __c114, 0)),
          assetProperty: S.optional(__S(1825, __c114, 1)),
        }),
      ).annotate({ identifier: "DataBindingValue" });
    case 4:
      return S.suspend(() => S.Struct({ value: __S(291, __c18, 3) })).annotate({
        identifier: "MatchedDataBinding",
      });
    case 5:
      return S.suspend(() =>
        S.Struct({
          computationModelIds: __S(1216, __c76, 0),
          matchedDataBinding: __S(292, __c18, 4),
        }),
      ).annotate({ identifier: "ComputationModelDataBindingUsageSummary" });
    case 6:
      return S.Array(__S(293, __c18, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          dataBindingUsageSummaries: __S(294, __c18, 6),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListComputationModelDataBindingUsagesResponse" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          computationModelId: S.String.pipe(T.HttpLabel("computationModelId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/computation-models/{computationModelId}/resolve-to-resources",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListComputationModelResolveToResourcesRequest" });
    case 1:
      return S.suspend(() => S.Struct({ resolveTo: S.optional(__S(2720, __c170, 0)) })).annotate({
        identifier: "ComputationModelResolveToResourceSummary",
      });
    case 2:
      return S.Array(__S(305, __c19, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          computationModelResolveToResourceSummaries: __S(306, __c19, 2),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListComputationModelResolveToResourcesResponse" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          computationModelType: S.optional(S.String).pipe(T.HttpQuery("computationModelType")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/computation-models" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListComputationModelsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          arn: S.String,
          name: S.String,
          description: S.optional(S.String),
          type: S.String,
          creationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          lastUpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          status: __S(1632, __c102, 0),
          version: S.String,
        }),
      ).annotate({ identifier: "ComputationModelSummary" });
    case 2:
      return S.Array(__S(321, __c20, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          computationModelSummaries: __S(322, __c20, 2),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListComputationModelsResponse" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          projectId: S.String.pipe(T.HttpQuery("projectId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/dashboards" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListDashboardsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ dashboardSummaries: __S(353, __c22, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListDashboardsResponse" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          name: S.String,
          description: S.optional(S.String),
          creationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          lastUpdateDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "DashboardSummary" });
    case 1:
      return S.Array(__S(352, __c22, 0));
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
          workspaceName: S.String.pipe(T.HttpQuery("workspaceName")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/datasets/{datasetId}/data-segment-relationships" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDatasetDataSegmentRelationshipsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          targetDatasetId: S.String,
          sourceDatasetId: S.String,
          timeSeriesId: S.String,
          startTimestamp: __S(1056, __c66, 0),
          endTimestamp: __S(1056, __c66, 0),
        }),
      ).annotate({ identifier: "DataSegmentRelationshipSummary" });
    case 2:
      return S.Array(__S(369, __c23, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          dataSegmentRelationshipSummaries: __S(370, __c23, 2),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListDatasetDataSegmentRelationshipsResponse" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
          workspaceName: S.String.pipe(T.HttpQuery("workspaceName")),
          datasetVersion: S.optional(S.String).pipe(T.HttpQuery("datasetVersion")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/datasets/{datasetId}/data-segments" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDatasetDataSegmentsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          sourceDatasetId: S.String,
          timeSeriesId: S.String,
          startTimestamp: __S(1056, __c66, 0),
          endTimestamp: __S(1056, __c66, 0),
          alias: S.String,
          dataType: S.String,
          enrichment: S.optional(__S(3104, __c194, 0)),
        }),
      ).annotate({ identifier: "DataSegmentSummary" });
    case 2:
      return S.Array(__S(385, __c24, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ dataSegments: __S(386, __c24, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListDatasetDataSegmentsResponse" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          filter: S.optional(S.String).pipe(T.HttpQuery("filter")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/workspaces/{workspaceName}/dataset-export-jobs" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDatasetExportJobsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          jobId: S.String,
          jobName: S.optional(S.String),
          status: S.String,
          startedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          completedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          destinationS3Uri: S.String,
        }),
      ).annotate({ identifier: "ExportJobSummary" });
    case 2:
      return S.Array(__S(401, __c25, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ jobs: __S(402, __c25, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListDatasetExportJobsResponse" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceType: S.String.pipe(T.HttpQuery("sourceType")),
          workspaceName: S.optional(S.String).pipe(T.HttpQuery("workspaceName")),
          datasetType: S.optional(S.String).pipe(T.HttpQuery("datasetType")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/datasets" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListDatasetsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          arn: S.String,
          name: S.String,
          description: S.String,
          sourceType: S.optional(S.String),
          datasetType: S.optional(S.String),
          creationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          lastUpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          status: __S(1632, __c102, 0),
          enrichmentStatus: S.optional(__S(3120, __c195, 0)),
        }),
      ).annotate({ identifier: "DatasetSummary" });
    case 2:
      return S.Array(__S(417, __c26, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          datasetSummaries: __S(418, __c26, 2),
          nextToken: S.optional(S.String),
          workspaceName: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListDatasetsResponse" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          datasetId: S.optional(S.String).pipe(T.HttpQuery("datasetId")),
          propertyAlias: S.optional(S.String).pipe(T.HttpQuery("propertyAlias")),
          timeSeriesId: S.optional(S.String).pipe(T.HttpQuery("timeSeriesId")),
          status: S.optional(S.String).pipe(T.HttpQuery("status")),
          jobType: S.optional(S.String).pipe(T.HttpQuery("jobType")),
          startDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("startDate"),
          ),
          endDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("endDate"),
          ),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/workspaces/{workspaceName}/enrichment-jobs" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListEnrichmentJobsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          jobId: S.String,
          status: S.String,
          workspaceName: S.String,
          jobType: S.String,
          datasetId: S.String,
          propertyAlias: S.optional(S.String),
          timeSeriesId: S.optional(S.String),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "EnrichmentJobSummary" });
    case 2:
      return S.Array(__S(433, __c27, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ jobs: __S(434, __c27, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListEnrichmentJobsResponse" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          targetResourceType: S.String.pipe(T.HttpQuery("targetResourceType")),
          targetResourceId: S.String.pipe(T.HttpQuery("targetResourceId")),
          resolveToResourceType: S.optional(S.String).pipe(T.HttpQuery("resolveToResourceType")),
          resolveToResourceId: S.optional(S.String).pipe(T.HttpQuery("resolveToResourceId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          actionType: S.optional(S.String).pipe(T.HttpQuery("actionType")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/executions" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListExecutionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          executionId: S.String,
          actionType: S.optional(S.String),
          targetResource: __S(2736, __c171, 0),
          targetResourceVersion: S.String,
          resolveTo: S.optional(__S(2720, __c170, 0)),
          executionStartTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          executionEndTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          executionStatus: __S(1472, __c92, 0),
          executionEntityVersion: S.optional(S.String),
        }),
      ).annotate({ identifier: "ExecutionSummary" });
    case 2:
      return S.Array(__S(449, __c28, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ executionSummaries: __S(450, __c28, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListExecutionsResponse" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/20200301/gateways" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListGatewaysRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          gatewayId: S.String,
          gatewayName: S.String,
          gatewayPlatform: S.optional(__S(2019, __c126, 3)),
          gatewayVersion: S.optional(S.String),
          gatewayCapabilitySummaries: S.optional(__S(3232, __c202, 0)),
          creationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          lastUpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "GatewaySummary" });
    case 2:
      return S.Array(__S(465, __c29, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ gatewaySummaries: __S(466, __c29, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListGatewaysResponse" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          interfaceAssetModelId: S.String.pipe(T.HttpLabel("interfaceAssetModelId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/interface/{interfaceAssetModelId}/asset-models" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListInterfaceRelationshipsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          interfaceRelationshipSummaries: __S(2896, __c181, 0),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListInterfaceRelationshipsResponse" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          pipelineName: S.String.pipe(T.HttpLabel("pipelineName")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          state: S.optional(S.String).pipe(T.HttpQuery("state")),
          startTimeAfter: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("startTimeAfter"),
          ),
          startTimeBefore: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("startTimeBefore"),
          ),
          endTimeAfter: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("endTimeAfter"),
          ),
          endTimeBefore: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("endTimeBefore"),
          ),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/workspaces/{workspaceName}/pipelines/{pipelineName}/executions",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPipelineExecutionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          pipelineExecutionId: S.String,
          pipelineVersion: S.String,
          status: __S(3345, __c209, 1),
          executionPriority: S.optional(S.Number),
          startTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          endTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "PipelineExecutionSummary" });
    case 2:
      return S.Array(__S(497, __c31, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          pipelineExecutionSummaries: __S(498, __c31, 2),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListPipelineExecutionsResponse" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/workspaces/{workspaceName}/pipelines" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPipelinesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          pipelineName: S.String,
          description: S.optional(S.String),
          pipelineArn: S.String,
          version: S.String,
          status: __S(2064, __c129, 0),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "PipelineSummary" });
    case 2:
      return S.Array(__S(513, __c32, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ pipelineSummaries: __S(514, __c32, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPipelinesResponse" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/portals" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListPortalsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          name: S.String,
          description: S.optional(S.String),
          startUrl: S.String,
          creationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          lastUpdateDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          roleArn: S.optional(S.String),
          status: __S(2160, __c135, 0),
          portalType: S.optional(S.String),
        }),
      ).annotate({ identifier: "PortalSummary" });
    case 2:
      return S.Array(__S(529, __c33, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          portalSummaries: S.optional(__S(530, __c33, 2)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListPortalsResponse" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          projectId: S.String.pipe(T.HttpLabel("projectId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/projects/{projectId}/assets" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListProjectAssetsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ assetIds: __S(1216, __c76, 0), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListProjectAssetsResponse" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          portalId: S.String.pipe(T.HttpQuery("portalId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/projects" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListProjectsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ projectSummaries: __S(353, __c22, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListProjectsResponse" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          filter: S.optional(S.String).pipe(T.HttpQuery("filter")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/workspaces/{workspaceName}/queries" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListQueriesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          queryId: S.String,
          status: S.String,
          submittedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          completedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "QuerySummary" });
    case 2:
      return S.Array(__S(577, __c36, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ queries: __S(578, __c36, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListQueriesResponse" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          statusFilter: S.optional(__S(1312, __c82, 0)),
          startedAfter: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          startedBefore: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          groupIdFilter: S.optional(__S(1216, __c76, 0)),
          searchTypeFilter: S.optional(__S(1312, __c82, 0)),
        }),
      ).annotate({ identifier: "ListSearchesFilters" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          listSearchesFilters: S.optional(__S(592, __c37, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/workspaces/{workspaceName}/searches/list" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListSearchesRequest" });
    case 2:
      return S.Array(__S(3440, __c215, 0));
    case 3:
      return S.suspend(() =>
        S.Struct({ searchSummaries: __S(594, __c37, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListSearchesResponse" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String.pipe(T.HttpQuery("resourceArn")) }).pipe(
          T.all(T.Http({ method: "GET", uri: "/tags" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListTagsForResourceRequest" });
    case 1:
      return S.suspend(() => S.Struct({ tags: S.optional(__S(1536, __c96, 0)) })).annotate({
        identifier: "ListTagsForResourceResponse",
      });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/workspaces/{workspaceName}/tasks" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTasksRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          taskName: S.String,
          description: S.optional(S.String),
          taskArn: S.String,
          version: S.String,
          status: __S(2064, __c129, 0),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "TaskSummary" });
    case 2:
      return S.Array(__S(625, __c39, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ taskSummaries: __S(626, __c39, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListTasksResponse" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          assetId: S.optional(S.String).pipe(T.HttpQuery("assetId")),
          aliasPrefix: S.optional(S.String).pipe(T.HttpQuery("aliasPrefix")),
          timeSeriesType: S.optional(S.String).pipe(T.HttpQuery("timeSeriesType")),
          workspaceName: S.optional(S.String).pipe(T.HttpQuery("workspaceName")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/timeseries" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListTimeSeriesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          assetId: S.optional(S.String),
          propertyId: S.optional(S.String),
          alias: S.optional(S.String),
          timeSeriesId: S.String,
          dataType: S.String,
          dataTypeSpec: S.optional(S.String),
          timeSeriesCreationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          timeSeriesLastUpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          timeSeriesArn: S.String,
        }),
      ).annotate({ identifier: "TimeSeriesSummary" });
    case 2:
      return S.Array(__S(641, __c40, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          TimeSeriesSummaries: __S(642, __c40, 2),
          nextToken: S.optional(S.String),
          workspaceName: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListTimeSeriesResponse" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/workspaces" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListWorkspacesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          arn: S.String,
          status: __S(2288, __c143, 0),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "WorkspaceSummary" });
    case 2:
      return S.Array(__S(657, __c41, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ workspaceSummaries: __S(658, __c41, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListWorkspacesResponse" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          hierarchyId: S.String,
          childAssetId: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/assets/{assetId}/associate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AssociateAssetsRequest" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "AssociateAssetsResponse" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          matchByPropertyName: S.optional(S.Boolean),
          createMissingProperty: S.optional(S.Boolean),
          overrides: S.optional(__S(2993, __c187, 1)),
        }),
      ).annotate({ identifier: "PropertyMappingConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String.pipe(T.HttpLabel("assetModelId")),
          interfaceAssetModelId: S.String.pipe(T.HttpLabel("interfaceAssetModelId")),
          propertyMappingConfiguration: __S(704, __c44, 0),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({
              method: "PUT",
              uri: "/asset-models/{assetModelId}/interface/{interfaceAssetModelId}/asset-model-interface-relationship",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutAssetModelInterfaceRelationshipRequest" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ encryptionType: S.String, kmsKeyId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/configuration/account/encryption" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutDefaultEncryptionConfigurationRequest" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          loggingOptions: __S(3296, __c206, 0),
          workspaceName: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "PUT", uri: "/logging" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "PutLoggingOptionsRequest" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          storageType: S.String,
          multiLayerStorage: S.optional(__S(3473, __c217, 1)),
          disassociatedDataStorage: S.optional(S.String),
          retentionPeriod: S.optional(__S(3474, __c217, 2)),
          warmTier: S.optional(S.String),
          warmTierRetentionPeriod: S.optional(__S(3474, __c217, 2)),
          disallowIngestNullNaN: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/configuration/account/storage" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutStorageConfigurationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          storageType: S.String,
          multiLayerStorage: S.optional(__S(3473, __c217, 1)),
          disassociatedDataStorage: S.optional(S.String),
          retentionPeriod: S.optional(__S(3474, __c217, 2)),
          configurationStatus: __S(2288, __c143, 0),
          warmTier: S.optional(S.String),
          warmTierRetentionPeriod: S.optional(__S(3474, __c217, 2)),
          disallowIngestNullNaN: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "PutStorageConfigurationResponse" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          pipelineName: S.String.pipe(T.HttpLabel("pipelineName")),
          pipelineExecutionId: S.String.pipe(T.HttpLabel("pipelineExecutionId")),
          computeNodeNames: S.optional(__S(1216, __c76, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/workspaces/{workspaceName}/pipelines/{pipelineName}/executions/{pipelineExecutionId}/redrive",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RedrivePipelineExecutionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ pipelineExecutionId: S.String, computeNodeNames: __S(1216, __c76, 0) }),
      ).annotate({ identifier: "RedrivePipelineExecutionResponse" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          pipelineName: S.String.pipe(T.HttpLabel("pipelineName")),
          executionEnvironmentVariableOverrides: S.optional(__S(3361, __c210, 1)),
          executionMountOverrides: S.optional(__S(3363, __c210, 3)),
          executionPriority: S.optional(S.Number),
          executionArtifactsPersistenceConfigurationOverrides: S.optional(__S(2112, __c132, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/workspaces/{workspaceName}/pipelines/{pipelineName}/executions",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartPipelineExecutionRequest" });
    case 1:
      return S.suspend(() => S.Struct({ pipelineExecutionId: S.String })).annotate({
        identifier: "StartPipelineExecutionResponse",
      });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          queryStatement: SensitiveString,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/workspaces/{workspaceName}/queries" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartQueryRequest" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(1920, __c120, 0));
    case 1:
      return S.suspend(() =>
        S.Struct({
          timeSeriesIds: S.optional(__S(1216, __c76, 0)),
          datasetIds: S.optional(__S(1216, __c76, 0)),
          timeIntervals: S.optional(__S(816, __c51, 0)),
        }),
      ).annotate({ identifier: "SearchFilters" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          queryStatement: SensitiveString,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          searchType: S.optional(S.String),
          searchFilters: S.optional(__S(817, __c51, 1)),
          groupId: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/workspaces/{workspaceName}/searches" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartSearchRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          searchId: S.String,
          workspaceName: S.String,
          status: S.String,
          groupId: S.optional(S.String),
        }),
      ).annotate({ identifier: "StartSearchResponse" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpQuery("resourceArn")),
          tags: __S(1536, __c96, 0),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/tags" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "TagResourceRequest" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpQuery("resourceArn")),
          tagKeys: __S(1216, __c76, 0).pipe(T.HttpQuery("tagKeys")),
        }).pipe(T.all(T.Http({ method: "DELETE", uri: "/tags" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UntagResourceRequest" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          alias: S.String.pipe(T.HttpQuery("alias")),
          assetId: S.String.pipe(T.HttpQuery("assetId")),
          propertyId: S.String.pipe(T.HttpQuery("propertyId")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/timeseries/associate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AssociateTimeSeriesToAssetPropertyRequest" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          accessPolicyId: S.String.pipe(T.HttpLabel("accessPolicyId")),
          accessPolicyIdentity: __S(1553, __c97, 1),
          accessPolicyResource: __S(1554, __c97, 2),
          accessPolicyPermission: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/access-policies/{accessPolicyId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAccessPolicyRequest" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          assetExternalId: S.optional(S.String),
          assetName: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          assetDescription: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "PUT", uri: "/assets/{assetId}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateAssetRequest" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String.pipe(T.HttpLabel("assetModelId")),
          assetModelExternalId: S.optional(S.String),
          assetModelName: S.String,
          assetModelDescription: S.optional(S.String),
          assetModelProperties: S.optional(__S(2945, __c184, 1)),
          assetModelHierarchies: S.optional(__S(1745, __c109, 1)),
          assetModelCompositeModels: S.optional(__S(2913, __c182, 1)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          ifMatch: S.optional(S.String).pipe(T.HttpHeader("If-Match")),
          ifNoneMatch: S.optional(S.String).pipe(T.HttpHeader("If-None-Match")),
          matchForVersionType: S.optional(S.String).pipe(T.HttpHeader("Match-For-Version-Type")),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/asset-models/{assetModelId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAssetModelRequest" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String.pipe(T.HttpLabel("assetModelId")),
          assetModelCompositeModelId: S.String.pipe(T.HttpLabel("assetModelCompositeModelId")),
          assetModelCompositeModelExternalId: S.optional(S.String),
          assetModelCompositeModelDescription: S.optional(S.String),
          assetModelCompositeModelName: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          assetModelCompositeModelProperties: S.optional(__S(2945, __c184, 1)),
          ifMatch: S.optional(S.String).pipe(T.HttpHeader("If-Match")),
          ifNoneMatch: S.optional(S.String).pipe(T.HttpHeader("If-None-Match")),
          matchForVersionType: S.optional(S.String).pipe(T.HttpHeader("Match-For-Version-Type")),
        }).pipe(
          T.all(
            T.Http({
              method: "PUT",
              uri: "/asset-models/{assetModelId}/composite-models/{assetModelCompositeModelId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAssetModelCompositeModelRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          assetModelCompositeModelPath: __S(1713, __c107, 1),
          assetModelStatus: __S(1632, __c102, 0),
          assetModelId: S.optional(S.String),
        }),
      ).annotate({ identifier: "UpdateAssetModelCompositeModelResponse" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          propertyId: S.String.pipe(T.HttpLabel("propertyId")),
          propertyAlias: S.optional(S.String),
          propertyNotificationState: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          propertyUnit: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/assets/{assetId}/properties/{propertyId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAssetPropertyRequest" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          computationModelId: S.String.pipe(T.HttpLabel("computationModelId")),
          computationModelName: S.String,
          computationModelDescription: S.optional(S.String),
          computationModelConfiguration: __S(1841, __c115, 1),
          computationModelDataBinding: __S(1844, __c115, 4),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/computation-models/{computationModelId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateComputationModelRequest" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          dashboardId: S.String.pipe(T.HttpLabel("dashboardId")),
          dashboardName: S.String,
          dashboardDescription: S.optional(S.String),
          dashboardDefinition: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/dashboards/{dashboardId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateDashboardRequest" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
          workspaceName: S.optional(S.String),
          datasetName: S.String,
          datasetDescription: S.optional(S.String),
          datasetConfig: S.optional(__S(1889, __c118, 1)),
          metadata: S.optional(__S(1536, __c96, 0)),
          datasetSource: __S(1892, __c118, 4),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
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
          datasetId: S.optional(S.String),
          datasetArn: S.optional(S.String),
          datasetStatus: S.optional(__S(1632, __c102, 0)),
        }),
      ).annotate({ identifier: "UpdateDatasetResponse" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayId: S.String.pipe(T.HttpLabel("gatewayId")),
          gatewayName: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/20200301/gateways/{gatewayId}" }),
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
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayId: S.String.pipe(T.HttpLabel("gatewayId")),
          capabilityNamespace: S.String,
          capabilityConfiguration: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/20200301/gateways/{gatewayId}/capability" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateGatewayCapabilityConfigurationRequest" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
          workspaceName: S.String,
          associateDataSegmentEntries: __S(1073, __c67, 1),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/datasets/{datasetId}/data-segments/associate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchAssociateDataSegmentsToDatasetRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String,
          datasetVersion: S.String,
          failedAssociations: __S(1075, __c67, 3),
        }),
      ).annotate({ identifier: "BatchAssociateDataSegmentsToDatasetResponse" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ timeInSeconds: S.Number, offsetInNanos: S.optional(S.Number) }),
      ).annotate({ identifier: "TimeInNanos" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceDatasetId: S.String,
          timeSeriesId: S.String,
          startTimestamp: __S(1056, __c66, 0),
          endTimestamp: __S(1056, __c66, 0),
        }),
      ).annotate({ identifier: "AssociateDataSegmentEntry" });
    case 1:
      return S.Array(__S(1072, __c67, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          sourceDatasetId: S.String,
          timeSeriesId: S.String,
          startTimestamp: __S(1056, __c66, 0),
          endTimestamp: __S(1056, __c66, 0),
          errorCode: S.String,
          errorMessage: S.String,
        }),
      ).annotate({ identifier: "FailedDataSegmentAssociation" });
    case 3:
      return S.Array(__S(1074, __c67, 2));
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          pipelineName: S.String.pipe(T.HttpLabel("pipelineName")),
          description: S.optional(S.String),
          environmentVariables: S.optional(__S(2080, __c130, 0)),
          artifactsPersistenceConfiguration: S.optional(__S(2112, __c132, 0)),
          computations: S.optional(__S(2097, __c131, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/workspaces/{workspaceName}/pipelines/{pipelineName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdatePipelineRequest" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ version: S.String, status: __S(2064, __c129, 0) }),
      ).annotate({ identifier: "UpdatePipelineResponse" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.optional(S.String), file: S.optional(__S(2144, __c134, 0)) }),
      ).annotate({ identifier: "Image" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          portalId: S.String.pipe(T.HttpLabel("portalId")),
          portalName: S.String,
          portalDescription: S.optional(S.String),
          portalContactEmail: SensitiveString,
          portalLogoImage: S.optional(__S(1120, __c70, 0)),
          roleArn: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          notificationSenderEmail: S.optional(SensitiveString),
          alarms: S.optional(__S(2176, __c136, 0)),
          portalType: S.optional(S.String),
          portalTypeConfiguration: S.optional(__S(2178, __c136, 2)),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/portals/{portalId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdatePortalRequest" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          projectId: S.String.pipe(T.HttpLabel("projectId")),
          projectName: S.String,
          projectDescription: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/projects/{projectId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateProjectRequest" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          taskName: S.String.pipe(T.HttpLabel("taskName")),
          description: S.optional(S.String),
          taskConfiguration: S.optional(__S(2243, __c140, 3)),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/workspaces/{workspaceName}/tasks/{taskName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateTaskRequest" });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          workspaceDescription: S.optional(S.String),
          encryptionConfiguration: S.optional(__S(2272, __c142, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/workspaces/{workspaceName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateWorkspaceRequest" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          projectId: S.String.pipe(T.HttpLabel("projectId")),
          assetIds: __S(1216, __c76, 0),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/projects/{projectId}/assets/associate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchAssociateProjectAssetsRequest" });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ assetId: S.String, code: S.String, message: S.String }),
      ).annotate({ identifier: "AssetErrorDetails" });
    case 1:
      return S.Array(__S(1200, __c75, 0));
    case 2:
      return S.suspend(() => S.Struct({ errors: S.optional(__S(1201, __c75, 1)) })).annotate({
        identifier: "BatchAssociateProjectAssetsResponse",
      });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          timeSeriesId: S.String,
          startTimestamp: __S(1056, __c66, 0),
          endTimestamp: __S(1056, __c66, 0),
        }),
      ).annotate({ identifier: "DeleteDataSegmentEntry" });
    case 1:
      return S.Array(__S(1232, __c77, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
          workspaceName: S.String,
          deleteDataSegmentEntries: __S(1233, __c77, 1),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/datasets/{datasetId}/data-segments/batch-delete" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchDeleteDatasetDataSegmentsRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          timeSeriesId: S.String,
          startTimestamp: __S(1056, __c66, 0),
          endTimestamp: __S(1056, __c66, 0),
          errorCode: S.String,
          errorMessage: S.String,
        }),
      ).annotate({ identifier: "FailedDataSegmentDeletion" });
    case 4:
      return S.Array(__S(1235, __c77, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ datasetId: S.String, datasetVersion: S.String, errors: __S(1236, __c77, 4) }),
      ).annotate({ identifier: "BatchDeleteDatasetDataSegmentsResponse" });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
          workspaceName: S.String,
          disassociateDataSegmentEntries: __S(1073, __c67, 1),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/datasets/{datasetId}/data-segments/disassociate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchDisassociateDataSegmentsFromDatasetRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String,
          datasetVersion: S.String,
          failedDisassociations: __S(1075, __c67, 3),
        }),
      ).annotate({ identifier: "BatchDisassociateDataSegmentsFromDatasetResponse" });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          projectId: S.String.pipe(T.HttpLabel("projectId")),
          assetIds: __S(1216, __c76, 0),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/projects/{projectId}/assets/disassociate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchDisassociateProjectAssetsRequest" });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          entryId: S.String,
          assetId: S.optional(S.String),
          propertyId: S.optional(S.String),
          propertyAlias: S.optional(S.String),
          aggregateTypes: __S(1312, __c82, 0),
          resolution: S.String,
          startDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          endDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          qualities: S.optional(__S(1312, __c82, 0)),
          timeOrdering: S.optional(S.String),
        }),
      ).annotate({ identifier: "BatchGetAssetPropertyAggregatesEntry" });
    case 1:
      return S.Array(__S(1280, __c80, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          entries: __S(1281, __c80, 1),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/properties/batch/aggregates" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchGetAssetPropertyAggregatesRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({ entryId: S.String, aggregatedValues: __S(1330, __c83, 2) }),
      ).annotate({ identifier: "BatchGetAssetPropertyAggregatesSuccessEntry" });
    case 4:
      return S.Array(__S(1283, __c80, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          errorEntries: __S(1297, __c81, 1),
          successEntries: __S(1284, __c80, 4),
          skippedEntries: __S(1300, __c81, 4),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "BatchGetAssetPropertyAggregatesResponse" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ errorCode: S.String, errorMessage: S.String, entryId: S.String }),
      ).annotate({ identifier: "BatchGetAssetPropertyAggregatesErrorEntry" });
    case 1:
      return S.Array(__S(1296, __c81, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          errorCode: S.String,
          errorTimestamp: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "BatchGetAssetPropertyAggregatesErrorInfo" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          entryId: S.String,
          completionStatus: S.String,
          errorInfo: S.optional(__S(1298, __c81, 2)),
        }),
      ).annotate({ identifier: "BatchGetAssetPropertyAggregatesSkippedEntry" });
    case 4:
      return S.Array(__S(1299, __c81, 3));
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          average: S.optional(S.Number),
          count: S.optional(S.Number),
          maximum: S.optional(S.Number),
          minimum: S.optional(S.Number),
          sum: S.optional(S.Number),
          standardDeviation: S.optional(S.Number),
        }),
      ).annotate({ identifier: "Aggregates" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          timestamp: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          quality: S.optional(S.String),
          value: __S(1328, __c83, 0),
        }),
      ).annotate({ identifier: "AggregatedValue" });
    case 2:
      return S.Array(__S(1329, __c83, 1));
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          entryId: S.String,
          assetId: S.optional(S.String),
          propertyId: S.optional(S.String),
          propertyAlias: S.optional(S.String),
        }),
      ).annotate({ identifier: "BatchGetAssetPropertyValueEntry" });
    case 1:
      return S.Array(__S(1344, __c84, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ entries: __S(1345, __c84, 1), nextToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/properties/batch/latest" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchGetAssetPropertyValueRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({ entryId: S.String, assetPropertyValue: S.optional(__S(1360, __c85, 0)) }),
      ).annotate({ identifier: "BatchGetAssetPropertyValueSuccessEntry" });
    case 4:
      return S.Array(__S(1347, __c84, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          errorEntries: __S(1297, __c81, 1),
          successEntries: __S(1348, __c84, 4),
          skippedEntries: __S(1300, __c81, 4),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "BatchGetAssetPropertyValueResponse" });
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          value: __S(1377, __c86, 1),
          timestamp: __S(1056, __c66, 0),
          quality: S.optional(S.String),
        }),
      ).annotate({ identifier: "AssetPropertyValue" });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ valueType: S.String })).annotate({
        identifier: "PropertyValueNullValue",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          stringValue: S.optional(S.String),
          integerValue: S.optional(S.Number),
          doubleValue: S.optional(S.Number),
          booleanValue: S.optional(S.Boolean),
          nullValue: S.optional(__S(1376, __c86, 0)),
        }),
      ).annotate({ identifier: "Variant" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          entryId: S.String,
          assetId: S.optional(S.String),
          propertyId: S.optional(S.String),
          propertyAlias: S.optional(S.String),
          startDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          endDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          qualities: S.optional(__S(1312, __c82, 0)),
          timeOrdering: S.optional(S.String),
        }),
      ).annotate({ identifier: "BatchGetAssetPropertyValueHistoryEntry" });
    case 1:
      return S.Array(__S(1392, __c87, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          entries: __S(1393, __c87, 1),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/properties/batch/history" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchGetAssetPropertyValueHistoryRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({ entryId: S.String, assetPropertyValueHistory: __S(1408, __c88, 0) }),
      ).annotate({ identifier: "BatchGetAssetPropertyValueHistorySuccessEntry" });
    case 4:
      return S.Array(__S(1395, __c87, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          errorEntries: __S(1297, __c81, 1),
          successEntries: __S(1396, __c87, 4),
          skippedEntries: __S(1300, __c81, 4),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "BatchGetAssetPropertyValueHistoryResponse" });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(1360, __c85, 0));
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          entryId: S.String,
          assetId: S.optional(S.String),
          propertyId: S.optional(S.String),
          propertyAlias: S.optional(S.String),
          propertyValues: __S(1408, __c88, 0),
        }),
      ).annotate({ identifier: "PutAssetPropertyValueEntry" });
    case 1:
      return S.Array(__S(1424, __c89, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          enablePartialEntryProcessing: S.optional(S.Boolean),
          entries: __S(1425, __c89, 1),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/properties" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "BatchPutAssetPropertyValueRequest" });
    case 3:
      return S.Array(__S(1056, __c66, 0));
    case 4:
      return S.suspend(() =>
        S.Struct({ errorCode: S.String, errorMessage: S.String, timestamps: __S(1427, __c89, 3) }),
      ).annotate({ identifier: "BatchPutAssetPropertyError" });
    case 5:
      return S.Array(__S(1428, __c89, 4));
    case 6:
      return S.suspend(() => S.Struct({ entryId: S.String, errors: __S(1429, __c89, 5) })).annotate(
        { identifier: "BatchPutAssetPropertyErrorEntry" },
      );
    case 7:
      return S.Array(__S(1430, __c89, 6));
    case 8:
      return S.suspend(() => S.Struct({ errorEntries: __S(1431, __c89, 7) })).annotate({
        identifier: "BatchPutAssetPropertyValueResponse",
      });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          jobId: S.String.pipe(T.HttpLabel("jobId")),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/workspaces/{workspaceName}/enrichment-jobs/{jobId}/cancel",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CancelEnrichmentJobRequest" });
    case 1:
      return S.suspend(() => S.Struct({ jobId: S.String, status: S.String })).annotate({
        identifier: "CancelEnrichmentJobResponse",
      });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          pipelineName: S.String.pipe(T.HttpLabel("pipelineName")),
          pipelineExecutionId: S.String.pipe(T.HttpLabel("pipelineExecutionId")),
          reason: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/workspaces/{workspaceName}/pipelines/{pipelineName}/executions/{pipelineExecutionId}/cancel",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CancelPipelineExecutionRequest" });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ state: S.String })).annotate({
        identifier: "CancelPipelineExecutionResponse",
      });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          queryId: S.String.pipe(T.HttpLabel("queryId")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/workspaces/{workspaceName}/queries/{queryId}/cancel" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CancelQueryRequest" });
  }
}
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ queryId: S.String, status: S.String })).annotate({
        identifier: "CancelQueryResponse",
      });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          accessPolicyIdentity: __S(1553, __c97, 1),
          accessPolicyResource: __S(1554, __c97, 2),
          accessPolicyPermission: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(1536, __c96, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/access-policies" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateAccessPolicyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ accessPolicyId: S.String, accessPolicyArn: S.String }),
      ).annotate({ identifier: "CreateAccessPolicyResponse" });
  }
}
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ arn: S.String })).annotate({
        identifier: "IAMUserIdentity",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          user: S.optional(__S(1568, __c98, 0)),
          group: S.optional(__S(1568, __c98, 0)),
          iamUser: S.optional(__S(1552, __c97, 0)),
          iamRole: S.optional(__S(1552, __c97, 0)),
        }),
      ).annotate({ identifier: "Identity" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          portal: S.optional(__S(1568, __c98, 0)),
          project: S.optional(__S(1568, __c98, 0)),
        }),
      ).annotate({ identifier: "Resource" });
  }
}
function __c98(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ id: S.String })).annotate({ identifier: "UserIdentity" });
  }
}
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          idcInstanceArn: S.String,
          workspaceName: S.String,
          name: S.String,
          description: S.optional(S.String),
          tags: S.optional(__S(1536, __c96, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/applications" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateApplicationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.String,
          id: S.String,
          dnsSubdomain: S.String,
          name: S.String,
          status: S.String,
        }),
      ).annotate({ identifier: "CreateApplicationResponse" });
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetName: S.String,
          assetModelId: S.String,
          assetId: S.optional(S.String),
          assetExternalId: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(1536, __c96, 0)),
          assetDescription: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/assets" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateAssetRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ assetId: S.String, assetArn: S.String, assetStatus: __S(1632, __c102, 0) }),
      ).annotate({ identifier: "CreateAssetResponse" });
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ code: S.String, message: S.String })).annotate({
        identifier: "DetailedError",
      });
  }
}
function __c102(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ state: S.String, error: S.optional(__S(1664, __c104, 0)) }),
      ).annotate({ identifier: "AssetStatus" });
  }
}
function __c103(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(1616, __c101, 0));
  }
}
function __c104(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ code: S.String, message: S.String, details: S.optional(__S(1648, __c103, 0)) }),
      ).annotate({ identifier: "ErrorDetails" });
  }
}
function __c105(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          externalId: S.optional(S.String),
          name: S.String,
          description: S.optional(S.String),
          type: S.String,
          properties: S.optional(__S(1697, __c106, 1)),
        }),
      ).annotate({ identifier: "AssetModelCompositeModelDefinition" });
    case 1:
      return S.Array(__S(1680, __c105, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          assetModelName: S.String,
          assetModelType: S.optional(S.String),
          assetModelId: S.optional(S.String),
          assetModelExternalId: S.optional(S.String),
          assetModelDescription: S.optional(S.String),
          assetModelProperties: S.optional(__S(1697, __c106, 1)),
          assetModelHierarchies: S.optional(__S(1745, __c109, 1)),
          assetModelCompositeModels: S.optional(__S(1681, __c105, 1)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(1536, __c96, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/asset-models" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateAssetModelRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String,
          assetModelArn: S.String,
          assetModelStatus: __S(1632, __c102, 0),
        }),
      ).annotate({ identifier: "CreateAssetModelResponse" });
  }
}
function __c106(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          externalId: S.optional(S.String),
          name: S.String,
          dataType: S.String,
          dataTypeSpec: S.optional(S.String),
          unit: S.optional(S.String),
          type: __S(1740, __c108, 12),
        }),
      ).annotate({ identifier: "AssetModelPropertyDefinition" });
    case 1:
      return S.Array(__S(1696, __c106, 0));
  }
}
function __c107(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.optional(S.String), name: S.optional(S.String) }),
      ).annotate({ identifier: "AssetModelPropertyPathSegment" });
    case 1:
      return S.Array(__S(1712, __c107, 0));
  }
}
function __c108(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ defaultValue: S.optional(S.String) })).annotate({
        identifier: "Attribute",
      });
    case 1:
      return S.suspend(() => S.Struct({ forwardingConfig: __S(1472, __c92, 0) })).annotate({
        identifier: "MeasurementProcessingConfig",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({ processingConfig: S.optional(__S(1729, __c108, 1)) }),
      ).annotate({ identifier: "Measurement" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          propertyId: S.optional(S.String),
          hierarchyId: S.optional(S.String),
          propertyPath: S.optional(__S(1713, __c107, 1)),
        }),
      ).annotate({ identifier: "VariableValue" });
    case 4:
      return S.suspend(() => S.Struct({ name: S.String, value: __S(1731, __c108, 3) })).annotate({
        identifier: "ExpressionVariable",
      });
    case 5:
      return S.Array(__S(1732, __c108, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({ computeLocation: S.String, forwardingConfig: S.optional(__S(1472, __c92, 0)) }),
      ).annotate({ identifier: "TransformProcessingConfig" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          expression: S.String,
          variables: __S(1733, __c108, 5),
          processingConfig: S.optional(__S(1734, __c108, 6)),
        }),
      ).annotate({ identifier: "Transform" });
    case 8:
      return S.suspend(() =>
        S.Struct({ interval: S.String, offset: S.optional(S.String) }),
      ).annotate({ identifier: "TumblingWindow" });
    case 9:
      return S.suspend(() => S.Struct({ tumbling: S.optional(__S(1736, __c108, 8)) })).annotate({
        identifier: "MetricWindow",
      });
    case 10:
      return S.suspend(() => S.Struct({ computeLocation: S.String })).annotate({
        identifier: "MetricProcessingConfig",
      });
    case 11:
      return S.suspend(() =>
        S.Struct({
          expression: S.optional(S.String),
          variables: S.optional(__S(1733, __c108, 5)),
          window: __S(1737, __c108, 9),
          processingConfig: S.optional(__S(1738, __c108, 10)),
        }),
      ).annotate({ identifier: "Metric" });
    case 12:
      return S.suspend(() =>
        S.Struct({
          attribute: S.optional(__S(1728, __c108, 0)),
          measurement: S.optional(__S(1730, __c108, 2)),
          transform: S.optional(__S(1735, __c108, 7)),
          metric: S.optional(__S(1739, __c108, 11)),
        }),
      ).annotate({ identifier: "PropertyType" });
  }
}
function __c109(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          externalId: S.optional(S.String),
          name: S.String,
          childAssetModelId: S.String,
        }),
      ).annotate({ identifier: "AssetModelHierarchyDefinition" });
    case 1:
      return S.Array(__S(1744, __c109, 0));
  }
}
function __c110(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String.pipe(T.HttpLabel("assetModelId")),
          assetModelCompositeModelExternalId: S.optional(S.String),
          parentAssetModelCompositeModelId: S.optional(S.String),
          assetModelCompositeModelId: S.optional(S.String),
          assetModelCompositeModelDescription: S.optional(S.String),
          assetModelCompositeModelName: S.String,
          assetModelCompositeModelType: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          composedAssetModelId: S.optional(S.String),
          assetModelCompositeModelProperties: S.optional(__S(1697, __c106, 1)),
          ifMatch: S.optional(S.String).pipe(T.HttpHeader("If-Match")),
          ifNoneMatch: S.optional(S.String).pipe(T.HttpHeader("If-None-Match")),
          matchForVersionType: S.optional(S.String).pipe(T.HttpHeader("Match-For-Version-Type")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/asset-models/{assetModelId}/composite-models" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateAssetModelCompositeModelRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          assetModelCompositeModelId: S.String,
          assetModelCompositeModelPath: __S(1713, __c107, 1),
          assetModelStatus: __S(1632, __c102, 0),
          assetModelId: S.optional(S.String),
        }),
      ).annotate({ identifier: "CreateAssetModelCompositeModelResponse" });
  }
}
function __c111(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          jobName: S.String,
          jobRoleArn: S.String,
          files: __S(1795, __c112, 3),
          errorReportLocation: __S(1796, __c112, 4),
          jobConfiguration: S.optional(__S(1797, __c112, 5)),
          adaptiveIngestion: S.optional(S.Boolean),
          deleteFilesAfterImport: S.optional(S.Boolean),
          datasetId: S.optional(S.String),
          workspaceName: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/jobs" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateBulkImportJobRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ jobId: S.String, jobName: S.String, jobStatus: S.String }),
      ).annotate({ identifier: "CreateBulkImportJobResponse" });
  }
}
function __c112(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ columnNames: __S(1312, __c82, 0) })).annotate({
        identifier: "Csv",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          csv: S.optional(__S(1792, __c112, 0)),
          parquet: S.optional(__S(688, __c43, 0)),
          mp4: S.optional(__S(688, __c43, 0)),
          annotation: S.optional(__S(688, __c43, 0)),
        }),
      ).annotate({ identifier: "FileFormat" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          bucket: S.String,
          key: S.String,
          versionId: S.optional(S.String),
          alias: S.optional(S.String),
          startTime: S.optional(__S(1056, __c66, 0)),
          fileFormat: S.optional(__S(1793, __c112, 1)),
        }),
      ).annotate({ identifier: "File" });
    case 3:
      return S.Array(__S(1794, __c112, 2));
    case 4:
      return S.suspend(() => S.Struct({ bucket: S.String, prefix: S.String })).annotate({
        identifier: "ErrorReportLocation",
      });
    case 5:
      return S.suspend(() => S.Struct({ fileFormat: S.optional(__S(1793, __c112, 1)) })).annotate({
        identifier: "JobConfiguration",
      });
  }
}
function __c113(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          computationModelName: S.String,
          computationModelDescription: S.optional(S.String),
          computationModelConfiguration: __S(1841, __c115, 1),
          computationModelDataBinding: __S(1844, __c115, 4),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(1536, __c96, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/computation-models" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateComputationModelRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          computationModelId: S.String,
          computationModelArn: S.String,
          computationModelStatus: __S(1632, __c102, 0),
        }),
      ).annotate({ identifier: "CreateComputationModelResponse" });
  }
}
function __c114(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ assetModelId: S.String, propertyId: S.String })).annotate({
        identifier: "AssetModelPropertyBindingValue",
      });
    case 1:
      return S.suspend(() => S.Struct({ assetId: S.String, propertyId: S.String })).annotate({
        identifier: "AssetPropertyBindingValue",
      });
  }
}
function __c115(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ inputProperties: S.String, resultProperty: S.String }),
      ).annotate({ identifier: "ComputationModelAnomalyDetectionConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({ anomalyDetection: S.optional(__S(1840, __c115, 0)) }),
      ).annotate({ identifier: "ComputationModelConfiguration" });
    case 2:
      return S.Array(
        /*@__PURE__*/ S.suspend((): S.Schema<ComputationModelDataBindingValue> =>
          __S(1843, __c115, 3),
        ).annotate({ identifier: "ComputationModelDataBindingValue" }),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({
          assetModelProperty: S.optional(__S(1824, __c114, 0)),
          assetProperty: S.optional(__S(1825, __c114, 1)),
          list: S.optional(
            S.suspend(() => __S(1842, __c115, 2)).annotate({ identifier: "BindingValueList" }),
          ),
        }),
      ).annotate({ identifier: "ComputationModelDataBindingValue" });
    case 4:
      return S.Record(
        S.String,
        /*@__PURE__*/ S.suspend((): S.Schema<ComputationModelDataBindingValue> =>
          __S(1843, __c115, 3),
        )
          .annotate({ identifier: "ComputationModelDataBindingValue" })
          .pipe(S.optional),
      );
  }
}
function __c116(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          projectId: S.String,
          dashboardName: S.String,
          dashboardDescription: S.optional(S.String),
          dashboardDefinition: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(1536, __c96, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/dashboards" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateDashboardRequest" });
    case 1:
      return S.suspend(() => S.Struct({ dashboardId: S.String, dashboardArn: S.String })).annotate({
        identifier: "CreateDashboardResponse",
      });
  }
}
function __c117(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.optional(S.String),
          datasetName: S.String,
          datasetDescription: S.optional(S.String),
          datasetType: S.optional(S.String),
          datasetConfig: S.optional(__S(1889, __c118, 1)),
          workspaceName: S.optional(S.String),
          metadata: S.optional(__S(1536, __c96, 0)),
          datasetSource: __S(1892, __c118, 4),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(1536, __c96, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/datasets" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDatasetRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String,
          datasetArn: S.String,
          datasetStatus: __S(1632, __c102, 0),
        }),
      ).annotate({ identifier: "CreateDatasetResponse" });
  }
}
function __c118(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sessionStartTimestamp: __S(1056, __c66, 0),
          sessionEndTimestamp: __S(1056, __c66, 0),
        }),
      ).annotate({ identifier: "SessionConfig" });
    case 1:
      return S.suspend(() => S.Struct({ session: S.optional(__S(1888, __c118, 0)) })).annotate({
        identifier: "DatasetConfig",
      });
    case 2:
      return S.suspend(() => S.Struct({ knowledgeBaseArn: S.String, roleArn: S.String })).annotate({
        identifier: "KendraSourceDetail",
      });
    case 3:
      return S.suspend(() => S.Struct({ kendra: S.optional(__S(1890, __c118, 2)) })).annotate({
        identifier: "SourceDetail",
      });
    case 4:
      return S.suspend(() =>
        S.Struct({
          sourceType: S.String,
          sourceFormat: S.String,
          sourceDetail: S.optional(__S(1891, __c118, 3)),
        }),
      ).annotate({ identifier: "DatasetSource" });
  }
}
function __c119(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          destinationS3Uri: S.String,
          input: __S(1939, __c121, 3),
          jobName: S.optional(S.String),
          errorReportLocation: __S(1940, __c121, 4),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/workspaces/{workspaceName}/dataset-export-jobs" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateDatasetExportJobRequest" });
    case 1:
      return S.suspend(() => S.Struct({ jobId: S.String, workspaceName: S.String })).annotate({
        identifier: "CreateDatasetExportJobResponse",
      });
  }
}
function __c120(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ startTime: __S(1056, __c66, 0), endTime: __S(1056, __c66, 0) }),
      ).annotate({ identifier: "TrimSettings" });
  }
}
function __c121(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          timeSeriesId: S.optional(S.String),
          propertyAlias: S.optional(S.String),
          trimSettings: S.optional(__S(1920, __c120, 0)),
          formatSettings: S.optional(__S(1952, __c122, 0)),
        }),
      ).annotate({ identifier: "TimeseriesItem" });
    case 1:
      return S.Array(__S(1936, __c121, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String,
          trimSettings: S.optional(__S(1920, __c120, 0)),
          exportDataTypes: S.optional(__S(1312, __c82, 0)),
        }),
      ).annotate({ identifier: "DatasetItem" });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ timeseries: __S(1937, __c121, 1) }),
        /*@__PURE__*/ S.Struct({ dataset: __S(1938, __c121, 2) }),
      ]);
    case 4:
      return S.suspend(() => S.Struct({ s3Uri: S.String })).annotate({
        identifier: "ExportErrorReportLocation",
      });
  }
}
function __c122(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          framesPerSecond: S.optional(S.Number),
          widthInPixels: S.optional(S.Number),
          heightInPixels: S.optional(S.Number),
        }),
      ).annotate({ identifier: "FormatSettings" });
  }
}
function __c123(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          jobConfiguration: __S(1985, __c124, 1),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/workspaces/{workspaceName}/enrichment-jobs" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateEnrichmentJobRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          jobId: S.String,
          status: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "CreateEnrichmentJobResponse" });
  }
}
function __c124(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String,
          timeSeriesId: S.optional(S.String),
          propertyAlias: S.optional(S.String),
          trimSettings: __S(1920, __c120, 0),
        }),
      ).annotate({ identifier: "EventDetection" });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ eventDetection: __S(1984, __c124, 0) })]);
  }
}
function __c125(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayName: S.String,
          gatewayPlatform: __S(2019, __c126, 3),
          gatewayVersion: S.optional(S.String),
          tags: S.optional(__S(1536, __c96, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/20200301/gateways" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateGatewayRequest" });
    case 1:
      return S.suspend(() => S.Struct({ gatewayId: S.String, gatewayArn: S.String })).annotate({
        identifier: "CreateGatewayResponse",
      });
  }
}
function __c126(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ groupArn: S.String })).annotate({
        identifier: "Greengrass",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          coreDeviceThingName: S.String,
          coreDeviceOperatingSystem: S.optional(S.String),
        }),
      ).annotate({ identifier: "GreengrassV2" });
    case 2:
      return S.suspend(() => S.Struct({ iotCoreThingName: S.String })).annotate({
        identifier: "SiemensIE",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({
          greengrass: S.optional(__S(2016, __c126, 0)),
          greengrassV2: S.optional(__S(2017, __c126, 1)),
          siemensIE: S.optional(__S(2018, __c126, 2)),
        }),
      ).annotate({ identifier: "GatewayPlatform" });
  }
}
function __c127(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          pipelineName: S.String,
          description: S.optional(S.String),
          environmentVariables: S.optional(__S(2080, __c130, 0)),
          artifactsPersistenceConfiguration: S.optional(__S(2112, __c132, 0)),
          computations: __S(2097, __c131, 1),
          tags: S.optional(__S(1536, __c96, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/workspaces/{workspaceName}/pipelines" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreatePipelineRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          pipelineName: S.String,
          pipelineArn: S.String,
          version: S.String,
          status: __S(2064, __c129, 0),
        }),
      ).annotate({ identifier: "CreatePipelineResponse" });
  }
}
function __c128(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ code: S.optional(S.String), message: S.optional(S.String) }),
      ).annotate({ identifier: "ResourceError" });
  }
}
function __c129(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ error: S.optional(__S(2048, __c128, 0)), state: S.optional(S.String) }),
      ).annotate({ identifier: "ResourceStatus" });
  }
}
function __c130(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ SensitiveString.pipe(S.optional));
  }
}
function __c131(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          computeNodeName: S.String,
          taskName: S.String,
          environmentVariables: S.optional(__S(2080, __c130, 0)),
          dependsOn: S.optional(__S(1216, __c76, 0)),
        }),
      ).annotate({ identifier: "ComputeNode" });
    case 1:
      return S.Array(__S(2096, __c131, 0));
  }
}
function __c132(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ failedExecutionRetentionInHours: S.Number })).annotate({
        identifier: "ArtifactsPersistenceConfiguration",
      });
  }
}
function __c133(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          portalName: S.String,
          portalDescription: S.optional(S.String),
          portalContactEmail: SensitiveString,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          portalLogoImageFile: S.optional(__S(2144, __c134, 0)),
          roleArn: S.String,
          tags: S.optional(__S(1536, __c96, 0)),
          portalAuthMode: S.optional(S.String),
          notificationSenderEmail: S.optional(SensitiveString),
          alarms: S.optional(__S(2176, __c136, 0)),
          portalType: S.optional(S.String),
          portalTypeConfiguration: S.optional(__S(2178, __c136, 2)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/portals" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreatePortalRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          portalId: S.String,
          portalArn: S.String,
          portalStartUrl: S.String,
          portalStatus: __S(2160, __c135, 0),
          ssoApplicationId: S.String,
        }),
      ).annotate({ identifier: "CreatePortalResponse" });
  }
}
function __c134(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ data: T.Blob, type: S.String })).annotate({
        identifier: "ImageFile",
      });
  }
}
function __c135(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ state: S.String, error: S.optional(__S(2048, __c128, 0)) }),
      ).annotate({ identifier: "PortalStatus" });
  }
}
function __c136(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ alarmRoleArn: S.String, notificationLambdaArn: S.optional(S.String) }),
      ).annotate({ identifier: "Alarms" });
    case 1:
      return S.suspend(() => S.Struct({ portalTools: S.optional(__S(1216, __c76, 0)) })).annotate({
        identifier: "PortalTypeEntry",
      });
    case 2:
      return S.Record(S.String, /*@__PURE__*/ __S(2177, __c136, 1).pipe(S.optional));
  }
}
function __c137(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          portalId: S.String,
          projectName: S.String,
          projectDescription: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(1536, __c96, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/projects" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateProjectRequest" });
    case 1:
      return S.suspend(() => S.Struct({ projectId: S.String, projectArn: S.String })).annotate({
        identifier: "CreateProjectResponse",
      });
  }
}
function __c138(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          taskName: S.String,
          description: S.optional(S.String),
          taskConfiguration: __S(2243, __c140, 3),
          tags: S.optional(__S(1536, __c96, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/workspaces/{workspaceName}/tasks" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateTaskRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          taskName: S.String,
          taskArn: S.String,
          version: S.String,
          status: __S(2064, __c129, 0),
        }),
      ).annotate({ identifier: "CreateTaskResponse" });
  }
}
function __c139(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ accessPointArn: S.String, prefix: S.optional(S.String) }),
      ).annotate({ identifier: "S3AccessPointSource" });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ s3AccessPoint: __S(2224, __c139, 0) })]);
    case 2:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          relativePath: S.String,
          source: __S(2225, __c139, 1),
          storageType: S.String,
        }),
      ).annotate({ identifier: "Mount" });
    case 3:
      return S.Array(__S(2226, __c139, 2));
  }
}
function __c140(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ storageClass: S.String, storageSizeInGiB: S.Number }),
      ).annotate({ identifier: "EphemeralStorageConfiguration" });
    case 1:
      return S.Array(SensitiveString);
    case 2:
      return S.suspend(() =>
        S.Struct({
          ecrUri: SensitiveString,
          taskExecutionRole: SensitiveString,
          processingType: S.String,
          processingUnit: S.String,
          ephemeralStorageConfiguration: S.optional(__S(2240, __c140, 0)),
          command: S.optional(__S(2241, __c140, 1)),
          timeoutSeconds: S.optional(S.Number),
          environmentVariables: S.optional(__S(2080, __c130, 0)),
          mounts: S.optional(__S(2227, __c139, 3)),
        }),
      ).annotate({ identifier: "ContainerTaskConfiguration" });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ containerTaskConfiguration: __S(2242, __c140, 2) }),
      ]);
  }
}
function __c141(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String,
          workspaceDescription: S.optional(S.String),
          encryptionConfiguration: __S(2272, __c142, 0),
          tags: S.optional(__S(1536, __c96, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/workspaces" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateWorkspaceRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String,
          workspaceArn: S.String,
          workspaceStatus: __S(2288, __c143, 0),
        }),
      ).annotate({ identifier: "CreateWorkspaceResponse" });
  }
}
function __c142(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ encryptionType: S.String, kmsKeyId: S.optional(S.String) }),
      ).annotate({ identifier: "WorkspaceEncryptionConfiguration" });
  }
}
function __c143(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ state: S.String, error: S.optional(__S(1616, __c101, 0)) }),
      ).annotate({ identifier: "WorkspaceStatus" });
  }
}
function __c144(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          accessPolicyId: S.String.pipe(T.HttpLabel("accessPolicyId")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/access-policies/{accessPolicyId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAccessPolicyRequest" });
  }
}
function __c145(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          id: S.String.pipe(T.HttpLabel("id")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/workspaces/{workspaceName}/applications/{id}" }),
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
function __c146(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/assets/{assetId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAssetRequest" });
  }
}
function __c147(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ assetId: S.optional(S.String), assetStatus: __S(1632, __c102, 0) }),
      ).annotate({ identifier: "DeleteAssetResponse" });
  }
}
function __c148(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String.pipe(T.HttpLabel("assetModelId")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
          ifMatch: S.optional(S.String).pipe(T.HttpHeader("If-Match")),
          ifNoneMatch: S.optional(S.String).pipe(T.HttpHeader("If-None-Match")),
          matchForVersionType: S.optional(S.String).pipe(T.HttpHeader("Match-For-Version-Type")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/asset-models/{assetModelId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAssetModelRequest" });
  }
}
function __c149(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ assetModelId: S.optional(S.String), assetModelStatus: __S(1632, __c102, 0) }),
      ).annotate({ identifier: "DeleteAssetModelResponse" });
  }
}
function __c150(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String.pipe(T.HttpLabel("assetModelId")),
          assetModelCompositeModelId: S.String.pipe(T.HttpLabel("assetModelCompositeModelId")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
          ifMatch: S.optional(S.String).pipe(T.HttpHeader("If-Match")),
          ifNoneMatch: S.optional(S.String).pipe(T.HttpHeader("If-None-Match")),
          matchForVersionType: S.optional(S.String).pipe(T.HttpHeader("Match-For-Version-Type")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/asset-models/{assetModelId}/composite-models/{assetModelCompositeModelId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAssetModelCompositeModelRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ assetModelStatus: __S(1632, __c102, 0), assetModelId: S.optional(S.String) }),
      ).annotate({ identifier: "DeleteAssetModelCompositeModelResponse" });
  }
}
function __c151(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String.pipe(T.HttpLabel("assetModelId")),
          interfaceAssetModelId: S.String.pipe(T.HttpLabel("interfaceAssetModelId")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/asset-models/{assetModelId}/interface/{interfaceAssetModelId}/asset-model-interface-relationship",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAssetModelInterfaceRelationshipRequest" });
  }
}
function __c152(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String,
          interfaceAssetModelId: S.String,
          assetModelArn: S.String,
          assetModelStatus: __S(1632, __c102, 0),
        }),
      ).annotate({ identifier: "DeleteAssetModelInterfaceRelationshipResponse" });
  }
}
function __c153(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          computationModelId: S.String.pipe(T.HttpLabel("computationModelId")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/computation-models/{computationModelId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteComputationModelRequest" });
  }
}
function __c154(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ computationModelStatus: __S(1632, __c102, 0) })).annotate({
        identifier: "DeleteComputationModelResponse",
      });
  }
}
function __c155(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          dashboardId: S.String.pipe(T.HttpLabel("dashboardId")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/dashboards/{dashboardId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteDashboardRequest" });
  }
}
function __c156(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
          workspaceName: S.optional(S.String).pipe(T.HttpQuery("workspaceName")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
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
      return S.suspend(() => S.Struct({ datasetStatus: __S(1632, __c102, 0) })).annotate({
        identifier: "DeleteDatasetResponse",
      });
  }
}
function __c157(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ gatewayId: S.String.pipe(T.HttpLabel("gatewayId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/20200301/gateways/{gatewayId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteGatewayRequest" });
  }
}
function __c158(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          pipelineName: S.String.pipe(T.HttpLabel("pipelineName")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/workspaces/{workspaceName}/pipelines/{pipelineName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeletePipelineRequest" });
  }
}
function __c159(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ status: __S(2064, __c129, 0) })).annotate({
        identifier: "DeletePipelineResponse",
      });
  }
}
function __c160(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          pipelineName: S.String.pipe(T.HttpLabel("pipelineName")),
          pipelineExecutionId: S.String.pipe(T.HttpLabel("pipelineExecutionId")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/workspaces/{workspaceName}/pipelines/{pipelineName}/executions/{pipelineExecutionId}/artifacts",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeletePipelineExecutionArtifactsRequest" });
    case 1:
      return S.suspend(() => S.Struct({ artifactsPersistenceStatus: S.String })).annotate({
        identifier: "DeletePipelineExecutionArtifactsResponse",
      });
  }
}
function __c161(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          portalId: S.String.pipe(T.HttpLabel("portalId")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/portals/{portalId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeletePortalRequest" });
  }
}
function __c162(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ portalStatus: __S(2160, __c135, 0) })).annotate({
        identifier: "DeletePortalResponse",
      });
  }
}
function __c163(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          projectId: S.String.pipe(T.HttpLabel("projectId")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/projects/{projectId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteProjectRequest" });
  }
}
function __c164(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          taskName: S.String.pipe(T.HttpLabel("taskName")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/workspaces/{workspaceName}/tasks/{taskName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteTaskRequest" });
  }
}
function __c165(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          alias: S.optional(S.String).pipe(T.HttpQuery("alias")),
          assetId: S.optional(S.String).pipe(T.HttpQuery("assetId")),
          propertyId: S.optional(S.String).pipe(T.HttpQuery("propertyId")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          workspaceName: S.optional(S.String).pipe(T.HttpQuery("workspaceName")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/timeseries/delete" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteTimeSeriesRequest" });
  }
}
function __c166(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/workspaces/{workspaceName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteWorkspaceRequest" });
  }
}
function __c167(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ workspaceStatus: __S(2288, __c143, 0) })).annotate({
        identifier: "DeleteWorkspaceResponse",
      });
  }
}
function __c168(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ accessPolicyId: S.String.pipe(T.HttpLabel("accessPolicyId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/access-policies/{accessPolicyId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeAccessPolicyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          accessPolicyId: S.String,
          accessPolicyArn: S.String,
          accessPolicyIdentity: __S(1553, __c97, 1),
          accessPolicyResource: __S(1554, __c97, 2),
          accessPolicyPermission: S.String,
          accessPolicyCreationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          accessPolicyLastUpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "DescribeAccessPolicyResponse" });
  }
}
function __c169(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ actionId: S.String.pipe(T.HttpLabel("actionId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/actions/{actionId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeActionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          actionId: S.String,
          targetResource: __S(2736, __c171, 0),
          actionDefinitionId: S.String,
          actionPayload: __S(2752, __c172, 0),
          executionTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          resolveTo: S.optional(__S(2720, __c170, 0)),
        }),
      ).annotate({ identifier: "DescribeActionResponse" });
  }
}
function __c170(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ assetId: S.String })).annotate({ identifier: "ResolveTo" });
  }
}
function __c171(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ assetId: S.optional(S.String), computationModelId: S.optional(S.String) }),
      ).annotate({ identifier: "TargetResource" });
  }
}
function __c172(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ stringValue: S.String })).annotate({
        identifier: "ActionPayload",
      });
  }
}
function __c173(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          id: S.String.pipe(T.HttpLabel("id")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/workspaces/{workspaceName}/applications/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeApplicationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          dnsSubdomain: S.String,
          description: S.optional(S.String),
          id: S.String,
          idcApplicationArn: S.String,
          name: S.String,
          status: S.String,
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          workspaceName: S.String,
        }),
      ).annotate({ identifier: "DescribeApplicationResponse" });
  }
}
function __c174(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          excludeProperties: S.optional(S.Boolean).pipe(T.HttpQuery("excludeProperties")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/assets/{assetId}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeAssetRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          type: S.String,
          properties: __S(2817, __c176, 1),
          id: S.optional(S.String),
          externalId: S.optional(S.String),
        }),
      ).annotate({ identifier: "AssetCompositeModel" });
    case 2:
      return S.Array(__S(2785, __c174, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          assetId: S.String,
          assetExternalId: S.optional(S.String),
          assetArn: S.String,
          assetName: S.String,
          assetModelId: S.String,
          assetProperties: __S(2817, __c176, 1),
          assetHierarchies: __S(2801, __c175, 1),
          assetCompositeModels: S.optional(__S(2786, __c174, 2)),
          assetCreationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          assetLastUpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          assetStatus: __S(1632, __c102, 0),
          assetDescription: S.optional(S.String),
          assetCompositeModelSummaries: S.optional(__S(2819, __c176, 3)),
        }),
      ).annotate({ identifier: "DescribeAssetResponse" });
  }
}
function __c175(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.optional(S.String), externalId: S.optional(S.String), name: S.String }),
      ).annotate({ identifier: "AssetHierarchy" });
    case 1:
      return S.Array(__S(2800, __c175, 0));
  }
}
function __c176(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          externalId: S.optional(S.String),
          name: S.String,
          alias: S.optional(S.String),
          notification: S.optional(__S(2832, __c177, 0)),
          dataType: S.String,
          dataTypeSpec: S.optional(S.String),
          unit: S.optional(S.String),
          path: S.optional(__S(1713, __c107, 1)),
        }),
      ).annotate({ identifier: "AssetProperty" });
    case 1:
      return S.Array(__S(2816, __c176, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          externalId: S.optional(S.String),
          name: S.String,
          type: S.String,
          description: S.String,
          path: __S(1713, __c107, 1),
        }),
      ).annotate({ identifier: "AssetCompositeModelSummary" });
    case 3:
      return S.Array(__S(2818, __c176, 2));
  }
}
function __c177(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ topic: S.String, state: S.String })).annotate({
        identifier: "PropertyNotification",
      });
  }
}
function __c178(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          assetCompositeModelId: S.String.pipe(T.HttpLabel("assetCompositeModelId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/assets/{assetId}/composite-models/{assetCompositeModelId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeAssetCompositeModelRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          assetId: S.String,
          assetCompositeModelId: S.String,
          assetCompositeModelExternalId: S.optional(S.String),
          assetCompositeModelPath: __S(1713, __c107, 1),
          assetCompositeModelName: S.String,
          assetCompositeModelDescription: S.String,
          assetCompositeModelType: S.String,
          assetCompositeModelProperties: __S(2817, __c176, 1),
          assetCompositeModelSummaries: __S(2819, __c176, 3),
          actionDefinitions: S.optional(__S(2865, __c179, 1)),
        }),
      ).annotate({ identifier: "DescribeAssetCompositeModelResponse" });
  }
}
function __c179(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ actionDefinitionId: S.String, actionName: S.String, actionType: S.String }),
      ).annotate({ identifier: "ActionDefinition" });
    case 1:
      return S.Array(__S(2864, __c179, 0));
  }
}
function __c180(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String.pipe(T.HttpLabel("assetModelId")),
          excludeProperties: S.optional(S.Boolean).pipe(T.HttpQuery("excludeProperties")),
          assetModelVersion: S.optional(S.String).pipe(T.HttpQuery("assetModelVersion")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/asset-models/{assetModelId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeAssetModelRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String,
          assetModelExternalId: S.optional(S.String),
          assetModelArn: S.String,
          assetModelName: S.String,
          assetModelType: S.optional(S.String),
          assetModelDescription: S.String,
          assetModelProperties: __S(2945, __c184, 1),
          assetModelHierarchies: __S(1745, __c109, 1),
          assetModelCompositeModels: S.optional(__S(2913, __c182, 1)),
          assetModelCompositeModelSummaries: S.optional(__S(2929, __c183, 1)),
          assetModelCreationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          assetModelLastUpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          assetModelStatus: __S(1632, __c102, 0),
          assetModelVersion: S.optional(S.String),
          interfaceDetails: S.optional(__S(2896, __c181, 0)),
          eTag: S.optional(S.String).pipe(T.HttpHeader("ETag")),
        }),
      ).annotate({ identifier: "DescribeAssetModelResponse" });
  }
}
function __c181(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(1568, __c98, 0));
  }
}
function __c182(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          type: S.String,
          properties: S.optional(__S(2945, __c184, 1)),
          id: S.optional(S.String),
          externalId: S.optional(S.String),
        }),
      ).annotate({ identifier: "AssetModelCompositeModel" });
    case 1:
      return S.Array(__S(2912, __c182, 0));
  }
}
function __c183(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          externalId: S.optional(S.String),
          name: S.String,
          type: S.String,
          description: S.optional(S.String),
          path: S.optional(__S(1713, __c107, 1)),
        }),
      ).annotate({ identifier: "AssetModelCompositeModelSummary" });
    case 1:
      return S.Array(__S(2928, __c183, 0));
  }
}
function __c184(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          externalId: S.optional(S.String),
          name: S.String,
          dataType: S.String,
          dataTypeSpec: S.optional(S.String),
          unit: S.optional(S.String),
          type: __S(1740, __c108, 12),
          path: S.optional(__S(1713, __c107, 1)),
        }),
      ).annotate({ identifier: "AssetModelProperty" });
    case 1:
      return S.Array(__S(2944, __c184, 0));
  }
}
function __c185(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String.pipe(T.HttpLabel("assetModelId")),
          assetModelCompositeModelId: S.String.pipe(T.HttpLabel("assetModelCompositeModelId")),
          assetModelVersion: S.optional(S.String).pipe(T.HttpQuery("assetModelVersion")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/asset-models/{assetModelId}/composite-models/{assetModelCompositeModelId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeAssetModelCompositeModelRequest" });
    case 1:
      return S.suspend(() => S.Struct({ id: S.optional(S.String) })).annotate({
        identifier: "CompositionRelationshipItem",
      });
    case 2:
      return S.Array(__S(2961, __c185, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ compositionRelationship: S.optional(__S(2962, __c185, 2)) }),
      ).annotate({ identifier: "CompositionDetails" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String,
          assetModelCompositeModelId: S.String,
          assetModelCompositeModelExternalId: S.optional(S.String),
          assetModelCompositeModelPath: __S(1713, __c107, 1),
          assetModelCompositeModelName: S.String,
          assetModelCompositeModelDescription: S.String,
          assetModelCompositeModelType: S.String,
          assetModelCompositeModelProperties: __S(2945, __c184, 1),
          compositionDetails: S.optional(__S(2963, __c185, 3)),
          assetModelCompositeModelSummaries: __S(2929, __c183, 1),
          actionDefinitions: S.optional(__S(2865, __c179, 1)),
        }),
      ).annotate({ identifier: "DescribeAssetModelCompositeModelResponse" });
  }
}
function __c186(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String.pipe(T.HttpLabel("assetModelId")),
          interfaceAssetModelId: S.String.pipe(T.HttpLabel("interfaceAssetModelId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/asset-models/{assetModelId}/interface/{interfaceAssetModelId}/asset-model-interface-relationship",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeAssetModelInterfaceRelationshipRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ assetModelHierarchyId: S.String, interfaceAssetModelHierarchyId: S.String }),
      ).annotate({ identifier: "HierarchyMapping" });
    case 2:
      return S.Array(__S(2977, __c186, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          assetModelId: S.String,
          interfaceAssetModelId: S.String,
          propertyMappings: __S(2993, __c187, 1),
          hierarchyMappings: __S(2978, __c186, 2),
        }),
      ).annotate({ identifier: "DescribeAssetModelInterfaceRelationshipResponse" });
  }
}
function __c187(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ assetModelPropertyId: S.String, interfaceAssetModelPropertyId: S.String }),
      ).annotate({ identifier: "PropertyMapping" });
    case 1:
      return S.Array(__S(2992, __c187, 0));
  }
}
function __c188(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          propertyId: S.String.pipe(T.HttpLabel("propertyId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/assets/{assetId}/properties/{propertyId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeAssetPropertyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          externalId: S.optional(S.String),
          name: S.String,
          alias: S.optional(S.String),
          notification: S.optional(__S(2832, __c177, 0)),
          dataType: S.String,
          unit: S.optional(S.String),
          type: S.optional(__S(1740, __c108, 12)),
          path: S.optional(__S(1713, __c107, 1)),
        }),
      ).annotate({ identifier: "Property" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          type: S.String,
          assetProperty: __S(3009, __c188, 1),
          id: S.optional(S.String),
          externalId: S.optional(S.String),
        }),
      ).annotate({ identifier: "CompositeModelProperty" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          assetId: S.String,
          assetExternalId: S.optional(S.String),
          assetName: S.String,
          assetModelId: S.String,
          assetProperty: S.optional(__S(3009, __c188, 1)),
          compositeModel: S.optional(__S(3010, __c188, 2)),
        }),
      ).annotate({ identifier: "DescribeAssetPropertyResponse" });
  }
}
function __c189(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          jobId: S.String.pipe(T.HttpLabel("jobId")),
          workspaceName: S.optional(S.String).pipe(T.HttpQuery("workspaceName")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/jobs/{jobId}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeBulkImportJobRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          jobId: S.String,
          jobName: S.String,
          jobStatus: S.String,
          jobRoleArn: S.String,
          files: __S(1795, __c112, 3),
          errorReportLocation: __S(1796, __c112, 4),
          jobConfiguration: S.optional(__S(1797, __c112, 5)),
          jobCreationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          jobLastUpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          adaptiveIngestion: S.optional(S.Boolean),
          deleteFilesAfterImport: S.optional(S.Boolean),
          datasetId: S.optional(S.String),
          workspaceName: S.optional(S.String),
        }),
      ).annotate({ identifier: "DescribeBulkImportJobResponse" });
  }
}
function __c190(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          computationModelId: S.String.pipe(T.HttpLabel("computationModelId")),
          computationModelVersion: S.optional(S.String).pipe(
            T.HttpQuery("computationModelVersion"),
          ),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/computation-models/{computationModelId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeComputationModelRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          computationModelId: S.String,
          computationModelArn: S.String,
          computationModelName: S.String,
          computationModelDescription: S.optional(S.String),
          computationModelConfiguration: __S(1841, __c115, 1),
          computationModelDataBinding: __S(1844, __c115, 4),
          computationModelCreationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          computationModelLastUpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          computationModelStatus: __S(1632, __c102, 0),
          computationModelVersion: S.String,
          actionDefinitions: __S(2865, __c179, 1),
        }),
      ).annotate({ identifier: "DescribeComputationModelResponse" });
  }
}
function __c191(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          computationModelId: S.String.pipe(T.HttpLabel("computationModelId")),
          resolveToResourceType: S.optional(S.String).pipe(T.HttpQuery("resolveToResourceType")),
          resolveToResourceId: S.optional(S.String).pipe(T.HttpQuery("resolveToResourceId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/computation-models/{computationModelId}/execution-summary",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeComputationModelExecutionSummaryRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          computationModelId: S.String,
          resolveTo: S.optional(__S(2720, __c170, 0)),
          computationModelExecutionSummary: __S(1536, __c96, 0),
        }),
      ).annotate({ identifier: "DescribeComputationModelExecutionSummaryResponse" });
  }
}
function __c192(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ dashboardId: S.String.pipe(T.HttpLabel("dashboardId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/dashboards/{dashboardId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeDashboardRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          dashboardId: S.String,
          dashboardArn: S.String,
          dashboardName: S.String,
          projectId: S.String,
          dashboardDescription: S.optional(S.String),
          dashboardDefinition: S.String,
          dashboardCreationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          dashboardLastUpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "DescribeDashboardResponse" });
  }
}
function __c193(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
          workspaceName: S.optional(S.String).pipe(T.HttpQuery("workspaceName")),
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
      ).annotate({ identifier: "DescribeDatasetRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String,
          datasetArn: S.String,
          datasetName: S.String,
          datasetDescription: S.String,
          datasetType: S.optional(S.String),
          datasetConfig: S.optional(__S(1889, __c118, 1)),
          workspaceName: S.optional(S.String),
          metadata: S.optional(__S(1536, __c96, 0)),
          datasetSource: __S(1892, __c118, 4),
          datasetStatus: __S(1632, __c102, 0),
          datasetCreationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          datasetLastUpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          datasetVersion: S.optional(S.String),
          enrichmentStatus: S.optional(__S(3120, __c195, 0)),
        }),
      ).annotate({ identifier: "DescribeDatasetResponse" });
  }
}
function __c194(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          status: S.String,
          lastEnrichedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "DatasetEnrichmentEntry" });
  }
}
function __c195(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ video: S.optional(__S(3104, __c194, 0)) })).annotate({
        identifier: "DatasetEnrichment",
      });
  }
}
function __c196(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          jobId: S.String.pipe(T.HttpLabel("jobId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/workspaces/{workspaceName}/dataset-export-jobs/{jobId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeDatasetExportJobRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          jobId: S.String,
          workspaceName: S.String,
          jobName: S.optional(S.String),
          status: S.String,
          startedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          completedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          destinationS3Uri: S.String,
          errorReportLocation: __S(1940, __c121, 4),
          input: __S(1939, __c121, 3),
        }),
      ).annotate({ identifier: "DescribeDatasetExportJobResponse" });
  }
}
function __c197(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/configuration/account/encryption" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeDefaultEncryptionConfigurationRequest" });
  }
}
function __c198(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          encryptionType: S.String,
          kmsKeyArn: S.optional(S.String),
          configurationStatus: __S(2288, __c143, 0),
        }),
      ).annotate({ identifier: "DescribeDefaultEncryptionConfigurationResponse" });
  }
}
function __c199(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          jobId: S.String.pipe(T.HttpLabel("jobId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/workspaces/{workspaceName}/enrichment-jobs/{jobId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeEnrichmentJobRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          jobId: S.String,
          status: S.String,
          workspaceName: S.String,
          jobType: S.String,
          jobConfiguration: __S(1985, __c124, 1),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          completedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          cancelledAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          failureMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "DescribeEnrichmentJobResponse" });
  }
}
function __c200(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ executionId: S.String.pipe(T.HttpLabel("executionId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/executions/{executionId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeExecutionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          executionId: S.String,
          actionType: S.optional(S.String),
          targetResource: __S(2736, __c171, 0),
          targetResourceVersion: S.String,
          resolveTo: S.optional(__S(2720, __c170, 0)),
          executionStartTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          executionEndTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          executionStatus: __S(1472, __c92, 0),
          executionResult: S.optional(__S(1536, __c96, 0)),
          executionDetails: S.optional(__S(1536, __c96, 0)),
          executionEntityVersion: S.optional(S.String),
        }),
      ).annotate({ identifier: "DescribeExecutionResponse" });
  }
}
function __c201(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ gatewayId: S.String.pipe(T.HttpLabel("gatewayId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/20200301/gateways/{gatewayId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeGatewayRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          gatewayId: S.String,
          gatewayName: S.String,
          gatewayArn: S.String,
          gatewayPlatform: S.optional(__S(2019, __c126, 3)),
          gatewayVersion: S.optional(S.String),
          gatewayCapabilitySummaries: __S(3232, __c202, 0),
          creationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          lastUpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "DescribeGatewayResponse" });
  }
}
function __c202(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(3248, __c203, 0));
  }
}
function __c203(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ capabilityNamespace: S.String, capabilitySyncStatus: S.String }),
      ).annotate({ identifier: "GatewayCapabilitySummary" });
  }
}
function __c204(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayId: S.String.pipe(T.HttpLabel("gatewayId")),
          capabilityNamespace: S.String.pipe(T.HttpLabel("capabilityNamespace")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/20200301/gateways/{gatewayId}/capability/{capabilityNamespace}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeGatewayCapabilityConfigurationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          gatewayId: S.String,
          capabilityNamespace: S.String,
          capabilityConfiguration: S.String,
          capabilitySyncStatus: S.String,
        }),
      ).annotate({ identifier: "DescribeGatewayCapabilityConfigurationResponse" });
  }
}
function __c205(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ workspaceName: S.optional(S.String).pipe(T.HttpQuery("workspaceName")) }).pipe(
          T.all(T.Http({ method: "GET", uri: "/logging" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeLoggingOptionsRequest" });
    case 1:
      return S.suspend(() => S.Struct({ loggingOptions: __S(3296, __c206, 0) })).annotate({
        identifier: "DescribeLoggingOptionsResponse",
      });
  }
}
function __c206(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ level: S.String })).annotate({
        identifier: "LoggingOptions",
      });
  }
}
function __c207(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          pipelineName: S.String.pipe(T.HttpLabel("pipelineName")),
          pipelineVersion: S.optional(S.String).pipe(T.HttpQuery("version")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/workspaces/{workspaceName}/pipelines/{pipelineName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribePipelineRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          pipelineName: S.String,
          workspaceName: S.String,
          description: S.optional(S.String),
          pipelineArn: S.String,
          version: S.String,
          environmentVariables: S.optional(__S(2080, __c130, 0)),
          artifactsPersistenceConfiguration: S.optional(__S(2112, __c132, 0)),
          computations: __S(2097, __c131, 1),
          status: __S(2064, __c129, 0),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "DescribePipelineResponse" });
  }
}
function __c208(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          pipelineName: S.String.pipe(T.HttpLabel("pipelineName")),
          pipelineExecutionId: S.String.pipe(T.HttpLabel("pipelineExecutionId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/workspaces/{workspaceName}/pipelines/{pipelineName}/executions/{pipelineExecutionId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribePipelineExecutionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ state: S.String, stateDetails: S.optional(__S(1664, __c104, 0)) }),
      ).annotate({ identifier: "ComputeNodeExecutionStatus" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          computeNodeName: S.String,
          taskName: S.String,
          taskArn: S.String,
          taskVersion: S.String,
          attemptNumber: S.optional(S.Number),
          dependsOn: __S(1216, __c76, 0),
          status: __S(3329, __c208, 1),
          startTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          endTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          executionEnvironmentVariables: S.optional(__S(2080, __c130, 0)),
          executionMounts: S.optional(__S(2227, __c139, 3)),
        }),
      ).annotate({ identifier: "ComputeNodeExecutionDetails" });
    case 3:
      return S.Array(__S(3330, __c208, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          pipelineExecutionId: S.String,
          pipelineName: S.String,
          workspaceName: S.String,
          pipelineVersion: S.String,
          status: __S(3345, __c209, 1),
          startTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          endTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          requestEnvironmentVariables: __S(3361, __c210, 1),
          requestMountOverrides: S.optional(__S(3363, __c210, 3)),
          executionPriority: S.optional(S.Number),
          artifactsPersistenceConfiguration: S.optional(__S(2112, __c132, 0)),
          artifactsPersistenceStatus: S.optional(S.String),
          artifactsPersistenceExpiresAt: S.optional(
            S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          ),
          computeNodeExecutionDetails: __S(3331, __c208, 3),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "DescribePipelineExecutionResponse" });
  }
}
function __c209(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          code: S.optional(S.String),
          message: S.String,
          details: S.optional(__S(1648, __c103, 0)),
        }),
      ).annotate({ identifier: "PipelineExecutionStateDetails" });
    case 1:
      return S.suspend(() =>
        S.Struct({ state: S.String, stateDetails: S.optional(__S(3344, __c209, 0)) }),
      ).annotate({ identifier: "PipelineExecutionStatus" });
  }
}
function __c210(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ __S(2080, __c130, 0).pipe(S.optional));
    case 1:
      return S.suspend(() =>
        S.Struct({
          global: S.optional(__S(2080, __c130, 0)),
          computeNodes: S.optional(__S(3360, __c210, 0)),
        }),
      ).annotate({ identifier: "ExecutionEnvironmentVariables" });
    case 2:
      return S.Record(S.String, /*@__PURE__*/ __S(2227, __c139, 3).pipe(S.optional));
    case 3:
      return S.suspend(() => S.Struct({ computeNodes: __S(3362, __c210, 2) })).annotate({
        identifier: "MountOverrides",
      });
  }
}
function __c211(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ portalId: S.String.pipe(T.HttpLabel("portalId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/portals/{portalId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribePortalRequest" });
    case 1:
      return S.suspend(() => S.Struct({ id: S.String, url: S.String })).annotate({
        identifier: "ImageLocation",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          portalId: S.String,
          portalArn: S.String,
          portalName: S.String,
          portalDescription: S.optional(S.String),
          portalClientId: S.String,
          portalStartUrl: S.String,
          portalContactEmail: SensitiveString,
          portalStatus: __S(2160, __c135, 0),
          portalCreationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          portalLastUpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          portalLogoImageLocation: S.optional(__S(3377, __c211, 1)),
          roleArn: S.optional(S.String),
          portalAuthMode: S.optional(S.String),
          notificationSenderEmail: S.optional(SensitiveString),
          alarms: S.optional(__S(2176, __c136, 0)),
          portalType: S.optional(S.String),
          portalTypeConfiguration: S.optional(__S(2178, __c136, 2)),
        }),
      ).annotate({ identifier: "DescribePortalResponse" });
  }
}
function __c212(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ projectId: S.String.pipe(T.HttpLabel("projectId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/projects/{projectId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeProjectRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          projectId: S.String,
          projectArn: S.String,
          projectName: S.String,
          portalId: S.String,
          projectDescription: S.optional(S.String),
          projectCreationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          projectLastUpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "DescribeProjectResponse" });
  }
}
function __c213(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          queryId: S.String.pipe(T.HttpLabel("queryId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/workspaces/{workspaceName}/queries/{queryId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeQueryRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ rowCount: S.Number, bytesScanned: S.Number, executionTimeInMillis: S.Number }),
      ).annotate({ identifier: "QueryStatistics" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          queryId: S.String,
          status: S.String,
          submittedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          completedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          statistics: S.optional(__S(3409, __c213, 1)),
          errorMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "DescribeQueryResponse" });
  }
}
function __c214(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          searchId: S.String.pipe(T.HttpLabel("searchId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/workspaces/{workspaceName}/searches/{searchId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeSearchRequest" });
  }
}
function __c215(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          searchId: S.String,
          workspaceName: S.String,
          status: S.String,
          queryStatement: SensitiveString,
          searchType: S.String,
          statusReason: S.optional(S.String),
          startedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          groupId: S.optional(S.String),
        }),
      ).annotate({ identifier: "DescribeSearchResponse" });
  }
}
function __c216(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/configuration/account/storage" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeStorageConfigurationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          storageType: S.String,
          multiLayerStorage: S.optional(__S(3473, __c217, 1)),
          disassociatedDataStorage: S.optional(S.String),
          retentionPeriod: S.optional(__S(3474, __c217, 2)),
          configurationStatus: __S(2288, __c143, 0),
          lastUpdateDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          warmTier: S.optional(S.String),
          warmTierRetentionPeriod: S.optional(__S(3474, __c217, 2)),
          disallowIngestNullNaN: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "DescribeStorageConfigurationResponse" });
  }
}
function __c217(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ s3ResourceArn: S.String, roleArn: S.String })).annotate({
        identifier: "CustomerManagedS3Storage",
      });
    case 1:
      return S.suspend(() => S.Struct({ customerManagedS3Storage: __S(3472, __c217, 0) })).annotate(
        { identifier: "MultiLayerStorage" },
      );
    case 2:
      return S.suspend(() =>
        S.Struct({ numberOfDays: S.optional(S.Number), unlimited: S.optional(S.Boolean) }),
      ).annotate({ identifier: "RetentionPeriod" });
  }
}
function __c218(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String.pipe(T.HttpLabel("workspaceName")),
          taskName: S.String.pipe(T.HttpLabel("taskName")),
          taskVersion: S.optional(S.String).pipe(T.HttpQuery("version")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/workspaces/{workspaceName}/tasks/{taskName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeTaskRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          workspaceName: S.String,
          taskName: S.String,
          description: S.optional(S.String),
          taskArn: S.String,
          version: S.String,
          taskConfiguration: __S(2243, __c140, 3),
          status: __S(2064, __c129, 0),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "DescribeTaskResponse" });
  }
}
function __c219(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          alias: S.optional(S.String).pipe(T.HttpQuery("alias")),
          assetId: S.optional(S.String).pipe(T.HttpQuery("assetId")),
          propertyId: S.optional(S.String).pipe(T.HttpQuery("propertyId")),
          workspaceName: S.optional(S.String).pipe(T.HttpQuery("workspaceName")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/timeseries/describe" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeTimeSeriesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          assetId: S.optional(S.String),
          propertyId: S.optional(S.String),
          alias: S.optional(S.String),
          timeSeriesId: S.String,
          dataType: S.String,
          dataTypeSpec: S.optional(S.String),
          timeSeriesCreationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          timeSeriesLastUpdateDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          timeSeriesArn: S.String,
          workspaceName: S.optional(S.String),
        }),
      ).annotate({ identifier: "DescribeTimeSeriesResponse" });
  }
}
function __c220(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ workspaceName: S.String.pipe(T.HttpLabel("workspaceName")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/workspaces/{workspaceName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeWorkspaceRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ encryptionType: S.String, kmsKeyArn: S.optional(S.String) }),
      ).annotate({ identifier: "WorkspaceEncryptionConfigurationInfo" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          workspaceArn: S.String,
          workspaceName: S.String,
          workspaceDescription: S.optional(S.String),
          workspaceStatus: __S(2288, __c143, 0),
          encryptionConfiguration: S.optional(__S(3521, __c220, 1)),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "DescribeWorkspaceResponse" });
  }
}
function __c221(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          hierarchyId: S.String,
          childAssetId: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/assets/{assetId}/disassociate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DisassociateAssetsRequest" });
  }
}
function __c222(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          alias: S.String.pipe(T.HttpQuery("alias")),
          assetId: S.String.pipe(T.HttpQuery("assetId")),
          propertyId: S.String.pipe(T.HttpQuery("propertyId")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/timeseries/disassociate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DisassociateTimeSeriesFromAssetPropertyRequest" });
  }
}
function __c223(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          targetResource: __S(2736, __c171, 0),
          actionDefinitionId: S.String,
          actionPayload: __S(2752, __c172, 0),
          clientToken: S.optional(S.String),
          resolveTo: S.optional(__S(2720, __c170, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/actions" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ExecuteActionRequest" });
    case 1:
      return S.suspend(() => S.Struct({ actionId: S.String })).annotate({
        identifier: "ExecuteActionResponse",
      });
  }
}
function __c224(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          queryStatement: SensitiveString,
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/queries/execution" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ExecuteQueryRequest" });
    case 1:
      return S.suspend(() => S.Struct({ scalarType: S.optional(S.String) })).annotate({
        identifier: "ColumnType",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({ name: S.optional(S.String), type: S.optional(__S(3585, __c224, 1)) }),
      ).annotate({ identifier: "ColumnInfo" });
    case 3:
      return S.Array(__S(3586, __c224, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          scalarValue: S.optional(S.String),
          arrayValue: S.optional(
            S.suspend(() => __S(3589, __c224, 5)).annotate({ identifier: "DatumList" }),
          ),
          rowValue: S.optional(
            S.suspend((): S.Schema<Row> => __S(3590, __c224, 6)).annotate({ identifier: "Row" }),
          ),
          nullValue: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "Datum" });
    case 5:
      return S.Array(
        /*@__PURE__*/ S.suspend((): S.Schema<Datum> => __S(3588, __c224, 4)).annotate({
          identifier: "Datum",
        }),
      );
    case 6:
      return S.suspend(() =>
        S.Struct({
          data: S.suspend(() => __S(3589, __c224, 5)).annotate({ identifier: "DatumList" }),
        }),
      ).annotate({ identifier: "Row" });
    case 7:
      return S.Array(
        /*@__PURE__*/ S.suspend((): S.Schema<Row> => __S(3590, __c224, 6)).annotate({
          identifier: "Row",
        }),
      );
    case 8:
      return S.suspend(() =>
        S.Struct({
          columns: S.optional(__S(3587, __c224, 3)),
          rows: S.optional(__S(3591, __c224, 7)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ExecuteQueryResponse" });
  }
}
function __c225(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetId: S.optional(S.String).pipe(T.HttpQuery("assetId")),
          propertyId: S.optional(S.String).pipe(T.HttpQuery("propertyId")),
          propertyAlias: S.optional(S.String).pipe(T.HttpQuery("propertyAlias")),
          aggregateTypes: __S(1312, __c82, 0).pipe(T.HttpQuery("aggregateTypes")),
          resolution: S.String.pipe(T.HttpQuery("resolution")),
          qualities: S.optional(__S(1312, __c82, 0)).pipe(T.HttpQuery("qualities")),
          startDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")).pipe(T.HttpQuery("startDate")),
          endDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")).pipe(T.HttpQuery("endDate")),
          timeOrdering: S.optional(S.String).pipe(T.HttpQuery("timeOrdering")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/properties/aggregates" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAssetPropertyAggregatesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ aggregatedValues: __S(1330, __c83, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "GetAssetPropertyAggregatesResponse" });
  }
}
function __c226(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetId: S.optional(S.String).pipe(T.HttpQuery("assetId")),
          propertyId: S.optional(S.String).pipe(T.HttpQuery("propertyId")),
          propertyAlias: S.optional(S.String).pipe(T.HttpQuery("propertyAlias")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/properties/latest" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAssetPropertyValueRequest" });
    case 1:
      return S.suspend(() => S.Struct({ propertyValue: S.optional(__S(1360, __c85, 0)) })).annotate(
        { identifier: "GetAssetPropertyValueResponse" },
      );
  }
}
function __c227(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetId: S.optional(S.String).pipe(T.HttpQuery("assetId")),
          propertyId: S.optional(S.String).pipe(T.HttpQuery("propertyId")),
          propertyAlias: S.optional(S.String).pipe(T.HttpQuery("propertyAlias")),
          startDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))).pipe(
            T.HttpQuery("startDate"),
          ),
          endDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))).pipe(
            T.HttpQuery("endDate"),
          ),
          qualities: S.optional(__S(1312, __c82, 0)).pipe(T.HttpQuery("qualities")),
          timeOrdering: S.optional(S.String).pipe(T.HttpQuery("timeOrdering")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/properties/history" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAssetPropertyValueHistoryRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          assetPropertyValueHistory: __S(1408, __c88, 0),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetAssetPropertyValueHistoryResponse" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
