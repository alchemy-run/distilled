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
const svc = /*@__PURE__*/ T.AwsApiService({ sdkId: "S3Vectors", serviceShapeName: "S3Vectors" });
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "s3vectors" });
const ver = /*@__PURE__*/ T.ServiceVersion("2025-07-15");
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
              `https://s3vectors-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return e(
            `https://s3vectors.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://s3vectors.{R}.api.aws","properties":{},"headers":{}}',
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
  prefix: "S3Vectors",
  service: "S3Vectors",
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
export class KmsDisabledException
  extends /*@__PURE__*/ S.TaggedError<KmsDisabledException>()(
    "KmsDisabledException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class KmsInvalidKeyUsageException
  extends /*@__PURE__*/ S.TaggedError<KmsInvalidKeyUsageException>()(
    "KmsInvalidKeyUsageException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class KmsInvalidStateException
  extends /*@__PURE__*/ S.TaggedError<KmsInvalidStateException>()(
    "KmsInvalidStateException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class KmsNotFoundException
  extends /*@__PURE__*/ S.TaggedError<KmsNotFoundException>()(
    "KmsNotFoundException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class NotFoundException
  extends /*@__PURE__*/ S.TaggedError<NotFoundException>()(
    "NotFoundException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withNotFoundError) {}
export class RequestTimeoutException
  extends /*@__PURE__*/ S.TaggedError<RequestTimeoutException>()(
    "RequestTimeoutException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(408), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withTimeoutError, C.withRetryableError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(402),
  ).pipe(C.withQuotaError) {}
export class ServiceUnavailableException
  extends /*@__PURE__*/ S.TaggedError<ServiceUnavailableException>()(
    "ServiceUnavailableException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(503), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class TooManyRequestsException
  extends /*@__PURE__*/ S.TaggedError<TooManyRequestsException>()(
    "TooManyRequestsException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.HttpError(429),
      /*@__PURE__*/ T.Retryable({ throttling: true }),
    ),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()("ValidationException", {
    message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
    fieldList: /*@__PURE__*/ S.optional(
      /*@__PURE__*/ S.suspend(() => __S(1, __c0, 1)).annotate({
        identifier: "ValidationExceptionFieldList",
      }),
    ),
  }) {}
export type VectorBucketName = string;
export type VectorBucketArn = string;
export type IndexName = string;
export type DataType = "float32" | (string & {});
export type Dimension = number;
export type DistanceMetric = "euclidean" | "cosine" | (string & {});
export type MetadataKey = string;
export type NonFilterableMetadataKeys = string[];
export type LanguageCode =
  | "en"
  | "fr"
  | "es"
  | "pt"
  | "it"
  | "de"
  | "nl"
  | "zh"
  | "ja"
  | "ko"
  | (string & {});
export type AnalyzerStatus = "ACTIVE" | "BUILDING" | (string & {});
export interface TextSearchConfiguration {
  metadataKey: string;
  language?: LanguageCode | undefined;
  status?: AnalyzerStatus | undefined;
}
export type TextSearchConfigurations = TextSearchConfiguration[];
export interface MetadataConfiguration {
  nonFilterableMetadataKeys?: string[] | undefined;
  textSearchConfigurations?: TextSearchConfiguration[] | undefined;
}
export type SseType = "AES256" | "aws:kms" | (string & {});
export type KmsKeyArn = string;
export interface EncryptionConfiguration {
  sseType?: SseType | undefined;
  kmsKeyArn?: string | undefined;
}
export type TagKey = string;
export type TagValue = string;
export type TagsMap = { [key: string]: string | undefined };
export interface CreateIndexInput {
  vectorBucketName?: string | undefined;
  vectorBucketArn?: string | undefined;
  indexName: string;
  dataType: DataType;
  dimension: number;
  distanceMetric: DistanceMetric;
  metadataConfiguration?: MetadataConfiguration | undefined;
  encryptionConfiguration?: EncryptionConfiguration | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type IndexArn = string;
export interface CreateIndexOutput {
  indexArn: string;
}
export interface CreateVectorBucketInput {
  vectorBucketName: string;
  encryptionConfiguration?: EncryptionConfiguration | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface CreateVectorBucketOutput {
  vectorBucketArn: string;
}
export interface DeleteIndexInput {
  vectorBucketName?: string | undefined;
  indexName?: string | undefined;
  indexArn?: string | undefined;
}
export interface DeleteIndexOutput {}
export interface DeleteVectorBucketInput {
  vectorBucketName?: string | undefined;
  vectorBucketArn?: string | undefined;
}
export interface DeleteVectorBucketOutput {}
export interface DeleteVectorBucketPolicyInput {
  vectorBucketName?: string | undefined;
  vectorBucketArn?: string | undefined;
}
export interface DeleteVectorBucketPolicyOutput {}
export type VectorKey = string;
export type DeleteVectorsInputList = string[];
export interface DeleteVectorsInput {
  vectorBucketName?: string | undefined;
  indexName?: string | undefined;
  indexArn?: string | undefined;
  keys: string[];
}
export interface DeleteVectorsOutput {}
export interface GetIndexInput {
  vectorBucketName?: string | undefined;
  indexName?: string | undefined;
  indexArn?: string | undefined;
}
export type IndexMode = "CLASSIC" | "ENHANCED" | (string & {});
export interface Index {
  vectorBucketName: string;
  indexName: string;
  indexArn: string;
  creationTime: Date;
  dataType: DataType;
  dimension: number;
  distanceMetric: DistanceMetric;
  metadataConfiguration?: MetadataConfiguration | undefined;
  encryptionConfiguration?: EncryptionConfiguration | undefined;
  indexMode?: IndexMode | undefined;
}
export interface GetIndexOutput {
  index: Index;
}
export interface GetVectorBucketInput {
  vectorBucketName?: string | undefined;
  vectorBucketArn?: string | undefined;
}
export interface VectorBucket {
  vectorBucketName: string;
  vectorBucketArn: string;
  creationTime: Date;
  encryptionConfiguration?: EncryptionConfiguration | undefined;
  defaultIndexMode?: IndexMode | undefined;
}
export interface GetVectorBucketOutput {
  vectorBucket: VectorBucket;
}
export interface GetVectorBucketLoggingInput {
  vectorBucketName?: string | undefined;
  vectorBucketArn?: string | undefined;
}
export type LoggingTargetBucket = string;
export type LoggingTargetPrefix = string;
export type PartitionDateSource = "EventTime" | "DeliveryTime" | (string & {});
export interface PartitionedPrefix {
  partitionDateSource: PartitionDateSource;
}
export interface TargetObjectKeyFormat {
  partitionedPrefix: PartitionedPrefix;
}
export interface LoggingEnabled {
  targetBucket: string;
  targetPrefix: string;
  targetObjectKeyFormat: TargetObjectKeyFormat;
}
export interface VectorBucketLoggingStatus {
  loggingEnabled?: LoggingEnabled | undefined;
}
export interface GetVectorBucketLoggingOutput {
  vectorBucketLoggingStatus: VectorBucketLoggingStatus;
}
export interface GetVectorBucketPolicyInput {
  vectorBucketName?: string | undefined;
  vectorBucketArn?: string | undefined;
}
export type VectorBucketPolicy = string;
export interface GetVectorBucketPolicyOutput {
  policy?: string | undefined;
}
export type GetVectorsInputList = string[];
export interface GetVectorsInput {
  vectorBucketName?: string | undefined;
  indexName?: string | undefined;
  indexArn?: string | undefined;
  keys: string[];
  returnData?: boolean | undefined;
  returnMetadata?: boolean | undefined;
}
export type Float32VectorData = number[];
export type VectorData = { float32: number[] };
export type VectorMetadata = unknown;
export interface GetOutputVector {
  key: string;
  data?: VectorData | undefined;
  metadata?: any | undefined;
}
export type GetVectorsOutputList = GetOutputVector[];
export interface GetVectorsOutput {
  vectors: GetOutputVector[];
}
export type ListIndexesMaxResults = number;
export type ListIndexesNextToken = string;
export type ListIndexesPrefix = string;
export interface ListIndexesInput {
  vectorBucketName?: string | undefined;
  vectorBucketArn?: string | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  prefix?: string | undefined;
}
export interface IndexSummary {
  vectorBucketName: string;
  indexName: string;
  indexArn: string;
  creationTime: Date;
}
export type ListIndexesOutputList = IndexSummary[];
export interface ListIndexesOutput {
  nextToken?: string | undefined;
  indexes: IndexSummary[];
}
export type ResourceARN = string;
export interface ListTagsForResourceInput {
  resourceArn: string;
}
export interface ListTagsForResourceOutput {
  tags: { [key: string]: string | undefined };
}
export type ListVectorBucketsMaxResults = number;
export type ListVectorBucketsNextToken = string;
export type ListVectorBucketsPrefix = string;
export interface ListVectorBucketsInput {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  prefix?: string | undefined;
}
export interface VectorBucketSummary {
  vectorBucketName: string;
  vectorBucketArn: string;
  creationTime: Date;
}
export type ListVectorBucketsOutputList = VectorBucketSummary[];
export interface ListVectorBucketsOutput {
  nextToken?: string | undefined;
  vectorBuckets: VectorBucketSummary[];
}
export type ListVectorsMaxResults = number;
export type ListVectorsNextToken = string;
export type ListVectorsSegmentCount = number;
export type ListVectorsSegmentIndex = number;
export interface ListVectorsInput {
  vectorBucketName?: string | undefined;
  indexName?: string | undefined;
  indexArn?: string | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  segmentCount?: number | undefined;
  segmentIndex?: number | undefined;
  returnData?: boolean | undefined;
  returnMetadata?: boolean | undefined;
}
export interface ListOutputVector {
  key: string;
  data?: VectorData | undefined;
  metadata?: any | undefined;
}
export type ListVectorsOutputList = ListOutputVector[];
export interface ListVectorsOutput {
  nextToken?: string | undefined;
  vectors: ListOutputVector[];
}
export interface PutVectorBucketDefaultIndexModeInput {
  vectorBucketName?: string | undefined;
  vectorBucketArn?: string | undefined;
  defaultIndexMode: IndexMode;
}
export interface PutVectorBucketDefaultIndexModeOutput {}
export interface PutVectorBucketLoggingInput {
  vectorBucketName?: string | undefined;
  vectorBucketArn?: string | undefined;
  vectorBucketLoggingStatus: VectorBucketLoggingStatus;
}
export interface PutVectorBucketLoggingOutput {}
export interface PutVectorBucketPolicyInput {
  vectorBucketName?: string | undefined;
  vectorBucketArn?: string | undefined;
  policy: string;
}
export interface PutVectorBucketPolicyOutput {}
export interface PutInputVector {
  key: string;
  data: VectorData;
  metadata?: any | undefined;
}
export type PutVectorsInputList = PutInputVector[];
export interface PutVectorsInput {
  vectorBucketName?: string | undefined;
  indexName?: string | undefined;
  indexArn?: string | undefined;
  vectors: PutInputVector[];
}
export interface PutVectorsOutput {}
export type TopK = number;
export type QueryTextString = string;
export interface QueryText {
  text: redacted.Redacted<string>;
  metadataKey: redacted.Redacted<string>;
}
export type QueryTextList = QueryText[];
export type QueryVectorsNextToken = string;
export interface QueryVectorsInput {
  vectorBucketName?: string | undefined;
  indexName?: string | undefined;
  indexArn?: string | undefined;
  topK: number;
  queryVector?: VectorData | undefined;
  filter?: any | undefined;
  queryMode?: IndexMode | undefined;
  returnMetadata?: boolean | undefined;
  returnDistance?: boolean | undefined;
  queryTexts?: QueryText[] | undefined;
  returnScores?: boolean | undefined;
  nextToken?: string | undefined;
}
export interface Bm25Score {
  metadataKey: string;
  score: number;
}
export type Bm25ScoreList = Bm25Score[];
export interface QueryScores {
  fused?: number | undefined;
  bm25Scores?: Bm25Score[] | undefined;
  vectorDistance?: number | undefined;
}
export interface QueryOutputVector {
  distance?: number | undefined;
  scores?: QueryScores | undefined;
  key: string;
  metadata?: any | undefined;
}
export type QueryVectorsOutputList = QueryOutputVector[];
export interface QueryVectorsOutput {
  vectors: QueryOutputVector[];
  distanceMetric: DistanceMetric;
  nextToken?: string | undefined;
}
export interface TagResourceInput {
  resourceArn: string;
  tags: { [key: string]: string | undefined };
}
export interface TagResourceOutput {}
export type TagKeyList = string[];
export interface UntagResourceInput {
  resourceArn: string;
  tagKeys: string[];
}
export interface UntagResourceOutput {}
export interface UpdateIndexModeInput {
  vectorBucketName?: string | undefined;
  indexName?: string | undefined;
  indexArn?: string | undefined;
  indexMode: IndexMode;
}
export interface UpdateIndexModeOutput {}
export interface MetadataConfigurationAdd {
  textSearchConfigurations?: TextSearchConfiguration[] | undefined;
}
export interface TextSearchConfigurationKey {
  metadataKey: string;
}
export type TextSearchConfigurationKeys = TextSearchConfigurationKey[];
export interface MetadataConfigurationDelete {
  textSearchConfigurations?: TextSearchConfigurationKey[] | undefined;
}
export interface UpdateMetadataConfigurationInput {
  vectorBucketName?: string | undefined;
  indexName?: string | undefined;
  indexArn?: string | undefined;
  add?: MetadataConfigurationAdd | undefined;
  delete?: MetadataConfigurationDelete | undefined;
}
export interface UpdateMetadataConfigurationOutput {
  indexArn: string;
}
export type ExceptionMessage = string;
export interface ValidationExceptionField {
  path: string;
  message: string;
}
export type ValidationExceptionFieldList = ValidationExceptionField[];
export type CreateIndexError =
  | ConflictException
  | NotFoundException
  | ServiceQuotaExceededException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Creates a vector index within a vector bucket. To specify the vector bucket, you must use either the vector bucket name or the vector bucket Amazon Resource Name (ARN).
 *
 * ### Permissions
 *
 * You must have the `s3vectors:CreateIndex` permission to use this operation.
 *
 * You must have the `s3vectors:TagResource` permission in addition to `s3vectors:CreateIndex` permission to create a vector index with tags.
 */
export const createIndex: API.OperationMethod<
  CreateIndexInput & RegionInput,
  CreateIndexOutput,
  CreateIndexError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(16, __c1, 0) as any as S.Schema<CreateIndexInput>,
  output: __S(112, __c7, 0) as any as S.Schema<CreateIndexOutput>,
  errors: [
    ConflictException,
    NotFoundException,
    ServiceQuotaExceededException,
    ServiceUnavailableException,
  ],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateIndex",
  telemetry: TELEMETRY,
  span: "CreateIndex",
}));

export type CreateVectorBucketError =
  | ConflictException
  | ServiceQuotaExceededException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Creates a vector bucket in the Amazon Web Services Region that you want your bucket to be in.
 *
 * ### Permissions
 *
 * You must have the `s3vectors:CreateVectorBucket` permission to use this operation.
 *
 * You must have the `s3vectors:TagResource` permission in addition to `s3vectors:CreateVectorBucket` permission to create a vector bucket with tags.
 */
export const createVectorBucket: API.OperationMethod<
  CreateVectorBucketInput & RegionInput,
  CreateVectorBucketOutput,
  CreateVectorBucketError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c8, 0) as any as S.Schema<CreateVectorBucketInput>,
  output: __S(129, __c8, 1) as any as S.Schema<CreateVectorBucketOutput>,
  errors: [ConflictException, ServiceQuotaExceededException, ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateVectorBucket",
  telemetry: TELEMETRY,
  span: "CreateVectorBucket",
}));

export type DeleteIndexError =
  | NotFoundException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a vector index. To specify the vector index, you can either use both the vector bucket name and vector index name, or use the vector index Amazon Resource Name (ARN).
 *
 * ### Permissions
 *
 * You must have the `s3vectors:DeleteIndex` permission to use this operation.
 */
export const deleteIndex: API.OperationMethod<
  DeleteIndexInput & RegionInput,
  DeleteIndexOutput,
  DeleteIndexError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(144, __c9, 0) as any as S.Schema<DeleteIndexInput>,
  output: __S(160, __c10, 0) as any as S.Schema<DeleteIndexOutput>,
  errors: [NotFoundException, ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteIndex",
  telemetry: TELEMETRY,
  span: "DeleteIndex",
}));

