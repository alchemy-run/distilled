import * as API from "@distilled.cloud/core/api";
import * as S from "@distilled.cloud/core/schema-lite";
import * as __L from "@distilled.cloud/core/schema-lite";
import * as TxXray from "@distilled.cloud/core/telemetry-xray";
import type * as HttpClient from "effect/http/HttpClient";
import * as C from "../category.ts";
import type { Credentials } from "../credentials.ts";
import type { CommonErrors } from "../errors.ts";
import { AwsServiceErrors } from "../errors.ts";
import { AwsProtocol } from "../protocol.ts";
import type { RegionInput } from "../region.ts";
import { Retry } from "../retry.ts";
import * as T from "../traits.ts";
// Schema table, filled on first reach (see __S at the end).
const __s: any[] = [];
const ns = /*@__PURE__*/ T.XmlNamespace("http://sagemaker.amazonaws.com/doc/2017-05-13/");
const svc = /*@__PURE__*/ T.AwsApiService({ sdkId: "SageMaker", serviceShapeName: "SageMaker" });
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "sagemaker" });
const ver = /*@__PURE__*/ T.ServiceVersion("2017-07-24");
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
              `https://api.sagemaker-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            if (_.getAttr(PartitionResult, "name") === "aws") {
              return e(`https://api-fips.sagemaker.${Region}.amazonaws.com`);
            }
            if (_.getAttr(PartitionResult, "name") === "aws-us-gov") {
              return e(`https://api-fips.sagemaker.${Region}.amazonaws.com`);
            }
            return e(
              `https://api.sagemaker-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            );
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(
              `https://api.sagemaker.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://api.sagemaker.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://api.sagemaker.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "SageMaker",
  service: "SageMaker",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()("ConflictException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class ResourceInUse
  extends /*@__PURE__*/ S.TaggedError<ResourceInUse>()("ResourceInUse", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withDependencyViolationError) {}
export class ResourceLimitExceeded
  extends /*@__PURE__*/ S.TaggedError<ResourceLimitExceeded>()("ResourceLimitExceeded", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withThrottlingError) {}
export class ResourceNotFound
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFound>()("ResourceNotFound", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export type ModelMonitorConfigName = string;
export interface SageMakerEndpointSource {
  EndpointName?: string | undefined;
  VariantName?: string | undefined;
}
export type BedrockRequestMetadataKey = string;
export type BedrockRequestMetadataValue = string;
export type BedrockRequestMetadata = { [key: string]: string | undefined };
export interface BedrockModelSource {
  ModelId?: string | undefined;
  RequestMetadata?: { [key: string]: string | undefined } | undefined;
}
export type MonitoringSource =
  | { SageMakerEndpoint: SageMakerEndpointSource; BedrockModel?: undefined }
  | { SageMakerEndpoint?: undefined; BedrockModel: BedrockModelSource };
export type ModelMonitorSamplingPercentage = number;
export type ModelMonitorSamplingMaxRecords = number;
export interface ModelMonitorSampling {
  SamplingPercentage?: number | undefined;
  MaxRecords?: number | undefined;
}
export interface EvalCriteriaConfig {
  EvalCriteriaArn?: string | undefined;
  EvalCriteriaVersion?: string | undefined;
  Sampling?: ModelMonitorSampling | undefined;
}
export type EvalCriteriaConfigList = EvalCriteriaConfig[];
export type EvaluationConfig =
  | { EvalCriteria: EvalCriteriaConfig; EvalCriteriaList?: undefined }
  | { EvalCriteria?: undefined; EvalCriteriaList: EvalCriteriaConfig[] };
export interface ModelMonitorScheduleConfig {
  ScheduleExpression?: string | undefined;
}
export type RoleArn = string;
export type TagKey = string;
export type TagValue = string;
export interface Tag {
  Key?: string | undefined;
  Value?: string | undefined;
}
export type TagList = Tag[];
export type ModelMonitorClientToken = string;
export interface CreateModelMonitorConfigRequest {
  ModelMonitorConfigName?: string | undefined;
  MonitoringSource?: MonitoringSource | undefined;
  EvaluationConfig?: EvaluationConfig | undefined;
  ScheduleConfig?: ModelMonitorScheduleConfig | undefined;
  RoleArn?: string | undefined;
  Tags?: Tag[] | undefined;
  ClientToken?: string | undefined;
}
export type ModelMonitorConfigArn = string;
export interface CreateModelMonitorConfigResponse {
  ModelMonitorConfigArn: string;
}
export type ModelMonitorConfigNameOrArn = string;
export interface DeleteModelMonitorConfigRequest {
  ModelMonitorConfigNameOrArn?: string | undefined;
}
export interface DeleteModelMonitorConfigResponse {}
export interface GetModelMonitorConfigRequest {
  ModelMonitorConfigNameOrArn?: string | undefined;
}
export type ModelMonitorConfigStatus =
  | "Creating"
  | "Active"
  | "Inactive"
  | "Updating"
  | "Deleting"
  | "Failed"
  | "DeleteFailed"
  | (string & {});
export type ModelMonitorConfigStatusReason = string;
export type ModelMonitorConfigVersion = number;
export interface GetModelMonitorConfigResponse {
  ModelMonitorConfigArn: string;
  ModelMonitorConfigName: string;
  MonitoringSource: MonitoringSource;
  EvaluationConfig?: EvaluationConfig | undefined;
  ScheduleConfig: ModelMonitorScheduleConfig & { ScheduleExpression: string };
  Status: ModelMonitorConfigStatus;
  StatusReason?: string | undefined;
  Version?: number | undefined;
  RoleArn: string;
  CreatedAt: Date;
  UpdatedAt: Date;
}
export interface GetModelMonitorExecutionRequest {
  ModelMonitorConfigNameOrArn?: string | undefined;
  ScheduledAt?: Date | undefined;
}
export type ModelMonitorExecutionStatus =
  | "Pending"
  | "InProgress"
  | "Completed"
  | "Failed"
  | "Stopping"
  | "Stopped"
  | (string & {});
export type ModelMonitorExecutionFailureReason = string;
export type ModelMonitorExecutionReasonCode =
  | "NoTraffic"
  | "MostlyUnparsable"
  | "SpansMissingTraceId"
  | "NoUsableSpans"
  | "TracesIncomplete"
  | "SamplingExcludedAll"
  | "AllUnevaluable"
  | "TraceFormatNotSupported"
  | (string & {});
export type ModelMonitorExecutionCount = number;
export type ModelMonitorScorerCount = number;
export type ModelMonitorEvaluatorArn = string;
export interface ModelMonitorScorerStat {
  EvaluatorArn?: string | undefined;
  ScorerInvocationsRun?: number | undefined;
  ScorerInvocationsSucceeded?: number | undefined;
  ScorerInvocationsFailed?: number | undefined;
  FailureKind?: string | undefined;
}
export type ModelMonitorScorerStatList = ModelMonitorScorerStat[];
export type ModelMonitorCriteriaVersion = string;
export interface GetModelMonitorExecutionResponse {
  ModelMonitorConfigArn: string;
  ModelMonitorConfigName: string;
  ConfigVersion?: number | undefined;
  ScheduledAt: Date;
  StartedAt?: Date | undefined;
  EndedAt?: Date | undefined;
  Status: ModelMonitorExecutionStatus;
  FailureReason?: string | undefined;
  ReasonCode?: ModelMonitorExecutionReasonCode | undefined;
  TracesRead?: number | undefined;
  TracesSampled?: number | undefined;
  ScorerCount?: number | undefined;
  ScorerInvocationsRun?: number | undefined;
  ScorerInvocationsSucceeded?: number | undefined;
  ScorerInvocationsFailed?: number | undefined;
  PerScorer?: ModelMonitorScorerStat[] | undefined;
  EvalCriteriaVersion?: string | undefined;
}
export type ModelMonitorTargetType = "SageMakerEndpoint" | "BedrockModel" | (string & {});
export type ModelMonitorTargetName = string;
export type NextToken = string;
export type MaxResults = number;
export interface ListModelMonitorConfigsRequest {
  TargetType?: ModelMonitorTargetType | undefined;
  TargetName?: string | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export interface ModelMonitorTarget {
  TargetType?: ModelMonitorTargetType | undefined;
  TargetName?: string | undefined;
}
export interface ModelMonitorConfigSummary {
  ModelMonitorConfigArn?: string | undefined;
  ModelMonitorConfigName?: string | undefined;
  Status?: ModelMonitorConfigStatus | undefined;
  Target?: ModelMonitorTarget | undefined;
  CreatedAt?: Date | undefined;
}
export type ModelMonitorConfigSummaryList = ModelMonitorConfigSummary[];
export interface ListModelMonitorConfigsResponse {
  ModelMonitorConfigSummaries: (ModelMonitorConfigSummary & {
    ModelMonitorConfigArn: ModelMonitorConfigArn;
    ModelMonitorConfigName: ModelMonitorConfigName;
    Status: ModelMonitorConfigStatus;
    Target: ModelMonitorTarget & {
      TargetType: ModelMonitorTargetType;
      TargetName: ModelMonitorTargetName;
    };
    CreatedAt: Date;
  })[];
  NextToken?: string | undefined;
}
export interface ListModelMonitorExecutionsRequest {
  ModelMonitorConfigNameOrArn?: string | undefined;
  StatusEquals?: ModelMonitorExecutionStatus | undefined;
  ScheduledAfter?: Date | undefined;
  ScheduledBefore?: Date | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export interface ModelMonitorExecutionSummary {
  ScheduledAt?: Date | undefined;
  Status?: ModelMonitorExecutionStatus | undefined;
  StartedAt?: Date | undefined;
  EndedAt?: Date | undefined;
  TracesSampled?: number | undefined;
  ReasonCode?: ModelMonitorExecutionReasonCode | undefined;
}
export type ModelMonitorExecutionSummaryList = ModelMonitorExecutionSummary[];
export interface ListModelMonitorExecutionsResponse {
  ModelMonitorExecutionSummaries: (ModelMonitorExecutionSummary & {
    ScheduledAt: Date;
    Status: ModelMonitorExecutionStatus;
  })[];
  NextToken?: string | undefined;
}
export interface UpdateModelMonitorConfigRequest {
  ModelMonitorConfigNameOrArn?: string | undefined;
  EvaluationConfig?: EvaluationConfig | undefined;
  ScheduleConfig?: ModelMonitorScheduleConfig | undefined;
  RoleArn?: string | undefined;
  Enabled?: boolean | undefined;
  ClientToken?: string | undefined;
}
export interface UpdateModelMonitorConfigResponse {
  ModelMonitorConfigArn: string;
  Version?: number | undefined;
  Status?: ModelMonitorConfigStatus | undefined;
}
export type FailureReason = string;
export type CreateModelMonitorConfigError =
  | ConflictException
  | ResourceInUse
  | ResourceLimitExceeded
  | ResourceNotFound
  | CommonErrors;
/**
 * Creates a model monitor configuration.
 *
 * The operation runs synchronously and is idempotent. If you retry the request with the same `ClientToken`, you get the result of the original request.
 *
 * This operation is in public preview release for Amazon SageMaker AI and is subject to change. This feature is not recommended for production environments.
 */
export const createModelMonitorConfig: API.OperationMethod<
  CreateModelMonitorConfigRequest & RegionInput,
  CreateModelMonitorConfigResponse,
  CreateModelMonitorConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(10, __c1, 2) as any as S.Schema<CreateModelMonitorConfigRequest>,
  output: __S(11, __c1, 3) as any as S.Schema<CreateModelMonitorConfigResponse>,
  errors: [ConflictException, ResourceInUse, ResourceLimitExceeded, ResourceNotFound],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateModelMonitorConfig",
  telemetry: TELEMETRY,
  span: "CreateModelMonitorConfig",
}));

export type DeleteModelMonitorConfigError = ConflictException | ResourceNotFound | CommonErrors;
/**
 * Deletes a model monitor configuration. You identify the configuration by its name or Amazon Resource Name (ARN). Deletion is asynchronous: the status of the configuration changes to `Deleting`, and SageMaker AI removes the configuration when deletion completes. The response is empty.
 *
 * This operation is in public preview release for Amazon SageMaker AI and is subject to change. This feature is not recommended for production environments.
 */
export const deleteModelMonitorConfig: API.OperationMethod<
  DeleteModelMonitorConfigRequest & RegionInput,
  DeleteModelMonitorConfigResponse,
  DeleteModelMonitorConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c4, 0) as any as S.Schema<DeleteModelMonitorConfigRequest>,
  output: __S(33, __c4, 1) as any as S.Schema<DeleteModelMonitorConfigResponse>,
  errors: [ConflictException, ResourceNotFound],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteModelMonitorConfig",
  telemetry: TELEMETRY,
  span: "DeleteModelMonitorConfig",
}));

