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
  sdkId: "LakeFormation",
  serviceShapeName: "AWSLakeFormation",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "lakeformation" });
const ver = /*@__PURE__*/ T.ServiceVersion("2017-03-31");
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
              `https://lakeformation-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(
              `https://lakeformation-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            );
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(
              `https://lakeformation.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://lakeformation.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://lakeformation.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "LakeFormation",
  service: "LakeFormation",
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class AlreadyExistsException
  extends /*@__PURE__*/ S.TaggedError<AlreadyExistsException>()("AlreadyExistsException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withAlreadyExistsError) {}
export class ConcurrentModificationException
  extends /*@__PURE__*/ S.TaggedError<ConcurrentModificationException>()(
    "ConcurrentModificationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()("ConflictException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class EntityNotFoundException
  extends /*@__PURE__*/ S.TaggedError<EntityNotFoundException>()("EntityNotFoundException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class ExpiredException
  extends /*@__PURE__*/ S.TaggedError<ExpiredException>()(
    "ExpiredException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(410),
  ).pipe(C.withBadRequestError) {}
export class FederationSourceException
  extends /*@__PURE__*/ S.TaggedError<FederationSourceException>()("FederationSourceException", {
    FederationSourceErrorCode: /*@__PURE__*/ S.optional(
      /*@__PURE__*/ S.suspend(() => S.String).annotate({ identifier: "FederationSourceErrorCode" }),
    ),
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class FederationSourceRetryableException
  extends /*@__PURE__*/ S.TaggedError<FederationSourceRetryableException>()(
    "FederationSourceRetryableException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class GlueEncryptionException
  extends /*@__PURE__*/ S.TaggedError<GlueEncryptionException>()("GlueEncryptionException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InternalServiceException
  extends /*@__PURE__*/ S.TaggedError<InternalServiceException>()(
    "InternalServiceException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(500),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class InvalidInputException
  extends /*@__PURE__*/ S.TaggedError<InvalidInputException>()(
    "InvalidInputException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class InvalidLakeFormationPrincipal
  extends /*@__PURE__*/ S.TaggedError<InvalidLakeFormationPrincipal>()(
    "InvalidLakeFormationPrincipal",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.SyntheticError({
      from: "InvalidInputException",
      message: { includes: "Invalid principal" },
    }),
  ).pipe(C.withBadRequestError, C.withRetryableError) {}
export class LastServiceLinkedRoleRegistration
  extends /*@__PURE__*/ S.TaggedError<LastServiceLinkedRoleRegistration>()(
    "LastServiceLinkedRoleRegistration",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.SyntheticError({
      from: "InvalidInputException",
      message: { includes: "Must manually delete service-linked role" },
    }),
  ).pipe(C.withConflictError) {}
export class OperationTimeoutException
  extends /*@__PURE__*/ S.TaggedError<OperationTimeoutException>()("OperationTimeoutException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class PermissionTypeMismatchException
  extends /*@__PURE__*/ S.TaggedError<PermissionTypeMismatchException>()(
    "PermissionTypeMismatchException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class ResourceNotReadyException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotReadyException>()(
    "ResourceNotReadyException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ResourceNumberLimitExceededException
  extends /*@__PURE__*/ S.TaggedError<ResourceNumberLimitExceededException>()(
    "ResourceNumberLimitExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class StatisticsNotReadyYetException
  extends /*@__PURE__*/ S.TaggedError<StatisticsNotReadyYetException>()(
    "StatisticsNotReadyYetException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(420),
  ) {}
export class ThrottledException
  extends /*@__PURE__*/ S.TaggedError<ThrottledException>()(
    "ThrottledException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.HttpError(429),
      /*@__PURE__*/ T.Retryable({ throttling: true }),
    ),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class TransactionCanceledException
  extends /*@__PURE__*/ S.TaggedError<TransactionCanceledException>()(
    "TransactionCanceledException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class TransactionCommitInProgressException
  extends /*@__PURE__*/ S.TaggedError<TransactionCommitInProgressException>()(
    "TransactionCommitInProgressException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class TransactionCommittedException
  extends /*@__PURE__*/ S.TaggedError<TransactionCommittedException>()(
    "TransactionCommittedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class WorkUnitsNotReadyYetException
  extends /*@__PURE__*/ S.TaggedError<WorkUnitsNotReadyYetException>()(
    "WorkUnitsNotReadyYetException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(420),
  ) {}
export type CatalogIdString = string;
export type AnyResourceSupportedTypes = "TABLE" | "ALL" | (string & {});
export interface AnyResource {
  CatalogId?: string | undefined;
  ResourceType: AnyResourceSupportedTypes;
}
export interface CatalogResource {
  Id?: string | undefined;
}
export type NameString = string;
export interface DatabaseResource {
  CatalogId?: string | undefined;
  Name: string;
}
export interface TableWildcard {}
export interface TableResource {
  CatalogId?: string | undefined;
  DatabaseName: string;
  Name?: string | undefined;
  TableWildcard?: TableWildcard | undefined;
}
export type ColumnNames = string[];
export interface ColumnWildcard {
  ExcludedColumnNames?: string[] | undefined;
}
export interface TableWithColumnsResource {
  CatalogId?: string | undefined;
  DatabaseName: string;
  Name: string;
  ColumnNames?: string[] | undefined;
  ColumnWildcard?: ColumnWildcard | undefined;
}
export type ResourceArnString = string;
export interface DataLocationResource {
  CatalogId?: string | undefined;
  ResourceArn: string;
}
export interface DataCellsFilterResource {
  TableCatalogId?: string | undefined;
  DatabaseName?: string | undefined;
  TableName?: string | undefined;
  Name?: string | undefined;
}
export type LFTagValue = string;
export type TagValueList = string[];
export interface LFTagKeyResource {
  CatalogId?: string | undefined;
  TagKey: string;
  TagValues: string[];
}
export type ResourceType = "DATABASE" | "TABLE" | (string & {});
export type LFTagKey = string;
export interface LFTag {
  TagKey: string;
  TagValues: string[];
}
export type Expression = LFTag[];
export interface LFTagPolicyResource {
  CatalogId?: string | undefined;
  ResourceType: ResourceType;
  Expression?: LFTag[] | undefined;
  ExpressionName?: string | undefined;
}
export interface LFTagExpressionResource {
  CatalogId?: string | undefined;
  Name: string;
}
export interface RLSPolicyResource {
  CatalogId?: string | undefined;
  Name: string;
}
export interface UserDefinedFunctionWildcard {}
export interface UserDefinedFunctionResource {
  CatalogId?: string | undefined;
  DatabaseName: string;
  Name?: string | undefined;
  UserDefinedFunctionWildcard?: UserDefinedFunctionWildcard | undefined;
}
export interface Resource {
  AnyResource?: AnyResource | undefined;
  Catalog?: CatalogResource | undefined;
  Database?: DatabaseResource | undefined;
  Table?: TableResource | undefined;
  TableWithColumns?: TableWithColumnsResource | undefined;
  DataLocation?: DataLocationResource | undefined;
  DataCellsFilter?: DataCellsFilterResource | undefined;
  LFTag?: LFTagKeyResource | undefined;
  LFTagPolicy?: LFTagPolicyResource | undefined;
  LFTagExpression?: LFTagExpressionResource | undefined;
  RLSPolicy?: RLSPolicyResource | undefined;
  UserDefinedFunction?: UserDefinedFunctionResource | undefined;
}
export interface LFTagPair {
  CatalogId?: string | undefined;
  TagKey: string;
  TagValues: string[];
}
export type LFTagsList = LFTagPair[];
export interface AddLFTagsToResourceRequest {
  CatalogId?: string | undefined;
  Resource: Resource;
  LFTags: LFTagPair[];
}
export type DescriptionString = string;
export interface ErrorDetail {
  ErrorCode?: string | undefined;
  ErrorMessage?: string | undefined;
}
export interface LFTagError {
  LFTag?: LFTagPair | undefined;
  Error?: ErrorDetail | undefined;
}
export type LFTagErrors = LFTagError[];
export interface AddLFTagsToResourceResponse {
  Failures?: LFTagError[] | undefined;
}
export type DataLakePrincipalString = string;
export interface DataLakePrincipal {
  DataLakePrincipalIdentifier?: string | undefined;
}
export type ValueString = string;
export type AnalyzeAccessGroupList = string[];
export type ContextAttributeKey = string;
export type ContextAttributeValue = string;
export type ContextAttributeProviderType = "IAM" | "IDP" | (string & {});
export interface ContextAttribute {
  Key?: string | undefined;
  Value?: string | undefined;
  ProviderType?: ContextAttributeProviderType | undefined;
}
export type ContextAttributesList = ContextAttribute[];
export interface AnalyzeAccessRequest {
  Principal: DataLakePrincipal;
  Groups?: string[] | undefined;
  ContextAttributes?: ContextAttribute[] | undefined;
  Resource: Resource;
}
export type Permission =
  | "ALL"
  | "SELECT"
  | "ALTER"
  | "DROP"
  | "DELETE"
  | "INSERT"
  | "DESCRIBE"
  | "CREATE_DATABASE"
  | "CREATE_TABLE"
  | "DATA_LOCATION_ACCESS"
  | "CREATE_LF_TAG"
  | "ASSOCIATE"
  | "GRANT_WITH_LF_TAG_EXPRESSION"
  | "CREATE_LF_TAG_EXPRESSION"
  | "CREATE_CATALOG"
  | "SUPER_USER"
  | "EXECUTE"
  | (string & {});
export type PermissionList = Permission[];
export type PredicateString = string;
export interface AllRowsWildcard {}
export interface RowFilter {
  FilterExpression?: string | undefined;
  AllRowsWildcard?: AllRowsWildcard | undefined;
}
export interface CellFilter {
  ColumnName?: string | undefined;
  RowFilterExpression?: string | undefined;
}
export type CellFilters = CellFilter[];
export interface SelectActionDetails {
  AuthorizedColumns?: string[] | undefined;
  RowFilter?: RowFilter | undefined;
  CellFilters?: CellFilter[] | undefined;
}
export type ExpressionString = string;
export interface Condition {
  Expression?: string | undefined;
}
export interface AccessContribution {
  Principal?: DataLakePrincipal | undefined;
  Resource?: Resource | undefined;
  Actions?: Permission[] | undefined;
  IssuingSource?: string | undefined;
  Condition?: Condition | undefined;
}
export type AccessContributionList = AccessContribution[];
export interface RLSContribution {
  Principal?: DataLakePrincipal | undefined;
  Resource?: Resource | undefined;
  PolicyName?: string | undefined;
  IssuingSource?: string | undefined;
  Condition?: Condition | undefined;
}
export type RLSContributionList = RLSContribution[];
export interface AccessDecision {
  Principal?: DataLakePrincipal | undefined;
  AuthorizedActions?: Permission[] | undefined;
  SelectActionDetails?: SelectActionDetails | undefined;
  ContributingGrants?: AccessContribution[] | undefined;
  ContributingRLSPolicies?: RLSContribution[] | undefined;
}
export interface AnalyzeAccessResponse {
  AccessDecision?: AccessDecision | undefined;
}
export type SAMLAssertionString = string;
export type IAMRoleArn = string;
export type IAMSAMLProviderArn = string;
export type CredentialTimeoutDurationSecondInteger = number;
export interface AssumeDecoratedRoleWithSAMLRequest {
  SAMLAssertion: string;
  RoleArn: string;
  PrincipalArn: string;
  DurationSeconds?: number | undefined;
}
export type AccessKeyIdString = string;
export type SecretAccessKeyString = string;
export type SessionTokenString = string;
export type ExpirationTimestamp = Date;
export interface AssumeDecoratedRoleWithSAMLResponse {
  AccessKeyId?: string | undefined;
  SecretAccessKey?: string | redacted.Redacted<string> | undefined;
  SessionToken?: string | redacted.Redacted<string> | undefined;
  Expiration?: Date | undefined;
}
export interface AttachRLSPolicyRequest {
  Name: string;
  Resource: Resource;
  Principal?: DataLakePrincipal | undefined;
  Condition?: Condition | undefined;
  SetDefault?: boolean | undefined;
}
export interface AttachRLSPolicyResponse {}
export type Identifier = string;
export interface BatchPermissionsRequestEntry {
  Id: string;
  Principal?: DataLakePrincipal | undefined;
  Resource?: Resource | undefined;
  Permissions?: Permission[] | undefined;
  Condition?: Condition | undefined;
  PermissionsWithGrantOption?: Permission[] | undefined;
}
export type BatchPermissionsRequestEntryList = BatchPermissionsRequestEntry[];
export interface BatchGrantPermissionsRequest {
  CatalogId?: string | undefined;
  Entries: BatchPermissionsRequestEntry[];
}
export interface BatchPermissionsFailureEntry {
  RequestEntry?: BatchPermissionsRequestEntry | undefined;
  Error?: ErrorDetail | undefined;
}
export type BatchPermissionsFailureList = BatchPermissionsFailureEntry[];
export interface BatchGrantPermissionsResponse {
  Failures?: BatchPermissionsFailureEntry[] | undefined;
}
export interface BatchRevokePermissionsRequest {
  CatalogId?: string | undefined;
  Entries: BatchPermissionsRequestEntry[];
}
export interface BatchRevokePermissionsResponse {
  Failures?: BatchPermissionsFailureEntry[] | undefined;
}
export type TransactionIdString = string;
export interface CancelTransactionRequest {
  TransactionId: string;
}
export interface CancelTransactionResponse {}
export interface CommitTransactionRequest {
  TransactionId: string;
}
export type TransactionStatus =
  | "ACTIVE"
  | "COMMITTED"
  | "ABORTED"
  | "COMMIT_IN_PROGRESS"
  | (string & {});
export interface CommitTransactionResponse {
  TransactionStatus?: TransactionStatus | undefined;
}
export type VersionString = string;
export interface DataCellsFilter {
  TableCatalogId: string;
  DatabaseName: string;
  TableName: string;
  Name: string;
  RowFilter?: RowFilter | undefined;
  ColumnNames?: string[] | undefined;
  ColumnWildcard?: ColumnWildcard | undefined;
  VersionId?: string | undefined;
}
export interface CreateDataCellsFilterRequest {
  TableData: DataCellsFilter;
}
export interface CreateDataCellsFilterResponse {}
export type IdentityCenterInstanceArn = string;
export type EnableStatus = "ENABLED" | "DISABLED" | (string & {});
export type ScopeTarget = string;
export type ScopeTargets = string[];
export interface ExternalFilteringConfiguration {
  Status: EnableStatus;
  AuthorizedTargets: string[];
}
export type DataLakePrincipalList = DataLakePrincipal[];
export type ServiceAuthorization = "ENABLED" | "DISABLED" | (string & {});
export interface RedshiftConnect {
  Authorization: ServiceAuthorization;
}
export type RedshiftScopeUnion = { RedshiftConnect: RedshiftConnect };
export type RedshiftServiceIntegrations = RedshiftScopeUnion[];
export type ServiceIntegrationUnion = { Redshift: RedshiftScopeUnion[] };
export type ServiceIntegrationList = ServiceIntegrationUnion[];
export interface CreateLakeFormationIdentityCenterConfigurationRequest {
  CatalogId?: string | undefined;
  InstanceArn?: string | undefined;
  ExternalFiltering?: ExternalFilteringConfiguration | undefined;
  ShareRecipients?: DataLakePrincipal[] | undefined;
  ServiceIntegrations?: ServiceIntegrationUnion[] | undefined;
}
export type ApplicationArn = string;
export interface CreateLakeFormationIdentityCenterConfigurationResponse {
  ApplicationArn?: string | undefined;
}
export interface CreateLakeFormationOptInRequest {
  Principal: DataLakePrincipal;
  Resource: Resource;
  Condition?: Condition | undefined;
}
export interface CreateLakeFormationOptInResponse {}
export interface CreateLFTagRequest {
  CatalogId?: string | undefined;
  TagKey: string;
  TagValues: string[];
}
export interface CreateLFTagResponse {}
export interface CreateLFTagExpressionRequest {
  Name: string;
  Description?: string | undefined;
  CatalogId?: string | undefined;
  Expression: LFTag[];
}
export interface CreateLFTagExpressionResponse {}
export type ColumnTypeString = string;
export interface Column {
  Name: string;
  Type?: string | undefined;
}
export type ColumnList = Column[];
export interface CreateRLSPolicyRequest {
  Name: string;
  AttachmentColumns: Column[];
  FilterExpression: string;
}
export interface CreateRLSPolicyResponse {}
export interface DeleteDataCellsFilterRequest {
  TableCatalogId?: string | undefined;
  DatabaseName?: string | undefined;
  TableName?: string | undefined;
  Name?: string | undefined;
}
export interface DeleteDataCellsFilterResponse {}
export interface DeleteLakeFormationIdentityCenterConfigurationRequest {
  CatalogId?: string | undefined;
}
export interface DeleteLakeFormationIdentityCenterConfigurationResponse {}
export interface DeleteLakeFormationOptInRequest {
  Principal: DataLakePrincipal;
  Resource: Resource;
  Condition?: Condition | undefined;
}
export interface DeleteLakeFormationOptInResponse {}
export interface DeleteLFTagRequest {
  CatalogId?: string | undefined;
  TagKey: string;
}
export interface DeleteLFTagResponse {}
export interface DeleteLFTagExpressionRequest {
  Name: string;
  CatalogId?: string | undefined;
}
export interface DeleteLFTagExpressionResponse {}
export type URI = string;
export type ETagString = string;
export interface VirtualObject {
  Uri: string;
  ETag?: string | undefined;
}
export type VirtualObjectList = VirtualObject[];
export interface DeleteObjectsOnCancelRequest {
  CatalogId?: string | undefined;
  DatabaseName: string;
  TableName: string;
  TransactionId: string;
  Objects: VirtualObject[];
}
export interface DeleteObjectsOnCancelResponse {}
export interface DeleteRLSPolicyRequest {
  Name: string;
}
export interface DeleteRLSPolicyResponse {}
export interface DeregisterResourceRequest {
  ResourceArn: string;
}
export interface DeregisterResourceResponse {}
export interface DescribeLakeFormationIdentityCenterConfigurationRequest {
  CatalogId?: string | undefined;
}
export type RAMResourceShareArn = string;
export interface DescribeLakeFormationIdentityCenterConfigurationResponse {
  CatalogId?: string | undefined;
  InstanceArn?: string | undefined;
  ApplicationArn?: string | undefined;
  ExternalFiltering?: ExternalFilteringConfiguration | undefined;
  ShareRecipients?: DataLakePrincipal[] | undefined;
  ServiceIntegrations?: ServiceIntegrationUnion[] | undefined;
  ResourceShare?: string | undefined;
}
export interface DescribeResourceRequest {
  ResourceArn: string;
}
export type LastModifiedTimestamp = Date;
export type VerificationStatus =
  | "VERIFIED"
  | "VERIFICATION_FAILED"
  | "NOT_VERIFIED"
  | (string & {});
export type AccountIdString = string;
export interface ResourceInfo {
  ResourceArn?: string | undefined;
  RoleArn?: string | undefined;
  LastModified?: Date | undefined;
  WithFederation?: boolean | undefined;
  HybridAccessEnabled?: boolean | undefined;
  WithPrivilegedAccess?: boolean | undefined;
  VerificationStatus?: VerificationStatus | undefined;
  ExpectedResourceOwnerAccount?: string | undefined;
}
export interface DescribeResourceResponse {
  ResourceInfo?: ResourceInfo | undefined;
}
export interface DescribeTransactionRequest {
  TransactionId: string;
}
export interface TransactionDescription {
  TransactionId?: string | undefined;
  TransactionStatus?: TransactionStatus | undefined;
  TransactionStartTime?: Date | undefined;
  TransactionEndTime?: Date | undefined;
}
export interface DescribeTransactionResponse {
  TransactionDescription?: TransactionDescription | undefined;
}
export interface DetachRLSPolicyRequest {
  Name: string;
  Resource: Resource;
  Principal?: DataLakePrincipal | undefined;
  Condition?: Condition | undefined;
  RemoveDefault?: boolean | undefined;
}
export interface DetachRLSPolicyResponse {}
export interface ExtendTransactionRequest {
  TransactionId?: string | undefined;
}
export interface ExtendTransactionResponse {}
export interface GetDataCellsFilterRequest {
  TableCatalogId: string;
  DatabaseName: string;
  TableName: string;
  Name: string;
}
export interface GetDataCellsFilterResponse {
  DataCellsFilter?: DataCellsFilter | undefined;
}
export interface GetDataLakePrincipalRequest {}
export type IdentityString = string;
export interface GetDataLakePrincipalResponse {
  Identity?: string | undefined;
}
export interface GetDataLakeSettingsRequest {
  CatalogId?: string | undefined;
}
export interface PrincipalPermissions {
  Principal?: DataLakePrincipal | undefined;
  Permissions?: Permission[] | undefined;
}
export type PrincipalPermissionsList = PrincipalPermissions[];
export type KeyString = string;
export type ParametersMapValue = string;
export type ParametersMap = { [key: string]: string | undefined };
export type TrustedResourceOwners = string[];
export type AuthorizedSessionTagValueList = string[];
export type IdpScopeList = DataLakePrincipal[];
export interface IdpSettings {
  Scope?: DataLakePrincipal[] | undefined;
  UseIAMRoleGrants?: boolean | undefined;
}
export interface DataLakeSettings {
  DataLakeAdmins?: DataLakePrincipal[] | undefined;
  ReadOnlyAdmins?: DataLakePrincipal[] | undefined;
  CreateDatabaseDefaultPermissions?: PrincipalPermissions[] | undefined;
  CreateTableDefaultPermissions?: PrincipalPermissions[] | undefined;
  Parameters?: { [key: string]: string | undefined } | undefined;
  TrustedResourceOwners?: string[] | undefined;
  AllowExternalDataFiltering?: boolean | undefined;
  AllowFullTableExternalDataAccess?: boolean | undefined;
  ExternalDataFilteringAllowList?: DataLakePrincipal[] | undefined;
  AuthorizedSessionTagValueList?: string[] | undefined;
  IdpSettings?: IdpSettings | undefined;
}
export interface GetDataLakeSettingsResponse {
  DataLakeSettings?: DataLakeSettings | undefined;
}
export type Token = string;
export type PageSize = number;
export interface GetEffectivePermissionsForPathRequest {
  CatalogId?: string | undefined;
  ResourceArn: string;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export type ResourceShareList = string[];
export interface DetailsMap {
  ResourceShare?: string[] | undefined;
}
export interface PrincipalResourcePermissions {
  Principal?: DataLakePrincipal | undefined;
  Resource?: Resource | undefined;
  Condition?: Condition | undefined;
  Permissions?: Permission[] | undefined;
  PermissionsWithGrantOption?: Permission[] | undefined;
  AdditionalDetails?: DetailsMap | undefined;
  LastUpdated?: Date | undefined;
  LastUpdatedBy?: string | undefined;
}
export type PrincipalResourcePermissionsList = PrincipalResourcePermissions[];
export interface GetEffectivePermissionsForPathResponse {
  Permissions?: PrincipalResourcePermissions[] | undefined;
  NextToken?: string | undefined;
}
export type ResourceArnList = string[];
export type SessionDurationSecondInteger = number;
export interface GetGlueFunctionSessionContextRequest {
  UserDefinedFunctionArns: string[];
  DurationSeconds?: number | undefined;
}
export type SessionContextIdString = string;
export interface GetGlueFunctionSessionContextResponse {
  SessionContextId?: string | undefined;
  Expiration?: Date | undefined;
}
export interface GetLFTagRequest {
  CatalogId?: string | undefined;
  TagKey: string;
}
export interface GetLFTagResponse {
  CatalogId?: string | undefined;
  TagKey?: string | undefined;
  TagValues?: string[] | undefined;
}
export interface GetLFTagExpressionRequest {
  Name: string;
  CatalogId?: string | undefined;
}
export interface GetLFTagExpressionResponse {
  Name?: string | undefined;
  Description?: string | undefined;
  CatalogId?: string | undefined;
  Expression?: LFTag[] | undefined;
}
export type GetQueryStateRequestQueryIdString = string;
export interface GetQueryStateRequest {
  QueryId: string;
}
export type ErrorMessageString = string;
export type QueryStateString =
  | "PENDING"
  | "WORKUNITS_AVAILABLE"
  | "ERROR"
  | "FINISHED"
  | "EXPIRED"
  | (string & {});
export interface GetQueryStateResponse {
  Error?: string | undefined;
  State: QueryStateString;
}
export type GetQueryStatisticsRequestQueryIdString = string;
export interface GetQueryStatisticsRequest {
  QueryId: string;
}
export type NumberOfMilliseconds = number;
export type NumberOfBytes = number;
export type NumberOfItems = number;
export interface ExecutionStatistics {
  AverageExecutionTimeMillis?: number | undefined;
  DataScannedBytes?: number | undefined;
  WorkUnitsExecutedCount?: number | undefined;
}
export interface PlanningStatistics {
  EstimatedDataToScanBytes?: number | undefined;
  PlanningTimeMillis?: number | undefined;
  QueueTimeMillis?: number | undefined;
  WorkUnitsGeneratedCount?: number | undefined;
}
export interface GetQueryStatisticsResponse {
  ExecutionStatistics?: ExecutionStatistics | undefined;
  PlanningStatistics?: PlanningStatistics | undefined;
  QuerySubmissionTime?: Date | undefined;
}
export type BooleanNullable = boolean;
export interface GetResourceLFTagsRequest {
  CatalogId?: string | undefined;
  Resource: Resource;
  ShowAssignedLFTags?: boolean | undefined;
}
export interface ColumnLFTag {
  Name?: string | undefined;
  LFTags?: LFTagPair[] | undefined;
}
export type ColumnLFTagsList = ColumnLFTag[];
export interface GetResourceLFTagsResponse {
  LFTagOnDatabase?: LFTagPair[] | undefined;
  LFTagsOnTable?: LFTagPair[] | undefined;
  LFTagsOnColumns?: ColumnLFTag[] | undefined;
}
export interface GetRLSPolicyRequest {
  Name: string;
}
export type RLSPolicyStatus = "VALID" | "INVALID" | (string & {});
export type RLSPolicyStatusReason =
  | "REFERENCED_UDF_DELETED"
  | "REFERENCED_LOOKUP_TABLE_DELETED"
  | (string & {});
export interface RLSPolicy {
  CatalogId?: string | undefined;
  Name?: string | undefined;
  AttachmentColumns?: Column[] | undefined;
  FilterExpression?: string | undefined;
  Status?: RLSPolicyStatus | undefined;
  StatusReason?: RLSPolicyStatusReason | undefined;
}
export interface GetRLSPolicyResponse {
  RLSPolicy?: RLSPolicy | undefined;
}
export type TokenString = string;
export interface GetTableObjectsRequest {
  CatalogId?: string | undefined;
  DatabaseName: string;
  TableName: string;
  TransactionId?: string | undefined;
  QueryAsOfTime?: Date | undefined;
  PartitionPredicate?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type PartitionValueString = string;
export type PartitionValuesList = string[];
export type ObjectSize = number;
export interface TableObject {
  Uri?: string | undefined;
  ETag?: string | undefined;
  Size?: number | undefined;
}
export type TableObjectList = TableObject[];
export interface PartitionObjects {
  PartitionValues?: string[] | undefined;
  Objects?: TableObject[] | undefined;
}
export type PartitionedTableObjectsList = PartitionObjects[];
export interface GetTableObjectsResponse {
  Objects?: PartitionObjects[] | undefined;
  NextToken?: string | undefined;
}
export type AuditContextString = string;
export interface AuditContext {
  AdditionalAuditContext?: string | undefined;
}
export type PathString = string;
export type PathStringList = string[];
export type CredentialsScope = "READ" | "READWRITE" | (string & {});
export interface GetTemporaryDataLocationCredentialsRequest {
  DurationSeconds?: number | undefined;
  AuditContext?: AuditContext | undefined;
  DataLocations?: string[] | undefined;
  CredentialsScope?: CredentialsScope | undefined;
}
export interface TemporaryCredentials {
  AccessKeyId?: string | undefined;
  SecretAccessKey?: string | redacted.Redacted<string> | undefined;
  SessionToken?: string | redacted.Redacted<string> | undefined;
  Expiration?: Date | undefined;
}
export interface GetTemporaryDataLocationCredentialsResponse {
  Credentials?: TemporaryCredentials | undefined;
  AccessibleDataLocations?: string[] | undefined;
  CredentialsScope?: CredentialsScope | undefined;
}
export interface GetTemporaryGlueFunctionCredentialsRequest {
  UserDefinedFunctionArn: string;
  AuditContext?: AuditContext | undefined;
}
export interface GetTemporaryGlueFunctionCredentialsResponse {
  AccessKeyId?: string | undefined;
  SecretAccessKey?: string | undefined;
  SessionToken?: string | undefined;
  Expiration?: Date | undefined;
}
export type ValueStringList = string[];
export interface PartitionValueList {
  Values: string[];
}
export type PermissionType =
  | "COLUMN_PERMISSION"
  | "CELL_FILTER_PERMISSION"
  | "NESTED_PERMISSION"
  | "NESTED_CELL_PERMISSION"
  | (string & {});
export type PermissionTypeList = PermissionType[];
export interface GetTemporaryGluePartitionCredentialsRequest {
  TableArn: string;
  Partition: PartitionValueList;
  Permissions?: Permission[] | undefined;
  DurationSeconds?: number | undefined;
  AuditContext?: AuditContext | undefined;
  SupportedPermissionTypes?: PermissionType[] | undefined;
}
export interface GetTemporaryGluePartitionCredentialsResponse {
  AccessKeyId?: string | undefined;
  SecretAccessKey?: string | redacted.Redacted<string> | undefined;
  SessionToken?: string | redacted.Redacted<string> | undefined;
  Expiration?: Date | undefined;
}
export type HashString = string;
export type NullableString = string;
export type ContextKey = string;
export type ContextValue = string;
export type AdditionalContextMap = { [key: string]: string | undefined };
export interface QuerySessionContext {
  QueryId?: string | undefined;
  QueryStartTime?: Date | undefined;
  ClusterId?: string | undefined;
  QueryAuthorizationId?: string | undefined;
  AdditionalContext?: { [key: string]: string | undefined } | undefined;
}
export interface GetTemporaryGlueTableCredentialsRequest {
  TableArn: string;
  Permissions?: Permission[] | undefined;
  DurationSeconds?: number | undefined;
  AuditContext?: AuditContext | undefined;
  SupportedPermissionTypes?: PermissionType[] | undefined;
  S3Path?: string | undefined;
  QuerySessionContext?: QuerySessionContext | undefined;
}
export interface GetTemporaryGlueTableCredentialsResponse {
  AccessKeyId?: string | undefined;
  SecretAccessKey?: string | redacted.Redacted<string> | undefined;
  SessionToken?: string | redacted.Redacted<string> | undefined;
  Expiration?: Date | undefined;
  VendedS3Path?: string[] | undefined;
}
export type GetWorkUnitResultsRequestQueryIdString = string;
export type GetWorkUnitResultsRequestWorkUnitIdLong = number;
export type SyntheticGetWorkUnitResultsRequestWorkUnitTokenString =
  | string
  | redacted.Redacted<string>;
export interface GetWorkUnitResultsRequest {
  QueryId: string;
  WorkUnitId: number;
  WorkUnitToken: string | redacted.Redacted<string>;
}
export interface GetWorkUnitResultsResponse {
  ResultStream?: T.StreamingOutputBody | undefined;
}
export type GetWorkUnitsRequestQueryIdString = string;
export interface GetWorkUnitsRequest {
  NextToken?: string | undefined;
  PageSize?: number | undefined;
  QueryId: string;
}
export type QueryIdString = string;
export type WorkUnitIdLong = number;
export type WorkUnitTokenString = string;
export interface WorkUnitRange {
  WorkUnitIdMax: number;
  WorkUnitIdMin: number;
  WorkUnitToken: string;
}
export type WorkUnitRangeList = WorkUnitRange[];
export interface GetWorkUnitsResponse {
  NextToken?: string | undefined;
  QueryId: string;
  WorkUnitRanges: WorkUnitRange[];
}
export interface GrantPermissionsRequest {
  CatalogId?: string | undefined;
  Principal: DataLakePrincipal;
  Resource: Resource;
  Permissions: Permission[];
  Condition?: Condition | undefined;
  PermissionsWithGrantOption?: Permission[] | undefined;
}
export interface GrantPermissionsResponse {}
export interface ListDataCellsFilterRequest {
  Table?: TableResource | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export type DataCellsFilterList = DataCellsFilter[];
export interface ListDataCellsFilterResponse {
  DataCellsFilters?: DataCellsFilter[] | undefined;
  NextToken?: string | undefined;
}
export interface ListLakeFormationOptInsRequest {
  Principal?: DataLakePrincipal | undefined;
  Resource?: Resource | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface LakeFormationOptInsInfo {
  Resource?: Resource | undefined;
  Principal?: DataLakePrincipal | undefined;
  Condition?: Condition | undefined;
  LastModified?: Date | undefined;
  LastUpdatedBy?: string | undefined;
}
export type LakeFormationOptInsInfoList = LakeFormationOptInsInfo[];
export interface ListLakeFormationOptInsResponse {
  LakeFormationOptInsInfoList?: LakeFormationOptInsInfo[] | undefined;
  NextToken?: string | undefined;
}
export interface ListLFTagExpressionsRequest {
  CatalogId?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface LFTagExpression {
  Name?: string | undefined;
  Description?: string | undefined;
  CatalogId?: string | undefined;
  Expression?: LFTag[] | undefined;
}
export type LFTagExpressionsList = LFTagExpression[];
export interface ListLFTagExpressionsResponse {
  LFTagExpressions?: LFTagExpression[] | undefined;
  NextToken?: string | undefined;
}
export type ResourceShareType = "FOREIGN" | "ALL" | (string & {});
export interface ListLFTagsRequest {
  CatalogId?: string | undefined;
  ResourceShareType?: ResourceShareType | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ListLFTagsResponse {
  LFTags?: LFTagPair[] | undefined;
  NextToken?: string | undefined;
}
export type DataLakeResourceType =
  | "ANY_RESOURCE"
  | "CATALOG"
  | "DATABASE"
  | "TABLE"
  | "DATA_LOCATION"
  | "LF_TAG"
  | "LF_TAG_POLICY"
  | "LF_TAG_POLICY_DATABASE"
  | "LF_TAG_POLICY_TABLE"
  | "LF_NAMED_TAG_EXPRESSION"
  | "USER_DEFINED_FUNCTION"
  | (string & {});
export type TrueFalseString = string;
export interface ListPermissionsRequest {
  CatalogId?: string | undefined;
  Principal?: DataLakePrincipal | undefined;
  ResourceType?: DataLakeResourceType | undefined;
  Resource?: Resource | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  IncludeRelated?: string | undefined;
}
export interface ListPermissionsResponse {
  PrincipalResourcePermissions?: PrincipalResourcePermissions[] | undefined;
  NextToken?: string | undefined;
}
export type FieldNameString = "RESOURCE_ARN" | "ROLE_ARN" | "LAST_MODIFIED" | (string & {});
export type ComparisonOperator =
  | "EQ"
  | "NE"
  | "LE"
  | "LT"
  | "GE"
  | "GT"
  | "CONTAINS"
  | "NOT_CONTAINS"
  | "BEGINS_WITH"
  | "IN"
  | "BETWEEN"
  | (string & {});
export type StringValue = string;
export type StringValueList = string[];
export interface FilterCondition {
  Field?: FieldNameString | undefined;
  ComparisonOperator?: ComparisonOperator | undefined;
  StringValueList?: string[] | undefined;
}
export type FilterConditionList = FilterCondition[];
export interface ListResourcesRequest {
  FilterConditionList?: FilterCondition[] | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type ResourceInfoList = ResourceInfo[];
export interface ListResourcesResponse {
  ResourceInfoList?: ResourceInfo[] | undefined;
  NextToken?: string | undefined;
}
export interface ListRLSPoliciesRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type RLSPolicyList = RLSPolicy[];
export interface ListRLSPoliciesResponse {
  RLSPolicies?: RLSPolicy[] | undefined;
  NextToken?: string | undefined;
}
export interface ListRLSPolicyAttachmentsRequest {
  Resource?: Resource | undefined;
  Principal?: DataLakePrincipal | undefined;
  PolicyName?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface RLSPolicyAttachment {
  CatalogId?: string | undefined;
  PolicyName?: string | undefined;
  Principal?: DataLakePrincipal | undefined;
  Resource?: Resource | undefined;
  Condition?: Condition | undefined;
  DefaultRLSPolicy?: boolean | undefined;
}
export type RLSPolicyAttachmentList = RLSPolicyAttachment[];
export interface ListRLSPolicyAttachmentsResponse {
  RLSPolicyAttachments?: RLSPolicyAttachment[] | undefined;
  NextToken?: string | undefined;
}
export type OptimizerType = "COMPACTION" | "GARBAGE_COLLECTION" | "ALL" | (string & {});
export interface ListTableStorageOptimizersRequest {
  CatalogId?: string | undefined;
  DatabaseName: string;
  TableName: string;
  StorageOptimizerType?: OptimizerType | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type StorageOptimizerConfigKey = string;
export type StorageOptimizerConfigValue = string;
export type StorageOptimizerConfig = { [key: string]: string | undefined };
export type MessageString = string;
export interface StorageOptimizer {
  StorageOptimizerType?: OptimizerType | undefined;
  Config?: { [key: string]: string | undefined } | undefined;
  ErrorMessage?: string | undefined;
  Warnings?: string | undefined;
  LastRunDetails?: string | undefined;
}
export type StorageOptimizerList = StorageOptimizer[];
export interface ListTableStorageOptimizersResponse {
  StorageOptimizerList?: StorageOptimizer[] | undefined;
  NextToken?: string | undefined;
}
export type TransactionStatusFilter =
  | "ALL"
  | "COMPLETED"
  | "ACTIVE"
  | "COMMITTED"
  | "ABORTED"
  | (string & {});
export interface ListTransactionsRequest {
  CatalogId?: string | undefined;
  StatusFilter?: TransactionStatusFilter | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type TransactionDescriptionList = TransactionDescription[];
export interface ListTransactionsResponse {
  Transactions?: TransactionDescription[] | undefined;
  NextToken?: string | undefined;
}
export interface PutDataLakeSettingsRequest {
  CatalogId?: string | undefined;
  DataLakeSettings: DataLakeSettings;
}
export interface PutDataLakeSettingsResponse {}
export interface RegisterResourceRequest {
  ResourceArn: string;
  UseServiceLinkedRole?: boolean | undefined;
  RoleArn?: string | undefined;
  WithFederation?: boolean | undefined;
  HybridAccessEnabled?: boolean | undefined;
  WithPrivilegedAccess?: boolean | undefined;
  ExpectedResourceOwnerAccount?: string | undefined;
}
export interface RegisterResourceResponse {}
export interface RemoveLFTagsFromResourceRequest {
  CatalogId?: string | undefined;
  Resource: Resource;
  LFTags: LFTagPair[];
}
export interface RemoveLFTagsFromResourceResponse {
  Failures?: LFTagError[] | undefined;
}
export interface RevokePermissionsRequest {
  CatalogId?: string | undefined;
  Principal: DataLakePrincipal;
  Resource: Resource;
  Permissions: Permission[];
  Condition?: Condition | undefined;
  PermissionsWithGrantOption?: Permission[] | undefined;
}
export interface RevokePermissionsResponse {}
export type SearchPageSize = number;
export interface SearchDatabasesByLFTagsRequest {
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  CatalogId?: string | undefined;
  Expression: LFTag[];
}
export interface TaggedDatabase {
  Database?: DatabaseResource | undefined;
  LFTags?: LFTagPair[] | undefined;
}
export type DatabaseLFTagsList = TaggedDatabase[];
export interface SearchDatabasesByLFTagsResponse {
  NextToken?: string | undefined;
  DatabaseList?: TaggedDatabase[] | undefined;
}
export interface SearchTablesByLFTagsRequest {
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  CatalogId?: string | undefined;
  Expression: LFTag[];
}
export interface TaggedTable {
  Table?: TableResource | undefined;
  LFTagOnDatabase?: LFTagPair[] | undefined;
  LFTagsOnTable?: LFTagPair[] | undefined;
  LFTagsOnColumns?: ColumnLFTag[] | undefined;
}
export type TableLFTagsList = TaggedTable[];
export interface SearchTablesByLFTagsResponse {
  NextToken?: string | undefined;
  TableList?: TaggedTable[] | undefined;
}
export type QueryPlanningContextDatabaseNameString = string;
export type QueryParameterMap = { [key: string]: string | undefined };
export interface QueryPlanningContext {
  CatalogId?: string | undefined;
  DatabaseName: string;
  QueryAsOfTime?: Date | undefined;
  QueryParameters?: { [key: string]: string | undefined } | undefined;
  TransactionId?: string | undefined;
}
export type SyntheticStartQueryPlanningRequestQueryString = string | redacted.Redacted<string>;
export interface StartQueryPlanningRequest {
  QueryPlanningContext: QueryPlanningContext;
  QueryString: string | redacted.Redacted<string>;
}
export interface StartQueryPlanningResponse {
  QueryId: string;
}
export type TransactionType = "READ_AND_WRITE" | "READ_ONLY" | (string & {});
export interface StartTransactionRequest {
  TransactionType?: TransactionType | undefined;
}
export interface StartTransactionResponse {
  TransactionId?: string | undefined;
}
export interface UpdateDataCellsFilterRequest {
  TableData: DataCellsFilter;
}
export interface UpdateDataCellsFilterResponse {}
export type ApplicationStatus = "ENABLED" | "DISABLED" | (string & {});
export interface UpdateLakeFormationIdentityCenterConfigurationRequest {
  CatalogId?: string | undefined;
  ShareRecipients?: DataLakePrincipal[] | undefined;
  ServiceIntegrations?: ServiceIntegrationUnion[] | undefined;
  ApplicationStatus?: ApplicationStatus | undefined;
  ExternalFiltering?: ExternalFilteringConfiguration | undefined;
}
export interface UpdateLakeFormationIdentityCenterConfigurationResponse {}
export interface UpdateLFTagRequest {
  CatalogId?: string | undefined;
  TagKey: string;
  TagValuesToDelete?: string[] | undefined;
  TagValuesToAdd?: string[] | undefined;
}
export interface UpdateLFTagResponse {}
export interface UpdateLFTagExpressionRequest {
  Name: string;
  Description?: string | undefined;
  CatalogId?: string | undefined;
  Expression: LFTag[];
}
export interface UpdateLFTagExpressionResponse {}
export interface UpdateResourceRequest {
  RoleArn: string;
  ResourceArn: string;
  WithFederation?: boolean | undefined;
  HybridAccessEnabled?: boolean | undefined;
  ExpectedResourceOwnerAccount?: string | undefined;
}
export interface UpdateResourceResponse {}
export interface UpdateRLSPolicyRequest {
  Name: string;
  FilterExpression?: string | undefined;
}
export interface UpdateRLSPolicyResponse {}
export interface AddObjectInput {
  Uri: string;
  ETag: string;
  Size: number;
  PartitionValues?: string[] | undefined;
}
export interface DeleteObjectInput {
  Uri: string;
  ETag?: string | undefined;
  PartitionValues?: string[] | undefined;
}
export interface WriteOperation {
  AddObject?: AddObjectInput | undefined;
  DeleteObject?: DeleteObjectInput | undefined;
}
export type WriteOperationList = WriteOperation[];
export interface UpdateTableObjectsRequest {
  CatalogId?: string | undefined;
  DatabaseName: string;
  TableName: string;
  TransactionId?: string | undefined;
  WriteOperations: WriteOperation[];
}
export interface UpdateTableObjectsResponse {}
export type StorageOptimizerConfigMap = {
  [key in OptimizerType]?: { [key: string]: string | undefined } | undefined;
};
export interface UpdateTableStorageOptimizerRequest {
  CatalogId?: string | undefined;
  DatabaseName: string;
  TableName: string;
  StorageOptimizerConfig: { [key: string]: { [key: string]: string | undefined } | undefined };
}
export type Result = string;
export interface UpdateTableStorageOptimizerResponse {
  Result?: string | undefined;
}
export type FederationSourceErrorCode =
  | "AccessDeniedException"
  | "ThrottlingException"
  | "InvalidInputException"
  | "InvalidResponseException"
  | "EntityNotFoundException"
  | "OperationNotSupportedException"
  | "InternalServiceException"
  | (string & {});
export type AddLFTagsToResourceError =
  | AccessDeniedException
  | ConcurrentModificationException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Attaches one or more LF-tags to an existing resource.
 */
export const addLFTagsToResource: API.OperationMethod<
  AddLFTagsToResourceRequest & RegionInput,
  AddLFTagsToResourceResponse,
  AddLFTagsToResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<AddLFTagsToResourceRequest>,
  output: __S(178, __c11, 2) as any as S.Schema<AddLFTagsToResourceResponse>,
  errors: [
    AccessDeniedException,
    ConcurrentModificationException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddLFTagsToResource",
  telemetry: TELEMETRY,
  span: "AddLFTagsToResource",
}));

export type AnalyzeAccessError =
  | AccessDeniedException
  | EntityNotFoundException
  | FederationSourceException
  | FederationSourceRetryableException
  | GlueEncryptionException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Returns the effective access of a principal on a resource, and the Lake Formation permissions and row-level security policies that contributed to it.
 */
export const analyzeAccess: API.OperationMethod<
  AnalyzeAccessRequest & RegionInput,
  AnalyzeAccessResponse,
  AnalyzeAccessError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(194, __c12, 2) as any as S.Schema<AnalyzeAccessRequest>,
  output: __S(203, __c12, 11) as any as S.Schema<AnalyzeAccessResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    FederationSourceException,
    FederationSourceRetryableException,
    GlueEncryptionException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AnalyzeAccess",
  telemetry: TELEMETRY,
  span: "AnalyzeAccess",
}));

export type AssumeDecoratedRoleWithSAMLError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Allows a caller to assume an IAM role decorated as the SAML user specified in the SAML assertion included in the request. This decoration allows Lake Formation to enforce access policies against the SAML users and groups. This API operation requires SAML federation setup in the caller's account as it can only be called with valid SAML assertions.
 * Lake Formation does not scope down the permission of the assumed role. All permissions attached to the role via the SAML federation setup will be included in the role session.
 *
 * This decorated role is expected to access data in Amazon S3 by getting temporary access from Lake Formation which is authorized via the virtual API `GetDataAccess`.
 * Therefore, all SAML roles that can be assumed via `AssumeDecoratedRoleWithSAML` must at a minimum include `lakeformation:GetDataAccess` in their role policies.
 * A typical IAM policy attached to such a role would include the following actions:
 *
 * - glue:*Database*
 *
 * - glue:*Table*
 *
 * - glue:*Partition*
 *
 * - glue:*UserDefinedFunction*
 *
 * - lakeformation:GetDataAccess
 */
export const assumeDecoratedRoleWithSAML: API.OperationMethod<
  AssumeDecoratedRoleWithSAMLRequest & RegionInput,
  AssumeDecoratedRoleWithSAMLResponse,
  AssumeDecoratedRoleWithSAMLError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(272, __c17, 0) as any as S.Schema<AssumeDecoratedRoleWithSAMLRequest>,
  output: __S(288, __c18, 0) as any as S.Schema<AssumeDecoratedRoleWithSAMLResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssumeDecoratedRoleWithSAML",
  telemetry: TELEMETRY,
  span: "AssumeDecoratedRoleWithSAML",
}));

export type AttachRLSPolicyError =
  | AccessDeniedException
  | AlreadyExistsException
  | ConcurrentModificationException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | ResourceNumberLimitExceededException
  | CommonErrors;
/**
 * Attaches a row-level security policy to a resource for a principal. When the principal queries the resource, Lake Formation applies the policy's filter expression so that only the permitted rows are returned.
 */
export const attachRLSPolicy: API.OperationMethod<
  AttachRLSPolicyRequest & RegionInput,
  AttachRLSPolicyResponse,
  AttachRLSPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(304, __c19, 0) as any as S.Schema<AttachRLSPolicyRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<AttachRLSPolicyResponse>,
  errors: [
    AccessDeniedException,
    AlreadyExistsException,
    ConcurrentModificationException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    ResourceNumberLimitExceededException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AttachRLSPolicy",
  telemetry: TELEMETRY,
  span: "AttachRLSPolicy",
}));

export type BatchGrantPermissionsError =
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Batch operation to grant permissions to the principal.
 */
export const batchGrantPermissions: API.OperationMethod<
  BatchGrantPermissionsRequest & RegionInput,
  BatchGrantPermissionsResponse,
  BatchGrantPermissionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(320, __c20, 0) as any as S.Schema<BatchGrantPermissionsRequest>,
  output: __S(340, __c21, 4) as any as S.Schema<BatchGrantPermissionsResponse>,
  errors: [InvalidInputException, OperationTimeoutException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGrantPermissions",
  telemetry: TELEMETRY,
  span: "BatchGrantPermissions",
}));

export type BatchRevokePermissionsError =
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Batch operation to revoke permissions from the principal.
 */
export const batchRevokePermissions: API.OperationMethod<
  BatchRevokePermissionsRequest & RegionInput,
  BatchRevokePermissionsResponse,
  BatchRevokePermissionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c22, 0) as any as S.Schema<BatchRevokePermissionsRequest>,
  output: __S(340, __c21, 4) as any as S.Schema<BatchRevokePermissionsResponse>,
  errors: [InvalidInputException, OperationTimeoutException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchRevokePermissions",
  telemetry: TELEMETRY,
  span: "BatchRevokePermissions",
}));

export type CancelTransactionError =
  | ConcurrentModificationException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | TransactionCommitInProgressException
  | TransactionCommittedException
  | CommonErrors;
/**
 * Attempts to cancel the specified transaction. Returns an exception if the transaction was previously committed.
 */
export const cancelTransaction: API.OperationMethod<
  CancelTransactionRequest & RegionInput,
  CancelTransactionResponse,
  CancelTransactionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(368, __c23, 0) as any as S.Schema<CancelTransactionRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<CancelTransactionResponse>,
  errors: [
    ConcurrentModificationException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    TransactionCommitInProgressException,
    TransactionCommittedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelTransaction",
  telemetry: TELEMETRY,
  span: "CancelTransaction",
}));

export type CommitTransactionError =
  | ConcurrentModificationException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | TransactionCanceledException
  | CommonErrors;
/**
 * Attempts to commit the specified transaction. Returns an exception if the transaction was previously aborted. This API action is idempotent if called multiple times for the same transaction.
 */
export const commitTransaction: API.OperationMethod<
  CommitTransactionRequest & RegionInput,
  CommitTransactionResponse,
  CommitTransactionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(384, __c24, 0) as any as S.Schema<CommitTransactionRequest>,
  output: __S(385, __c24, 1) as any as S.Schema<CommitTransactionResponse>,
  errors: [
    ConcurrentModificationException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    TransactionCanceledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CommitTransaction",
  telemetry: TELEMETRY,
  span: "CommitTransaction",
}));

export type CreateDataCellsFilterError =
  | AccessDeniedException
  | AlreadyExistsException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | ResourceNumberLimitExceededException
  | CommonErrors;
/**
 * Creates a data cell filter to allow one to grant access to certain columns on certain rows.
 */
export const createDataCellsFilter: API.OperationMethod<
  CreateDataCellsFilterRequest & RegionInput,
  CreateDataCellsFilterResponse,
  CreateDataCellsFilterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(400, __c25, 0) as any as S.Schema<CreateDataCellsFilterRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<CreateDataCellsFilterResponse>,
  errors: [
    AccessDeniedException,
    AlreadyExistsException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    ResourceNumberLimitExceededException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDataCellsFilter",
  telemetry: TELEMETRY,
  span: "CreateDataCellsFilter",
}));

export type CreateLakeFormationIdentityCenterConfigurationError =
  | AccessDeniedException
  | AlreadyExistsException
  | ConcurrentModificationException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Creates an IAM Identity Center connection with Lake Formation to allow IAM Identity Center users and groups to access Data Catalog resources.
 */
export const createLakeFormationIdentityCenterConfiguration: API.OperationMethod<
  CreateLakeFormationIdentityCenterConfigurationRequest & RegionInput,
  CreateLakeFormationIdentityCenterConfigurationResponse,
  CreateLakeFormationIdentityCenterConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(
    432,
    __c27,
    0,
  ) as any as S.Schema<CreateLakeFormationIdentityCenterConfigurationRequest>,
  output: __S(
    433,
    __c27,
    1,
  ) as any as S.Schema<CreateLakeFormationIdentityCenterConfigurationResponse>,
  errors: [
    AccessDeniedException,
    AlreadyExistsException,
    ConcurrentModificationException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateLakeFormationIdentityCenterConfiguration",
  telemetry: TELEMETRY,
  span: "CreateLakeFormationIdentityCenterConfiguration",
}));

export type CreateLakeFormationOptInError =
  | AccessDeniedException
  | ConcurrentModificationException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | ResourceNumberLimitExceededException
  | InvalidLakeFormationPrincipal
  | CommonErrors;
/**
 * Enforce Lake Formation permissions for the given databases, tables, and principals.
 */
export const createLakeFormationOptIn: API.OperationMethod<
  CreateLakeFormationOptInRequest & RegionInput,
  CreateLakeFormationOptInResponse,
  CreateLakeFormationOptInError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c30, 0) as any as S.Schema<CreateLakeFormationOptInRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<CreateLakeFormationOptInResponse>,
  errors: [
    AccessDeniedException,
    ConcurrentModificationException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    ResourceNumberLimitExceededException,
    InvalidLakeFormationPrincipal,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateLakeFormationOptIn",
  telemetry: TELEMETRY,
  span: "CreateLakeFormationOptIn",
}));

export type CreateLFTagError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | ResourceNumberLimitExceededException
  | CommonErrors;
/**
 * Creates an LF-tag with the specified name and values.
 */
export const createLFTag: API.OperationMethod<
  CreateLFTagRequest & RegionInput,
  CreateLFTagResponse,
  CreateLFTagError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(496, __c31, 0) as any as S.Schema<CreateLFTagRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<CreateLFTagResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    ResourceNumberLimitExceededException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateLFTag",
  telemetry: TELEMETRY,
  span: "CreateLFTag",
}));

export type CreateLFTagExpressionError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | ResourceNumberLimitExceededException
  | CommonErrors;
/**
 * Creates a new LF-Tag expression with the provided name, description, catalog ID, and
 * expression body. This call fails if a LF-Tag expression with the same name already exists in
 * the caller's account or if the underlying LF-Tags don't exist. To call this API operation,
 * caller needs the following Lake Formation permissions:
 *
 * `CREATE_LF_TAG_EXPRESSION` on the root catalog resource.
 *
 * `GRANT_WITH_LF_TAG_EXPRESSION` on all underlying LF-Tag key:value pairs
 * included in the expression.
 */
export const createLFTagExpression: API.OperationMethod<
  CreateLFTagExpressionRequest & RegionInput,
  CreateLFTagExpressionResponse,
  CreateLFTagExpressionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c32, 0) as any as S.Schema<CreateLFTagExpressionRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<CreateLFTagExpressionResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    ResourceNumberLimitExceededException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateLFTagExpression",
  telemetry: TELEMETRY,
  span: "CreateLFTagExpression",
}));

export type CreateRLSPolicyError =
  | AccessDeniedException
  | AlreadyExistsException
  | ConcurrentModificationException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | ResourceNumberLimitExceededException
  | CommonErrors;
/**
 * Creates a row-level security (RLS) policy. A row-level security policy defines a filter expression that Lake Formation evaluates to determine which rows of a table a principal is allowed to see. The policy is created independently of any resource, and is later associated with a resource and principal using `AttachRLSPolicy`.
 */
export const createRLSPolicy: API.OperationMethod<
  CreateRLSPolicyRequest & RegionInput,
  CreateRLSPolicyResponse,
  CreateRLSPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(528, __c33, 0) as any as S.Schema<CreateRLSPolicyRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<CreateRLSPolicyResponse>,
  errors: [
    AccessDeniedException,
    AlreadyExistsException,
    ConcurrentModificationException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    ResourceNumberLimitExceededException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateRLSPolicy",
  telemetry: TELEMETRY,
  span: "CreateRLSPolicy",
}));

export type DeleteDataCellsFilterError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Deletes a data cell filter.
 */
export const deleteDataCellsFilter: API.OperationMethod<
  DeleteDataCellsFilterRequest & RegionInput,
  DeleteDataCellsFilterResponse,
  DeleteDataCellsFilterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(560, __c35, 0) as any as S.Schema<DeleteDataCellsFilterRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeleteDataCellsFilterResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDataCellsFilter",
  telemetry: TELEMETRY,
  span: "DeleteDataCellsFilter",
}));

export type DeleteLakeFormationIdentityCenterConfigurationError =
  | AccessDeniedException
  | ConcurrentModificationException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Deletes an IAM Identity Center connection with Lake Formation.
 */
export const deleteLakeFormationIdentityCenterConfiguration: API.OperationMethod<
  DeleteLakeFormationIdentityCenterConfigurationRequest & RegionInput,
  DeleteLakeFormationIdentityCenterConfigurationResponse,
  DeleteLakeFormationIdentityCenterConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(
    576,
    __c36,
    0,
  ) as any as S.Schema<DeleteLakeFormationIdentityCenterConfigurationRequest>,
  output: __S(
    16,
    __c1,
    0,
  ) as any as S.Schema<DeleteLakeFormationIdentityCenterConfigurationResponse>,
  errors: [
    AccessDeniedException,
    ConcurrentModificationException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteLakeFormationIdentityCenterConfiguration",
  telemetry: TELEMETRY,
  span: "DeleteLakeFormationIdentityCenterConfiguration",
}));

export type DeleteLakeFormationOptInError =
  | AccessDeniedException
  | ConcurrentModificationException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | InvalidLakeFormationPrincipal
  | CommonErrors;
/**
 * Remove the Lake Formation permissions enforcement of the given databases, tables, and principals.
 */
export const deleteLakeFormationOptIn: API.OperationMethod<
  DeleteLakeFormationOptInRequest & RegionInput,
  DeleteLakeFormationOptInResponse,
  DeleteLakeFormationOptInError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(592, __c37, 0) as any as S.Schema<DeleteLakeFormationOptInRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeleteLakeFormationOptInResponse>,
  errors: [
    AccessDeniedException,
    ConcurrentModificationException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    InvalidLakeFormationPrincipal,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteLakeFormationOptIn",
  telemetry: TELEMETRY,
  span: "DeleteLakeFormationOptIn",
}));

export type DeleteLFTagError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Deletes an LF-tag by its key name. The operation fails if the specified tag key doesn't
 * exist. When you delete an LF-Tag:
 *
 * - The associated LF-Tag policy becomes invalid.
 *
 * - Resources that had this tag assigned will no longer have the tag policy applied to
 * them.
 */
export const deleteLFTag: API.OperationMethod<
  DeleteLFTagRequest & RegionInput,
  DeleteLFTagResponse,
  DeleteLFTagError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c38, 0) as any as S.Schema<DeleteLFTagRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeleteLFTagResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteLFTag",
  telemetry: TELEMETRY,
  span: "DeleteLFTag",
}));

export type DeleteLFTagExpressionError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Deletes the LF-Tag expression. The caller must be a data lake admin or have `DROP` permissions on the LF-Tag expression.
 * Deleting a LF-Tag expression will also delete all `LFTagPolicy` permissions referencing the LF-Tag expression.
 */
export const deleteLFTagExpression: API.OperationMethod<
  DeleteLFTagExpressionRequest & RegionInput,
  DeleteLFTagExpressionResponse,
  DeleteLFTagExpressionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(624, __c39, 0) as any as S.Schema<DeleteLFTagExpressionRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeleteLFTagExpressionResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteLFTagExpression",
  telemetry: TELEMETRY,
  span: "DeleteLFTagExpression",
}));

export type DeleteObjectsOnCancelError =
  | ConcurrentModificationException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | ResourceNotReadyException
  | TransactionCanceledException
  | TransactionCommittedException
  | CommonErrors;
/**
 * For a specific governed table, provides a list of Amazon S3 objects that will be written during the current transaction and that can be automatically deleted
 * if the transaction is canceled. Without this call, no Amazon S3 objects are automatically deleted when a transaction cancels.
 *
 * The Glue ETL library function `write_dynamic_frame.from_catalog()` includes an option to automatically
 * call `DeleteObjectsOnCancel` before writes. For more information, see
 * Rolling Back Amazon S3 Writes.
 */
export const deleteObjectsOnCancel: API.OperationMethod<
  DeleteObjectsOnCancelRequest & RegionInput,
  DeleteObjectsOnCancelResponse,
  DeleteObjectsOnCancelError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(642, __c40, 2) as any as S.Schema<DeleteObjectsOnCancelRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeleteObjectsOnCancelResponse>,
  errors: [
    ConcurrentModificationException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    ResourceNotReadyException,
    TransactionCanceledException,
    TransactionCommittedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteObjectsOnCancel",
  telemetry: TELEMETRY,
  span: "DeleteObjectsOnCancel",
}));

export type DeleteRLSPolicyError =
  | AccessDeniedException
  | ConcurrentModificationException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Deletes a row-level security policy. Any active attachments of the policy are automatically removed as part of the deletion, so you do not need to detach the policy first.
 */
export const deleteRLSPolicy: API.OperationMethod<
  DeleteRLSPolicyRequest & RegionInput,
  DeleteRLSPolicyResponse,
  DeleteRLSPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(656, __c41, 0) as any as S.Schema<DeleteRLSPolicyRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeleteRLSPolicyResponse>,
  errors: [
    AccessDeniedException,
    ConcurrentModificationException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteRLSPolicy",
  telemetry: TELEMETRY,
  span: "DeleteRLSPolicy",
}));

export type DeregisterResourceError =
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | LastServiceLinkedRoleRegistration
  | CommonErrors;
/**
 * Deregisters the resource as managed by the Data Catalog.
 *
 * When you deregister a path, Lake Formation removes the path from the inline policy attached to your service-linked role.
 */
export const deregisterResource: API.OperationMethod<
  DeregisterResourceRequest & RegionInput,
  DeregisterResourceResponse,
  DeregisterResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(672, __c42, 0) as any as S.Schema<DeregisterResourceRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeregisterResourceResponse>,
  errors: [
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    LastServiceLinkedRoleRegistration,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeregisterResource",
  telemetry: TELEMETRY,
  span: "DeregisterResource",
}));

export type DescribeLakeFormationIdentityCenterConfigurationError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Retrieves the instance ARN and application ARN for the connection.
 */
export const describeLakeFormationIdentityCenterConfiguration: API.OperationMethod<
  DescribeLakeFormationIdentityCenterConfigurationRequest & RegionInput,
  DescribeLakeFormationIdentityCenterConfigurationResponse,
  DescribeLakeFormationIdentityCenterConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(
    688,
    __c43,
    0,
  ) as any as S.Schema<DescribeLakeFormationIdentityCenterConfigurationRequest>,
  output: __S(
    689,
    __c43,
    1,
  ) as any as S.Schema<DescribeLakeFormationIdentityCenterConfigurationResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeLakeFormationIdentityCenterConfiguration",
  telemetry: TELEMETRY,
  span: "DescribeLakeFormationIdentityCenterConfiguration",
}));

export type DescribeResourceError =
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Retrieves the current data access role for the given resource registered in Lake Formation.
 */
export const describeResource: API.OperationMethod<
  DescribeResourceRequest & RegionInput,
  DescribeResourceResponse,
  DescribeResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(704, __c44, 0) as any as S.Schema<DescribeResourceRequest>,
  output: __S(705, __c44, 1) as any as S.Schema<DescribeResourceResponse>,
  errors: [
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeResource",
  telemetry: TELEMETRY,
  span: "DescribeResource",
}));

export type DescribeTransactionError =
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Returns the details of a single transaction.
 */
export const describeTransaction: API.OperationMethod<
  DescribeTransactionRequest & RegionInput,
  DescribeTransactionResponse,
  DescribeTransactionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(736, __c46, 0) as any as S.Schema<DescribeTransactionRequest>,
  output: __S(737, __c46, 1) as any as S.Schema<DescribeTransactionResponse>,
  errors: [
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeTransaction",
  telemetry: TELEMETRY,
  span: "DescribeTransaction",
}));

export type DetachRLSPolicyError =
  | AccessDeniedException
  | ConcurrentModificationException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Detaches a row-level security policy from a resource for a principal. After the policy is detached, its filter expression is no longer applied to the principal's queries on that resource.
 */
export const detachRLSPolicy: API.OperationMethod<
  DetachRLSPolicyRequest & RegionInput,
  DetachRLSPolicyResponse,
  DetachRLSPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(768, __c48, 0) as any as S.Schema<DetachRLSPolicyRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DetachRLSPolicyResponse>,
  errors: [
    AccessDeniedException,
    ConcurrentModificationException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DetachRLSPolicy",
  telemetry: TELEMETRY,
  span: "DetachRLSPolicy",
}));

export type ExtendTransactionError =
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | TransactionCanceledException
  | TransactionCommitInProgressException
  | TransactionCommittedException
  | CommonErrors;
/**
 * Indicates to the service that the specified transaction is still active and should not be treated as idle and aborted.
 *
 * Write transactions that remain idle for a long period are automatically aborted unless explicitly extended.
 */
export const extendTransaction: API.OperationMethod<
  ExtendTransactionRequest & RegionInput,
  ExtendTransactionResponse,
  ExtendTransactionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(784, __c49, 0) as any as S.Schema<ExtendTransactionRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<ExtendTransactionResponse>,
  errors: [
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    TransactionCanceledException,
    TransactionCommitInProgressException,
    TransactionCommittedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ExtendTransaction",
  telemetry: TELEMETRY,
  span: "ExtendTransaction",
}));

export type GetDataCellsFilterError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Returns a data cells filter.
 */
export const getDataCellsFilter: API.OperationMethod<
  GetDataCellsFilterRequest & RegionInput,
  GetDataCellsFilterResponse,
  GetDataCellsFilterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c50, 0) as any as S.Schema<GetDataCellsFilterRequest>,
  output: __S(801, __c50, 1) as any as S.Schema<GetDataCellsFilterResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDataCellsFilter",
  telemetry: TELEMETRY,
  span: "GetDataCellsFilter",
}));

export type GetDataLakePrincipalError =
  | AccessDeniedException
  | InternalServiceException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Returns the identity of the invoking principal.
 */
export const getDataLakePrincipal: API.OperationMethod<
  GetDataLakePrincipalRequest & RegionInput,
  GetDataLakePrincipalResponse,
  GetDataLakePrincipalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(816, __c51, 0) as any as S.Schema<GetDataLakePrincipalRequest>,
  output: __S(817, __c51, 1) as any as S.Schema<GetDataLakePrincipalResponse>,
  errors: [AccessDeniedException, InternalServiceException, OperationTimeoutException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDataLakePrincipal",
  telemetry: TELEMETRY,
  span: "GetDataLakePrincipal",
}));

export type GetDataLakeSettingsError =
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | CommonErrors;
/**
 * Retrieves the list of the data lake administrators of a Lake Formation-managed data lake.
 */
export const getDataLakeSettings: API.OperationMethod<
  GetDataLakeSettingsRequest & RegionInput,
  GetDataLakeSettingsResponse,
  GetDataLakeSettingsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(832, __c52, 0) as any as S.Schema<GetDataLakeSettingsRequest>,
  output: __S(833, __c52, 1) as any as S.Schema<GetDataLakeSettingsResponse>,
  errors: [EntityNotFoundException, InternalServiceException, InvalidInputException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDataLakeSettings",
  telemetry: TELEMETRY,
  span: "GetDataLakeSettings",
}));

export type GetEffectivePermissionsForPathError =
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Returns the Lake Formation permissions for a specified table or database resource located
 * at a path in Amazon S3. `GetEffectivePermissionsForPath` will not return databases and tables if the catalog is encrypted.
 */
export const getEffectivePermissionsForPath: API.PaginatedOperationMethod<
  GetEffectivePermissionsForPathRequest & RegionInput,
  GetEffectivePermissionsForPathResponse,
  GetEffectivePermissionsForPathError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(880, __c55, 0) as any as S.Schema<GetEffectivePermissionsForPathRequest>,
  output: __S(881, __c55, 1) as any as S.Schema<GetEffectivePermissionsForPathResponse>,
  errors: [
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetEffectivePermissionsForPath",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetEffectivePermissionsForPath",
})) as any;

export type GetGlueFunctionSessionContextError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Returns a session context for one or more user-defined functions that an integrated analytics engine runs
 * together in a job. You must have the `EXECUTE` permission on every function in the list.
 *
 * While the session context is in use, if you don't have full `SELECT` permission on a table, the
 * job can read the table only if every function in the session has the `SELECT` permission on it.
 * Lake Formation enforces this check.
 *
 * To use this operation, you must have the `lakeformation:GetDataAccess` permission.
 */
export const getGlueFunctionSessionContext: API.OperationMethod<
  GetGlueFunctionSessionContextRequest & RegionInput,
  GetGlueFunctionSessionContextResponse,
  GetGlueFunctionSessionContextError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(912, __c57, 0) as any as S.Schema<GetGlueFunctionSessionContextRequest>,
  output: __S(913, __c57, 1) as any as S.Schema<GetGlueFunctionSessionContextResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetGlueFunctionSessionContext",
  telemetry: TELEMETRY,
  span: "GetGlueFunctionSessionContext",
}));

export type GetLFTagError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Returns an LF-tag definition.
 */
export const getLFTag: API.OperationMethod<
  GetLFTagRequest & RegionInput,
  GetLFTagResponse,
  GetLFTagError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(928, __c58, 0) as any as S.Schema<GetLFTagRequest>,
  output: __S(929, __c58, 1) as any as S.Schema<GetLFTagResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetLFTag",
  telemetry: TELEMETRY,
  span: "GetLFTag",
}));

export type GetLFTagExpressionError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Returns the details about the LF-Tag expression. The caller must be a data lake admin or must have `DESCRIBE` permission on the LF-Tag expression resource.
 */
export const getLFTagExpression: API.OperationMethod<
  GetLFTagExpressionRequest & RegionInput,
  GetLFTagExpressionResponse,
  GetLFTagExpressionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(944, __c59, 0) as any as S.Schema<GetLFTagExpressionRequest>,
  output: __S(960, __c60, 0) as any as S.Schema<GetLFTagExpressionResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetLFTagExpression",
  telemetry: TELEMETRY,
  span: "GetLFTagExpression",
}));

export type GetQueryStateError =
  | AccessDeniedException
  | InternalServiceException
  | InvalidInputException
  | CommonErrors;
/**
 * Returns the state of a query previously submitted. Clients are expected to poll `GetQueryState` to monitor the current state of the planning before retrieving the work units. A query state is only visible to the principal that made the initial call to `StartQueryPlanning`.
 */
export const getQueryState: API.OperationMethod<
  GetQueryStateRequest & RegionInput,
  GetQueryStateResponse,
  GetQueryStateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(976, __c61, 0) as any as S.Schema<GetQueryStateRequest>,
  output: __S(977, __c61, 1) as any as S.Schema<GetQueryStateResponse>,
  errors: [AccessDeniedException, InternalServiceException, InvalidInputException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetQueryState",
  endpointHostPrefix: "query-",
  telemetry: TELEMETRY,
  span: "GetQueryState",
}));

export type GetQueryStatisticsError =
  | AccessDeniedException
  | ExpiredException
  | InternalServiceException
  | InvalidInputException
  | StatisticsNotReadyYetException
  | ThrottledException
  | CommonErrors;
/**
 * Retrieves statistics on the planning and execution of a query.
 */
export const getQueryStatistics: API.OperationMethod<
  GetQueryStatisticsRequest & RegionInput,
  GetQueryStatisticsResponse,
  GetQueryStatisticsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(992, __c62, 0) as any as S.Schema<GetQueryStatisticsRequest>,
  output: __S(995, __c62, 3) as any as S.Schema<GetQueryStatisticsResponse>,
  errors: [
    AccessDeniedException,
    ExpiredException,
    InternalServiceException,
    InvalidInputException,
    StatisticsNotReadyYetException,
    ThrottledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetQueryStatistics",
  endpointHostPrefix: "query-",
  telemetry: TELEMETRY,
  span: "GetQueryStatistics",
}));

export type GetResourceLFTagsError =
  | AccessDeniedException
  | EntityNotFoundException
  | GlueEncryptionException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Returns the LF-tags applied to a resource.
 */
export const getResourceLFTags: API.OperationMethod<
  GetResourceLFTagsRequest & RegionInput,
  GetResourceLFTagsResponse,
  GetResourceLFTagsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1008, __c63, 0) as any as S.Schema<GetResourceLFTagsRequest>,
  output: __S(1009, __c63, 1) as any as S.Schema<GetResourceLFTagsResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    GlueEncryptionException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetResourceLFTags",
  telemetry: TELEMETRY,
  span: "GetResourceLFTags",
}));

export type GetRLSPolicyError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Returns the definition of a row-level security policy, including its attachment columns and filter expression.
 */
export const getRLSPolicy: API.OperationMethod<
  GetRLSPolicyRequest & RegionInput,
  GetRLSPolicyResponse,
  GetRLSPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1040, __c65, 0) as any as S.Schema<GetRLSPolicyRequest>,
  output: __S(1041, __c65, 1) as any as S.Schema<GetRLSPolicyResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRLSPolicy",
  telemetry: TELEMETRY,
  span: "GetRLSPolicy",
}));

export type GetTableObjectsError =
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | ResourceNotReadyException
  | TransactionCanceledException
  | TransactionCommittedException
  | CommonErrors;
/**
 * Returns the set of Amazon S3 objects that make up the specified governed table. A transaction ID or timestamp can be specified for time-travel queries.
 */
export const getTableObjects: API.PaginatedOperationMethod<
  GetTableObjectsRequest & RegionInput,
  GetTableObjectsResponse,
  GetTableObjectsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1072, __c67, 0) as any as S.Schema<GetTableObjectsRequest>,
  output: __S(1077, __c67, 5) as any as S.Schema<GetTableObjectsResponse>,
  errors: [
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    ResourceNotReadyException,
    TransactionCanceledException,
    TransactionCommittedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTableObjects",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetTableObjects",
})) as any;

export type GetTemporaryDataLocationCredentialsError =
  | AccessDeniedException
  | ConflictException
  | EntityNotFoundException
  | GlueEncryptionException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Allows a user or application in a secure environment to access data in a specific Amazon S3 location registered with Lake Formation by providing temporary scoped credentials that are limited to the requested data location and
 * the caller's authorized access level.
 *
 * `GetDataAccess` is logged in CloudTrail whenever a principal requests temporary data location credentials to access data in a data lake location that is registered with Lake Formation.
 *
 * The API operation returns an error in the following scenarios:
 *
 * - The data location is not registered with Lake Formation.
 *
 * - No Glue table is associated with the data location.
 *
 * - The caller doesn't have required permissions on the associated table. The caller must have
 * `SELECT` or `SUPER` permissions on the associated table, and
 * credential vending for full table access must be enabled in the data lake settings.
 *
 * For more information, see Application integration for full table access.
 *
 * - The data location is in a different Amazon Web Services Region. Lake Formation doesn't
 * support cross-Region access when vending credentials for a data location. Lake Formation only supports Amazon S3 paths registered within the same Region as the API
 * call.
 */
export const getTemporaryDataLocationCredentials: API.OperationMethod<
  GetTemporaryDataLocationCredentialsRequest & RegionInput,
  GetTemporaryDataLocationCredentialsResponse,
  GetTemporaryDataLocationCredentialsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1088, __c68, 0) as any as S.Schema<GetTemporaryDataLocationCredentialsRequest>,
  output: __S(1089, __c68, 1) as any as S.Schema<GetTemporaryDataLocationCredentialsResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    EntityNotFoundException,
    GlueEncryptionException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTemporaryDataLocationCredentials",
  telemetry: TELEMETRY,
  span: "GetTemporaryDataLocationCredentials",
}));

export type GetTemporaryGlueFunctionCredentialsError =
  | AccessDeniedException
  | EntityNotFoundException
  | GlueEncryptionException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Returns temporary credentials that you can use to download the artifacts of a user-defined function whose
 * `GovernanceMode` is `LAKE_FORMATION`. Lake Formation assumes the role that you
 * registered for the function's `ArtifactLocation`. The credentials have read-only access to that location in
 * Amazon S3.
 *
 * To use this operation, you must have the `EXECUTE` permission on the function.
 */
export const getTemporaryGlueFunctionCredentials: API.OperationMethod<
  GetTemporaryGlueFunctionCredentialsRequest & RegionInput,
  GetTemporaryGlueFunctionCredentialsResponse,
  GetTemporaryGlueFunctionCredentialsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1120, __c70, 0) as any as S.Schema<GetTemporaryGlueFunctionCredentialsRequest>,
  output: __S(1121, __c70, 1) as any as S.Schema<GetTemporaryGlueFunctionCredentialsResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    GlueEncryptionException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTemporaryGlueFunctionCredentials",
  telemetry: TELEMETRY,
  span: "GetTemporaryGlueFunctionCredentials",
}));

export type GetTemporaryGluePartitionCredentialsError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | PermissionTypeMismatchException
  | CommonErrors;
/**
 * This API is identical to `GetTemporaryTableCredentials` except that this is used when the target Data Catalog resource is of type Partition. Lake Formation restricts the permission of the vended credentials with the same scope down policy which restricts access to a single Amazon S3 prefix.
 */
export const getTemporaryGluePartitionCredentials: API.OperationMethod<
  GetTemporaryGluePartitionCredentialsRequest & RegionInput,
  GetTemporaryGluePartitionCredentialsResponse,
  GetTemporaryGluePartitionCredentialsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1137, __c71, 1) as any as S.Schema<GetTemporaryGluePartitionCredentialsRequest>,
  output: __S(288, __c18, 0) as any as S.Schema<GetTemporaryGluePartitionCredentialsResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    PermissionTypeMismatchException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTemporaryGluePartitionCredentials",
  telemetry: TELEMETRY,
  span: "GetTemporaryGluePartitionCredentials",
}));

export type GetTemporaryGlueTableCredentialsError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | PermissionTypeMismatchException
  | CommonErrors;
/**
 * Allows a caller in a secure environment to assume a role with permission to access Amazon S3. In order to vend such credentials, Lake Formation assumes the role associated with a registered location, for example an Amazon S3 bucket, with a scope down policy which restricts the access to a single prefix.
 *
 * To call this API, the role that the service assumes must have `lakeformation:GetDataAccess` permission on the resource.
 */
export const getTemporaryGlueTableCredentials: API.OperationMethod<
  GetTemporaryGlueTableCredentialsRequest & RegionInput,
  GetTemporaryGlueTableCredentialsResponse,
  GetTemporaryGlueTableCredentialsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1153, __c72, 1) as any as S.Schema<GetTemporaryGlueTableCredentialsRequest>,
  output: __S(1154, __c72, 2) as any as S.Schema<GetTemporaryGlueTableCredentialsResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    PermissionTypeMismatchException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTemporaryGlueTableCredentials",
  telemetry: TELEMETRY,
  span: "GetTemporaryGlueTableCredentials",
}));

export type GetWorkUnitResultsError =
  | AccessDeniedException
  | ExpiredException
  | InternalServiceException
  | InvalidInputException
  | ThrottledException
  | CommonErrors;
/**
 * Returns the work units resulting from the query. Work units can be executed in any order and in parallel.
 */
export const getWorkUnitResults: API.OperationMethod<
  GetWorkUnitResultsRequest & RegionInput,
  GetWorkUnitResultsResponse,
  GetWorkUnitResultsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1168, __c73, 0) as any as S.Schema<GetWorkUnitResultsRequest>,
  output: __S(1169, __c73, 1) as any as S.Schema<GetWorkUnitResultsResponse>,
  errors: [
    AccessDeniedException,
    ExpiredException,
    InternalServiceException,
    InvalidInputException,
    ThrottledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetWorkUnitResults",
  endpointHostPrefix: "data-",
  telemetry: TELEMETRY,
  span: "GetWorkUnitResults",
}));

export type GetWorkUnitsError =
  | AccessDeniedException
  | ExpiredException
  | InternalServiceException
  | InvalidInputException
  | WorkUnitsNotReadyYetException
  | CommonErrors;
/**
 * Retrieves the work units generated by the `StartQueryPlanning` operation.
 */
export const getWorkUnits: API.PaginatedOperationMethod<
  GetWorkUnitsRequest & RegionInput,
  GetWorkUnitsResponse,
  GetWorkUnitsError,
  Credentials | HttpClient.HttpClient,
  WorkUnitRange
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1184, __c74, 0) as any as S.Schema<GetWorkUnitsRequest>,
  output: __S(1187, __c74, 3) as any as S.Schema<GetWorkUnitsResponse>,
  errors: [
    AccessDeniedException,
    ExpiredException,
    InternalServiceException,
    InvalidInputException,
    WorkUnitsNotReadyYetException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetWorkUnits",
  endpointHostPrefix: "query-",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "WorkUnitRanges",
    pageSize: "PageSize",
  } as const,
  telemetry: TELEMETRY,
  span: "GetWorkUnits",
})) as any;

export type GrantPermissionsError =
  | ConcurrentModificationException
  | EntityNotFoundException
  | InvalidInputException
  | InvalidLakeFormationPrincipal
  | CommonErrors;
/**
 * Grants permissions to the principal to access metadata in the Data Catalog and data organized in underlying data storage such as Amazon S3.
 *
 * For information about permissions, see Security and Access Control to Metadata and Data.
 */
export const grantPermissions: API.OperationMethod<
  GrantPermissionsRequest & RegionInput,
  GrantPermissionsResponse,
  GrantPermissionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1200, __c75, 0) as any as S.Schema<GrantPermissionsRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<GrantPermissionsResponse>,
  errors: [
    ConcurrentModificationException,
    EntityNotFoundException,
    InvalidInputException,
    InvalidLakeFormationPrincipal,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GrantPermissions",
  telemetry: TELEMETRY,
  span: "GrantPermissions",
}));

export type ListDataCellsFilterError =
  | AccessDeniedException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Lists all the data cell filters on a table.
 */
export const listDataCellsFilter: API.PaginatedOperationMethod<
  ListDataCellsFilterRequest & RegionInput,
  ListDataCellsFilterResponse,
  ListDataCellsFilterError,
  Credentials | HttpClient.HttpClient,
  DataCellsFilter
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1216, __c76, 0) as any as S.Schema<ListDataCellsFilterRequest>,
  output: __S(1218, __c76, 2) as any as S.Schema<ListDataCellsFilterResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDataCellsFilter",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "DataCellsFilters",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDataCellsFilter",
})) as any;

export type ListLakeFormationOptInsError =
  | AccessDeniedException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | EntityNotFoundException
  | InvalidLakeFormationPrincipal
  | CommonErrors;
/**
 * Retrieve the current list of resources and principals that are opt in to enforce Lake Formation permissions.
 */
export const listLakeFormationOptIns: API.PaginatedOperationMethod<
  ListLakeFormationOptInsRequest & RegionInput,
  ListLakeFormationOptInsResponse,
  ListLakeFormationOptInsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1232, __c77, 0) as any as S.Schema<ListLakeFormationOptInsRequest>,
  output: __S(1235, __c77, 3) as any as S.Schema<ListLakeFormationOptInsResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    EntityNotFoundException,
    InvalidLakeFormationPrincipal,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListLakeFormationOptIns",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListLakeFormationOptIns",
})) as any;

export type ListLFTagExpressionsError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Returns the LF-Tag expressions in caller's account filtered based on caller's permissions. Data Lake and read only admins implicitly can see all tag expressions in their account, else caller needs DESCRIBE permissions on tag expression.
 */
export const listLFTagExpressions: API.PaginatedOperationMethod<
  ListLFTagExpressionsRequest & RegionInput,
  ListLFTagExpressionsResponse,
  ListLFTagExpressionsError,
  Credentials | HttpClient.HttpClient,
  LFTagExpression
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1248, __c78, 0) as any as S.Schema<ListLFTagExpressionsRequest>,
  output: __S(1250, __c78, 2) as any as S.Schema<ListLFTagExpressionsResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListLFTagExpressions",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "LFTagExpressions",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListLFTagExpressions",
})) as any;

export type ListLFTagsError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Lists LF-tags that the requester has permission to view.
 */
export const listLFTags: API.PaginatedOperationMethod<
  ListLFTagsRequest & RegionInput,
  ListLFTagsResponse,
  ListLFTagsError,
  Credentials | HttpClient.HttpClient,
  LFTagPair
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1264, __c79, 0) as any as S.Schema<ListLFTagsRequest>,
  output: __S(1265, __c79, 1) as any as S.Schema<ListLFTagsResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListLFTags",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "LFTags",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListLFTags",
})) as any;

export type ListPermissionsError =
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | InvalidLakeFormationPrincipal
  | CommonErrors;
/**
 * Returns a list of the principal permissions on the resource, filtered by the permissions of the caller. For example, if you are granted an ALTER permission, you are able to see only the principal permissions for ALTER.
 *
 * This operation returns only those permissions that have been explicitly granted. If both
 * `Principal` and `Resource` parameters are provided, the response
 * returns effective permissions rather than the explicitly granted permissions.
 *
 * For information about permissions, see Security and Access Control to Metadata and Data.
 */
export const listPermissions: API.PaginatedOperationMethod<
  ListPermissionsRequest & RegionInput,
  ListPermissionsResponse,
  ListPermissionsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1280, __c80, 0) as any as S.Schema<ListPermissionsRequest>,
  output: __S(1281, __c80, 1) as any as S.Schema<ListPermissionsResponse>,
  errors: [
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    InvalidLakeFormationPrincipal,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPermissions",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPermissions",
})) as any;

export type ListResourcesError =
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Lists the resources registered to be managed by the Data Catalog.
 */
export const listResources: API.PaginatedOperationMethod<
  ListResourcesRequest & RegionInput,
  ListResourcesResponse,
  ListResourcesError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1298, __c81, 2) as any as S.Schema<ListResourcesRequest>,
  output: __S(1300, __c81, 4) as any as S.Schema<ListResourcesResponse>,
  errors: [InternalServiceException, InvalidInputException, OperationTimeoutException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResources",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResources",
})) as any;

export type ListRLSPoliciesError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Lists the row-level security policies in the Data Catalog.
 */
export const listRLSPolicies: API.PaginatedOperationMethod<
  ListRLSPoliciesRequest & RegionInput,
  ListRLSPoliciesResponse,
  ListRLSPoliciesError,
  Credentials | HttpClient.HttpClient,
  RLSPolicy
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1312, __c82, 0) as any as S.Schema<ListRLSPoliciesRequest>,
  output: __S(1314, __c82, 2) as any as S.Schema<ListRLSPoliciesResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRLSPolicies",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "RLSPolicies",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRLSPolicies",
})) as any;

export type ListRLSPolicyAttachmentsError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Lists the row-level security policy attachments in the Data Catalog. You can filter the results by resource, principal, or policy name.
 */
export const listRLSPolicyAttachments: API.PaginatedOperationMethod<
  ListRLSPolicyAttachmentsRequest & RegionInput,
  ListRLSPolicyAttachmentsResponse,
  ListRLSPolicyAttachmentsError,
  Credentials | HttpClient.HttpClient,
  RLSPolicyAttachment
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1328, __c83, 0) as any as S.Schema<ListRLSPolicyAttachmentsRequest>,
  output: __S(1331, __c83, 3) as any as S.Schema<ListRLSPolicyAttachmentsResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRLSPolicyAttachments",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "RLSPolicyAttachments",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRLSPolicyAttachments",
})) as any;

export type ListTableStorageOptimizersError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | CommonErrors;
/**
 * Returns the configuration of all storage optimizers associated with a specified table.
 */
export const listTableStorageOptimizers: API.PaginatedOperationMethod<
  ListTableStorageOptimizersRequest & RegionInput,
  ListTableStorageOptimizersResponse,
  ListTableStorageOptimizersError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1344, __c84, 0) as any as S.Schema<ListTableStorageOptimizersRequest>,
  output: __S(1347, __c84, 3) as any as S.Schema<ListTableStorageOptimizersResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTableStorageOptimizers",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTableStorageOptimizers",
})) as any;

export type ListTransactionsError =
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Returns metadata about transactions and their status. To prevent the response from growing indefinitely, only uncommitted transactions and those available for time-travel queries are returned.
 *
 * This operation can help you identify uncommitted transactions or to get information about transactions.
 */
export const listTransactions: API.PaginatedOperationMethod<
  ListTransactionsRequest & RegionInput,
  ListTransactionsResponse,
  ListTransactionsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1360, __c85, 0) as any as S.Schema<ListTransactionsRequest>,
  output: __S(1362, __c85, 2) as any as S.Schema<ListTransactionsResponse>,
  errors: [InternalServiceException, InvalidInputException, OperationTimeoutException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTransactions",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTransactions",
})) as any;

export type PutDataLakeSettingsError =
  | InternalServiceException
  | InvalidInputException
  | InvalidLakeFormationPrincipal
  | CommonErrors;
/**
 * Sets the list of data lake administrators who have admin privileges on all resources managed by Lake Formation. For more information on admin privileges, see Granting Lake Formation Permissions.
 *
 * This API replaces the current list of data lake admins with the new list being passed. To add an admin, fetch the current list and add the new admin to that list and pass that list in this API.
 */
export const putDataLakeSettings: API.OperationMethod<
  PutDataLakeSettingsRequest & RegionInput,
  PutDataLakeSettingsResponse,
  PutDataLakeSettingsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1376, __c86, 0) as any as S.Schema<PutDataLakeSettingsRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<PutDataLakeSettingsResponse>,
  errors: [InternalServiceException, InvalidInputException, InvalidLakeFormationPrincipal],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutDataLakeSettings",
  telemetry: TELEMETRY,
  span: "PutDataLakeSettings",
}));

export type RegisterResourceError =
  | AccessDeniedException
  | AlreadyExistsException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | ResourceNumberLimitExceededException
  | CommonErrors;
/**
 * Registers the resource as managed by the Data Catalog.
 *
 * To add or update data, Lake Formation needs read/write access to the chosen data location. Choose a role that you know has permission to do this, or choose the AWSServiceRoleForLakeFormationDataAccess service-linked role. When you register the first Amazon S3 path, the service-linked role and a new inline policy are created on your behalf. Lake Formation adds the first path to the inline policy and attaches it to the service-linked role. When you register subsequent paths, Lake Formation adds the path to the existing policy.
 *
 * The following request registers a new location and gives Lake Formation permission to use the service-linked role to access that location.
 *
 * ResourceArn = arn:aws:s3:::my-bucket/
 * UseServiceLinkedRole = true
 *
 * If `UseServiceLinkedRole` is not set to true, you must provide or set the `RoleArn`:
 *
 * `arn:aws:iam::12345:role/my-data-access-role`
 */
export const registerResource: API.OperationMethod<
  RegisterResourceRequest & RegionInput,
  RegisterResourceResponse,
  RegisterResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1392, __c87, 0) as any as S.Schema<RegisterResourceRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<RegisterResourceResponse>,
  errors: [
    AccessDeniedException,
    AlreadyExistsException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    ResourceNumberLimitExceededException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RegisterResource",
  telemetry: TELEMETRY,
  span: "RegisterResource",
}));

export type RemoveLFTagsFromResourceError =
  | AccessDeniedException
  | ConcurrentModificationException
  | EntityNotFoundException
  | GlueEncryptionException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Removes an LF-tag from the resource. Only database, table, or tableWithColumns resource are allowed. To tag columns, use the column inclusion list in `tableWithColumns` to specify column input.
 */
export const removeLFTagsFromResource: API.OperationMethod<
  RemoveLFTagsFromResourceRequest & RegionInput,
  RemoveLFTagsFromResourceResponse,
  RemoveLFTagsFromResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1408, __c88, 0) as any as S.Schema<RemoveLFTagsFromResourceRequest>,
  output: __S(178, __c11, 2) as any as S.Schema<RemoveLFTagsFromResourceResponse>,
  errors: [
    AccessDeniedException,
    ConcurrentModificationException,
    EntityNotFoundException,
    GlueEncryptionException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveLFTagsFromResource",
  telemetry: TELEMETRY,
  span: "RemoveLFTagsFromResource",
}));

export type RevokePermissionsError =
  | ConcurrentModificationException
  | EntityNotFoundException
  | InvalidInputException
  | InvalidLakeFormationPrincipal
  | CommonErrors;
/**
 * Revokes permissions to the principal to access metadata in the Data Catalog and data organized in underlying data storage such as Amazon S3.
 */
export const revokePermissions: API.OperationMethod<
  RevokePermissionsRequest & RegionInput,
  RevokePermissionsResponse,
  RevokePermissionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1424, __c89, 0) as any as S.Schema<RevokePermissionsRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<RevokePermissionsResponse>,
  errors: [
    ConcurrentModificationException,
    EntityNotFoundException,
    InvalidInputException,
    InvalidLakeFormationPrincipal,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RevokePermissions",
  telemetry: TELEMETRY,
  span: "RevokePermissions",
}));

export type SearchDatabasesByLFTagsError =
  | AccessDeniedException
  | EntityNotFoundException
  | GlueEncryptionException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * This operation allows a search on `DATABASE` resources by `TagCondition`. This operation is used by admins who want to grant user permissions on certain `TagConditions`. Before making a grant, the admin can use `SearchDatabasesByTags` to find all resources where the given `TagConditions` are valid to verify whether the returned resources can be shared.
 */
export const searchDatabasesByLFTags: API.PaginatedOperationMethod<
  SearchDatabasesByLFTagsRequest & RegionInput,
  SearchDatabasesByLFTagsResponse,
  SearchDatabasesByLFTagsError,
  Credentials | HttpClient.HttpClient,
  TaggedDatabase
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1440, __c90, 0) as any as S.Schema<SearchDatabasesByLFTagsRequest>,
  output: __S(1443, __c90, 3) as any as S.Schema<SearchDatabasesByLFTagsResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    GlueEncryptionException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SearchDatabasesByLFTags",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "DatabaseList",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "SearchDatabasesByLFTags",
})) as any;

export type SearchTablesByLFTagsError =
  | AccessDeniedException
  | EntityNotFoundException
  | GlueEncryptionException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * This operation allows a search on `TABLE` resources by `LFTag`s. This will be used by admins who want to grant user permissions on certain LF-tags. Before making a grant, the admin can use `SearchTablesByLFTags` to find all resources where the given `LFTag`s are valid to verify whether the returned resources can be shared.
 */
export const searchTablesByLFTags: API.PaginatedOperationMethod<
  SearchTablesByLFTagsRequest & RegionInput,
  SearchTablesByLFTagsResponse,
  SearchTablesByLFTagsError,
  Credentials | HttpClient.HttpClient,
  TaggedTable
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1456, __c91, 0) as any as S.Schema<SearchTablesByLFTagsRequest>,
  output: __S(1459, __c91, 3) as any as S.Schema<SearchTablesByLFTagsResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    GlueEncryptionException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SearchTablesByLFTags",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "TableList",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "SearchTablesByLFTags",
})) as any;

export type StartQueryPlanningError =
  | AccessDeniedException
  | InternalServiceException
  | InvalidInputException
  | ThrottledException
  | CommonErrors;
/**
 * Submits a request to process a query statement.
 *
 * This operation generates work units that can be retrieved with the `GetWorkUnits` operation as soon as the query state is WORKUNITS_AVAILABLE or FINISHED.
 */
export const startQueryPlanning: API.OperationMethod<
  StartQueryPlanningRequest & RegionInput,
  StartQueryPlanningResponse,
  StartQueryPlanningError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1473, __c92, 1) as any as S.Schema<StartQueryPlanningRequest>,
  output: __S(1474, __c92, 2) as any as S.Schema<StartQueryPlanningResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
    InvalidInputException,
    ThrottledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartQueryPlanning",
  endpointHostPrefix: "query-",
  telemetry: TELEMETRY,
  span: "StartQueryPlanning",
}));

export type StartTransactionError =
  | InternalServiceException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Starts a new transaction and returns its transaction ID. Transaction IDs are opaque objects that you can use to identify a transaction.
 */
export const startTransaction: API.OperationMethod<
  StartTransactionRequest & RegionInput,
  StartTransactionResponse,
  StartTransactionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1488, __c93, 0) as any as S.Schema<StartTransactionRequest>,
  output: __S(1489, __c93, 1) as any as S.Schema<StartTransactionResponse>,
  errors: [InternalServiceException, OperationTimeoutException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartTransaction",
  telemetry: TELEMETRY,
  span: "StartTransaction",
}));

export type UpdateDataCellsFilterError =
  | AccessDeniedException
  | ConcurrentModificationException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Updates a data cell filter.
 */
export const updateDataCellsFilter: API.OperationMethod<
  UpdateDataCellsFilterRequest & RegionInput,
  UpdateDataCellsFilterResponse,
  UpdateDataCellsFilterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1504, __c94, 0) as any as S.Schema<UpdateDataCellsFilterRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<UpdateDataCellsFilterResponse>,
  errors: [
    AccessDeniedException,
    ConcurrentModificationException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateDataCellsFilter",
  telemetry: TELEMETRY,
  span: "UpdateDataCellsFilter",
}));

export type UpdateLakeFormationIdentityCenterConfigurationError =
  | AccessDeniedException
  | ConcurrentModificationException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Updates the IAM Identity Center connection parameters.
 */
export const updateLakeFormationIdentityCenterConfiguration: API.OperationMethod<
  UpdateLakeFormationIdentityCenterConfigurationRequest & RegionInput,
  UpdateLakeFormationIdentityCenterConfigurationResponse,
  UpdateLakeFormationIdentityCenterConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(
    1520,
    __c95,
    0,
  ) as any as S.Schema<UpdateLakeFormationIdentityCenterConfigurationRequest>,
  output: __S(
    16,
    __c1,
    0,
  ) as any as S.Schema<UpdateLakeFormationIdentityCenterConfigurationResponse>,
  errors: [
    AccessDeniedException,
    ConcurrentModificationException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateLakeFormationIdentityCenterConfiguration",
  telemetry: TELEMETRY,
  span: "UpdateLakeFormationIdentityCenterConfiguration",
}));

export type UpdateLFTagError =
  | AccessDeniedException
  | ConcurrentModificationException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Updates the list of possible values for the specified LF-tag key. If the LF-tag does not exist, the operation throws an EntityNotFoundException. The values in the delete key values will be deleted from list of possible values. If any value in the delete key values is attached to a resource, then API errors out with a 400 Exception - "Update not allowed". Untag the attribute before deleting the LF-tag key's value.
 */
export const updateLFTag: API.OperationMethod<
  UpdateLFTagRequest & RegionInput,
  UpdateLFTagResponse,
  UpdateLFTagError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1536, __c96, 0) as any as S.Schema<UpdateLFTagRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<UpdateLFTagResponse>,
  errors: [
    AccessDeniedException,
    ConcurrentModificationException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateLFTag",
  telemetry: TELEMETRY,
  span: "UpdateLFTag",
}));

export type UpdateLFTagExpressionError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | ResourceNumberLimitExceededException
  | CommonErrors;
/**
 * Updates the name of the LF-Tag expression to the new description and expression body provided.
 * Updating a LF-Tag expression immediately changes the permission boundaries of all existing `LFTagPolicy` permission grants that reference the given LF-Tag expression.
 */
export const updateLFTagExpression: API.OperationMethod<
  UpdateLFTagExpressionRequest & RegionInput,
  UpdateLFTagExpressionResponse,
  UpdateLFTagExpressionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1552, __c97, 0) as any as S.Schema<UpdateLFTagExpressionRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<UpdateLFTagExpressionResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    ResourceNumberLimitExceededException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateLFTagExpression",
  telemetry: TELEMETRY,
  span: "UpdateLFTagExpression",
}));

export type UpdateResourceError =
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | CommonErrors;
/**
 * Updates the data access role used for vending access to the given (registered) resource in Lake Formation.
 */
export const updateResource: API.OperationMethod<
  UpdateResourceRequest & RegionInput,
  UpdateResourceResponse,
  UpdateResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1568, __c98, 0) as any as S.Schema<UpdateResourceRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<UpdateResourceResponse>,
  errors: [
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateResource",
  telemetry: TELEMETRY,
  span: "UpdateResource",
}));

export type UpdateRLSPolicyError =
  | AccessDeniedException
  | ConcurrentModificationException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | ResourceNumberLimitExceededException
  | CommonErrors;
/**
 * Updates the filter expression of an existing row-level security policy. The change applies to all attachments of the policy.
 */
export const updateRLSPolicy: API.OperationMethod<
  UpdateRLSPolicyRequest & RegionInput,
  UpdateRLSPolicyResponse,
  UpdateRLSPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1584, __c99, 0) as any as S.Schema<UpdateRLSPolicyRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<UpdateRLSPolicyResponse>,
  errors: [
    AccessDeniedException,
    ConcurrentModificationException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    ResourceNumberLimitExceededException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateRLSPolicy",
  telemetry: TELEMETRY,
  span: "UpdateRLSPolicy",
}));

export type UpdateTableObjectsError =
  | ConcurrentModificationException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | OperationTimeoutException
  | ResourceNotReadyException
  | TransactionCanceledException
  | TransactionCommitInProgressException
  | TransactionCommittedException
  | CommonErrors;
/**
 * Updates the manifest of Amazon S3 objects that make up the specified governed table.
 */
export const updateTableObjects: API.OperationMethod<
  UpdateTableObjectsRequest & RegionInput,
  UpdateTableObjectsResponse,
  UpdateTableObjectsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1604, __c100, 4) as any as S.Schema<UpdateTableObjectsRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<UpdateTableObjectsResponse>,
  errors: [
    ConcurrentModificationException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
    OperationTimeoutException,
    ResourceNotReadyException,
    TransactionCanceledException,
    TransactionCommitInProgressException,
    TransactionCommittedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateTableObjects",
  telemetry: TELEMETRY,
  span: "UpdateTableObjects",
}));

export type UpdateTableStorageOptimizerError =
  | AccessDeniedException
  | EntityNotFoundException
  | InternalServiceException
  | InvalidInputException
  | CommonErrors;
/**
 * Updates the configuration of the storage optimizers for a table.
 */
export const updateTableStorageOptimizer: API.OperationMethod<
  UpdateTableStorageOptimizerRequest & RegionInput,
  UpdateTableStorageOptimizerResponse,
  UpdateTableStorageOptimizerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1617, __c101, 1) as any as S.Schema<UpdateTableStorageOptimizerRequest>,
  output: __S(1618, __c101, 2) as any as S.Schema<UpdateTableStorageOptimizerResponse>,
  errors: [
    AccessDeniedException,
    EntityNotFoundException,
    InternalServiceException,
    InvalidInputException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateTableStorageOptimizer",
  telemetry: TELEMETRY,
  span: "UpdateTableStorageOptimizer",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          Resource: __S(119, __c7, 7),
          LFTags: __S(160, __c10, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/AddLFTagsToResource" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AddLFTagsToResourceRequest" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "TableWildcard" });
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
      return S.suspend(() =>
        S.Struct({ ExcludedColumnNames: S.optional(__S(32, __c2, 0)) }),
      ).annotate({ identifier: "ColumnWildcard" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ TagKey: S.String, TagValues: __S(32, __c2, 0) })).annotate({
        identifier: "LFTag",
      });
    case 1:
      return S.Array(__S(64, __c4, 0));
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          DatabaseName: S.String,
          Name: S.optional(S.String),
          TableWildcard: S.optional(__S(16, __c1, 0)),
        }),
      ).annotate({ identifier: "TableResource" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          TagKey: S.String,
          TagValues: __S(32, __c2, 0),
        }),
      ).annotate({ identifier: "LFTagKeyResource" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CatalogId: S.optional(S.String), ResourceType: S.String }),
      ).annotate({ identifier: "AnyResource" });
    case 1:
      return S.suspend(() => S.Struct({ Id: S.optional(S.String) })).annotate({
        identifier: "CatalogResource",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          DatabaseName: S.String,
          Name: S.String,
          ColumnNames: S.optional(__S(32, __c2, 0)),
          ColumnWildcard: S.optional(__S(48, __c3, 0)),
        }),
      ).annotate({ identifier: "TableWithColumnsResource" });
    case 3:
      return S.suspend(() =>
        S.Struct({ CatalogId: S.optional(S.String), ResourceArn: S.String }),
      ).annotate({ identifier: "DataLocationResource" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          TableCatalogId: S.optional(S.String),
          DatabaseName: S.optional(S.String),
          TableName: S.optional(S.String),
          Name: S.optional(S.String),
        }),
      ).annotate({ identifier: "DataCellsFilterResource" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          ResourceType: S.String,
          Expression: S.optional(__S(65, __c4, 1)),
          ExpressionName: S.optional(S.String),
        }),
      ).annotate({ identifier: "LFTagPolicyResource" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          DatabaseName: S.String,
          Name: S.optional(S.String),
          UserDefinedFunctionWildcard: S.optional(__S(16, __c1, 0)),
        }),
      ).annotate({ identifier: "UserDefinedFunctionResource" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          AnyResource: S.optional(__S(112, __c7, 0)),
          Catalog: S.optional(__S(113, __c7, 1)),
          Database: S.optional(__S(128, __c8, 0)),
          Table: S.optional(__S(80, __c5, 0)),
          TableWithColumns: S.optional(__S(114, __c7, 2)),
          DataLocation: S.optional(__S(115, __c7, 3)),
          DataCellsFilter: S.optional(__S(116, __c7, 4)),
          LFTag: S.optional(__S(96, __c6, 0)),
          LFTagPolicy: S.optional(__S(117, __c7, 5)),
          LFTagExpression: S.optional(__S(128, __c8, 0)),
          RLSPolicy: S.optional(__S(128, __c8, 0)),
          UserDefinedFunction: S.optional(__S(118, __c7, 6)),
        }),
      ).annotate({ identifier: "Resource" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CatalogId: S.optional(S.String), Name: S.String }),
      ).annotate({ identifier: "DatabaseResource" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ErrorCode: S.optional(S.String), ErrorMessage: S.optional(S.String) }),
      ).annotate({ identifier: "ErrorDetail" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(96, __c6, 0));
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ LFTag: S.optional(__S(96, __c6, 0)), Error: S.optional(__S(144, __c9, 0)) }),
      ).annotate({ identifier: "LFTagError" });
    case 1:
      return S.Array(__S(176, __c11, 0));
    case 2:
      return S.suspend(() => S.Struct({ Failures: S.optional(__S(177, __c11, 1)) })).annotate({
        identifier: "AddLFTagsToResourceResponse",
      });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Key: S.optional(S.String),
          Value: S.optional(S.String),
          ProviderType: S.optional(S.String),
        }),
      ).annotate({ identifier: "ContextAttribute" });
    case 1:
      return S.Array(__S(192, __c12, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Principal: __S(208, __c13, 0),
          Groups: S.optional(__S(32, __c2, 0)),
          ContextAttributes: S.optional(__S(193, __c12, 1)),
          Resource: __S(119, __c7, 7),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/AnalyzeAccess" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AnalyzeAccessRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({ ColumnName: S.optional(S.String), RowFilterExpression: S.optional(S.String) }),
      ).annotate({ identifier: "CellFilter" });
    case 4:
      return S.Array(__S(195, __c12, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          AuthorizedColumns: S.optional(__S(32, __c2, 0)),
          RowFilter: S.optional(__S(256, __c16, 0)),
          CellFilters: S.optional(__S(196, __c12, 4)),
        }),
      ).annotate({ identifier: "SelectActionDetails" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          Principal: S.optional(__S(208, __c13, 0)),
          Resource: S.optional(__S(119, __c7, 7)),
          Actions: S.optional(__S(240, __c15, 0)),
          IssuingSource: S.optional(S.String),
          Condition: S.optional(__S(224, __c14, 0)),
        }),
      ).annotate({ identifier: "AccessContribution" });
    case 7:
      return S.Array(__S(198, __c12, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          Principal: S.optional(__S(208, __c13, 0)),
          Resource: S.optional(__S(119, __c7, 7)),
          PolicyName: S.optional(S.String),
          IssuingSource: S.optional(S.String),
          Condition: S.optional(__S(224, __c14, 0)),
        }),
      ).annotate({ identifier: "RLSContribution" });
    case 9:
      return S.Array(__S(200, __c12, 8));
    case 10:
      return S.suspend(() =>
        S.Struct({
          Principal: S.optional(__S(208, __c13, 0)),
          AuthorizedActions: S.optional(__S(240, __c15, 0)),
          SelectActionDetails: S.optional(__S(197, __c12, 5)),
          ContributingGrants: S.optional(__S(199, __c12, 7)),
          ContributingRLSPolicies: S.optional(__S(201, __c12, 9)),
        }),
      ).annotate({ identifier: "AccessDecision" });
    case 11:
      return S.suspend(() =>
        S.Struct({ AccessDecision: S.optional(__S(202, __c12, 10)) }),
      ).annotate({ identifier: "AnalyzeAccessResponse" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DataLakePrincipalIdentifier: S.optional(S.String) }),
      ).annotate({ identifier: "DataLakePrincipal" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Expression: S.optional(S.String) })).annotate({
        identifier: "Condition",
      });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          FilterExpression: S.optional(S.String),
          AllRowsWildcard: S.optional(__S(16, __c1, 0)),
        }),
      ).annotate({ identifier: "RowFilter" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SAMLAssertion: S.String,
          RoleArn: S.String,
          PrincipalArn: S.String,
          DurationSeconds: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/AssumeDecoratedRoleWithSAML" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AssumeDecoratedRoleWithSAMLRequest" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AccessKeyId: S.optional(S.String),
          SecretAccessKey: S.optional(SensitiveString),
          SessionToken: S.optional(SensitiveString),
          Expiration: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "AssumeDecoratedRoleWithSAMLResponse" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Resource: __S(119, __c7, 7),
          Principal: S.optional(__S(208, __c13, 0)),
          Condition: S.optional(__S(224, __c14, 0)),
          SetDefault: S.optional(S.Boolean),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/AttachRLSPolicy" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AttachRLSPolicyRequest" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CatalogId: S.optional(S.String), Entries: __S(337, __c21, 1) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/BatchGrantPermissions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchGrantPermissionsRequest" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Principal: S.optional(__S(208, __c13, 0)),
          Resource: S.optional(__S(119, __c7, 7)),
          Permissions: S.optional(__S(240, __c15, 0)),
          Condition: S.optional(__S(224, __c14, 0)),
          PermissionsWithGrantOption: S.optional(__S(240, __c15, 0)),
        }),
      ).annotate({ identifier: "BatchPermissionsRequestEntry" });
    case 1:
      return S.Array(__S(336, __c21, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          RequestEntry: S.optional(__S(336, __c21, 0)),
          Error: S.optional(__S(144, __c9, 0)),
        }),
      ).annotate({ identifier: "BatchPermissionsFailureEntry" });
    case 3:
      return S.Array(__S(338, __c21, 2));
    case 4:
      return S.suspend(() => S.Struct({ Failures: S.optional(__S(339, __c21, 3)) })).annotate({
        identifier: "BatchGrantPermissionsResponse",
      });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CatalogId: S.optional(S.String), Entries: __S(337, __c21, 1) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/BatchRevokePermissions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchRevokePermissionsRequest" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TransactionId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/CancelTransaction" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CancelTransactionRequest" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TransactionId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/CommitTransaction" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CommitTransactionRequest" });
    case 1:
      return S.suspend(() => S.Struct({ TransactionStatus: S.optional(S.String) })).annotate({
        identifier: "CommitTransactionResponse",
      });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TableData: __S(416, __c26, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/CreateDataCellsFilter" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateDataCellsFilterRequest" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TableCatalogId: S.String,
          DatabaseName: S.String,
          TableName: S.String,
          Name: S.String,
          RowFilter: S.optional(__S(256, __c16, 0)),
          ColumnNames: S.optional(__S(32, __c2, 0)),
          ColumnWildcard: S.optional(__S(48, __c3, 0)),
          VersionId: S.optional(S.String),
        }),
      ).annotate({ identifier: "DataCellsFilter" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          InstanceArn: S.optional(S.String),
          ExternalFiltering: S.optional(__S(464, __c29, 0)),
          ShareRecipients: S.optional(__S(448, __c28, 0)),
          ServiceIntegrations: S.optional(__S(469, __c29, 5)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/CreateLakeFormationIdentityCenterConfiguration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateLakeFormationIdentityCenterConfigurationRequest" });
    case 1:
      return S.suspend(() => S.Struct({ ApplicationArn: S.optional(S.String) })).annotate({
        identifier: "CreateLakeFormationIdentityCenterConfigurationResponse",
      });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(208, __c13, 0));
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Status: S.String, AuthorizedTargets: __S(32, __c2, 0) }),
      ).annotate({ identifier: "ExternalFilteringConfiguration" });
    case 1:
      return S.suspend(() => S.Struct({ Authorization: S.String })).annotate({
        identifier: "RedshiftConnect",
      });
    case 2:
      return S.Union([/*@__PURE__*/ S.Struct({ RedshiftConnect: __S(465, __c29, 1) })]);
    case 3:
      return S.Array(__S(466, __c29, 2));
    case 4:
      return S.Union([/*@__PURE__*/ S.Struct({ Redshift: __S(467, __c29, 3) })]);
    case 5:
      return S.Array(__S(468, __c29, 4));
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Principal: __S(208, __c13, 0),
          Resource: __S(119, __c7, 7),
          Condition: S.optional(__S(224, __c14, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/CreateLakeFormationOptIn" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateLakeFormationOptInRequest" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          TagKey: S.String,
          TagValues: __S(32, __c2, 0),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/CreateLFTag" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateLFTagRequest" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Description: S.optional(S.String),
          CatalogId: S.optional(S.String),
          Expression: __S(65, __c4, 1),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/CreateLFTagExpression" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateLFTagExpressionRequest" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          AttachmentColumns: __S(545, __c34, 1),
          FilterExpression: S.String,
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/CreateRLSPolicy" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateRLSPolicyRequest" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Name: S.String, Type: S.optional(S.String) })).annotate({
        identifier: "Column",
      });
    case 1:
      return S.Array(__S(544, __c34, 0));
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TableCatalogId: S.optional(S.String),
          DatabaseName: S.optional(S.String),
          TableName: S.optional(S.String),
          Name: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DeleteDataCellsFilter" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteDataCellsFilterRequest" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CatalogId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DeleteLakeFormationIdentityCenterConfiguration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteLakeFormationIdentityCenterConfigurationRequest" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Principal: __S(208, __c13, 0),
          Resource: __S(119, __c7, 7),
          Condition: S.optional(__S(224, __c14, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DeleteLakeFormationOptIn" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteLakeFormationOptInRequest" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CatalogId: S.optional(S.String), TagKey: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/DeleteLFTag" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteLFTagRequest" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.String, CatalogId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DeleteLFTagExpression" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteLFTagExpressionRequest" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Uri: S.String, ETag: S.optional(S.String) })).annotate({
        identifier: "VirtualObject",
      });
    case 1:
      return S.Array(__S(640, __c40, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          DatabaseName: S.String,
          TableName: S.String,
          TransactionId: S.String,
          Objects: __S(641, __c40, 1),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DeleteObjectsOnCancel" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteObjectsOnCancelRequest" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/DeleteRLSPolicy" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteRLSPolicyRequest" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DeregisterResource" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeregisterResourceRequest" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CatalogId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DescribeLakeFormationIdentityCenterConfiguration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeLakeFormationIdentityCenterConfigurationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          InstanceArn: S.optional(S.String),
          ApplicationArn: S.optional(S.String),
          ExternalFiltering: S.optional(__S(464, __c29, 0)),
          ShareRecipients: S.optional(__S(448, __c28, 0)),
          ServiceIntegrations: S.optional(__S(469, __c29, 5)),
          ResourceShare: S.optional(S.String),
        }),
      ).annotate({ identifier: "DescribeLakeFormationIdentityCenterConfigurationResponse" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/DescribeResource" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeResourceRequest" });
    case 1:
      return S.suspend(() => S.Struct({ ResourceInfo: S.optional(__S(720, __c45, 0)) })).annotate({
        identifier: "DescribeResourceResponse",
      });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.optional(S.String),
          RoleArn: S.optional(S.String),
          LastModified: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          WithFederation: S.optional(S.Boolean),
          HybridAccessEnabled: S.optional(S.Boolean),
          WithPrivilegedAccess: S.optional(S.Boolean),
          VerificationStatus: S.optional(S.String),
          ExpectedResourceOwnerAccount: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResourceInfo" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TransactionId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DescribeTransaction" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeTransactionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ TransactionDescription: S.optional(__S(752, __c47, 0)) }),
      ).annotate({ identifier: "DescribeTransactionResponse" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TransactionId: S.optional(S.String),
          TransactionStatus: S.optional(S.String),
          TransactionStartTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          TransactionEndTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "TransactionDescription" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Resource: __S(119, __c7, 7),
          Principal: S.optional(__S(208, __c13, 0)),
          Condition: S.optional(__S(224, __c14, 0)),
          RemoveDefault: S.optional(S.Boolean),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/DetachRLSPolicy" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DetachRLSPolicyRequest" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TransactionId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ExtendTransaction" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ExtendTransactionRequest" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TableCatalogId: S.String,
          DatabaseName: S.String,
          TableName: S.String,
          Name: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetDataCellsFilter" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDataCellsFilterRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DataCellsFilter: S.optional(__S(416, __c26, 0)) }),
      ).annotate({ identifier: "GetDataCellsFilterResponse" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetDataLakePrincipal" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDataLakePrincipalRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Identity: S.optional(S.String) })).annotate({
        identifier: "GetDataLakePrincipalResponse",
      });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CatalogId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetDataLakeSettings" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDataLakeSettingsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DataLakeSettings: S.optional(__S(867, __c54, 3)) }),
      ).annotate({ identifier: "GetDataLakeSettingsResponse" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Principal: S.optional(__S(208, __c13, 0)),
          Permissions: S.optional(__S(240, __c15, 0)),
        }),
      ).annotate({ identifier: "PrincipalPermissions" });
    case 1:
      return S.Array(__S(864, __c54, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Scope: S.optional(__S(448, __c28, 0)),
          UseIAMRoleGrants: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "IdpSettings" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          DataLakeAdmins: S.optional(__S(448, __c28, 0)),
          ReadOnlyAdmins: S.optional(__S(448, __c28, 0)),
          CreateDatabaseDefaultPermissions: S.optional(__S(865, __c54, 1)),
          CreateTableDefaultPermissions: S.optional(__S(865, __c54, 1)),
          Parameters: S.optional(__S(848, __c53, 0)),
          TrustedResourceOwners: S.optional(__S(32, __c2, 0)),
          AllowExternalDataFiltering: S.optional(S.Boolean),
          AllowFullTableExternalDataAccess: S.optional(S.Boolean),
          ExternalDataFilteringAllowList: S.optional(__S(448, __c28, 0)),
          AuthorizedSessionTagValueList: S.optional(__S(32, __c2, 0)),
          IdpSettings: S.optional(__S(866, __c54, 2)),
        }),
      ).annotate({ identifier: "DataLakeSettings" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          ResourceArn: S.String,
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetEffectivePermissionsForPath" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetEffectivePermissionsForPathRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Permissions: S.optional(__S(898, __c56, 2)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "GetEffectivePermissionsForPathResponse" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ ResourceShare: S.optional(__S(32, __c2, 0)) })).annotate({
        identifier: "DetailsMap",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Principal: S.optional(__S(208, __c13, 0)),
          Resource: S.optional(__S(119, __c7, 7)),
          Condition: S.optional(__S(224, __c14, 0)),
          Permissions: S.optional(__S(240, __c15, 0)),
          PermissionsWithGrantOption: S.optional(__S(240, __c15, 0)),
          AdditionalDetails: S.optional(__S(896, __c56, 0)),
          LastUpdated: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastUpdatedBy: S.optional(S.String),
        }),
      ).annotate({ identifier: "PrincipalResourcePermissions" });
    case 2:
      return S.Array(__S(897, __c56, 1));
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserDefinedFunctionArns: __S(32, __c2, 0),
          DurationSeconds: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetGlueFunctionSessionContext" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetGlueFunctionSessionContextRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SessionContextId: S.optional(S.String),
          Expiration: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GetGlueFunctionSessionContextResponse" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CatalogId: S.optional(S.String), TagKey: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/GetLFTag" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetLFTagRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          TagKey: S.optional(S.String),
          TagValues: S.optional(__S(32, __c2, 0)),
        }),
      ).annotate({ identifier: "GetLFTagResponse" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.String, CatalogId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetLFTagExpression" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetLFTagExpressionRequest" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          Description: S.optional(S.String),
          CatalogId: S.optional(S.String),
          Expression: S.optional(__S(65, __c4, 1)),
        }),
      ).annotate({ identifier: "GetLFTagExpressionResponse" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ QueryId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/GetQueryState" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetQueryStateRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Error: S.optional(S.String), State: S.String })).annotate({
        identifier: "GetQueryStateResponse",
      });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ QueryId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetQueryStatistics" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetQueryStatisticsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AverageExecutionTimeMillis: S.optional(S.Number),
          DataScannedBytes: S.optional(S.Number),
          WorkUnitsExecutedCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ExecutionStatistics" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          EstimatedDataToScanBytes: S.optional(S.Number),
          PlanningTimeMillis: S.optional(S.Number),
          QueueTimeMillis: S.optional(S.Number),
          WorkUnitsGeneratedCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "PlanningStatistics" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          ExecutionStatistics: S.optional(__S(993, __c62, 1)),
          PlanningStatistics: S.optional(__S(994, __c62, 2)),
          QuerySubmissionTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "GetQueryStatisticsResponse" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          Resource: __S(119, __c7, 7),
          ShowAssignedLFTags: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetResourceLFTags" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetResourceLFTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          LFTagOnDatabase: S.optional(__S(160, __c10, 0)),
          LFTagsOnTable: S.optional(__S(160, __c10, 0)),
          LFTagsOnColumns: S.optional(__S(1025, __c64, 1)),
        }),
      ).annotate({ identifier: "GetResourceLFTagsResponse" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), LFTags: S.optional(__S(160, __c10, 0)) }),
      ).annotate({ identifier: "ColumnLFTag" });
    case 1:
      return S.Array(__S(1024, __c64, 0));
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/GetRLSPolicy" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetRLSPolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({ RLSPolicy: S.optional(__S(1056, __c66, 0)) })).annotate({
        identifier: "GetRLSPolicyResponse",
      });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          Name: S.optional(S.String),
          AttachmentColumns: S.optional(__S(545, __c34, 1)),
          FilterExpression: S.optional(S.String),
          Status: S.optional(S.String),
          StatusReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "RLSPolicy" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          DatabaseName: S.String,
          TableName: S.String,
          TransactionId: S.optional(S.String),
          QueryAsOfTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          PartitionPredicate: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/GetTableObjects" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetTableObjectsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Uri: S.optional(S.String),
          ETag: S.optional(S.String),
          Size: S.optional(S.Number),
        }),
      ).annotate({ identifier: "TableObject" });
    case 2:
      return S.Array(__S(1073, __c67, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          PartitionValues: S.optional(__S(32, __c2, 0)),
          Objects: S.optional(__S(1074, __c67, 2)),
        }),
      ).annotate({ identifier: "PartitionObjects" });
    case 4:
      return S.Array(__S(1075, __c67, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ Objects: S.optional(__S(1076, __c67, 4)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "GetTableObjectsResponse" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DurationSeconds: S.optional(S.Number),
          AuditContext: S.optional(__S(1104, __c69, 0)),
          DataLocations: S.optional(__S(32, __c2, 0)),
          CredentialsScope: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetTemporaryDataLocationCredentials" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetTemporaryDataLocationCredentialsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Credentials: S.optional(__S(288, __c18, 0)),
          AccessibleDataLocations: S.optional(__S(32, __c2, 0)),
          CredentialsScope: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetTemporaryDataLocationCredentialsResponse" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ AdditionalAuditContext: S.optional(S.String) })).annotate({
        identifier: "AuditContext",
      });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserDefinedFunctionArn: S.String,
          AuditContext: S.optional(__S(1104, __c69, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetTemporaryGlueFunctionCredentials" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetTemporaryGlueFunctionCredentialsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AccessKeyId: S.optional(S.String),
          SecretAccessKey: S.optional(S.String),
          SessionToken: S.optional(S.String),
          Expiration: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GetTemporaryGlueFunctionCredentialsResponse" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Values: __S(32, __c2, 0) })).annotate({
        identifier: "PartitionValueList",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          TableArn: S.String,
          Partition: __S(1136, __c71, 0),
          Permissions: S.optional(__S(240, __c15, 0)),
          DurationSeconds: S.optional(S.Number),
          AuditContext: S.optional(__S(1104, __c69, 0)),
          SupportedPermissionTypes: S.optional(__S(240, __c15, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetTemporaryGluePartitionCredentials" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetTemporaryGluePartitionCredentialsRequest" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          QueryId: S.optional(S.String),
          QueryStartTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ClusterId: S.optional(S.String),
          QueryAuthorizationId: S.optional(S.String),
          AdditionalContext: S.optional(__S(848, __c53, 0)),
        }),
      ).annotate({ identifier: "QuerySessionContext" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          TableArn: S.String,
          Permissions: S.optional(__S(240, __c15, 0)),
          DurationSeconds: S.optional(S.Number),
          AuditContext: S.optional(__S(1104, __c69, 0)),
          SupportedPermissionTypes: S.optional(__S(240, __c15, 0)),
          S3Path: S.optional(S.String),
          QuerySessionContext: S.optional(__S(1152, __c72, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetTemporaryGlueTableCredentials" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetTemporaryGlueTableCredentialsRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          AccessKeyId: S.optional(S.String),
          SecretAccessKey: S.optional(SensitiveString),
          SessionToken: S.optional(SensitiveString),
          Expiration: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          VendedS3Path: S.optional(__S(32, __c2, 0)),
        }),
      ).annotate({ identifier: "GetTemporaryGlueTableCredentialsResponse" });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ QueryId: S.String, WorkUnitId: S.Number, WorkUnitToken: SensitiveString }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetWorkUnitResults" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetWorkUnitResultsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ResultStream: S.optional(T.StreamingOutput).pipe(T.HttpPayload()) }),
      ).annotate({ identifier: "GetWorkUnitResultsResponse" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          PageSize: S.optional(S.Number),
          QueryId: S.String,
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/GetWorkUnits" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetWorkUnitsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ WorkUnitIdMax: S.Number, WorkUnitIdMin: S.Number, WorkUnitToken: S.String }),
      ).annotate({ identifier: "WorkUnitRange" });
    case 2:
      return S.Array(__S(1185, __c74, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          QueryId: S.String,
          WorkUnitRanges: __S(1186, __c74, 2),
        }),
      ).annotate({ identifier: "GetWorkUnitsResponse" });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          Principal: __S(208, __c13, 0),
          Resource: __S(119, __c7, 7),
          Permissions: __S(240, __c15, 0),
          Condition: S.optional(__S(224, __c14, 0)),
          PermissionsWithGrantOption: S.optional(__S(240, __c15, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/GrantPermissions" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GrantPermissionsRequest" });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Table: S.optional(__S(80, __c5, 0)),
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListDataCellsFilter" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDataCellsFilterRequest" });
    case 1:
      return S.Array(__S(416, __c26, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          DataCellsFilters: S.optional(__S(1217, __c76, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListDataCellsFilterResponse" });
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Principal: S.optional(__S(208, __c13, 0)),
          Resource: S.optional(__S(119, __c7, 7)),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListLakeFormationOptIns" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListLakeFormationOptInsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Resource: S.optional(__S(119, __c7, 7)),
          Principal: S.optional(__S(208, __c13, 0)),
          Condition: S.optional(__S(224, __c14, 0)),
          LastModified: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastUpdatedBy: S.optional(S.String),
        }),
      ).annotate({ identifier: "LakeFormationOptInsInfo" });
    case 2:
      return S.Array(__S(1233, __c77, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          LakeFormationOptInsInfoList: S.optional(__S(1234, __c77, 2)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListLakeFormationOptInsResponse" });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListLFTagExpressions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListLFTagExpressionsRequest" });
    case 1:
      return S.Array(__S(960, __c60, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          LFTagExpressions: S.optional(__S(1249, __c78, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListLFTagExpressionsResponse" });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          ResourceShareType: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/ListLFTags" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListLFTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ LFTags: S.optional(__S(160, __c10, 0)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListLFTagsResponse" });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          Principal: S.optional(__S(208, __c13, 0)),
          ResourceType: S.optional(S.String),
          Resource: S.optional(__S(119, __c7, 7)),
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          IncludeRelated: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/ListPermissions" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListPermissionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PrincipalResourcePermissions: S.optional(__S(898, __c56, 2)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListPermissionsResponse" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Field: S.optional(S.String),
          ComparisonOperator: S.optional(S.String),
          StringValueList: S.optional(__S(32, __c2, 0)),
        }),
      ).annotate({ identifier: "FilterCondition" });
    case 1:
      return S.Array(__S(1296, __c81, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          FilterConditionList: S.optional(__S(1297, __c81, 1)),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/ListResources" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListResourcesRequest" });
    case 3:
      return S.Array(__S(720, __c45, 0));
    case 4:
      return S.suspend(() =>
        S.Struct({
          ResourceInfoList: S.optional(__S(1299, __c81, 3)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListResourcesResponse" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ MaxResults: S.optional(S.Number), NextToken: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/ListRLSPolicies" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListRLSPoliciesRequest" });
    case 1:
      return S.Array(__S(1056, __c66, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ RLSPolicies: S.optional(__S(1313, __c82, 1)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListRLSPoliciesResponse" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Resource: S.optional(__S(119, __c7, 7)),
          Principal: S.optional(__S(208, __c13, 0)),
          PolicyName: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListRLSPolicyAttachments" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListRLSPolicyAttachmentsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          PolicyName: S.optional(S.String),
          Principal: S.optional(__S(208, __c13, 0)),
          Resource: S.optional(__S(119, __c7, 7)),
          Condition: S.optional(__S(224, __c14, 0)),
          DefaultRLSPolicy: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "RLSPolicyAttachment" });
    case 2:
      return S.Array(__S(1329, __c83, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          RLSPolicyAttachments: S.optional(__S(1330, __c83, 2)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListRLSPolicyAttachmentsResponse" });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          DatabaseName: S.String,
          TableName: S.String,
          StorageOptimizerType: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListTableStorageOptimizers" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTableStorageOptimizersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          StorageOptimizerType: S.optional(S.String),
          Config: S.optional(__S(848, __c53, 0)),
          ErrorMessage: S.optional(S.String),
          Warnings: S.optional(S.String),
          LastRunDetails: S.optional(S.String),
        }),
      ).annotate({ identifier: "StorageOptimizer" });
    case 2:
      return S.Array(__S(1345, __c84, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          StorageOptimizerList: S.optional(__S(1346, __c84, 2)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListTableStorageOptimizersResponse" });
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          StatusFilter: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/ListTransactions" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListTransactionsRequest" });
    case 1:
      return S.Array(__S(752, __c47, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Transactions: S.optional(__S(1361, __c85, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListTransactionsResponse" });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CatalogId: S.optional(S.String), DataLakeSettings: __S(867, __c54, 3) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/PutDataLakeSettings" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutDataLakeSettingsRequest" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.String,
          UseServiceLinkedRole: S.optional(S.Boolean),
          RoleArn: S.optional(S.String),
          WithFederation: S.optional(S.Boolean),
          HybridAccessEnabled: S.optional(S.Boolean),
          WithPrivilegedAccess: S.optional(S.Boolean),
          ExpectedResourceOwnerAccount: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/RegisterResource" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "RegisterResourceRequest" });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          Resource: __S(119, __c7, 7),
          LFTags: __S(160, __c10, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/RemoveLFTagsFromResource" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RemoveLFTagsFromResourceRequest" });
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          Principal: __S(208, __c13, 0),
          Resource: __S(119, __c7, 7),
          Permissions: __S(240, __c15, 0),
          Condition: S.optional(__S(224, __c14, 0)),
          PermissionsWithGrantOption: S.optional(__S(240, __c15, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/RevokePermissions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RevokePermissionsRequest" });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          CatalogId: S.optional(S.String),
          Expression: __S(65, __c4, 1),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/SearchDatabasesByLFTags" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "SearchDatabasesByLFTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Database: S.optional(__S(128, __c8, 0)),
          LFTags: S.optional(__S(160, __c10, 0)),
        }),
      ).annotate({ identifier: "TaggedDatabase" });
    case 2:
      return S.Array(__S(1441, __c90, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          DatabaseList: S.optional(__S(1442, __c90, 2)),
        }),
      ).annotate({ identifier: "SearchDatabasesByLFTagsResponse" });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          CatalogId: S.optional(S.String),
          Expression: __S(65, __c4, 1),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/SearchTablesByLFTags" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "SearchTablesByLFTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Table: S.optional(__S(80, __c5, 0)),
          LFTagOnDatabase: S.optional(__S(160, __c10, 0)),
          LFTagsOnTable: S.optional(__S(160, __c10, 0)),
          LFTagsOnColumns: S.optional(__S(1025, __c64, 1)),
        }),
      ).annotate({ identifier: "TaggedTable" });
    case 2:
      return S.Array(__S(1457, __c91, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), TableList: S.optional(__S(1458, __c91, 2)) }),
      ).annotate({ identifier: "SearchTablesByLFTagsResponse" });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          DatabaseName: S.String,
          QueryAsOfTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          QueryParameters: S.optional(__S(848, __c53, 0)),
          TransactionId: S.optional(S.String),
        }),
      ).annotate({ identifier: "QueryPlanningContext" });
    case 1:
      return S.suspend(() =>
        S.Struct({ QueryPlanningContext: __S(1472, __c92, 0), QueryString: SensitiveString }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/StartQueryPlanning" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartQueryPlanningRequest" });
    case 2:
      return S.suspend(() => S.Struct({ QueryId: S.String })).annotate({
        identifier: "StartQueryPlanningResponse",
      });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TransactionType: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/StartTransaction" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StartTransactionRequest" });
    case 1:
      return S.suspend(() => S.Struct({ TransactionId: S.optional(S.String) })).annotate({
        identifier: "StartTransactionResponse",
      });
  }
}
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TableData: __S(416, __c26, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/UpdateDataCellsFilter" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateDataCellsFilterRequest" });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          ShareRecipients: S.optional(__S(448, __c28, 0)),
          ServiceIntegrations: S.optional(__S(469, __c29, 5)),
          ApplicationStatus: S.optional(S.String),
          ExternalFiltering: S.optional(__S(464, __c29, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/UpdateLakeFormationIdentityCenterConfiguration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateLakeFormationIdentityCenterConfigurationRequest" });
  }
}
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          TagKey: S.String,
          TagValuesToDelete: S.optional(__S(32, __c2, 0)),
          TagValuesToAdd: S.optional(__S(32, __c2, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/UpdateLFTag" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateLFTagRequest" });
  }
}
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Description: S.optional(S.String),
          CatalogId: S.optional(S.String),
          Expression: __S(65, __c4, 1),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/UpdateLFTagExpression" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateLFTagExpressionRequest" });
  }
}
function __c98(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RoleArn: S.String,
          ResourceArn: S.String,
          WithFederation: S.optional(S.Boolean),
          HybridAccessEnabled: S.optional(S.Boolean),
          ExpectedResourceOwnerAccount: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/UpdateResource" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateResourceRequest" });
  }
}
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.String, FilterExpression: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/UpdateRLSPolicy" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateRLSPolicyRequest" });
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Uri: S.String,
          ETag: S.String,
          Size: S.Number,
          PartitionValues: S.optional(__S(32, __c2, 0)),
        }),
      ).annotate({ identifier: "AddObjectInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Uri: S.String,
          ETag: S.optional(S.String),
          PartitionValues: S.optional(__S(32, __c2, 0)),
        }),
      ).annotate({ identifier: "DeleteObjectInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          AddObject: S.optional(__S(1600, __c100, 0)),
          DeleteObject: S.optional(__S(1601, __c100, 1)),
        }),
      ).annotate({ identifier: "WriteOperation" });
    case 3:
      return S.Array(__S(1602, __c100, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          DatabaseName: S.String,
          TableName: S.String,
          TransactionId: S.optional(S.String),
          WriteOperations: __S(1603, __c100, 3),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/UpdateTableObjects" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateTableObjectsRequest" });
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ __S(848, __c53, 0).pipe(S.optional));
    case 1:
      return S.suspend(() =>
        S.Struct({
          CatalogId: S.optional(S.String),
          DatabaseName: S.String,
          TableName: S.String,
          StorageOptimizerConfig: __S(1616, __c101, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/UpdateTableStorageOptimizer" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateTableStorageOptimizerRequest" });
    case 2:
      return S.suspend(() => S.Struct({ Result: S.optional(S.String) })).annotate({
        identifier: "UpdateTableStorageOptimizerResponse",
      });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
