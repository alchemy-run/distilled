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
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "Kiro Admin",
  serviceShapeName: "KiroControlPlaneQDeveloperService",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "q" });
const ver = /*@__PURE__*/ T.ServiceVersion("2025-01-12");
const proto = /*@__PURE__*/ T.AwsProtocolsAwsJson1_0();
const rules = /*@__PURE__*/ T.EndpointResolver(
  (p, _) => {
    const { Region, Endpoint, UseDualStack = false } = p;
    const e = (u: unknown, p = {}, h = {}): T.EndpointResolverResult => ({
      type: "endpoint" as const,
      endpoint: { url: u as string, properties: p, headers: h },
    });
    const err = (m: unknown): T.EndpointResolverResult => ({
      type: "error" as const,
      message: m as string,
    });
    if (Endpoint != null && UseDualStack === true) {
      return err("Invalid Configuration: Dualstack and custom endpoint are not supported");
    }
    if (Endpoint != null) {
      return e(Endpoint);
    }
    {
      const PartitionResult = _.partition(Region);
      if (
        Region != null &&
        PartitionResult != null &&
        PartitionResult !== false &&
        _.getAttr(PartitionResult, "name") === "aws-eusc"
      ) {
        return err("Kiro Admin is not available in the aws-eusc partition");
      }
    }
    if (Region != null && UseDualStack === true) {
      if (Region === "us-east-1") {
        return e(`https://dualstack.management.${Region}.kiro.dev`);
      }
      if (Region === "eu-central-1") {
        return e(`https://dualstack.management.${Region}.kiro.dev`);
      }
      return err("DualStack is enabled but is not supported in this Region");
    }
    if (Region != null) {
      return e(`https://management.${Region}.kiro.dev`);
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://management.{R}.kiro.dev","properties":{},"headers":{}}',
  ["eusc-de-east-1"],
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
  prefix: "KiroAdmin",
  service: "KiroAdmin",
  templates: false,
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
    /*@__PURE__*/ T.HttpError(500),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withNotFoundError) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.HttpError(429),
      /*@__PURE__*/ T.Retryable({ throttling: true }),
    ),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({
        identifier: "ValidationExceptionReason",
      }),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type ProfileArn = string;
export type ExternalId = string;
export type ExternalIds = string[];
export interface BatchDescribeGroupsRequest {
  profileArn: string;
  groupIds: string[];
}
export type GroupDisplayName = string;
export interface Group {
  groupId: string;
  name?: string | undefined;
}
export type Groups = Group[];
export type BatchDescribeErrorCode = "NOT_FOUND" | "INTERNAL_FAILURE" | (string & {});
export type BatchDescribeErrorMessage = string;
export interface BatchDescribeGroupsError_ {
  groupId: string;
  code: BatchDescribeErrorCode;
  message: string;
}
export type BatchDescribeGroupsErrors = BatchDescribeGroupsError_[];
export interface BatchDescribeGroupsResponse {
  groups: Group[];
  errors?: BatchDescribeGroupsError_[] | undefined;
}
export interface BatchDescribeUsersRequest {
  profileArn: string;
  userIds: string[];
}
export type UserName = redacted.Redacted<string>;
export type FamilyName = redacted.Redacted<string>;
export type GivenName = redacted.Redacted<string>;
export interface Name {
  familyName?: redacted.Redacted<string> | undefined;
  givenName?: redacted.Redacted<string> | undefined;
}
export interface User {
  userId: string;
  name?: redacted.Redacted<string> | undefined;
  fullName?: Name | undefined;
}
export type Users = User[];
export interface BatchDescribeUsersError_ {
  userId: string;
  code: BatchDescribeErrorCode;
  message: string;
}
export type BatchDescribeUsersErrors = BatchDescribeUsersError_[];
export interface BatchDescribeUsersResponse {
  users: User[];
  errors?: BatchDescribeUsersError_[] | undefined;
}
export type PrincipalId = string;
export type PrincipalType = "USER" | "GROUP" | (string & {});
export type SubscriptionType =
  | "CREDIT_POOL"
  | "KIRO_PRO"
  | "KIRO_PRO_PLUS"
  | "KIRO_POWER"
  | "KIRO_PRO_MAX"
  | (string & {});
export type AssignmentType = "ASSIGN_PRINCIPAL" | "CREATE_POOL" | (string & {});
export interface CreateAssignmentRequest {
  principalId?: string | undefined;
  principalType?: PrincipalType | undefined;
  subscriptionType?: SubscriptionType | undefined;
  assignmentType?: AssignmentType | undefined;
}
export interface CreateAssignmentResponse {}
export type SSOInstanceArn = string;
export type SSORegion = string;
export interface SSOIdentitySource {
  instanceArn: string;
  ssoRegion?: string | undefined;
}
export type IssuerUrl = redacted.Redacted<string>;
export type ClientId = redacted.Redacted<string>;
export type SubscriptionStartType = "ADMIN" | "JUST_IN_TIME" | (string & {});
export type RoleArn = string;
export type ClaimKey = redacted.Redacted<string>;
export interface OIDCClaimKeys {
  tokenIdClaimKey: redacted.Redacted<string>;
  userIdClaimKey: redacted.Redacted<string>;
  appClaimKey: redacted.Redacted<string>;
}
export interface ExternalIdentitySource {
  issuerUrl: redacted.Redacted<string>;
  clientId: redacted.Redacted<string>;
  subscriptionStartType?: SubscriptionStartType | undefined;
  jitSubscriptionRoleArn?: string | undefined;
  oidcClaimKeys?: OIDCClaimKeys | undefined;
}
export type IdentitySource =
  | { ssoIdentitySource: SSOIdentitySource; externalIdentitySource?: undefined }
  | { ssoIdentitySource?: undefined; externalIdentitySource: ExternalIdentitySource };
export type ProfileName = string;
export type ProfileDescription = string;
export type RecommendationsWithReferencesPreference = "BLOCK" | "ALLOW" | (string & {});
export interface ReferenceTrackerConfiguration {
  recommendationsWithReferences: RecommendationsWithReferencesPreference;
}
export type IdempotencyToken = string;
export type ResourceArn = string;
export type TagKey = string;
export type TagValue = string;
export interface Tag {
  key: string;
  value: string;
}
export type TagList = Tag[];
export interface CreateProfileRequest {
  identitySource: IdentitySource;
  profileName: string;
  description?: string | undefined;
  referenceTrackerConfiguration: ReferenceTrackerConfiguration;
  clientToken?: string | undefined;
  kmsKeyArn?: string | undefined;
  tags?: Tag[] | undefined;
}
export interface CreateProfileResponse {
  profileArn: string;
}
export type DeletionMode = "IMMEDIATE" | "END_OF_PERIOD" | (string & {});
export type DeletionScope = "PRINCIPAL" | "RECONCILE_STALE" | (string & {});
export interface DeleteAssignmentRequest {
  principalId?: string | undefined;
  principalType?: PrincipalType | undefined;
  deletionMode?: DeletionMode | undefined;
  subscriptionType?: SubscriptionType | undefined;
  deletionScope?: DeletionScope | undefined;
}
export interface DeleteAssignmentResponse {}
export interface DeleteProfileRequest {
  profileArn: string;
}
export interface DeleteProfileResponse {}
export interface GetPaymentModelEligibilityRequest {}
export type PaymentModel = "POSTPAID" | "PREPAID" | (string & {});
export interface GetPaymentModelEligibilityResponse {
  paymentModel: PaymentModel;
  isMemberAccount?: boolean | undefined;
  isSorSupported?: boolean | undefined;
  isIndividualSubscriptionAllowed?: boolean | undefined;
}
export type AssignmentCategory = "SUBSCRIPTION" | "CREDIT_POOL" | (string & {});
export type Base64EncodedPaginationToken = string;
export interface ListAssignmentsRequest {
  assignmentCategory: AssignmentCategory;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface AssignmentSummary {
  principalId: string;
  principalType: PrincipalType;
  subscriptionType: SubscriptionType;
  createdAt?: Date | undefined;
  expiresAt?: Date | undefined;
  scheduledSubscriptionType?: SubscriptionType | undefined;
  scheduledChangeAt?: Date | undefined;
}
export type AssignmentSummaryList = AssignmentSummary[];
export interface ListAssignmentsResponse {
  assignments: AssignmentSummary[];
  nextToken?: string | undefined;
}
export type CreditPurchaseStatus = "ACTIVE" | "CANCELLED" | (string & {});
export interface ListCreditPurchasesRequest {
  status?: CreditPurchaseStatus | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type EntitlementId = string;
export type CreditQuantity = number;
export type CreditPurchaseSource = "MANUAL" | (string & {});
export interface CreditPurchase {
  entitlementId: string;
  quantity: number;
  status: CreditPurchaseStatus;
  source?: CreditPurchaseSource | undefined;
  createdAt?: Date | undefined;
  expiresAt?: Date | undefined;
}
export type CreditPurchaseList = CreditPurchase[];
export interface ListCreditPurchasesResponse {
  creditPurchases: CreditPurchase[];
  nextToken?: string | undefined;
}
export type ProfileOrCreditPoolArn = string;
export interface ListGroupsRequest {
  profileArn: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ListGroupsResponse {
  groups: Group[];
  nextToken?: string | undefined;
}
export interface ListProfilesRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface SSOIdentityDetails {
  instanceArn: string;
  ssoRegion?: string | undefined;
}
export interface ExternalIdentityDetails {
  issuerUrl?: redacted.Redacted<string> | undefined;
  clientId?: redacted.Redacted<string> | undefined;
  scimEndpoint?: string | undefined;
  subscriptionStartType?: SubscriptionStartType | undefined;
  jitSubscriptionRoleArn?: string | undefined;
}
export type IdentityDetails =
  | { ssoIdentityDetails: SSOIdentityDetails; externalIdentityDetails?: undefined }
  | { ssoIdentityDetails?: undefined; externalIdentityDetails: ExternalIdentityDetails };
export type ProfileStatus =
  | "ACTIVE"
  | "CREATING"
  | "CREATE_FAILED"
  | "UPDATING"
  | "UPDATE_FAILED"
  | "DELETING"
  | "DELETE_FAILED"
  | (string & {});
export interface CreditPool {
  arn: string;
}
export type CreditPoolList = CreditPool[];
export interface Profile {
  arn: string;
  identityDetails?: IdentityDetails | undefined;
  profileName: string;
  description?: string | undefined;
  status?: ProfileStatus | undefined;
  creditPools?: CreditPool[] | undefined;
}
export type ProfileList = Profile[];
export interface ListProfilesResponse {
  profiles: Profile[];
  nextToken?: string | undefined;
}
export type UsageLimitScope = "POOL" | "GROUP" | "USER" | (string & {});
export type ResourceType = "CREDIT" | (string & {});
export interface ListUsageLimitsRequest {
  scope?: UsageLimitScope | undefined;
  scopeId?: string | undefined;
  resourceType?: ResourceType | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface UsageLimitSummary {
  scope: UsageLimitScope;
  scopeId: string;
  resourceType: ResourceType;
  usageLimit?: number | undefined;
  effectiveFrom: Date;
}
export type UsageLimitList = UsageLimitSummary[];
export interface ListUsageLimitsResponse {
  usageLimits: UsageLimitSummary[];
  nextToken?: string | undefined;
}
export interface ListUsersRequest {
  profileArn: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ListUsersResponse {
  users: User[];
  nextToken?: string | undefined;
}
export interface SetUsageLimitRequest {
  scope: UsageLimitScope;
  scopeId: string;
  resourceType: ResourceType;
  usageLimit?: number | undefined;
  clientToken?: string | undefined;
}
export interface SetUsageLimitResponse {
  scope: UsageLimitScope;
  scopeId: string;
  resourceType: ResourceType;
  usageLimit?: number | undefined;
  effectiveFrom: Date;
}
export interface UpdateAssignmentRequest {
  principalId: string;
  principalType: PrincipalType;
  subscriptionType?: SubscriptionType | undefined;
}
export interface UpdateAssignmentResponse {}
export interface UpdateProfileRequest {
  profileArn: string;
  profileName?: string | undefined;
  description?: string | undefined;
  referenceTrackerConfiguration?: ReferenceTrackerConfiguration | undefined;
  kmsKeyArn?: string | undefined;
}
export interface UpdateProfileResponse {
  profileArn: string;
}
export type ValidationExceptionReason =
  | "UnknownOperation"
  | "FieldValidationFailed"
  | "Other"
  | "ExceededResourceLimit"
  | (string & {});
export type BatchDescribeGroupsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns details for up to 50 groups in the external identity provider connected to your Kiro profile.
 */
export const batchDescribeGroups: API.OperationMethod<
  BatchDescribeGroupsRequest & RegionInput,
  BatchDescribeGroupsResponse,
  BatchDescribeGroupsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(104, __c13, 0) as any as S.Schema<BatchDescribeGroupsRequest>,
  output: __S(107, __c13, 3) as any as S.Schema<BatchDescribeGroupsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(ThrottlingException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchDescribeGroups",
  telemetry: TELEMETRY,
  span: "BatchDescribeGroups",
}));

export type BatchDescribeUsersError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns details for up to 50 users in the external identity provider connected to your Kiro profile.
 */
export const batchDescribeUsers: API.OperationMethod<
  BatchDescribeUsersRequest & RegionInput,
  BatchDescribeUsersResponse,
  BatchDescribeUsersError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c16, 0) as any as S.Schema<BatchDescribeUsersRequest>,
  output: __S(131, __c16, 3) as any as S.Schema<BatchDescribeUsersResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(ThrottlingException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchDescribeUsers",
  telemetry: TELEMETRY,
  span: "BatchDescribeUsers",
}));

export type CreateAssignmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Subscribes a user or group to a Kiro subscription tier, or adds a user or group to your account's credit pool. To subscribe a user or group, set `subscriptionType` to a Kiro tier. To add a user or group to the credit pool, set `subscriptionType` to `CREDIT_POOL`. To create the credit pool, set `assignmentType` to `CREATE_POOL` and `subscriptionType` to `CREDIT_POOL`, and omit `principalId` and `principalType`.
 */
export const createAssignment: API.OperationMethod<
  CreateAssignmentRequest & RegionInput,
  CreateAssignmentResponse,
  CreateAssignmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(144, __c18, 0) as any as S.Schema<CreateAssignmentRequest>,
  output: __S(152, __c19, 0) as any as S.Schema<CreateAssignmentResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(ThrottlingException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAssignment",
  telemetry: TELEMETRY,
  span: "CreateAssignment",
}));