export type GetModelMonitorConfigError = ResourceNotFound | CommonErrors;
/**
 * Returns information about a model monitor configuration. You identify the configuration by its name or Amazon Resource Name (ARN).
 *
 * This operation is in public preview release for Amazon SageMaker AI and is subject to change. This feature is not recommended for production environments.
 */
export const getModelMonitorConfig: API.OperationMethod<
  GetModelMonitorConfigRequest & RegionInput,
  GetModelMonitorConfigResponse,
  GetModelMonitorConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(40, __c5, 0) as any as S.Schema<GetModelMonitorConfigRequest>,
  output: __S(41, __c5, 1) as any as S.Schema<GetModelMonitorConfigResponse>,
  errors: [ResourceNotFound],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetModelMonitorConfig",
  telemetry: TELEMETRY,
  span: "GetModelMonitorConfig",
}));

export type GetModelMonitorExecutionError = ResourceNotFound | CommonErrors;
/**
 * Returns information about one execution of a model monitor configuration. You identify the execution by the name or Amazon Resource Name (ARN) of the configuration and the time that the execution was scheduled to run.
 *
 * This operation is in public preview release for Amazon SageMaker AI and is subject to change. This feature is not recommended for production environments.
 */
export const getModelMonitorExecution: API.OperationMethod<
  GetModelMonitorExecutionRequest & RegionInput,
  GetModelMonitorExecutionResponse,
  GetModelMonitorExecutionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(48, __c6, 0) as any as S.Schema<GetModelMonitorExecutionRequest>,
  output: __S(51, __c6, 3) as any as S.Schema<GetModelMonitorExecutionResponse>,
  errors: [ResourceNotFound],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetModelMonitorExecution",
  telemetry: TELEMETRY,
  span: "GetModelMonitorExecution",
}));