export type DeleteVectorBucketError =
  | ConflictException
  | NotFoundException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a vector bucket. All vector indexes in the vector bucket must be deleted before the vector bucket can be deleted. To perform this operation, you must use either the vector bucket name or the vector bucket Amazon Resource Name (ARN).
 *
 * ### Permissions
 *
 * You must have the `s3vectors:DeleteVectorBucket` permission to use this operation.
 */
export const deleteVectorBucket: API.OperationMethod<
  DeleteVectorBucketInput & RegionInput,
  DeleteVectorBucketOutput,
  DeleteVectorBucketError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(176, __c11, 0) as any as S.Schema<DeleteVectorBucketInput>,
  output: __S(160, __c10, 0) as any as S.Schema<DeleteVectorBucketOutput>,
  errors: [ConflictException, NotFoundException, ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteVectorBucket",
  telemetry: TELEMETRY,
  span: "DeleteVectorBucket",
}));

export type DeleteVectorBucketPolicyError =
  | NotFoundException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a vector bucket policy. To specify the bucket, you must use either the vector bucket name or the vector bucket Amazon Resource Name (ARN).
 *
 * ### Permissions
 *
 * You must have the `s3vectors:DeleteVectorBucketPolicy` permission to use this operation.
 */
export const deleteVectorBucketPolicy: API.OperationMethod<
  DeleteVectorBucketPolicyInput & RegionInput,
  DeleteVectorBucketPolicyOutput,
  DeleteVectorBucketPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c12, 0) as any as S.Schema<DeleteVectorBucketPolicyInput>,
  output: __S(160, __c10, 0) as any as S.Schema<DeleteVectorBucketPolicyOutput>,
  errors: [NotFoundException, ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteVectorBucketPolicy",
  telemetry: TELEMETRY,
  span: "DeleteVectorBucketPolicy",
}));