export type CreateProfileError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a Kiro profile, which you can then use to give the users and groups of an identity source access to Kiro. Creation is asynchronous: the profile status is `CREATING` until it is `ACTIVE` or `CREATE_FAILED`. An account can have one profile.
 */
export const createProfile: API.OperationMethod<
  CreateProfileRequest & RegionInput,
  CreateProfileResponse,
  CreateProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(165, __c20, 5) as any as S.Schema<CreateProfileRequest>,
  output: __S(177, __c22, 1) as any as S.Schema<CreateProfileResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(ThrottlingException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateProfile",
  telemetry: TELEMETRY,
  span: "CreateProfile",
}));

export type DeleteAssignmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Unsubscribes a user or group from Kiro, or removes them from the credit pool when `subscriptionType` is `CREDIT_POOL`. Use `deletionMode` to choose whether access ends now or at the end of the billing period.
 */
export const deleteAssignment: API.OperationMethod<
  DeleteAssignmentRequest & RegionInput,
  DeleteAssignmentResponse,
  DeleteAssignmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<DeleteAssignmentRequest>,
  output: __S(152, __c19, 0) as any as S.Schema<DeleteAssignmentResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(ThrottlingException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAssignment",
  telemetry: TELEMETRY,
  span: "DeleteAssignment",
}));

