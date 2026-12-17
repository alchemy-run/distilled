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
const svc = /*@__PURE__*/ T.AwsApiService({ sdkId: "CODA", serviceShapeName: "CODA_20261007" });
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "coda" });
const ver = /*@__PURE__*/ T.ServiceVersion("2026-10-07");
const proto = /*@__PURE__*/ T.AwsProtocolsAwsJson1_0();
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
    const _p0 = () => ({ authSchemes: [{ name: "sigv4", signingRegion: "us-gov-west-1" }] });
    const _p1 = (_0: unknown) => ({
      authSchemes: [{ name: "sigv4", signingRegion: `${_.getAttr(_0, "implicitGlobalRegion")}` }],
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
          if (_.getAttr(PartitionResult, "name") === "aws-us-gov" && UseFIPS === false) {
            return e(
              `https://coda.us-gov.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
              _p0(),
              {},
            );
          }
          if (_.getAttr(PartitionResult, "name") === "aws-us-gov" && UseFIPS === true) {
            return e(
              `https://coda-fips.us-gov.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
              _p0(),
              {},
            );
          }
          if (UseFIPS === true) {
            return e(
              `https://coda-fips.global.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
              _p1(PartitionResult),
              {},
            );
          }
          return e(
            `https://coda.global.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            _p1(PartitionResult),
            {},
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://coda.global.api.aws","properties":{"authSchemes":[{"name":"sigv4","signingRegion":"us-east-1"}]},"headers":{}}',
  [
    "us-gov-west-1",
    "us-gov-east-1",
    "aws-us-gov-global",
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
  prefix: "CODA",
  service: "CODA",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()("AccessDeniedException", {
    message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withAuthError) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()("ConflictException", {
    message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
    ResourceId: /*@__PURE__*/ S.optional(S.String),
    ResourceType: /*@__PURE__*/ S.optional(
      /*@__PURE__*/ S.suspend(() => S.String).annotate({ identifier: "ResourceType" }),
    ),
  }) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.Retryable(),
  ).pipe(C.withRetryableError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()("ResourceNotFoundException", {
    message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
    ResourceId: /*@__PURE__*/ S.optional(S.String),
    ResourceType: /*@__PURE__*/ S.optional(
      /*@__PURE__*/ S.suspend(() => S.String).annotate({ identifier: "ResourceType" }),
    ),
  }) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      QuotaCode: /*@__PURE__*/ S.optional(S.String),
      ServiceCode: /*@__PURE__*/ S.optional(S.String),
      ResourceType: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => S.String).annotate({ identifier: "ResourceType" }),
      ),
    },
  ) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.Retryable({ throttling: true }),
  ).pipe(C.withRetryableError, C.withThrottlingError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()("ValidationException", {
    message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export type ClientToken = string;
export type DelegationArn = string;
export type DelegationAcknowledgment = "POLICY_AND_SCOPE_REVIEWED" | (string & {});
export type DelegationAcknowledgmentList = DelegationAcknowledgment[];
export type CapabilityArn = string;
export type ParameterName = string;
export type CapabilityParameterValue = redacted.Redacted<string>;
export interface ParameterValue {
  Name: string;
  Value: redacted.Redacted<string>;
}
export type ParameterValueList = ParameterValue[];
export type RoleName = string;
export interface DelegationCapabilityParameter {
  CapabilityArn: string;
  Parameters?: ParameterValue[] | undefined;
  RoleName?: string | undefined;
}
export type DelegationCapabilityParameterList = DelegationCapabilityParameter[];
export interface AcceptDelegationInput {
  ClientToken?: string | undefined;
  DelegationArn: string;
  Acknowledgments: DelegationAcknowledgment[];
  CapabilityParameters?: DelegationCapabilityParameter[] | undefined;
}
export type PackageArn = string;
export type AccountId = string;
export type DelegationStatus =
  | "REQUESTED"
  | "REJECTED"
  | "CANCELLED"
  | "ACCEPTED"
  | "REQUEST_EXPIRED"
  | "EXPIRED"
  | "REVOKED"
  | "SUSPENDED"
  | (string & {});
export type DelegationStatusReason = redacted.Redacted<string>;
export type Description = string;
export type RenewalStatus =
  | "PENDING_RENEWAL"
  | "RENEWED"
  | "RENEWAL_REJECTED"
  | "RENEWAL_REQUEST_EXPIRED"
  | (string & {});
export interface OrganizationTarget {
  ManagementAccountId: string;
}
export type OrganizationalUnitId = string;
export type OrganizationalUnitIdList = string[];
export interface OrganizationalUnitsTarget {
  ManagementAccountId: string;
  OrganizationalUnitIds: string[];
}
export type DelegationTarget =
  | { Account: string; Organization?: undefined; OrganizationalUnits?: undefined }
  | { Account?: undefined; Organization: OrganizationTarget; OrganizationalUnits?: undefined }
  | {
      Account?: undefined;
      Organization?: undefined;
      OrganizationalUnits: OrganizationalUnitsTarget;
    };
export interface DelegationTransition {
  DelegationArn: string;
  PackageArn: string;
  TargetAccountId: string;
  Status: DelegationStatus;
  StatusReason?: redacted.Redacted<string> | undefined;
  Description?: string | undefined;
  ExpiresAt: Date;
  AcceptedAt?: Date | undefined;
  RevokedAt?: Date | undefined;
  CreatedAt: Date;
  UpdatedAt: Date;
  RenewalStatus?: RenewalStatus | undefined;
  Target: DelegationTarget;
  AcceptanceAcknowledgments?: DelegationAcknowledgment[] | undefined;
}
export interface AcceptDelegationOutput {
  Delegation: DelegationTransition;
}
export interface AcceptDelegationRenewalInput {
  ClientToken?: string | undefined;
  DelegationArn: string;
}
export interface AcceptDelegationRenewalOutput {
  Delegation: DelegationTransition;
}
export type AccessGroupArn = string;
export type CapabilityGrantArn = string;
export interface AssociateCapabilityGrantInput {
  ClientToken?: string | undefined;
  AccessGroupArn: string;
  CapabilityGrantArn: string;
}
export interface AssociateCapabilityGrantOutput {}
export interface CancelDelegationInput {
  ClientToken?: string | undefined;
  DelegationArn: string;
}
export type TargetName = redacted.Redacted<string>;
export type DelegationMessage = redacted.Redacted<string>;
export type TagKey = string;
export type TagValue = string;
export type TagMap = { [key: string]: string | undefined };
export type RoleTagMap = { [key: string]: string | undefined };
export interface DelegationDetail {
  DelegationArn: string;
  PackageArn: string;
  TargetAccountId: string;
  Status: DelegationStatus;
  StatusReason?: redacted.Redacted<string> | undefined;
  Description?: string | undefined;
  ExpiresAt: Date;
  AcceptedAt?: Date | undefined;
  RevokedAt?: Date | undefined;
  CreatedAt: Date;
  UpdatedAt: Date;
  RenewalStatus?: RenewalStatus | undefined;
  ProposedExpiresAt?: Date | undefined;
  DefaultAccessGroupArn?: string | undefined;
  Target: DelegationTarget;
  TargetName?: redacted.Redacted<string> | undefined;
  Message?: redacted.Redacted<string> | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
  RoleTags?: { [key: string]: string | undefined } | undefined;
  AcceptanceAcknowledgments?: DelegationAcknowledgment[] | undefined;
}
export interface CancelDelegationOutput {
  Delegation: DelegationDetail;
}
export type AccessGroupName = string;
export interface CreateAccessGroupInput {
  ClientToken?: string | undefined;
  Name: string;
  Description?: string | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
}
export interface AccessGroupDetail {
  AccessGroupArn: string;
  Name: string;
  CreatedAt: Date;
  UpdatedAt: Date;
  Description?: string | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
}
export interface CreateAccessGroupOutput {
  AccessGroup: AccessGroupDetail;
}
export type CapabilityName = string;
export type CapabilityType = "DELEGATION_AND_ACCESS" | "DELEGATION_ONLY" | (string & {});
export type ManagedPolicyArn = string;
export type ManagedPolicyArnList = string[];
export type PolicyDocument = string;
export type ParameterType = "STRING" | "NUMBER" | "BOOLEAN" | (string & {});
export type ParameterSource = "SERVICE_PROVIDER" | (string & {});
export interface CapabilityParameterDefinition {
  Name: string;
  Type: ParameterType;
  Description: string;
  IsRequired: boolean;
  Source: ParameterSource;
}
export type CapabilityParameterDefinitionList = CapabilityParameterDefinition[];
export interface CreateCapabilityInput {
  ClientToken?: string | undefined;
  Name: string;
  Type: CapabilityType;
  Description?: string | undefined;
  DefaultRoleName?: string | undefined;
  ManagedPolicyArns?: string[] | undefined;
  PolicyDocument?: string | undefined;
  ParameterDefinitions?: CapabilityParameterDefinition[] | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
}
export type OwnerType = "SERVICE_PROVIDER" | "AWS_MANAGED" | (string & {});
export interface CapabilityDetail {
  CapabilityArn: string;
  OwnerType: OwnerType;
  Name: string;
  Description?: string | undefined;
  Type: CapabilityType;
  DefaultRoleName?: string | undefined;
  CreatedAt: Date;
  UpdatedAt: Date;
  ManagedPolicyArns?: string[] | undefined;
  PolicyDocument?: string | undefined;
  ParameterDefinitions?: CapabilityParameterDefinition[] | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
}
export interface CreateCapabilityOutput {
  Capability: CapabilityDetail;
}
export interface CreateDelegationInput {
  ClientToken?: string | undefined;
  PackageArn: string;
  DefaultAccessGroupArn: string;
  Target: DelegationTarget;
  TargetName?: redacted.Redacted<string> | undefined;
  ExpiresAt: Date;
  Message?: redacted.Redacted<string> | undefined;
  Description?: string | undefined;
  CapabilityParameters?: DelegationCapabilityParameter[] | undefined;
  RoleTags?: { [key: string]: string | undefined } | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
}
export interface CreateDelegationOutput {
  Delegation: DelegationDetail;
}
export interface CreateDelegationRenewalInput {
  ClientToken?: string | undefined;
  DelegationArn: string;
  ProposedExpiresAt: Date;
  Message?: redacted.Redacted<string> | undefined;
}
export interface CreateDelegationRenewalOutput {
  Delegation: DelegationDetail;
}
export type PackageName = string;
export type CapabilityArnList = string[];
export interface CreatePackageInput {
  ClientToken?: string | undefined;
  Name: string;
  CapabilityArns: string[];
  Description?: string | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
}
export interface PackageDetail {
  PackageArn: string;
  OwnerType: OwnerType;
  Name: string;
  Description?: string | undefined;
  CapabilityArns: string[];
  CreatedAt: Date;
  UpdatedAt: Date;
  Tags?: { [key: string]: string | undefined } | undefined;
}
export interface CreatePackageOutput {
  Package: PackageDetail;
}
export interface DeleteAccessGroupInput {
  ClientToken?: string | undefined;
  AccessGroupArn: string;
}
export interface DeleteAccessGroupOutput {}
export interface DeleteCapabilityInput {
  ClientToken?: string | undefined;
  CapabilityArn: string;
}
export interface DeleteCapabilityOutput {}
export interface DeletePackageInput {
  ClientToken?: string | undefined;
  PackageArn: string;
}
export interface DeletePackageOutput {}
export interface DisassociateCapabilityGrantInput {
  ClientToken?: string | undefined;
  AccessGroupArn: string;
  CapabilityGrantArn: string;
}
export interface DisassociateCapabilityGrantOutput {}
export interface GetAccessGroupInput {
  AccessGroupArn: string;
}
export interface GetAccessGroupOutput {
  AccessGroup: AccessGroupDetail;
}
export interface GetAccessGroupPolicyInput {
  AccessGroupArn: string;
}
export interface GetAccessGroupPolicyOutput {
  PolicyDocument: string;
}
export interface GetCapabilityInput {
  CapabilityArn: string;
}
export interface GetCapabilityOutput {
  Capability: CapabilityDetail;
}
export interface GetCapabilityGrantInput {
  CapabilityGrantArn: string;
}
export type LinkedAccountArn = string;
export type GrantType = "DELEGATION_AND_ACCESS" | "DELEGATION_ONLY" | (string & {});
export type GrantStatus =
  | "ACTIVE"
  | "FAILED"
  | "INACTIVE"
  | "REVOKED"
  | "SUSPENDED"
  | (string & {});
export type RoleArn = string;
export interface CapabilityGrantDetail {
  CapabilityGrantArn: string;
  DelegationArn: string;
  CapabilityArn: string;
  LinkedAccountArn: string;
  Type: GrantType;
  Status: GrantStatus;
  ExpiresAt: Date;
  CreatedAt: Date;
  UpdatedAt: Date;
  RoleArn?: string | undefined;
  Parameters?: ParameterValue[] | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
}
export interface GetCapabilityGrantOutput {
  CapabilityGrant: CapabilityGrantDetail;
}
export interface GetDelegationInput {
  DelegationArn: string;
}
export interface DelegationCapability {
  CapabilityArn: string;
  CapabilityName?: string | undefined;
  Description?: string | undefined;
  GrantType?: GrantType | undefined;
  RoleName?: string | undefined;
  Parameters?: ParameterValue[] | undefined;
  ManagedPolicyArns?: string[] | undefined;
  PolicyDocument?: string | undefined;
}
export type DelegationCapabilityList = DelegationCapability[];
export interface GetDelegationOutput {
  Delegation: DelegationDetail;
  Capabilities?: DelegationCapability[] | undefined;
}
export interface GetLinkedAccountInput {
  LinkedAccountArn: string;
}
export type DisplayName = string;
export interface LinkedAccountDetail {
  LinkedAccountArn: string;
  DisplayName?: string | undefined;
  CreatedAt: Date;
  UpdatedAt: Date;
  Tags?: { [key: string]: string | undefined } | undefined;
}
export interface GetLinkedAccountOutput {
  LinkedAccount: LinkedAccountDetail;
}
export interface GetPackageInput {
  PackageArn: string;
}
export interface GetPackageOutput {
  Package: PackageDetail;
}
export interface GetSettingsInput {}
export type SessionContextValueExpression = string;
export interface SessionContextMapping {
  OperatorEntity: string;
  OperatorDepartment?: string | undefined;
  OperatorTeam?: string | undefined;
  Operator: string;
}
export interface SettingsDetail {
  SessionContextMapping: SessionContextMapping;
  CreatedAt: Date;
  UpdatedAt: Date;
}
export interface GetSettingsOutput {
  Settings?: SettingsDetail | undefined;
}
export type NextToken = string;
export type FilterComparison = "EQUALS" | "CONTAINS" | (string & {});
export type FilterValue = string;
export interface StringFilter {
  Comparison: FilterComparison;
  Value?: string | undefined;
}
export type StringFilterList = StringFilter[];
export interface ListAccessGroupsInput {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  Name?: StringFilter[] | undefined;
  CapabilityGrantArn?: StringFilter[] | undefined;
  LinkedAccountArn?: StringFilter[] | undefined;
}
export interface AccessGroupSummary {
  AccessGroupArn: string;
  Name: string;
  CreatedAt: Date;
  UpdatedAt: Date;
}
export type AccessGroupSummaryList = AccessGroupSummary[];
export interface ListAccessGroupsOutput {
  NextToken?: string | undefined;
  AccessGroups: AccessGroupSummary[];
}
export interface CapabilityTypeFilter {
  Comparison: FilterComparison;
  Value?: CapabilityType | undefined;
}
export type CapabilityTypeFilterList = CapabilityTypeFilter[];
export interface ListCapabilitiesInput {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  OwnerType: OwnerType;
  Name?: StringFilter[] | undefined;
  Type?: CapabilityTypeFilter[] | undefined;
}
export interface CapabilitySummary {
  CapabilityArn: string;
  OwnerType: OwnerType;
  Name: string;
  Description?: string | undefined;
  Type: CapabilityType;
  DefaultRoleName?: string | undefined;
  CreatedAt: Date;
  UpdatedAt: Date;
}
export type CapabilitySummaryList = CapabilitySummary[];
export interface ListCapabilitiesOutput {
  NextToken?: string | undefined;
  Capabilities: CapabilitySummary[];
}
export interface GrantStatusFilter {
  Comparison: FilterComparison;
  Value?: GrantStatus | undefined;
}
export type GrantStatusFilterList = GrantStatusFilter[];
export interface GrantTypeFilter {
  Comparison: FilterComparison;
  Value?: GrantType | undefined;
}
export type GrantTypeFilterList = GrantTypeFilter[];
export interface ListCapabilityGrantsInput {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  AccessGroupArn?: StringFilter[] | undefined;
  CapabilityArn?: StringFilter[] | undefined;
  DelegationArn?: StringFilter[] | undefined;
  LinkedAccountArn?: StringFilter[] | undefined;
  Status?: GrantStatusFilter[] | undefined;
  Type?: GrantTypeFilter[] | undefined;
}
export interface CapabilityGrantSummary {
  CapabilityGrantArn: string;
  DelegationArn: string;
  CapabilityArn: string;
  LinkedAccountArn: string;
  Type: GrantType;
  Status: GrantStatus;
  ExpiresAt: Date;
  CreatedAt: Date;
  UpdatedAt: Date;
}
export type CapabilityGrantSummaryList = CapabilityGrantSummary[];
export interface ListCapabilityGrantsOutput {
  NextToken?: string | undefined;
  CapabilityGrants: CapabilityGrantSummary[];
}
export type DelegationDirection = "INCOMING" | "OUTGOING" | (string & {});
export interface DelegationStatusFilter {
  Comparison: FilterComparison;
  Value?: DelegationStatus | undefined;
}
export type DelegationStatusFilterList = DelegationStatusFilter[];
export interface RenewalStatusFilter {
  Comparison: FilterComparison;
  Value?: RenewalStatus | undefined;
}
export type RenewalStatusFilterList = RenewalStatusFilter[];
export interface ListDelegationsInput {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  Direction?: DelegationDirection | undefined;
  Status?: DelegationStatusFilter[] | undefined;
  RenewalStatus?: RenewalStatusFilter[] | undefined;
  TargetAccountId?: StringFilter[] | undefined;
}
export interface DelegationSummary {
  DelegationArn: string;
  PackageArn: string;
  TargetAccountId: string;
  Status: DelegationStatus;
  StatusReason?: redacted.Redacted<string> | undefined;
  Description?: string | undefined;
  ExpiresAt: Date;
  AcceptedAt?: Date | undefined;
  RevokedAt?: Date | undefined;
  CreatedAt: Date;
  UpdatedAt: Date;
  RenewalStatus?: RenewalStatus | undefined;
  TargetName?: redacted.Redacted<string> | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
}
export type DelegationSummaryList = DelegationSummary[];
export interface ListDelegationsOutput {
  NextToken?: string | undefined;
  Delegations: DelegationSummary[];
}
export interface ListLinkedAccountsInput {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  DisplayName?: StringFilter[] | undefined;
}
export interface LinkedAccountSummary {
  LinkedAccountArn: string;
  DisplayName?: string | undefined;
  CreatedAt: Date;
  UpdatedAt: Date;
}
export type LinkedAccountSummaryList = LinkedAccountSummary[];
export interface ListLinkedAccountsOutput {
  NextToken?: string | undefined;
  LinkedAccounts: LinkedAccountSummary[];
}
export interface ListPackagesInput {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  Name?: StringFilter[] | undefined;
}
export interface PackageSummary {
  PackageArn: string;
  OwnerType: OwnerType;
  Name: string;
  Description?: string | undefined;
  CapabilityArns: string[];
  CreatedAt: Date;
  UpdatedAt: Date;
}
export type PackageSummaryList = PackageSummary[];
export interface ListPackagesOutput {
  NextToken?: string | undefined;
  Packages: PackageSummary[];
}
export type Arn = string;
export interface ListTagsForResourceInput {
  ResourceArn: string;
}
export interface ListTagsForResourceOutput {
  Tags?: { [key: string]: string | undefined } | undefined;
}
export interface PutAccessGroupPolicyInput {
  ClientToken?: string | undefined;
  AccessGroupArn: string;
  PolicyDocument: string;
}
export interface PutAccessGroupPolicyOutput {}
export interface RejectDelegationInput {
  ClientToken?: string | undefined;
  DelegationArn: string;
  StatusReason?: redacted.Redacted<string> | undefined;
}
export interface RejectDelegationOutput {
  Delegation: DelegationTransition;
}
export interface RejectDelegationRenewalInput {
  ClientToken?: string | undefined;
  DelegationArn: string;
  StatusReason?: redacted.Redacted<string> | undefined;
}
export interface RejectDelegationRenewalOutput {
  Delegation: DelegationTransition;
}
export interface RevokeDelegationInput {
  ClientToken?: string | undefined;
  DelegationArn: string;
  StatusReason?: redacted.Redacted<string> | undefined;
}
export interface RevokeDelegationOutput {
  Delegation: DelegationTransition;
}
export interface TagResourceInput {
  ClientToken?: string | undefined;
  ResourceArn: string;
  Tags: { [key: string]: string | undefined };
}
export interface TagResourceOutput {}
export type TagKeyList = string[];
export interface UntagResourceInput {
  ClientToken?: string | undefined;
  ResourceArn: string;
  TagKeys: string[];
}
export interface UntagResourceOutput {}
export interface UpdateAccessGroupInput {
  ClientToken?: string | undefined;
  AccessGroupArn: string;
  Name?: string | undefined;
  Description?: string | undefined;
}
export interface UpdateAccessGroupOutput {
  AccessGroup: AccessGroupDetail;
}
export interface UpdateLinkedAccountInput {
  ClientToken?: string | undefined;
  LinkedAccountArn: string;
  DisplayName?: string | undefined;
}
export interface UpdateLinkedAccountOutput {
  LinkedAccount: LinkedAccountDetail;
}
export interface UpdateSettingsInput {
  ClientToken?: string | undefined;
  SessionContextMapping: SessionContextMapping;
}
export interface UpdateSettingsOutput {
  Settings: SettingsDetail;
}
export type ErrorMessage = string;
export type ResourceType =
  | "ACCESS_GROUP"
  | "CAPABILITY"
  | "CAPABILITY_GRANT"
  | "CAPABILITY_GRANT_ASSOCIATION"
  | "DELEGATION"
  | "LINKED_ACCOUNT"
  | "PACKAGE"
  | (string & {});
export type AcceptDelegationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Accepts a delegation that was offered to your account or organization. Only the customer that the delegation targets can call this operation, and only while the delegation is `REQUESTED`. If the delegation is already `ACCEPTED`, the operation returns it unchanged. For any other status, the operation fails with `ConflictException`.
 *
 * You must have permission to create and view CloudFormation stacks and stack sets and to create the IAM CODA service-linked role in the target account. For an organization or OU target, you must call from the organization's management account and have permission to view the organization, list the accounts in each OU, and activate trusted access for CloudFormation StackSets, which this operation activates if it is not active. If provisioning cannot start, the operation fails with `ValidationException` or `ConflictException`. If acceptance would exceed the service provider's quota for active delegations, the operation fails with `ServiceQuotaExceededException`. In all cases, the delegation remains `REQUESTED`.
 *
 * After acceptance, IAM CODA creates a capability grant for each capability in the delegated package in each account that the delegation covers, and associates the grants with the delegation's default access group.
 */
export const acceptDelegation: API.OperationMethod<
  AcceptDelegationInput & RegionInput,
  AcceptDelegationOutput,
  AcceptDelegationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(176, __c44, 0) as any as S.Schema<AcceptDelegationInput>,
  output: __S(197, __c49, 1) as any as S.Schema<AcceptDelegationOutput>,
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
  operationName: "AcceptDelegation",
  telemetry: TELEMETRY,
  span: "AcceptDelegation",
}));

export type AcceptDelegationRenewalError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Accepts a pending renewal and changes the delegation's expiration to its `ProposedExpiresAt` value. Only the customer that the delegation targets can call this operation, and only while the delegation is `ACCEPTED`, has not expired, and has a pending renewal. Otherwise, the operation fails with `ConflictException`.
 */
export const acceptDelegationRenewal: API.OperationMethod<
  AcceptDelegationRenewalInput & RegionInput,
  AcceptDelegationRenewalOutput,
  AcceptDelegationRenewalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(200, __c50, 0) as any as S.Schema<AcceptDelegationRenewalInput>,
  output: __S(197, __c49, 1) as any as S.Schema<AcceptDelegationRenewalOutput>,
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
  operationName: "AcceptDelegationRenewal",
  telemetry: TELEMETRY,
  span: "AcceptDelegationRenewal",
}));