export type DeleteVectorsError =
  | AccessDeniedException
  | KmsDisabledException
  | KmsInvalidKeyUsageException
  | KmsInvalidStateException
  | KmsNotFoundException
  | NotFoundException
  | ServiceUnavailableException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Deletes one or more vectors in a vector index. To specify the vector index, you can either use both the vector bucket name and vector index name, or use the vector index Amazon Resource Name (ARN).
 *
 * ### Permissions
 *
 * You must have the `s3vectors:DeleteVectors` permission to use this operation.
 */
export const deleteVectors: API.OperationMethod<
  DeleteVectorsInput & RegionInput,
  DeleteVectorsOutput,
  DeleteVectorsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(208, __c13, 0) as any as S.Schema<DeleteVectorsInput>,
  output: __S(160, __c10, 0) as any as S.Schema<DeleteVectorsOutput>,
  errors: [
    KmsDisabledException,
    KmsInvalidKeyUsageException,
    KmsInvalidStateException,
    KmsNotFoundException,
    NotFoundException,
    ServiceUnavailableException,
  ],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteVectors",
  telemetry: TELEMETRY,
  span: "DeleteVectors",
}));

export type GetIndexError =
  | NotFoundException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Returns vector index attributes. To specify the vector index, you can either use both the vector bucket name and the vector index name, or use the vector index Amazon Resource Name (ARN).
 *
 * ### Permissions
 *
 * You must have the `s3vectors:GetIndex` permission to use this operation.
 */