export type DeleteProfileError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a Kiro profile, its subscriptions and credit pool, and, for a profile that uses IAM Identity Center, the application that Kiro created for it. Deletion is asynchronous: the profile status is `DELETING` until the profile is removed or `DELETE_FAILED`.
 */
export const deleteProfile: API.OperationMethod<
  DeleteProfileRequest & RegionInput,
  DeleteProfileResponse,
  DeleteProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8, __c1, 0) as any as S.Schema<DeleteProfileRequest>,
  output: __S(152, __c19, 0) as any as S.Schema<DeleteProfileResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(ThrottlingException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteProfile",
  telemetry: TELEMETRY,
  span: "DeleteProfile",
}));

export type GetPaymentModelEligibilityError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns whether your account uses, or would use, a prepaid or postpaid credit pool. Also returns whether another
 * account pays for your account (for example, a member account in consolidated billing), whether credit pooling is
 * available for your account's seller of record, and whether your account can add individual Kiro subscriptions.
 *
 * The result always applies to the account that makes the request.
 */
export const getPaymentModelEligibility: API.OperationMethod<
  GetPaymentModelEligibilityRequest & RegionInput,
  GetPaymentModelEligibilityResponse,
  GetPaymentModelEligibilityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(16, __c2, 0) as any as S.Schema<GetPaymentModelEligibilityRequest>,
  output: __S(17, __c2, 1) as any as S.Schema<GetPaymentModelEligibilityResponse>,
  errors: [AccessDeniedException, InternalServerException, ValidationException],
  serviceErrors: awsServiceErrorsWith(ThrottlingException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPaymentModelEligibility",
  telemetry: TELEMETRY,
  span: "GetPaymentModelEligibility",
}));

