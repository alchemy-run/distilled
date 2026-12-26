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
  sdkId: "MPA",
  serviceShapeName: "AWSFluffyCoreService",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "mpa" });
const ver = /*@__PURE__*/ T.ServiceVersion("2022-07-26");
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
              `https://mpa-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return e(`https://mpa.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`);
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://mpa.{R}.api.aws","properties":{},"headers":{}}',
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
  prefix: "MPA",
  service: "MPA",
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
export class InvalidParameterException
  extends /*@__PURE__*/ S.TaggedError<InvalidParameterException>()(
    "InvalidParameterException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withNotFoundError) {}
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
    /*@__PURE__*/ T.HttpError(429),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class TooManyTagsException
  extends /*@__PURE__*/ S.TaggedError<TooManyTagsException>()(
    "TooManyTagsException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      ResourceName: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type SessionArn = string;
export interface CancelSessionRequest {
  SessionArn: string;
}
export interface CancelSessionResponse {}
export type Token = string;
export interface MofNApprovalStrategy {
  MinApprovalsRequired: number;
}
export type ApprovalStrategy = { MofN: MofNApprovalStrategy };
export type IdentityId = string;
export interface ApprovalTeamRequestApprover {
  PrimaryIdentityId: string;
  PrimaryIdentitySourceArn: string;
}
export type ApprovalTeamRequestApprovers = ApprovalTeamRequestApprover[];
export type Description = redacted.Redacted<string>;
export type QualifiedPolicyArn = string;
export interface PolicyReference {
  PolicyArn: string;
}
export type PoliciesReferences = PolicyReference[];
export type ApprovalTeamName = string;
export type TagKey = redacted.Redacted<string>;
export type TagValue = redacted.Redacted<string>;
export type Tags = { [key: string]: redacted.Redacted<string> | undefined };
export interface CreateApprovalTeamRequest {
  ClientToken?: string | undefined;
  ApprovalStrategy: ApprovalStrategy;
  Approvers: ApprovalTeamRequestApprover[];
  Description: redacted.Redacted<string>;
  Policies: PolicyReference[];
  Name: string;
  Tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export type IsoTimestamp = Date;
export type ApprovalTeamArn = string;
export interface CreateApprovalTeamResponse {
  CreationTime?: Date | undefined;
  Arn?: string | undefined;
  Name?: string | undefined;
  VersionId?: string | undefined;
}
export type IdcInstanceArn = string;
export interface IamIdentityCenter {
  InstanceArn: string;
  Region: string;
}
export interface IdentitySourceParameters {
  IamIdentityCenter?: IamIdentityCenter | undefined;
}
export interface CreateIdentitySourceRequest {
  IdentitySourceParameters: IdentitySourceParameters;
  ClientToken?: string | undefined;
  Tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export type IdentitySourceType = "IAM_IDENTITY_CENTER" | (string & {});
export interface CreateIdentitySourceResponse {
  IdentitySourceType?: IdentitySourceType | undefined;
  IdentitySourceArn?: string | undefined;
  CreationTime?: Date | undefined;
}
export interface DeleteIdentitySourceRequest {
  IdentitySourceArn: string;
}
export interface DeleteIdentitySourceResponse {}
export interface DeleteInactiveApprovalTeamVersionRequest {
  Arn: string;
  VersionId: string;
}
export interface DeleteInactiveApprovalTeamVersionResponse {}
export interface GetApprovalTeamRequest {
  Arn: string;
}
export type ApprovalStrategyResponse = { MofN: MofNApprovalStrategy };
export type ParticipantId = string;
export type IdentityStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "INVALID" | (string & {});
export type ApproverLastActivity =
  | "VOTED"
  | "BASELINED"
  | "RESPONDED_TO_INVITATION"
  | (string & {});
export type MfaType = "EMAIL_OTP" | (string & {});
export type MfaSyncStatus = "IN_SYNC" | "OUT_OF_SYNC" | (string & {});
export interface MfaMethod {
  Type: MfaType;
  SyncStatus: MfaSyncStatus;
}
export type MfaMethods = MfaMethod[];
export interface GetApprovalTeamResponseApprover {
  ApproverId?: string | undefined;
  ResponseTime?: Date | undefined;
  PrimaryIdentityId?: string | undefined;
  PrimaryIdentitySourceArn?: string | undefined;
  PrimaryIdentityStatus?: IdentityStatus | undefined;
  LastActivity?: ApproverLastActivity | undefined;
  LastActivityTime?: Date | undefined;
  PendingBaselineSessionArn?: string | undefined;
  MfaMethods?: MfaMethod[] | undefined;
}
export type GetApprovalTeamResponseApprovers = GetApprovalTeamResponseApprover[];
export type ApprovalTeamStatus = "ACTIVE" | "INACTIVE" | "DELETING" | "PENDING" | (string & {});
export type ApprovalTeamStatusCode =
  | "VALIDATING"
  | "PENDING_ACTIVATION"
  | "FAILED_VALIDATION"
  | "FAILED_ACTIVATION"
  | "UPDATE_PENDING_APPROVAL"
  | "UPDATE_PENDING_ACTIVATION"
  | "UPDATE_FAILED_APPROVAL"
  | "UPDATE_FAILED_ACTIVATION"
  | "UPDATE_FAILED_VALIDATION"
  | "DELETE_PENDING_LOCKING"
  | "DELETE_PENDING_APPROVAL"
  | "DELETE_FAILED_APPROVAL"
  | "DELETE_FAILED_VALIDATION"
  | (string & {});
export type Message = string;
export interface PendingUpdate {
  VersionId?: string | undefined;
  Description?: string | undefined;
  ApprovalStrategy?: ApprovalStrategyResponse | undefined;
  NumberOfApprovers?: number | undefined;
  Status?: ApprovalTeamStatus | undefined;
  StatusCode?: ApprovalTeamStatusCode | undefined;
  StatusMessage?: string | undefined;
  Approvers?: GetApprovalTeamResponseApprover[] | undefined;
  UpdateInitiationTime?: Date | undefined;
}
export interface DeletionFailureDetail {
  ServiceName?: string | undefined;
}
export type DeletionFailureDetailsList = DeletionFailureDetail[];
export interface GetApprovalTeamResponse {
  CreationTime?: Date | undefined;
  ApprovalStrategy?: ApprovalStrategyResponse | undefined;
  NumberOfApprovers?: number | undefined;
  Approvers?: GetApprovalTeamResponseApprover[] | undefined;
  Arn?: string | undefined;
  Description?: redacted.Redacted<string> | undefined;
  Name?: string | undefined;
  Status?: ApprovalTeamStatus | undefined;
  StatusCode?: ApprovalTeamStatusCode | undefined;
  StatusMessage?: string | undefined;
  UpdateSessionArn?: string | undefined;
  VersionId?: string | undefined;
  Policies?: PolicyReference[] | undefined;
  LastUpdateTime?: Date | undefined;
  PendingUpdate?: PendingUpdate | undefined;
  DeletionFailureDetails?: DeletionFailureDetail[] | undefined;
}
export interface GetIdentitySourceRequest {
  IdentitySourceArn: string;
}
export interface IamIdentityCenterForGet {
  InstanceArn?: string | undefined;
  ApprovalPortalUrl?: string | undefined;
  Region?: string | undefined;
}
export type IdentitySourceParametersForGet = { IamIdentityCenter: IamIdentityCenterForGet };
export type IdentitySourceStatus = "CREATING" | "ACTIVE" | "DELETING" | "ERROR" | (string & {});
export type IdentitySourceStatusCode =
  | "ACCESS_DENIED"
  | "DELETION_FAILED"
  | "IDC_INSTANCE_NOT_FOUND"
  | "IDC_INSTANCE_NOT_VALID"
  | (string & {});
export interface GetIdentitySourceResponse {
  IdentitySourceType?: IdentitySourceType | undefined;
  IdentitySourceParameters?: IdentitySourceParametersForGet | undefined;
  IdentitySourceArn?: string | undefined;
  CreationTime?: Date | undefined;
  Status?: IdentitySourceStatus | undefined;
  StatusCode?: IdentitySourceStatusCode | undefined;
  StatusMessage?: string | undefined;
}
export interface GetPolicyVersionRequest {
  PolicyVersionArn: string;
}
export type UnqualifiedPolicyArn = string;
export type PolicyVersionId = number;
export type PolicyType = "AWS_MANAGED" | "AWS_RAM" | (string & {});
export type PolicyName = string;
export type PolicyStatus = "ATTACHABLE" | "DEPRECATED" | (string & {});
export type PolicyDocument = redacted.Redacted<string>;
export interface PolicyVersion {
  Arn: string;
  PolicyArn: string;
  VersionId: number;
  PolicyType: PolicyType;
  IsDefault: boolean;
  Name: string;
  Status: PolicyStatus;
  CreationTime: Date;
  LastUpdatedTime: Date;
  Document: redacted.Redacted<string>;
}
export interface GetPolicyVersionResponse {
  PolicyVersion: PolicyVersion;
}
export interface GetResourcePolicyRequest {
  ResourceArn: string;
  PolicyName: string;
  PolicyType: PolicyType;
}
export interface GetResourcePolicyResponse {
  ResourceArn: string;
  PolicyType: PolicyType;
  PolicyVersionArn?: string | undefined;
  PolicyName: string;
  PolicyDocument: redacted.Redacted<string>;
}
export interface GetSessionRequest {
  SessionArn: string;
}
export type SessionKey = redacted.Redacted<string>;
export type SessionValue = redacted.Redacted<string>;
export type SessionMetadata = { [key: string]: redacted.Redacted<string> | undefined };
export type SessionStatus =
  | "PENDING"
  | "CANCELLED"
  | "APPROVED"
  | "FAILED"
  | "CREATING"
  | (string & {});
export type SessionStatusCode =
  | "REJECTED"
  | "EXPIRED"
  | "CONFIGURATION_CHANGED"
  | "ALL_APPROVERS_IN_SESSION"
  | (string & {});
export type SessionExecutionStatus = "EXECUTED" | "FAILED" | "PENDING" | (string & {});
export type ActionName = string;
export type ServicePrincipal = string;
export type AccountId = string;
export type Region = string;
export type RequesterComment = redacted.Redacted<string>;
export type ActionCompletionStrategy = "AUTO_COMPLETION_UPON_APPROVAL" | (string & {});
export type SessionResponse = "APPROVED" | "REJECTED" | "NO_RESPONSE" | (string & {});
export interface GetSessionResponseApproverResponse {
  ApproverId?: string | undefined;
  IdentitySourceArn?: string | undefined;
  IdentityId?: string | undefined;
  Response?: SessionResponse | undefined;
  ResponseTime?: Date | undefined;
}
export type GetSessionResponseApproverResponses = GetSessionResponseApproverResponse[];
export type AdditionalSecurityRequirement = "APPROVER_VERIFICATION_REQUIRED" | (string & {});
export type AdditionalSecurityRequirements = AdditionalSecurityRequirement[];
export interface GetSessionResponse {
  SessionArn?: string | undefined;
  ApprovalTeamArn?: string | undefined;
  ApprovalTeamName?: string | undefined;
  ProtectedResourceArn?: string | undefined;
  ApprovalStrategy?: ApprovalStrategyResponse | undefined;
  NumberOfApprovers?: number | undefined;
  InitiationTime?: Date | undefined;
  ExpirationTime?: Date | undefined;
  CompletionTime?: Date | undefined;
  Description?: redacted.Redacted<string> | undefined;
  Metadata?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  Status?: SessionStatus | undefined;
  StatusCode?: SessionStatusCode | undefined;
  StatusMessage?: string | undefined;
  ExecutionStatus?: SessionExecutionStatus | undefined;
  ActionName?: string | undefined;
  RequesterServicePrincipal?: string | undefined;
  RequesterPrincipalArn?: string | undefined;
  RequesterAccountId?: string | undefined;
  RequesterRegion?: string | undefined;
  RequesterComment?: redacted.Redacted<string> | undefined;
  ActionCompletionStrategy?: ActionCompletionStrategy | undefined;
  ApproverResponses?: GetSessionResponseApproverResponse[] | undefined;
  AdditionalSecurityRequirements?: AdditionalSecurityRequirement[] | undefined;
}
export type MaxResults = number;
export interface ListApprovalTeamsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ListApprovalTeamsResponseApprovalTeam {
  CreationTime?: Date | undefined;
  ApprovalStrategy?: ApprovalStrategyResponse | undefined;
  NumberOfApprovers?: number | undefined;
  Arn?: string | undefined;
  Name?: string | undefined;
  Description?: redacted.Redacted<string> | undefined;
  Status?: ApprovalTeamStatus | undefined;
  StatusCode?: ApprovalTeamStatusCode | undefined;
  StatusMessage?: string | undefined;
}
export type ListApprovalTeamsResponseApprovalTeams = ListApprovalTeamsResponseApprovalTeam[];
export interface ListApprovalTeamsResponse {
  NextToken?: string | undefined;
  ApprovalTeams?: ListApprovalTeamsResponseApprovalTeam[] | undefined;
}
export interface ListIdentitySourcesRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface IamIdentityCenterForList {
  InstanceArn?: string | undefined;
  ApprovalPortalUrl?: string | undefined;
  Region?: string | undefined;
}
export type IdentitySourceParametersForList = { IamIdentityCenter: IamIdentityCenterForList };
export interface IdentitySourceForList {
  IdentitySourceType?: IdentitySourceType | undefined;
  IdentitySourceParameters?: IdentitySourceParametersForList | undefined;
  IdentitySourceArn?: string | undefined;
  CreationTime?: Date | undefined;
  Status?: IdentitySourceStatus | undefined;
  StatusCode?: IdentitySourceStatusCode | undefined;
  StatusMessage?: string | undefined;
}
export type IdentitySources = IdentitySourceForList[];
export interface ListIdentitySourcesResponse {
  NextToken?: string | undefined;
  IdentitySources?: IdentitySourceForList[] | undefined;
}
export interface ListPoliciesRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface Policy {
  Arn: string;
  DefaultVersion: number;
  PolicyType: PolicyType;
  Name: string;
}
export type Policies = Policy[];
export interface ListPoliciesResponse {
  NextToken?: string | undefined;
  Policies?: Policy[] | undefined;
}
export interface ListPolicyVersionsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  PolicyArn: string;
}
export interface PolicyVersionSummary {
  Arn: string;
  PolicyArn: string;
  VersionId: number;
  PolicyType: PolicyType;
  IsDefault: boolean;
  Name: string;
  Status: PolicyStatus;
  CreationTime: Date;
  LastUpdatedTime: Date;
}
export type PolicyVersions = PolicyVersionSummary[];
export interface ListPolicyVersionsResponse {
  NextToken?: string | undefined;
  PolicyVersions?: PolicyVersionSummary[] | undefined;
}
export interface ListResourcePoliciesRequest {
  ResourceArn: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ListResourcePoliciesResponseResourcePolicy {
  PolicyArn?: string | undefined;
  PolicyType?: PolicyType | undefined;
  PolicyName?: string | undefined;
}
export type ListResourcePoliciesResponseResourcePolicies =
  ListResourcePoliciesResponseResourcePolicy[];
export interface ListResourcePoliciesResponse {
  NextToken?: string | undefined;
  ResourcePolicies?: ListResourcePoliciesResponseResourcePolicy[] | undefined;
}
export type FilterField =
  | "ActionName"
  | "ApprovalTeamName"
  | "VotingTime"
  | "Vote"
  | "SessionStatus"
  | "InitiationTime"
  | (string & {});
export type Operator =
  | "EQ"
  | "NE"
  | "GT"
  | "LT"
  | "GTE"
  | "LTE"
  | "CONTAINS"
  | "NOT_CONTAINS"
  | "BETWEEN"
  | (string & {});
export interface Filter {
  FieldName?: FilterField | undefined;
  Operator?: Operator | undefined;
  Value?: string | undefined;
}
export type Filters = Filter[];
export interface ListSessionsRequest {
  ApprovalTeamArn: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  Filters?: Filter[] | undefined;
}
export interface ListSessionsResponseSession {
  SessionArn?: string | undefined;
  ApprovalTeamName?: string | undefined;
  ApprovalTeamArn?: string | undefined;
  InitiationTime?: Date | undefined;
  ExpirationTime?: Date | undefined;
  CompletionTime?: Date | undefined;
  Description?: redacted.Redacted<string> | undefined;
  ActionName?: string | undefined;
  ProtectedResourceArn?: string | undefined;
  RequesterServicePrincipal?: string | undefined;
  RequesterPrincipalArn?: string | undefined;
  RequesterRegion?: string | undefined;
  RequesterAccountId?: string | undefined;
  Status?: SessionStatus | undefined;
  StatusCode?: SessionStatusCode | undefined;
  StatusMessage?: string | undefined;
  ActionCompletionStrategy?: ActionCompletionStrategy | undefined;
  AdditionalSecurityRequirements?: AdditionalSecurityRequirement[] | undefined;
}
export type ListSessionsResponseSessions = ListSessionsResponseSession[];
export interface ListSessionsResponse {
  NextToken?: string | undefined;
  Sessions?: ListSessionsResponseSession[] | undefined;
}
export interface ListTagsForResourceRequest {
  ResourceArn: string;
}
export interface ListTagsForResourceResponse {
  Tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export interface StartActiveApprovalTeamDeletionRequest {
  PendingWindowDays?: number | undefined;
  Arn: string;
}
export interface StartActiveApprovalTeamDeletionResponse {
  DeletionCompletionTime?: Date | undefined;
  DeletionStartTime?: Date | undefined;
}
export type StartApprovalTeamBaselineApproverIds = string[];
export interface StartApprovalTeamBaselineRequest {
  Arn: string;
  ApproverIds?: string[] | undefined;
}
export interface StartApprovalTeamBaselineResponse {
  BaselineSessionArn?: string | undefined;
}
export interface TagResourceRequest {
  ResourceArn: string;
  Tags: { [key: string]: redacted.Redacted<string> | undefined };
}
export interface TagResourceResponse {}
export type TagKeyList = redacted.Redacted<string>[];
export interface UntagResourceRequest {
  ResourceArn: string;
  TagKeys: redacted.Redacted<string>[];
}
export interface UntagResourceResponse {}
export type UpdateAction = "SYNCHRONIZE_MFA_DEVICES" | (string & {});
export type UpdateActions = UpdateAction[];
export interface UpdateApprovalTeamRequest {
  ApprovalStrategy?: ApprovalStrategy | undefined;
  Approvers?: ApprovalTeamRequestApprover[] | undefined;
  Description?: redacted.Redacted<string> | undefined;
  Arn: string;
  UpdateActions?: UpdateAction[] | undefined;
}
export interface UpdateApprovalTeamResponse {
  VersionId?: string | undefined;
}
export type CancelSessionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Cancels an approval session. For more information, see Session in the *Multi-party approval User Guide*.
 */
export const cancelSession: API.OperationMethod<
  CancelSessionRequest & RegionInput,
  CancelSessionResponse,
  CancelSessionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(432, __c27, 0) as any as S.Schema<CancelSessionRequest>,
  output: __S(448, __c28, 0) as any as S.Schema<CancelSessionResponse>,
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
  operationName: "CancelSession",
  telemetry: TELEMETRY,
  span: "CancelSession",
}));

export type CreateApprovalTeamError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new approval team. For more information, see Approval team in the *Multi-party approval User Guide*.
 */
export const createApprovalTeam: API.OperationMethod<
  CreateApprovalTeamRequest & RegionInput,
  CreateApprovalTeamResponse,
  CreateApprovalTeamError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<CreateApprovalTeamRequest>,
  output: __S(1, __c0, 1) as any as S.Schema<CreateApprovalTeamResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateApprovalTeam",
  telemetry: TELEMETRY,
  span: "CreateApprovalTeam",
}));