export const getIndex: API.OperationMethod<
  GetIndexInput & RegionInput,
  GetIndexOutput,
  GetIndexError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c14, 0) as any as S.Schema<GetIndexInput>,
  output: __S(226, __c14, 2) as any as S.Schema<GetIndexOutput>,
  errors: [NotFoundException, ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetIndex",
  telemetry: TELEMETRY,
  span: "GetIndex",
}));

export type GetVectorBucketError =
  | NotFoundException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Returns vector bucket attributes. To specify the bucket, you must use either the vector bucket name or the vector bucket Amazon Resource Name (ARN).
 *
 * ### Permissions
 *
 * You must have the `s3vectors:GetVectorBucket` permission to use this operation.
 */
export const getVectorBucket: API.OperationMethod<
  GetVectorBucketInput & RegionInput,
  GetVectorBucketOutput,
  GetVectorBucketError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(240, __c15, 0) as any as S.Schema<GetVectorBucketInput>,
  output: __S(242, __c15, 2) as any as S.Schema<GetVectorBucketOutput>,
  errors: [NotFoundException, ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetVectorBucket",
  telemetry: TELEMETRY,
  span: "GetVectorBucket",
}));

export type GetVectorBucketLoggingError =
  | NotFoundException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Gets the server access logging configuration for a vector bucket. To specify the bucket, use either the vector bucket name or the vector bucket Amazon Resource Name (ARN). For more information, see Server access logging for vector buckets in the *Amazon Simple Storage Service User Guide*.
 *
 * ### Permissions
 *
 * You must have the `s3vectors:GetVectorBucketLogging` permission to use this operation.
 */
export const getVectorBucketLogging: API.OperationMethod<
  GetVectorBucketLoggingInput & RegionInput,
  GetVectorBucketLoggingOutput,
  GetVectorBucketLoggingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(256, __c16, 0) as any as S.Schema<GetVectorBucketLoggingInput>,
  output: __S(257, __c16, 1) as any as S.Schema<GetVectorBucketLoggingOutput>,
  errors: [NotFoundException, ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetVectorBucketLogging",
  telemetry: TELEMETRY,
  span: "GetVectorBucketLogging",
}));

export type GetVectorBucketPolicyError =
  | NotFoundException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Gets details about a vector bucket policy. To specify the bucket, you must use either the vector bucket name or the vector bucket Amazon Resource Name (ARN).
 *
 * ### Permissions
 *
 * You must have the `s3vectors:GetVectorBucketPolicy` permission to use this operation.
 */
export const getVectorBucketPolicy: API.OperationMethod<
  GetVectorBucketPolicyInput & RegionInput,
  GetVectorBucketPolicyOutput,
  GetVectorBucketPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(288, __c18, 0) as any as S.Schema<GetVectorBucketPolicyInput>,
  output: __S(289, __c18, 1) as any as S.Schema<GetVectorBucketPolicyOutput>,
  errors: [NotFoundException, ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetVectorBucketPolicy",
  telemetry: TELEMETRY,
  span: "GetVectorBucketPolicy",
}));

export type GetVectorsError =
  | KmsDisabledException
  | KmsInvalidKeyUsageException
  | KmsInvalidStateException
  | KmsNotFoundException
  | NotFoundException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Returns vector attributes. To specify the vector index, you can either use both the vector bucket name and the vector index name, or use the vector index Amazon Resource Name (ARN).
 *
 * ### Permissions
 *
 * You must have the `s3vectors:GetVectors` permission to use this operation.
 */
export const getVectors: API.OperationMethod<
  GetVectorsInput & RegionInput,
  GetVectorsOutput,
  GetVectorsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(304, __c19, 0) as any as S.Schema<GetVectorsInput>,
  output: __S(305, __c19, 1) as any as S.Schema<GetVectorsOutput>,
  errors: [
    KmsDisabledException,
    KmsInvalidKeyUsageException,
    KmsInvalidStateException,
    KmsNotFoundException,
    NotFoundException,
    ServiceUnavailableException,
  ],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetVectors",
  telemetry: TELEMETRY,
  span: "GetVectors",
}));

export type ListIndexesError =
  | NotFoundException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of all the vector indexes within the specified vector bucket. To specify the bucket, you must use either the vector bucket name or the vector bucket Amazon Resource Name (ARN).
 *
 * ### Permissions
 *
 * You must have the `s3vectors:ListIndexes` permission to use this operation.
 */
export const listIndexes: API.PaginatedOperationMethod<
  ListIndexesInput & RegionInput,
  ListIndexesOutput,
  ListIndexesError,
  Credentials | HttpClient.HttpClient,
  IndexSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(352, __c22, 0) as any as S.Schema<ListIndexesInput>,
  output: __S(355, __c22, 3) as any as S.Schema<ListIndexesOutput>,
  errors: [NotFoundException, ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListIndexes",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "indexes",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListIndexes",
})) as any;