export type AssociateCapabilityGrantError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Associates a capability grant with an access group. The capability grant must be `ACTIVE`.
 */
export const associateCapabilityGrant: API.OperationMethod<
  AssociateCapabilityGrantInput & RegionInput,
  AssociateCapabilityGrantOutput,
  AssociateCapabilityGrantError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(204, __c51, 0) as any as S.Schema<AssociateCapabilityGrantInput>,
  output: __S(208, __c52, 0) as any as S.Schema<AssociateCapabilityGrantOutput>,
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
  operationName: "AssociateCapabilityGrant",
  telemetry: TELEMETRY,
  span: "AssociateCapabilityGrant",
}));

export type CancelDelegationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Cancels a delegation that you offered. Only the service provider that created the delegation can call this operation, and only while the delegation is `REQUESTED`. If the delegation is already `CANCELLED`, the operation returns it unchanged. For any other status, the operation fails with `ConflictException`.
 */
export const cancelDelegation: API.OperationMethod<
  CancelDelegationInput & RegionInput,
  CancelDelegationOutput,
  CancelDelegationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<CancelDelegationInput>,
  output: __S(8, __c2, 0) as any as S.Schema<CancelDelegationOutput>,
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
  operationName: "CancelDelegation",
  telemetry: TELEMETRY,
  span: "CancelDelegation",
}));