export type CreateIdentitySourceError =
  | AccessDeniedException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new identity source. For more information, see Identity Source in the *Multi-party approval User Guide*.
 */
export const createIdentitySource: API.OperationMethod<
  CreateIdentitySourceRequest & RegionInput,
  CreateIdentitySourceResponse,
  CreateIdentitySourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(82, __c5, 2) as any as S.Schema<CreateIdentitySourceRequest>,
  output: __S(83, __c5, 3) as any as S.Schema<CreateIdentitySourceResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateIdentitySource",
  telemetry: TELEMETRY,
  span: "CreateIdentitySource",
}));

export type DeleteIdentitySourceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an identity source. For more information, see Identity Source in the *Multi-party approval User Guide*.
 */
export const deleteIdentitySource: API.OperationMethod<
  DeleteIdentitySourceRequest & RegionInput,
  DeleteIdentitySourceResponse,
  DeleteIdentitySourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c6, 0) as any as S.Schema<DeleteIdentitySourceRequest>,
  output: __S(448, __c28, 0) as any as S.Schema<DeleteIdentitySourceResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteIdentitySource",
  telemetry: TELEMETRY,
  span: "DeleteIdentitySource",
}));

export type DeleteInactiveApprovalTeamVersionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an inactive approval team. For more information, see Team health in the *Multi-party approval User Guide*.
 *
 * You can also use this operation to delete a team draft. For more information, see Interacting with drafts in the *Multi-party approval User Guide*.
 */