export type ListModelMonitorConfigsError = CommonErrors;
/**
 * Lists the model monitor configurations that are attached to a single target, a SageMaker AI endpoint or an Amazon Bedrock model, in your account. SageMaker AI lists the configurations newest first. Results are paginated. To get the next page, use `NextToken`. A target can have more than one configuration, so the response includes every configuration that is attached to the target that you specify.
 *
 * This operation is in public preview release for Amazon SageMaker AI and is subject to change. This feature is not recommended for production environments.
 */
export const listModelMonitorConfigs: API.PaginatedOperationMethod<
  ListModelMonitorConfigsRequest & RegionInput,
  ListModelMonitorConfigsResponse,
  ListModelMonitorConfigsError,
  Credentials | HttpClient.HttpClient,
  ModelMonitorConfigSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(56, __c7, 0) as any as S.Schema<ListModelMonitorConfigsRequest>,
  output: __S(60, __c7, 4) as any as S.Schema<ListModelMonitorConfigsResponse>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListModelMonitorConfigs",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ModelMonitorConfigSummaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListModelMonitorConfigs",
})) as any;

export type ListModelMonitorExecutionsError = CommonErrors;
/**
 * Lists the executions of a model monitor configuration, newest first. Results are paginated. To get the next page, use `NextToken`.
 *
 * This operation is in public preview release for Amazon SageMaker AI and is subject to change. This feature is not recommended for production environments.
 */