export type CreateAccessGroupError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an access group. The default resource policy of the access group allows principals in your account to call the IssueGrantContext operation of IAM CODA Access if their identity-based policies also allow it.
 */
export const createAccessGroup: API.OperationMethod<
  CreateAccessGroupInput & RegionInput,
  CreateAccessGroupOutput,
  CreateAccessGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(16, __c4, 0) as any as S.Schema<CreateAccessGroupInput>,
  output: __S(21, __c5, 1) as any as S.Schema<CreateAccessGroupOutput>,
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
  operationName: "CreateAccessGroup",
  telemetry: TELEMETRY,
  span: "CreateAccessGroup",
}));

export type CreateCapabilityError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a capability: a permission template that you can bundle in a package and delegate. If the request would exceed your quota for capabilities, the operation fails with `ServiceQuotaExceededException`.
 */
export const createCapability: API.OperationMethod<
  CreateCapabilityInput & RegionInput,
  CreateCapabilityOutput,
  CreateCapabilityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(24, __c6, 0) as any as S.Schema<CreateCapabilityInput>,
  output: __S(31, __c7, 3) as any as S.Schema<CreateCapabilityOutput>,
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
  operationName: "CreateCapability",
  telemetry: TELEMETRY,
  span: "CreateCapability",
}));

export type CreateDelegationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Offers a package of capabilities to a customer account, or to an organization or organizational units (OUs) in Organizations. Your account must have an eligible Amazon Web Services Support plan; otherwise, the operation fails with `AccessDeniedException`. The delegation starts in `REQUESTED` status. If the customer does not accept or reject it within 7 days, it moves to `REQUEST_EXPIRED`. If the request would exceed your quota for pending delegations, or for the rate of delegations offered to the same target account, the operation fails with `ServiceQuotaExceededException`.
 */