export const deleteInactiveApprovalTeamVersion: API.OperationMethod<
  DeleteInactiveApprovalTeamVersionRequest & RegionInput,
  DeleteInactiveApprovalTeamVersionResponse,
  DeleteInactiveApprovalTeamVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(112, __c7, 0) as any as S.Schema<DeleteInactiveApprovalTeamVersionRequest>,
  output: __S(448, __c28, 0) as any as S.Schema<DeleteInactiveApprovalTeamVersionResponse>,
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
  operationName: "DeleteInactiveApprovalTeamVersion",
  telemetry: TELEMETRY,
  span: "DeleteInactiveApprovalTeamVersion",
}));

export type GetApprovalTeamError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns details for an approval team.
 */
export const getApprovalTeam: API.OperationMethod<
  GetApprovalTeamRequest & RegionInput,
  GetApprovalTeamResponse,
  GetApprovalTeamError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c8, 0) as any as S.Schema<GetApprovalTeamRequest>,
  output: __S(136, __c8, 8) as any as S.Schema<GetApprovalTeamResponse>,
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
  operationName: "GetApprovalTeam",
  telemetry: TELEMETRY,
  span: "GetApprovalTeam",
}));

export type GetIdentitySourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns details for an identity source. For more information, see Identity Source in the *Multi-party approval User Guide*.
 */