export type ListAssignmentsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the users and groups subscribed to a Kiro tier, or the users and groups in your
 * account's credit pool.
 *
 * Set `assignmentCategory` to `SUBSCRIPTION` to list subscribed users and groups across all
 * Kiro tiers. Set it to `CREDIT_POOL` to list the users and
 * groups in the credit pool. The results are the assignments you created with CreateAssignment. A group
 * is listed once, not expanded into its members.
 */
export const listAssignments: API.PaginatedOperationMethod<
  ListAssignmentsRequest & RegionInput,
  ListAssignmentsResponse,
  ListAssignmentsError,
  Credentials | HttpClient.HttpClient,
  AssignmentSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(24, __c3, 0) as any as S.Schema<ListAssignmentsRequest>,
  output: __S(27, __c3, 3) as any as S.Schema<ListAssignmentsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(ThrottlingException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssignments",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "assignments",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssignments",
})) as any;

export type ListCreditPurchasesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the credit purchases for the credit pool.
 */
export const listCreditPurchases: API.PaginatedOperationMethod<
  ListCreditPurchasesRequest & RegionInput,
  ListCreditPurchasesResponse,
  ListCreditPurchasesError,
  Credentials | HttpClient.HttpClient,
  CreditPurchase
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(32, __c4, 0) as any as S.Schema<ListCreditPurchasesRequest>,
  output: __S(35, __c4, 3) as any as S.Schema<ListCreditPurchasesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(ThrottlingException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCreditPurchases",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "creditPurchases",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCreditPurchases",
})) as any;