export const listModelMonitorExecutions: API.PaginatedOperationMethod<
  ListModelMonitorExecutionsRequest & RegionInput,
  ListModelMonitorExecutionsResponse,
  ListModelMonitorExecutionsError,
  Credentials | HttpClient.HttpClient,
  ModelMonitorExecutionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(64, __c8, 0) as any as S.Schema<ListModelMonitorExecutionsRequest>,
  output: __S(67, __c8, 3) as any as S.Schema<ListModelMonitorExecutionsResponse>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListModelMonitorExecutions",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ModelMonitorExecutionSummaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListModelMonitorExecutions",
})) as any;

export type UpdateModelMonitorConfigError = ConflictException | ResourceNotFound | CommonErrors;
/**
 * Updates a model monitor configuration. Parameters that you don't specify keep their current values. If another request modifies the configuration at the same time, you get a `ConflictException`.
 *
 * The operation runs synchronously and is idempotent. If you retry the request with the same `ClientToken`, you get the result of the original request.
 *
 * This operation is in public preview release for Amazon SageMaker AI and is subject to change. This feature is not recommended for production environments.
 */
export const updateModelMonitorConfig: API.OperationMethod<
  UpdateModelMonitorConfigRequest & RegionInput,
  UpdateModelMonitorConfigResponse,
  UpdateModelMonitorConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<UpdateModelMonitorConfigRequest>,
  output: __S(1, __c0, 1) as any as S.Schema<UpdateModelMonitorConfigResponse>,
  errors: [ConflictException, ResourceNotFound],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateModelMonitorConfig",
  telemetry: TELEMETRY,
  span: "UpdateModelMonitorConfig",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ModelMonitorConfigNameOrArn: S.optional(S.String),
          EvaluationConfig: S.optional(__S(27, __c3, 3)),
          ScheduleConfig: S.optional(__S(28, __c3, 4)),
          RoleArn: S.optional(S.String),
          Enabled: S.optional(S.Boolean),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateModelMonitorConfigRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ModelMonitorConfigArn: S.optional(S.String),
          Version: S.optional(S.Number),
          Status: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "UpdateModelMonitorConfigResponse" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Key: S.optional(S.String), Value: S.optional(S.String) }),
      ).annotate({ identifier: "Tag" });
    case 1:
      return S.Array(__S(8, __c1, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          ModelMonitorConfigName: S.optional(S.String),
          MonitoringSource: S.optional(__S(19, __c2, 3)),
          EvaluationConfig: S.optional(__S(27, __c3, 3)),
          ScheduleConfig: S.optional(__S(28, __c3, 4)),
          RoleArn: S.optional(S.String),
          Tags: S.optional(__S(9, __c1, 1)),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateModelMonitorConfigRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({ ModelMonitorConfigArn: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "CreateModelMonitorConfigResponse" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ EndpointName: S.optional(S.String), VariantName: S.optional(S.String) }),
      ).annotate({ identifier: "SageMakerEndpointSource" });
    case 1:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
    case 2:
      return S.suspend(() =>
        S.Struct({ ModelId: S.optional(S.String), RequestMetadata: S.optional(__S(17, __c2, 1)) }),
      ).annotate({ identifier: "BedrockModelSource" });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ SageMakerEndpoint: __S(16, __c2, 0) }),
        /*@__PURE__*/ S.Struct({ BedrockModel: __S(18, __c2, 2) }),
      ]);
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SamplingPercentage: S.optional(S.Number), MaxRecords: S.optional(S.Number) }),
      ).annotate({ identifier: "ModelMonitorSampling" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          EvalCriteriaArn: S.optional(S.String),
          EvalCriteriaVersion: S.optional(S.String),
          Sampling: S.optional(__S(24, __c3, 0)),
        }),
      ).annotate({ identifier: "EvalCriteriaConfig" });
    case 2:
      return S.Array(__S(25, __c3, 1));
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ EvalCriteria: __S(25, __c3, 1) }),
        /*@__PURE__*/ S.Struct({ EvalCriteriaList: __S(26, __c3, 2) }),
      ]);
    case 4:
      return S.suspend(() => S.Struct({ ScheduleExpression: S.optional(S.String) })).annotate({
        identifier: "ModelMonitorScheduleConfig",
      });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ModelMonitorConfigNameOrArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteModelMonitorConfigRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteModelMonitorConfigResponse",
      });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ModelMonitorConfigNameOrArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetModelMonitorConfigRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ModelMonitorConfigArn: S.optional(S.String),
          ModelMonitorConfigName: S.optional(S.String),
          MonitoringSource: S.optional(__S(19, __c2, 3)),
          EvaluationConfig: S.optional(__S(27, __c3, 3)),
          ScheduleConfig: S.optional(__S(28, __c3, 4)),
          Status: S.optional(S.String),
          StatusReason: S.optional(S.String),
          Version: S.optional(S.Number),
          RoleArn: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }).pipe(ns),
      ).annotate({ identifier: "GetModelMonitorConfigResponse" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ModelMonitorConfigNameOrArn: S.optional(S.String),
          ScheduledAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetModelMonitorExecutionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          EvaluatorArn: S.optional(S.String),
          ScorerInvocationsRun: S.optional(S.Number),
          ScorerInvocationsSucceeded: S.optional(S.Number),
          ScorerInvocationsFailed: S.optional(S.Number),
          FailureKind: S.optional(S.String),
        }),
      ).annotate({ identifier: "ModelMonitorScorerStat" });
    case 2:
      return S.Array(__S(49, __c6, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          ModelMonitorConfigArn: S.optional(S.String),
          ModelMonitorConfigName: S.optional(S.String),
          ConfigVersion: S.optional(S.Number),
          ScheduledAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          StartedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          EndedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Status: S.optional(S.String),
          FailureReason: S.optional(S.String),
          ReasonCode: S.optional(S.String),
          TracesRead: S.optional(S.Number),
          TracesSampled: S.optional(S.Number),
          ScorerCount: S.optional(S.Number),
          ScorerInvocationsRun: S.optional(S.Number),
          ScorerInvocationsSucceeded: S.optional(S.Number),
          ScorerInvocationsFailed: S.optional(S.Number),
          PerScorer: S.optional(__S(50, __c6, 2)),
          EvalCriteriaVersion: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetModelMonitorExecutionResponse" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TargetType: S.optional(S.String),
          TargetName: S.optional(S.String),
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListModelMonitorConfigsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ TargetType: S.optional(S.String), TargetName: S.optional(S.String) }),
      ).annotate({ identifier: "ModelMonitorTarget" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          ModelMonitorConfigArn: S.optional(S.String),
          ModelMonitorConfigName: S.optional(S.String),
          Status: S.optional(S.String),
          Target: S.optional(__S(57, __c7, 1)),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ModelMonitorConfigSummary" });
    case 3:
      return S.Array(__S(58, __c7, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          ModelMonitorConfigSummaries: S.optional(__S(59, __c7, 3)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListModelMonitorConfigsResponse" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ModelMonitorConfigNameOrArn: S.optional(S.String),
          StatusEquals: S.optional(S.String),
          ScheduledAfter: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ScheduledBefore: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListModelMonitorExecutionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ScheduledAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Status: S.optional(S.String),
          StartedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          EndedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          TracesSampled: S.optional(S.Number),
          ReasonCode: S.optional(S.String),
        }),
      ).annotate({ identifier: "ModelMonitorExecutionSummary" });
    case 2:
      return S.Array(__S(65, __c8, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          ModelMonitorExecutionSummaries: S.optional(__S(66, __c8, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListModelMonitorExecutionsResponse" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