export const getIdentitySource: API.OperationMethod<
  GetIdentitySourceRequest & RegionInput,
  GetIdentitySourceResponse,
  GetIdentitySourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(144, __c9, 0) as any as S.Schema<GetIdentitySourceRequest>,
  output: __S(162, __c10, 2) as any as S.Schema<GetIdentitySourceResponse>,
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
  operationName: "GetIdentitySource",
  telemetry: TELEMETRY,
  span: "GetIdentitySource",
}));

export type GetPolicyVersionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns details for the version of a policy. Policies define the permissions for team resources.
 */
export const getPolicyVersion: API.OperationMethod<
  GetPolicyVersionRequest & RegionInput,
  GetPolicyVersionResponse,
  GetPolicyVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(176, __c11, 0) as any as S.Schema<GetPolicyVersionRequest>,
  output: __S(178, __c11, 2) as any as S.Schema<GetPolicyVersionResponse>,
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
  operationName: "GetPolicyVersion",
  telemetry: TELEMETRY,
  span: "GetPolicyVersion",
}));

export type GetResourcePolicyError =
  | AccessDeniedException
  | InvalidParameterException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns details about a policy for a resource.
 */
export const getResourcePolicy: API.OperationMethod<
  GetResourcePolicyRequest & RegionInput,
  GetResourcePolicyResponse,
  GetResourcePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c12, 0) as any as S.Schema<GetResourcePolicyRequest>,
  output: __S(193, __c12, 1) as any as S.Schema<GetResourcePolicyResponse>,
  errors: [
    AccessDeniedException,
    InvalidParameterException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetResourcePolicy",
  telemetry: TELEMETRY,
  span: "GetResourcePolicy",
}));