export type ListTagsForResourceError =
  | NotFoundException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Lists all of the tags applied to a specified Amazon S3 Vectors resource. Each tag is a label consisting of a key and value pair. Tags can help you organize, track costs for, and control access to resources.
 *
 * For a list of S3 resources that support tagging, see Managing tags for Amazon S3 resources.
 *
 * ### Permissions
 *
 * For vector buckets and vector indexes, you must have the `s3vectors:ListTagsForResource` permission to use this operation.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceInput & RegionInput,
  ListTagsForResourceOutput,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(368, __c23, 0) as any as S.Schema<ListTagsForResourceInput>,
  output: __S(369, __c23, 1) as any as S.Schema<ListTagsForResourceOutput>,
  errors: [NotFoundException, ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type ListVectorBucketsError =
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of all the vector buckets that are owned by the authenticated sender of the request.
 *
 * ### Permissions
 *
 * You must have the `s3vectors:ListVectorBuckets` permission to use this operation.
 */
export const listVectorBuckets: API.PaginatedOperationMethod<
  ListVectorBucketsInput & RegionInput,
  ListVectorBucketsOutput,
  ListVectorBucketsError,
  Credentials | HttpClient.HttpClient,
  VectorBucketSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(384, __c24, 0) as any as S.Schema<ListVectorBucketsInput>,
  output: __S(387, __c24, 3) as any as S.Schema<ListVectorBucketsOutput>,
  errors: [ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListVectorBuckets",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "vectorBuckets",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListVectorBuckets",
})) as any;

export type ListVectorsError =
  | AccessDeniedException
  | NotFoundException
  | ServiceUnavailableException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * List vectors in the specified vector index. To specify the vector index, you can either use both the vector bucket name and the vector index name, or use the vector index Amazon Resource Name (ARN).
 *
 * `ListVectors` operations proceed sequentially; however, for faster performance on a large number of vectors in a vector index, applications can request a parallel `ListVectors` operation by providing the `segmentCount` and `segmentIndex` parameters.
 *
 * ### Permissions
 *
 * You must have the `s3vectors:ListVectors` permission to use this operation. Additional permissions are required based on the request parameters you specify:
 *
 * - With only `s3vectors:ListVectors` permission, you can list vector keys when `returnData` and `returnMetadata` are both set to false or not specified..
 *
 * - If you set `returnData` or `returnMetadata` to true, you must have both `s3vectors:ListVectors` and `s3vectors:GetVectors` permissions. The request fails with a `403 Forbidden` error if you request vector data or metadata without the `s3vectors:GetVectors` permission.
 */
export const listVectors: API.PaginatedOperationMethod<
  ListVectorsInput & RegionInput,
  ListVectorsOutput,
  ListVectorsError,
  Credentials | HttpClient.HttpClient,
  ListOutputVector
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(400, __c25, 0) as any as S.Schema<ListVectorsInput>,
  output: __S(401, __c25, 1) as any as S.Schema<ListVectorsOutput>,
  errors: [NotFoundException, ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListVectors",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "vectors",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListVectors",
})) as any;

export type PutVectorBucketDefaultIndexModeError =
  | NotFoundException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Updates the default index mode for a vector bucket. The updated default applies to vector indexes that you create after the request succeeds. The operation doesn't change existing vector indexes. To specify the vector bucket, you must use either the vector bucket name or the vector bucket Amazon Resource Name (ARN).
 *
 * ### Permissions
 *
 * You must have the `s3vectors:PutVectorBucketDefaultIndexMode` permission to use this operation.
 */
export const putVectorBucketDefaultIndexMode: API.OperationMethod<
  PutVectorBucketDefaultIndexModeInput & RegionInput,
  PutVectorBucketDefaultIndexModeOutput,
  PutVectorBucketDefaultIndexModeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c26, 0) as any as S.Schema<PutVectorBucketDefaultIndexModeInput>,
  output: __S(160, __c10, 0) as any as S.Schema<PutVectorBucketDefaultIndexModeOutput>,
  errors: [NotFoundException, ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutVectorBucketDefaultIndexMode",
  telemetry: TELEMETRY,
  span: "PutVectorBucketDefaultIndexMode",
}));

export type PutVectorBucketLoggingError =
  | ConflictException
  | NotFoundException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Sets, updates, or removes the server access logging configuration for a vector bucket. When logging is enabled, Amazon S3 delivers a record of the requests made to the vector bucket and its vector indexes to the target general purpose bucket that you specify. To disable logging, call this operation with an empty `vectorBucketLoggingStatus`. For more information, see Server access logging for vector buckets in the *Amazon Simple Storage Service User Guide*.
 *
 * To specify the vector bucket, use either the vector bucket name or the vector bucket Amazon Resource Name (ARN).
 *
 * When you enable or update logging, `PutVectorBucketLogging` checks that the target bucket is in the same Amazon Web Services Region and owned by the same Amazon Web Services account as the vector bucket, doesn't use SSE-KMS or DSSE-KMS default encryption, and doesn't have S3 Object Lock enabled. If a check fails, the request returns a `ValidationException` that identifies the failed requirement.
 *
 * ### Permissions
 *
 * You must have the `s3vectors:PutVectorBucketLogging` permission to use this operation.
 *
 * To enable or update logging, you also need the `s3:ListBucket`, `s3:GetBucketLocation`, `s3:GetEncryptionConfiguration`, and `s3:GetBucketObjectLockConfiguration` permissions on the target bucket. S3 Vectors uses your permissions to check the target bucket requirements.
 *
 * To deliver logs, the target bucket must have a bucket policy that grants `s3:PutObject` to the logging service principal (`logging.s3.amazonaws.com`). If you enable logging with the Amazon Web Services SDKs, the Amazon Web Services CLI, or the S3 Vectors API, you must add this bucket policy. For more information, see Server access logging for vector buckets in the *Amazon Simple Storage Service User Guide*.
 */
export const putVectorBucketLogging: API.OperationMethod<
  PutVectorBucketLoggingInput & RegionInput,
  PutVectorBucketLoggingOutput,
  PutVectorBucketLoggingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(432, __c27, 0) as any as S.Schema<PutVectorBucketLoggingInput>,
  output: __S(160, __c10, 0) as any as S.Schema<PutVectorBucketLoggingOutput>,
  errors: [ConflictException, NotFoundException, ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutVectorBucketLogging",
  telemetry: TELEMETRY,
  span: "PutVectorBucketLogging",
}));

export type PutVectorBucketPolicyError =
  | NotFoundException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Creates a bucket policy for a vector bucket. To specify the bucket, you must use either the vector bucket name or the vector bucket Amazon Resource Name (ARN).
 *
 * ### Permissions
 *
 * You must have the `s3vectors:PutVectorBucketPolicy` permission to use this operation.
 */
