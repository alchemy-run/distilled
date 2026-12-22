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
  sdkId: "Route53Resolver",
  serviceShapeName: "Route53Resolver",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "route53resolver" });
const ver = /*@__PURE__*/ T.ServiceVersion("2018-04-01");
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
              `https://route53resolver-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            if (Region === "us-gov-east-1") {
              return e("https://route53resolver.us-gov-east-1.amazonaws.com");
            }
            if (Region === "us-gov-west-1") {
              return e("https://route53resolver.us-gov-west-1.amazonaws.com");
            }
            return e(
              `https://route53resolver-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            );
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(
              `https://route53resolver.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://route53resolver.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://route53resolver.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "Route53Resolver",
  service: "Route53Resolver",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()("AccessDeniedException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withAuthError) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()("ConflictException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InternalServiceErrorException
  extends /*@__PURE__*/ S.TaggedError<InternalServiceErrorException>()(
    "InternalServiceErrorException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class InvalidNextTokenException
  extends /*@__PURE__*/ S.TaggedError<InvalidNextTokenException>()("InvalidNextTokenException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InvalidParameterException
  extends /*@__PURE__*/ S.TaggedError<InvalidParameterException>()("InvalidParameterException", {
    message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
    FieldName: /*@__PURE__*/ S.optional(S.String),
  }) {}
export class InvalidPolicyDocument
  extends /*@__PURE__*/ S.TaggedError<InvalidPolicyDocument>()("InvalidPolicyDocument", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InvalidRequestException
  extends /*@__PURE__*/ S.TaggedError<InvalidRequestException>()("InvalidRequestException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InvalidTagException
  extends /*@__PURE__*/ S.TaggedError<InvalidTagException>()("InvalidTagException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class LimitExceededException
  extends /*@__PURE__*/ S.TaggedError<LimitExceededException>()("LimitExceededException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
    ResourceType: /*@__PURE__*/ S.optional(S.String),
  }).pipe(C.withThrottlingError, C.withRetryableError) {}
export class ResourceExistsException
  extends /*@__PURE__*/ S.TaggedError<ResourceExistsException>()("ResourceExistsException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
    ResourceType: /*@__PURE__*/ S.optional(S.String),
  }) {}
export class ResourceInUseException
  extends /*@__PURE__*/ S.TaggedError<ResourceInUseException>()("ResourceInUseException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
    ResourceType: /*@__PURE__*/ S.optional(S.String),
  }) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()("ResourceNotFoundException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
    ResourceType: /*@__PURE__*/ S.optional(S.String),
  }) {}
export class ResourceUnavailableException
  extends /*@__PURE__*/ S.TaggedError<ResourceUnavailableException>()(
    "ResourceUnavailableException",
    {
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      ResourceType: /*@__PURE__*/ S.optional(S.String),
    },
  ) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()("ThrottlingException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withThrottlingError, C.withRetryableError) {}
export class UnknownResourceException
  extends /*@__PURE__*/ S.TaggedError<UnknownResourceException>()("UnknownResourceException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()("ValidationException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export type CreatorRequestId = string;
export type ResourceId = string;
export type Priority = number;
export type Name = string;
export type MutationProtectionStatus = "ENABLED" | "DISABLED" | (string & {});
export type TagKey = string;
export type TagValue = string;
export interface Tag {
  Key: string;
  Value: string;
}
export type TagList = Tag[];
export interface AssociateFirewallRuleGroupRequest {
  CreatorRequestId?: string | undefined;
  FirewallRuleGroupId: string;
  VpcId: string;
  Priority: number;
  Name: string;
  MutationProtection?: MutationProtectionStatus | undefined;
  Tags?: Tag[] | undefined;
}
export type Arn = string;
export type ServicePrinciple = string;
export type FirewallRuleGroupAssociationStatus =
  | "COMPLETE"
  | "DELETING"
  | "UPDATING"
  | (string & {});
export type StatusMessage = string;
export type Rfc3339TimeString = string;
export interface FirewallRuleGroupAssociation {
  Id?: string | undefined;
  Arn?: string | undefined;
  FirewallRuleGroupId?: string | undefined;
  VpcId?: string | undefined;
  Name?: string | undefined;
  Priority?: number | undefined;
  MutationProtection?: MutationProtectionStatus | undefined;
  ManagedOwnerName?: string | undefined;
  Status?: FirewallRuleGroupAssociationStatus | undefined;
  StatusMessage?: string | undefined;
  CreatorRequestId?: string | undefined;
  CreationTime?: string | undefined;
  ModificationTime?: string | undefined;
}
export interface AssociateFirewallRuleGroupResponse {
  FirewallRuleGroupAssociation?: FirewallRuleGroupAssociation | undefined;
}
export type SubnetId = string;
export type Ip = string;
export type Ipv6 = string;
export interface IpAddressUpdate {
  IpId?: string | undefined;
  SubnetId?: string | undefined;
  Ip?: string | undefined;
  Ipv6?: string | undefined;
}
export interface AssociateResolverEndpointIpAddressRequest {
  ResolverEndpointId: string;
  IpAddress: IpAddressUpdate;
}
export type SecurityGroupIds = string[];
export type ResolverEndpointDirection =
  | "INBOUND"
  | "OUTBOUND"
  | "INBOUND_DELEGATION"
  | (string & {});
export type IpAddressCount = number;
export type ResolverEndpointStatus =
  | "CREATING"
  | "OPERATIONAL"
  | "UPDATING"
  | "AUTO_RECOVERING"
  | "ACTION_NEEDED"
  | "DELETING"
  | (string & {});
export type OutpostArn = string;
export type OutpostInstanceType = string;
export type ResolverEndpointType = "IPV6" | "IPV4" | "DUALSTACK" | (string & {});
export type Protocol = "DoH" | "Do53" | "DoH-FIPS" | (string & {});
export type ProtocolList = Protocol[];
export type RniEnhancedMetricsEnabled = boolean;
export type TargetNameServerMetricsEnabled = boolean;
export type Dns64Enabled = boolean;
export type Ipv6InternetAccessEnabled = boolean;
export interface ResolverEndpoint {
  Id?: string | undefined;
  CreatorRequestId?: string | undefined;
  Arn?: string | undefined;
  Name?: string | undefined;
  SecurityGroupIds?: string[] | undefined;
  Direction?: ResolverEndpointDirection | undefined;
  IpAddressCount?: number | undefined;
  HostVPCId?: string | undefined;
  Status?: ResolverEndpointStatus | undefined;
  StatusMessage?: string | undefined;
  CreationTime?: string | undefined;
  ModificationTime?: string | undefined;
  OutpostArn?: string | undefined;
  PreferredInstanceType?: string | undefined;
  ResolverEndpointType?: ResolverEndpointType | undefined;
  Protocols?: Protocol[] | undefined;
  RniEnhancedMetricsEnabled?: boolean | undefined;
  TargetNameServerMetricsEnabled?: boolean | undefined;
  Dns64Enabled?: boolean | undefined;
  Ipv6InternetAccessEnabled?: boolean | undefined;
}
export interface AssociateResolverEndpointIpAddressResponse {
  ResolverEndpoint?: ResolverEndpoint | undefined;
}
export interface AssociateResolverQueryLogConfigRequest {
  ResolverQueryLogConfigId: string;
  ResourceId: string;
}
export type ResolverQueryLogConfigAssociationStatus =
  | "CREATING"
  | "ACTIVE"
  | "ACTION_NEEDED"
  | "DELETING"
  | "FAILED"
  | (string & {});
export type ResolverQueryLogConfigAssociationError =
  | "NONE"
  | "DESTINATION_NOT_FOUND"
  | "ACCESS_DENIED"
  | "INTERNAL_SERVICE_ERROR"
  | (string & {});
export type ResolverQueryLogConfigAssociationErrorMessage = string;
export interface ResolverQueryLogConfigAssociation {
  Id?: string | undefined;
  ResolverQueryLogConfigId?: string | undefined;
  ResourceId?: string | undefined;
  Status?: ResolverQueryLogConfigAssociationStatus | undefined;
  Error?: ResolverQueryLogConfigAssociationError | undefined;
  ErrorMessage?: string | undefined;
  CreationTime?: string | undefined;
}
export interface AssociateResolverQueryLogConfigResponse {
  ResolverQueryLogConfigAssociation?: ResolverQueryLogConfigAssociation | undefined;
}
export interface AssociateResolverRuleRequest {
  ResolverRuleId: string;
  Name?: string | undefined;
  VPCId: string;
}
export type ResolverRuleAssociationStatus =
  | "CREATING"
  | "COMPLETE"
  | "DELETING"
  | "FAILED"
  | "OVERRIDDEN"
  | (string & {});
export interface ResolverRuleAssociation {
  Id?: string | undefined;
  ResolverRuleId?: string | undefined;
  Name?: string | undefined;
  VPCId?: string | undefined;
  Status?: ResolverRuleAssociationStatus | undefined;
  StatusMessage?: string | undefined;
}
export interface AssociateResolverRuleResponse {
  ResolverRuleAssociation?: ResolverRuleAssociation | undefined;
}
export type Action = "ALLOW" | "BLOCK" | "ALERT" | (string & {});
export type BlockResponse = "NODATA" | "NXDOMAIN" | "OVERRIDE" | (string & {});
export type BlockOverrideDomain = string;
export type BlockOverrideDnsType = "CNAME" | (string & {});
export type BlockOverrideTtl = number;
export type FirewallDomainRedirectionAction =
  | "INSPECT_REDIRECTION_DOMAIN"
  | "TRUST_REDIRECTION_DOMAIN"
  | (string & {});
export type Qtype = string;
export type DnsThreatProtection = "DGA" | "DNS_TUNNELING" | "DICTIONARY_DGA" | (string & {});
export type ConfidenceThreshold = "LOW" | "MEDIUM" | "HIGH" | (string & {});
export type PartnerValue = string;
export interface PartnerThreatProtectionConfig {
  Partner: string;
}
export type FirewallAdvancedContentCategoryValue = string;
export interface FirewallAdvancedContentCategoryConfig {
  Category: string;
}
export type FirewallAdvancedThreatCategoryValue = string;
export interface FirewallAdvancedThreatCategoryConfig {
  Category: string;
}
export type DnsThreatProtectionRuleTypeValue = string;
export interface DnsThreatProtectionRuleTypeConfig {
  Value: string;
  ConfidenceThreshold: ConfidenceThreshold;
}
export type InitialDataTimeframeHours = number;
export interface AutoAllowlistConfig {
  InitialDataTimeframeHours: number;
  ImportFromFirewallDomainListId?: string | undefined;
  AutoAllowlistFirewallDomainListId?: string | undefined;
}
export interface FirewallRuleType {
  PartnerThreatProtection?: PartnerThreatProtectionConfig | undefined;
  FirewallAdvancedContentCategory?: FirewallAdvancedContentCategoryConfig | undefined;
  FirewallAdvancedThreatCategory?: FirewallAdvancedThreatCategoryConfig | undefined;
  DnsThreatProtection?: DnsThreatProtectionRuleTypeConfig | undefined;
  AutoAllowlist?: AutoAllowlistConfig | undefined;
}
export interface CreateFirewallRuleEntry {
  CreatorRequestId: string;
  FirewallRuleGroupId: string;
  FirewallDomainListId?: string | undefined;
  Priority: number;
  Action: Action;
  BlockResponse?: BlockResponse | undefined;
  BlockOverrideDomain?: string | undefined;
  BlockOverrideDnsType?: BlockOverrideDnsType | undefined;
  BlockOverrideTtl?: number | undefined;
  Name: string;
  FirewallDomainRedirectionAction?: FirewallDomainRedirectionAction | undefined;
  Qtype?: string | undefined;
  DnsThreatProtection?: DnsThreatProtection | undefined;
  ConfidenceThreshold?: ConfidenceThreshold | undefined;
  FirewallRuleType?: FirewallRuleType | undefined;
}
export type CreateFirewallRuleEntries = CreateFirewallRuleEntry[];
export interface BatchCreateFirewallRuleRequest {
  CreateFirewallRuleEntries: CreateFirewallRuleEntry[];
}
export type Unsigned = number;
export type FirewallRuleStatus = string;
export type FirewallRuleStatusMessage = string;
export interface FirewallRule {
  FirewallRuleGroupId?: string | undefined;
  FirewallDomainListId?: string | undefined;
  FirewallThreatProtectionId?: string | undefined;
  Name?: string | undefined;
  Priority?: number | undefined;
  Action?: Action | undefined;
  BlockResponse?: BlockResponse | undefined;
  BlockOverrideDomain?: string | undefined;
  BlockOverrideDnsType?: BlockOverrideDnsType | undefined;
  BlockOverrideTtl?: number | undefined;
  CreatorRequestId?: string | undefined;
  CreationTime?: string | undefined;
  ModificationTime?: string | undefined;
  FirewallDomainRedirectionAction?: FirewallDomainRedirectionAction | undefined;
  Qtype?: string | undefined;
  DnsThreatProtection?: DnsThreatProtection | undefined;
  ConfidenceThreshold?: ConfidenceThreshold | undefined;
  FirewallRuleType?: FirewallRuleType | undefined;
  Status?: string | undefined;
  StatusMessage?: string | undefined;
}
export type FirewallRules = FirewallRule[];
export interface BatchCreateFirewallRuleError_ {
  FirewallRule?: CreateFirewallRuleEntry | undefined;
  Code?: string | undefined;
  Message?: string | undefined;
}
export type BatchCreateFirewallRuleErrors = BatchCreateFirewallRuleError_[];
export interface BatchCreateFirewallRuleResponse {
  CreatedFirewallRules?: FirewallRule[] | undefined;
  CreateErrors?: BatchCreateFirewallRuleError_[] | undefined;
}
export interface DeleteFirewallRuleEntry {
  FirewallRuleGroupId: string;
  FirewallDomainListId?: string | undefined;
  FirewallThreatProtectionId?: string | undefined;
  Qtype?: string | undefined;
}
export type DeleteFirewallRuleEntries = DeleteFirewallRuleEntry[];
export interface BatchDeleteFirewallRuleRequest {
  DeleteFirewallRuleEntries: DeleteFirewallRuleEntry[];
}
export interface BatchDeleteFirewallRuleError_ {
  FirewallRule?: DeleteFirewallRuleEntry | undefined;
  Code?: string | undefined;
  Message?: string | undefined;
}
export type BatchDeleteFirewallRuleErrors = BatchDeleteFirewallRuleError_[];
export interface BatchDeleteFirewallRuleResponse {
  DeletedFirewallRules?: FirewallRule[] | undefined;
  DeleteErrors?: BatchDeleteFirewallRuleError_[] | undefined;
}
export interface UpdateFirewallRuleEntry {
  FirewallRuleGroupId: string;
  FirewallDomainListId?: string | undefined;
  FirewallThreatProtectionId?: string | undefined;
  Priority?: number | undefined;
  Action?: Action | undefined;
  BlockResponse?: BlockResponse | undefined;
  BlockOverrideDomain?: string | undefined;
  BlockOverrideDnsType?: BlockOverrideDnsType | undefined;
  BlockOverrideTtl?: number | undefined;
  Name?: string | undefined;
  FirewallDomainRedirectionAction?: FirewallDomainRedirectionAction | undefined;
  Qtype?: string | undefined;
  DnsThreatProtection?: DnsThreatProtection | undefined;
  ConfidenceThreshold?: ConfidenceThreshold | undefined;
  FirewallRuleType?: FirewallRuleType | undefined;
}
export type UpdateFirewallRuleEntries = UpdateFirewallRuleEntry[];
export interface BatchUpdateFirewallRuleRequest {
  UpdateFirewallRuleEntries: UpdateFirewallRuleEntry[];
}
export interface BatchUpdateFirewallRuleError_ {
  FirewallRule?: UpdateFirewallRuleEntry | undefined;
  Code?: string | undefined;
  Message?: string | undefined;
}
export type BatchUpdateFirewallRuleErrors = BatchUpdateFirewallRuleError_[];
export interface BatchUpdateFirewallRuleResponse {
  UpdatedFirewallRules?: FirewallRule[] | undefined;
  UpdateErrors?: BatchUpdateFirewallRuleError_[] | undefined;
}
export interface CreateFirewallDomainListRequest {
  CreatorRequestId?: string | undefined;
  Name: string;
  Tags?: Tag[] | undefined;
}
export type FirewallDomainListStatus =
  | "COMPLETE"
  | "COMPLETE_IMPORT_FAILED"
  | "IMPORTING"
  | "DELETING"
  | "UPDATING"
  | (string & {});
export type Category = string;
export type DomainListType = "THREAT" | "CONTENT" | "AUTOALLOWLIST" | (string & {});
export interface FirewallDomainList {
  Id?: string | undefined;
  Arn?: string | undefined;
  Name?: string | undefined;
  DomainCount?: number | undefined;
  Status?: FirewallDomainListStatus | undefined;
  StatusMessage?: string | undefined;
  ManagedOwnerName?: string | undefined;
  CreatorRequestId?: string | undefined;
  CreationTime?: string | undefined;
  ModificationTime?: string | undefined;
  Category?: string | undefined;
  ManagedListType?: DomainListType | undefined;
}
export interface CreateFirewallDomainListResponse {
  FirewallDomainList?: FirewallDomainList | undefined;
}
export interface CreateFirewallRuleRequest {
  CreatorRequestId?: string | undefined;
  FirewallRuleGroupId: string;
  FirewallDomainListId?: string | undefined;
  Priority: number;
  Action: Action;
  BlockResponse?: BlockResponse | undefined;
  BlockOverrideDomain?: string | undefined;
  BlockOverrideDnsType?: BlockOverrideDnsType | undefined;
  BlockOverrideTtl?: number | undefined;
  Name: string;
  FirewallDomainRedirectionAction?: FirewallDomainRedirectionAction | undefined;
  Qtype?: string | undefined;
  DnsThreatProtection?: DnsThreatProtection | undefined;
  ConfidenceThreshold?: ConfidenceThreshold | undefined;
  FirewallRuleType?: FirewallRuleType | undefined;
}
export interface CreateFirewallRuleResponse {
  FirewallRule?: FirewallRule | undefined;
}
export interface CreateFirewallRuleGroupRequest {
  CreatorRequestId?: string | undefined;
  Name: string;
  Tags?: Tag[] | undefined;
}
export type FirewallRuleGroupStatus = "COMPLETE" | "DELETING" | "UPDATING" | (string & {});
export type AccountId = string;
export type ShareStatus = "NOT_SHARED" | "SHARED_WITH_ME" | "SHARED_BY_ME" | (string & {});
export interface FirewallRuleGroup {
  Id?: string | undefined;
  Arn?: string | undefined;
  Name?: string | undefined;
  RuleCount?: number | undefined;
  Status?: FirewallRuleGroupStatus | undefined;
  StatusMessage?: string | undefined;
  OwnerId?: string | undefined;
  CreatorRequestId?: string | undefined;
  ShareStatus?: ShareStatus | undefined;
  CreationTime?: string | undefined;
  ModificationTime?: string | undefined;
}
export interface CreateFirewallRuleGroupResponse {
  FirewallRuleGroup?: FirewallRuleGroup | undefined;
}
export type OutpostResolverName = string;
export type InstanceCount = number;
export interface CreateOutpostResolverRequest {
  CreatorRequestId: string;
  Name: string;
  InstanceCount?: number | undefined;
  PreferredInstanceType: string;
  OutpostArn: string;
  Tags?: Tag[] | undefined;
}
export type OutpostResolverStatus =
  | "CREATING"
  | "OPERATIONAL"
  | "UPDATING"
  | "DELETING"
  | "ACTION_NEEDED"
  | "FAILED_CREATION"
  | "FAILED_DELETION"
  | (string & {});
export type OutpostResolverStatusMessage = string;
export interface OutpostResolver {
  Arn?: string | undefined;
  CreationTime?: string | undefined;
  ModificationTime?: string | undefined;
  CreatorRequestId?: string | undefined;
  Id?: string | undefined;
  InstanceCount?: number | undefined;
  PreferredInstanceType?: string | undefined;
  Name?: string | undefined;
  Status?: OutpostResolverStatus | undefined;
  StatusMessage?: string | undefined;
  OutpostArn?: string | undefined;
}
export interface CreateOutpostResolverResponse {
  OutpostResolver?: OutpostResolver | undefined;
}
export interface IpAddressRequest {
  SubnetId: string;
  Ip?: string | undefined;
  Ipv6?: string | undefined;
}
export type IpAddressesRequest = IpAddressRequest[];
export interface CreateResolverEndpointRequest {
  CreatorRequestId: string;
  Name?: string | undefined;
  SecurityGroupIds: string[];
  Direction: ResolverEndpointDirection;
  IpAddresses: IpAddressRequest[];
  OutpostArn?: string | undefined;
  PreferredInstanceType?: string | undefined;
  Tags?: Tag[] | undefined;
  ResolverEndpointType?: ResolverEndpointType | undefined;
  Protocols?: Protocol[] | undefined;
  RniEnhancedMetricsEnabled?: boolean | undefined;
  TargetNameServerMetricsEnabled?: boolean | undefined;
  Dns64Enabled?: boolean | undefined;
  Ipv6InternetAccessEnabled?: boolean | undefined;
}
export interface CreateResolverEndpointResponse {
  ResolverEndpoint?: ResolverEndpoint | undefined;
}
export type ResolverQueryLogConfigName = string;
export type DestinationArn = string;
export interface CreateResolverQueryLogConfigRequest {
  Name: string;
  DestinationArn: string;
  CreatorRequestId?: string | undefined;
  Tags?: Tag[] | undefined;
}
export type ResolverQueryLogConfigStatus =
  | "CREATING"
  | "CREATED"
  | "DELETING"
  | "FAILED"
  | (string & {});
export type Count = number;
export interface ResolverQueryLogConfig {
  Id?: string | undefined;
  OwnerId?: string | undefined;
  Status?: ResolverQueryLogConfigStatus | undefined;
  ShareStatus?: ShareStatus | undefined;
  AssociationCount?: number | undefined;
  Arn?: string | undefined;
  Name?: string | undefined;
  DestinationArn?: string | undefined;
  CreatorRequestId?: string | undefined;
  CreationTime?: string | undefined;
}
export interface CreateResolverQueryLogConfigResponse {
  ResolverQueryLogConfig?: ResolverQueryLogConfig | undefined;
}
export type RuleTypeOption = "FORWARD" | "SYSTEM" | "RECURSIVE" | "DELEGATE" | (string & {});
export type DomainName = string;
export type Port = number;
export type ServerNameIndication = string;
export interface TargetAddress {
  Ip?: string | undefined;
  Port?: number | undefined;
  Ipv6?: string | undefined;
  Protocol?: Protocol | undefined;
  ServerNameIndication?: string | undefined;
}
export type TargetList = TargetAddress[];
export type DelegationRecord = string;
export interface CreateResolverRuleRequest {
  CreatorRequestId: string;
  Name?: string | undefined;
  RuleType: RuleTypeOption;
  DomainName?: string | undefined;
  TargetIps?: TargetAddress[] | undefined;
  ResolverEndpointId?: string | undefined;
  Tags?: Tag[] | undefined;
  DelegationRecord?: string | undefined;
}
export type ResolverRuleStatus = "COMPLETE" | "DELETING" | "UPDATING" | "FAILED" | (string & {});
export interface ResolverRule {
  Id?: string | undefined;
  CreatorRequestId?: string | undefined;
  Arn?: string | undefined;
  DomainName?: string | undefined;
  Status?: ResolverRuleStatus | undefined;
  StatusMessage?: string | undefined;
  RuleType?: RuleTypeOption | undefined;
  Name?: string | undefined;
  TargetIps?: TargetAddress[] | undefined;
  ResolverEndpointId?: string | undefined;
  OwnerId?: string | undefined;
  ShareStatus?: ShareStatus | undefined;
  CreationTime?: string | undefined;
  ModificationTime?: string | undefined;
  DelegationRecord?: string | undefined;
}
export interface CreateResolverRuleResponse {
  ResolverRule?: ResolverRule | undefined;
}
export interface DeleteFirewallDomainListRequest {
  FirewallDomainListId: string;
}
export interface DeleteFirewallDomainListResponse {
  FirewallDomainList?: FirewallDomainList | undefined;
}
export interface DeleteFirewallRuleRequest {
  FirewallRuleGroupId: string;
  FirewallDomainListId?: string | undefined;
  FirewallThreatProtectionId?: string | undefined;
  Qtype?: string | undefined;
}
export interface DeleteFirewallRuleResponse {
  FirewallRule?: FirewallRule | undefined;
}
export interface DeleteFirewallRuleGroupRequest {
  FirewallRuleGroupId: string;
}
export interface DeleteFirewallRuleGroupResponse {
  FirewallRuleGroup?: FirewallRuleGroup | undefined;
}
export interface DeleteOutpostResolverRequest {
  Id: string;
}
export interface DeleteOutpostResolverResponse {
  OutpostResolver?: OutpostResolver | undefined;
}
export interface DeleteResolverEndpointRequest {
  ResolverEndpointId: string;
}
export interface DeleteResolverEndpointResponse {
  ResolverEndpoint?: ResolverEndpoint | undefined;
}
export interface DeleteResolverQueryLogConfigRequest {
  ResolverQueryLogConfigId: string;
}
export interface DeleteResolverQueryLogConfigResponse {
  ResolverQueryLogConfig?: ResolverQueryLogConfig | undefined;
}
export interface DeleteResolverRuleRequest {
  ResolverRuleId: string;
}
export interface DeleteResolverRuleResponse {
  ResolverRule?: ResolverRule | undefined;
}
export interface DisassociateFirewallRuleGroupRequest {
  FirewallRuleGroupAssociationId: string;
}
export interface DisassociateFirewallRuleGroupResponse {
  FirewallRuleGroupAssociation?: FirewallRuleGroupAssociation | undefined;
}
export interface DisassociateResolverEndpointIpAddressRequest {
  ResolverEndpointId: string;
  IpAddress: IpAddressUpdate;
}
export interface DisassociateResolverEndpointIpAddressResponse {
  ResolverEndpoint?: ResolverEndpoint | undefined;
}
export interface DisassociateResolverQueryLogConfigRequest {
  ResolverQueryLogConfigId: string;
  ResourceId: string;
}
export interface DisassociateResolverQueryLogConfigResponse {
  ResolverQueryLogConfigAssociation?: ResolverQueryLogConfigAssociation | undefined;
}
export interface DisassociateResolverRuleRequest {
  VPCId: string;
  ResolverRuleId: string;
}
export interface DisassociateResolverRuleResponse {
  ResolverRuleAssociation?: ResolverRuleAssociation | undefined;
}
export interface GetFirewallConfigRequest {
  ResourceId: string;
}
export type FirewallFailOpenStatus =
  | "ENABLED"
  | "DISABLED"
  | "USE_LOCAL_RESOURCE_SETTING"
  | (string & {});
export interface FirewallConfig {
  Id?: string | undefined;
  ResourceId?: string | undefined;
  OwnerId?: string | undefined;
  FirewallFailOpen?: FirewallFailOpenStatus | undefined;
}
export interface GetFirewallConfigResponse {
  FirewallConfig?: FirewallConfig | undefined;
}
export interface GetFirewallDomainListRequest {
  FirewallDomainListId: string;
}
export interface GetFirewallDomainListResponse {
  FirewallDomainList?: FirewallDomainList | undefined;
  FirewallRuleGroupId?: string | undefined;
  FirewallThreatProtectionId?: string | undefined;
}
export interface GetFirewallRuleGroupRequest {
  FirewallRuleGroupId: string;
}
export interface GetFirewallRuleGroupResponse {
  FirewallRuleGroup?: FirewallRuleGroup | undefined;
}
export interface GetFirewallRuleGroupAssociationRequest {
  FirewallRuleGroupAssociationId: string;
}
export interface GetFirewallRuleGroupAssociationResponse {
  FirewallRuleGroupAssociation?: FirewallRuleGroupAssociation | undefined;
}
export interface GetFirewallRuleGroupPolicyRequest {
  Arn: string;
}
export type FirewallRuleGroupPolicy = string;
export interface GetFirewallRuleGroupPolicyResponse {
  FirewallRuleGroupPolicy?: string | undefined;
}
export interface GetOutpostResolverRequest {
  Id: string;
}
export interface GetOutpostResolverResponse {
  OutpostResolver?: OutpostResolver | undefined;
}
export interface GetResolverConfigRequest {
  ResourceId: string;
}
export type ResolverAutodefinedReverseStatus =
  | "ENABLING"
  | "ENABLED"
  | "DISABLING"
  | "DISABLED"
  | "UPDATING_TO_USE_LOCAL_RESOURCE_SETTING"
  | "USE_LOCAL_RESOURCE_SETTING"
  | (string & {});
export interface ResolverConfig {
  Id?: string | undefined;
  ResourceId?: string | undefined;
  OwnerId?: string | undefined;
  AutodefinedReverse?: ResolverAutodefinedReverseStatus | undefined;
}
export interface GetResolverConfigResponse {
  ResolverConfig?: ResolverConfig | undefined;
}
export interface GetResolverDnssecConfigRequest {
  ResourceId: string;
}
export type ResolverDNSSECValidationStatus =
  | "ENABLING"
  | "ENABLED"
  | "DISABLING"
  | "DISABLED"
  | "UPDATING_TO_USE_LOCAL_RESOURCE_SETTING"
  | "USE_LOCAL_RESOURCE_SETTING"
  | (string & {});
export interface ResolverDnssecConfig {
  Id?: string | undefined;
  OwnerId?: string | undefined;
  ResourceId?: string | undefined;
  ValidationStatus?: ResolverDNSSECValidationStatus | undefined;
}
export interface GetResolverDnssecConfigResponse {
  ResolverDNSSECConfig?: ResolverDnssecConfig | undefined;
}
export interface GetResolverEndpointRequest {
  ResolverEndpointId: string;
}
export interface GetResolverEndpointResponse {
  ResolverEndpoint?: ResolverEndpoint | undefined;
}
export interface GetResolverQueryLogConfigRequest {
  ResolverQueryLogConfigId: string;
}
export interface GetResolverQueryLogConfigResponse {
  ResolverQueryLogConfig?: ResolverQueryLogConfig | undefined;
}
export interface GetResolverQueryLogConfigAssociationRequest {
  ResolverQueryLogConfigAssociationId: string;
}
export interface GetResolverQueryLogConfigAssociationResponse {
  ResolverQueryLogConfigAssociation?: ResolverQueryLogConfigAssociation | undefined;
}
export interface GetResolverQueryLogConfigPolicyRequest {
  Arn: string;
}
export type ResolverQueryLogConfigPolicy = string;
export interface GetResolverQueryLogConfigPolicyResponse {
  ResolverQueryLogConfigPolicy?: string | undefined;
}
export interface GetResolverRuleRequest {
  ResolverRuleId: string;
}
export interface GetResolverRuleResponse {
  ResolverRule?: ResolverRule | undefined;
}
export interface GetResolverRuleAssociationRequest {
  ResolverRuleAssociationId: string;
}
export interface GetResolverRuleAssociationResponse {
  ResolverRuleAssociation?: ResolverRuleAssociation | undefined;
}
export interface GetResolverRulePolicyRequest {
  Arn: string;
}
export type ResolverRulePolicy = string;
export interface GetResolverRulePolicyResponse {
  ResolverRulePolicy?: string | undefined;
}
export type FirewallDomainImportOperation = "REPLACE" | (string & {});
export type DomainListFileUrl = string;
export interface ImportFirewallDomainsRequest {
  FirewallDomainListId: string;
  Operation: FirewallDomainImportOperation;
  DomainFileUrl: string;
}
export interface ImportFirewallDomainsResponse {
  Id?: string | undefined;
  Name?: string | undefined;
  Status?: FirewallDomainListStatus | undefined;
  StatusMessage?: string | undefined;
}
export type ListFirewallConfigsMaxResult = number;
export type NextToken = string;
export interface ListFirewallConfigsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type FirewallConfigList = FirewallConfig[];
export interface ListFirewallConfigsResponse {
  NextToken?: string | undefined;
  FirewallConfigs?: FirewallConfig[] | undefined;
}
export type MaxResults = number;
export interface ListFirewallDomainListsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface FirewallDomainListMetadata {
  Id?: string | undefined;
  Arn?: string | undefined;
  Name?: string | undefined;
  CreatorRequestId?: string | undefined;
  ManagedOwnerName?: string | undefined;
  ManagedListType?: DomainListType | undefined;
  Category?: string | undefined;
  FirewallRuleGroupId?: string | undefined;
  FirewallThreatProtectionId?: string | undefined;
  Status?: FirewallDomainListStatus | undefined;
}
export type FirewallDomainListMetadataList = FirewallDomainListMetadata[];
export interface ListFirewallDomainListsResponse {
  NextToken?: string | undefined;
  FirewallDomainLists?: FirewallDomainListMetadata[] | undefined;
}
export type ListDomainMaxResults = number;
export interface ListFirewallDomainsRequest {
  FirewallDomainListId: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type FirewallDomainName = string;
export type FirewallDomains = string[];
export interface ListFirewallDomainsResponse {
  NextToken?: string | undefined;
  Domains?: string[] | undefined;
}
export type FirewallDomainStatusFilter = "OBSERVED" | "ALLOWED" | "DENIED" | (string & {});
export type FirewallRuleDomainSortBy =
  | "TIME_ADDED"
  | "DAILY_TOTAL"
  | "TOTAL_REQUESTS"
  | (string & {});
export type FirewallRuleDomainSortOrder = "ASC" | "DESC" | (string & {});
export interface ListFirewallRuleDomainsQueryOptions {
  DomainStatus?: FirewallDomainStatusFilter | undefined;
  SortBy?: FirewallRuleDomainSortBy | undefined;
  SortOrder?: FirewallRuleDomainSortOrder | undefined;
  DomainNameFilter?: string | undefined;
}
export interface ListFirewallRuleDomainsRequest {
  FirewallRuleGroupId: string;
  FirewallThreatProtectionId?: string | undefined;
  FirewallDomainListId?: string | undefined;
  QueryOptions?: ListFirewallRuleDomainsQueryOptions | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type FirewallDomainStatus = "OBSERVED" | "ALLOWED" | "DENIED" | "UNKNOWN" | (string & {});
export type FirewallRuleDomainRequestCount = number;
export interface FirewallRuleDomain {
  DomainName?: string | undefined;
  DomainStatus?: FirewallDomainStatus | undefined;
  Last24HourRequests?: number | undefined;
  TotalRequests?: number | undefined;
  AddedTime?: string | undefined;
}
export type FirewallRuleDomains = FirewallRuleDomain[];
export interface ListFirewallRuleDomainsResponse {
  Domains?: FirewallRuleDomain[] | undefined;
  NextToken?: string | undefined;
}
export interface ListFirewallRuleGroupAssociationsRequest {
  FirewallRuleGroupId?: string | undefined;
  VpcId?: string | undefined;
  Priority?: number | undefined;
  Status?: FirewallRuleGroupAssociationStatus | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type FirewallRuleGroupAssociations = FirewallRuleGroupAssociation[];
export interface ListFirewallRuleGroupAssociationsResponse {
  NextToken?: string | undefined;
  FirewallRuleGroupAssociations?: FirewallRuleGroupAssociation[] | undefined;
}
export interface ListFirewallRuleGroupsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface FirewallRuleGroupMetadata {
  Id?: string | undefined;
  Arn?: string | undefined;
  Name?: string | undefined;
  OwnerId?: string | undefined;
  CreatorRequestId?: string | undefined;
  ShareStatus?: ShareStatus | undefined;
}
export type FirewallRuleGroupMetadataList = FirewallRuleGroupMetadata[];
export interface ListFirewallRuleGroupsResponse {
  NextToken?: string | undefined;
  FirewallRuleGroups?: FirewallRuleGroupMetadata[] | undefined;
}
export interface ListFirewallRulesRequest {
  FirewallRuleGroupId: string;
  Priority?: number | undefined;
  Action?: Action | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ListFirewallRulesResponse {
  NextToken?: string | undefined;
  FirewallRules?: FirewallRule[] | undefined;
}
export type RuleTypeName = string;
export interface ListFirewallRuleTypesRequest {
  RuleType?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type RuleTypeValue = string;
export type DisplayName = string;
export type RuleTypeDescription = string;
export type VendorName = string;
export type ProductId = string;
export interface SubscriptionInfo {
  VendorName?: string | undefined;
  ProductId?: string | undefined;
}
export interface FirewallRuleTypeDefinition {
  RuleType?: string | undefined;
  Value?: string | undefined;
  DisplayName?: string | undefined;
  Description?: string | undefined;
  SubscriptionInfo?: SubscriptionInfo | undefined;
}
export type FirewallRuleTypeDefinitions = FirewallRuleTypeDefinition[];
export interface ListFirewallRuleTypesResponse {
  FirewallRuleTypes?: FirewallRuleTypeDefinition[] | undefined;
  NextToken?: string | undefined;
}
export interface ListOutpostResolversRequest {
  OutpostArn?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type OutpostResolverList = OutpostResolver[];
export interface ListOutpostResolversResponse {
  OutpostResolvers?: OutpostResolver[] | undefined;
  NextToken?: string | undefined;
}
export type ListResolverConfigsMaxResult = number;
export interface ListResolverConfigsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type ResolverConfigList = ResolverConfig[];
export interface ListResolverConfigsResponse {
  NextToken?: string | undefined;
  ResolverConfigs?: ResolverConfig[] | undefined;
}
export type FilterName = string;
export type FilterValue = string;
export type FilterValues = string[];
export interface Filter {
  Name?: string | undefined;
  Values?: string[] | undefined;
}
export type Filters = Filter[];
export interface ListResolverDnssecConfigsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  Filters?: Filter[] | undefined;
}
export type ResolverDnssecConfigList = ResolverDnssecConfig[];
export interface ListResolverDnssecConfigsResponse {
  NextToken?: string | undefined;
  ResolverDnssecConfigs?: ResolverDnssecConfig[] | undefined;
}
export interface ListResolverEndpointIpAddressesRequest {
  ResolverEndpointId: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type IpAddressStatus =
  | "CREATING"
  | "FAILED_CREATION"
  | "FAILED_CREATION_INSUFFICIENT_EC2_CAPACITY_IN_OUTPOST"
  | "ATTACHING"
  | "ATTACHED"
  | "REMAP_DETACHING"
  | "REMAP_ATTACHING"
  | "DETACHING"
  | "FAILED_RESOURCE_GONE"
  | "DELETING"
  | "DELETE_FAILED_FAS_EXPIRED"
  | "UPDATING"
  | "UPDATE_FAILED"
  | "ISOLATED"
  | (string & {});
export interface IpAddressResponse {
  IpId?: string | undefined;
  SubnetId?: string | undefined;
  Ip?: string | undefined;
  Ipv6?: string | undefined;
  Status?: IpAddressStatus | undefined;
  StatusMessage?: string | undefined;
  CreationTime?: string | undefined;
  ModificationTime?: string | undefined;
}
export type IpAddressesResponse = IpAddressResponse[];
export interface ListResolverEndpointIpAddressesResponse {
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  IpAddresses?: IpAddressResponse[] | undefined;
}
export interface ListResolverEndpointsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  Filters?: Filter[] | undefined;
}
export type ResolverEndpoints = ResolverEndpoint[];
export interface ListResolverEndpointsResponse {
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  ResolverEndpoints?: ResolverEndpoint[] | undefined;
}
export type SortByKey = string;
export type SortOrder = "ASCENDING" | "DESCENDING" | (string & {});
export interface ListResolverQueryLogConfigAssociationsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  Filters?: Filter[] | undefined;
  SortBy?: string | undefined;
  SortOrder?: SortOrder | undefined;
}
export type ResolverQueryLogConfigAssociationList = ResolverQueryLogConfigAssociation[];
export interface ListResolverQueryLogConfigAssociationsResponse {
  NextToken?: string | undefined;
  TotalCount?: number | undefined;
  TotalFilteredCount?: number | undefined;
  ResolverQueryLogConfigAssociations?: ResolverQueryLogConfigAssociation[] | undefined;
}
export interface ListResolverQueryLogConfigsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  Filters?: Filter[] | undefined;
  SortBy?: string | undefined;
  SortOrder?: SortOrder | undefined;
}
export type ResolverQueryLogConfigList = ResolverQueryLogConfig[];
export interface ListResolverQueryLogConfigsResponse {
  NextToken?: string | undefined;
  TotalCount?: number | undefined;
  TotalFilteredCount?: number | undefined;
  ResolverQueryLogConfigs?: ResolverQueryLogConfig[] | undefined;
}
export interface ListResolverRuleAssociationsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  Filters?: Filter[] | undefined;
}
export type ResolverRuleAssociations = ResolverRuleAssociation[];
export interface ListResolverRuleAssociationsResponse {
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  ResolverRuleAssociations?: ResolverRuleAssociation[] | undefined;
}
export interface ListResolverRulesRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  Filters?: Filter[] | undefined;
}
export type ResolverRules = ResolverRule[];
export interface ListResolverRulesResponse {
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  ResolverRules?: ResolverRule[] | undefined;
}
export interface ListTagsForResourceRequest {
  ResourceArn: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ListTagsForResourceResponse {
  Tags?: Tag[] | undefined;
  NextToken?: string | undefined;
}
export interface PutFirewallRuleGroupPolicyRequest {
  Arn: string;
  FirewallRuleGroupPolicy: string;
}
export interface PutFirewallRuleGroupPolicyResponse {
  ReturnValue?: boolean | undefined;
}
export interface PutResolverQueryLogConfigPolicyRequest {
  Arn: string;
  ResolverQueryLogConfigPolicy: string;
}
export interface PutResolverQueryLogConfigPolicyResponse {
  ReturnValue?: boolean | undefined;
}
export interface PutResolverRulePolicyRequest {
  Arn: string;
  ResolverRulePolicy: string;
}
export interface PutResolverRulePolicyResponse {
  ReturnValue?: boolean | undefined;
}
export interface TagResourceRequest {
  ResourceArn: string;
  Tags: Tag[];
}
export interface TagResourceResponse {}
export type TagKeyList = string[];
export interface UntagResourceRequest {
  ResourceArn: string;
  TagKeys: string[];
}
export interface UntagResourceResponse {}
export interface UpdateFirewallConfigRequest {
  ResourceId: string;
  FirewallFailOpen: FirewallFailOpenStatus;
}
export interface UpdateFirewallConfigResponse {
  FirewallConfig?: FirewallConfig | undefined;
}
export type FirewallDomainUpdateOperation = "ADD" | "REMOVE" | "REPLACE" | "DENY" | (string & {});
export interface UpdateFirewallDomainsRequest {
  FirewallDomainListId: string;
  Operation: FirewallDomainUpdateOperation;
  Domains: string[];
}
export interface UpdateFirewallDomainsResponse {
  Id?: string | undefined;
  Name?: string | undefined;
  Status?: FirewallDomainListStatus | undefined;
  StatusMessage?: string | undefined;
}
export interface UpdateFirewallRuleRequest {
  FirewallRuleGroupId: string;
  FirewallDomainListId?: string | undefined;
  FirewallThreatProtectionId?: string | undefined;
  Priority?: number | undefined;
  Action?: Action | undefined;
  BlockResponse?: BlockResponse | undefined;
  BlockOverrideDomain?: string | undefined;
  BlockOverrideDnsType?: BlockOverrideDnsType | undefined;
  BlockOverrideTtl?: number | undefined;
  Name?: string | undefined;
  FirewallDomainRedirectionAction?: FirewallDomainRedirectionAction | undefined;
  Qtype?: string | undefined;
  DnsThreatProtection?: DnsThreatProtection | undefined;
  ConfidenceThreshold?: ConfidenceThreshold | undefined;
  FirewallRuleType?: FirewallRuleType | undefined;
}
export interface UpdateFirewallRuleResponse {
  FirewallRule?: FirewallRule | undefined;
}
export interface UpdateFirewallRuleGroupAssociationRequest {
  FirewallRuleGroupAssociationId: string;
  Priority?: number | undefined;
  MutationProtection?: MutationProtectionStatus | undefined;
  Name?: string | undefined;
}
export interface UpdateFirewallRuleGroupAssociationResponse {
  FirewallRuleGroupAssociation?: FirewallRuleGroupAssociation | undefined;
}
export interface UpdateOutpostResolverRequest {
  Id: string;
  Name?: string | undefined;
  InstanceCount?: number | undefined;
  PreferredInstanceType?: string | undefined;
}
export interface UpdateOutpostResolverResponse {
  OutpostResolver?: OutpostResolver | undefined;
}
export type AutodefinedReverseFlag =
  | "ENABLE"
  | "DISABLE"
  | "USE_LOCAL_RESOURCE_SETTING"
  | (string & {});
export interface UpdateResolverConfigRequest {
  ResourceId: string;
  AutodefinedReverseFlag: AutodefinedReverseFlag;
}
export interface UpdateResolverConfigResponse {
  ResolverConfig?: ResolverConfig | undefined;
}
export type Validation = "ENABLE" | "DISABLE" | "USE_LOCAL_RESOURCE_SETTING" | (string & {});
export interface UpdateResolverDnssecConfigRequest {
  ResourceId: string;
  Validation: Validation;
}
export interface UpdateResolverDnssecConfigResponse {
  ResolverDNSSECConfig?: ResolverDnssecConfig | undefined;
}
export interface UpdateIpAddress {
  IpId: string;
  Ipv6: string;
}
export type UpdateIpAddresses = UpdateIpAddress[];
export interface UpdateResolverEndpointRequest {
  ResolverEndpointId: string;
  Name?: string | undefined;
  ResolverEndpointType?: ResolverEndpointType | undefined;
  UpdateIpAddresses?: UpdateIpAddress[] | undefined;
  Protocols?: Protocol[] | undefined;
  RniEnhancedMetricsEnabled?: boolean | undefined;
  TargetNameServerMetricsEnabled?: boolean | undefined;
  Dns64Enabled?: boolean | undefined;
  Ipv6InternetAccessEnabled?: boolean | undefined;
}
export interface UpdateResolverEndpointResponse {
  ResolverEndpoint?: ResolverEndpoint | undefined;
}
export interface ResolverRuleConfig {
  Name?: string | undefined;
  TargetIps?: TargetAddress[] | undefined;
  ResolverEndpointId?: string | undefined;
}
export interface UpdateResolverRuleRequest {
  ResolverRuleId: string;
  Config: ResolverRuleConfig;
}
export interface UpdateResolverRuleResponse {
  ResolverRule?: ResolverRule | undefined;
}
export type ExceptionMessage = string;
export type AssociateFirewallRuleGroupError =
  | AccessDeniedException
  | ConflictException
  | InternalServiceErrorException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Associates a FirewallRuleGroup with a VPC, to provide DNS filtering for the VPC.
 *
 * If the rule group contains any rule configured with the `PartnerThreatProtection` rule type, the calling account must hold an active Amazon Web Services Marketplace subscription to the named partner. If the subscription is missing, the association request is rejected.
 */
export const associateFirewallRuleGroup: API.OperationMethod<
  AssociateFirewallRuleGroupRequest & RegionInput,
  AssociateFirewallRuleGroupResponse,
  AssociateFirewallRuleGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<AssociateFirewallRuleGroupRequest>,
  output: __S(24, __c3, 0) as any as S.Schema<AssociateFirewallRuleGroupResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServiceErrorException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateFirewallRuleGroup",
  telemetry: TELEMETRY,
  span: "AssociateFirewallRuleGroup",
}));

export type AssociateResolverEndpointIpAddressError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | LimitExceededException
  | ResourceExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Adds IP addresses to an inbound or an outbound Resolver endpoint. If you want to add more than one IP address,
 * submit one `AssociateResolverEndpointIpAddress` request for each IP address.
 *
 * To remove an IP address from an endpoint, see
 * DisassociateResolverEndpointIpAddress.
 */
export const associateResolverEndpointIpAddress: API.OperationMethod<
  AssociateResolverEndpointIpAddressRequest & RegionInput,
  AssociateResolverEndpointIpAddressResponse,
  AssociateResolverEndpointIpAddressError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c4, 0) as any as S.Schema<AssociateResolverEndpointIpAddressRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<AssociateResolverEndpointIpAddressResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    LimitExceededException,
    ResourceExistsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateResolverEndpointIpAddress",
  telemetry: TELEMETRY,
  span: "AssociateResolverEndpointIpAddress",
}));

export type AssociateResolverQueryLogConfigError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | LimitExceededException
  | ResourceExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Associates an Amazon VPC with a specified query logging configuration. Route 53 Resolver logs DNS queries that originate in all of the Amazon VPCs
 * that are associated with a specified query logging configuration. To associate more than one VPC with a configuration, submit one `AssociateResolverQueryLogConfig`
 * request for each VPC.
 *
 * The VPCs that you associate with a query logging configuration must be in the same Region as the configuration.
 *
 * To remove a VPC from a query logging configuration, see
 * DisassociateResolverQueryLogConfig.
 */
export const associateResolverQueryLogConfig: API.OperationMethod<
  AssociateResolverQueryLogConfigRequest & RegionInput,
  AssociateResolverQueryLogConfigResponse,
  AssociateResolverQueryLogConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(72, __c9, 0) as any as S.Schema<AssociateResolverQueryLogConfigRequest>,
  output: __S(80, __c10, 0) as any as S.Schema<AssociateResolverQueryLogConfigResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    LimitExceededException,
    ResourceExistsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateResolverQueryLogConfig",
  telemetry: TELEMETRY,
  span: "AssociateResolverQueryLogConfig",
}));

export type AssociateResolverRuleError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | LimitExceededException
  | ResourceExistsException
  | ResourceNotFoundException
  | ResourceUnavailableException
  | ThrottlingException
  | CommonErrors;
/**
 * Associates a Resolver rule with a VPC. When you associate a rule with a VPC, Resolver forwards all DNS queries
 * for the domain name that is specified in the rule and that originate in the VPC. The queries are forwarded to the
 * IP addresses for the DNS resolvers that are specified in the rule. For more information about rules, see
 * CreateResolverRule.
 */
export const associateResolverRule: API.OperationMethod<
  AssociateResolverRuleRequest & RegionInput,
  AssociateResolverRuleResponse,
  AssociateResolverRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c12, 0) as any as S.Schema<AssociateResolverRuleRequest>,
  output: __S(104, __c13, 0) as any as S.Schema<AssociateResolverRuleResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    LimitExceededException,
    ResourceExistsException,
    ResourceNotFoundException,
    ResourceUnavailableException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateResolverRule",
  telemetry: TELEMETRY,
  span: "AssociateResolverRule",
}));

export type BatchCreateFirewallRuleError =
  | AccessDeniedException
  | InternalServiceErrorException
  | LimitExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates multiple DNS Firewall rules in the specified rule group.
 */
export const batchCreateFirewallRule: API.OperationMethod<
  BatchCreateFirewallRuleRequest & RegionInput,
  BatchCreateFirewallRuleResponse,
  BatchCreateFirewallRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(122, __c15, 2) as any as S.Schema<BatchCreateFirewallRuleRequest>,
  output: __S(125, __c15, 5) as any as S.Schema<BatchCreateFirewallRuleResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    LimitExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchCreateFirewallRule",
  telemetry: TELEMETRY,
  span: "BatchCreateFirewallRule",
}));

export type BatchDeleteFirewallRuleError =
  | AccessDeniedException
  | InternalServiceErrorException
  | LimitExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes multiple DNS Firewall rules from the specified rule group. Deleting an AutoAllowlist rule also deletes its managed domain list and the domains that you allowed.
 */
export const batchDeleteFirewallRule: API.OperationMethod<
  BatchDeleteFirewallRuleRequest & RegionInput,
  BatchDeleteFirewallRuleResponse,
  BatchDeleteFirewallRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(146, __c18, 2) as any as S.Schema<BatchDeleteFirewallRuleRequest>,
  output: __S(149, __c18, 5) as any as S.Schema<BatchDeleteFirewallRuleResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    LimitExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchDeleteFirewallRule",
  telemetry: TELEMETRY,
  span: "BatchDeleteFirewallRule",
}));

export type BatchUpdateFirewallRuleError =
  | AccessDeniedException
  | InternalServiceErrorException
  | LimitExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates multiple DNS Firewall rules in the specified rule group.
 */
export const batchUpdateFirewallRule: API.OperationMethod<
  BatchUpdateFirewallRuleRequest & RegionInput,
  BatchUpdateFirewallRuleResponse,
  BatchUpdateFirewallRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(154, __c19, 2) as any as S.Schema<BatchUpdateFirewallRuleRequest>,
  output: __S(157, __c19, 5) as any as S.Schema<BatchUpdateFirewallRuleResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    LimitExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchUpdateFirewallRule",
  telemetry: TELEMETRY,
  span: "BatchUpdateFirewallRule",
}));

export type CreateFirewallDomainListError =
  | AccessDeniedException
  | InternalServiceErrorException
  | LimitExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an empty firewall domain list for use in DNS Firewall rules. You can populate the domains for the new list with a file, using ImportFirewallDomains, or with domain strings, using UpdateFirewallDomains.
 */
export const createFirewallDomainList: API.OperationMethod<
  CreateFirewallDomainListRequest & RegionInput,
  CreateFirewallDomainListResponse,
  CreateFirewallDomainListError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c20, 0) as any as S.Schema<CreateFirewallDomainListRequest>,
  output: __S(168, __c21, 0) as any as S.Schema<CreateFirewallDomainListResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    LimitExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateFirewallDomainList",
  telemetry: TELEMETRY,
  span: "CreateFirewallDomainList",
}));

export type CreateFirewallRuleError =
  | AccessDeniedException
  | InternalServiceErrorException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a single DNS Firewall rule in the specified rule group. The rule can use any one of the following match sources, and the chosen source must be supplied through the matching request field -- they are mutually exclusive:
 *
 * - `FirewallDomainListId` -- match a customer-managed or Amazon Web Services-managed domain list.
 *
 * - `DnsThreatProtection` -- match a built-in DNS Firewall Advanced threat detector (`DGA`, `DNS_TUNNELING`, or `DICTIONARY_DGA`).
 *
 * - `FirewallRuleType` -- match one of the rule-type variants: `FirewallAdvancedContentCategory`, `FirewallAdvancedThreatCategory`, `DnsThreatProtection`, `PartnerThreatProtection`, or `AutoAllowlist`. The `PartnerThreatProtection` variant requires an active Amazon Web Services Marketplace subscription to the named partner product.
 *
 * For rules that require asynchronous provisioning (the `PartnerThreatProtection` and `AutoAllowlist` rule types), the rule's `Status` begins at `CREATING` and transitions to `COMPLETE` once the rule is provisioned: for `PartnerThreatProtection`, when the marketplace entitlement is verified, and for `AutoAllowlist`, when DNS Firewall has read the look-back window of every VPC that uses the rule group, which can take days for a rule group that thousands of VPCs use. If provisioning of a `PartnerThreatProtection` rule fails, `Status` becomes `CREATION_FAILED` and `StatusMessage` contains a human-readable reason; the rule is then immutable and must be removed with DeleteFirewallRule.
 */
export const createFirewallRule: API.OperationMethod<
  CreateFirewallRuleRequest & RegionInput,
  CreateFirewallRuleResponse,
  CreateFirewallRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(184, __c23, 0) as any as S.Schema<CreateFirewallRuleRequest>,
  output: __S(192, __c24, 0) as any as S.Schema<CreateFirewallRuleResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateFirewallRule",
  telemetry: TELEMETRY,
  span: "CreateFirewallRule",
}));

export type CreateFirewallRuleGroupError =
  | AccessDeniedException
  | InternalServiceErrorException
  | LimitExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an empty DNS Firewall rule group for filtering DNS network traffic in a VPC. You can add rules to the new rule group
 * by calling CreateFirewallRule.
 */
export const createFirewallRuleGroup: API.OperationMethod<
  CreateFirewallRuleGroupRequest & RegionInput,
  CreateFirewallRuleGroupResponse,
  CreateFirewallRuleGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(200, __c25, 0) as any as S.Schema<CreateFirewallRuleGroupRequest>,
  output: __S(209, __c26, 1) as any as S.Schema<CreateFirewallRuleGroupResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    LimitExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateFirewallRuleGroup",
  telemetry: TELEMETRY,
  span: "CreateFirewallRuleGroup",
}));

export type CreateOutpostResolverError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a Route 53 Resolver on an Outpost.
 *
 * This operation applies to first-generation Outposts only. By default, Amazon Web Services doesn't set up
 * Resolver on second-generation Outposts. To use Resolver on a second-generation Outpost, contact
 * Amazon Web Services Support. If your second-generation Outpost already has Resolver, it keeps it.
 */
export const createOutpostResolver: API.OperationMethod<
  CreateOutpostResolverRequest & RegionInput,
  CreateOutpostResolverResponse,
  CreateOutpostResolverError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(216, __c27, 0) as any as S.Schema<CreateOutpostResolverRequest>,
  output: __S(232, __c29, 0) as any as S.Schema<CreateOutpostResolverResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateOutpostResolver",
  telemetry: TELEMETRY,
  span: "CreateOutpostResolver",
}));

export type CreateResolverEndpointError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | LimitExceededException
  | ResourceExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Creates a Resolver endpoint. There are two types of Resolver endpoints, inbound and outbound:
 *
 * - An *inbound Resolver endpoint* forwards DNS queries to the DNS service for a VPC
 * from your network.
 *
 * - An *outbound Resolver endpoint* forwards DNS queries from the DNS service for a VPC
 * to your network.
 */
export const createResolverEndpoint: API.OperationMethod<
  CreateResolverEndpointRequest & RegionInput,
  CreateResolverEndpointResponse,
  CreateResolverEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(242, __c30, 2) as any as S.Schema<CreateResolverEndpointRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<CreateResolverEndpointResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    LimitExceededException,
    ResourceExistsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateResolverEndpoint",
  telemetry: TELEMETRY,
  span: "CreateResolverEndpoint",
}));

export type CreateResolverQueryLogConfigError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | LimitExceededException
  | ResourceExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Creates a Resolver query logging configuration, which defines where you want Resolver to save DNS query logs that originate in your VPCs.
 * Resolver can log queries only for VPCs that are in the same Region as the query logging configuration.
 *
 * To specify which VPCs you want to log queries for, you use `AssociateResolverQueryLogConfig`. For more information, see
 * AssociateResolverQueryLogConfig.
 *
 * You can optionally use Resource Access Manager (RAM) to share a query logging configuration with other Amazon Web Services accounts. The other accounts
 * can then associate VPCs with the configuration. The query logs that Resolver creates for a configuration include all DNS queries that originate in all
 * VPCs that are associated with the configuration.
 */
export const createResolverQueryLogConfig: API.OperationMethod<
  CreateResolverQueryLogConfigRequest & RegionInput,
  CreateResolverQueryLogConfigResponse,
  CreateResolverQueryLogConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(248, __c31, 0) as any as S.Schema<CreateResolverQueryLogConfigRequest>,
  output: __S(256, __c32, 0) as any as S.Schema<CreateResolverQueryLogConfigResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    LimitExceededException,
    ResourceExistsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateResolverQueryLogConfig",
  telemetry: TELEMETRY,
  span: "CreateResolverQueryLogConfig",
}));

export type CreateResolverRuleError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | LimitExceededException
  | ResourceExistsException
  | ResourceNotFoundException
  | ResourceUnavailableException
  | ThrottlingException
  | CommonErrors;
/**
 * For DNS queries that originate in your VPCs, specifies which Resolver endpoint the queries pass through,
 * one domain name that you want to forward to your network, and the IP addresses of the DNS resolvers in your network.
 */
export const createResolverRule: API.OperationMethod<
  CreateResolverRuleRequest & RegionInput,
  CreateResolverRuleResponse,
  CreateResolverRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(272, __c34, 0) as any as S.Schema<CreateResolverRuleRequest>,
  output: __S(288, __c36, 0) as any as S.Schema<CreateResolverRuleResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    LimitExceededException,
    ResourceExistsException,
    ResourceNotFoundException,
    ResourceUnavailableException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateResolverRule",
  telemetry: TELEMETRY,
  span: "CreateResolverRule",
}));

export type DeleteFirewallDomainListError =
  | AccessDeniedException
  | ConflictException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes the specified domain list.
 */
export const deleteFirewallDomainList: API.OperationMethod<
  DeleteFirewallDomainListRequest & RegionInput,
  DeleteFirewallDomainListResponse,
  DeleteFirewallDomainListError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(296, __c37, 0) as any as S.Schema<DeleteFirewallDomainListRequest>,
  output: __S(168, __c21, 0) as any as S.Schema<DeleteFirewallDomainListResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteFirewallDomainList",
  telemetry: TELEMETRY,
  span: "DeleteFirewallDomainList",
}));

export type DeleteFirewallRuleError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the specified firewall rule. Identify the rule using either `FirewallDomainListId` (for domain-list and DNS Firewall Advanced rules) or `FirewallThreatProtectionId` (for partner-managed and DNS Firewall Advanced rules) -- together with `FirewallRuleGroupId`.
 *
 * `DeleteFirewallRule` is the only operation that succeeds against a rule whose `Status` is `CREATION_FAILED`.
 *
 * To delete an AutoAllowlist rule, identify it by `FirewallThreatProtectionId`. Deleting an AutoAllowlist rule also deletes its managed domain list and the domains that you allowed.
 */
export const deleteFirewallRule: API.OperationMethod<
  DeleteFirewallRuleRequest & RegionInput,
  DeleteFirewallRuleResponse,
  DeleteFirewallRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(304, __c38, 0) as any as S.Schema<DeleteFirewallRuleRequest>,
  output: __S(192, __c24, 0) as any as S.Schema<DeleteFirewallRuleResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteFirewallRule",
  telemetry: TELEMETRY,
  span: "DeleteFirewallRule",
}));

export type DeleteFirewallRuleGroupError =
  | AccessDeniedException
  | ConflictException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the specified firewall rule group.
 */
export const deleteFirewallRuleGroup: API.OperationMethod<
  DeleteFirewallRuleGroupRequest & RegionInput,
  DeleteFirewallRuleGroupResponse,
  DeleteFirewallRuleGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(312, __c39, 0) as any as S.Schema<DeleteFirewallRuleGroupRequest>,
  output: __S(209, __c26, 1) as any as S.Schema<DeleteFirewallRuleGroupResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteFirewallRuleGroup",
  telemetry: TELEMETRY,
  span: "DeleteFirewallRuleGroup",
}));

export type DeleteOutpostResolverError =
  | AccessDeniedException
  | ConflictException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a Resolver on the Outpost.
 *
 * This operation applies to first-generation Outposts only. On second-generation Outposts, Resolver
 * is managed automatically by Amazon Web Services and can't be deleted directly. To opt out of Resolver on
 * second-generation Outposts, contact Amazon Web Services Support.
 */
export const deleteOutpostResolver: API.OperationMethod<
  DeleteOutpostResolverRequest & RegionInput,
  DeleteOutpostResolverResponse,
  DeleteOutpostResolverError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(320, __c40, 0) as any as S.Schema<DeleteOutpostResolverRequest>,
  output: __S(232, __c29, 0) as any as S.Schema<DeleteOutpostResolverResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteOutpostResolver",
  telemetry: TELEMETRY,
  span: "DeleteOutpostResolver",
}));

export type DeleteResolverEndpointError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a Resolver endpoint. The effect of deleting a Resolver endpoint depends on whether it's an inbound or an outbound
 * Resolver endpoint:
 *
 * - **Inbound**: DNS queries from your network are no longer routed
 * to the DNS service for the specified VPC.
 *
 * - **Outbound**: DNS queries from a VPC are no longer routed to your network.
 */
export const deleteResolverEndpoint: API.OperationMethod<
  DeleteResolverEndpointRequest & RegionInput,
  DeleteResolverEndpointResponse,
  DeleteResolverEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(328, __c41, 0) as any as S.Schema<DeleteResolverEndpointRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<DeleteResolverEndpointResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteResolverEndpoint",
  telemetry: TELEMETRY,
  span: "DeleteResolverEndpoint",
}));

export type DeleteResolverQueryLogConfigError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a query logging configuration. When you delete a configuration, Resolver stops logging DNS queries for all of the Amazon VPCs that are
 * associated with the configuration. This also applies if the query logging configuration is shared with other Amazon Web Services accounts, and
 * the other accounts have associated VPCs with the shared configuration.
 *
 * Before you can delete a query logging configuration, you must first disassociate all VPCs from the configuration. See
 * DisassociateResolverQueryLogConfig.
 *
 * If you used Resource Access Manager (RAM) to share a query logging configuration with other accounts, you must stop sharing
 * the configuration before you can delete a configuration. The accounts that you shared the configuration with can first disassociate VPCs
 * that they associated with the configuration, but that's not necessary. If you stop sharing the configuration, those VPCs are automatically
 * disassociated from the configuration.
 */
export const deleteResolverQueryLogConfig: API.OperationMethod<
  DeleteResolverQueryLogConfigRequest & RegionInput,
  DeleteResolverQueryLogConfigResponse,
  DeleteResolverQueryLogConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(336, __c42, 0) as any as S.Schema<DeleteResolverQueryLogConfigRequest>,
  output: __S(256, __c32, 0) as any as S.Schema<DeleteResolverQueryLogConfigResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteResolverQueryLogConfig",
  telemetry: TELEMETRY,
  span: "DeleteResolverQueryLogConfig",
}));

export type DeleteResolverRuleError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | ResourceInUseException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a Resolver rule. Before you can delete a Resolver rule, you must disassociate it from all the VPCs that you
 * associated the Resolver rule with. For more information, see
 * DisassociateResolverRule.
 */
export const deleteResolverRule: API.OperationMethod<
  DeleteResolverRuleRequest & RegionInput,
  DeleteResolverRuleResponse,
  DeleteResolverRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(344, __c43, 0) as any as S.Schema<DeleteResolverRuleRequest>,
  output: __S(288, __c36, 0) as any as S.Schema<DeleteResolverRuleResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    ResourceInUseException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteResolverRule",
  telemetry: TELEMETRY,
  span: "DeleteResolverRule",
}));

export type DisassociateFirewallRuleGroupError =
  | AccessDeniedException
  | ConflictException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Disassociates a FirewallRuleGroup from a VPC, to remove DNS filtering from the VPC.
 */
export const disassociateFirewallRuleGroup: API.OperationMethod<
  DisassociateFirewallRuleGroupRequest & RegionInput,
  DisassociateFirewallRuleGroupResponse,
  DisassociateFirewallRuleGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c44, 0) as any as S.Schema<DisassociateFirewallRuleGroupRequest>,
  output: __S(24, __c3, 0) as any as S.Schema<DisassociateFirewallRuleGroupResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateFirewallRuleGroup",
  telemetry: TELEMETRY,
  span: "DisassociateFirewallRuleGroup",
}));

export type DisassociateResolverEndpointIpAddressError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | ResourceExistsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Removes IP addresses from an inbound or an outbound Resolver endpoint. If you want to remove more than one IP address,
 * submit one `DisassociateResolverEndpointIpAddress` request for each IP address.
 *
 * To add an IP address to an endpoint, see
 * AssociateResolverEndpointIpAddress.
 */
export const disassociateResolverEndpointIpAddress: API.OperationMethod<
  DisassociateResolverEndpointIpAddressRequest & RegionInput,
  DisassociateResolverEndpointIpAddressResponse,
  DisassociateResolverEndpointIpAddressError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(360, __c45, 0) as any as S.Schema<DisassociateResolverEndpointIpAddressRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<DisassociateResolverEndpointIpAddressResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    ResourceExistsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateResolverEndpointIpAddress",
  telemetry: TELEMETRY,
  span: "DisassociateResolverEndpointIpAddress",
}));

export type DisassociateResolverQueryLogConfigError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Disassociates a VPC from a query logging configuration.
 *
 * Before you can delete a query logging configuration, you must first disassociate all VPCs
 * from the configuration. If you used Resource Access Manager (RAM) to share a
 * query logging configuration with other accounts, VPCs can be disassociated from the
 * configuration in the following ways:
 *
 * - The accounts that you shared the configuration with can disassociate VPCs from the configuration.
 *
 * - You can stop sharing the configuration.
 */
export const disassociateResolverQueryLogConfig: API.OperationMethod<
  DisassociateResolverQueryLogConfigRequest & RegionInput,
  DisassociateResolverQueryLogConfigResponse,
  DisassociateResolverQueryLogConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(368, __c46, 0) as any as S.Schema<DisassociateResolverQueryLogConfigRequest>,
  output: __S(80, __c10, 0) as any as S.Schema<DisassociateResolverQueryLogConfigResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateResolverQueryLogConfig",
  telemetry: TELEMETRY,
  span: "DisassociateResolverQueryLogConfig",
}));

export type DisassociateResolverRuleError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Removes the association between a specified Resolver rule and a specified VPC.
 *
 * If you disassociate a Resolver rule from a VPC, Resolver stops forwarding DNS queries for the
 * domain name that you specified in the Resolver rule.
 */
export const disassociateResolverRule: API.OperationMethod<
  DisassociateResolverRuleRequest & RegionInput,
  DisassociateResolverRuleResponse,
  DisassociateResolverRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(376, __c47, 0) as any as S.Schema<DisassociateResolverRuleRequest>,
  output: __S(104, __c13, 0) as any as S.Schema<DisassociateResolverRuleResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateResolverRule",
  telemetry: TELEMETRY,
  span: "DisassociateResolverRule",
}));

export type GetFirewallConfigError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the configuration of the firewall behavior provided by DNS Firewall for a
 * single VPC from Amazon Virtual Private Cloud (Amazon VPC).
 */
export const getFirewallConfig: API.OperationMethod<
  GetFirewallConfigRequest & RegionInput,
  GetFirewallConfigResponse,
  GetFirewallConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(384, __c48, 0) as any as S.Schema<GetFirewallConfigRequest>,
  output: __S(400, __c50, 0) as any as S.Schema<GetFirewallConfigResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetFirewallConfig",
  telemetry: TELEMETRY,
  span: "GetFirewallConfig",
}));

export type GetFirewallDomainListError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves the specified firewall domain list.
 */
export const getFirewallDomainList: API.OperationMethod<
  GetFirewallDomainListRequest & RegionInput,
  GetFirewallDomainListResponse,
  GetFirewallDomainListError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(408, __c51, 0) as any as S.Schema<GetFirewallDomainListRequest>,
  output: __S(409, __c51, 1) as any as S.Schema<GetFirewallDomainListResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetFirewallDomainList",
  telemetry: TELEMETRY,
  span: "GetFirewallDomainList",
}));

export type GetFirewallRuleGroupError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves the specified firewall rule group.
 */
export const getFirewallRuleGroup: API.OperationMethod<
  GetFirewallRuleGroupRequest & RegionInput,
  GetFirewallRuleGroupResponse,
  GetFirewallRuleGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c52, 0) as any as S.Schema<GetFirewallRuleGroupRequest>,
  output: __S(209, __c26, 1) as any as S.Schema<GetFirewallRuleGroupResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetFirewallRuleGroup",
  telemetry: TELEMETRY,
  span: "GetFirewallRuleGroup",
}));

export type GetFirewallRuleGroupAssociationError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a firewall rule group association, which enables DNS filtering for a VPC with one rule group. A VPC can have more than one firewall rule group association, and a rule group can be associated with more than one VPC.
 */
export const getFirewallRuleGroupAssociation: API.OperationMethod<
  GetFirewallRuleGroupAssociationRequest & RegionInput,
  GetFirewallRuleGroupAssociationResponse,
  GetFirewallRuleGroupAssociationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(424, __c53, 0) as any as S.Schema<GetFirewallRuleGroupAssociationRequest>,
  output: __S(24, __c3, 0) as any as S.Schema<GetFirewallRuleGroupAssociationResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetFirewallRuleGroupAssociation",
  telemetry: TELEMETRY,
  span: "GetFirewallRuleGroupAssociation",
}));

export type GetFirewallRuleGroupPolicyError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the Identity and Access Management (Amazon Web Services IAM) policy for sharing the
 * specified rule group. You can use the policy to share the rule group using Resource Access Manager (RAM).
 */
export const getFirewallRuleGroupPolicy: API.OperationMethod<
  GetFirewallRuleGroupPolicyRequest & RegionInput,
  GetFirewallRuleGroupPolicyResponse,
  GetFirewallRuleGroupPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(432, __c54, 0) as any as S.Schema<GetFirewallRuleGroupPolicyRequest>,
  output: __S(433, __c54, 1) as any as S.Schema<GetFirewallRuleGroupPolicyResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetFirewallRuleGroupPolicy",
  telemetry: TELEMETRY,
  span: "GetFirewallRuleGroupPolicy",
}));

export type GetOutpostResolverError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets information about a specified Resolver on the Outpost, such as its instance count and
 * type, name, and the current status of the Resolver.
 */
export const getOutpostResolver: API.OperationMethod<
  GetOutpostResolverRequest & RegionInput,
  GetOutpostResolverResponse,
  GetOutpostResolverError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(440, __c55, 0) as any as S.Schema<GetOutpostResolverRequest>,
  output: __S(232, __c29, 0) as any as S.Schema<GetOutpostResolverResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOutpostResolver",
  telemetry: TELEMETRY,
  span: "GetOutpostResolver",
}));

export type GetResolverConfigError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the behavior configuration of Route 53 Resolver behavior for a single VPC from
 * Amazon Virtual Private Cloud.
 */
export const getResolverConfig: API.OperationMethod<
  GetResolverConfigRequest & RegionInput,
  GetResolverConfigResponse,
  GetResolverConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c56, 0) as any as S.Schema<GetResolverConfigRequest>,
  output: __S(464, __c58, 0) as any as S.Schema<GetResolverConfigResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetResolverConfig",
  telemetry: TELEMETRY,
  span: "GetResolverConfig",
}));

export type GetResolverDnssecConfigError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Gets DNSSEC validation information for a specified resource.
 */
export const getResolverDnssecConfig: API.OperationMethod<
  GetResolverDnssecConfigRequest & RegionInput,
  GetResolverDnssecConfigResponse,
  GetResolverDnssecConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(472, __c59, 0) as any as S.Schema<GetResolverDnssecConfigRequest>,
  output: __S(488, __c61, 0) as any as S.Schema<GetResolverDnssecConfigResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetResolverDnssecConfig",
  telemetry: TELEMETRY,
  span: "GetResolverDnssecConfig",
}));

export type GetResolverEndpointError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Gets information about a specified Resolver endpoint, such as whether it's an inbound or an outbound Resolver endpoint, and the
 * current status of the endpoint.
 */
export const getResolverEndpoint: API.OperationMethod<
  GetResolverEndpointRequest & RegionInput,
  GetResolverEndpointResponse,
  GetResolverEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(496, __c62, 0) as any as S.Schema<GetResolverEndpointRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<GetResolverEndpointResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetResolverEndpoint",
  telemetry: TELEMETRY,
  span: "GetResolverEndpoint",
}));

export type GetResolverQueryLogConfigError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Gets information about a specified Resolver query logging configuration, such as the number of VPCs that the configuration
 * is logging queries for and the location that logs are sent to.
 */
export const getResolverQueryLogConfig: API.OperationMethod<
  GetResolverQueryLogConfigRequest & RegionInput,
  GetResolverQueryLogConfigResponse,
  GetResolverQueryLogConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(504, __c63, 0) as any as S.Schema<GetResolverQueryLogConfigRequest>,
  output: __S(256, __c32, 0) as any as S.Schema<GetResolverQueryLogConfigResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetResolverQueryLogConfig",
  telemetry: TELEMETRY,
  span: "GetResolverQueryLogConfig",
}));

export type GetResolverQueryLogConfigAssociationError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Gets information about a specified association between a Resolver query logging configuration and an Amazon VPC. When you associate a VPC
 * with a query logging configuration, Resolver logs DNS queries that originate in that VPC.
 */
export const getResolverQueryLogConfigAssociation: API.OperationMethod<
  GetResolverQueryLogConfigAssociationRequest & RegionInput,
  GetResolverQueryLogConfigAssociationResponse,
  GetResolverQueryLogConfigAssociationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c64, 0) as any as S.Schema<GetResolverQueryLogConfigAssociationRequest>,
  output: __S(80, __c10, 0) as any as S.Schema<GetResolverQueryLogConfigAssociationResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetResolverQueryLogConfigAssociation",
  telemetry: TELEMETRY,
  span: "GetResolverQueryLogConfigAssociation",
}));

export type GetResolverQueryLogConfigPolicyError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | UnknownResourceException
  | CommonErrors;
/**
 * Gets information about a query logging policy. A query logging policy specifies the Resolver query logging
 * operations and resources that you want to allow another Amazon Web Services account to be able to use.
 */
export const getResolverQueryLogConfigPolicy: API.OperationMethod<
  GetResolverQueryLogConfigPolicyRequest & RegionInput,
  GetResolverQueryLogConfigPolicyResponse,
  GetResolverQueryLogConfigPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(520, __c65, 0) as any as S.Schema<GetResolverQueryLogConfigPolicyRequest>,
  output: __S(521, __c65, 1) as any as S.Schema<GetResolverQueryLogConfigPolicyResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    UnknownResourceException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetResolverQueryLogConfigPolicy",
  telemetry: TELEMETRY,
  span: "GetResolverQueryLogConfigPolicy",
}));

export type GetResolverRuleError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Gets information about a specified Resolver rule, such as the domain name that the rule forwards DNS queries for and the ID of the
 * outbound Resolver endpoint that the rule is associated with.
 */
export const getResolverRule: API.OperationMethod<
  GetResolverRuleRequest & RegionInput,
  GetResolverRuleResponse,
  GetResolverRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(528, __c66, 0) as any as S.Schema<GetResolverRuleRequest>,
  output: __S(288, __c36, 0) as any as S.Schema<GetResolverRuleResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetResolverRule",
  telemetry: TELEMETRY,
  span: "GetResolverRule",
}));

export type GetResolverRuleAssociationError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Gets information about an association between a specified Resolver rule and a VPC. You associate a Resolver rule and a VPC using
 * AssociateResolverRule.
 */
export const getResolverRuleAssociation: API.OperationMethod<
  GetResolverRuleAssociationRequest & RegionInput,
  GetResolverRuleAssociationResponse,
  GetResolverRuleAssociationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(536, __c67, 0) as any as S.Schema<GetResolverRuleAssociationRequest>,
  output: __S(104, __c13, 0) as any as S.Schema<GetResolverRuleAssociationResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetResolverRuleAssociation",
  telemetry: TELEMETRY,
  span: "GetResolverRuleAssociation",
}));

export type GetResolverRulePolicyError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | UnknownResourceException
  | CommonErrors;
/**
 * Gets information about the Resolver rule policy for a specified rule. A Resolver rule policy includes the rule that you want to share
 * with another account, the account that you want to share the rule with, and the Resolver operations that you want to allow the account to use.
 */
export const getResolverRulePolicy: API.OperationMethod<
  GetResolverRulePolicyRequest & RegionInput,
  GetResolverRulePolicyResponse,
  GetResolverRulePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c68, 0) as any as S.Schema<GetResolverRulePolicyRequest>,
  output: __S(545, __c68, 1) as any as S.Schema<GetResolverRulePolicyResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    UnknownResourceException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetResolverRulePolicy",
  telemetry: TELEMETRY,
  span: "GetResolverRulePolicy",
}));

export type ImportFirewallDomainsError =
  | AccessDeniedException
  | ConflictException
  | InternalServiceErrorException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Imports domain names from a file into a domain list, for use in a DNS firewall rule group.
 *
 * You can't import into an AutoAllowlist rule's managed domain list. To seed such a list, specify `ImportFromFirewallDomainListId` when you create the rule.
 *
 * Each domain specification in your domain list must satisfy the following
 * requirements:
 *
 * - It can optionally start with `*` (asterisk).
 *
 * - With the exception of the optional starting asterisk, it must only contain
 * the following characters: `A-Z`, `a-z`,
 * `0-9`, `-` (hyphen).
 *
 * - It must be from 1-255 characters in length.
 */
export const importFirewallDomains: API.OperationMethod<
  ImportFirewallDomainsRequest & RegionInput,
  ImportFirewallDomainsResponse,
  ImportFirewallDomainsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(552, __c69, 0) as any as S.Schema<ImportFirewallDomainsRequest>,
  output: __S(560, __c70, 0) as any as S.Schema<ImportFirewallDomainsResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServiceErrorException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ImportFirewallDomains",
  telemetry: TELEMETRY,
  span: "ImportFirewallDomains",
}));

export type ListFirewallConfigsError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the firewall configurations that you have defined. DNS Firewall uses the configurations to manage firewall behavior for your VPCs.
 *
 * A single call might return only a partial list of the configurations. For information, see `MaxResults`.
 */
export const listFirewallConfigs: API.PaginatedOperationMethod<
  ListFirewallConfigsRequest & RegionInput,
  ListFirewallConfigsResponse,
  ListFirewallConfigsError,
  Credentials | HttpClient.HttpClient,
  FirewallConfig
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(568, __c71, 0) as any as S.Schema<ListFirewallConfigsRequest>,
  output: __S(570, __c71, 2) as any as S.Schema<ListFirewallConfigsResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListFirewallConfigs",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "FirewallConfigs",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListFirewallConfigs",
})) as any;

export type ListFirewallDomainListsError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the firewall domain lists that you have defined. For each firewall domain list, you can retrieve the domains that are defined for a list by calling ListFirewallDomains.
 *
 * A single call to this list operation might return only a partial list of the domain lists. For information, see `MaxResults`.
 */
export const listFirewallDomainLists: API.PaginatedOperationMethod<
  ListFirewallDomainListsRequest & RegionInput,
  ListFirewallDomainListsResponse,
  ListFirewallDomainListsError,
  Credentials | HttpClient.HttpClient,
  FirewallDomainListMetadata
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(576, __c72, 0) as any as S.Schema<ListFirewallDomainListsRequest>,
  output: __S(579, __c72, 3) as any as S.Schema<ListFirewallDomainListsResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListFirewallDomainLists",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "FirewallDomainLists",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListFirewallDomainLists",
})) as any;

export type ListFirewallDomainsError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the domains that you have defined for the specified firewall domain list.
 *
 * A single call might return only a partial list of the domains. For information, see `MaxResults`.
 */
export const listFirewallDomains: API.PaginatedOperationMethod<
  ListFirewallDomainsRequest & RegionInput,
  ListFirewallDomainsResponse,
  ListFirewallDomainsError,
  Credentials | HttpClient.HttpClient,
  FirewallDomainName
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(584, __c73, 0) as any as S.Schema<ListFirewallDomainsRequest>,
  output: __S(585, __c73, 1) as any as S.Schema<ListFirewallDomainsResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListFirewallDomains",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Domains",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListFirewallDomains",
})) as any;

export type ListFirewallRuleDomainsError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the domains of an AutoAllowlist firewall rule. Only the owner of the rule group can call this operation. Results are paginated. Use `MaxResults` and `NextToken` to retrieve additional domains.
 *
 * Identify the rule by `FirewallThreatProtectionId` to get the domains that DNS Firewall observed in the VPCs that use the rule group, through a rule group association or through a Route 53 Profile that includes the rule group, including VPCs in other accounts. Each domain is returned with its `DomainStatus` and request counts. Use `QueryOptions` to filter and sort the results.
 *
 * Identify the rule's managed domain list by `FirewallDomainListId` to get the domains that the rule currently allows. For any other domain list, use ListFirewallDomains.
 */
export const listFirewallRuleDomains: API.PaginatedOperationMethod<
  ListFirewallRuleDomainsRequest & RegionInput,
  ListFirewallRuleDomainsResponse,
  ListFirewallRuleDomainsError,
  Credentials | HttpClient.HttpClient,
  FirewallRuleDomain
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(593, __c74, 1) as any as S.Schema<ListFirewallRuleDomainsRequest>,
  output: __S(596, __c74, 4) as any as S.Schema<ListFirewallRuleDomainsResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListFirewallRuleDomains",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Domains",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListFirewallRuleDomains",
})) as any;

export type ListFirewallRuleGroupAssociationsError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the firewall rule group associations that you have defined. Each association enables DNS filtering for a VPC with one rule group.
 *
 * A single call might return only a partial list of the associations. For information, see `MaxResults`.
 */
export const listFirewallRuleGroupAssociations: API.PaginatedOperationMethod<
  ListFirewallRuleGroupAssociationsRequest & RegionInput,
  ListFirewallRuleGroupAssociationsResponse,
  ListFirewallRuleGroupAssociationsError,
  Credentials | HttpClient.HttpClient,
  FirewallRuleGroupAssociation
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(600, __c75, 0) as any as S.Schema<ListFirewallRuleGroupAssociationsRequest>,
  output: __S(602, __c75, 2) as any as S.Schema<ListFirewallRuleGroupAssociationsResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListFirewallRuleGroupAssociations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "FirewallRuleGroupAssociations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListFirewallRuleGroupAssociations",
})) as any;

export type ListFirewallRuleGroupsError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the minimal high-level information for the rule groups that you have defined.
 *
 * A single call might return only a partial list of the rule groups. For information, see `MaxResults`.
 */
export const listFirewallRuleGroups: API.PaginatedOperationMethod<
  ListFirewallRuleGroupsRequest & RegionInput,
  ListFirewallRuleGroupsResponse,
  ListFirewallRuleGroupsError,
  Credentials | HttpClient.HttpClient,
  FirewallRuleGroupMetadata
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(608, __c76, 0) as any as S.Schema<ListFirewallRuleGroupsRequest>,
  output: __S(611, __c76, 3) as any as S.Schema<ListFirewallRuleGroupsResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListFirewallRuleGroups",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "FirewallRuleGroups",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListFirewallRuleGroups",
})) as any;

export type ListFirewallRulesError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the firewall rules that you have defined for the specified firewall rule group. DNS Firewall uses the rules in a rule group to filter DNS network traffic for a VPC.
 *
 * A single call might return only a partial list of the rules. For information, see `MaxResults`.
 *
 * For rules that require asynchronous provisioning, the response includes `Status` (see FirewallRule) and, on failure, `StatusMessage` with the reason.
 */
export const listFirewallRules: API.PaginatedOperationMethod<
  ListFirewallRulesRequest & RegionInput,
  ListFirewallRulesResponse,
  ListFirewallRulesError,
  Credentials | HttpClient.HttpClient,
  FirewallRule
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(616, __c77, 0) as any as S.Schema<ListFirewallRulesRequest>,
  output: __S(617, __c77, 1) as any as S.Schema<ListFirewallRulesResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListFirewallRules",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "FirewallRules",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListFirewallRules",
})) as any;

export type ListFirewallRuleTypesError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the rule-type variants that can be used in the `FirewallRuleType` field of CreateFirewallRule and UpdateFirewallRule. Each returned FirewallRuleTypeDefinition identifies one variant + value combination -- for example, `FirewallAdvancedContentCategory` + `VIOLENCE_AND_HATE_SPEECH`, or `PartnerThreatProtection` + a partner-managed feed.
 *
 * The supported `RuleType` filter values are `FirewallAdvancedContentCategory`, `FirewallAdvancedThreatCategory`, `DnsThreatProtection`, and `PartnerThreatProtection`. When a returned definition's variant requires an external subscription (currently only `PartnerThreatProtection`), the response also includes a SubscriptionInfo identifying the Amazon Web Services Marketplace product that backs it; absence of `SubscriptionInfo` means the variant is fully managed by Amazon Web Services and requires no separate subscription.
 */
export const listFirewallRuleTypes: API.PaginatedOperationMethod<
  ListFirewallRuleTypesRequest & RegionInput,
  ListFirewallRuleTypesResponse,
  ListFirewallRuleTypesError,
  Credentials | HttpClient.HttpClient,
  FirewallRuleTypeDefinition
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(624, __c78, 0) as any as S.Schema<ListFirewallRuleTypesRequest>,
  output: __S(628, __c78, 4) as any as S.Schema<ListFirewallRuleTypesResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListFirewallRuleTypes",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "FirewallRuleTypes",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListFirewallRuleTypes",
})) as any;

export type ListOutpostResolversError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all the Resolvers on Outposts that were created using the current Amazon Web Services account.
 */
export const listOutpostResolvers: API.PaginatedOperationMethod<
  ListOutpostResolversRequest & RegionInput,
  ListOutpostResolversResponse,
  ListOutpostResolversError,
  Credentials | HttpClient.HttpClient,
  OutpostResolver
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(632, __c79, 0) as any as S.Schema<ListOutpostResolversRequest>,
  output: __S(634, __c79, 2) as any as S.Schema<ListOutpostResolversResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListOutpostResolvers",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "OutpostResolvers",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListOutpostResolvers",
})) as any;

export type ListResolverConfigsError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidNextTokenException
  | InvalidParameterException
  | InvalidRequestException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the Resolver configurations that you have defined.
 * Route 53 Resolver uses the configurations to manage DNS resolution behavior for your VPCs.
 */
export const listResolverConfigs: API.PaginatedOperationMethod<
  ListResolverConfigsRequest & RegionInput,
  ListResolverConfigsResponse,
  ListResolverConfigsError,
  Credentials | HttpClient.HttpClient,
  ResolverConfig
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(640, __c80, 0) as any as S.Schema<ListResolverConfigsRequest>,
  output: __S(642, __c80, 2) as any as S.Schema<ListResolverConfigsResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidNextTokenException,
    InvalidParameterException,
    InvalidRequestException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResolverConfigs",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ResolverConfigs",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResolverConfigs",
})) as any;

export type ListResolverDnssecConfigsError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidNextTokenException
  | InvalidParameterException
  | InvalidRequestException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists the configurations for DNSSEC validation that are associated with the current Amazon Web Services account.
 */
export const listResolverDnssecConfigs: API.PaginatedOperationMethod<
  ListResolverDnssecConfigsRequest & RegionInput,
  ListResolverDnssecConfigsResponse,
  ListResolverDnssecConfigsError,
  Credentials | HttpClient.HttpClient,
  ResolverDnssecConfig
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(648, __c81, 0) as any as S.Schema<ListResolverDnssecConfigsRequest>,
  output: __S(650, __c81, 2) as any as S.Schema<ListResolverDnssecConfigsResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidNextTokenException,
    InvalidParameterException,
    InvalidRequestException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResolverDnssecConfigs",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ResolverDnssecConfigs",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResolverDnssecConfigs",
})) as any;

export type ListResolverEndpointIpAddressesError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidNextTokenException
  | InvalidParameterException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Gets the IP addresses for a specified Resolver endpoint.
 */
export const listResolverEndpointIpAddresses: API.PaginatedOperationMethod<
  ListResolverEndpointIpAddressesRequest & RegionInput,
  ListResolverEndpointIpAddressesResponse,
  ListResolverEndpointIpAddressesError,
  Credentials | HttpClient.HttpClient,
  IpAddressResponse
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(664, __c83, 0) as any as S.Schema<ListResolverEndpointIpAddressesRequest>,
  output: __S(667, __c83, 3) as any as S.Schema<ListResolverEndpointIpAddressesResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidNextTokenException,
    InvalidParameterException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResolverEndpointIpAddresses",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "IpAddresses",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResolverEndpointIpAddresses",
})) as any;

export type ListResolverEndpointsError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidNextTokenException
  | InvalidParameterException
  | InvalidRequestException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists all the Resolver endpoints that were created using the current Amazon Web Services account.
 */
export const listResolverEndpoints: API.PaginatedOperationMethod<
  ListResolverEndpointsRequest & RegionInput,
  ListResolverEndpointsResponse,
  ListResolverEndpointsError,
  Credentials | HttpClient.HttpClient,
  ResolverEndpoint
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(672, __c84, 0) as any as S.Schema<ListResolverEndpointsRequest>,
  output: __S(674, __c84, 2) as any as S.Schema<ListResolverEndpointsResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidNextTokenException,
    InvalidParameterException,
    InvalidRequestException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResolverEndpoints",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ResolverEndpoints",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResolverEndpoints",
})) as any;

export type ListResolverQueryLogConfigAssociationsError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | LimitExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists information about associations between Amazon VPCs and query logging configurations.
 */
export const listResolverQueryLogConfigAssociations: API.PaginatedOperationMethod<
  ListResolverQueryLogConfigAssociationsRequest & RegionInput,
  ListResolverQueryLogConfigAssociationsResponse,
  ListResolverQueryLogConfigAssociationsError,
  Credentials | HttpClient.HttpClient,
  ResolverQueryLogConfigAssociation
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(680, __c85, 0) as any as S.Schema<ListResolverQueryLogConfigAssociationsRequest>,
  output: __S(682, __c85, 2) as any as S.Schema<ListResolverQueryLogConfigAssociationsResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    LimitExceededException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResolverQueryLogConfigAssociations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ResolverQueryLogConfigAssociations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResolverQueryLogConfigAssociations",
})) as any;

export type ListResolverQueryLogConfigsError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidNextTokenException
  | InvalidParameterException
  | InvalidRequestException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists information about the specified query logging configurations. Each configuration defines where you want Resolver to save
 * DNS query logs and specifies the VPCs that you want to log queries for.
 */
export const listResolverQueryLogConfigs: API.PaginatedOperationMethod<
  ListResolverQueryLogConfigsRequest & RegionInput,
  ListResolverQueryLogConfigsResponse,
  ListResolverQueryLogConfigsError,
  Credentials | HttpClient.HttpClient,
  ResolverQueryLogConfig
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(688, __c86, 0) as any as S.Schema<ListResolverQueryLogConfigsRequest>,
  output: __S(690, __c86, 2) as any as S.Schema<ListResolverQueryLogConfigsResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidNextTokenException,
    InvalidParameterException,
    InvalidRequestException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResolverQueryLogConfigs",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ResolverQueryLogConfigs",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResolverQueryLogConfigs",
})) as any;

export type ListResolverRuleAssociationsError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidNextTokenException
  | InvalidParameterException
  | InvalidRequestException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists the associations that were created between Resolver rules and VPCs using the current Amazon Web Services account.
 */
export const listResolverRuleAssociations: API.PaginatedOperationMethod<
  ListResolverRuleAssociationsRequest & RegionInput,
  ListResolverRuleAssociationsResponse,
  ListResolverRuleAssociationsError,
  Credentials | HttpClient.HttpClient,
  ResolverRuleAssociation
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(696, __c87, 0) as any as S.Schema<ListResolverRuleAssociationsRequest>,
  output: __S(698, __c87, 2) as any as S.Schema<ListResolverRuleAssociationsResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidNextTokenException,
    InvalidParameterException,
    InvalidRequestException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResolverRuleAssociations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ResolverRuleAssociations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResolverRuleAssociations",
})) as any;

export type ListResolverRulesError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidNextTokenException
  | InvalidParameterException
  | InvalidRequestException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists the Resolver rules that were created using the current Amazon Web Services account.
 */
export const listResolverRules: API.PaginatedOperationMethod<
  ListResolverRulesRequest & RegionInput,
  ListResolverRulesResponse,
  ListResolverRulesError,
  Credentials | HttpClient.HttpClient,
  ResolverRule
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(704, __c88, 0) as any as S.Schema<ListResolverRulesRequest>,
  output: __S(706, __c88, 2) as any as S.Schema<ListResolverRulesResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidNextTokenException,
    InvalidParameterException,
    InvalidRequestException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResolverRules",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ResolverRules",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResolverRules",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidNextTokenException
  | InvalidParameterException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists the tags that you associated with the specified resource.
 */
export const listTagsForResource: API.PaginatedOperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient,
  Tag
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(712, __c89, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(713, __c89, 1) as any as S.Schema<ListTagsForResourceResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidNextTokenException,
    InvalidParameterException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Tags",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
})) as any;

export type PutFirewallRuleGroupPolicyError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Attaches an Identity and Access Management (Amazon Web Services IAM) policy for sharing the rule
 * group. You can use the policy to share the rule group using Resource Access Manager
 * (RAM).
 */
export const putFirewallRuleGroupPolicy: API.OperationMethod<
  PutFirewallRuleGroupPolicyRequest & RegionInput,
  PutFirewallRuleGroupPolicyResponse,
  PutFirewallRuleGroupPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(720, __c90, 0) as any as S.Schema<PutFirewallRuleGroupPolicyRequest>,
  output: __S(728, __c91, 0) as any as S.Schema<PutFirewallRuleGroupPolicyResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutFirewallRuleGroupPolicy",
  telemetry: TELEMETRY,
  span: "PutFirewallRuleGroupPolicy",
}));

export type PutResolverQueryLogConfigPolicyError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidPolicyDocument
  | InvalidRequestException
  | UnknownResourceException
  | CommonErrors;
/**
 * Specifies an Amazon Web Services account that you want to share a query logging configuration with, the query logging configuration that you want to share,
 * and the operations that you want the account to be able to perform on the configuration.
 */
export const putResolverQueryLogConfigPolicy: API.OperationMethod<
  PutResolverQueryLogConfigPolicyRequest & RegionInput,
  PutResolverQueryLogConfigPolicyResponse,
  PutResolverQueryLogConfigPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(736, __c92, 0) as any as S.Schema<PutResolverQueryLogConfigPolicyRequest>,
  output: __S(728, __c91, 0) as any as S.Schema<PutResolverQueryLogConfigPolicyResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidPolicyDocument,
    InvalidRequestException,
    UnknownResourceException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutResolverQueryLogConfigPolicy",
  telemetry: TELEMETRY,
  span: "PutResolverQueryLogConfigPolicy",
}));

export type PutResolverRulePolicyError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidPolicyDocument
  | UnknownResourceException
  | CommonErrors;
/**
 * Specifies an Amazon Web Services rule that you want to share with another account, the account that you want to share the rule with,
 * and the operations that you want the account to be able to perform on the rule.
 */
export const putResolverRulePolicy: API.OperationMethod<
  PutResolverRulePolicyRequest & RegionInput,
  PutResolverRulePolicyResponse,
  PutResolverRulePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(744, __c93, 0) as any as S.Schema<PutResolverRulePolicyRequest>,
  output: __S(728, __c91, 0) as any as S.Schema<PutResolverRulePolicyResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidPolicyDocument,
    UnknownResourceException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutResolverRulePolicy",
  telemetry: TELEMETRY,
  span: "PutResolverRulePolicy",
}));

export type TagResourceError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | InvalidTagException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Adds one or more tags to a specified resource.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(752, __c94, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(760, __c95, 0) as any as S.Schema<TagResourceResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    InvalidTagException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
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
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Removes one or more tags from a specified resource.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(768, __c96, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(760, __c95, 0) as any as S.Schema<UntagResourceResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateFirewallConfigError =
  | AccessDeniedException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the configuration of the firewall behavior provided by DNS Firewall for a single
 * VPC from Amazon Virtual Private Cloud (Amazon VPC).
 */
export const updateFirewallConfig: API.OperationMethod<
  UpdateFirewallConfigRequest & RegionInput,
  UpdateFirewallConfigResponse,
  UpdateFirewallConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(776, __c97, 0) as any as S.Schema<UpdateFirewallConfigRequest>,
  output: __S(400, __c50, 0) as any as S.Schema<UpdateFirewallConfigResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateFirewallConfig",
  telemetry: TELEMETRY,
  span: "UpdateFirewallConfig",
}));

export type UpdateFirewallDomainsError =
  | AccessDeniedException
  | ConflictException
  | InternalServiceErrorException
  | LimitExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the firewall domain list from an array of domain specifications.
 *
 * For an AutoAllowlist rule's managed domain list, use `ADD` to approve observed domains, `REMOVE` to stop allowing domains, unless a wildcard entry that's still on the list matches them, and `DENY` to dismiss observed domains. `REPLACE` and ImportFirewallDomains aren't supported for these lists.
 *
 * DNS Firewall throttles `UpdateFirewallDomains` requests based on both the request rate and the total number of domains across your requests.
 *
 * **Best Practice for Updating Domain Lists**
 *
 * If you only need to modify a subset of domains, use the `ADD` or `REMOVE` operations instead of `REPLACE`. With `REPLACE`, you send the complete list you want to end up with, and throttling counts every domain in that request, including domains that aren't changing, which can use up your available throttling capacity.
 */
export const updateFirewallDomains: API.OperationMethod<
  UpdateFirewallDomainsRequest & RegionInput,
  UpdateFirewallDomainsResponse,
  UpdateFirewallDomainsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(784, __c98, 0) as any as S.Schema<UpdateFirewallDomainsRequest>,
  output: __S(560, __c70, 0) as any as S.Schema<UpdateFirewallDomainsResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServiceErrorException,
    LimitExceededException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateFirewallDomains",
  telemetry: TELEMETRY,
  span: "UpdateFirewallDomains",
}));

export type UpdateFirewallRuleError =
  | AccessDeniedException
  | ConflictException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the specified firewall rule. The rule's `FirewallRuleType`, `FirewallDomainListId`, and top-level `DnsThreatProtection` match source cannot be changed after creation. Rules whose `Status` is `CREATING` or `CREATION_FAILED` cannot be updated; remove a failed rule with DeleteFirewallRule.
 */
export const updateFirewallRule: API.OperationMethod<
  UpdateFirewallRuleRequest & RegionInput,
  UpdateFirewallRuleResponse,
  UpdateFirewallRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(792, __c99, 0) as any as S.Schema<UpdateFirewallRuleRequest>,
  output: __S(192, __c24, 0) as any as S.Schema<UpdateFirewallRuleResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateFirewallRule",
  telemetry: TELEMETRY,
  span: "UpdateFirewallRule",
}));

export type UpdateFirewallRuleGroupAssociationError =
  | AccessDeniedException
  | ConflictException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Changes the association of a FirewallRuleGroup with a VPC. The association enables DNS filtering for the VPC.
 */
export const updateFirewallRuleGroupAssociation: API.OperationMethod<
  UpdateFirewallRuleGroupAssociationRequest & RegionInput,
  UpdateFirewallRuleGroupAssociationResponse,
  UpdateFirewallRuleGroupAssociationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c100, 0) as any as S.Schema<UpdateFirewallRuleGroupAssociationRequest>,
  output: __S(24, __c3, 0) as any as S.Schema<UpdateFirewallRuleGroupAssociationResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateFirewallRuleGroupAssociation",
  telemetry: TELEMETRY,
  span: "UpdateFirewallRuleGroupAssociation",
}));

export type UpdateOutpostResolverError =
  | AccessDeniedException
  | ConflictException
  | InternalServiceErrorException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * You can use `UpdateOutpostResolver` to update the instance count, type, or name of a Resolver on an Outpost.
 *
 * This operation applies to first-generation Outposts only. On second-generation Outposts, Resolver
 * is managed automatically by Amazon Web Services and can't be updated directly.
 */
export const updateOutpostResolver: API.OperationMethod<
  UpdateOutpostResolverRequest & RegionInput,
  UpdateOutpostResolverResponse,
  UpdateOutpostResolverError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(808, __c101, 0) as any as S.Schema<UpdateOutpostResolverRequest>,
  output: __S(232, __c29, 0) as any as S.Schema<UpdateOutpostResolverResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServiceErrorException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateOutpostResolver",
  telemetry: TELEMETRY,
  span: "UpdateOutpostResolver",
}));

export type UpdateResolverConfigError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ResourceUnavailableException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the behavior configuration of Route 53 Resolver behavior for a single VPC from
 * Amazon Virtual Private Cloud.
 */
export const updateResolverConfig: API.OperationMethod<
  UpdateResolverConfigRequest & RegionInput,
  UpdateResolverConfigResponse,
  UpdateResolverConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(816, __c102, 0) as any as S.Schema<UpdateResolverConfigRequest>,
  output: __S(464, __c58, 0) as any as S.Schema<UpdateResolverConfigResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ResourceUnavailableException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateResolverConfig",
  telemetry: TELEMETRY,
  span: "UpdateResolverConfig",
}));

export type UpdateResolverDnssecConfigError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Updates an existing DNSSEC validation configuration. If there is no existing DNSSEC validation configuration, one is created.
 */
export const updateResolverDnssecConfig: API.OperationMethod<
  UpdateResolverDnssecConfigRequest & RegionInput,
  UpdateResolverDnssecConfigResponse,
  UpdateResolverDnssecConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(824, __c103, 0) as any as S.Schema<UpdateResolverDnssecConfigRequest>,
  output: __S(488, __c61, 0) as any as S.Schema<UpdateResolverDnssecConfigResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateResolverDnssecConfig",
  telemetry: TELEMETRY,
  span: "UpdateResolverDnssecConfig",
}));

export type UpdateResolverEndpointError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Updates the name, or endpoint type for an inbound or an outbound Resolver endpoint.
 * You can only update between IPV4 and DUALSTACK, IPV6 endpoint type can't be updated to other type.
 */
export const updateResolverEndpoint: API.OperationMethod<
  UpdateResolverEndpointRequest & RegionInput,
  UpdateResolverEndpointResponse,
  UpdateResolverEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(834, __c104, 2) as any as S.Schema<UpdateResolverEndpointRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<UpdateResolverEndpointResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateResolverEndpoint",
  telemetry: TELEMETRY,
  span: "UpdateResolverEndpoint",
}));

export type UpdateResolverRuleError =
  | AccessDeniedException
  | InternalServiceErrorException
  | InvalidParameterException
  | InvalidRequestException
  | LimitExceededException
  | ResourceNotFoundException
  | ResourceUnavailableException
  | ThrottlingException
  | CommonErrors;
/**
 * Updates settings for a specified Resolver rule. `ResolverRuleId` is required, and all other parameters are optional.
 * If you don't specify a parameter, it retains its current value.
 */
export const updateResolverRule: API.OperationMethod<
  UpdateResolverRuleRequest & RegionInput,
  UpdateResolverRuleResponse,
  UpdateResolverRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(841, __c105, 1) as any as S.Schema<UpdateResolverRuleRequest>,
  output: __S(288, __c36, 0) as any as S.Schema<UpdateResolverRuleResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceErrorException,
    InvalidParameterException,
    InvalidRequestException,
    LimitExceededException,
    ResourceNotFoundException,
    ResourceUnavailableException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateResolverRule",
  telemetry: TELEMETRY,
  span: "UpdateResolverRule",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CreatorRequestId: S.optional(S.String).pipe(T.IdempotencyToken()),
          FirewallRuleGroupId: S.String,
          VpcId: S.String,
          Priority: S.Number,
          Name: S.String,
          MutationProtection: S.optional(S.String),
          Tags: S.optional(__S(9, __c1, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AssociateFirewallRuleGroupRequest" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Key: S.String, Value: S.String })).annotate({
        identifier: "Tag",
      });
    case 1:
      return S.Array(__S(8, __c1, 0));
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.optional(S.String),
          Arn: S.optional(S.String),
          FirewallRuleGroupId: S.optional(S.String),
          VpcId: S.optional(S.String),
          Name: S.optional(S.String),
          Priority: S.optional(S.Number),
          MutationProtection: S.optional(S.String),
          ManagedOwnerName: S.optional(S.String),
          Status: S.optional(S.String),
          StatusMessage: S.optional(S.String),
          CreatorRequestId: S.optional(S.String),
          CreationTime: S.optional(S.String),
          ModificationTime: S.optional(S.String),
        }),
      ).annotate({ identifier: "FirewallRuleGroupAssociation" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ FirewallRuleGroupAssociation: S.optional(__S(16, __c2, 0)) }),
      ).annotate({ identifier: "AssociateFirewallRuleGroupResponse" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResolverEndpointId: S.String, IpAddress: __S(64, __c8, 0) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AssociateResolverEndpointIpAddressRequest" });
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
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          Id: S.optional(S.String),
          CreatorRequestId: S.optional(S.String),
          Arn: S.optional(S.String),
          Name: S.optional(S.String),
          SecurityGroupIds: S.optional(__S(40, __c5, 0)),
          Direction: S.optional(S.String),
          IpAddressCount: S.optional(S.Number),
          HostVPCId: S.optional(S.String),
          Status: S.optional(S.String),
          StatusMessage: S.optional(S.String),
          CreationTime: S.optional(S.String),
          ModificationTime: S.optional(S.String),
          OutpostArn: S.optional(S.String),
          PreferredInstanceType: S.optional(S.String),
          ResolverEndpointType: S.optional(S.String),
          Protocols: S.optional(__S(48, __c6, 0)),
          RniEnhancedMetricsEnabled: S.optional(S.Boolean),
          TargetNameServerMetricsEnabled: S.optional(S.Boolean),
          Dns64Enabled: S.optional(S.Boolean),
          Ipv6InternetAccessEnabled: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "ResolverEndpoint" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ ResolverEndpoint: S.optional(__S(49, __c6, 1)) })).annotate(
        { identifier: "AssociateResolverEndpointIpAddressResponse" },
      );
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          IpId: S.optional(S.String),
          SubnetId: S.optional(S.String),
          Ip: S.optional(S.String),
          Ipv6: S.optional(S.String),
        }),
      ).annotate({ identifier: "IpAddressUpdate" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResolverQueryLogConfigId: S.String, ResourceId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AssociateResolverQueryLogConfigRequest" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResolverQueryLogConfigAssociation: S.optional(__S(88, __c11, 0)) }),
      ).annotate({ identifier: "AssociateResolverQueryLogConfigResponse" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.optional(S.String),
          ResolverQueryLogConfigId: S.optional(S.String),
          ResourceId: S.optional(S.String),
          Status: S.optional(S.String),
          Error: S.optional(S.String),
          ErrorMessage: S.optional(S.String),
          CreationTime: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResolverQueryLogConfigAssociation" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResolverRuleId: S.String, Name: S.optional(S.String), VPCId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AssociateResolverRuleRequest" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResolverRuleAssociation: S.optional(__S(112, __c14, 0)) }),
      ).annotate({ identifier: "AssociateResolverRuleResponse" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.optional(S.String),
          ResolverRuleId: S.optional(S.String),
          Name: S.optional(S.String),
          VPCId: S.optional(S.String),
          Status: S.optional(S.String),
          StatusMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResolverRuleAssociation" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CreatorRequestId: S.String,
          FirewallRuleGroupId: S.String,
          FirewallDomainListId: S.optional(S.String),
          Priority: S.Number,
          Action: S.String,
          BlockResponse: S.optional(S.String),
          BlockOverrideDomain: S.optional(S.String),
          BlockOverrideDnsType: S.optional(S.String),
          BlockOverrideTtl: S.optional(S.Number),
          Name: S.String,
          FirewallDomainRedirectionAction: S.optional(S.String),
          Qtype: S.optional(S.String),
          DnsThreatProtection: S.optional(S.String),
          ConfidenceThreshold: S.optional(S.String),
          FirewallRuleType: S.optional(__S(132, __c16, 4)),
        }),
      ).annotate({ identifier: "CreateFirewallRuleEntry" });
    case 1:
      return S.Array(__S(120, __c15, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ CreateFirewallRuleEntries: __S(121, __c15, 1) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "BatchCreateFirewallRuleRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          FirewallRule: S.optional(__S(120, __c15, 0)),
          Code: S.optional(S.String),
          Message: S.optional(S.String),
        }),
      ).annotate({ identifier: "BatchCreateFirewallRuleError" });
    case 4:
      return S.Array(__S(123, __c15, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          CreatedFirewallRules: S.optional(__S(136, __c17, 0)),
          CreateErrors: S.optional(__S(124, __c15, 4)),
        }),
      ).annotate({ identifier: "BatchCreateFirewallRuleResponse" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Partner: S.String })).annotate({
        identifier: "PartnerThreatProtectionConfig",
      });
    case 1:
      return S.suspend(() => S.Struct({ Category: S.String })).annotate({
        identifier: "FirewallAdvancedContentCategoryConfig",
      });
    case 2:
      return S.suspend(() => S.Struct({ Value: S.String, ConfidenceThreshold: S.String })).annotate(
        { identifier: "DnsThreatProtectionRuleTypeConfig" },
      );
    case 3:
      return S.suspend(() =>
        S.Struct({
          InitialDataTimeframeHours: S.Number,
          ImportFromFirewallDomainListId: S.optional(S.String),
          AutoAllowlistFirewallDomainListId: S.optional(S.String),
        }),
      ).annotate({ identifier: "AutoAllowlistConfig" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          PartnerThreatProtection: S.optional(__S(128, __c16, 0)),
          FirewallAdvancedContentCategory: S.optional(__S(129, __c16, 1)),
          FirewallAdvancedThreatCategory: S.optional(__S(129, __c16, 1)),
          DnsThreatProtection: S.optional(__S(130, __c16, 2)),
          AutoAllowlist: S.optional(__S(131, __c16, 3)),
        }),
      ).annotate({ identifier: "FirewallRuleType" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          FirewallRuleGroupId: S.optional(S.String),
          FirewallDomainListId: S.optional(S.String),
          FirewallThreatProtectionId: S.optional(S.String),
          Name: S.optional(S.String),
          Priority: S.optional(S.Number),
          Action: S.optional(S.String),
          BlockResponse: S.optional(S.String),
          BlockOverrideDomain: S.optional(S.String),
          BlockOverrideDnsType: S.optional(S.String),
          BlockOverrideTtl: S.optional(S.Number),
          CreatorRequestId: S.optional(S.String),
          CreationTime: S.optional(S.String),
          ModificationTime: S.optional(S.String),
          FirewallDomainRedirectionAction: S.optional(S.String),
          Qtype: S.optional(S.String),
          DnsThreatProtection: S.optional(S.String),
          ConfidenceThreshold: S.optional(S.String),
          FirewallRuleType: S.optional(__S(132, __c16, 4)),
          Status: S.optional(S.String),
          StatusMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "FirewallRule" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(133, __c16, 5));
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          FirewallRuleGroupId: S.String,
          FirewallDomainListId: S.optional(S.String),
          FirewallThreatProtectionId: S.optional(S.String),
          Qtype: S.optional(S.String),
        }),
      ).annotate({ identifier: "DeleteFirewallRuleEntry" });
    case 1:
      return S.Array(__S(144, __c18, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ DeleteFirewallRuleEntries: __S(145, __c18, 1) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "BatchDeleteFirewallRuleRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          FirewallRule: S.optional(__S(144, __c18, 0)),
          Code: S.optional(S.String),
          Message: S.optional(S.String),
        }),
      ).annotate({ identifier: "BatchDeleteFirewallRuleError" });
    case 4:
      return S.Array(__S(147, __c18, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          DeletedFirewallRules: S.optional(__S(136, __c17, 0)),
          DeleteErrors: S.optional(__S(148, __c18, 4)),
        }),
      ).annotate({ identifier: "BatchDeleteFirewallRuleResponse" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          FirewallRuleGroupId: S.String,
          FirewallDomainListId: S.optional(S.String),
          FirewallThreatProtectionId: S.optional(S.String),
          Priority: S.optional(S.Number),
          Action: S.optional(S.String),
          BlockResponse: S.optional(S.String),
          BlockOverrideDomain: S.optional(S.String),
          BlockOverrideDnsType: S.optional(S.String),
          BlockOverrideTtl: S.optional(S.Number),
          Name: S.optional(S.String),
          FirewallDomainRedirectionAction: S.optional(S.String),
          Qtype: S.optional(S.String),
          DnsThreatProtection: S.optional(S.String),
          ConfidenceThreshold: S.optional(S.String),
          FirewallRuleType: S.optional(__S(132, __c16, 4)),
        }),
      ).annotate({ identifier: "UpdateFirewallRuleEntry" });
    case 1:
      return S.Array(__S(152, __c19, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ UpdateFirewallRuleEntries: __S(153, __c19, 1) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "BatchUpdateFirewallRuleRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          FirewallRule: S.optional(__S(152, __c19, 0)),
          Code: S.optional(S.String),
          Message: S.optional(S.String),
        }),
      ).annotate({ identifier: "BatchUpdateFirewallRuleError" });
    case 4:
      return S.Array(__S(155, __c19, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          UpdatedFirewallRules: S.optional(__S(136, __c17, 0)),
          UpdateErrors: S.optional(__S(156, __c19, 4)),
        }),
      ).annotate({ identifier: "BatchUpdateFirewallRuleResponse" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CreatorRequestId: S.optional(S.String).pipe(T.IdempotencyToken()),
          Name: S.String,
          Tags: S.optional(__S(9, __c1, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateFirewallDomainListRequest" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ FirewallDomainList: S.optional(__S(176, __c22, 0)) }),
      ).annotate({ identifier: "CreateFirewallDomainListResponse" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.optional(S.String),
          Arn: S.optional(S.String),
          Name: S.optional(S.String),
          DomainCount: S.optional(S.Number),
          Status: S.optional(S.String),
          StatusMessage: S.optional(S.String),
          ManagedOwnerName: S.optional(S.String),
          CreatorRequestId: S.optional(S.String),
          CreationTime: S.optional(S.String),
          ModificationTime: S.optional(S.String),
          Category: S.optional(S.String),
          ManagedListType: S.optional(S.String),
        }),
      ).annotate({ identifier: "FirewallDomainList" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CreatorRequestId: S.optional(S.String).pipe(T.IdempotencyToken()),
          FirewallRuleGroupId: S.String,
          FirewallDomainListId: S.optional(S.String),
          Priority: S.Number,
          Action: S.String,
          BlockResponse: S.optional(S.String),
          BlockOverrideDomain: S.optional(S.String),
          BlockOverrideDnsType: S.optional(S.String),
          BlockOverrideTtl: S.optional(S.Number),
          Name: S.String,
          FirewallDomainRedirectionAction: S.optional(S.String),
          Qtype: S.optional(S.String),
          DnsThreatProtection: S.optional(S.String),
          ConfidenceThreshold: S.optional(S.String),
          FirewallRuleType: S.optional(__S(132, __c16, 4)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateFirewallRuleRequest" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ FirewallRule: S.optional(__S(133, __c16, 5)) })).annotate({
        identifier: "CreateFirewallRuleResponse",
      });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CreatorRequestId: S.optional(S.String).pipe(T.IdempotencyToken()),
          Name: S.String,
          Tags: S.optional(__S(9, __c1, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateFirewallRuleGroupRequest" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.optional(S.String),
          Arn: S.optional(S.String),
          Name: S.optional(S.String),
          RuleCount: S.optional(S.Number),
          Status: S.optional(S.String),
          StatusMessage: S.optional(S.String),
          OwnerId: S.optional(S.String),
          CreatorRequestId: S.optional(S.String),
          ShareStatus: S.optional(S.String),
          CreationTime: S.optional(S.String),
          ModificationTime: S.optional(S.String),
        }),
      ).annotate({ identifier: "FirewallRuleGroup" });
    case 1:
      return S.suspend(() =>
        S.Struct({ FirewallRuleGroup: S.optional(__S(208, __c26, 0)) }),
      ).annotate({ identifier: "CreateFirewallRuleGroupResponse" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CreatorRequestId: S.String,
          Name: S.String,
          InstanceCount: S.optional(S.Number),
          PreferredInstanceType: S.String,
          OutpostArn: S.String,
          Tags: S.optional(__S(9, __c1, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateOutpostResolverRequest" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Arn: S.optional(S.String),
          CreationTime: S.optional(S.String),
          ModificationTime: S.optional(S.String),
          CreatorRequestId: S.optional(S.String),
          Id: S.optional(S.String),
          InstanceCount: S.optional(S.Number),
          PreferredInstanceType: S.optional(S.String),
          Name: S.optional(S.String),
          Status: S.optional(S.String),
          StatusMessage: S.optional(S.String),
          OutpostArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "OutpostResolver" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ OutpostResolver: S.optional(__S(224, __c28, 0)) }),
      ).annotate({ identifier: "CreateOutpostResolverResponse" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SubnetId: S.String, Ip: S.optional(S.String), Ipv6: S.optional(S.String) }),
      ).annotate({ identifier: "IpAddressRequest" });
    case 1:
      return S.Array(__S(240, __c30, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          CreatorRequestId: S.String,
          Name: S.optional(S.String),
          SecurityGroupIds: __S(40, __c5, 0),
          Direction: S.String,
          IpAddresses: __S(241, __c30, 1),
          OutpostArn: S.optional(S.String),
          PreferredInstanceType: S.optional(S.String),
          Tags: S.optional(__S(9, __c1, 1)),
          ResolverEndpointType: S.optional(S.String),
          Protocols: S.optional(__S(48, __c6, 0)),
          RniEnhancedMetricsEnabled: S.optional(S.Boolean),
          TargetNameServerMetricsEnabled: S.optional(S.Boolean),
          Dns64Enabled: S.optional(S.Boolean),
          Ipv6InternetAccessEnabled: S.optional(S.Boolean),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateResolverEndpointRequest" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          DestinationArn: S.String,
          CreatorRequestId: S.optional(S.String).pipe(T.IdempotencyToken()),
          Tags: S.optional(__S(9, __c1, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateResolverQueryLogConfigRequest" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResolverQueryLogConfig: S.optional(__S(264, __c33, 0)) }),
      ).annotate({ identifier: "CreateResolverQueryLogConfigResponse" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.optional(S.String),
          OwnerId: S.optional(S.String),
          Status: S.optional(S.String),
          ShareStatus: S.optional(S.String),
          AssociationCount: S.optional(S.Number),
          Arn: S.optional(S.String),
          Name: S.optional(S.String),
          DestinationArn: S.optional(S.String),
          CreatorRequestId: S.optional(S.String),
          CreationTime: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResolverQueryLogConfig" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CreatorRequestId: S.String,
          Name: S.optional(S.String),
          RuleType: S.String,
          DomainName: S.optional(S.String),
          TargetIps: S.optional(__S(281, __c35, 1)),
          ResolverEndpointId: S.optional(S.String),
          Tags: S.optional(__S(9, __c1, 1)),
          DelegationRecord: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateResolverRuleRequest" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Ip: S.optional(S.String),
          Port: S.optional(S.Number),
          Ipv6: S.optional(S.String),
          Protocol: S.optional(S.String),
          ServerNameIndication: S.optional(S.String),
        }),
      ).annotate({ identifier: "TargetAddress" });
    case 1:
      return S.Array(__S(280, __c35, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Id: S.optional(S.String),
          CreatorRequestId: S.optional(S.String),
          Arn: S.optional(S.String),
          DomainName: S.optional(S.String),
          Status: S.optional(S.String),
          StatusMessage: S.optional(S.String),
          RuleType: S.optional(S.String),
          Name: S.optional(S.String),
          TargetIps: S.optional(__S(281, __c35, 1)),
          ResolverEndpointId: S.optional(S.String),
          OwnerId: S.optional(S.String),
          ShareStatus: S.optional(S.String),
          CreationTime: S.optional(S.String),
          ModificationTime: S.optional(S.String),
          DelegationRecord: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResolverRule" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ ResolverRule: S.optional(__S(282, __c35, 2)) })).annotate({
        identifier: "CreateResolverRuleResponse",
      });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ FirewallDomainListId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteFirewallDomainListRequest" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          FirewallRuleGroupId: S.String,
          FirewallDomainListId: S.optional(S.String),
          FirewallThreatProtectionId: S.optional(S.String),
          Qtype: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteFirewallRuleRequest" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ FirewallRuleGroupId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteFirewallRuleGroupRequest" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Id: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteOutpostResolverRequest" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResolverEndpointId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteResolverEndpointRequest" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResolverQueryLogConfigId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteResolverQueryLogConfigRequest" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResolverRuleId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteResolverRuleRequest" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ FirewallRuleGroupAssociationId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisassociateFirewallRuleGroupRequest" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResolverEndpointId: S.String, IpAddress: __S(64, __c8, 0) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisassociateResolverEndpointIpAddressRequest" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResolverQueryLogConfigId: S.String, ResourceId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisassociateResolverQueryLogConfigRequest" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ VPCId: S.String, ResolverRuleId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisassociateResolverRuleRequest" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetFirewallConfigRequest" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.optional(S.String),
          ResourceId: S.optional(S.String),
          OwnerId: S.optional(S.String),
          FirewallFailOpen: S.optional(S.String),
        }),
      ).annotate({ identifier: "FirewallConfig" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ FirewallConfig: S.optional(__S(392, __c49, 0)) })).annotate(
        { identifier: "GetFirewallConfigResponse" },
      );
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ FirewallDomainListId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetFirewallDomainListRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          FirewallDomainList: S.optional(__S(176, __c22, 0)),
          FirewallRuleGroupId: S.optional(S.String),
          FirewallThreatProtectionId: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetFirewallDomainListResponse" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ FirewallRuleGroupId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetFirewallRuleGroupRequest" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ FirewallRuleGroupAssociationId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetFirewallRuleGroupAssociationRequest" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Arn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetFirewallRuleGroupPolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({ FirewallRuleGroupPolicy: S.optional(S.String) })).annotate({
        identifier: "GetFirewallRuleGroupPolicyResponse",
      });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Id: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetOutpostResolverRequest" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetResolverConfigRequest" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.optional(S.String),
          ResourceId: S.optional(S.String),
          OwnerId: S.optional(S.String),
          AutodefinedReverse: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResolverConfig" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ ResolverConfig: S.optional(__S(456, __c57, 0)) })).annotate(
        { identifier: "GetResolverConfigResponse" },
      );
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetResolverDnssecConfigRequest" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.optional(S.String),
          OwnerId: S.optional(S.String),
          ResourceId: S.optional(S.String),
          ValidationStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResolverDnssecConfig" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResolverDNSSECConfig: S.optional(__S(480, __c60, 0)) }),
      ).annotate({ identifier: "GetResolverDnssecConfigResponse" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResolverEndpointId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetResolverEndpointRequest" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResolverQueryLogConfigId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetResolverQueryLogConfigRequest" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResolverQueryLogConfigAssociationId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetResolverQueryLogConfigAssociationRequest" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Arn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetResolverQueryLogConfigPolicyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ResolverQueryLogConfigPolicy: S.optional(S.String) }),
      ).annotate({ identifier: "GetResolverQueryLogConfigPolicyResponse" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResolverRuleId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetResolverRuleRequest" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResolverRuleAssociationId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetResolverRuleAssociationRequest" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Arn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetResolverRulePolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({ ResolverRulePolicy: S.optional(S.String) })).annotate({
        identifier: "GetResolverRulePolicyResponse",
      });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          FirewallDomainListId: S.String,
          Operation: S.String,
          DomainFileUrl: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ImportFirewallDomainsRequest" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.optional(S.String),
          Name: S.optional(S.String),
          Status: S.optional(S.String),
          StatusMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "ImportFirewallDomainsResponse" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ MaxResults: S.optional(S.Number), NextToken: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListFirewallConfigsRequest" });
    case 1:
      return S.Array(__S(392, __c49, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          FirewallConfigs: S.optional(__S(569, __c71, 1)),
        }),
      ).annotate({ identifier: "ListFirewallConfigsResponse" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ MaxResults: S.optional(S.Number), NextToken: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListFirewallDomainListsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Id: S.optional(S.String),
          Arn: S.optional(S.String),
          Name: S.optional(S.String),
          CreatorRequestId: S.optional(S.String),
          ManagedOwnerName: S.optional(S.String),
          ManagedListType: S.optional(S.String),
          Category: S.optional(S.String),
          FirewallRuleGroupId: S.optional(S.String),
          FirewallThreatProtectionId: S.optional(S.String),
          Status: S.optional(S.String),
        }),
      ).annotate({ identifier: "FirewallDomainListMetadata" });
    case 2:
      return S.Array(__S(577, __c72, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          FirewallDomainLists: S.optional(__S(578, __c72, 2)),
        }),
      ).annotate({ identifier: "ListFirewallDomainListsResponse" });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          FirewallDomainListId: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListFirewallDomainsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), Domains: S.optional(__S(40, __c5, 0)) }),
      ).annotate({ identifier: "ListFirewallDomainsResponse" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainStatus: S.optional(S.String),
          SortBy: S.optional(S.String),
          SortOrder: S.optional(S.String),
          DomainNameFilter: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListFirewallRuleDomainsQueryOptions" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          FirewallRuleGroupId: S.String,
          FirewallThreatProtectionId: S.optional(S.String),
          FirewallDomainListId: S.optional(S.String),
          QueryOptions: S.optional(__S(592, __c74, 0)),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListFirewallRuleDomainsRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.optional(S.String),
          DomainStatus: S.optional(S.String),
          Last24HourRequests: S.optional(S.Number),
          TotalRequests: S.optional(S.Number),
          AddedTime: S.optional(S.String),
        }),
      ).annotate({ identifier: "FirewallRuleDomain" });
    case 3:
      return S.Array(__S(594, __c74, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ Domains: S.optional(__S(595, __c74, 3)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListFirewallRuleDomainsResponse" });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          FirewallRuleGroupId: S.optional(S.String),
          VpcId: S.optional(S.String),
          Priority: S.optional(S.Number),
          Status: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListFirewallRuleGroupAssociationsRequest" });
    case 1:
      return S.Array(__S(16, __c2, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          FirewallRuleGroupAssociations: S.optional(__S(601, __c75, 1)),
        }),
      ).annotate({ identifier: "ListFirewallRuleGroupAssociationsResponse" });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ MaxResults: S.optional(S.Number), NextToken: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListFirewallRuleGroupsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Id: S.optional(S.String),
          Arn: S.optional(S.String),
          Name: S.optional(S.String),
          OwnerId: S.optional(S.String),
          CreatorRequestId: S.optional(S.String),
          ShareStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "FirewallRuleGroupMetadata" });
    case 2:
      return S.Array(__S(609, __c76, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          FirewallRuleGroups: S.optional(__S(610, __c76, 2)),
        }),
      ).annotate({ identifier: "ListFirewallRuleGroupsResponse" });
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          FirewallRuleGroupId: S.String,
          Priority: S.optional(S.Number),
          Action: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListFirewallRulesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          FirewallRules: S.optional(__S(136, __c17, 0)),
        }),
      ).annotate({ identifier: "ListFirewallRulesResponse" });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RuleType: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListFirewallRuleTypesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ VendorName: S.optional(S.String), ProductId: S.optional(S.String) }),
      ).annotate({ identifier: "SubscriptionInfo" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          RuleType: S.optional(S.String),
          Value: S.optional(S.String),
          DisplayName: S.optional(S.String),
          Description: S.optional(S.String),
          SubscriptionInfo: S.optional(__S(625, __c78, 1)),
        }),
      ).annotate({ identifier: "FirewallRuleTypeDefinition" });
    case 3:
      return S.Array(__S(626, __c78, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          FirewallRuleTypes: S.optional(__S(627, __c78, 3)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListFirewallRuleTypesResponse" });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OutpostArn: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListOutpostResolversRequest" });
    case 1:
      return S.Array(__S(224, __c28, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          OutpostResolvers: S.optional(__S(633, __c79, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListOutpostResolversResponse" });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ MaxResults: S.optional(S.Number), NextToken: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListResolverConfigsRequest" });
    case 1:
      return S.Array(__S(456, __c57, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          ResolverConfigs: S.optional(__S(641, __c80, 1)),
        }),
      ).annotate({ identifier: "ListResolverConfigsResponse" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          Filters: S.optional(__S(657, __c82, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListResolverDnssecConfigsRequest" });
    case 1:
      return S.Array(__S(480, __c60, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          ResolverDnssecConfigs: S.optional(__S(649, __c81, 1)),
        }),
      ).annotate({ identifier: "ListResolverDnssecConfigsResponse" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), Values: S.optional(__S(40, __c5, 0)) }),
      ).annotate({ identifier: "Filter" });
    case 1:
      return S.Array(__S(656, __c82, 0));
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResolverEndpointId: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListResolverEndpointIpAddressesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          IpId: S.optional(S.String),
          SubnetId: S.optional(S.String),
          Ip: S.optional(S.String),
          Ipv6: S.optional(S.String),
          Status: S.optional(S.String),
          StatusMessage: S.optional(S.String),
          CreationTime: S.optional(S.String),
          ModificationTime: S.optional(S.String),
        }),
      ).annotate({ identifier: "IpAddressResponse" });
    case 2:
      return S.Array(__S(665, __c83, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          IpAddresses: S.optional(__S(666, __c83, 2)),
        }),
      ).annotate({ identifier: "ListResolverEndpointIpAddressesResponse" });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          Filters: S.optional(__S(657, __c82, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListResolverEndpointsRequest" });
    case 1:
      return S.Array(__S(49, __c6, 1));
    case 2:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          ResolverEndpoints: S.optional(__S(673, __c84, 1)),
        }),
      ).annotate({ identifier: "ListResolverEndpointsResponse" });
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          Filters: S.optional(__S(657, __c82, 1)),
          SortBy: S.optional(S.String),
          SortOrder: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListResolverQueryLogConfigAssociationsRequest" });
    case 1:
      return S.Array(__S(88, __c11, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          TotalCount: S.optional(S.Number),
          TotalFilteredCount: S.optional(S.Number),
          ResolverQueryLogConfigAssociations: S.optional(__S(681, __c85, 1)),
        }),
      ).annotate({ identifier: "ListResolverQueryLogConfigAssociationsResponse" });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          Filters: S.optional(__S(657, __c82, 1)),
          SortBy: S.optional(S.String),
          SortOrder: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListResolverQueryLogConfigsRequest" });
    case 1:
      return S.Array(__S(264, __c33, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          TotalCount: S.optional(S.Number),
          TotalFilteredCount: S.optional(S.Number),
          ResolverQueryLogConfigs: S.optional(__S(689, __c86, 1)),
        }),
      ).annotate({ identifier: "ListResolverQueryLogConfigsResponse" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          Filters: S.optional(__S(657, __c82, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListResolverRuleAssociationsRequest" });
    case 1:
      return S.Array(__S(112, __c14, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          ResolverRuleAssociations: S.optional(__S(697, __c87, 1)),
        }),
      ).annotate({ identifier: "ListResolverRuleAssociationsResponse" });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          Filters: S.optional(__S(657, __c82, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListResolverRulesRequest" });
    case 1:
      return S.Array(__S(282, __c35, 2));
    case 2:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          ResolverRules: S.optional(__S(705, __c88, 1)),
        }),
      ).annotate({ identifier: "ListResolverRulesResponse" });
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListTagsForResourceRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Tags: S.optional(__S(9, __c1, 1)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListTagsForResourceResponse" });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Arn: S.String, FirewallRuleGroupPolicy: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutFirewallRuleGroupPolicyRequest" });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ ReturnValue: S.optional(S.Boolean) })).annotate({
        identifier: "PutFirewallRuleGroupPolicyResponse",
      });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Arn: S.String, ResolverQueryLogConfigPolicy: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutResolverQueryLogConfigPolicyRequest" });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Arn: S.String, ResolverRulePolicy: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutResolverRulePolicyRequest" });
  }
}
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String, Tags: __S(9, __c1, 1) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagResourceRequest" });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "TagResourceResponse" });
  }
}
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String, TagKeys: __S(40, __c5, 0) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagResourceRequest" });
  }
}
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceId: S.String, FirewallFailOpen: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateFirewallConfigRequest" });
  }
}
function __c98(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          FirewallDomainListId: S.String,
          Operation: S.String,
          Domains: __S(40, __c5, 0),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateFirewallDomainsRequest" });
  }
}
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          FirewallRuleGroupId: S.String,
          FirewallDomainListId: S.optional(S.String),
          FirewallThreatProtectionId: S.optional(S.String),
          Priority: S.optional(S.Number),
          Action: S.optional(S.String),
          BlockResponse: S.optional(S.String),
          BlockOverrideDomain: S.optional(S.String),
          BlockOverrideDnsType: S.optional(S.String),
          BlockOverrideTtl: S.optional(S.Number),
          Name: S.optional(S.String),
          FirewallDomainRedirectionAction: S.optional(S.String),
          Qtype: S.optional(S.String),
          DnsThreatProtection: S.optional(S.String),
          ConfidenceThreshold: S.optional(S.String),
          FirewallRuleType: S.optional(__S(132, __c16, 4)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateFirewallRuleRequest" });
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          FirewallRuleGroupAssociationId: S.String,
          Priority: S.optional(S.Number),
          MutationProtection: S.optional(S.String),
          Name: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateFirewallRuleGroupAssociationRequest" });
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Name: S.optional(S.String),
          InstanceCount: S.optional(S.Number),
          PreferredInstanceType: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateOutpostResolverRequest" });
  }
}
function __c102(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceId: S.String, AutodefinedReverseFlag: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateResolverConfigRequest" });
  }
}
function __c103(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceId: S.String, Validation: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateResolverDnssecConfigRequest" });
  }
}
function __c104(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ IpId: S.String, Ipv6: S.String })).annotate({
        identifier: "UpdateIpAddress",
      });
    case 1:
      return S.Array(__S(832, __c104, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          ResolverEndpointId: S.String,
          Name: S.optional(S.String),
          ResolverEndpointType: S.optional(S.String),
          UpdateIpAddresses: S.optional(__S(833, __c104, 1)),
          Protocols: S.optional(__S(48, __c6, 0)),
          RniEnhancedMetricsEnabled: S.optional(S.Boolean),
          TargetNameServerMetricsEnabled: S.optional(S.Boolean),
          Dns64Enabled: S.optional(S.Boolean),
          Ipv6InternetAccessEnabled: S.optional(S.Boolean),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateResolverEndpointRequest" });
  }
}
function __c105(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          TargetIps: S.optional(__S(281, __c35, 1)),
          ResolverEndpointId: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResolverRuleConfig" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ResolverRuleId: S.String, Config: __S(840, __c105, 0) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateResolverRuleRequest" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