export type ListGroupsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the groups in the external identity provider connected to your Kiro profile. Pass the ARN of
 * your credit pool instead of the profile ARN to list only the groups in the credit pool. For profiles
 * that use IAM Identity Center, use the Identity Store ListGroups operation instead.
 */
export const listGroups: API.PaginatedOperationMethod<
  ListGroupsRequest & RegionInput,
  ListGroupsResponse,
  ListGroupsError,
  Credentials | HttpClient.HttpClient,
  Group
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(40, __c5, 0) as any as S.Schema<ListGroupsRequest>,
  output: __S(41, __c5, 1) as any as S.Schema<ListGroupsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(ThrottlingException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListGroups",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "groups",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGroups",
})) as any;

export type ListProfilesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists one or more Kiro profiles that you have created.
 */
export const listProfiles: API.PaginatedOperationMethod<
  ListProfilesRequest & RegionInput,
  ListProfilesResponse,
  ListProfilesError,
  Credentials | HttpClient.HttpClient,
  Profile
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(48, __c6, 0) as any as S.Schema<ListProfilesRequest>,
  output: __S(55, __c6, 7) as any as S.Schema<ListProfilesResponse>,
  errors: [AccessDeniedException, InternalServerException, ValidationException],
  serviceErrors: awsServiceErrorsWith(ThrottlingException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListProfiles",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "profiles",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListProfiles",
})) as any;

export type ListUsageLimitsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the credit usage limits set for the credit pool, its groups, and its users. Each limit is the
 * one currently in effect for its scope.
 */
export const listUsageLimits: API.PaginatedOperationMethod<
  ListUsageLimitsRequest & RegionInput,
  ListUsageLimitsResponse,
  ListUsageLimitsError,
  Credentials | HttpClient.HttpClient,
  UsageLimitSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(56, __c7, 0) as any as S.Schema<ListUsageLimitsRequest>,
  output: __S(58, __c7, 2) as any as S.Schema<ListUsageLimitsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(ThrottlingException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListUsageLimits",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "usageLimits",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListUsageLimits",
})) as any;

export type ListUsersError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the users in the external identity provider connected to your Kiro profile. For profiles that
 * use IAM Identity Center, use the Identity Store ListUsers operation instead.
 */
export const listUsers: API.PaginatedOperationMethod<
  ListUsersRequest & RegionInput,
  ListUsersResponse,
  ListUsersError,
  Credentials | HttpClient.HttpClient,
  User
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(72, __c9, 0) as any as S.Schema<ListUsersRequest>,
  output: __S(73, __c9, 1) as any as S.Schema<ListUsersResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(ThrottlingException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListUsers",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "users",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListUsers",
})) as any;