export type GetSessionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns details for an approval session. For more information, see Session in the *Multi-party approval User Guide*.
 */
export const getSession: API.OperationMethod<
  GetSessionRequest & RegionInput,
  GetSessionResponse,
  GetSessionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(208, __c13, 0) as any as S.Schema<GetSessionRequest>,
  output: __S(211, __c13, 3) as any as S.Schema<GetSessionResponse>,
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
  operationName: "GetSession",
  telemetry: TELEMETRY,
  span: "GetSession",
}));

export type ListApprovalTeamsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of approval teams.
 */
export const listApprovalTeams: API.PaginatedOperationMethod<
  ListApprovalTeamsRequest & RegionInput,
  ListApprovalTeamsResponse,
  ListApprovalTeamsError,
  Credentials | HttpClient.HttpClient,
  ListApprovalTeamsResponseApprovalTeam
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(240, __c15, 0) as any as S.Schema<ListApprovalTeamsRequest>,
  output: __S(243, __c15, 3) as any as S.Schema<ListApprovalTeamsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListApprovalTeams",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ApprovalTeams",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListApprovalTeams",
})) as any;

export type ListIdentitySourcesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of identity sources. For more information, see Identity Source in the *Multi-party approval User Guide*.
 */
export const listIdentitySources: API.PaginatedOperationMethod<
  ListIdentitySourcesRequest & RegionInput,
  ListIdentitySourcesResponse,
  ListIdentitySourcesError,
  Credentials | HttpClient.HttpClient,
  IdentitySourceForList
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(256, __c16, 0) as any as S.Schema<ListIdentitySourcesRequest>,
  output: __S(258, __c16, 2) as any as S.Schema<ListIdentitySourcesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListIdentitySources",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "IdentitySources",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListIdentitySources",
})) as any;

export type ListPoliciesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of policies. Policies define the permissions for team resources.
 */
export const listPolicies: API.PaginatedOperationMethod<
  ListPoliciesRequest & RegionInput,
  ListPoliciesResponse,
  ListPoliciesError,
  Credentials | HttpClient.HttpClient,
  Policy
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(272, __c17, 0) as any as S.Schema<ListPoliciesRequest>,
  output: __S(275, __c17, 3) as any as S.Schema<ListPoliciesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPolicies",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Policies",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPolicies",
})) as any;

export type ListPolicyVersionsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the versions for policies. Policies define the permissions for team resources.
 */
export const listPolicyVersions: API.PaginatedOperationMethod<
  ListPolicyVersionsRequest & RegionInput,
  ListPolicyVersionsResponse,
  ListPolicyVersionsError,
  Credentials | HttpClient.HttpClient,
  PolicyVersionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(288, __c18, 0) as any as S.Schema<ListPolicyVersionsRequest>,
  output: __S(291, __c18, 3) as any as S.Schema<ListPolicyVersionsResponse>,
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
  operationName: "ListPolicyVersions",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "PolicyVersions",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPolicyVersions",
})) as any;

export type ListResourcePoliciesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of policies for a resource.
 */
export const listResourcePolicies: API.PaginatedOperationMethod<
  ListResourcePoliciesRequest & RegionInput,
  ListResourcePoliciesResponse,
  ListResourcePoliciesError,
  Credentials | HttpClient.HttpClient,
  ListResourcePoliciesResponseResourcePolicy
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(304, __c19, 0) as any as S.Schema<ListResourcePoliciesRequest>,
  output: __S(307, __c19, 3) as any as S.Schema<ListResourcePoliciesResponse>,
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
  operationName: "ListResourcePolicies",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ResourcePolicies",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResourcePolicies",
})) as any;

export type ListSessionsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of approval sessions. For more information, see Session in the *Multi-party approval User Guide*.
 */