export const createDelegation: API.OperationMethod<
  CreateDelegationInput & RegionInput,
  CreateDelegationOutput,
  CreateDelegationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c8, 0) as any as S.Schema<CreateDelegationInput>,
  output: __S(8, __c2, 0) as any as S.Schema<CreateDelegationOutput>,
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
  operationName: "CreateDelegation",
  telemetry: TELEMETRY,
  span: "CreateDelegation",
}));

export type CreateDelegationRenewalError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Proposes a new expiration date for a delegation. Only the service provider that created the delegation can call this operation, and only while the delegation is `ACCEPTED`, has not expired, and has no pending renewal. Otherwise, the operation fails with `ConflictException`. Your account must have an eligible Amazon Web Services Support plan; otherwise, the operation fails with `AccessDeniedException`.
 *
 * The customer responds with AcceptDelegationRenewal or RejectDelegationRenewal. While the renewal is pending, the delegation's `RenewalStatus` is `PENDING_RENEWAL` and its `Status` does not change. You cannot replace a pending renewal; propose a new one after the customer accepts or rejects it.
 */
export const createDelegationRenewal: API.OperationMethod<
  CreateDelegationRenewalInput & RegionInput,
  CreateDelegationRenewalOutput,
  CreateDelegationRenewalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(36, __c9, 0) as any as S.Schema<CreateDelegationRenewalInput>,
  output: __S(8, __c2, 0) as any as S.Schema<CreateDelegationRenewalOutput>,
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
  operationName: "CreateDelegationRenewal",
  telemetry: TELEMETRY,
  span: "CreateDelegationRenewal",
}));

export type CreatePackageError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a package bundling one or more capabilities.
 */
export const createPackage: API.OperationMethod<
  CreatePackageInput & RegionInput,
  CreatePackageOutput,
  CreatePackageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(40, __c10, 0) as any as S.Schema<CreatePackageInput>,
  output: __S(45, __c11, 1) as any as S.Schema<CreatePackageOutput>,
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
  operationName: "CreatePackage",
  telemetry: TELEMETRY,
  span: "CreatePackage",
}));