export type SetUsageLimitError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Sets or removes a credit usage limit for the credit pool, a group, or a user.
 */
export const setUsageLimit: API.OperationMethod<
  SetUsageLimitRequest & RegionInput,
  SetUsageLimitResponse,
  SetUsageLimitError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(80, __c10, 0) as any as S.Schema<SetUsageLimitRequest>,
  output: __S(64, __c8, 0) as any as S.Schema<SetUsageLimitResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(ThrottlingException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetUsageLimit",
  telemetry: TELEMETRY,
  span: "SetUsageLimit",
}));

export type UpdateAssignmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Changes the Kiro subscription tier of a user or group that already has a Kiro subscription.
 */
export const updateAssignment: API.OperationMethod<
  UpdateAssignmentRequest & RegionInput,
  UpdateAssignmentResponse,
  UpdateAssignmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(88, __c11, 0) as any as S.Schema<UpdateAssignmentRequest>,
  output: __S(152, __c19, 0) as any as S.Schema<UpdateAssignmentResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(ThrottlingException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAssignment",
  telemetry: TELEMETRY,
  span: "UpdateAssignment",
}));

export type UpdateProfileError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the name, description, code reference configuration, or encryption key of a Kiro profile. The update is asynchronous: the profile status is `UPDATING` until the update finishes, and then `ACTIVE`.
 */