export const listSessions: API.PaginatedOperationMethod<
  ListSessionsRequest & RegionInput,
  ListSessionsResponse,
  ListSessionsError,
  Credentials | HttpClient.HttpClient,
  ListSessionsResponseSession
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(322, __c20, 2) as any as S.Schema<ListSessionsRequest>,
  output: __S(325, __c20, 5) as any as S.Schema<ListSessionsResponse>,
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
  operationName: "ListSessions",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Sessions",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSessions",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the tags for a resource.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(336, __c21, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(337, __c21, 1) as any as S.Schema<ListTagsForResourceResponse>,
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
  operationName: "ListTagsForResource",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type StartActiveApprovalTeamDeletionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts the deletion process for an active approval team.
 *
 * **Deletions require team approval**
 *
 * Requests to delete an active team must be approved by the team.
 */
export const startActiveApprovalTeamDeletion: API.OperationMethod<
  StartActiveApprovalTeamDeletionRequest & RegionInput,
  StartActiveApprovalTeamDeletionResponse,
  StartActiveApprovalTeamDeletionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c22, 0) as any as S.Schema<StartActiveApprovalTeamDeletionRequest>,
  output: __S(353, __c22, 1) as any as S.Schema<StartActiveApprovalTeamDeletionResponse>,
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
  operationName: "StartActiveApprovalTeamDeletion",
  telemetry: TELEMETRY,
  span: "StartActiveApprovalTeamDeletion",
}));

export type StartApprovalTeamBaselineError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts a baseline session for specified approvers on an `ACTIVE` approval team.
 */
export const startApprovalTeamBaseline: API.OperationMethod<
  StartApprovalTeamBaselineRequest & RegionInput,
  StartApprovalTeamBaselineResponse,
  StartApprovalTeamBaselineError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(369, __c23, 1) as any as S.Schema<StartApprovalTeamBaselineRequest>,
  output: __S(370, __c23, 2) as any as S.Schema<StartApprovalTeamBaselineResponse>,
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
  operationName: "StartApprovalTeamBaseline",
  telemetry: TELEMETRY,
  span: "StartApprovalTeamBaseline",
}));

export type TagResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | TooManyTagsException
  | ValidationException
  | CommonErrors;
/**
 * Creates or updates a resource tag. Each tag is a label consisting of a user-defined key and value. Tags can help you manage, identify, organize, search for, and filter resources.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(384, __c24, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(448, __c28, 0) as any as S.Schema<TagResourceResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    TooManyTagsException,
    ValidationException,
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
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes a resource tag. Each tag is a label consisting of a user-defined key and value. Tags can help you manage, identify, organize, search for, and filter resources.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(401, __c25, 1) as any as S.Schema<UntagResourceRequest>,
  output: __S(448, __c28, 0) as any as S.Schema<UntagResourceResponse>,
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
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateApprovalTeamError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an approval team. You can request to update the team description, approval threshold, and approvers in the team.
 *
 * **Updates require team approval**
 *
 * Updates to an active team must be approved by the team.
 */