export type DeleteAccessGroupError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the specified access group. If capability grants are associated with the access group, or a delegation in `REQUESTED`, `ACCEPTED`, or `SUSPENDED` status references it, the operation fails with `ConflictException`.
 */
export const deleteAccessGroup: API.OperationMethod<
  DeleteAccessGroupInput & RegionInput,
  DeleteAccessGroupOutput,
  DeleteAccessGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(48, __c12, 0) as any as S.Schema<DeleteAccessGroupInput>,
  output: __S(208, __c52, 0) as any as S.Schema<DeleteAccessGroupOutput>,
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
  operationName: "DeleteAccessGroup",
  telemetry: TELEMETRY,
  span: "DeleteAccessGroup",
}));

export type DeleteCapabilityError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the specified capability. If a package includes the capability, or a delegation in `REQUESTED`, `ACCEPTED`, or `SUSPENDED` status references it, the operation fails with `ConflictException`. You cannot delete an Amazon Web Services managed capability.
 */
export const deleteCapability: API.OperationMethod<
  DeleteCapabilityInput & RegionInput,
  DeleteCapabilityOutput,
  DeleteCapabilityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(52, __c13, 0) as any as S.Schema<DeleteCapabilityInput>,
  output: __S(208, __c52, 0) as any as S.Schema<DeleteCapabilityOutput>,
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
  operationName: "DeleteCapability",
  telemetry: TELEMETRY,
  span: "DeleteCapability",
}));

export type DeletePackageError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the specified package. If a delegation in `REQUESTED`, `ACCEPTED`, or `SUSPENDED` status references it, the operation fails with `ConflictException`.
 */
export const deletePackage: API.OperationMethod<
  DeletePackageInput & RegionInput,
  DeletePackageOutput,
  DeletePackageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(56, __c14, 0) as any as S.Schema<DeletePackageInput>,
  output: __S(208, __c52, 0) as any as S.Schema<DeletePackageOutput>,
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
  operationName: "DeletePackage",
  telemetry: TELEMETRY,
  span: "DeletePackage",
}));

export type DisassociateCapabilityGrantError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Disassociates a capability grant from an access group. If the capability grant is not associated with the access group, the operation fails with `ResourceNotFoundException`.
 */
export const disassociateCapabilityGrant: API.OperationMethod<
  DisassociateCapabilityGrantInput & RegionInput,
  DisassociateCapabilityGrantOutput,
  DisassociateCapabilityGrantError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(60, __c15, 0) as any as S.Schema<DisassociateCapabilityGrantInput>,
  output: __S(208, __c52, 0) as any as S.Schema<DisassociateCapabilityGrantOutput>,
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
  operationName: "DisassociateCapabilityGrant",
  telemetry: TELEMETRY,
  span: "DisassociateCapabilityGrant",
}));

export type GetAccessGroupError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the specified access group.
 */
export const getAccessGroup: API.OperationMethod<
  GetAccessGroupInput & RegionInput,
  GetAccessGroupOutput,
  GetAccessGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c16, 0) as any as S.Schema<GetAccessGroupInput>,
  output: __S(21, __c5, 1) as any as S.Schema<GetAccessGroupOutput>,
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
  operationName: "GetAccessGroup",
  telemetry: TELEMETRY,
  span: "GetAccessGroup",
}));

export type GetAccessGroupPolicyError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the resource policy of the specified access group.
 */
export const getAccessGroupPolicy: API.OperationMethod<
  GetAccessGroupPolicyInput & RegionInput,
  GetAccessGroupPolicyOutput,
  GetAccessGroupPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(68, __c17, 0) as any as S.Schema<GetAccessGroupPolicyInput>,
  output: __S(69, __c17, 1) as any as S.Schema<GetAccessGroupPolicyOutput>,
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
  operationName: "GetAccessGroupPolicy",
  telemetry: TELEMETRY,
  span: "GetAccessGroupPolicy",
}));

export type GetCapabilityError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the specified capability.
 */
export const getCapability: API.OperationMethod<
  GetCapabilityInput & RegionInput,
  GetCapabilityOutput,
  GetCapabilityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(72, __c18, 0) as any as S.Schema<GetCapabilityInput>,
  output: __S(31, __c7, 3) as any as S.Schema<GetCapabilityOutput>,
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
  operationName: "GetCapability",
  telemetry: TELEMETRY,
  span: "GetCapability",
}));

export type GetCapabilityGrantError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the specified capability grant.
 */
export const getCapabilityGrant: API.OperationMethod<
  GetCapabilityGrantInput & RegionInput,
  GetCapabilityGrantOutput,
  GetCapabilityGrantError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(76, __c19, 0) as any as S.Schema<GetCapabilityGrantInput>,
  output: __S(78, __c19, 2) as any as S.Schema<GetCapabilityGrantOutput>,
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
  operationName: "GetCapabilityGrant",
  telemetry: TELEMETRY,
  span: "GetCapabilityGrant",
}));

export type GetDelegationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the specified delegation, including the permissions that each capability provisions.
 */
export const getDelegation: API.OperationMethod<
  GetDelegationInput & RegionInput,
  GetDelegationOutput,
  GetDelegationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(80, __c20, 0) as any as S.Schema<GetDelegationInput>,
  output: __S(83, __c20, 3) as any as S.Schema<GetDelegationOutput>,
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
  operationName: "GetDelegation",
  telemetry: TELEMETRY,
  span: "GetDelegation",
}));

export type GetLinkedAccountError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the specified linked account.
 */
export const getLinkedAccount: API.OperationMethod<
  GetLinkedAccountInput & RegionInput,
  GetLinkedAccountOutput,
  GetLinkedAccountError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(84, __c21, 0) as any as S.Schema<GetLinkedAccountInput>,
  output: __S(89, __c22, 1) as any as S.Schema<GetLinkedAccountOutput>,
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
  operationName: "GetLinkedAccount",
  telemetry: TELEMETRY,
  span: "GetLinkedAccount",
}));

export type GetPackageError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the specified package.
 */
export const getPackage: API.OperationMethod<
  GetPackageInput & RegionInput,
  GetPackageOutput,
  GetPackageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(92, __c23, 0) as any as S.Schema<GetPackageInput>,
  output: __S(45, __c11, 1) as any as S.Schema<GetPackageOutput>,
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
  operationName: "GetPackage",
  telemetry: TELEMETRY,
  span: "GetPackage",
}));

export type GetSettingsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the settings of your service provider account, including the session context mapping.
 */
export const getSettings: API.OperationMethod<
  GetSettingsInput & RegionInput,
  GetSettingsOutput,
  GetSettingsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c24, 0) as any as S.Schema<GetSettingsInput>,
  output: __S(97, __c24, 1) as any as S.Schema<GetSettingsOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSettings",
  telemetry: TELEMETRY,
  span: "GetSettings",
}));

export type ListAccessGroupsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists your access groups.
 */
export const listAccessGroups: API.PaginatedOperationMethod<
  ListAccessGroupsInput & RegionInput,
  ListAccessGroupsOutput,
  ListAccessGroupsError,
  Credentials | HttpClient.HttpClient,
  AccessGroupSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(104, __c26, 0) as any as S.Schema<ListAccessGroupsInput>,
  output: __S(107, __c26, 3) as any as S.Schema<ListAccessGroupsOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAccessGroups",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "AccessGroups",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAccessGroups",
})) as any;

export type ListCapabilitiesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists your capabilities or Amazon Web Services managed capabilities.
 */