export const updateProfile: API.OperationMethod<
  UpdateProfileRequest & RegionInput,
  UpdateProfileResponse,
  UpdateProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c12, 0) as any as S.Schema<UpdateProfileRequest>,
  output: __S(177, __c22, 1) as any as S.Schema<UpdateProfileResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(ThrottlingException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateProfile",
  telemetry: TELEMETRY,
  span: "UpdateProfile",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          principalId: S.optional(S.String),
          principalType: S.optional(S.String),
          deletionMode: S.optional(S.String),
          subscriptionType: S.optional(S.String),
          deletionScope: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteAssignmentRequest" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ profileArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteProfileRequest" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetPaymentModelEligibilityRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          paymentModel: S.String,
          isMemberAccount: S.optional(S.Boolean),
          isSorSupported: S.optional(S.Boolean),
          isIndividualSubscriptionAllowed: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "GetPaymentModelEligibilityResponse" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assignmentCategory: S.String,
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAssignmentsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          principalId: S.String,
          principalType: S.String,
          subscriptionType: S.String,
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          expiresAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          scheduledSubscriptionType: S.optional(S.String),
          scheduledChangeAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "AssignmentSummary" });
    case 2:
      return S.Array(__S(25, __c3, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ assignments: __S(26, __c3, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAssignmentsResponse" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          status: S.optional(S.String),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListCreditPurchasesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          entitlementId: S.String,
          quantity: S.Number,
          status: S.String,
          source: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          expiresAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "CreditPurchase" });
    case 2:
      return S.Array(__S(33, __c4, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ creditPurchases: __S(34, __c4, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListCreditPurchasesResponse" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          profileArn: S.String,
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListGroupsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ groups: __S(113, __c14, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListGroupsResponse" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ maxResults: S.optional(S.Number), nextToken: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListProfilesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          issuerUrl: S.optional(SensitiveString),
          clientId: S.optional(SensitiveString),
          scimEndpoint: S.optional(S.String),
          subscriptionStartType: S.optional(S.String),
          jitSubscriptionRoleArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "ExternalIdentityDetails" });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ ssoIdentityDetails: __S(168, __c21, 0) }),
        /*@__PURE__*/ S.Struct({ externalIdentityDetails: __S(49, __c6, 1) }),
      ]);
    case 3:
      return S.suspend(() => S.Struct({ arn: S.String })).annotate({ identifier: "CreditPool" });
    case 4:
      return S.Array(__S(51, __c6, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          arn: S.String,
          identityDetails: S.optional(__S(50, __c6, 2)),
          profileName: S.String,
          description: S.optional(S.String),
          status: S.optional(S.String),
          creditPools: S.optional(__S(52, __c6, 4)),
        }),
      ).annotate({ identifier: "Profile" });
    case 6:
      return S.Array(__S(53, __c6, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({ profiles: __S(54, __c6, 6), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListProfilesResponse" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          scope: S.optional(S.String),
          scopeId: S.optional(S.String),
          resourceType: S.optional(S.String),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListUsageLimitsRequest" });
    case 1:
      return S.Array(__S(64, __c8, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ usageLimits: __S(57, __c7, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListUsageLimitsResponse" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          scope: S.String,
          scopeId: S.String,
          resourceType: S.String,
          usageLimit: S.optional(S.Number),
          effectiveFrom: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "UsageLimitSummary" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          profileArn: S.String,
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListUsersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ users: __S(138, __c17, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListUsersResponse" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          scope: S.String,
          scopeId: S.String,
          resourceType: S.String,
          usageLimit: S.optional(S.Number),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SetUsageLimitRequest" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          principalId: S.String,
          principalType: S.String,
          subscriptionType: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateAssignmentRequest" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          profileArn: S.String,
          profileName: S.optional(S.String),
          description: S.optional(S.String),
          referenceTrackerConfiguration: S.optional(__S(176, __c22, 0)),
          kmsKeyArn: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateProfileRequest" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ profileArn: S.String, groupIds: __S(120, __c15, 0) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "BatchDescribeGroupsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ groupId: S.String, code: S.String, message: S.String }),
      ).annotate({ identifier: "BatchDescribeGroupsError" });
    case 2:
      return S.Array(__S(105, __c13, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ groups: __S(113, __c14, 1), errors: S.optional(__S(106, __c13, 2)) }),
      ).annotate({ identifier: "BatchDescribeGroupsResponse" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ groupId: S.String, name: S.optional(S.String) })).annotate({
        identifier: "Group",
      });
    case 1:
      return S.Array(__S(112, __c14, 0));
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
        S.Struct({ profileArn: S.String, userIds: __S(120, __c15, 0) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "BatchDescribeUsersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ userId: S.String, code: S.String, message: S.String }),
      ).annotate({ identifier: "BatchDescribeUsersError" });
    case 2:
      return S.Array(__S(129, __c16, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ users: __S(138, __c17, 2), errors: S.optional(__S(130, __c16, 2)) }),
      ).annotate({ identifier: "BatchDescribeUsersResponse" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          familyName: S.optional(SensitiveString),
          givenName: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "Name" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          userId: S.String,
          name: S.optional(SensitiveString),
          fullName: S.optional(__S(136, __c17, 0)),
        }),
      ).annotate({ identifier: "User" });
    case 2:
      return S.Array(__S(137, __c17, 1));
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          principalId: S.optional(S.String),
          principalType: S.optional(S.String),
          subscriptionType: S.optional(S.String),
          assignmentType: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateAssignmentRequest" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "CreateAssignmentResponse" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          tokenIdClaimKey: SensitiveString,
          userIdClaimKey: SensitiveString,
          appClaimKey: SensitiveString,
        }),
      ).annotate({ identifier: "OIDCClaimKeys" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          issuerUrl: SensitiveString,
          clientId: SensitiveString,
          subscriptionStartType: S.optional(S.String),
          jitSubscriptionRoleArn: S.optional(S.String),
          oidcClaimKeys: S.optional(__S(160, __c20, 0)),
        }),
      ).annotate({ identifier: "ExternalIdentitySource" });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ ssoIdentitySource: __S(168, __c21, 0) }),
        /*@__PURE__*/ S.Struct({ externalIdentitySource: __S(161, __c20, 1) }),
      ]);
    case 3:
      return S.suspend(() => S.Struct({ key: S.String, value: S.String })).annotate({
        identifier: "Tag",
      });
    case 4:
      return S.Array(__S(163, __c20, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          identitySource: __S(162, __c20, 2),
          profileName: S.String,
          description: S.optional(S.String),
          referenceTrackerConfiguration: __S(176, __c22, 0),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          kmsKeyArn: S.optional(S.String),
          tags: S.optional(__S(164, __c20, 4)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateProfileRequest" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ instanceArn: S.String, ssoRegion: S.optional(S.String) }),
      ).annotate({ identifier: "SSOIdentitySource" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ recommendationsWithReferences: S.String })).annotate({
        identifier: "ReferenceTrackerConfiguration",
      });
    case 1:
      return S.suspend(() => S.Struct({ profileArn: S.String })).annotate({
        identifier: "CreateProfileResponse",
      });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