export const updateApprovalTeam: API.OperationMethod<
  UpdateApprovalTeamRequest & RegionInput,
  UpdateApprovalTeamResponse,
  UpdateApprovalTeamError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c26, 0) as any as S.Schema<UpdateApprovalTeamRequest>,
  output: __S(417, __c26, 1) as any as S.Schema<UpdateApprovalTeamResponse>,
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
  operationName: "UpdateApprovalTeam",
  telemetry: TELEMETRY,
  span: "UpdateApprovalTeam",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          ApprovalStrategy: __S(49, __c3, 1),
          Approvers: __S(65, __c4, 1),
          Description: SensitiveString,
          Policies: __S(33, __c2, 1),
          Name: S.String,
          Tags: S.optional(__S(16, __c1, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/approval-teams" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateApprovalTeamRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CreationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Arn: S.optional(S.String),
          Name: S.optional(S.String),
          VersionId: S.optional(S.String),
        }),
      ).annotate({ identifier: "CreateApprovalTeamResponse" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ SensitiveString.pipe(S.optional));
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ PolicyArn: S.String })).annotate({
        identifier: "PolicyReference",
      });
    case 1:
      return S.Array(__S(32, __c2, 0));
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ MinApprovalsRequired: S.Number })).annotate({
        identifier: "MofNApprovalStrategy",
      });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ MofN: __S(48, __c3, 0) })]);
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PrimaryIdentityId: S.String, PrimaryIdentitySourceArn: S.String }),
      ).annotate({ identifier: "ApprovalTeamRequestApprover" });
    case 1:
      return S.Array(__S(64, __c4, 0));
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ InstanceArn: S.String, Region: S.String })).annotate({
        identifier: "IamIdentityCenter",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({ IamIdentityCenter: S.optional(__S(80, __c5, 0)) }),
      ).annotate({ identifier: "IdentitySourceParameters" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          IdentitySourceParameters: __S(81, __c5, 1),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          Tags: S.optional(__S(16, __c1, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/identity-sources" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateIdentitySourceRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          IdentitySourceType: S.optional(S.String),
          IdentitySourceArn: S.optional(S.String),
          CreationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "CreateIdentitySourceResponse" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ IdentitySourceArn: S.String.pipe(T.HttpLabel("IdentitySourceArn")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/identity-sources/{IdentitySourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteIdentitySourceRequest" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Arn: S.String.pipe(T.HttpLabel("Arn")),
          VersionId: S.String.pipe(T.HttpLabel("VersionId")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/approval-teams/{Arn}/{VersionId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteInactiveApprovalTeamVersionRequest" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Arn: S.String.pipe(T.HttpLabel("Arn")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/approval-teams/{Arn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetApprovalTeamRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Type: S.String, SyncStatus: S.String })).annotate({
        identifier: "MfaMethod",
      });
    case 2:
      return S.Array(__S(129, __c8, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          ApproverId: S.optional(S.String),
          ResponseTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          PrimaryIdentityId: S.optional(S.String),
          PrimaryIdentitySourceArn: S.optional(S.String),
          PrimaryIdentityStatus: S.optional(S.String),
          LastActivity: S.optional(S.String),
          LastActivityTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          PendingBaselineSessionArn: S.optional(S.String),
          MfaMethods: S.optional(__S(130, __c8, 2)),
        }),
      ).annotate({ identifier: "GetApprovalTeamResponseApprover" });
    case 4:
      return S.Array(__S(131, __c8, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          VersionId: S.optional(S.String),
          Description: S.optional(S.String),
          ApprovalStrategy: S.optional(__S(49, __c3, 1)),
          NumberOfApprovers: S.optional(S.Number),
          Status: S.optional(S.String),
          StatusCode: S.optional(S.String),
          StatusMessage: S.optional(S.String),
          Approvers: S.optional(__S(132, __c8, 4)),
          UpdateInitiationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "PendingUpdate" });
    case 6:
      return S.suspend(() => S.Struct({ ServiceName: S.optional(S.String) })).annotate({
        identifier: "DeletionFailureDetail",
      });
    case 7:
      return S.Array(__S(134, __c8, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          CreationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ApprovalStrategy: S.optional(__S(49, __c3, 1)),
          NumberOfApprovers: S.optional(S.Number),
          Approvers: S.optional(__S(132, __c8, 4)),
          Arn: S.optional(S.String),
          Description: S.optional(SensitiveString),
          Name: S.optional(S.String),
          Status: S.optional(S.String),
          StatusCode: S.optional(S.String),
          StatusMessage: S.optional(S.String),
          UpdateSessionArn: S.optional(S.String),
          VersionId: S.optional(S.String),
          Policies: S.optional(__S(33, __c2, 1)),
          LastUpdateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          PendingUpdate: S.optional(__S(133, __c8, 5)),
          DeletionFailureDetails: S.optional(__S(135, __c8, 7)),
        }),
      ).annotate({ identifier: "GetApprovalTeamResponse" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ IdentitySourceArn: S.String.pipe(T.HttpLabel("IdentitySourceArn")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/identity-sources/{IdentitySourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetIdentitySourceRequest" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          InstanceArn: S.optional(S.String),
          ApprovalPortalUrl: S.optional(S.String),
          Region: S.optional(S.String),
        }),
      ).annotate({ identifier: "IamIdentityCenterForGet" });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ IamIdentityCenter: __S(160, __c10, 0) })]);
    case 2:
      return S.suspend(() =>
        S.Struct({
          IdentitySourceType: S.optional(S.String),
          IdentitySourceParameters: S.optional(__S(161, __c10, 1)),
          IdentitySourceArn: S.optional(S.String),
          CreationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Status: S.optional(S.String),
          StatusCode: S.optional(S.String),
          StatusMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetIdentitySourceResponse" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PolicyVersionArn: S.String.pipe(T.HttpLabel("PolicyVersionArn")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/policy-versions/{PolicyVersionArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPolicyVersionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Arn: S.String,
          PolicyArn: S.String,
          VersionId: S.Number,
          PolicyType: S.String,
          IsDefault: S.Boolean,
          Name: S.String,
          Status: S.String,
          CreationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          LastUpdatedTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          Document: SensitiveString,
        }),
      ).annotate({ identifier: "PolicyVersion" });
    case 2:
      return S.suspend(() => S.Struct({ PolicyVersion: __S(177, __c11, 1) })).annotate({
        identifier: "GetPolicyVersionResponse",
      });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String, PolicyName: S.String, PolicyType: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetResourcePolicy" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetResourcePolicyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.String,
          PolicyType: S.String,
          PolicyVersionArn: S.optional(S.String),
          PolicyName: S.String,
          PolicyDocument: SensitiveString,
        }),
      ).annotate({ identifier: "GetResourcePolicyResponse" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SessionArn: S.String.pipe(T.HttpLabel("SessionArn")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/sessions/{SessionArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSessionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ApproverId: S.optional(S.String),
          IdentitySourceArn: S.optional(S.String),
          IdentityId: S.optional(S.String),
          Response: S.optional(S.String),
          ResponseTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "GetSessionResponseApproverResponse" });
    case 2:
      return S.Array(__S(209, __c13, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          SessionArn: S.optional(S.String),
          ApprovalTeamArn: S.optional(S.String),
          ApprovalTeamName: S.optional(S.String),
          ProtectedResourceArn: S.optional(S.String),
          ApprovalStrategy: S.optional(__S(49, __c3, 1)),
          NumberOfApprovers: S.optional(S.Number),
          InitiationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ExpirationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          CompletionTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Description: S.optional(SensitiveString),
          Metadata: S.optional(__S(16, __c1, 0)),
          Status: S.optional(S.String),
          StatusCode: S.optional(S.String),
          StatusMessage: S.optional(S.String),
          ExecutionStatus: S.optional(S.String),
          ActionName: S.optional(S.String),
          RequesterServicePrincipal: S.optional(S.String),
          RequesterPrincipalArn: S.optional(S.String),
          RequesterAccountId: S.optional(S.String),
          RequesterRegion: S.optional(S.String),
          RequesterComment: S.optional(SensitiveString),
          ActionCompletionStrategy: S.optional(S.String),
          ApproverResponses: S.optional(__S(210, __c13, 2)),
          AdditionalSecurityRequirements: S.optional(__S(224, __c14, 0)),
        }),
      ).annotate({ identifier: "GetSessionResponse" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("MaxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("NextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/approval-teams/?List" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListApprovalTeamsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CreationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ApprovalStrategy: S.optional(__S(49, __c3, 1)),
          NumberOfApprovers: S.optional(S.Number),
          Arn: S.optional(S.String),
          Name: S.optional(S.String),
          Description: S.optional(SensitiveString),
          Status: S.optional(S.String),
          StatusCode: S.optional(S.String),
          StatusMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListApprovalTeamsResponseApprovalTeam" });
    case 2:
      return S.Array(__S(241, __c15, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          ApprovalTeams: S.optional(__S(242, __c15, 2)),
        }),
      ).annotate({ identifier: "ListApprovalTeamsResponse" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("MaxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("NextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identity-sources/?List" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListIdentitySourcesRequest" });
    case 1:
      return S.Array(__S(162, __c10, 2));
    case 2:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          IdentitySources: S.optional(__S(257, __c16, 1)),
        }),
      ).annotate({ identifier: "ListIdentitySourcesResponse" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("MaxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("NextToken")),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/policies/?List" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListPoliciesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Arn: S.String, DefaultVersion: S.Number, PolicyType: S.String, Name: S.String }),
      ).annotate({ identifier: "Policy" });
    case 2:
      return S.Array(__S(273, __c17, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), Policies: S.optional(__S(274, __c17, 2)) }),
      ).annotate({ identifier: "ListPoliciesResponse" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("MaxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("NextToken")),
          PolicyArn: S.String.pipe(T.HttpLabel("PolicyArn")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/policies/{PolicyArn}/?List" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPolicyVersionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Arn: S.String,
          PolicyArn: S.String,
          VersionId: S.Number,
          PolicyType: S.String,
          IsDefault: S.Boolean,
          Name: S.String,
          Status: S.String,
          CreationTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          LastUpdatedTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "PolicyVersionSummary" });
    case 2:
      return S.Array(__S(289, __c18, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          PolicyVersions: S.optional(__S(290, __c18, 2)),
        }),
      ).annotate({ identifier: "ListPolicyVersionsResponse" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.String.pipe(T.HttpLabel("ResourceArn")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("MaxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("NextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/resource-policies/{ResourceArn}/?List" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListResourcePoliciesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PolicyArn: S.optional(S.String),
          PolicyType: S.optional(S.String),
          PolicyName: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListResourcePoliciesResponseResourcePolicy" });
    case 2:
      return S.Array(__S(305, __c19, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          ResourcePolicies: S.optional(__S(306, __c19, 2)),
        }),
      ).annotate({ identifier: "ListResourcePoliciesResponse" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          FieldName: S.optional(S.String),
          Operator: S.optional(S.String),
          Value: S.optional(S.String),
        }),
      ).annotate({ identifier: "Filter" });
    case 1:
      return S.Array(__S(320, __c20, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          ApprovalTeamArn: S.String.pipe(T.HttpLabel("ApprovalTeamArn")),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          Filters: S.optional(__S(321, __c20, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/approval-teams/{ApprovalTeamArn}/sessions/?List" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListSessionsRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          SessionArn: S.optional(S.String),
          ApprovalTeamName: S.optional(S.String),
          ApprovalTeamArn: S.optional(S.String),
          InitiationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ExpirationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          CompletionTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Description: S.optional(SensitiveString),
          ActionName: S.optional(S.String),
          ProtectedResourceArn: S.optional(S.String),
          RequesterServicePrincipal: S.optional(S.String),
          RequesterPrincipalArn: S.optional(S.String),
          RequesterRegion: S.optional(S.String),
          RequesterAccountId: S.optional(S.String),
          Status: S.optional(S.String),
          StatusCode: S.optional(S.String),
          StatusMessage: S.optional(S.String),
          ActionCompletionStrategy: S.optional(S.String),
          AdditionalSecurityRequirements: S.optional(__S(224, __c14, 0)),
        }),
      ).annotate({ identifier: "ListSessionsResponseSession" });
    case 4:
      return S.Array(__S(323, __c20, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), Sessions: S.optional(__S(324, __c20, 4)) }),
      ).annotate({ identifier: "ListSessionsResponse" });
  }
}
function __c21(j: number): any {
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
      ).annotate({ identifier: "ListTagsForResourceRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Tags: S.optional(__S(16, __c1, 0)) })).annotate({
        identifier: "ListTagsForResourceResponse",
      });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PendingWindowDays: S.optional(S.Number),
          Arn: S.String.pipe(T.HttpLabel("Arn")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/approval-teams/{Arn}?Delete" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartActiveApprovalTeamDeletionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DeletionCompletionTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          DeletionStartTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "StartActiveApprovalTeamDeletionResponse" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          Arn: S.String.pipe(T.HttpLabel("Arn")),
          ApproverIds: S.optional(__S(368, __c23, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/approval-teams/{Arn}/baseline" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartApprovalTeamBaselineRequest" });
    case 2:
      return S.suspend(() => S.Struct({ BaselineSessionArn: S.optional(S.String) })).annotate({
        identifier: "StartApprovalTeamBaselineResponse",
      });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.String.pipe(T.HttpLabel("ResourceArn")),
          Tags: __S(16, __c1, 0),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/tags/{ResourceArn}" }),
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
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.Array(SensitiveString);
    case 1:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.String.pipe(T.HttpLabel("ResourceArn")),
          TagKeys: __S(400, __c25, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/tags/{ResourceArn}" }),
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
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ApprovalStrategy: S.optional(__S(49, __c3, 1)),
          Approvers: S.optional(__S(65, __c4, 1)),
          Description: S.optional(SensitiveString),
          Arn: S.String.pipe(T.HttpLabel("Arn")),
          UpdateActions: S.optional(__S(224, __c14, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/approval-teams/{Arn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateApprovalTeamRequest" });
    case 1:
      return S.suspend(() => S.Struct({ VersionId: S.optional(S.String) })).annotate({
        identifier: "UpdateApprovalTeamResponse",
      });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SessionArn: S.String.pipe(T.HttpLabel("SessionArn")) }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/sessions/{SessionArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CancelSessionRequest" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "CancelSessionResponse" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