export const listCapabilities: API.PaginatedOperationMethod<
  ListCapabilitiesInput & RegionInput,
  ListCapabilitiesOutput,
  ListCapabilitiesError,
  Credentials | HttpClient.HttpClient,
  CapabilitySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(112, __c28, 0) as any as S.Schema<ListCapabilitiesInput>,
  output: __S(115, __c28, 3) as any as S.Schema<ListCapabilitiesOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCapabilities",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Capabilities",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCapabilities",
})) as any;

export type ListCapabilityGrantsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists your capability grants. The target account of a delegation can list that delegation's grants; see `CapabilityArn`.
 */
export const listCapabilityGrants: API.PaginatedOperationMethod<
  ListCapabilityGrantsInput & RegionInput,
  ListCapabilityGrantsOutput,
  ListCapabilityGrantsError,
  Credentials | HttpClient.HttpClient,
  CapabilityGrantSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(120, __c30, 0) as any as S.Schema<ListCapabilityGrantsInput>,
  output: __S(123, __c30, 3) as any as S.Schema<ListCapabilityGrantsOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCapabilityGrants",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "CapabilityGrants",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCapabilityGrants",
})) as any;

export type ListDelegationsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the delegations that you offered (`OUTGOING`) or that target your account (`INCOMING`).
 */
export const listDelegations: API.PaginatedOperationMethod<
  ListDelegationsInput & RegionInput,
  ListDelegationsOutput,
  ListDelegationsError,
  Credentials | HttpClient.HttpClient,
  DelegationSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(124, __c31, 0) as any as S.Schema<ListDelegationsInput>,
  output: __S(127, __c31, 3) as any as S.Schema<ListDelegationsOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDelegations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Delegations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDelegations",
})) as any;

export type ListLinkedAccountsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists your linked accounts, which are the accounts that you have capability grants for.
 */
export const listLinkedAccounts: API.PaginatedOperationMethod<
  ListLinkedAccountsInput & RegionInput,
  ListLinkedAccountsOutput,
  ListLinkedAccountsError,
  Credentials | HttpClient.HttpClient,
  LinkedAccountSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(128, __c32, 0) as any as S.Schema<ListLinkedAccountsInput>,
  output: __S(131, __c32, 3) as any as S.Schema<ListLinkedAccountsOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListLinkedAccounts",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "LinkedAccounts",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListLinkedAccounts",
})) as any;

export type ListPackagesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists your packages.
 */
export const listPackages: API.PaginatedOperationMethod<
  ListPackagesInput & RegionInput,
  ListPackagesOutput,
  ListPackagesError,
  Credentials | HttpClient.HttpClient,
  PackageSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(132, __c33, 0) as any as S.Schema<ListPackagesInput>,
  output: __S(135, __c33, 3) as any as S.Schema<ListPackagesOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPackages",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Packages",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPackages",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the tags attached to the specified resource.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceInput & RegionInput,
  ListTagsForResourceOutput,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(136, __c34, 0) as any as S.Schema<ListTagsForResourceInput>,
  output: __S(137, __c34, 1) as any as S.Schema<ListTagsForResourceOutput>,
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

export type PutAccessGroupPolicyError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Sets the resource policy of the specified access group. The change can take a short time to apply to calls to the IssueGrantContext operation of IAM CODA Access.
 *
 * An empty policy document resets the access group to its default policy, which allows principals in the owning account to call that operation if their identity-based policies also allow it.
 */
export const putAccessGroupPolicy: API.OperationMethod<
  PutAccessGroupPolicyInput & RegionInput,
  PutAccessGroupPolicyOutput,
  PutAccessGroupPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(140, __c35, 0) as any as S.Schema<PutAccessGroupPolicyInput>,
  output: __S(208, __c52, 0) as any as S.Schema<PutAccessGroupPolicyOutput>,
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
  operationName: "PutAccessGroupPolicy",
  telemetry: TELEMETRY,
  span: "PutAccessGroupPolicy",
}));

export type RejectDelegationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Rejects a delegation that was offered to your account or organization. Only the customer that the delegation targets can call this operation, and only while the delegation is `REQUESTED`. If the delegation is already `REJECTED`, the operation returns it unchanged. For any other status, the operation fails with `ConflictException`.
 */
export const rejectDelegation: API.OperationMethod<
  RejectDelegationInput & RegionInput,
  RejectDelegationOutput,
  RejectDelegationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(144, __c36, 0) as any as S.Schema<RejectDelegationInput>,
  output: __S(197, __c49, 1) as any as S.Schema<RejectDelegationOutput>,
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
  operationName: "RejectDelegation",
  telemetry: TELEMETRY,
  span: "RejectDelegation",
}));

export type RejectDelegationRenewalError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Rejects a pending renewal. The delegation keeps its current `ExpiresAt` value. Only the customer that the delegation targets can call this operation, and only while the delegation is `ACCEPTED` and has a pending renewal. Otherwise, the operation fails with `ConflictException`.
 */
export const rejectDelegationRenewal: API.OperationMethod<
  RejectDelegationRenewalInput & RegionInput,
  RejectDelegationRenewalOutput,
  RejectDelegationRenewalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(148, __c37, 0) as any as S.Schema<RejectDelegationRenewalInput>,
  output: __S(197, __c49, 1) as any as S.Schema<RejectDelegationRenewalOutput>,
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
  operationName: "RejectDelegationRenewal",
  telemetry: TELEMETRY,
  span: "RejectDelegationRenewal",
}));

export type RevokeDelegationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Revokes a delegation. Only the service provider that created the delegation or the customer that it targets can call this operation, and only while the delegation is `ACCEPTED`. If the delegation is already `REVOKED`, the operation returns it unchanged. For any other status, the operation fails with `ConflictException`.
 */
export const revokeDelegation: API.OperationMethod<
  RevokeDelegationInput & RegionInput,
  RevokeDelegationOutput,
  RevokeDelegationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(152, __c38, 0) as any as S.Schema<RevokeDelegationInput>,
  output: __S(197, __c49, 1) as any as S.Schema<RevokeDelegationOutput>,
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
  operationName: "RevokeDelegation",
  telemetry: TELEMETRY,
  span: "RevokeDelegation",
}));

export type TagResourceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Adds or overwrites tags on the specified resource.
 */
export const tagResource: API.OperationMethod<
  TagResourceInput & RegionInput,
  TagResourceOutput,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(156, __c39, 0) as any as S.Schema<TagResourceInput>,
  output: __S(208, __c52, 0) as any as S.Schema<TagResourceOutput>,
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
  operationName: "TagResource",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type UntagResourceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes the specified tags from the specified resource.
 */
export const untagResource: API.OperationMethod<
  UntagResourceInput & RegionInput,
  UntagResourceOutput,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c40, 0) as any as S.Schema<UntagResourceInput>,
  output: __S(208, __c52, 0) as any as S.Schema<UntagResourceOutput>,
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
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateAccessGroupError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the name or description of the specified access group.
 */
export const updateAccessGroup: API.OperationMethod<
  UpdateAccessGroupInput & RegionInput,
  UpdateAccessGroupOutput,
  UpdateAccessGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(164, __c41, 0) as any as S.Schema<UpdateAccessGroupInput>,
  output: __S(21, __c5, 1) as any as S.Schema<UpdateAccessGroupOutput>,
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
  operationName: "UpdateAccessGroup",
  telemetry: TELEMETRY,
  span: "UpdateAccessGroup",
}));

export type UpdateLinkedAccountError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the display name of the specified linked account.
 */
export const updateLinkedAccount: API.OperationMethod<
  UpdateLinkedAccountInput & RegionInput,
  UpdateLinkedAccountOutput,
  UpdateLinkedAccountError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(168, __c42, 0) as any as S.Schema<UpdateLinkedAccountInput>,
  output: __S(89, __c22, 1) as any as S.Schema<UpdateLinkedAccountOutput>,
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
  operationName: "UpdateLinkedAccount",
  telemetry: TELEMETRY,
  span: "UpdateLinkedAccount",
}));

