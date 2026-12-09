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
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "Marketplace Reporting",
  serviceShapeName: "AWSMarketplaceReporting",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "aws-marketplace" });
const ver = /*@__PURE__*/ T.ServiceVersion("2018-05-10");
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
              `https://reporting-marketplace-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(
              `https://reporting-marketplace-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            );
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(
              `https://reporting-marketplace.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(
          `https://reporting-marketplace.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
        );
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://reporting-marketplace.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "MarketplaceReporting",
  service: "MarketplaceReporting",
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class BadRequestException
  extends /*@__PURE__*/ S.TaggedError<BadRequestException>()(
    "BadRequestException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()(
    "ConflictException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class IdempotentParameterMismatchException
  extends /*@__PURE__*/ S.TaggedError<IdempotentParameterMismatchException>()(
    "IdempotentParameterMismatchException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(500),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class KmsKeyAccessException
  extends /*@__PURE__*/ S.TaggedError<KmsKeyAccessException>()(
    "KmsKeyAccessException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withBadRequestError) {}
export class S3AccessException
  extends /*@__PURE__*/ S.TaggedError<S3AccessException>()(
    "S3AccessException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(402),
  ).pipe(C.withQuotaError) {}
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
export type SellerDatasetIdentifier = string;
export type DeliveryMethod = "S3" | (string & {});
export type S3BucketArn = string;
export type KmsKeyArn = string;
export type ClientToken = string;
export type TagKey = string;
export type TagValue = string;
export type TagMap = { [key: string]: string | undefined };
export interface CreateDataSubscriptionInput {
  datasetIdentifier: string;
  deliveryMethod: DeliveryMethod;
  s3Arn: string;
  kmsKeyArn: string;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type DataSubscriptionIdentifier = string;
export interface CreateDataSubscriptionOutput {
  dataSubscriptionIdentifier: string;
}
export interface DeleteDataSubscriptionInput {
  dataSubscriptionIdentifier: string;
}
export interface DeleteDataSubscriptionOutput {}
export type DashboardIdentifier = string;
export type EmbeddingDomain = string;
export type EmbeddingDomains = string[];
export interface GetBuyerDashboardInput {
  dashboardIdentifier: string;
  embeddingDomains: string[];
}
export interface GetBuyerDashboardOutput {
  embedUrl: string;
  dashboardIdentifier: string;
  embeddingDomains: string[];
}
export interface GetDataSubscriptionInput {
  dataSubscriptionIdentifier: string;
}
export type DeliveryStatus =
  | "Initiated"
  | "Pending"
  | "Created"
  | "Create_Failed"
  | "Deleted"
  | "Delete_Failed"
  | (string & {});
export type DeliveryStatusMessage = string;
export interface GetDataSubscriptionOutput {
  dataSubscriptionIdentifier: string;
  datasetIdentifier: string;
  deliveryMethod: DeliveryMethod;
  s3Arn: string;
  kmsKeyArn: string;
  createTimestamp: Date;
  deliveryCompleteness?: Date | undefined;
  deliveryStatus: DeliveryStatus;
  deliveryStatusMessage?: string | undefined;
  deleteTimestamp?: Date | undefined;
}
export type NextToken = string;
export interface ListDataSubscriptionsInput {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface DataSubscriptionSummary {
  dataSubscriptionIdentifier: string;
  datasetIdentifier: string;
}
export type DataSubscriptionSummaryList = DataSubscriptionSummary[];
export interface ListDataSubscriptionsOutput {
  dataSubscriptions: DataSubscriptionSummary[];
  nextToken?: string | undefined;
}
export interface ListTagsForResourceInput {
  resourceArn: string;
}
export interface ListTagsForResourceOutput {
  tags: { [key: string]: string | undefined };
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
export type CreateDataSubscriptionError =
  | AccessDeniedException
  | BadRequestException
  | ConflictException
  | IdempotentParameterMismatchException
  | InternalServerException
  | KmsKeyAccessException
  | S3AccessException
  | ServiceQuotaExceededException
  | ThrottlingException
  | UnauthorizedException
  | CommonErrors;
/**
 * Creates a data subscription that delivers a seller dataset to an S3 bucket in the caller's AWS account on a schedule. The delivery destination is validated before the subscription is created: the service performs a test write to the bucket as its delivery principal using the supplied KMS key. Subscriptions are immutable; delete and recreate to change one.
 */
export const createDataSubscription: API.OperationMethod<
  CreateDataSubscriptionInput & RegionInput,
  CreateDataSubscriptionOutput,
  CreateDataSubscriptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<CreateDataSubscriptionInput>,
  output: __S(1, __c0, 1) as any as S.Schema<CreateDataSubscriptionOutput>,
  errors: [
    AccessDeniedException,
    BadRequestException,
    ConflictException,
    IdempotentParameterMismatchException,
    InternalServerException,
    KmsKeyAccessException,
    S3AccessException,
    ServiceQuotaExceededException,
    ThrottlingException,
    UnauthorizedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDataSubscription",
  telemetry: TELEMETRY,
  span: "CreateDataSubscription",
}));

export type DeleteDataSubscriptionError =
  | AccessDeniedException
  | BadRequestException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | CommonErrors;
/**
 * Deletes a data subscription owned by the calling account. Delivery stops immediately; data already delivered stays in the caller's bucket. Deleting an already-deleted subscription succeeds.
 */
export const deleteDataSubscription: API.OperationMethod<
  DeleteDataSubscriptionInput & RegionInput,
  DeleteDataSubscriptionOutput,
  DeleteDataSubscriptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8, __c2, 0) as any as S.Schema<DeleteDataSubscriptionInput>,
  output: __S(12, __c3, 0) as any as S.Schema<DeleteDataSubscriptionOutput>,
  errors: [
    AccessDeniedException,
    BadRequestException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDataSubscription",
  telemetry: TELEMETRY,
  span: "DeleteDataSubscription",
}));

export type GetBuyerDashboardError =
  | AccessDeniedException
  | BadRequestException
  | InternalServerException
  | UnauthorizedException
  | CommonErrors;
/**
 * Generates an embedding URL for an Amazon QuickSight dashboard for an anonymous user.
 *
 * This API is available only to Amazon Web Services Organization management accounts or delegated administrators registered for the procurement insights (`procurement-insights.marketplace.amazonaws.com`) feature.
 *
 * The following rules apply to a generated URL:
 *
 * - It contains a temporary bearer token, valid for 5 minutes after it is generated. Once redeemed within that period, it cannot be re-used again.
 *
 * - It has a session lifetime of one hour. The 5-minute validity period runs separately from the session lifetime.
 */
export const getBuyerDashboard: API.OperationMethod<
  GetBuyerDashboardInput & RegionInput,
  GetBuyerDashboardOutput,
  GetBuyerDashboardError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(16, __c4, 0) as any as S.Schema<GetBuyerDashboardInput>,
  output: __S(17, __c4, 1) as any as S.Schema<GetBuyerDashboardOutput>,
  errors: [
    AccessDeniedException,
    BadRequestException,
    InternalServerException,
    UnauthorizedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetBuyerDashboard",
  telemetry: TELEMETRY,
  span: "GetBuyerDashboard",
}));