export const putVectorBucketPolicy: API.OperationMethod<
  PutVectorBucketPolicyInput & RegionInput,
  PutVectorBucketPolicyOutput,
  PutVectorBucketPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c28, 0) as any as S.Schema<PutVectorBucketPolicyInput>,
  output: __S(160, __c10, 0) as any as S.Schema<PutVectorBucketPolicyOutput>,
  errors: [NotFoundException, ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutVectorBucketPolicy",
  telemetry: TELEMETRY,
  span: "PutVectorBucketPolicy",
}));

export type PutVectorsError =
  | AccessDeniedException
  | KmsDisabledException
  | KmsInvalidKeyUsageException
  | KmsInvalidStateException
  | KmsNotFoundException
  | NotFoundException
  | ServiceQuotaExceededException
  | ServiceUnavailableException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Adds one or more vectors to a vector index. To specify the vector index, you can either use both the vector bucket name and the vector index name, or use the vector index Amazon Resource Name (ARN).
 *
 * For more information about limits, see Limitations and restrictions in the *Amazon S3 User Guide*.
 *
 * When inserting vector data into your vector index, you must provide the vector data as `float32` (32-bit floating point) values. If you pass higher-precision values to an Amazon Web Services SDK, S3 Vectors converts the values to 32-bit floating point before storing them, and `GetVectors`, `ListVectors`, and `QueryVectors` operations return the float32 values. Different Amazon Web Services SDKs may have different default numeric types, so ensure your vectors are properly formatted as `float32` values regardless of which SDK you're using. For example, in Python, use `numpy.float32` or explicitly cast your values.
 *
 * ### Permissions
 *
 * You must have the `s3vectors:PutVectors` permission to use this operation.
 */
export const putVectors: API.OperationMethod<
  PutVectorsInput & RegionInput,
  PutVectorsOutput,
  PutVectorsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(466, __c29, 2) as any as S.Schema<PutVectorsInput>,
  output: __S(160, __c10, 0) as any as S.Schema<PutVectorsOutput>,
  errors: [
    KmsDisabledException,
    KmsInvalidKeyUsageException,
    KmsInvalidStateException,
    KmsNotFoundException,
    NotFoundException,
    ServiceQuotaExceededException,
    ServiceUnavailableException,
  ],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutVectors",
  telemetry: TELEMETRY,
  span: "PutVectors",
}));

export type QueryVectorsError =
  | KmsDisabledException
  | KmsInvalidKeyUsageException
  | KmsInvalidStateException
  | KmsNotFoundException
  | NotFoundException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Returns matching vector keys from a vector index ranked by vector similarity, full-text relevance, or both. Specify `queryVector` to perform a vector search, specify `queryTexts` to perform a full-text search, or specify both to perform a hybrid search. Full-text search ranks results using BM25. Hybrid search combines the vector and full-text rankings using Reciprocal Rank Fusion (RRF).
 *
 * Amazon S3 Vectors ranks results by distance for a vector-only search, by BM25 score for a full-text-only search, and by RRF score for a hybrid search. You can optionally include computed distances, relevance scores, and vector metadata in the response. Full-text and hybrid searches require a vector index in `ENHANCED` mode.
 *
 * To specify the vector index, you can either use both the vector bucket name and the vector index name, or use the vector index Amazon Resource Name (ARN).
 *
 * ### Permissions
 *
 * You must have the `s3vectors:QueryVectors` permission to use this operation. Additional permissions are required based on the request parameters you specify:
 *
 * - With only `s3vectors:QueryVectors` permission, you can retrieve vector keys of approximate nearest neighbors and computed distances between these vectors. This permission is sufficient only when you don't set `queryTexts`, don't set any metadata filters, and don't request metadata (by keeping the `returnMetadata` parameter set to `false` or not specified).
 *
 * - To use `queryTexts`, a metadata filter, or `returnMetadata` set to `true` with this operation, you must have both the `s3vectors:QueryVectors` and `s3vectors:GetVectors` permissions. If you use any of these options without the `s3vectors:GetVectors` permission, Amazon S3 Vectors returns an `AccessDeniedException`.
 */
export const queryVectors: API.PaginatedOperationMethod<
  QueryVectorsInput & RegionInput,
  QueryVectorsOutput,
  QueryVectorsError,
  Credentials | HttpClient.HttpClient,
  QueryOutputVector
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(482, __c30, 2) as any as S.Schema<QueryVectorsInput>,
  output: __S(488, __c30, 8) as any as S.Schema<QueryVectorsOutput>,
  errors: [
    KmsDisabledException,
    KmsInvalidKeyUsageException,
    KmsInvalidStateException,
    KmsNotFoundException,
    NotFoundException,
    ServiceUnavailableException,
  ],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "QueryVectors",
  pagination: { inputToken: "nextToken", outputToken: "nextToken", items: "vectors" } as const,
  telemetry: TELEMETRY,
  span: "QueryVectors",
})) as any;

export type TagResourceError =
  | ConflictException
  | NotFoundException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Applies one or more user-defined tags to an Amazon S3 Vectors resource or updates existing tags. Each tag is a label consisting of a key and value pair. Tags can help you organize, track costs for, and control access to your resources. You can add up to 50 tags for each resource.
 *
 * For a list of S3 resources that support tagging, see Managing tags for Amazon S3 resources.
 *
 * ### Permissions
 *
 * For vector buckets and vector indexes, you must have the `s3vectors:TagResource` permission to use this operation.
 */