export type UpdateSettingsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Replaces the session context mapping of your service provider account. The operation replaces the entire mapping.
 */
export const updateSettings: API.OperationMethod<
  UpdateSettingsInput & RegionInput,
  UpdateSettingsOutput,
  UpdateSettingsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(172, __c43, 0) as any as S.Schema<UpdateSettingsInput>,
  output: __S(173, __c43, 1) as any as S.Schema<UpdateSettingsOutput>,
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
  operationName: "UpdateSettings",
  telemetry: TELEMETRY,
  span: "UpdateSettings",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          DelegationArn: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CancelDelegationInput" });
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
      return S.suspend(() => S.Struct({ Delegation: __S(12, __c3, 0) })).annotate({
        identifier: "CancelDelegationOutput",
      });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DelegationArn: S.String,
          PackageArn: S.String,
          TargetAccountId: S.String,
          Status: S.String,
          StatusReason: S.optional(SensitiveString),
          Description: S.optional(S.String),
          ExpiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          AcceptedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          RevokedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          RenewalStatus: S.optional(S.String),
          ProposedExpiresAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          DefaultAccessGroupArn: S.optional(S.String),
          Target: __S(195, __c48, 3),
          TargetName: S.optional(SensitiveString),
          Message: S.optional(SensitiveString),
          Tags: S.optional(__S(4, __c1, 0)),
          RoleTags: S.optional(__S(4, __c1, 0)),
          AcceptanceAcknowledgments: S.optional(__S(192, __c48, 0)),
        }),
      ).annotate({ identifier: "DelegationDetail" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          Name: S.String,
          Description: S.optional(S.String),
          Tags: S.optional(__S(4, __c1, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateAccessGroupInput" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AccessGroupArn: S.String,
          Name: S.String,
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          Description: S.optional(S.String),
          Tags: S.optional(__S(4, __c1, 0)),
        }),
      ).annotate({ identifier: "AccessGroupDetail" });
    case 1:
      return S.suspend(() => S.Struct({ AccessGroup: __S(20, __c5, 0) })).annotate({
        identifier: "CreateAccessGroupOutput",
      });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          Name: S.String,
          Type: S.String,
          Description: S.optional(S.String),
          DefaultRoleName: S.optional(S.String),
          ManagedPolicyArns: S.optional(__S(188, __c47, 0)),
          PolicyDocument: S.optional(S.String),
          ParameterDefinitions: S.optional(__S(29, __c7, 1)),
          Tags: S.optional(__S(4, __c1, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateCapabilityInput" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Type: S.String,
          Description: S.String,
          IsRequired: S.Boolean,
          Source: S.String,
        }),
      ).annotate({ identifier: "CapabilityParameterDefinition" });
    case 1:
      return S.Array(__S(28, __c7, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          CapabilityArn: S.String,
          OwnerType: S.String,
          Name: S.String,
          Description: S.optional(S.String),
          Type: S.String,
          DefaultRoleName: S.optional(S.String),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          ManagedPolicyArns: S.optional(__S(188, __c47, 0)),
          PolicyDocument: S.optional(S.String),
          ParameterDefinitions: S.optional(__S(29, __c7, 1)),
          Tags: S.optional(__S(4, __c1, 0)),
        }),
      ).annotate({ identifier: "CapabilityDetail" });
    case 3:
      return S.suspend(() => S.Struct({ Capability: __S(30, __c7, 2) })).annotate({
        identifier: "CreateCapabilityOutput",
      });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          PackageArn: S.String,
          DefaultAccessGroupArn: S.String,
          Target: __S(195, __c48, 3),
          TargetName: S.optional(SensitiveString),
          ExpiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          Message: S.optional(SensitiveString),
          Description: S.optional(S.String),
          CapabilityParameters: S.optional(__S(181, __c45, 1)),
          RoleTags: S.optional(__S(4, __c1, 0)),
          Tags: S.optional(__S(4, __c1, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDelegationInput" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          DelegationArn: S.String,
          ProposedExpiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          Message: S.optional(SensitiveString),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDelegationRenewalInput" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          Name: S.String,
          CapabilityArns: __S(188, __c47, 0),
          Description: S.optional(S.String),
          Tags: S.optional(__S(4, __c1, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreatePackageInput" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PackageArn: S.String,
          OwnerType: S.String,
          Name: S.String,
          Description: S.optional(S.String),
          CapabilityArns: __S(188, __c47, 0),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          Tags: S.optional(__S(4, __c1, 0)),
        }),
      ).annotate({ identifier: "PackageDetail" });
    case 1:
      return S.suspend(() => S.Struct({ Package: __S(44, __c11, 0) })).annotate({
        identifier: "CreatePackageOutput",
      });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          AccessGroupArn: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteAccessGroupInput" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          CapabilityArn: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteCapabilityInput" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          PackageArn: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeletePackageInput" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          AccessGroupArn: S.String,
          CapabilityGrantArn: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DisassociateCapabilityGrantInput" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccessGroupArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAccessGroupInput" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccessGroupArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAccessGroupPolicyInput" });
    case 1:
      return S.suspend(() => S.Struct({ PolicyDocument: S.String })).annotate({
        identifier: "GetAccessGroupPolicyOutput",
      });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CapabilityArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetCapabilityInput" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CapabilityGrantArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetCapabilityGrantInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CapabilityGrantArn: S.String,
          DelegationArn: S.String,
          CapabilityArn: S.String,
          LinkedAccountArn: S.String,
          Type: S.String,
          Status: S.String,
          ExpiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          RoleArn: S.optional(S.String),
          Parameters: S.optional(__S(185, __c46, 1)),
          Tags: S.optional(__S(4, __c1, 0)),
        }),
      ).annotate({ identifier: "CapabilityGrantDetail" });
    case 2:
      return S.suspend(() => S.Struct({ CapabilityGrant: __S(77, __c19, 1) })).annotate({
        identifier: "GetCapabilityGrantOutput",
      });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DelegationArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetDelegationInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CapabilityArn: S.String,
          CapabilityName: S.optional(S.String),
          Description: S.optional(S.String),
          GrantType: S.optional(S.String),
          RoleName: S.optional(S.String),
          Parameters: S.optional(__S(185, __c46, 1)),
          ManagedPolicyArns: S.optional(__S(188, __c47, 0)),
          PolicyDocument: S.optional(S.String),
        }),
      ).annotate({ identifier: "DelegationCapability" });
    case 2:
      return S.Array(__S(81, __c20, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Delegation: __S(12, __c3, 0), Capabilities: S.optional(__S(82, __c20, 2)) }),
      ).annotate({ identifier: "GetDelegationOutput" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ LinkedAccountArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetLinkedAccountInput" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          LinkedAccountArn: S.String,
          DisplayName: S.optional(S.String),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          Tags: S.optional(__S(4, __c1, 0)),
        }),
      ).annotate({ identifier: "LinkedAccountDetail" });
    case 1:
      return S.suspend(() => S.Struct({ LinkedAccount: __S(88, __c22, 0) })).annotate({
        identifier: "GetLinkedAccountOutput",
      });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PackageArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetPackageInput" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetSettingsInput" });
    case 1:
      return S.suspend(() => S.Struct({ Settings: S.optional(__S(101, __c25, 1)) })).annotate({
        identifier: "GetSettingsOutput",
      });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OperatorEntity: S.String,
          OperatorDepartment: S.optional(S.String),
          OperatorTeam: S.optional(S.String),
          Operator: S.String,
        }),
      ).annotate({ identifier: "SessionContextMapping" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SessionContextMapping: __S(100, __c25, 0),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "SettingsDetail" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          Name: S.optional(__S(109, __c27, 1)),
          CapabilityGrantArn: S.optional(__S(109, __c27, 1)),
          LinkedAccountArn: S.optional(__S(109, __c27, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAccessGroupsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AccessGroupArn: S.String,
          Name: S.String,
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "AccessGroupSummary" });
    case 2:
      return S.Array(__S(105, __c26, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), AccessGroups: __S(106, __c26, 2) }),
      ).annotate({ identifier: "ListAccessGroupsOutput" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Comparison: S.String, Value: S.optional(S.String) }),
      ).annotate({ identifier: "StringFilter" });
    case 1:
      return S.Array(__S(108, __c27, 0));
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          OwnerType: S.String,
          Name: S.optional(__S(109, __c27, 1)),
          Type: S.optional(__S(117, __c29, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListCapabilitiesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CapabilityArn: S.String,
          OwnerType: S.String,
          Name: S.String,
          Description: S.optional(S.String),
          Type: S.String,
          DefaultRoleName: S.optional(S.String),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "CapabilitySummary" });
    case 2:
      return S.Array(__S(113, __c28, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), Capabilities: __S(114, __c28, 2) }),
      ).annotate({ identifier: "ListCapabilitiesOutput" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Comparison: S.String, Value: S.optional(S.String) }),
      ).annotate({ identifier: "CapabilityTypeFilter" });
    case 1:
      return S.Array(__S(116, __c29, 0));
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          AccessGroupArn: S.optional(__S(109, __c27, 1)),
          CapabilityArn: S.optional(__S(109, __c27, 1)),
          DelegationArn: S.optional(__S(109, __c27, 1)),
          LinkedAccountArn: S.optional(__S(109, __c27, 1)),
          Status: S.optional(__S(117, __c29, 1)),
          Type: S.optional(__S(117, __c29, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListCapabilityGrantsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CapabilityGrantArn: S.String,
          DelegationArn: S.String,
          CapabilityArn: S.String,
          LinkedAccountArn: S.String,
          Type: S.String,
          Status: S.String,
          ExpiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "CapabilityGrantSummary" });
    case 2:
      return S.Array(__S(121, __c30, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), CapabilityGrants: __S(122, __c30, 2) }),
      ).annotate({ identifier: "ListCapabilityGrantsOutput" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          Direction: S.optional(S.String),
          Status: S.optional(__S(117, __c29, 1)),
          RenewalStatus: S.optional(__S(117, __c29, 1)),
          TargetAccountId: S.optional(__S(109, __c27, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListDelegationsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DelegationArn: S.String,
          PackageArn: S.String,
          TargetAccountId: S.String,
          Status: S.String,
          StatusReason: S.optional(SensitiveString),
          Description: S.optional(S.String),
          ExpiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          AcceptedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          RevokedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          RenewalStatus: S.optional(S.String),
          TargetName: S.optional(SensitiveString),
          Tags: S.optional(__S(4, __c1, 0)),
        }),
      ).annotate({ identifier: "DelegationSummary" });
    case 2:
      return S.Array(__S(125, __c31, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), Delegations: __S(126, __c31, 2) }),
      ).annotate({ identifier: "ListDelegationsOutput" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          DisplayName: S.optional(__S(109, __c27, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListLinkedAccountsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          LinkedAccountArn: S.String,
          DisplayName: S.optional(S.String),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "LinkedAccountSummary" });
    case 2:
      return S.Array(__S(129, __c32, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), LinkedAccounts: __S(130, __c32, 2) }),
      ).annotate({ identifier: "ListLinkedAccountsOutput" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          Name: S.optional(__S(109, __c27, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListPackagesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PackageArn: S.String,
          OwnerType: S.String,
          Name: S.String,
          Description: S.optional(S.String),
          CapabilityArns: __S(188, __c47, 0),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "PackageSummary" });
    case 2:
      return S.Array(__S(133, __c33, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), Packages: __S(134, __c33, 2) }),
      ).annotate({ identifier: "ListPackagesOutput" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListTagsForResourceInput" });
    case 1:
      return S.suspend(() => S.Struct({ Tags: S.optional(__S(4, __c1, 0)) })).annotate({
        identifier: "ListTagsForResourceOutput",
      });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          AccessGroupArn: S.String,
          PolicyDocument: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "PutAccessGroupPolicyInput" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          DelegationArn: S.String,
          StatusReason: S.optional(SensitiveString),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RejectDelegationInput" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          DelegationArn: S.String,
          StatusReason: S.optional(SensitiveString),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RejectDelegationRenewalInput" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          DelegationArn: S.String,
          StatusReason: S.optional(SensitiveString),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RevokeDelegationInput" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          ResourceArn: S.String,
          Tags: __S(4, __c1, 0),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "TagResourceInput" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          ResourceArn: S.String,
          TagKeys: __S(188, __c47, 0),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UntagResourceInput" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          AccessGroupArn: S.String,
          Name: S.optional(S.String),
          Description: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateAccessGroupInput" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          LinkedAccountArn: S.String,
          DisplayName: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateLinkedAccountInput" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          SessionContextMapping: __S(100, __c25, 0),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateSettingsInput" });
    case 1:
      return S.suspend(() => S.Struct({ Settings: __S(101, __c25, 1) })).annotate({
        identifier: "UpdateSettingsOutput",
      });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          DelegationArn: S.String,
          Acknowledgments: __S(192, __c48, 0),
          CapabilityParameters: S.optional(__S(181, __c45, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AcceptDelegationInput" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CapabilityArn: S.String,
          Parameters: S.optional(__S(185, __c46, 1)),
          RoleName: S.optional(S.String),
        }),
      ).annotate({ identifier: "DelegationCapabilityParameter" });
    case 1:
      return S.Array(__S(180, __c45, 0));
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Name: S.String, Value: SensitiveString })).annotate({
        identifier: "ParameterValue",
      });
    case 1:
      return S.Array(__S(184, __c46, 0));
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() => S.Struct({ ManagementAccountId: S.String })).annotate({
        identifier: "OrganizationTarget",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({ ManagementAccountId: S.String, OrganizationalUnitIds: __S(188, __c47, 0) }),
      ).annotate({ identifier: "OrganizationalUnitsTarget" });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ Account: S.String }),
        /*@__PURE__*/ S.Struct({ Organization: __S(193, __c48, 1) }),
        /*@__PURE__*/ S.Struct({ OrganizationalUnits: __S(194, __c48, 2) }),
      ]);
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DelegationArn: S.String,
          PackageArn: S.String,
          TargetAccountId: S.String,
          Status: S.String,
          StatusReason: S.optional(SensitiveString),
          Description: S.optional(S.String),
          ExpiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          AcceptedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          RevokedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          RenewalStatus: S.optional(S.String),
          Target: __S(195, __c48, 3),
          AcceptanceAcknowledgments: S.optional(__S(192, __c48, 0)),
        }),
      ).annotate({ identifier: "DelegationTransition" });
    case 1:
      return S.suspend(() => S.Struct({ Delegation: __S(196, __c49, 0) })).annotate({
        identifier: "AcceptDelegationOutput",
      });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          DelegationArn: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AcceptDelegationRenewalInput" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          AccessGroupArn: S.String,
          CapabilityGrantArn: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AssociateCapabilityGrantInput" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({
        identifier: "AssociateCapabilityGrantOutput",
      });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