export type GetDataSubscriptionError =
  | AccessDeniedException
  | BadRequestException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | CommonErrors;
/**
 * Returns the full details of a data subscription owned by the calling account, including its delivery status and how far delivery has progressed.
 */
export const getDataSubscription: API.OperationMethod<
  GetDataSubscriptionInput & RegionInput,
  GetDataSubscriptionOutput,
  GetDataSubscriptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(24, __c6, 0) as any as S.Schema<GetDataSubscriptionInput>,
  output: __S(25, __c6, 1) as any as S.Schema<GetDataSubscriptionOutput>,
  errors: [
    AccessDeniedException,
    BadRequestException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDataSubscription",
  telemetry: TELEMETRY,
  span: "GetDataSubscription",
}));

export type ListDataSubscriptionsError =
  | AccessDeniedException
  | BadRequestException
  | InternalServerException
  | ThrottlingException
  | UnauthorizedException
  | CommonErrors;
/**
 * Lists the data subscriptions owned by the calling account. Deleted subscriptions are not listed; use GetDataSubscription to retrieve a deleted subscription by its ARN.
 */
export const listDataSubscriptions: API.PaginatedOperationMethod<
  ListDataSubscriptionsInput & RegionInput,
  ListDataSubscriptionsOutput,
  ListDataSubscriptionsError,
  Credentials | HttpClient.HttpClient,
  DataSubscriptionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(28, __c7, 0) as any as S.Schema<ListDataSubscriptionsInput>,
  output: __S(31, __c7, 3) as any as S.Schema<ListDataSubscriptionsOutput>,
  errors: [
    AccessDeniedException,
    BadRequestException,
    InternalServerException,
    ThrottlingException,
    UnauthorizedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDataSubscriptions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "dataSubscriptions",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDataSubscriptions",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | BadRequestException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | CommonErrors;
/**
 * Lists the tags on a data subscription owned by the calling account.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceInput & RegionInput,
  ListTagsForResourceOutput,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c8, 0) as any as S.Schema<ListTagsForResourceInput>,
  output: __S(33, __c8, 1) as any as S.Schema<ListTagsForResourceOutput>,
  errors: [
    AccessDeniedException,
    BadRequestException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type TagResourceError =
  | AccessDeniedException
  | BadRequestException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | CommonErrors;
/**
 * Adds or overwrites tags on a data subscription owned by the calling account.
 */
export const tagResource: API.OperationMethod<
  TagResourceInput & RegionInput,
  TagResourceOutput,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(36, __c9, 0) as any as S.Schema<TagResourceInput>,
  output: __S(12, __c3, 0) as any as S.Schema<TagResourceOutput>,
  errors: [
    AccessDeniedException,
    BadRequestException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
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
  | BadRequestException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | CommonErrors;
/**
 * Removes the named tag keys from a data subscription owned by the calling account.
 */
export const untagResource: API.OperationMethod<
  UntagResourceInput & RegionInput,
  UntagResourceOutput,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(40, __c10, 0) as any as S.Schema<UntagResourceInput>,
  output: __S(12, __c3, 0) as any as S.Schema<UntagResourceOutput>,
  errors: [
    AccessDeniedException,
    BadRequestException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          datasetIdentifier: S.String,
          deliveryMethod: S.String,
          s3Arn: S.String,
          kmsKeyArn: S.String,
          clientToken: S.optional(S.String),
          tags: S.optional(__S(4, __c1, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/createDataSubscription" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateDataSubscriptionInput" });
    case 1:
      return S.suspend(() => S.Struct({ dataSubscriptionIdentifier: S.String })).annotate({
        identifier: "CreateDataSubscriptionOutput",
      });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ dataSubscriptionIdentifier: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/deleteDataSubscription" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteDataSubscriptionInput" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "DeleteDataSubscriptionOutput" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ dashboardIdentifier: S.String, embeddingDomains: __S(20, __c5, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/getBuyerDashboard" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetBuyerDashboardInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          embedUrl: S.String,
          dashboardIdentifier: S.String,
          embeddingDomains: __S(20, __c5, 0),
        }),
      ).annotate({ identifier: "GetBuyerDashboardOutput" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ dataSubscriptionIdentifier: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/getDataSubscription" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDataSubscriptionInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          dataSubscriptionIdentifier: S.String,
          datasetIdentifier: S.String,
          deliveryMethod: S.String,
          s3Arn: S.String,
          kmsKeyArn: S.String,
          createTimestamp: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          deliveryCompleteness: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          deliveryStatus: S.String,
          deliveryStatusMessage: S.optional(S.String),
          deleteTimestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GetDataSubscriptionOutput" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ maxResults: S.optional(S.Number), nextToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/listDataSubscriptions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDataSubscriptionsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ dataSubscriptionIdentifier: S.String, datasetIdentifier: S.String }),
      ).annotate({ identifier: "DataSubscriptionSummary" });
    case 2:
      return S.Array(__S(29, __c7, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ dataSubscriptions: __S(30, __c7, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListDataSubscriptionsOutput" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/listTagsForResource" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTagsForResourceInput" });
    case 1:
      return S.suspend(() => S.Struct({ tags: __S(4, __c1, 0) })).annotate({
        identifier: "ListTagsForResourceOutput",
      });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String, tags: __S(4, __c1, 0) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/tagResource" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagResourceInput" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String, tagKeys: __S(20, __c5, 0) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/untagResource" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagResourceInput" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