export const tagResource: API.OperationMethod<
  TagResourceInput & RegionInput,
  TagResourceOutput,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(496, __c31, 0) as any as S.Schema<TagResourceInput>,
  output: __S(160, __c10, 0) as any as S.Schema<TagResourceOutput>,
  errors: [ConflictException, NotFoundException, ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagResource",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type UntagResourceError =
  | ConflictException
  | NotFoundException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Removes the specified user-defined tags from an Amazon S3 Vectors resource. You can pass one or more tag keys.
 *
 * For a list of S3 resources that support tagging, see Managing tags for Amazon S3 resources.
 *
 * ### Permissions
 *
 * For vector buckets and vector indexes, you must have the `s3vectors:UntagResource` permission to use this operation.
 */
export const untagResource: API.OperationMethod<
  UntagResourceInput & RegionInput,
  UntagResourceOutput,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c32, 0) as any as S.Schema<UntagResourceInput>,
  output: __S(160, __c10, 0) as any as S.Schema<UntagResourceOutput>,
  errors: [ConflictException, NotFoundException, ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateIndexModeError =
  | NotFoundException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Updates the mode for an existing vector index. You can set the mode to `ENHANCED` for any vector index. You can set the mode to `CLASSIC` only for a vector index in a vector bucket created before September 30, 2026. This operation doesn't change the default index mode of the vector bucket or the mode of other vector indexes. Specify the vector index by using its Amazon Resource Name (ARN) or both the vector bucket name and vector index name.
 *
 * ### Permissions
 *
 * You must have the `s3vectors:UpdateIndexMode` permission to use this operation.
 */
export const updateIndexMode: API.OperationMethod<
  UpdateIndexModeInput & RegionInput,
  UpdateIndexModeOutput,
  UpdateIndexModeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(528, __c33, 0) as any as S.Schema<UpdateIndexModeInput>,
  output: __S(160, __c10, 0) as any as S.Schema<UpdateIndexModeOutput>,
  errors: [NotFoundException, ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateIndexMode",
  telemetry: TELEMETRY,
  span: "UpdateIndexMode",
}));

export type UpdateMetadataConfigurationError =
  | ConflictException
  | NotFoundException
  | ServiceUnavailableException
  | AccessDeniedException
  | InternalServerException
  | RequestTimeoutException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Adds or deletes text search configurations on a vector index. Specify either `add` or `delete`, but not both. The vector index must be in `ENHANCED` mode.
 *
 * ### Permissions
 *
 * You must have the `s3vectors:UpdateMetadataConfiguration` permission to use this operation.
 */
export const updateMetadataConfiguration: API.OperationMethod<
  UpdateMetadataConfigurationInput & RegionInput,
  UpdateMetadataConfigurationOutput,
  UpdateMetadataConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(548, __c34, 4) as any as S.Schema<UpdateMetadataConfigurationInput>,
  output: __S(112, __c7, 0) as any as S.Schema<UpdateMetadataConfigurationOutput>,
  errors: [ConflictException, NotFoundException, ServiceUnavailableException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    RequestTimeoutException,
    TooManyRequestsException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateMetadataConfiguration",
  telemetry: TELEMETRY,
  span: "UpdateMetadataConfiguration",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ path: S.String, message: S.String })).annotate({
        identifier: "ValidationExceptionField",
      });
    case 1:
      return S.Array(__S(0, __c0, 0));
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          vectorBucketArn: S.optional(S.String),
          indexName: S.String,
          dataType: S.String,
          dimension: S.Number,
          distanceMetric: S.String,
          metadataConfiguration: S.optional(__S(80, __c5, 0)),
          encryptionConfiguration: S.optional(__S(32, __c2, 0)),
          tags: S.optional(__S(48, __c3, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/CreateIndex" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateIndexInput" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sseType: S.optional(S.String), kmsKeyArn: S.optional(S.String) }),
      ).annotate({ identifier: "EncryptionConfiguration" });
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
      return S.Array(S.String);
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nonFilterableMetadataKeys: S.optional(__S(64, __c4, 0)),
          textSearchConfigurations: S.optional(__S(97, __c6, 1)),
        }),
      ).annotate({ identifier: "MetadataConfiguration" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          metadataKey: S.String,
          language: S.optional(S.String),
          status: S.optional(S.String),
        }),
      ).annotate({ identifier: "TextSearchConfiguration" });
    case 1:
      return S.Array(__S(96, __c6, 0));
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ indexArn: S.optional(S.String) })).annotate({
        identifier: "CreateIndexOutput",
      });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.String,
          encryptionConfiguration: S.optional(__S(32, __c2, 0)),
          tags: S.optional(__S(48, __c3, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/CreateVectorBucket" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateVectorBucketInput" });
    case 1:
      return S.suspend(() => S.Struct({ vectorBucketArn: S.optional(S.String) })).annotate({
        identifier: "CreateVectorBucketOutput",
      });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          indexName: S.optional(S.String),
          indexArn: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/DeleteIndex" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteIndexInput" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "DeleteIndexOutput" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          vectorBucketArn: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DeleteVectorBucket" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteVectorBucketInput" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          vectorBucketArn: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DeleteVectorBucketPolicy" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteVectorBucketPolicyInput" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          indexName: S.optional(S.String),
          indexArn: S.optional(S.String),
          keys: __S(64, __c4, 0),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/DeleteVectors" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteVectorsInput" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          indexName: S.optional(S.String),
          indexArn: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/GetIndex" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetIndexInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.String,
          indexName: S.String,
          indexArn: S.String,
          creationTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          dataType: S.String,
          dimension: S.Number,
          distanceMetric: S.String,
          metadataConfiguration: S.optional(__S(80, __c5, 0)),
          encryptionConfiguration: S.optional(__S(32, __c2, 0)),
          indexMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "Index" });
    case 2:
      return S.suspend(() => S.Struct({ index: __S(225, __c14, 1) })).annotate({
        identifier: "GetIndexOutput",
      });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          vectorBucketArn: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/GetVectorBucket" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetVectorBucketInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.String,
          vectorBucketArn: S.String,
          creationTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          encryptionConfiguration: S.optional(__S(32, __c2, 0)),
          defaultIndexMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "VectorBucket" });
    case 2:
      return S.suspend(() => S.Struct({ vectorBucket: __S(241, __c15, 1) })).annotate({
        identifier: "GetVectorBucketOutput",
      });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          vectorBucketArn: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetVectorBucketLogging" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetVectorBucketLoggingInput" });
    case 1:
      return S.suspend(() => S.Struct({ vectorBucketLoggingStatus: __S(275, __c17, 3) })).annotate({
        identifier: "GetVectorBucketLoggingOutput",
      });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ partitionDateSource: S.String })).annotate({
        identifier: "PartitionedPrefix",
      });
    case 1:
      return S.suspend(() => S.Struct({ partitionedPrefix: __S(272, __c17, 0) })).annotate({
        identifier: "TargetObjectKeyFormat",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          targetBucket: S.String,
          targetPrefix: S.String,
          targetObjectKeyFormat: __S(273, __c17, 1),
        }),
      ).annotate({ identifier: "LoggingEnabled" });
    case 3:
      return S.suspend(() => S.Struct({ loggingEnabled: S.optional(__S(274, __c17, 2)) })).annotate(
        { identifier: "VectorBucketLoggingStatus" },
      );
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          vectorBucketArn: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetVectorBucketPolicy" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetVectorBucketPolicyInput" });
    case 1:
      return S.suspend(() => S.Struct({ policy: S.optional(S.String) })).annotate({
        identifier: "GetVectorBucketPolicyOutput",
      });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          indexName: S.optional(S.String),
          indexArn: S.optional(S.String),
          keys: __S(64, __c4, 0),
          returnData: S.optional(S.Boolean),
          returnMetadata: S.optional(S.Boolean),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/GetVectors" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetVectorsInput" });
    case 1:
      return S.suspend(() => S.Struct({ vectors: __S(321, __c20, 1) })).annotate({
        identifier: "GetVectorsOutput",
      });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          key: S.String,
          data: S.optional(__S(337, __c21, 1)),
          metadata: S.optional(S.Any),
        }),
      ).annotate({ identifier: "GetOutputVector" });
    case 1:
      return S.Array(__S(320, __c20, 0));
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.Number);
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ float32: __S(336, __c21, 0) })]);
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          vectorBucketArn: S.optional(S.String),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          prefix: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/ListIndexes" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListIndexesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.String,
          indexName: S.String,
          indexArn: S.String,
          creationTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "IndexSummary" });
    case 2:
      return S.Array(__S(353, __c22, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), indexes: __S(354, __c22, 2) }),
      ).annotate({ identifier: "ListIndexesOutput" });
  }
}
function __c23(j: number): any {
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
      ).annotate({ identifier: "ListTagsForResourceInput" });
    case 1:
      return S.suspend(() => S.Struct({ tags: __S(48, __c3, 0) })).annotate({
        identifier: "ListTagsForResourceOutput",
      });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          prefix: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListVectorBuckets" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListVectorBucketsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.String,
          vectorBucketArn: S.String,
          creationTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "VectorBucketSummary" });
    case 2:
      return S.Array(__S(385, __c24, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), vectorBuckets: __S(386, __c24, 2) }),
      ).annotate({ identifier: "ListVectorBucketsOutput" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          indexName: S.optional(S.String),
          indexArn: S.optional(S.String),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          segmentCount: S.optional(S.Number),
          segmentIndex: S.optional(S.Number),
          returnData: S.optional(S.Boolean),
          returnMetadata: S.optional(S.Boolean),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/ListVectors" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListVectorsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), vectors: __S(321, __c20, 1) }),
      ).annotate({ identifier: "ListVectorsOutput" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          vectorBucketArn: S.optional(S.String),
          defaultIndexMode: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/PutVectorBucketDefaultIndexMode" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutVectorBucketDefaultIndexModeInput" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          vectorBucketArn: S.optional(S.String),
          vectorBucketLoggingStatus: __S(275, __c17, 3),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/PutVectorBucketLogging" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutVectorBucketLoggingInput" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          vectorBucketArn: S.optional(S.String),
          policy: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/PutVectorBucketPolicy" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutVectorBucketPolicyInput" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ key: S.String, data: __S(337, __c21, 1), metadata: S.optional(S.Any) }),
      ).annotate({ identifier: "PutInputVector" });
    case 1:
      return S.Array(__S(464, __c29, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          indexName: S.optional(S.String),
          indexArn: S.optional(S.String),
          vectors: __S(465, __c29, 1),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/PutVectors" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutVectorsInput" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ text: SensitiveString, metadataKey: SensitiveString }),
      ).annotate({ identifier: "QueryText" });
    case 1:
      return S.Array(__S(480, __c30, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          indexName: S.optional(S.String),
          indexArn: S.optional(S.String),
          topK: S.Number,
          queryVector: S.optional(__S(337, __c21, 1)),
          filter: S.optional(S.Any),
          queryMode: S.optional(S.String),
          returnMetadata: S.optional(S.Boolean),
          returnDistance: S.optional(S.Boolean),
          queryTexts: S.optional(__S(481, __c30, 1)),
          returnScores: S.optional(S.Boolean),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/QueryVectors" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "QueryVectorsInput" });
    case 3:
      return S.suspend(() => S.Struct({ metadataKey: S.String, score: S.Number })).annotate({
        identifier: "Bm25Score",
      });
    case 4:
      return S.Array(__S(483, __c30, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          fused: S.optional(S.Number),
          bm25Scores: S.optional(__S(484, __c30, 4)),
          vectorDistance: S.optional(S.Number),
        }),
      ).annotate({ identifier: "QueryScores" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          distance: S.optional(S.Number),
          scores: S.optional(__S(485, __c30, 5)),
          key: S.String,
          metadata: S.optional(S.Any),
        }),
      ).annotate({ identifier: "QueryOutputVector" });
    case 7:
      return S.Array(__S(486, __c30, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          vectors: __S(487, __c30, 7),
          distanceMetric: S.optional(S.String),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "QueryVectorsOutput" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tags: __S(48, __c3, 0),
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
      ).annotate({ identifier: "TagResourceInput" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tagKeys: __S(64, __c4, 0).pipe(T.HttpQuery("tagKeys")),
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
      ).annotate({ identifier: "UntagResourceInput" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          indexName: S.optional(S.String),
          indexArn: S.optional(S.String),
          indexMode: S.String,
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/UpdateIndexMode" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateIndexModeInput" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ textSearchConfigurations: S.optional(__S(97, __c6, 1)) }),
      ).annotate({ identifier: "MetadataConfigurationAdd" });
    case 1:
      return S.suspend(() => S.Struct({ metadataKey: S.String })).annotate({
        identifier: "TextSearchConfigurationKey",
      });
    case 2:
      return S.Array(__S(545, __c34, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ textSearchConfigurations: S.optional(__S(546, __c34, 2)) }),
      ).annotate({ identifier: "MetadataConfigurationDelete" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          vectorBucketName: S.optional(S.String),
          indexName: S.optional(S.String),
          indexArn: S.optional(S.String),
          add: S.optional(__S(544, __c34, 0)),
          delete: S.optional(__S(547, __c34, 3)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/UpdateMetadataConfiguration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateMetadataConfigurationInput" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
