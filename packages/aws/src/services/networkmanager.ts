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
  sdkId: "NetworkManager",
  serviceShapeName: "NetworkManager",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "networkmanager" });
const ver = /*@__PURE__*/ T.ServiceVersion("2019-07-05");
const proto = /*@__PURE__*/ T.AwsProtocolsRestJson1();
const rules = /*@__PURE__*/ T.EndpointResolver(
  (p, _) => {
    const {
      Region,
      UseDualStack = false,
      UseFIPS = false,
      Endpoint,
      NetworkAgentRegional,
      OperationType,
      ResourceARN,
    } = p;
    const e = (u: unknown, p = {}, h = {}): T.EndpointResolverResult => ({
      type: "endpoint" as const,
      endpoint: { url: u as string, properties: p, headers: h },
    });
    const err = (m: unknown): T.EndpointResolverResult => ({
      type: "error" as const,
      message: m as string,
    });
    const _p0 = (_0: unknown) => ({
      authSchemes: [{ name: "sigv4", signingName: "networkmanager", signingRegion: `${_0}` }],
    });
    const _p1 = (_0: unknown) => ({
      authSchemes: [{ name: "sigv4", signingRegion: `${_.getAttr(_0, "implicitGlobalRegion")}` }],
    });
    const _p2 = () => ({
      authSchemes: [
        { name: "sigv4", signingName: "networkmanager", signingRegion: "us-gov-west-1" },
      ],
    });
    const _p3 = () => ({
      authSchemes: [{ name: "sigv4", signingName: "networkmanager", signingRegion: "us-west-2" }],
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
          if (NetworkAgentRegional != null && NetworkAgentRegional === true) {
            if (_.isValidHostLabel(Region, false)) {
              if (UseDualStack === true && UseFIPS === true) {
                if (true === _.getAttr(PartitionResult, "supportsFIPS")) {
                  if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
                    return e(
                      `https://networkmanager-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
                      _p0(Region),
                      {},
                    );
                  }
                  return err("DualStack is enabled but this partition does not support DualStack");
                }
                return err("FIPS is enabled but this partition does not support FIPS");
              }
              if (UseDualStack === false && UseFIPS === true) {
                if (true === _.getAttr(PartitionResult, "supportsFIPS")) {
                  return e(
                    `https://networkmanager-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
                    _p0(Region),
                    {},
                  );
                }
                return err("FIPS is enabled but this partition does not support FIPS");
              }
              if (UseDualStack === true && UseFIPS === false) {
                if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
                  return e(
                    `https://networkmanager.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
                    _p0(Region),
                    {},
                  );
                }
                return err("DualStack is enabled but this partition does not support DualStack");
              }
              return e(
                `https://networkmanager.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
                _p0(Region),
                {},
              );
            }
            return err(`Invalid Configuration: Region ${Region} is not a valid host label`);
          }
          {
            const arn = _.parseArn(ResourceARN);
            const resourceType = _.getAttr(arn, "resourceId[0]");
            if (
              OperationType != null &&
              OperationType === "TAGGING" &&
              ResourceARN != null &&
              arn != null &&
              arn !== false &&
              _.getAttr(arn, "service") === "networkmanager" &&
              resourceType != null &&
              resourceType !== false &&
              resourceType === "network-scope"
            ) {
              if (_.isValidHostLabel(Region, false)) {
                if (UseDualStack === true && UseFIPS === true) {
                  if (true === _.getAttr(PartitionResult, "supportsFIPS")) {
                    if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
                      return e(
                        `https://networkmanager-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
                        _p0(Region),
                        {},
                      );
                    }
                    return err(
                      "DualStack is enabled but this partition does not support DualStack",
                    );
                  }
                  return err("FIPS is enabled but this partition does not support FIPS");
                }
                if (UseDualStack === false && UseFIPS === true) {
                  if (true === _.getAttr(PartitionResult, "supportsFIPS")) {
                    return e(
                      `https://networkmanager-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
                      _p0(Region),
                      {},
                    );
                  }
                  return err("FIPS is enabled but this partition does not support FIPS");
                }
                if (UseDualStack === true && UseFIPS === false) {
                  if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
                    return e(
                      `https://networkmanager.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
                      _p0(Region),
                      {},
                    );
                  }
                  return err("DualStack is enabled but this partition does not support DualStack");
                }
                return e(
                  `https://networkmanager.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
                  _p0(Region),
                  {},
                );
              }
              return err(`Invalid Configuration: Region ${Region} is not a valid host label`);
            }
          }
          if (
            !(_.getAttr(PartitionResult, "name") === "aws-us-gov") &&
            !(_.getAttr(PartitionResult, "name") === "aws")
          ) {
            if (UseDualStack === true && UseFIPS === true) {
              if (true === _.getAttr(PartitionResult, "supportsFIPS")) {
                if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
                  return e(
                    `https://networkmanager-fips.${_.getAttr(PartitionResult, "implicitGlobalRegion")}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
                    _p1(PartitionResult),
                    {},
                  );
                }
                return err("DualStack is enabled but this partition does not support DualStack");
              }
              return err("FIPS is enabled but this partition does not support FIPS");
            }
            if (UseDualStack === false && UseFIPS === true) {
              if (true === _.getAttr(PartitionResult, "supportsFIPS")) {
                return e(
                  `https://networkmanager-fips.${_.getAttr(PartitionResult, "implicitGlobalRegion")}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
                  _p1(PartitionResult),
                  {},
                );
              }
              return err("FIPS is enabled but this partition does not support FIPS");
            }
            if (UseDualStack === true && UseFIPS === false) {
              if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
                return e(
                  `https://networkmanager.${_.getAttr(PartitionResult, "implicitGlobalRegion")}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
                  _p1(PartitionResult),
                  {},
                );
              }
              return err("DualStack is enabled but this partition does not support DualStack");
            }
            return e(
              `https://networkmanager.${_.getAttr(PartitionResult, "implicitGlobalRegion")}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
              _p1(PartitionResult),
              {},
            );
          }
          if (_.getAttr(PartitionResult, "name") === "aws-us-gov") {
            if (UseDualStack === true && UseFIPS === true) {
              if (true === _.getAttr(PartitionResult, "supportsFIPS")) {
                if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
                  return e(
                    `https://networkmanager.us-gov-west-1.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
                    _p2(),
                    {},
                  );
                }
                return err("DualStack is enabled but this partition does not support DualStack");
              }
              return err("FIPS is enabled but this partition does not support FIPS");
            }
            if (UseDualStack === true && UseFIPS === false) {
              if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
                return e(
                  `https://networkmanager.us-gov-west-1.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
                  _p2(),
                  {},
                );
              }
              return err("DualStack is enabled but this partition does not support DualStack");
            }
            if (UseDualStack === false && UseFIPS === true) {
              if (true === _.getAttr(PartitionResult, "supportsFIPS")) {
                return e(
                  `https://networkmanager.us-gov-west-1.${_.getAttr(PartitionResult, "dnsSuffix")}`,
                  _p2(),
                  {},
                );
              }
              return err("FIPS is enabled but this partition does not support FIPS");
            }
            return e(
              `https://networkmanager.us-gov-west-1.${_.getAttr(PartitionResult, "dnsSuffix")}`,
              _p2(),
              {},
            );
          }
          if (_.getAttr(PartitionResult, "name") === "aws") {
            if (UseDualStack === true && UseFIPS === true) {
              if (true === _.getAttr(PartitionResult, "supportsFIPS")) {
                if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
                  return e(
                    `https://networkmanager-fips.us-west-2.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
                    _p3(),
                    {},
                  );
                }
                return err("DualStack is enabled but this partition does not support DualStack");
              }
              return err("FIPS is enabled but this partition does not support FIPS");
            }
            if (UseDualStack === true && UseFIPS === false) {
              if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
                return e(
                  `https://networkmanager.us-west-2.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
                  _p3(),
                  {},
                );
              }
              return err("DualStack is enabled but this partition does not support DualStack");
            }
            if (UseDualStack === false && UseFIPS === true) {
              if (true === _.getAttr(PartitionResult, "supportsFIPS")) {
                return e(
                  `https://networkmanager-fips.us-west-2.${_.getAttr(PartitionResult, "dnsSuffix")}`,
                  _p3(),
                  {},
                );
              }
              return err("FIPS is enabled but this partition does not support FIPS");
            }
            return e(
              `https://networkmanager.us-west-2.${_.getAttr(PartitionResult, "dnsSuffix")}`,
              _p3(),
              {},
            );
          }
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://networkmanager.us-west-2.{D}","properties":{"authSchemes":[{"name":"sigv4","signingName":"networkmanager","signingRegion":"us-west-2"}]},"headers":{}}',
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
  prefix: "NetworkManager",
  service: "NetworkManager",
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      ReasonCode: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => S.String).annotate({ identifier: "ErrorReasonCode" }),
      ),
    },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()(
    "ConflictException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      ResourceId: S.String,
      ResourceType: S.String,
    },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class CoreNetworkPolicyException
  extends /*@__PURE__*/ S.TaggedError<CoreNetworkPolicyException>()(
    "CoreNetworkPolicyException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      Errors: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => __S(1153, __c72, 1)).annotate({
          identifier: "CoreNetworkPolicyErrorList",
        }),
      ),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class DryRunOperation
  extends /*@__PURE__*/ S.TaggedError<DryRunOperation>()(
    "DryRunOperation",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(412),
  ) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      RetryAfterSeconds: /*@__PURE__*/ S.optional(S.Number).pipe(
        /*@__PURE__*/ T.HttpHeader("Retry-After"),
      ),
    },
    /*@__PURE__*/ T.HttpError(500),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      ResourceId: S.String,
      ResourceType: S.String,
      Context: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => __S(2048, __c128, 0)).annotate({
          identifier: "ExceptionContextMap",
        }),
      ),
    },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withNotFoundError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      ResourceId: /*@__PURE__*/ S.optional(S.String),
      ResourceType: /*@__PURE__*/ S.optional(S.String),
      LimitCode: S.String,
      ServiceCode: S.String,
    },
    /*@__PURE__*/ T.HttpError(402),
  ).pipe(C.withQuotaError) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      RetryAfterSeconds: /*@__PURE__*/ S.optional(S.Number).pipe(
        /*@__PURE__*/ T.HttpHeader("Retry-After"),
      ),
    },
    /*@__PURE__*/ T.HttpError(429),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      Reason: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => S.String).annotate({
          identifier: "ValidationExceptionReason",
        }),
      ),
      Fields: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => __S(2625, __c164, 1)).annotate({
          identifier: "ValidationExceptionFieldList",
        }),
      ),
      ReasonCode: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => S.String).annotate({ identifier: "ErrorReasonCode" }),
      ),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type AttachmentId = string;
export interface AcceptAttachmentRequest {
  AttachmentId: string;
}
export type CoreNetworkId = string;
export type CoreNetworkArn = string;
export type AWSAccountId = string;
export type AttachmentType =
  | "CONNECT"
  | "SITE_TO_SITE_VPN"
  | "VPC"
  | "DIRECT_CONNECT_GATEWAY"
  | "TRANSIT_GATEWAY_ROUTE_TABLE"
  | (string & {});
export type AttachmentState =
  | "REJECTED"
  | "PENDING_ATTACHMENT_ACCEPTANCE"
  | "CREATING"
  | "FAILED"
  | "AVAILABLE"
  | "UPDATING"
  | "PENDING_NETWORK_UPDATE"
  | "PENDING_TAG_ACCEPTANCE"
  | "DELETING"
  | (string & {});
export type ExternalRegionCode = string;
export type ExternalRegionCodeList = string[];
export type ResourceArn = string;
export type ConstrainedString = string;
export type NetworkFunctionGroupName = string;
export type NatGatewaySupportState =
  | "ENABLED"
  | "ENABLING"
  | "DISABLED"
  | "DISABLING"
  | "PENDING_ATTACHMENT_ACCEPTANCE"
  | (string & {});
export type BoxedBoolean = boolean;
export type TagKey = string;
export type TagValue = string;
export interface Tag {
  Key?: string | undefined;
  Value?: string | undefined;
}
export type TagList = Tag[];
export interface ProposedSegmentChange {
  Tags?: Tag[] | undefined;
  AttachmentPolicyRuleNumber?: number | undefined;
  SegmentName?: string | undefined;
}
export interface ProposedNetworkFunctionGroupChange {
  Tags?: Tag[] | undefined;
  AttachmentPolicyRuleNumber?: number | undefined;
  NetworkFunctionGroupName?: string | undefined;
}
export type AttachmentErrorCode =
  | "VPC_NOT_FOUND"
  | "SUBNET_NOT_FOUND"
  | "SUBNET_DUPLICATED_IN_AVAILABILITY_ZONE"
  | "SUBNET_NO_FREE_ADDRESSES"
  | "SUBNET_UNSUPPORTED_AVAILABILITY_ZONE"
  | "SUBNET_NO_IPV6_CIDRS"
  | "SECURITY_GROUP_REFERENCING_UNSUPPORTED_AVAILABILITY_ZONE"
  | "VPN_CONNECTION_NOT_FOUND"
  | "MAXIMUM_NO_ENCAP_LIMIT_EXCEEDED"
  | "DIRECT_CONNECT_GATEWAY_NOT_FOUND"
  | "DIRECT_CONNECT_GATEWAY_EXISTING_ATTACHMENTS"
  | "DIRECT_CONNECT_GATEWAY_NO_PRIVATE_VIF"
  | "VPN_EXISTING_ASSOCIATIONS"
  | "VPN_STATIC_ROUTES_NAT_UNSUPPORTED"
  | "VPC_UNSUPPORTED_FEATURES"
  | "DIRECT_CONNECT_GATEWAY_TOPOLOGY_RESTRICTIONS"
  | "CREATION_FAILED"
  | "UPDATE_FAILED"
  | "DELETION_FAILED"
  | (string & {});
export type ServerSideString = string;
export interface AttachmentError {
  Code?: AttachmentErrorCode | undefined;
  Message?: string | undefined;
  ResourceArn?: string | undefined;
  RequestId?: string | undefined;
}
export type AttachmentErrorList = AttachmentError[];
export interface Attachment {
  CoreNetworkId?: string | undefined;
  CoreNetworkArn?: string | undefined;
  AttachmentId?: string | undefined;
  OwnerAccountId?: string | undefined;
  AttachmentType?: AttachmentType | undefined;
  State?: AttachmentState | undefined;
  EdgeLocation?: string | undefined;
  EdgeLocations?: string[] | undefined;
  ResourceArn?: string | undefined;
  AttachmentPolicyRuleNumber?: number | undefined;
  SegmentName?: string | undefined;
  NetworkFunctionGroupName?: string | undefined;
  NatGatewaySupport?: NatGatewaySupportState | undefined;
  NatSystemRouteSupport?: boolean | undefined;
  Tags?: Tag[] | undefined;
  ProposedSegmentChange?: ProposedSegmentChange | undefined;
  ProposedNetworkFunctionGroupChange?: ProposedNetworkFunctionGroupChange | undefined;
  CreatedAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
  LastModificationErrors?: AttachmentError[] | undefined;
}
export interface AcceptAttachmentResponse {
  Attachment?: Attachment | undefined;
}
export type GlobalNetworkId = string;
export type ConnectPeerId = string;
export type DeviceId = string;
export type LinkId = string;
export interface AssociateConnectPeerRequest {
  GlobalNetworkId: string;
  ConnectPeerId: string;
  DeviceId: string;
  LinkId?: string | undefined;
}
export type ConnectPeerAssociationState =
  | "PENDING"
  | "AVAILABLE"
  | "DELETING"
  | "DELETED"
  | (string & {});
export interface ConnectPeerAssociation {
  ConnectPeerId?: string | undefined;
  GlobalNetworkId?: string | undefined;
  DeviceId?: string | undefined;
  LinkId?: string | undefined;
  State?: ConnectPeerAssociationState | undefined;
}
export interface AssociateConnectPeerResponse {
  ConnectPeerAssociation?: ConnectPeerAssociation | undefined;
}
export type ContextStoreId = string;
export type TransitGatewayArn = string;
export interface AssociateContextStoreRequest {
  ContextStoreId: string;
  TransitGatewayArn?: string | undefined;
}
export type ContextStoreAssociationState =
  | "ASSOCIATING"
  | "ASSOCIATED"
  | "DISASSOCIATING"
  | "FAILED"
  | (string & {});
export interface ContextStoreAssociation {
  ContextStoreId?: string | undefined;
  TransitGatewayArn?: string | undefined;
  CreatedAt?: Date | undefined;
  State?: ContextStoreAssociationState | undefined;
}
export interface AssociateContextStoreResponse {
  ContextStoreAssociation?: ContextStoreAssociation | undefined;
}
export type CustomerGatewayArn = string;
export interface AssociateCustomerGatewayRequest {
  CustomerGatewayArn: string;
  GlobalNetworkId: string;
  DeviceId: string;
  LinkId?: string | undefined;
}
export type CustomerGatewayAssociationState =
  | "PENDING"
  | "AVAILABLE"
  | "DELETING"
  | "DELETED"
  | (string & {});
export interface CustomerGatewayAssociation {
  CustomerGatewayArn?: string | undefined;
  GlobalNetworkId?: string | undefined;
  DeviceId?: string | undefined;
  LinkId?: string | undefined;
  State?: CustomerGatewayAssociationState | undefined;
}
export interface AssociateCustomerGatewayResponse {
  CustomerGatewayAssociation?: CustomerGatewayAssociation | undefined;
}
export interface AssociateLinkRequest {
  GlobalNetworkId: string;
  DeviceId: string;
  LinkId: string;
}
export type LinkAssociationState = "PENDING" | "AVAILABLE" | "DELETING" | "DELETED" | (string & {});
export interface LinkAssociation {
  GlobalNetworkId?: string | undefined;
  DeviceId?: string | undefined;
  LinkId?: string | undefined;
  LinkAssociationState?: LinkAssociationState | undefined;
}
export interface AssociateLinkResponse {
  LinkAssociation?: LinkAssociation | undefined;
}
export type NetworkScopeId = string;
export type Principal = string;
export interface AssociateNetworkScopePrincipalRequest {
  NetworkScopeId: string;
  Principal: string;
}
export type NetworkScopeRegionList = string[];
export type NetworkScopePrincipalState =
  | "ASSOCIATING"
  | "ASSOCIATED"
  | "FAILED"
  | "DISASSOCIATING"
  | "DISASSOCIATED"
  | "INACTIVE"
  | (string & {});
export type NetworkScopePrincipalStateReasonCode =
  | "ORGANIZATION_ACCESS_LOST"
  | "SCOPE_OWNER_NOT_ORGANIZATION_MEMBER"
  | "NETWORK_MANAGER_SERVICE_ACCESS_NOT_ENABLED"
  | "SCOPE_OWNER_NOT_NETWORK_MANAGER_DELEGATED_ADMINISTRATOR"
  | "NOT_IN_OWNER_ORGANIZATION"
  | "ORGANIZATIONAL_UNIT_DELETED"
  | "NETWORK_MANAGER_SERVICE_LINKED_ROLE_NOT_ASSUMABLE"
  | "REGION_NOT_ENABLED"
  | "NETWORK_SECURITY_ANALYSIS_POLICY_MANAGEMENT_NOT_DELEGATED"
  | "NETWORK_SECURITY_ANALYSIS_POLICY_ATTACHMENT_LIMIT_EXCEEDED"
  | (string & {});
export interface NetworkScopePrincipalStateReason {
  Code?: NetworkScopePrincipalStateReasonCode | undefined;
  Message?: string | undefined;
}
export interface AssociateNetworkScopePrincipalResponse {
  NetworkScopeId: string;
  Principal: string;
  PrincipalRegions: string[];
  State: NetworkScopePrincipalState;
  StateReason?: NetworkScopePrincipalStateReason | undefined;
}
export type TransitGatewayConnectPeerArn = string;
export interface AssociateTransitGatewayConnectPeerRequest {
  GlobalNetworkId: string;
  TransitGatewayConnectPeerArn: string;
  DeviceId: string;
  LinkId?: string | undefined;
}
export type TransitGatewayConnectPeerAssociationState =
  | "PENDING"
  | "AVAILABLE"
  | "DELETING"
  | "DELETED"
  | (string & {});
export interface TransitGatewayConnectPeerAssociation {
  TransitGatewayConnectPeerArn?: string | undefined;
  GlobalNetworkId?: string | undefined;
  DeviceId?: string | undefined;
  LinkId?: string | undefined;
  State?: TransitGatewayConnectPeerAssociationState | undefined;
}
export interface AssociateTransitGatewayConnectPeerResponse {
  TransitGatewayConnectPeerAssociation?: TransitGatewayConnectPeerAssociation | undefined;
}
export type NatGatewaySupportValue = "ENABLE" | "DISABLE" | (string & {});
export type NatRuleNumber = number;
export type IPAddress = string;
export interface NatRuleRequest {
  RuleNumber: number;
  MatchSourceCidr: string;
  NatCidr: string;
}
export type NatRuleRequestList = NatRuleRequest[];
export type TunnelProtocol = "GRE" | "NO_ENCAP" | (string & {});
export interface ConnectAttachmentOptions {
  Protocol?: TunnelProtocol | undefined;
}
export type ClientToken = string;
export interface CreateConnectAttachmentRequest {
  CoreNetworkId: string;
  EdgeLocation: string;
  TransportAttachmentId: string;
  RoutingPolicyLabel?: string | undefined;
  NatGatewaySupport?: NatGatewaySupportValue | undefined;
  NatGatewayRules?: NatRuleRequest[] | undefined;
  Options: ConnectAttachmentOptions;
  Tags?: Tag[] | undefined;
  ClientToken?: string | undefined;
}
export interface ConnectAttachment {
  Attachment?: Attachment | undefined;
  TransportAttachmentId?: string | undefined;
  Options?: ConnectAttachmentOptions | undefined;
}
export interface CreateConnectAttachmentResponse {
  ConnectAttachment?: ConnectAttachment | undefined;
}
export interface CreateConnectionRequest {
  GlobalNetworkId: string;
  DeviceId: string;
  ConnectedDeviceId: string;
  LinkId?: string | undefined;
  ConnectedLinkId?: string | undefined;
  Description?: string | undefined;
  Tags?: Tag[] | undefined;
}
export type ConnectionId = string;
export type ConnectionArn = string;
export type ConnectionState = "PENDING" | "AVAILABLE" | "DELETING" | "UPDATING" | (string & {});
export interface Connection {
  ConnectionId?: string | undefined;
  ConnectionArn?: string | undefined;
  GlobalNetworkId?: string | undefined;
  DeviceId?: string | undefined;
  ConnectedDeviceId?: string | undefined;
  LinkId?: string | undefined;
  ConnectedLinkId?: string | undefined;
  Description?: string | undefined;
  CreatedAt?: Date | undefined;
  State?: ConnectionState | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateConnectionResponse {
  Connection?: Connection | undefined;
}
export interface BgpOptions {
  PeerAsn?: number | undefined;
}
export type ConstrainedStringList = string[];
export type SubnetArn = string;
export interface CreateConnectPeerRequest {
  ConnectAttachmentId: string;
  CoreNetworkAddress?: string | undefined;
  PeerAddress: string;
  BgpOptions?: BgpOptions | undefined;
  InsideCidrBlocks?: string[] | undefined;
  Tags?: Tag[] | undefined;
  ClientToken?: string | undefined;
  SubnetArn?: string | undefined;
}
export type ConnectPeerState = "CREATING" | "FAILED" | "AVAILABLE" | "DELETING" | (string & {});
export interface ConnectPeerBgpConfiguration {
  CoreNetworkAsn?: number | undefined;
  PeerAsn?: number | undefined;
  CoreNetworkAddress?: string | undefined;
  PeerAddress?: string | undefined;
}
export type ConnectPeerBgpConfigurationList = ConnectPeerBgpConfiguration[];
export interface ConnectPeerConfiguration {
  CoreNetworkAddress?: string | undefined;
  PeerAddress?: string | undefined;
  InsideCidrBlocks?: string[] | undefined;
  Protocol?: TunnelProtocol | undefined;
  BgpConfigurations?: ConnectPeerBgpConfiguration[] | undefined;
}
export type ConnectPeerErrorCode =
  | "EDGE_LOCATION_NO_FREE_IPS"
  | "EDGE_LOCATION_PEER_DUPLICATE"
  | "SUBNET_NOT_FOUND"
  | "IP_OUTSIDE_SUBNET_CIDR_RANGE"
  | "INVALID_INSIDE_CIDR_BLOCK"
  | "NO_ASSOCIATED_CIDR_BLOCK"
  | "CREATION_FAILED"
  | "DELETION_FAILED"
  | (string & {});
export interface ConnectPeerError {
  Code?: ConnectPeerErrorCode | undefined;
  Message?: string | undefined;
  ResourceArn?: string | undefined;
  RequestId?: string | undefined;
}
export type ConnectPeerErrorList = ConnectPeerError[];
export interface ConnectPeer {
  CoreNetworkId?: string | undefined;
  ConnectAttachmentId?: string | undefined;
  ConnectPeerId?: string | undefined;
  EdgeLocation?: string | undefined;
  State?: ConnectPeerState | undefined;
  CreatedAt?: Date | undefined;
  Configuration?: ConnectPeerConfiguration | undefined;
  Tags?: Tag[] | undefined;
  SubnetArn?: string | undefined;
  LastModificationErrors?: ConnectPeerError[] | undefined;
}
export interface CreateConnectPeerResponse {
  ConnectPeer?: ConnectPeer | undefined;
}
export interface CreateContextStoreRequest {
  GlobalNetworkId: string;
  Description?: string | undefined;
  Tags?: Tag[] | undefined;
  ClientToken?: string | undefined;
}
export type ContextStoreArn = string;
export type ContextStoreState =
  | "PENDING"
  | "AVAILABLE"
  | "UPDATING"
  | "DELETING"
  | "DELETED"
  | (string & {});
export interface ContextStore {
  GlobalNetworkId?: string | undefined;
  ContextStoreId?: string | undefined;
  ContextStoreArn?: string | undefined;
  Description?: string | undefined;
  CreatedAt?: Date | undefined;
  State?: ContextStoreState | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateContextStoreResponse {
  ContextStore?: ContextStore | undefined;
}
export type CoreNetworkPolicyDocument = string;
export interface CreateCoreNetworkRequest {
  GlobalNetworkId: string;
  Description?: string | undefined;
  Tags?: Tag[] | undefined;
  PolicyDocument?: string | undefined;
  ClientToken?: string | undefined;
}
export type CoreNetworkState = "CREATING" | "UPDATING" | "AVAILABLE" | "DELETING" | (string & {});
export interface CoreNetworkSegment {
  Name?: string | undefined;
  EdgeLocations?: string[] | undefined;
  SharedSegments?: string[] | undefined;
}
export type CoreNetworkSegmentList = CoreNetworkSegment[];
export interface ServiceInsertionSegments {
  SendVia?: string[] | undefined;
  SendTo?: string[] | undefined;
}
export interface CoreNetworkNetworkFunctionGroup {
  Name?: string | undefined;
  EdgeLocations?: string[] | undefined;
  Segments?: ServiceInsertionSegments | undefined;
}
export type CoreNetworkNetworkFunctionGroupList = CoreNetworkNetworkFunctionGroup[];
export interface CoreNetworkEdge {
  EdgeLocation?: string | undefined;
  Asn?: number | undefined;
  InsideCidrBlocks?: string[] | undefined;
}
export type CoreNetworkEdgeList = CoreNetworkEdge[];
export interface CoreNetwork {
  GlobalNetworkId?: string | undefined;
  CoreNetworkId?: string | undefined;
  CoreNetworkArn?: string | undefined;
  Description?: string | undefined;
  CreatedAt?: Date | undefined;
  State?: CoreNetworkState | undefined;
  Segments?: CoreNetworkSegment[] | undefined;
  NetworkFunctionGroups?: CoreNetworkNetworkFunctionGroup[] | undefined;
  Edges?: CoreNetworkEdge[] | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateCoreNetworkResponse {
  CoreNetwork?: CoreNetwork | undefined;
}
export type PrefixListArn = string;
export interface CreateCoreNetworkPrefixListAssociationRequest {
  CoreNetworkId: string;
  PrefixListArn: string;
  PrefixListAlias: string;
  ClientToken?: string | undefined;
}
export interface CreateCoreNetworkPrefixListAssociationResponse {
  CoreNetworkId?: string | undefined;
  PrefixListArn?: string | undefined;
  PrefixListAlias?: string | undefined;
}
export interface AWSLocation {
  Zone?: string | undefined;
  SubnetArn?: string | undefined;
}
export interface Location {
  Address?: redacted.Redacted<string> | undefined;
  Latitude?: redacted.Redacted<string> | undefined;
  Longitude?: redacted.Redacted<string> | undefined;
}
export type SiteId = string;
export interface CreateDeviceRequest {
  GlobalNetworkId: string;
  AWSLocation?: AWSLocation | undefined;
  Description?: string | undefined;
  Type?: string | undefined;
  Vendor?: string | undefined;
  Model?: string | undefined;
  SerialNumber?: string | undefined;
  Location?: Location | undefined;
  SiteId?: string | undefined;
  Tags?: Tag[] | undefined;
}
export type DeviceArn = string;
export type DeviceState = "PENDING" | "AVAILABLE" | "DELETING" | "UPDATING" | (string & {});
export interface Device {
  DeviceId?: string | undefined;
  DeviceArn?: string | undefined;
  GlobalNetworkId?: string | undefined;
  AWSLocation?: AWSLocation | undefined;
  Description?: string | undefined;
  Type?: string | undefined;
  Vendor?: string | undefined;
  Model?: string | undefined;
  SerialNumber?: string | undefined;
  Location?: Location | undefined;
  SiteId?: string | undefined;
  CreatedAt?: Date | undefined;
  State?: DeviceState | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateDeviceResponse {
  Device?: Device | undefined;
}
export type DirectConnectGatewayArn = string;
export interface CreateDirectConnectGatewayAttachmentRequest {
  CoreNetworkId: string;
  DirectConnectGatewayArn: string;
  RoutingPolicyLabel?: string | undefined;
  EdgeLocations: string[];
  NatGatewaySupport?: NatGatewaySupportValue | undefined;
  NatSystemRouteSupport?: boolean | undefined;
  NatGatewayRules?: NatRuleRequest[] | undefined;
  Tags?: Tag[] | undefined;
  ClientToken?: string | undefined;
}
export interface DirectConnectGatewayAttachment {
  Attachment?: Attachment | undefined;
  DirectConnectGatewayArn?: string | undefined;
}
export interface CreateDirectConnectGatewayAttachmentResponse {
  DirectConnectGatewayAttachment?: DirectConnectGatewayAttachment | undefined;
}
export interface CreateGlobalNetworkRequest {
  Description?: string | undefined;
  Tags?: Tag[] | undefined;
}
export type GlobalNetworkArn = string;
export type GlobalNetworkState = "PENDING" | "AVAILABLE" | "DELETING" | "UPDATING" | (string & {});
export interface GlobalNetwork {
  GlobalNetworkId?: string | undefined;
  GlobalNetworkArn?: string | undefined;
  Description?: string | undefined;
  CreatedAt?: Date | undefined;
  State?: GlobalNetworkState | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateGlobalNetworkResponse {
  GlobalNetwork?: GlobalNetwork | undefined;
}
export interface Bandwidth {
  UploadSpeed?: number | undefined;
  DownloadSpeed?: number | undefined;
}
export interface CreateLinkRequest {
  GlobalNetworkId: string;
  Description?: string | undefined;
  Type?: string | undefined;
  Bandwidth: Bandwidth;
  Provider?: string | undefined;
  SiteId: string;
  Tags?: Tag[] | undefined;
}
export type LinkArn = string;
export type LinkState = "PENDING" | "AVAILABLE" | "DELETING" | "UPDATING" | (string & {});
export interface Link {
  LinkId?: string | undefined;
  LinkArn?: string | undefined;
  GlobalNetworkId?: string | undefined;
  SiteId?: string | undefined;
  Description?: string | undefined;
  Type?: string | undefined;
  Bandwidth?: Bandwidth | undefined;
  Provider?: string | undefined;
  CreatedAt?: Date | undefined;
  State?: LinkState | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateLinkResponse {
  Link?: Link | undefined;
}
export type ResourceName = string;
export type NetworkScopeAccessMode = "ACCOUNTS" | "ORGANIZATIONS" | (string & {});
export interface CreateNetworkScopeRequest {
  Name: string;
  AccessMode: NetworkScopeAccessMode;
  NetworkScopeRegions: string[];
  Tags?: Tag[] | undefined;
  ClientToken?: string | undefined;
}
export type NetworkScopeArn = string;
export type NetworkScopeState =
  | "PENDING"
  | "AVAILABLE"
  | "UPDATING"
  | "DELETING"
  | "DELETED"
  | "FAILED"
  | (string & {});
export type NetworkScopeStateReasonCode =
  | "SCOPE_OWNER_NOT_ORGANIZATION_MEMBER"
  | "NETWORK_MANAGER_SERVICE_ACCESS_NOT_ENABLED"
  | "SCOPE_OWNER_NOT_NETWORK_MANAGER_DELEGATED_ADMINISTRATOR"
  | "NETWORK_SECURITY_ANALYSIS_SERVICE_ACCESS_NOT_ENABLED"
  | "NETWORK_SECURITY_ANALYSIS_POLICY_TYPE_NOT_ENABLED"
  | "NETWORK_SECURITY_ANALYSIS_POLICY_MANAGEMENT_NOT_DELEGATED"
  | "PRINCIPALS_NOT_FULLY_COVERED"
  | (string & {});
export interface NetworkScopeStateReason {
  Code?: NetworkScopeStateReasonCode | undefined;
  Message?: string | undefined;
}
export interface NetworkScope {
  NetworkScopeId: string;
  NetworkScopeArn: string;
  Name: string;
  AccessMode: NetworkScopeAccessMode;
  NetworkScopeRegions: string[];
  State: NetworkScopeState;
  StateReason?: NetworkScopeStateReason | undefined;
  CreatedAt: Date;
}
export interface CreateNetworkScopeResponse {
  NetworkScope: NetworkScope;
}
export interface CreateSiteRequest {
  GlobalNetworkId: string;
  Description?: string | undefined;
  Location?: Location | undefined;
  Tags?: Tag[] | undefined;
}
export type SiteArn = string;
export type SiteState = "PENDING" | "AVAILABLE" | "DELETING" | "UPDATING" | (string & {});
export interface Site {
  SiteId?: string | undefined;
  SiteArn?: string | undefined;
  GlobalNetworkId?: string | undefined;
  Description?: string | undefined;
  Location?: Location | undefined;
  CreatedAt?: Date | undefined;
  State?: SiteState | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateSiteResponse {
  Site?: Site | undefined;
}
export type VpnConnectionArn = string;
export interface CreateSiteToSiteVpnAttachmentRequest {
  CoreNetworkId: string;
  VpnConnectionArn: string;
  RoutingPolicyLabel?: string | undefined;
  NatGatewaySupport?: NatGatewaySupportValue | undefined;
  NatSystemRouteSupport?: boolean | undefined;
  NatGatewayRules?: NatRuleRequest[] | undefined;
  Tags?: Tag[] | undefined;
  ClientToken?: string | undefined;
}
export interface SiteToSiteVpnAttachment {
  Attachment?: Attachment | undefined;
  VpnConnectionArn?: string | undefined;
}
export interface CreateSiteToSiteVpnAttachmentResponse {
  SiteToSiteVpnAttachment?: SiteToSiteVpnAttachment | undefined;
}
export type SseRegionNameList = string[];
export type SseVendor = string;
export type SseLicenseModel = "BRING_YOUR_OWN_LICENSE" | "AWS_MARKETPLACE" | (string & {});
export interface CreateSseConnectRequest {
  Description?: string | undefined;
  SseRegions: string[];
  SseVendor: string;
  SseLicenseModel?: SseLicenseModel | undefined;
  DryRun?: boolean | undefined;
  Tags?: Tag[] | undefined;
  ClientToken?: string | undefined;
}
export type SseConnectId = string;
export type SseConnectArn = string;
export type SseConnectPeerHealthStatus = "HEALTHY" | "UNHEALTHY" | (string & {});
export interface SseConnectSseRegion {
  RegionName?: string | undefined;
  PeerHealthStatus?: SseConnectPeerHealthStatus | undefined;
}
export type SseRegionList = SseConnectSseRegion[];
export interface SseConnectAttachmentRegion {
  RegionName?: string | undefined;
}
export type SseConnectAttachmentRegionList = SseConnectAttachmentRegion[];
export type SseConnectState =
  | "CREATING"
  | "AVAILABLE"
  | "UPDATING"
  | "FAILED"
  | "DELETING"
  | "DELETED"
  | (string & {});
export type SseConnectPartnerLinkStatus = "PENDING" | "LINKED" | "NOT_LINKED" | (string & {});
export interface SseConnect {
  SseConnectId?: string | undefined;
  SseConnectArn?: string | undefined;
  Description?: string | undefined;
  SseRegions?: SseConnectSseRegion[] | undefined;
  AttachmentRegions?: SseConnectAttachmentRegion[] | undefined;
  SseVendor?: string | undefined;
  State?: SseConnectState | undefined;
  PartnerLinkStatus?: SseConnectPartnerLinkStatus | undefined;
  CreatedAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateSseConnectResponse {
  SseConnect?: SseConnect | undefined;
}
export interface CreateSseConnectAttachmentRequest {
  CoreNetworkId: string;
  SseConnectArn: string;
  Tags?: Tag[] | undefined;
  ClientToken?: string | undefined;
}
export interface SseConnectAttachment {
  Attachment?: Attachment | undefined;
  SseConnectArn?: string | undefined;
}
export interface CreateSseConnectAttachmentResponse {
  SseConnectAttachment?: SseConnectAttachment | undefined;
}
export interface CreateSseConnectTransitGatewayAttachmentRequest {
  SseConnectId: string;
  TransitGatewayArn: string;
  DryRun?: boolean | undefined;
  Tags?: Tag[] | undefined;
  ClientToken?: string | undefined;
}
export type SseConnectTransitGatewayAttachmentId = string;
export type SseConnectTransitGatewayAttachmentArn = string;
export type TransitGatewayAttachmentId = string;
export type SseConnectTransitGatewayAttachmentState =
  | "CREATING"
  | "PENDING_ATTACHMENT_ACCEPTANCE"
  | "AVAILABLE"
  | "UPDATING"
  | "FAILED"
  | "REJECTED"
  | "DELETING"
  | "DELETED"
  | (string & {});
export type SseConnectTransitGatewayAttachmentStateReasonCode =
  | "TRANSIT_GATEWAY_OWNER_REJECTED"
  | (string & {});
export interface SseConnectTransitGatewayAttachmentStateReason {
  Code?: SseConnectTransitGatewayAttachmentStateReasonCode | undefined;
  Message?: string | undefined;
}
export interface SseConnectTransitGatewayAttachment {
  SseConnectTransitGatewayAttachmentId?: string | undefined;
  SseConnectTransitGatewayAttachmentArn?: string | undefined;
  SseConnectId?: string | undefined;
  OwnerAccountId?: string | undefined;
  TransitGatewayArn?: string | undefined;
  TransitGatewayAttachmentId?: string | undefined;
  State?: SseConnectTransitGatewayAttachmentState | undefined;
  StateReason?: SseConnectTransitGatewayAttachmentStateReason | undefined;
  CreatedAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateSseConnectTransitGatewayAttachmentResponse {
  SseConnectTransitGatewayAttachment?: SseConnectTransitGatewayAttachment | undefined;
}
export interface CreateTransitGatewayPeeringRequest {
  CoreNetworkId: string;
  TransitGatewayArn: string;
  Tags?: Tag[] | undefined;
  ClientToken?: string | undefined;
}
export type PeeringId = string;
export type PeeringType = "TRANSIT_GATEWAY" | (string & {});
export type PeeringState = "CREATING" | "FAILED" | "AVAILABLE" | "DELETING" | (string & {});
export type PeeringErrorCode =
  | "TRANSIT_GATEWAY_NOT_FOUND"
  | "TRANSIT_GATEWAY_PEERS_LIMIT_EXCEEDED"
  | "MISSING_PERMISSIONS"
  | "INTERNAL_ERROR"
  | "EDGE_LOCATION_PEER_DUPLICATE"
  | "INVALID_TRANSIT_GATEWAY_STATE"
  | "TRANSIT_GATEWAY_ENCRYPTION_NOT_SUPPORTED"
  | "CREATION_FAILED"
  | "DELETION_FAILED"
  | (string & {});
export interface PermissionsErrorContext {
  MissingPermission?: string | undefined;
}
export interface PeeringError {
  Code?: PeeringErrorCode | undefined;
  Message?: string | undefined;
  ResourceArn?: string | undefined;
  RequestId?: string | undefined;
  MissingPermissionsContext?: PermissionsErrorContext | undefined;
}
export type PeeringErrorList = PeeringError[];
export interface Peering {
  CoreNetworkId?: string | undefined;
  CoreNetworkArn?: string | undefined;
  PeeringId?: string | undefined;
  OwnerAccountId?: string | undefined;
  PeeringType?: PeeringType | undefined;
  State?: PeeringState | undefined;
  EdgeLocation?: string | undefined;
  ResourceArn?: string | undefined;
  Tags?: Tag[] | undefined;
  CreatedAt?: Date | undefined;
  LastModificationErrors?: PeeringError[] | undefined;
}
export type TransitGatewayPeeringAttachmentId = string;
export interface TransitGatewayPeering {
  Peering?: Peering | undefined;
  TransitGatewayArn?: string | undefined;
  TransitGatewayPeeringAttachmentId?: string | undefined;
}
export interface CreateTransitGatewayPeeringResponse {
  TransitGatewayPeering?: TransitGatewayPeering | undefined;
}
export type TransitGatewayRouteTableArn = string;
export interface CreateTransitGatewayRouteTableAttachmentRequest {
  PeeringId: string;
  TransitGatewayRouteTableArn: string;
  RoutingPolicyLabel?: string | undefined;
  Tags?: Tag[] | undefined;
  ClientToken?: string | undefined;
}
export interface TransitGatewayRouteTableAttachment {
  Attachment?: Attachment | undefined;
  PeeringId?: string | undefined;
  TransitGatewayRouteTableArn?: string | undefined;
}
export interface CreateTransitGatewayRouteTableAttachmentResponse {
  TransitGatewayRouteTableAttachment?: TransitGatewayRouteTableAttachment | undefined;
}
export type VpcArn = string;
export type SubnetArnList = string[];
export interface VpcOptions {
  Ipv6Support?: boolean | undefined;
  ApplianceModeSupport?: boolean | undefined;
  DnsSupport?: boolean | undefined;
  SecurityGroupReferencingSupport?: boolean | undefined;
}
export interface CreateVpcAttachmentRequest {
  CoreNetworkId: string;
  VpcArn: string;
  SubnetArns: string[];
  Options?: VpcOptions | undefined;
  RoutingPolicyLabel?: string | undefined;
  NatGatewaySupport?: NatGatewaySupportValue | undefined;
  NatGatewayRules?: NatRuleRequest[] | undefined;
  Tags?: Tag[] | undefined;
  ClientToken?: string | undefined;
}
export interface VpcAttachment {
  Attachment?: Attachment | undefined;
  SubnetArns?: string[] | undefined;
  Options?: VpcOptions | undefined;
}
export interface CreateVpcAttachmentResponse {
  VpcAttachment?: VpcAttachment | undefined;
}
export interface DeleteAttachmentRequest {
  AttachmentId: string;
}
export interface DeleteAttachmentResponse {
  Attachment?: Attachment | undefined;
}
export interface DeleteConnectionRequest {
  GlobalNetworkId: string;
  ConnectionId: string;
}
export interface DeleteConnectionResponse {
  Connection?: Connection | undefined;
}
export interface DeleteConnectPeerRequest {
  ConnectPeerId: string;
}
export interface DeleteConnectPeerResponse {
  ConnectPeer?: ConnectPeer | undefined;
}
export interface DeleteContextStoreRequest {
  ContextStoreId: string;
}
export interface DeleteContextStoreResponse {
  ContextStore?: ContextStore | undefined;
}
export interface DeleteCoreNetworkRequest {
  CoreNetworkId: string;
}
export interface DeleteCoreNetworkResponse {
  CoreNetwork?: CoreNetwork | undefined;
}
export interface DeleteCoreNetworkPolicyVersionRequest {
  CoreNetworkId: string;
  PolicyVersionId: number;
}
export type CoreNetworkPolicyAlias = "LIVE" | "LATEST" | (string & {});
export type ChangeSetState =
  | "PENDING_GENERATION"
  | "FAILED_GENERATION"
  | "READY_TO_EXECUTE"
  | "EXECUTING"
  | "EXECUTION_SUCCEEDED"
  | "OUT_OF_DATE"
  | (string & {});
export interface CoreNetworkPolicyError {
  ErrorCode: string;
  Message: string;
  Path?: string | undefined;
}
export type CoreNetworkPolicyErrorList = CoreNetworkPolicyError[];
export type SynthesizedJsonCoreNetworkPolicyDocument = string;
export type DryRunState = "PENDING" | "AVAILABLE" | "STALE" | "FAILED" | (string & {});
export interface CoreNetworkPolicy {
  CoreNetworkId?: string | undefined;
  PolicyVersionId?: number | undefined;
  Alias?: CoreNetworkPolicyAlias | undefined;
  Description?: string | undefined;
  CreatedAt?: Date | undefined;
  ChangeSetState?: ChangeSetState | undefined;
  PolicyErrors?: CoreNetworkPolicyError[] | undefined;
  PolicyDocument?: string | undefined;
  DryRunState?: DryRunState | undefined;
  DryRunUpdatedAt?: Date | undefined;
  DryRunFailureReason?: string | undefined;
}
export interface DeleteCoreNetworkPolicyVersionResponse {
  CoreNetworkPolicy?: CoreNetworkPolicy | undefined;
}
export interface DeleteCoreNetworkPrefixListAssociationRequest {
  CoreNetworkId: string;
  PrefixListArn: string;
}
export interface DeleteCoreNetworkPrefixListAssociationResponse {
  CoreNetworkId?: string | undefined;
  PrefixListArn?: string | undefined;
}
export interface DeleteDeviceRequest {
  GlobalNetworkId: string;
  DeviceId: string;
}
export interface DeleteDeviceResponse {
  Device?: Device | undefined;
}
export interface DeleteGlobalNetworkRequest {
  GlobalNetworkId: string;
}
export interface DeleteGlobalNetworkResponse {
  GlobalNetwork?: GlobalNetwork | undefined;
}
export interface DeleteLinkRequest {
  GlobalNetworkId: string;
  LinkId: string;
}
export interface DeleteLinkResponse {
  Link?: Link | undefined;
}
export interface DeleteNetworkScopeRequest {
  NetworkScopeId: string;
}
export interface DeleteNetworkScopeResponse {
  NetworkScope: NetworkScope;
}
export interface DeletePeeringRequest {
  PeeringId: string;
}
export interface DeletePeeringResponse {
  Peering?: Peering | undefined;
}
export interface DeleteResourcePolicyRequest {
  ResourceArn: string;
}
export interface DeleteResourcePolicyResponse {}
export interface DeleteSiteRequest {
  GlobalNetworkId: string;
  SiteId: string;
}
export interface DeleteSiteResponse {
  Site?: Site | undefined;
}
export interface DeleteSseConnectRequest {
  SseConnectId: string;
  DryRun?: boolean | undefined;
}
export interface DeleteSseConnectResponse {
  SseConnect?: SseConnect | undefined;
}
export interface DeleteSseConnectTransitGatewayAttachmentRequest {
  SseConnectTransitGatewayAttachmentId: string;
  DryRun?: boolean | undefined;
}
export interface DeleteSseConnectTransitGatewayAttachmentResponse {
  SseConnectTransitGatewayAttachment?: SseConnectTransitGatewayAttachment | undefined;
}
export interface DeregisterTransitGatewayRequest {
  GlobalNetworkId: string;
  TransitGatewayArn: string;
}
export type TransitGatewayRegistrationState =
  | "PENDING"
  | "AVAILABLE"
  | "DELETING"
  | "DELETED"
  | "FAILED"
  | (string & {});
export interface TransitGatewayRegistrationStateReason {
  Code?: TransitGatewayRegistrationState | undefined;
  Message?: string | undefined;
}
export interface TransitGatewayRegistration {
  GlobalNetworkId?: string | undefined;
  TransitGatewayArn?: string | undefined;
  State?: TransitGatewayRegistrationStateReason | undefined;
}
export interface DeregisterTransitGatewayResponse {
  TransitGatewayRegistration?: TransitGatewayRegistration | undefined;
}
export type GlobalNetworkIdList = string[];
export type MaxResults = number;
export type NextToken = string;
export interface DescribeGlobalNetworksRequest {
  GlobalNetworkIds?: string[] | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type GlobalNetworkList = GlobalNetwork[];
export interface DescribeGlobalNetworksResponse {
  GlobalNetworks?: GlobalNetwork[] | undefined;
  NextToken?: string | undefined;
}
export interface DisassociateConnectPeerRequest {
  GlobalNetworkId: string;
  ConnectPeerId: string;
}
export interface DisassociateConnectPeerResponse {
  ConnectPeerAssociation?: ConnectPeerAssociation | undefined;
}
export interface DisassociateContextStoreRequest {
  ContextStoreId: string;
  TransitGatewayArn: string;
}
export interface DisassociateContextStoreResponse {
  ContextStoreAssociation?: ContextStoreAssociation | undefined;
}
export interface DisassociateCustomerGatewayRequest {
  GlobalNetworkId: string;
  CustomerGatewayArn: string;
}
export interface DisassociateCustomerGatewayResponse {
  CustomerGatewayAssociation?: CustomerGatewayAssociation | undefined;
}
export interface DisassociateLinkRequest {
  GlobalNetworkId: string;
  DeviceId: string;
  LinkId: string;
}
export interface DisassociateLinkResponse {
  LinkAssociation?: LinkAssociation | undefined;
}
export interface DisassociateNetworkScopePrincipalRequest {
  NetworkScopeId: string;
  Principal: string;
}
export interface DisassociateNetworkScopePrincipalResponse {
  NetworkScopeId: string;
  Principal: string;
  State: NetworkScopePrincipalState;
  StateReason?: NetworkScopePrincipalStateReason | undefined;
}
export interface DisassociateTransitGatewayConnectPeerRequest {
  GlobalNetworkId: string;
  TransitGatewayConnectPeerArn: string;
}
export interface DisassociateTransitGatewayConnectPeerResponse {
  TransitGatewayConnectPeerAssociation?: TransitGatewayConnectPeerAssociation | undefined;
}
export interface ExecuteCoreNetworkChangeSetRequest {
  CoreNetworkId: string;
  PolicyVersionId: number;
}
export interface ExecuteCoreNetworkChangeSetResponse {}
export interface GetConnectAttachmentRequest {
  AttachmentId: string;
}
export interface GetConnectAttachmentResponse {
  ConnectAttachment?: ConnectAttachment | undefined;
}
export type ConnectionIdList = string[];
export interface GetConnectionsRequest {
  GlobalNetworkId: string;
  ConnectionIds?: string[] | undefined;
  DeviceId?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type ConnectionList = Connection[];
export interface GetConnectionsResponse {
  Connections?: Connection[] | undefined;
  NextToken?: string | undefined;
}
export interface GetConnectPeerRequest {
  ConnectPeerId: string;
}
export interface GetConnectPeerResponse {
  ConnectPeer?: ConnectPeer | undefined;
}
export type ConnectPeerIdList = string[];
export interface GetConnectPeerAssociationsRequest {
  GlobalNetworkId: string;
  ConnectPeerIds?: string[] | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type ConnectPeerAssociationList = ConnectPeerAssociation[];
export interface GetConnectPeerAssociationsResponse {
  ConnectPeerAssociations?: ConnectPeerAssociation[] | undefined;
  NextToken?: string | undefined;
}
export interface GetContextStoreRequest {
  ContextStoreId: string;
}
export interface GetContextStoreResponse {
  ContextStore?: ContextStore | undefined;
}
export interface GetContextStoreAssociationRequest {
  ContextStoreId: string;
  TransitGatewayArn: string;
}
export interface GetContextStoreAssociationResponse {
  ContextStoreAssociation?: ContextStoreAssociation | undefined;
}
export interface GetContextVersionRequest {
  ContextStoreId: string;
}
export interface GetContextVersionResponse {
  VersionId?: string | undefined;
}
export interface GetCoreNetworkRequest {
  CoreNetworkId: string;
}
export interface GetCoreNetworkResponse {
  CoreNetwork?: CoreNetwork | undefined;
}
export interface GetCoreNetworkChangeEventsRequest {
  CoreNetworkId: string;
  PolicyVersionId: number;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type ChangeType =
  | "CORE_NETWORK_SEGMENT"
  | "NETWORK_FUNCTION_GROUP"
  | "CORE_NETWORK_EDGE"
  | "ATTACHMENT_MAPPING"
  | "ATTACHMENT_ROUTE_PROPAGATION"
  | "ATTACHMENT_ROUTE_STATIC"
  | "ROUTING_POLICY"
  | "ROUTING_POLICY_SEGMENT_ASSOCIATION"
  | "ROUTING_POLICY_EDGE_ASSOCIATION"
  | "ROUTING_POLICY_ATTACHMENT_ASSOCIATION"
  | "CORE_NETWORK_CONFIGURATION"
  | "SEGMENTS_CONFIGURATION"
  | "SEGMENT_ACTIONS_CONFIGURATION"
  | "ATTACHMENT_POLICIES_CONFIGURATION"
  | (string & {});
export type ChangeAction = "ADD" | "MODIFY" | "REMOVE" | (string & {});
export type ChangeStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETE" | "FAILED" | (string & {});
export type RoutingPolicyDirection = "inbound" | "outbound" | (string & {});
export interface RoutingPolicyAssociationDetail {
  RoutingPolicyNames?: string[] | undefined;
  SharedSegments?: string[] | undefined;
}
export type RoutingPolicyAssociationDetailsList = RoutingPolicyAssociationDetail[];
export interface CoreNetworkChangeEventValues {
  EdgeLocation?: string | undefined;
  PeerEdgeLocation?: string | undefined;
  RoutingPolicyDirection?: RoutingPolicyDirection | undefined;
  SegmentName?: string | undefined;
  NetworkFunctionGroupName?: string | undefined;
  AttachmentId?: string | undefined;
  Cidr?: string | undefined;
  RoutingPolicyAssociationDetails?: RoutingPolicyAssociationDetail[] | undefined;
}
export interface CoreNetworkChangeEvent {
  Type?: ChangeType | undefined;
  Action?: ChangeAction | undefined;
  IdentifierPath?: string | undefined;
  EventTime?: Date | undefined;
  Status?: ChangeStatus | undefined;
  Values?: CoreNetworkChangeEventValues | undefined;
}
export type CoreNetworkChangeEventList = CoreNetworkChangeEvent[];
export interface GetCoreNetworkChangeEventsResponse {
  CoreNetworkChangeEvents?: CoreNetworkChangeEvent[] | undefined;
  NextToken?: string | undefined;
}
export interface GetCoreNetworkChangeSetRequest {
  CoreNetworkId: string;
  PolicyVersionId: number;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type SegmentActionServiceInsertion = "send-via" | "send-to" | (string & {});
export type SendViaMode = "dual-hop" | "single-hop" | (string & {});
export type WhenSentToSegmentsList = string[];
export interface WhenSentTo {
  WhenSentToSegmentsList?: string[] | undefined;
}
export interface NetworkFunctionGroup {
  Name?: string | undefined;
}
export type NetworkFunctionGroupList = NetworkFunctionGroup[];
export type EdgeSet = string[];
export type EdgeSetList = string[][];
export interface EdgeOverride {
  EdgeSets?: string[][] | undefined;
  UseEdge?: string | undefined;
}
export type WithEdgeOverridesList = EdgeOverride[];
export interface Via {
  NetworkFunctionGroups?: NetworkFunctionGroup[] | undefined;
  WithEdgeOverrides?: EdgeOverride[] | undefined;
}
export interface ServiceInsertionAction {
  Action?: SegmentActionServiceInsertion | undefined;
  Mode?: SendViaMode | undefined;
  WhenSentTo?: WhenSentTo | undefined;
  Via?: Via | undefined;
}
export type ServiceInsertionActionList = ServiceInsertionAction[];
export type MultipathResilienceMode = "best-effort" | "disabled" | (string & {});
export interface MultipathResilienceChangeValues {
  Mode?: MultipathResilienceMode | undefined;
  EdgeSets?: string[][] | undefined;
}
export interface CoreNetworkChangeValues {
  SegmentName?: string | undefined;
  NetworkFunctionGroupName?: string | undefined;
  EdgeLocations?: string[] | undefined;
  Asn?: number | undefined;
  Cidr?: string | undefined;
  DestinationIdentifier?: string | undefined;
  InsideCidrBlocks?: string[] | undefined;
  SharedSegments?: string[] | undefined;
  ServiceInsertionActions?: ServiceInsertionAction[] | undefined;
  VpnEcmpSupport?: boolean | undefined;
  DnsSupport?: boolean | undefined;
  SecurityGroupReferencingSupport?: boolean | undefined;
  RoutingPolicyDirection?: RoutingPolicyDirection | undefined;
  RoutingPolicy?: string | undefined;
  PeerEdgeLocations?: string[] | undefined;
  AttachmentId?: string | undefined;
  RoutingPolicyAssociationDetails?: RoutingPolicyAssociationDetail[] | undefined;
  MultipathResilience?: MultipathResilienceChangeValues | undefined;
}
export interface CoreNetworkChange {
  Type?: ChangeType | undefined;
  Action?: ChangeAction | undefined;
  Identifier?: string | undefined;
  PreviousValues?: CoreNetworkChangeValues | undefined;
  NewValues?: CoreNetworkChangeValues | undefined;
  IdentifierPath?: string | undefined;
}
export type CoreNetworkChangeList = CoreNetworkChange[];
export interface GetCoreNetworkChangeSetResponse {
  CoreNetworkChanges?: CoreNetworkChange[] | undefined;
  NextToken?: string | undefined;
}
export interface GetCoreNetworkPolicyRequest {
  CoreNetworkId: string;
  PolicyVersionId?: number | undefined;
  Alias?: CoreNetworkPolicyAlias | undefined;
}
export interface GetCoreNetworkPolicyResponse {
  CoreNetworkPolicy?: CoreNetworkPolicy | undefined;
}
export type CustomerGatewayArnList = string[];
export interface GetCustomerGatewayAssociationsRequest {
  GlobalNetworkId: string;
  CustomerGatewayArns?: string[] | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type CustomerGatewayAssociationList = CustomerGatewayAssociation[];
export interface GetCustomerGatewayAssociationsResponse {
  CustomerGatewayAssociations?: CustomerGatewayAssociation[] | undefined;
  NextToken?: string | undefined;
}
export type DeviceIdList = string[];
export interface GetDevicesRequest {
  GlobalNetworkId: string;
  DeviceIds?: string[] | undefined;
  SiteId?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type DeviceList = Device[];
export interface GetDevicesResponse {
  Devices?: Device[] | undefined;
  NextToken?: string | undefined;
}
export interface GetDirectConnectGatewayAttachmentRequest {
  AttachmentId: string;
}
export interface GetDirectConnectGatewayAttachmentResponse {
  DirectConnectGatewayAttachment?: DirectConnectGatewayAttachment | undefined;
}
export interface GetLinkAssociationsRequest {
  GlobalNetworkId: string;
  DeviceId?: string | undefined;
  LinkId?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type LinkAssociationList = LinkAssociation[];
export interface GetLinkAssociationsResponse {
  LinkAssociations?: LinkAssociation[] | undefined;
  NextToken?: string | undefined;
}
export type LinkIdList = string[];
export interface GetLinksRequest {
  GlobalNetworkId: string;
  LinkIds?: string[] | undefined;
  SiteId?: string | undefined;
  Type?: string | undefined;
  Provider?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type LinkList = Link[];
export interface GetLinksResponse {
  Links?: Link[] | undefined;
  NextToken?: string | undefined;
}
export interface GetNetworkResourceCountsRequest {
  GlobalNetworkId: string;
  ResourceType?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface NetworkResourceCount {
  ResourceType?: string | undefined;
  Count?: number | undefined;
}
export type NetworkResourceCountList = NetworkResourceCount[];
export interface GetNetworkResourceCountsResponse {
  NetworkResourceCounts?: NetworkResourceCount[] | undefined;
  NextToken?: string | undefined;
}
export interface GetNetworkResourceRelationshipsRequest {
  GlobalNetworkId: string;
  CoreNetworkId?: string | undefined;
  RegisteredGatewayArn?: string | undefined;
  AwsRegion?: string | undefined;
  AccountId?: string | undefined;
  ResourceType?: string | undefined;
  ResourceArn?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface Relationship {
  From?: string | undefined;
  To?: string | undefined;
}
export type RelationshipList = Relationship[];
export interface GetNetworkResourceRelationshipsResponse {
  Relationships?: Relationship[] | undefined;
  NextToken?: string | undefined;
}
export interface GetNetworkResourcesRequest {
  GlobalNetworkId: string;
  CoreNetworkId?: string | undefined;
  RegisteredGatewayArn?: string | undefined;
  AwsRegion?: string | undefined;
  AccountId?: string | undefined;
  ResourceType?: string | undefined;
  ResourceArn?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type NetworkResourceMetadataMap = { [key: string]: string | undefined };
export interface NetworkResource {
  RegisteredGatewayArn?: string | undefined;
  CoreNetworkId?: string | undefined;
  AwsRegion?: string | undefined;
  AccountId?: string | undefined;
  ResourceType?: string | undefined;
  ResourceId?: string | undefined;
  ResourceArn?: string | undefined;
  Definition?: string | undefined;
  DefinitionTimestamp?: Date | undefined;
  Tags?: Tag[] | undefined;
  Metadata?: { [key: string]: string | undefined } | undefined;
}
export type NetworkResourceList = NetworkResource[];
export interface GetNetworkResourcesResponse {
  NetworkResources?: NetworkResource[] | undefined;
  NextToken?: string | undefined;
}
export interface CoreNetworkSegmentEdgeIdentifier {
  CoreNetworkId?: string | undefined;
  SegmentName?: string | undefined;
  EdgeLocation?: string | undefined;
}
export interface CoreNetworkNetworkFunctionGroupIdentifier {
  CoreNetworkId?: string | undefined;
  NetworkFunctionGroupName?: string | undefined;
  EdgeLocation?: string | undefined;
}
export interface RouteTableIdentifier {
  TransitGatewayRouteTableArn?: string | undefined;
  CoreNetworkSegmentEdge?: CoreNetworkSegmentEdgeIdentifier | undefined;
  CoreNetworkNetworkFunctionGroup?: CoreNetworkNetworkFunctionGroupIdentifier | undefined;
}
export type RouteState = "ACTIVE" | "BLACKHOLE" | "PENDING_DEPLOYMENT" | (string & {});
export type RouteStateList = RouteState[];
export type RouteType = "PROPAGATED" | "STATIC" | "SYSTEM" | (string & {});
export type RouteTypeList = RouteType[];
export type FilterName = string;
export type FilterValue = string;
export type FilterValues = string[];
export type FilterMap = { [key: string]: string[] | undefined };
export interface GetNetworkRoutesRequest {
  GlobalNetworkId: string;
  RouteTableIdentifier: RouteTableIdentifier;
  ExactCidrMatches?: string[] | undefined;
  LongestPrefixMatches?: string[] | undefined;
  SubnetOfMatches?: string[] | undefined;
  SupernetOfMatches?: string[] | undefined;
  PrefixListIds?: string[] | undefined;
  States?: RouteState[] | undefined;
  Types?: RouteType[] | undefined;
  DestinationFilters?: { [key: string]: string[] | undefined } | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type RouteTableType =
  | "TRANSIT_GATEWAY_ROUTE_TABLE"
  | "CORE_NETWORK_SEGMENT"
  | "NETWORK_FUNCTION_GROUP"
  | (string & {});
export interface NetworkRouteDestination {
  CoreNetworkAttachmentId?: string | undefined;
  TransitGatewayAttachmentId?: string | undefined;
  SegmentName?: string | undefined;
  NetworkFunctionGroupName?: string | undefined;
  EdgeLocation?: string | undefined;
  ResourceType?: string | undefined;
  ResourceId?: string | undefined;
}
export type NetworkRouteDestinationList = NetworkRouteDestination[];
export type DryRunChangeState = "ADDED" | "REMOVED" | "UPDATED" | "NO_CHANGES" | (string & {});
export interface NetworkRoute {
  DestinationCidrBlock?: string | undefined;
  Destinations?: NetworkRouteDestination[] | undefined;
  PrefixListId?: string | undefined;
  State?: RouteState | undefined;
  Type?: RouteType | undefined;
  IsOverlappingRoute?: boolean | undefined;
  DryRunChangeState?: DryRunChangeState | undefined;
}
export type NetworkRouteList = NetworkRoute[];
export interface GetNetworkRoutesResponse {
  RouteTableArn?: string | undefined;
  CoreNetworkSegmentEdge?: CoreNetworkSegmentEdgeIdentifier | undefined;
  CoreNetworkNetworkFunctionGroup?: CoreNetworkNetworkFunctionGroupIdentifier | undefined;
  RouteTableType?: RouteTableType | undefined;
  RouteTableTimestamp?: Date | undefined;
  NetworkRoutes?: NetworkRoute[] | undefined;
  NextToken?: string | undefined;
}
export interface GetNetworkScopeRequest {
  NetworkScopeId: string;
}
export interface GetNetworkScopeResponse {
  NetworkScope: NetworkScope;
}
export interface GetNetworkTelemetryRequest {
  GlobalNetworkId: string;
  CoreNetworkId?: string | undefined;
  RegisteredGatewayArn?: string | undefined;
  AwsRegion?: string | undefined;
  AccountId?: string | undefined;
  ResourceType?: string | undefined;
  ResourceArn?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type ConnectionType = "BGP" | "IPSEC" | (string & {});
export type ConnectionStatus = "UP" | "DOWN" | (string & {});
export interface ConnectionHealth {
  Type?: ConnectionType | undefined;
  Status?: ConnectionStatus | undefined;
  Timestamp?: Date | undefined;
}
export interface NetworkTelemetry {
  RegisteredGatewayArn?: string | undefined;
  CoreNetworkId?: string | undefined;
  AwsRegion?: string | undefined;
  AccountId?: string | undefined;
  ResourceType?: string | undefined;
  ResourceId?: string | undefined;
  ResourceArn?: string | undefined;
  Address?: string | undefined;
  Health?: ConnectionHealth | undefined;
}
export type NetworkTelemetryList = NetworkTelemetry[];
export interface GetNetworkTelemetryResponse {
  NetworkTelemetry?: NetworkTelemetry[] | undefined;
  NextToken?: string | undefined;
}
export interface GetResourcePolicyRequest {
  ResourceArn: string;
}
export type SynthesizedJsonResourcePolicyDocument = string;
export interface GetResourcePolicyResponse {
  PolicyDocument?: string | undefined;
}
export interface GetRouteAnalysisRequest {
  GlobalNetworkId: string;
  RouteAnalysisId: string;
}
export type RouteAnalysisStatus = "RUNNING" | "COMPLETED" | "FAILED" | (string & {});
export type TransitGatewayAttachmentArn = string;
export interface RouteAnalysisEndpointOptions {
  TransitGatewayAttachmentArn?: string | undefined;
  TransitGatewayArn?: string | undefined;
  IpAddress?: string | undefined;
}
export type RouteAnalysisCompletionResultCode = "CONNECTED" | "NOT_CONNECTED" | (string & {});
export type RouteAnalysisCompletionReasonCode =
  | "TRANSIT_GATEWAY_ATTACHMENT_NOT_FOUND"
  | "TRANSIT_GATEWAY_ATTACHMENT_NOT_IN_TRANSIT_GATEWAY"
  | "CYCLIC_PATH_DETECTED"
  | "TRANSIT_GATEWAY_ATTACHMENT_STABLE_ROUTE_TABLE_NOT_FOUND"
  | "ROUTE_NOT_FOUND"
  | "BLACKHOLE_ROUTE_FOR_DESTINATION_FOUND"
  | "INACTIVE_ROUTE_FOR_DESTINATION_FOUND"
  | "TRANSIT_GATEWAY_ATTACHMENT_ATTACH_ARN_NO_MATCH"
  | "MAX_HOPS_EXCEEDED"
  | "POSSIBLE_MIDDLEBOX"
  | "NO_DESTINATION_ARN_PROVIDED"
  | (string & {});
export type ReasonContextKey = string;
export type ReasonContextValue = string;
export type ReasonContextMap = { [key: string]: string | undefined };
export interface RouteAnalysisCompletion {
  ResultCode?: RouteAnalysisCompletionResultCode | undefined;
  ReasonCode?: RouteAnalysisCompletionReasonCode | undefined;
  ReasonContext?: { [key: string]: string | undefined } | undefined;
}
export interface NetworkResourceSummary {
  RegisteredGatewayArn?: string | undefined;
  ResourceArn?: string | undefined;
  ResourceType?: string | undefined;
  Definition?: string | undefined;
  NameTag?: string | undefined;
  IsMiddlebox?: boolean | undefined;
}
export interface PathComponent {
  Sequence?: number | undefined;
  Resource?: NetworkResourceSummary | undefined;
  DestinationCidrBlock?: string | undefined;
}
export type PathComponentList = PathComponent[];
export interface RouteAnalysisPath {
  CompletionStatus?: RouteAnalysisCompletion | undefined;
  Path?: PathComponent[] | undefined;
}
export interface RouteAnalysis {
  GlobalNetworkId?: string | undefined;
  OwnerAccountId?: string | undefined;
  RouteAnalysisId?: string | undefined;
  StartTimestamp?: Date | undefined;
  Status?: RouteAnalysisStatus | undefined;
  Source?: RouteAnalysisEndpointOptions | undefined;
  Destination?: RouteAnalysisEndpointOptions | undefined;
  IncludeReturnPath?: boolean | undefined;
  UseMiddleboxes?: boolean | undefined;
  ForwardPath?: RouteAnalysisPath | undefined;
  ReturnPath?: RouteAnalysisPath | undefined;
}
export interface GetRouteAnalysisResponse {
  RouteAnalysis?: RouteAnalysis | undefined;
}
export type SiteIdList = string[];
export interface GetSitesRequest {
  GlobalNetworkId: string;
  SiteIds?: string[] | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type SiteList = Site[];
export interface GetSitesResponse {
  Sites?: Site[] | undefined;
  NextToken?: string | undefined;
}
export interface GetSiteToSiteVpnAttachmentRequest {
  AttachmentId: string;
}
export interface GetSiteToSiteVpnAttachmentResponse {
  SiteToSiteVpnAttachment?: SiteToSiteVpnAttachment | undefined;
}
export interface GetSseConnectRequest {
  SseConnectId: string;
}
export interface GetSseConnectResponse {
  SseConnect?: SseConnect | undefined;
}
export interface GetSseConnectAttachmentRequest {
  AttachmentId: string;
}
export interface GetSseConnectAttachmentResponse {
  SseConnectAttachment?: SseConnectAttachment | undefined;
}
export type SseConnectRouteFilterValues = string[];
export type SseConnectRouteDestinationFilterMap = { [key: string]: string[] | undefined };
export type SseConnectRouteCidrMatchList = string[];
export interface GetSseConnectRoutesRequest {
  SseConnectId: string;
  RegionName: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  DestinationFilters?: { [key: string]: string[] | undefined } | undefined;
  ExactCidrMatches?: string[] | undefined;
}
export type SseRouteType = "SNAT" | "DEFAULT" | (string & {});
export interface SseRouteSseDestination {
  SseRegion?: string | undefined;
  SseVendor?: string | undefined;
  SseRouteType?: SseRouteType | undefined;
}
export interface SseRouteTransitGatewayDestination {
  SseConnectTransitGatewayAttachmentId?: string | undefined;
}
export interface SseRouteCoreNetworkDestination {
  SseConnectCoreNetworkAttachmentId?: string | undefined;
}
export interface SseConnectRouteDestination {
  SseDestination?: SseRouteSseDestination | undefined;
  TransitGatewayDestination?: SseRouteTransitGatewayDestination | undefined;
  CoreNetworkDestination?: SseRouteCoreNetworkDestination | undefined;
}
export type SseConnectRouteDestinationList = SseConnectRouteDestination[];
export type SseConnectRouteSource = "SSE" | "ATTACHED_NETWORK" | (string & {});
export interface SseConnectRoute {
  DestinationCidrBlock?: string | undefined;
  Destinations?: SseConnectRouteDestination[] | undefined;
  Source?: SseConnectRouteSource | undefined;
}
export type SseConnectRouteList = SseConnectRoute[];
export interface GetSseConnectRoutesResponse {
  Routes: SseConnectRoute[];
  NextToken?: string | undefined;
}
export interface GetSseConnectTransitGatewayAttachmentRequest {
  SseConnectTransitGatewayAttachmentId: string;
}
export interface GetSseConnectTransitGatewayAttachmentResponse {
  SseConnectTransitGatewayAttachment?: SseConnectTransitGatewayAttachment | undefined;
}
export type TransitGatewayConnectPeerArnList = string[];
export interface GetTransitGatewayConnectPeerAssociationsRequest {
  GlobalNetworkId: string;
  TransitGatewayConnectPeerArns?: string[] | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type TransitGatewayConnectPeerAssociationList = TransitGatewayConnectPeerAssociation[];
export interface GetTransitGatewayConnectPeerAssociationsResponse {
  TransitGatewayConnectPeerAssociations?: TransitGatewayConnectPeerAssociation[] | undefined;
  NextToken?: string | undefined;
}
export interface GetTransitGatewayPeeringRequest {
  PeeringId: string;
}
export interface GetTransitGatewayPeeringResponse {
  TransitGatewayPeering?: TransitGatewayPeering | undefined;
}
export type TransitGatewayArnList = string[];
export interface GetTransitGatewayRegistrationsRequest {
  GlobalNetworkId: string;
  TransitGatewayArns?: string[] | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type TransitGatewayRegistrationList = TransitGatewayRegistration[];
export interface GetTransitGatewayRegistrationsResponse {
  TransitGatewayRegistrations?: TransitGatewayRegistration[] | undefined;
  NextToken?: string | undefined;
}
export interface GetTransitGatewayRouteTableAttachmentRequest {
  AttachmentId: string;
}
export interface GetTransitGatewayRouteTableAttachmentResponse {
  TransitGatewayRouteTableAttachment?: TransitGatewayRouteTableAttachment | undefined;
}
export interface GetVpcAttachmentRequest {
  AttachmentId: string;
}
export interface GetVpcAttachmentResponse {
  VpcAttachment?: VpcAttachment | undefined;
}
export interface ListAttachmentNatConfigurationsRequest {
  CoreNetworkId?: string | undefined;
  AttachmentId?: string | undefined;
  Filters?: { [key: string]: string[] | undefined } | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type NatRuleState =
  | "CREATING"
  | "MODIFYING"
  | "DELETING"
  | "ACTIVATED"
  | "ACTIVATING"
  | "DEACTIVATED"
  | "DEACTIVATING"
  | "FAILED"
  | "PENDING_ATTACHMENT_ACCEPTANCE"
  | (string & {});
export interface NatRule {
  RuleNumber?: number | undefined;
  MatchSourceCidr?: string | undefined;
  NatCidr?: string | undefined;
  State?: NatRuleState | undefined;
}
export type NatRuleList = NatRule[];
export interface AttachmentNatConfiguration {
  AttachmentId?: string | undefined;
  NatGatewaySupport?: NatGatewaySupportState | undefined;
  NatSystemRouteSupport?: boolean | undefined;
  NatGatewayRules?: NatRule[] | undefined;
}
export type AttachmentNatConfigurationList = AttachmentNatConfiguration[];
export interface ListAttachmentNatConfigurationsResponse {
  AttachmentNatConfigurations: AttachmentNatConfiguration[];
  NextToken?: string | undefined;
}
export interface ListAttachmentRoutingPolicyAssociationsRequest {
  CoreNetworkId: string;
  AttachmentId?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface AttachmentRoutingPolicyAssociationSummary {
  AttachmentId?: string | undefined;
  PendingRoutingPolicies?: string[] | undefined;
  AssociatedRoutingPolicies?: string[] | undefined;
  RoutingPolicyLabel?: string | undefined;
}
export type AttachmentRoutingPolicyAssociationsList = AttachmentRoutingPolicyAssociationSummary[];
export interface ListAttachmentRoutingPolicyAssociationsResponse {
  AttachmentRoutingPolicyAssociations?: AttachmentRoutingPolicyAssociationSummary[] | undefined;
  NextToken?: string | undefined;
}
export interface ListAttachmentsRequest {
  CoreNetworkId?: string | undefined;
  AttachmentType?: AttachmentType | undefined;
  EdgeLocation?: string | undefined;
  State?: AttachmentState | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type AttachmentList = Attachment[];
export interface ListAttachmentsResponse {
  Attachments?: Attachment[] | undefined;
  NextToken?: string | undefined;
}
export interface ListConnectPeersRequest {
  CoreNetworkId?: string | undefined;
  ConnectAttachmentId?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ConnectPeerSummary {
  CoreNetworkId?: string | undefined;
  ConnectAttachmentId?: string | undefined;
  ConnectPeerId?: string | undefined;
  EdgeLocation?: string | undefined;
  ConnectPeerState?: ConnectPeerState | undefined;
  CreatedAt?: Date | undefined;
  Tags?: Tag[] | undefined;
  SubnetArn?: string | undefined;
}
export type ConnectPeerSummaryList = ConnectPeerSummary[];
export interface ListConnectPeersResponse {
  ConnectPeers?: ConnectPeerSummary[] | undefined;
  NextToken?: string | undefined;
}
export interface ListContextChangesRequest {
  ContextStoreId: string;
  FromVersionId: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type ContextChangeType = "ADDED" | "REMOVED" | (string & {});
export interface ContextEntry {
  ContextId?: string | undefined;
  ContextType?: string | undefined;
  SegmentType?: string | undefined;
  PublicId?: string | undefined;
  Region?: string | undefined;
  AvailabilityZone?: string | undefined;
  AttachmentType?: string | undefined;
}
export interface ContextChange {
  ChangeType?: ContextChangeType | undefined;
  Context?: ContextEntry | undefined;
}
export type ContextChangeList = ContextChange[];
export interface ListContextChangesResponse {
  ContextChanges?: ContextChange[] | undefined;
  FromVersionId?: string | undefined;
  ToVersionId?: string | undefined;
  NextToken?: string | undefined;
}
export interface ListContextsRequest {
  ContextStoreId: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type ContextList = ContextEntry[];
export interface ListContextsResponse {
  Contexts?: ContextEntry[] | undefined;
  NextToken?: string | undefined;
  VersionId?: string | undefined;
}
export interface ListContextStoreAssociationsRequest {
  ContextStoreId: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type ContextStoreAssociationList = ContextStoreAssociation[];
export interface ListContextStoreAssociationsResponse {
  ContextStoreAssociations?: ContextStoreAssociation[] | undefined;
  NextToken?: string | undefined;
}
export interface ListContextStoresRequest {
  GlobalNetworkId?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type ContextStoreList = ContextStore[];
export interface ListContextStoresResponse {
  ContextStores?: ContextStore[] | undefined;
  NextToken?: string | undefined;
}
export type DryRunRouteFilterList = string[];
export type DryRunRouteStateList = RouteState[];
export type DryRunRouteTypeList = RouteType[];
export type DryRunFilterValues = string[];
export type DryRunFilterMap = { [key: string]: string[] | undefined };
export type DryRunRouteChangeStateList = DryRunChangeState[];
export interface ListCoreNetworkDryRunRoutesRequest {
  CoreNetworkId: string;
  EdgeLocation: string;
  SegmentName?: string | undefined;
  NetworkFunctionGroupName?: string | undefined;
  PolicyVersionId: number;
  ExactCidrMatches?: string[] | undefined;
  LongestPrefixMatches?: string[] | undefined;
  SubnetOfMatches?: string[] | undefined;
  SupernetOfMatches?: string[] | undefined;
  PrefixListIds?: string[] | undefined;
  States?: RouteState[] | undefined;
  Types?: RouteType[] | undefined;
  DestinationFilters?: { [key: string]: string[] | undefined } | undefined;
  DryRunChangeStates?: DryRunChangeState[] | undefined;
  IsOverlappingRoute?: boolean | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ListCoreNetworkDryRunRoutesResponse {
  NetworkRoutes?: NetworkRoute[] | undefined;
  NextToken?: string | undefined;
}
export interface ListCoreNetworkPolicyVersionsRequest {
  CoreNetworkId: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface CoreNetworkPolicyVersion {
  CoreNetworkId?: string | undefined;
  PolicyVersionId?: number | undefined;
  Alias?: CoreNetworkPolicyAlias | undefined;
  Description?: string | undefined;
  CreatedAt?: Date | undefined;
  ChangeSetState?: ChangeSetState | undefined;
}
export type CoreNetworkPolicyVersionList = CoreNetworkPolicyVersion[];
export interface ListCoreNetworkPolicyVersionsResponse {
  CoreNetworkPolicyVersions?: CoreNetworkPolicyVersion[] | undefined;
  NextToken?: string | undefined;
}
export interface ListCoreNetworkPrefixListAssociationsRequest {
  CoreNetworkId: string;
  PrefixListArn?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface PrefixListAssociation {
  CoreNetworkId?: string | undefined;
  PrefixListArn?: string | undefined;
  PrefixListAlias?: string | undefined;
}
export type PrefixListAssociationList = PrefixListAssociation[];
export interface ListCoreNetworkPrefixListAssociationsResponse {
  PrefixListAssociations?: PrefixListAssociation[] | undefined;
  NextToken?: string | undefined;
}
export interface ListCoreNetworkRoutingInformationRequest {
  CoreNetworkId: string;
  SegmentName: string;
  EdgeLocation: string;
  NextHopFilters?: { [key: string]: string[] | undefined } | undefined;
  ExactPrefixMatches?: string[] | undefined;
  LongestPrefixMatches?: string[] | undefined;
  SubnetOfMatches?: string[] | undefined;
  SupernetOfMatches?: string[] | undefined;
  LocalPreferenceMatches?: string[] | undefined;
  ExactAsPathMatches?: string[] | undefined;
  MedMatches?: string[] | undefined;
  CommunityMatches?: string[] | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface RoutingInformationNextHop {
  IpAddress?: string | undefined;
  CoreNetworkAttachmentId?: string | undefined;
  ResourceId?: string | undefined;
  ResourceType?: string | undefined;
  SegmentName?: string | undefined;
  EdgeLocation?: string | undefined;
}
export interface CoreNetworkRoutingInformation {
  Prefix?: string | undefined;
  NextHop?: RoutingInformationNextHop | undefined;
  LocalPreference?: string | undefined;
  Med?: string | undefined;
  AsPath?: string[] | undefined;
  Communities?: string[] | undefined;
}
export type CoreNetworkRoutingInformationList = CoreNetworkRoutingInformation[];
export interface ListCoreNetworkRoutingInformationResponse {
  CoreNetworkRoutingInformation?: CoreNetworkRoutingInformation[] | undefined;
  NextToken?: string | undefined;
}
export interface ListCoreNetworksRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface CoreNetworkSummary {
  CoreNetworkId?: string | undefined;
  CoreNetworkArn?: string | undefined;
  GlobalNetworkId?: string | undefined;
  OwnerAccountId?: string | undefined;
  State?: CoreNetworkState | undefined;
  Description?: string | undefined;
  Tags?: Tag[] | undefined;
}
export type CoreNetworkSummaryList = CoreNetworkSummary[];
export interface ListCoreNetworksResponse {
  CoreNetworks?: CoreNetworkSummary[] | undefined;
  NextToken?: string | undefined;
}
export type PrincipalList = string[];
export interface ListNetworkScopePrincipalsRequest {
  NetworkScopeId: string;
  Principals?: string[] | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface NetworkScopePrincipal {
  NetworkScopeId: string;
  Principal: string;
  PrincipalRegions: string[];
  State: NetworkScopePrincipalState;
  StateReason?: NetworkScopePrincipalStateReason | undefined;
}
export type NetworkScopePrincipalList = NetworkScopePrincipal[];
export interface ListNetworkScopePrincipalsResponse {
  NetworkScopePrincipals: NetworkScopePrincipal[];
  NextToken?: string | undefined;
}
export interface ListNetworkScopesRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface NetworkScopeSummary {
  NetworkScopeId: string;
  NetworkScopeArn: string;
  Name: string;
  AccessMode: NetworkScopeAccessMode;
  State: NetworkScopeState;
  StateReason?: NetworkScopeStateReason | undefined;
  CreatedAt: Date;
}
export type NetworkScopeSummaryList = NetworkScopeSummary[];
export interface ListNetworkScopesResponse {
  NetworkScopes: NetworkScopeSummary[];
  NextToken?: string | undefined;
}
export interface ListOrganizationServiceAccessStatusRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type OrganizationId = string;
export type OrganizationAwsServiceAccessStatus = string;
export type SLRDeploymentStatus = string;
export type AccountId = string;
export interface AccountStatus {
  AccountId?: string | undefined;
  SLRDeploymentStatus?: string | undefined;
}
export type AccountStatusList = AccountStatus[];
export interface OrganizationStatus {
  OrganizationId?: string | undefined;
  OrganizationAwsServiceAccessStatus?: string | undefined;
  SLRDeploymentStatus?: string | undefined;
  AccountStatusList?: AccountStatus[] | undefined;
}
export interface ListOrganizationServiceAccessStatusResponse {
  OrganizationStatus?: OrganizationStatus | undefined;
  NextToken?: string | undefined;
}
export interface ListPeeringsRequest {
  CoreNetworkId?: string | undefined;
  PeeringType?: PeeringType | undefined;
  EdgeLocation?: string | undefined;
  State?: PeeringState | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type PeeringList = Peering[];
export interface ListPeeringsResponse {
  Peerings?: Peering[] | undefined;
  NextToken?: string | undefined;
}
export interface ListSseConnectsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type SseConnectList = SseConnect[];
export interface ListSseConnectsResponse {
  SseConnects: SseConnect[];
  NextToken?: string | undefined;
}
export interface ListSseConnectTransitGatewayAttachmentsRequest {
  SseConnectId?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type SseConnectTransitGatewayAttachmentList = SseConnectTransitGatewayAttachment[];
export interface ListSseConnectTransitGatewayAttachmentsResponse {
  SseConnectTransitGatewayAttachments: SseConnectTransitGatewayAttachment[];
  NextToken?: string | undefined;
}
export interface ListSSERegionsRequest {
  SseVendor: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ListSSERegionsResponse {
  Regions: string[];
  NextToken?: string | undefined;
}
export interface ListTagsForResourceRequest {
  ResourceArn: string;
}
export interface ListTagsForResourceResponse {
  TagList?: Tag[] | undefined;
}
export interface PutAttachmentRoutingPolicyLabelRequest {
  CoreNetworkId: string;
  AttachmentId: string;
  RoutingPolicyLabel: string;
  ClientToken?: string | undefined;
}
export interface PutAttachmentRoutingPolicyLabelResponse {
  CoreNetworkId?: string | undefined;
  AttachmentId?: string | undefined;
  RoutingPolicyLabel?: string | undefined;
}
export interface PutCoreNetworkPolicyRequest {
  CoreNetworkId: string;
  PolicyDocument: string;
  Description?: string | undefined;
  LatestVersionId?: number | undefined;
  ClientToken?: string | undefined;
}
export interface PutCoreNetworkPolicyResponse {
  CoreNetworkPolicy?: CoreNetworkPolicy | undefined;
}
export interface PutResourcePolicyRequest {
  PolicyDocument: string;
  ResourceArn: string;
}
export interface PutResourcePolicyResponse {}
export interface RegisterTransitGatewayRequest {
  GlobalNetworkId: string;
  TransitGatewayArn: string;
}
export interface RegisterTransitGatewayResponse {
  TransitGatewayRegistration?: TransitGatewayRegistration | undefined;
}
export interface RejectAttachmentRequest {
  AttachmentId: string;
}
export interface RejectAttachmentResponse {
  Attachment?: Attachment | undefined;
}
export interface RemoveAttachmentRoutingPolicyLabelRequest {
  CoreNetworkId: string;
  AttachmentId: string;
}
export interface RemoveAttachmentRoutingPolicyLabelResponse {
  CoreNetworkId?: string | undefined;
  AttachmentId?: string | undefined;
  RoutingPolicyLabel?: string | undefined;
}
export interface RestoreCoreNetworkPolicyVersionRequest {
  CoreNetworkId: string;
  PolicyVersionId: number;
}
export interface RestoreCoreNetworkPolicyVersionResponse {
  CoreNetworkPolicy?: CoreNetworkPolicy | undefined;
}
export interface StartCoreNetworkPolicyDryRunRequest {
  CoreNetworkId: string;
  PolicyVersionId: number;
  ClientToken?: string | undefined;
}
export interface StartCoreNetworkPolicyDryRunResponse {
  CoreNetworkId?: string | undefined;
  PolicyVersionId?: number | undefined;
  DryRunState?: DryRunState | undefined;
}
export type Action = string;
export interface StartOrganizationServiceAccessUpdateRequest {
  Action: string;
}
export interface StartOrganizationServiceAccessUpdateResponse {
  OrganizationStatus?: OrganizationStatus | undefined;
}
export interface RouteAnalysisEndpointOptionsSpecification {
  TransitGatewayAttachmentArn?: string | undefined;
  IpAddress?: string | undefined;
}
export interface StartRouteAnalysisRequest {
  GlobalNetworkId: string;
  Source: RouteAnalysisEndpointOptionsSpecification;
  Destination: RouteAnalysisEndpointOptionsSpecification;
  IncludeReturnPath?: boolean | undefined;
  UseMiddleboxes?: boolean | undefined;
}
export interface StartRouteAnalysisResponse {
  RouteAnalysis?: RouteAnalysis | undefined;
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
export interface UpdateAttachmentNatConfigurationRequest {
  AttachmentId: string;
  NatGatewaySupport?: NatGatewaySupportValue | undefined;
  NatSystemRouteSupport?: boolean | undefined;
  NatGatewayRules?: NatRuleRequest[] | undefined;
  ClientToken?: string | undefined;
}
export interface UpdateAttachmentNatConfigurationResponse {
  AttachmentId?: string | undefined;
  NatGatewaySupport?: NatGatewaySupportState | undefined;
  NatSystemRouteSupport?: boolean | undefined;
  NatGatewayRules?: NatRule[] | undefined;
}
export interface UpdateConnectionRequest {
  GlobalNetworkId: string;
  ConnectionId: string;
  LinkId?: string | undefined;
  ConnectedLinkId?: string | undefined;
  Description?: string | undefined;
}
export interface UpdateConnectionResponse {
  Connection?: Connection | undefined;
}
export interface UpdateContextStoreRequest {
  ContextStoreId: string;
  Description?: string | undefined;
}
export interface UpdateContextStoreResponse {
  ContextStore?: ContextStore | undefined;
}
export interface UpdateCoreNetworkRequest {
  CoreNetworkId: string;
  Description?: string | undefined;
}
export interface UpdateCoreNetworkResponse {
  CoreNetwork?: CoreNetwork | undefined;
}
export interface UpdateDeviceRequest {
  GlobalNetworkId: string;
  DeviceId: string;
  AWSLocation?: AWSLocation | undefined;
  Description?: string | undefined;
  Type?: string | undefined;
  Vendor?: string | undefined;
  Model?: string | undefined;
  SerialNumber?: string | undefined;
  Location?: Location | undefined;
  SiteId?: string | undefined;
}
export interface UpdateDeviceResponse {
  Device?: Device | undefined;
}
export interface UpdateDirectConnectGatewayAttachmentRequest {
  AttachmentId: string;
  EdgeLocations?: string[] | undefined;
}
export interface UpdateDirectConnectGatewayAttachmentResponse {
  DirectConnectGatewayAttachment?: DirectConnectGatewayAttachment | undefined;
}
export interface UpdateGlobalNetworkRequest {
  GlobalNetworkId: string;
  Description?: string | undefined;
}
export interface UpdateGlobalNetworkResponse {
  GlobalNetwork?: GlobalNetwork | undefined;
}
export interface UpdateLinkRequest {
  GlobalNetworkId: string;
  LinkId: string;
  Description?: string | undefined;
  Type?: string | undefined;
  Bandwidth?: Bandwidth | undefined;
  Provider?: string | undefined;
}
export interface UpdateLinkResponse {
  Link?: Link | undefined;
}
export interface UpdateNetworkResourceMetadataRequest {
  GlobalNetworkId: string;
  ResourceArn: string;
  Metadata: { [key: string]: string | undefined };
}
export interface UpdateNetworkResourceMetadataResponse {
  ResourceArn?: string | undefined;
  Metadata?: { [key: string]: string | undefined } | undefined;
}
export interface UpdateNetworkScopeRequest {
  NetworkScopeId: string;
  Name?: string | undefined;
  NetworkScopeRegions?: string[] | undefined;
}
export interface UpdateNetworkScopeResponse {
  NetworkScope: NetworkScope;
}
export interface UpdateSiteRequest {
  GlobalNetworkId: string;
  SiteId: string;
  Description?: string | undefined;
  Location?: Location | undefined;
}
export interface UpdateSiteResponse {
  Site?: Site | undefined;
}
export interface UpdateSseConnectRequest {
  SseConnectId: string;
  SseRegions?: string[] | undefined;
  Description?: string | undefined;
  DryRun?: boolean | undefined;
}
export interface UpdateSseConnectResponse {
  SseConnect?: SseConnect | undefined;
}
export interface UpdateVpcAttachmentRequest {
  AttachmentId: string;
  AddSubnetArns?: string[] | undefined;
  RemoveSubnetArns?: string[] | undefined;
  Options?: VpcOptions | undefined;
}
export interface UpdateVpcAttachmentResponse {
  VpcAttachment?: VpcAttachment | undefined;
}
export type ErrorReasonCode =
  | "SCOPE_OWNER_NOT_ORGANIZATION_MEMBER"
  | "SCOPE_OWNER_NOT_NETWORK_MANAGER_DELEGATED_ADMINISTRATOR"
  | "NETWORK_MANAGER_SERVICE_ACCESS_NOT_ENABLED"
  | "NETWORK_SECURITY_ANALYSIS_SERVICE_ACCESS_NOT_ENABLED"
  | "NETWORK_SECURITY_ANALYSIS_POLICY_TYPE_NOT_ENABLED"
  | "NETWORK_SECURITY_ANALYSIS_POLICY_MANAGEMENT_NOT_DELEGATED"
  | "NOT_IN_OWNER_ORGANIZATION"
  | "NETWORK_MANAGER_SERVICE_LINKED_ROLE_NOT_ASSUMABLE"
  | (string & {});
export type RetryAfterSeconds = number;
export type ExceptionContextKey = string;
export type ExceptionContextValue = string;
export type ExceptionContextMap = { [key: string]: string | undefined };
export type ValidationExceptionReason =
  | "UnknownOperation"
  | "CannotParse"
  | "FieldValidationFailed"
  | "Other"
  | (string & {});
export interface ValidationExceptionField {
  Name: string;
  Message: string;
}
export type ValidationExceptionFieldList = ValidationExceptionField[];
export type AcceptAttachmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Accepts a core network attachment request.
 *
 * Once the attachment request is accepted by a core network owner, the attachment is
 * created and connected to a core network.
 */
export const acceptAttachment: API.OperationMethod<
  AcceptAttachmentRequest & RegionInput,
  AcceptAttachmentResponse,
  AcceptAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2816, __c176, 0) as any as S.Schema<AcceptAttachmentRequest>,
  output: __S(2896, __c181, 0) as any as S.Schema<AcceptAttachmentResponse>,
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
  operationName: "AcceptAttachment",
  telemetry: TELEMETRY,
  span: "AcceptAttachment",
}));

export type AssociateConnectPeerError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Associates a core network Connect peer with a device and optionally, with a link.
 *
 * If you specify a link, it must be associated with the specified device. You can only
 * associate core network Connect peers that have been created on a core network Connect
 * attachment on a core network.
 */
export const associateConnectPeer: API.OperationMethod<
  AssociateConnectPeerRequest & RegionInput,
  AssociateConnectPeerResponse,
  AssociateConnectPeerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<AssociateConnectPeerRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<AssociateConnectPeerResponse>,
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
  operationName: "AssociateConnectPeer",
  telemetry: TELEMETRY,
  span: "AssociateConnectPeer",
}));

export type AssociateContextStoreError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Associates a transit gateway with a context store. The transit gateway must be registered with the global network of the context store, and can't be associated with more than one context store. The context store must be in the `AVAILABLE` state.
 *
 * The association is in the `ASSOCIATING` state when it's created, and changes to `ASSOCIATED` when it's complete.
 */
export const associateContextStore: API.OperationMethod<
  AssociateContextStoreRequest & RegionInput,
  AssociateContextStoreResponse,
  AssociateContextStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(208, __c13, 0) as any as S.Schema<AssociateContextStoreRequest>,
  output: __S(224, __c14, 0) as any as S.Schema<AssociateContextStoreResponse>,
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
  operationName: "AssociateContextStore",
  telemetry: TELEMETRY,
  span: "AssociateContextStore",
}));

export type AssociateCustomerGatewayError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Associates a customer gateway with a device and optionally, with a link. If you
 * specify a link, it must be associated with the specified device.
 *
 * You can only associate customer gateways that are connected to a VPN attachment on a
 * transit gateway or core network registered in your global network. When you register a
 * transit gateway or core network, customer gateways that are connected to the transit
 * gateway are automatically included in the global network. To list customer gateways
 * that are connected to a transit gateway, use the DescribeVpnConnections EC2 API and filter by
 * `transit-gateway-id`.
 *
 * You cannot associate a customer gateway with more than one device and link.
 */
export const associateCustomerGateway: API.OperationMethod<
  AssociateCustomerGatewayRequest & RegionInput,
  AssociateCustomerGatewayResponse,
  AssociateCustomerGatewayError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c28, 0) as any as S.Schema<AssociateCustomerGatewayRequest>,
  output: __S(464, __c29, 0) as any as S.Schema<AssociateCustomerGatewayResponse>,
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
  operationName: "AssociateCustomerGateway",
  telemetry: TELEMETRY,
  span: "AssociateCustomerGateway",
}));

export type AssociateLinkError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Associates a link to a device. A device can be associated to multiple links and a link can be associated to multiple devices. The device and link must be in the same global network and the same site.
 */
export const associateLink: API.OperationMethod<
  AssociateLinkRequest & RegionInput,
  AssociateLinkResponse,
  AssociateLinkError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(656, __c41, 0) as any as S.Schema<AssociateLinkRequest>,
  output: __S(672, __c42, 0) as any as S.Schema<AssociateLinkResponse>,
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
  operationName: "AssociateLink",
  telemetry: TELEMETRY,
  span: "AssociateLink",
}));

export type AssociateNetworkScopePrincipalError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Associates an AWS account with a network scope as a principal. The network scope must be in the `AVAILABLE` state, and the account can't already be a principal of the network scope in any state. To associate a principal again, disassociate it and wait until `ListNetworkScopePrincipals` no longer returns it. The principal is returned in a transitional state. To track it, call `ListNetworkScopePrincipals`. An association becomes `ASSOCIATED` or `FAILED`. A disassociated principal is removed and is no longer returned.
 */
export const associateNetworkScopePrincipal: API.OperationMethod<
  AssociateNetworkScopePrincipalRequest & RegionInput,
  AssociateNetworkScopePrincipalResponse,
  AssociateNetworkScopePrincipalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(864, __c54, 0) as any as S.Schema<AssociateNetworkScopePrincipalRequest>,
  output: __S(880, __c55, 0) as any as S.Schema<AssociateNetworkScopePrincipalResponse>,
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
  operationName: "AssociateNetworkScopePrincipal",
  telemetry: TELEMETRY,
  span: "AssociateNetworkScopePrincipal",
}));

export type AssociateTransitGatewayConnectPeerError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Associates a transit gateway Connect peer with a device, and optionally, with a link. If you
 * specify a link, it must be associated with the specified device.
 *
 * You can only associate transit gateway Connect peers that have been created on a
 * transit gateway that's registered in your global network.
 *
 * You cannot associate a transit gateway Connect peer with more than one device and link.
 */
export const associateTransitGatewayConnectPeer: API.OperationMethod<
  AssociateTransitGatewayConnectPeerRequest & RegionInput,
  AssociateTransitGatewayConnectPeerResponse,
  AssociateTransitGatewayConnectPeerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(928, __c58, 0) as any as S.Schema<AssociateTransitGatewayConnectPeerRequest>,
  output: __S(944, __c59, 0) as any as S.Schema<AssociateTransitGatewayConnectPeerResponse>,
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
  operationName: "AssociateTransitGatewayConnectPeer",
  telemetry: TELEMETRY,
  span: "AssociateTransitGatewayConnectPeer",
}));

export type CreateConnectAttachmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a core network Connect attachment from a specified core network attachment.
 *
 * A core network Connect attachment is a GRE-based tunnel attachment that you can use to
 * establish a connection between a core network and an appliance. A core network Connect
 * attachment uses an existing VPC attachment as the underlying transport mechanism.
 */
export const createConnectAttachment: API.OperationMethod<
  CreateConnectAttachmentRequest & RegionInput,
  CreateConnectAttachmentResponse,
  CreateConnectAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(976, __c61, 0) as any as S.Schema<CreateConnectAttachmentRequest>,
  output: __S(1010, __c63, 2) as any as S.Schema<CreateConnectAttachmentResponse>,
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
  operationName: "CreateConnectAttachment",
  telemetry: TELEMETRY,
  span: "CreateConnectAttachment",
}));

export type CreateConnectionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a connection between two devices. The devices can be a physical or virtual appliance that connects to a third-party appliance in a VPC, or a physical appliance that connects to another physical appliance in an on-premises network.
 */
export const createConnection: API.OperationMethod<
  CreateConnectionRequest & RegionInput,
  CreateConnectionResponse,
  CreateConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1024, __c64, 0) as any as S.Schema<CreateConnectionRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<CreateConnectionResponse>,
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
  operationName: "CreateConnection",
  telemetry: TELEMETRY,
  span: "CreateConnection",
}));

export type CreateConnectPeerError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a core network Connect peer for a specified core network connect attachment between a core network and an appliance.
 * The peer address and transit gateway address must be the same IP address family (IPv4 or IPv6).
 */
export const createConnectPeer: API.OperationMethod<
  CreateConnectPeerRequest & RegionInput,
  CreateConnectPeerResponse,
  CreateConnectPeerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1073, __c67, 1) as any as S.Schema<CreateConnectPeerRequest>,
  output: __S(1092, __c68, 4) as any as S.Schema<CreateConnectPeerResponse>,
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
  operationName: "CreateConnectPeer",
  telemetry: TELEMETRY,
  span: "CreateConnectPeer",
}));

export type CreateContextStoreError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a context store in a global network. A context store maintains context entries, such as security groups, subnets, and attachments, for the resources connected to the transit gateways that you associate with it.
 *
 * The context store is in the `PENDING` state when it's created, and changes to `AVAILABLE` when it's ready to use.
 */
export const createContextStore: API.OperationMethod<
  CreateContextStoreRequest & RegionInput,
  CreateContextStoreResponse,
  CreateContextStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1104, __c69, 0) as any as S.Schema<CreateContextStoreRequest>,
  output: __S(1136, __c71, 0) as any as S.Schema<CreateContextStoreResponse>,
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
  operationName: "CreateContextStore",
  telemetry: TELEMETRY,
  span: "CreateContextStore",
}));

export type CreateCoreNetworkError =
  | AccessDeniedException
  | ConflictException
  | CoreNetworkPolicyException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a core network as part of your global network, and optionally, with a core network policy.
 */
export const createCoreNetwork: API.OperationMethod<
  CreateCoreNetworkRequest & RegionInput,
  CreateCoreNetworkResponse,
  CreateCoreNetworkError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1168, __c73, 0) as any as S.Schema<CreateCoreNetworkRequest>,
  output: __S(1192, __c74, 8) as any as S.Schema<CreateCoreNetworkResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    CoreNetworkPolicyException,
    InternalServerException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateCoreNetwork",
  telemetry: TELEMETRY,
  span: "CreateCoreNetwork",
}));

export type CreateCoreNetworkPrefixListAssociationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an association between a core network and a prefix list for routing control.
 */
export const createCoreNetworkPrefixListAssociation: API.OperationMethod<
  CreateCoreNetworkPrefixListAssociationRequest & RegionInput,
  CreateCoreNetworkPrefixListAssociationResponse,
  CreateCoreNetworkPrefixListAssociationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1200, __c75, 0) as any as S.Schema<CreateCoreNetworkPrefixListAssociationRequest>,
  output: __S(1216, __c76, 0) as any as S.Schema<CreateCoreNetworkPrefixListAssociationResponse>,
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
  operationName: "CreateCoreNetworkPrefixListAssociation",
  telemetry: TELEMETRY,
  span: "CreateCoreNetworkPrefixListAssociation",
}));

export type CreateDeviceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new device in a global network. If you specify both a site ID and a
 * location, the location of the site is used for visualization in the Network Manager console.
 */
export const createDevice: API.OperationMethod<
  CreateDeviceRequest & RegionInput,
  CreateDeviceResponse,
  CreateDeviceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1232, __c77, 0) as any as S.Schema<CreateDeviceRequest>,
  output: __S(1264, __c79, 0) as any as S.Schema<CreateDeviceResponse>,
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
  operationName: "CreateDevice",
  telemetry: TELEMETRY,
  span: "CreateDevice",
}));

export type CreateDirectConnectGatewayAttachmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an Amazon Web Services Direct Connect gateway attachment
 */
export const createDirectConnectGatewayAttachment: API.OperationMethod<
  CreateDirectConnectGatewayAttachmentRequest & RegionInput,
  CreateDirectConnectGatewayAttachmentResponse,
  CreateDirectConnectGatewayAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1296, __c81, 0) as any as S.Schema<CreateDirectConnectGatewayAttachmentRequest>,
  output: __S(1313, __c82, 1) as any as S.Schema<CreateDirectConnectGatewayAttachmentResponse>,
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
  operationName: "CreateDirectConnectGatewayAttachment",
  telemetry: TELEMETRY,
  span: "CreateDirectConnectGatewayAttachment",
}));

export type CreateGlobalNetworkError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new, empty global network.
 */
export const createGlobalNetwork: API.OperationMethod<
  CreateGlobalNetworkRequest & RegionInput,
  CreateGlobalNetworkResponse,
  CreateGlobalNetworkError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1328, __c83, 0) as any as S.Schema<CreateGlobalNetworkRequest>,
  output: __S(1344, __c84, 0) as any as S.Schema<CreateGlobalNetworkResponse>,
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
  operationName: "CreateGlobalNetwork",
  telemetry: TELEMETRY,
  span: "CreateGlobalNetwork",
}));

export type CreateLinkError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new link for a specified site.
 */
export const createLink: API.OperationMethod<
  CreateLinkRequest & RegionInput,
  CreateLinkResponse,
  CreateLinkError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1376, __c86, 0) as any as S.Schema<CreateLinkRequest>,
  output: __S(1392, __c87, 0) as any as S.Schema<CreateLinkResponse>,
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
  operationName: "CreateLink",
  telemetry: TELEMETRY,
  span: "CreateLink",
}));

export type CreateNetworkScopeError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a network scope for AWS Ops Agent for networking. A network scope defines the AWS accounts and Regions that AWS Ops Agent for networking analyzes.
 *
 * The network scope starts in the `PENDING` state and moves to `AVAILABLE` when it's ready, or to `FAILED` if a prerequisite is missing. To associate accounts with it, call `AssociateNetworkScopePrincipal`.
 */
export const createNetworkScope: API.OperationMethod<
  CreateNetworkScopeRequest & RegionInput,
  CreateNetworkScopeResponse,
  CreateNetworkScopeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1424, __c89, 0) as any as S.Schema<CreateNetworkScopeRequest>,
  output: __S(1441, __c90, 1) as any as S.Schema<CreateNetworkScopeResponse>,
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
  operationName: "CreateNetworkScope",
  telemetry: TELEMETRY,
  span: "CreateNetworkScope",
}));

export type CreateSiteError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new site in a global network.
 */
export const createSite: API.OperationMethod<
  CreateSiteRequest & RegionInput,
  CreateSiteResponse,
  CreateSiteError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1456, __c91, 0) as any as S.Schema<CreateSiteRequest>,
  output: __S(1472, __c92, 0) as any as S.Schema<CreateSiteResponse>,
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
  operationName: "CreateSite",
  telemetry: TELEMETRY,
  span: "CreateSite",
}));

export type CreateSiteToSiteVpnAttachmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an Amazon Web Services site-to-site VPN attachment on an edge location of a core network.
 */
export const createSiteToSiteVpnAttachment: API.OperationMethod<
  CreateSiteToSiteVpnAttachmentRequest & RegionInput,
  CreateSiteToSiteVpnAttachmentResponse,
  CreateSiteToSiteVpnAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1504, __c94, 0) as any as S.Schema<CreateSiteToSiteVpnAttachmentRequest>,
  output: __S(1521, __c95, 1) as any as S.Schema<CreateSiteToSiteVpnAttachmentResponse>,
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
  operationName: "CreateSiteToSiteVpnAttachment",
  telemetry: TELEMETRY,
  span: "CreateSiteToSiteVpnAttachment",
}));

export type CreateSseConnectError =
  | AccessDeniedException
  | ConflictException
  | DryRunOperation
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an Amazon VPC SSE connect (SSE connect). An SSE connect sends traffic from your Amazon Web Services Transit Gateway or Amazon Web Services Cloud WAN network through a third-party Security Service Edge (SSE) provider for inspection, policy enforcement, and internet egress.
 *
 * You can create one SSE connect for each SSE provider in your account. The SSE provider must be available in each Amazon Web Services Region that you specify. To find these Regions, use ListSSERegions.
 */
export const createSseConnect: API.OperationMethod<
  CreateSseConnectRequest & RegionInput,
  CreateSseConnectResponse,
  CreateSseConnectError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1536, __c96, 0) as any as S.Schema<CreateSseConnectRequest>,
  output: __S(1568, __c98, 0) as any as S.Schema<CreateSseConnectResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DryRunOperation,
    InternalServerException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateSseConnect",
  telemetry: TELEMETRY,
  span: "CreateSseConnect",
}));

export type CreateSseConnectAttachmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an attachment between an SSE connect and a Cloud WAN core network. A core network uses a single attachment to an SSE connect for all Regions, so you don't specify an edge location. The SSE connect must be in the `AVAILABLE` state.
 *
 * The attachment propagates default routes (`0.0.0.0/0` and `::/0`) toward your core network. To send traffic to the SSE provider, place the attachment in a network function group and use a `send-to` segment action in your core network policy.
 */
export const createSseConnectAttachment: API.OperationMethod<
  CreateSseConnectAttachmentRequest & RegionInput,
  CreateSseConnectAttachmentResponse,
  CreateSseConnectAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1584, __c99, 0) as any as S.Schema<CreateSseConnectAttachmentRequest>,
  output: __S(1601, __c100, 1) as any as S.Schema<CreateSseConnectAttachmentResponse>,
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
  operationName: "CreateSseConnectAttachment",
  telemetry: TELEMETRY,
  span: "CreateSseConnectAttachment",
}));

export type CreateSseConnectTransitGatewayAttachmentError =
  | AccessDeniedException
  | ConflictException
  | DryRunOperation
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an attachment between an SSE connect and a transit gateway. The attachment is in the Region of the transit gateway, which doesn't need to be one of the Regions of the SSE connect. The SSE connect must be in the `AVAILABLE` state.
 *
 * If another account owns the transit gateway, the attachment is in the `PENDING_ATTACHMENT_ACCEPTANCE` state until the transit gateway owner accepts it. You can't change the transit gateway of an attachment.
 */
export const createSseConnectTransitGatewayAttachment: API.OperationMethod<
  CreateSseConnectTransitGatewayAttachmentRequest & RegionInput,
  CreateSseConnectTransitGatewayAttachmentResponse,
  CreateSseConnectTransitGatewayAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1616, __c101, 0) as any as S.Schema<CreateSseConnectTransitGatewayAttachmentRequest>,
  output: __S(1632, __c102, 0) as any as S.Schema<CreateSseConnectTransitGatewayAttachmentResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DryRunOperation,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateSseConnectTransitGatewayAttachment",
  telemetry: TELEMETRY,
  span: "CreateSseConnectTransitGatewayAttachment",
}));

export type CreateTransitGatewayPeeringError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a transit gateway peering connection.
 */
export const createTransitGatewayPeering: API.OperationMethod<
  CreateTransitGatewayPeeringRequest & RegionInput,
  CreateTransitGatewayPeeringResponse,
  CreateTransitGatewayPeeringError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1664, __c104, 0) as any as S.Schema<CreateTransitGatewayPeeringRequest>,
  output: __S(1697, __c106, 1) as any as S.Schema<CreateTransitGatewayPeeringResponse>,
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
  operationName: "CreateTransitGatewayPeering",
  telemetry: TELEMETRY,
  span: "CreateTransitGatewayPeering",
}));

export type CreateTransitGatewayRouteTableAttachmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a transit gateway route table attachment.
 */
export const createTransitGatewayRouteTableAttachment: API.OperationMethod<
  CreateTransitGatewayRouteTableAttachmentRequest & RegionInput,
  CreateTransitGatewayRouteTableAttachmentResponse,
  CreateTransitGatewayRouteTableAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1712, __c107, 0) as any as S.Schema<CreateTransitGatewayRouteTableAttachmentRequest>,
  output: __S(1729, __c108, 1) as any as S.Schema<CreateTransitGatewayRouteTableAttachmentResponse>,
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
  operationName: "CreateTransitGatewayRouteTableAttachment",
  telemetry: TELEMETRY,
  span: "CreateTransitGatewayRouteTableAttachment",
}));

export type CreateVpcAttachmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a VPC attachment on an edge location of a core network.
 */
export const createVpcAttachment: API.OperationMethod<
  CreateVpcAttachmentRequest & RegionInput,
  CreateVpcAttachmentResponse,
  CreateVpcAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1744, __c109, 0) as any as S.Schema<CreateVpcAttachmentRequest>,
  output: __S(1762, __c110, 2) as any as S.Schema<CreateVpcAttachmentResponse>,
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
  operationName: "CreateVpcAttachment",
  telemetry: TELEMETRY,
  span: "CreateVpcAttachment",
}));

export type DeleteAttachmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an attachment. Supports all attachment types.
 */
export const deleteAttachment: API.OperationMethod<
  DeleteAttachmentRequest & RegionInput,
  DeleteAttachmentResponse,
  DeleteAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1776, __c111, 0) as any as S.Schema<DeleteAttachmentRequest>,
  output: __S(2896, __c181, 0) as any as S.Schema<DeleteAttachmentResponse>,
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
  operationName: "DeleteAttachment",
  telemetry: TELEMETRY,
  span: "DeleteAttachment",
}));

export type DeleteConnectionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the specified connection in your global network.
 */
export const deleteConnection: API.OperationMethod<
  DeleteConnectionRequest & RegionInput,
  DeleteConnectionResponse,
  DeleteConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1792, __c112, 0) as any as S.Schema<DeleteConnectionRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DeleteConnectionResponse>,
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
  operationName: "DeleteConnection",
  telemetry: TELEMETRY,
  span: "DeleteConnection",
}));

export type DeleteConnectPeerError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a Connect peer.
 */
export const deleteConnectPeer: API.OperationMethod<
  DeleteConnectPeerRequest & RegionInput,
  DeleteConnectPeerResponse,
  DeleteConnectPeerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1808, __c113, 0) as any as S.Schema<DeleteConnectPeerRequest>,
  output: __S(1092, __c68, 4) as any as S.Schema<DeleteConnectPeerResponse>,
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
  operationName: "DeleteConnectPeer",
  telemetry: TELEMETRY,
  span: "DeleteConnectPeer",
}));

export type DeleteContextStoreError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a context store. The context store must be in the `AVAILABLE` state. You must disassociate all transit gateways from the context store before you can delete it.
 */
export const deleteContextStore: API.OperationMethod<
  DeleteContextStoreRequest & RegionInput,
  DeleteContextStoreResponse,
  DeleteContextStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1824, __c114, 0) as any as S.Schema<DeleteContextStoreRequest>,
  output: __S(1136, __c71, 0) as any as S.Schema<DeleteContextStoreResponse>,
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
  operationName: "DeleteContextStore",
  telemetry: TELEMETRY,
  span: "DeleteContextStore",
}));

export type DeleteCoreNetworkError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a core network along with all core network policies. This can only be done if there are no attachments on a core network.
 */
export const deleteCoreNetwork: API.OperationMethod<
  DeleteCoreNetworkRequest & RegionInput,
  DeleteCoreNetworkResponse,
  DeleteCoreNetworkError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1840, __c115, 0) as any as S.Schema<DeleteCoreNetworkRequest>,
  output: __S(1192, __c74, 8) as any as S.Schema<DeleteCoreNetworkResponse>,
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
  operationName: "DeleteCoreNetwork",
  telemetry: TELEMETRY,
  span: "DeleteCoreNetwork",
}));

export type DeleteCoreNetworkPolicyVersionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a policy version from a core network. You can't delete the current LIVE policy.
 */
export const deleteCoreNetworkPolicyVersion: API.OperationMethod<
  DeleteCoreNetworkPolicyVersionRequest & RegionInput,
  DeleteCoreNetworkPolicyVersionResponse,
  DeleteCoreNetworkPolicyVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1856, __c116, 0) as any as S.Schema<DeleteCoreNetworkPolicyVersionRequest>,
  output: __S(1873, __c117, 1) as any as S.Schema<DeleteCoreNetworkPolicyVersionResponse>,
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
  operationName: "DeleteCoreNetworkPolicyVersion",
  telemetry: TELEMETRY,
  span: "DeleteCoreNetworkPolicyVersion",
}));

export type DeleteCoreNetworkPrefixListAssociationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an association between a core network and a prefix list.
 */
export const deleteCoreNetworkPrefixListAssociation: API.OperationMethod<
  DeleteCoreNetworkPrefixListAssociationRequest & RegionInput,
  DeleteCoreNetworkPrefixListAssociationResponse,
  DeleteCoreNetworkPrefixListAssociationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1888, __c118, 0) as any as S.Schema<DeleteCoreNetworkPrefixListAssociationRequest>,
  output: __S(1889, __c118, 1) as any as S.Schema<DeleteCoreNetworkPrefixListAssociationResponse>,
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
  operationName: "DeleteCoreNetworkPrefixListAssociation",
  telemetry: TELEMETRY,
  span: "DeleteCoreNetworkPrefixListAssociation",
}));

export type DeleteDeviceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an existing device. You must first disassociate the device from any links and
 * customer gateways.
 */
export const deleteDevice: API.OperationMethod<
  DeleteDeviceRequest & RegionInput,
  DeleteDeviceResponse,
  DeleteDeviceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1904, __c119, 0) as any as S.Schema<DeleteDeviceRequest>,
  output: __S(1264, __c79, 0) as any as S.Schema<DeleteDeviceResponse>,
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
  operationName: "DeleteDevice",
  telemetry: TELEMETRY,
  span: "DeleteDevice",
}));

export type DeleteGlobalNetworkError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an existing global network. You must first delete all global network objects
 * (devices, links, and sites), deregister all transit gateways, and delete any core networks.
 */
export const deleteGlobalNetwork: API.OperationMethod<
  DeleteGlobalNetworkRequest & RegionInput,
  DeleteGlobalNetworkResponse,
  DeleteGlobalNetworkError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1920, __c120, 0) as any as S.Schema<DeleteGlobalNetworkRequest>,
  output: __S(1344, __c84, 0) as any as S.Schema<DeleteGlobalNetworkResponse>,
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
  operationName: "DeleteGlobalNetwork",
  telemetry: TELEMETRY,
  span: "DeleteGlobalNetwork",
}));

export type DeleteLinkError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an existing link. You must first disassociate the link from any devices and
 * customer gateways.
 */
export const deleteLink: API.OperationMethod<
  DeleteLinkRequest & RegionInput,
  DeleteLinkResponse,
  DeleteLinkError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1936, __c121, 0) as any as S.Schema<DeleteLinkRequest>,
  output: __S(1392, __c87, 0) as any as S.Schema<DeleteLinkResponse>,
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
  operationName: "DeleteLink",
  telemetry: TELEMETRY,
  span: "DeleteLink",
}));

export type DeleteNetworkScopeError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a network scope. You can delete a network scope that is in the `AVAILABLE`, `UPDATING`, or `FAILED` state. The response returns the network scope in the `DELETING` state. `GetNetworkScope` and `ListNetworkScopes` return the network scope while it's being deleted and for 2 hours after it's deleted. This operation is idempotent: if the network scope is already `DELETING`, or it became `DELETED` less than 2 hours ago, the operation returns it unchanged. After that, the operation returns `ResourceNotFoundException`.
 */
export const deleteNetworkScope: API.OperationMethod<
  DeleteNetworkScopeRequest & RegionInput,
  DeleteNetworkScopeResponse,
  DeleteNetworkScopeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1952, __c122, 0) as any as S.Schema<DeleteNetworkScopeRequest>,
  output: __S(1441, __c90, 1) as any as S.Schema<DeleteNetworkScopeResponse>,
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
  operationName: "DeleteNetworkScope",
  telemetry: TELEMETRY,
  span: "DeleteNetworkScope",
}));

export type DeletePeeringError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an existing peering connection.
 */
export const deletePeering: API.OperationMethod<
  DeletePeeringRequest & RegionInput,
  DeletePeeringResponse,
  DeletePeeringError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1968, __c123, 0) as any as S.Schema<DeletePeeringRequest>,
  output: __S(1969, __c123, 1) as any as S.Schema<DeletePeeringResponse>,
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
  operationName: "DeletePeering",
  telemetry: TELEMETRY,
  span: "DeletePeering",
}));

export type DeleteResourcePolicyError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a resource policy for the specified resource. This revokes the access of the principals specified in the resource policy.
 */
export const deleteResourcePolicy: API.OperationMethod<
  DeleteResourcePolicyRequest & RegionInput,
  DeleteResourcePolicyResponse,
  DeleteResourcePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1984, __c124, 0) as any as S.Schema<DeleteResourcePolicyRequest>,
  output: __S(2000, __c125, 0) as any as S.Schema<DeleteResourcePolicyResponse>,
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
  operationName: "DeleteResourcePolicy",
  telemetry: TELEMETRY,
  span: "DeleteResourcePolicy",
}));

export type DeleteSiteError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an existing site. The site cannot be associated with any device or link.
 */
export const deleteSite: API.OperationMethod<
  DeleteSiteRequest & RegionInput,
  DeleteSiteResponse,
  DeleteSiteError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2016, __c126, 0) as any as S.Schema<DeleteSiteRequest>,
  output: __S(1472, __c92, 0) as any as S.Schema<DeleteSiteResponse>,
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
  operationName: "DeleteSite",
  telemetry: TELEMETRY,
  span: "DeleteSite",
}));

export type DeleteSseConnectError =
  | AccessDeniedException
  | ConflictException
  | DryRunOperation
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an SSE connect. You must delete all attachments of the SSE connect before you delete it. Deleting an SSE connect doesn't cancel your subscription with the SSE provider.
 */
export const deleteSseConnect: API.OperationMethod<
  DeleteSseConnectRequest & RegionInput,
  DeleteSseConnectResponse,
  DeleteSseConnectError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2032, __c127, 0) as any as S.Schema<DeleteSseConnectRequest>,
  output: __S(1568, __c98, 0) as any as S.Schema<DeleteSseConnectResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DryRunOperation,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteSseConnect",
  telemetry: TELEMETRY,
  span: "DeleteSseConnect",
}));

export type DeleteSseConnectTransitGatewayAttachmentError =
  | AccessDeniedException
  | ConflictException
  | DryRunOperation
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an SSE connect transit gateway attachment. Before you delete the attachment, update the transit gateway route tables that direct traffic to it.
 */
export const deleteSseConnectTransitGatewayAttachment: API.OperationMethod<
  DeleteSseConnectTransitGatewayAttachmentRequest & RegionInput,
  DeleteSseConnectTransitGatewayAttachmentResponse,
  DeleteSseConnectTransitGatewayAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2064, __c129, 0) as any as S.Schema<DeleteSseConnectTransitGatewayAttachmentRequest>,
  output: __S(1632, __c102, 0) as any as S.Schema<DeleteSseConnectTransitGatewayAttachmentResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DryRunOperation,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteSseConnectTransitGatewayAttachment",
  telemetry: TELEMETRY,
  span: "DeleteSseConnectTransitGatewayAttachment",
}));

export type DeregisterTransitGatewayError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deregisters a transit gateway from your global network. This action does not delete
 * your transit gateway, or modify any of its attachments. This action removes any customer gateway associations.
 */
export const deregisterTransitGateway: API.OperationMethod<
  DeregisterTransitGatewayRequest & RegionInput,
  DeregisterTransitGatewayResponse,
  DeregisterTransitGatewayError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2080, __c130, 0) as any as S.Schema<DeregisterTransitGatewayRequest>,
  output: __S(2096, __c131, 0) as any as S.Schema<DeregisterTransitGatewayResponse>,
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
  operationName: "DeregisterTransitGateway",
  telemetry: TELEMETRY,
  span: "DeregisterTransitGateway",
}));

export type DescribeGlobalNetworksError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Describes one or more global networks. By default, all global networks are
 * described. To describe the objects in your global network, you must use the appropriate
 * `Get*` action. For example, to list the transit gateways in your global
 * network, use GetTransitGatewayRegistrations.
 */
export const describeGlobalNetworks: API.PaginatedOperationMethod<
  DescribeGlobalNetworksRequest & RegionInput,
  DescribeGlobalNetworksResponse,
  DescribeGlobalNetworksError,
  Credentials | HttpClient.HttpClient,
  GlobalNetwork
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2128, __c133, 0) as any as S.Schema<DescribeGlobalNetworksRequest>,
  output: __S(2130, __c133, 2) as any as S.Schema<DescribeGlobalNetworksResponse>,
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
  operationName: "DescribeGlobalNetworks",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "GlobalNetworks",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeGlobalNetworks",
})) as any;

export type DisassociateConnectPeerError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Disassociates a core network Connect peer from a device and a link.
 */
export const disassociateConnectPeer: API.OperationMethod<
  DisassociateConnectPeerRequest & RegionInput,
  DisassociateConnectPeerResponse,
  DisassociateConnectPeerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2144, __c134, 0) as any as S.Schema<DisassociateConnectPeerRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DisassociateConnectPeerResponse>,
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
  operationName: "DisassociateConnectPeer",
  telemetry: TELEMETRY,
  span: "DisassociateConnectPeer",
}));

export type DisassociateContextStoreError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Disassociates a transit gateway from a context store. The association must be in the `ASSOCIATED` or `FAILED` state. The association stays in the `DISASSOCIATING` state until the disassociation completes.
 */
export const disassociateContextStore: API.OperationMethod<
  DisassociateContextStoreRequest & RegionInput,
  DisassociateContextStoreResponse,
  DisassociateContextStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2160, __c135, 0) as any as S.Schema<DisassociateContextStoreRequest>,
  output: __S(224, __c14, 0) as any as S.Schema<DisassociateContextStoreResponse>,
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
  operationName: "DisassociateContextStore",
  telemetry: TELEMETRY,
  span: "DisassociateContextStore",
}));

export type DisassociateCustomerGatewayError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Disassociates a customer gateway from a device and a link.
 */
export const disassociateCustomerGateway: API.OperationMethod<
  DisassociateCustomerGatewayRequest & RegionInput,
  DisassociateCustomerGatewayResponse,
  DisassociateCustomerGatewayError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2176, __c136, 0) as any as S.Schema<DisassociateCustomerGatewayRequest>,
  output: __S(464, __c29, 0) as any as S.Schema<DisassociateCustomerGatewayResponse>,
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
  operationName: "DisassociateCustomerGateway",
  telemetry: TELEMETRY,
  span: "DisassociateCustomerGateway",
}));

export type DisassociateLinkError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Disassociates an existing device from a link. You must first disassociate any customer
 * gateways that are associated with the link.
 */
export const disassociateLink: API.OperationMethod<
  DisassociateLinkRequest & RegionInput,
  DisassociateLinkResponse,
  DisassociateLinkError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2192, __c137, 0) as any as S.Schema<DisassociateLinkRequest>,
  output: __S(672, __c42, 0) as any as S.Schema<DisassociateLinkResponse>,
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
  operationName: "DisassociateLink",
  telemetry: TELEMETRY,
  span: "DisassociateLink",
}));

export type DisassociateNetworkScopePrincipalError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Disassociates a principal from a network scope. The network scope must be in the `AVAILABLE` state. This operation is idempotent: if the principal is already `DISASSOCIATING`, the operation returns it unchanged. When the removal is complete, the principal is deleted, and later requests return `ResourceNotFoundException`. The principal is returned in a transitional state. To track it, call `ListNetworkScopePrincipals`. An association becomes `ASSOCIATED` or `FAILED`. A disassociated principal is removed and is no longer returned.
 */
export const disassociateNetworkScopePrincipal: API.OperationMethod<
  DisassociateNetworkScopePrincipalRequest & RegionInput,
  DisassociateNetworkScopePrincipalResponse,
  DisassociateNetworkScopePrincipalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2208, __c138, 0) as any as S.Schema<DisassociateNetworkScopePrincipalRequest>,
  output: __S(2209, __c138, 1) as any as S.Schema<DisassociateNetworkScopePrincipalResponse>,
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
  operationName: "DisassociateNetworkScopePrincipal",
  telemetry: TELEMETRY,
  span: "DisassociateNetworkScopePrincipal",
}));

export type DisassociateTransitGatewayConnectPeerError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Disassociates a transit gateway Connect peer from a device and link.
 */
export const disassociateTransitGatewayConnectPeer: API.OperationMethod<
  DisassociateTransitGatewayConnectPeerRequest & RegionInput,
  DisassociateTransitGatewayConnectPeerResponse,
  DisassociateTransitGatewayConnectPeerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2224, __c139, 0) as any as S.Schema<DisassociateTransitGatewayConnectPeerRequest>,
  output: __S(944, __c59, 0) as any as S.Schema<DisassociateTransitGatewayConnectPeerResponse>,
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
  operationName: "DisassociateTransitGatewayConnectPeer",
  telemetry: TELEMETRY,
  span: "DisassociateTransitGatewayConnectPeer",
}));

export type ExecuteCoreNetworkChangeSetError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Executes a change set on your core network. Deploys changes globally based on the policy submitted..
 */
export const executeCoreNetworkChangeSet: API.OperationMethod<
  ExecuteCoreNetworkChangeSetRequest & RegionInput,
  ExecuteCoreNetworkChangeSetResponse,
  ExecuteCoreNetworkChangeSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2240, __c140, 0) as any as S.Schema<ExecuteCoreNetworkChangeSetRequest>,
  output: __S(2000, __c125, 0) as any as S.Schema<ExecuteCoreNetworkChangeSetResponse>,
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
  operationName: "ExecuteCoreNetworkChangeSet",
  telemetry: TELEMETRY,
  span: "ExecuteCoreNetworkChangeSet",
}));

export type GetConnectAttachmentError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about a core network Connect attachment.
 */
export const getConnectAttachment: API.OperationMethod<
  GetConnectAttachmentRequest & RegionInput,
  GetConnectAttachmentResponse,
  GetConnectAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2256, __c141, 0) as any as S.Schema<GetConnectAttachmentRequest>,
  output: __S(1010, __c63, 2) as any as S.Schema<GetConnectAttachmentResponse>,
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
  operationName: "GetConnectAttachment",
  telemetry: TELEMETRY,
  span: "GetConnectAttachment",
}));

export type GetConnectionsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets information about one or more of your connections in a global network.
 */
export const getConnections: API.PaginatedOperationMethod<
  GetConnectionsRequest & RegionInput,
  GetConnectionsResponse,
  GetConnectionsError,
  Credentials | HttpClient.HttpClient,
  Connection
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2272, __c142, 0) as any as S.Schema<GetConnectionsRequest>,
  output: __S(2274, __c142, 2) as any as S.Schema<GetConnectionsResponse>,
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
  operationName: "GetConnections",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Connections",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetConnections",
})) as any;

export type GetConnectPeerError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about a core network Connect peer.
 */
export const getConnectPeer: API.OperationMethod<
  GetConnectPeerRequest & RegionInput,
  GetConnectPeerResponse,
  GetConnectPeerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2288, __c143, 0) as any as S.Schema<GetConnectPeerRequest>,
  output: __S(1092, __c68, 4) as any as S.Schema<GetConnectPeerResponse>,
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
  operationName: "GetConnectPeer",
  telemetry: TELEMETRY,
  span: "GetConnectPeer",
}));

export type GetConnectPeerAssociationsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about a core network Connect peer associations.
 */
export const getConnectPeerAssociations: API.PaginatedOperationMethod<
  GetConnectPeerAssociationsRequest & RegionInput,
  GetConnectPeerAssociationsResponse,
  GetConnectPeerAssociationsError,
  Credentials | HttpClient.HttpClient,
  ConnectPeerAssociation
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2304, __c144, 0) as any as S.Schema<GetConnectPeerAssociationsRequest>,
  output: __S(2306, __c144, 2) as any as S.Schema<GetConnectPeerAssociationsResponse>,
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
  operationName: "GetConnectPeerAssociations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ConnectPeerAssociations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetConnectPeerAssociations",
})) as any;

export type GetContextStoreError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about a context store.
 */
export const getContextStore: API.OperationMethod<
  GetContextStoreRequest & RegionInput,
  GetContextStoreResponse,
  GetContextStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2320, __c145, 0) as any as S.Schema<GetContextStoreRequest>,
  output: __S(1136, __c71, 0) as any as S.Schema<GetContextStoreResponse>,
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
  operationName: "GetContextStore",
  telemetry: TELEMETRY,
  span: "GetContextStore",
}));

export type GetContextStoreAssociationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about the association between a context store and a transit gateway.
 */
export const getContextStoreAssociation: API.OperationMethod<
  GetContextStoreAssociationRequest & RegionInput,
  GetContextStoreAssociationResponse,
  GetContextStoreAssociationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2336, __c146, 0) as any as S.Schema<GetContextStoreAssociationRequest>,
  output: __S(224, __c14, 0) as any as S.Schema<GetContextStoreAssociationResponse>,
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
  operationName: "GetContextStoreAssociation",
  telemetry: TELEMETRY,
  span: "GetContextStoreAssociation",
}));

export type GetContextVersionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the current version of the context entries of a context store. The context store must be in the `AVAILABLE` state.
 */
export const getContextVersion: API.OperationMethod<
  GetContextVersionRequest & RegionInput,
  GetContextVersionResponse,
  GetContextVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2352, __c147, 0) as any as S.Schema<GetContextVersionRequest>,
  output: __S(2353, __c147, 1) as any as S.Schema<GetContextVersionResponse>,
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
  operationName: "GetContextVersion",
  telemetry: TELEMETRY,
  span: "GetContextVersion",
}));

export type GetCoreNetworkError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about the LIVE policy for a core network.
 */
export const getCoreNetwork: API.OperationMethod<
  GetCoreNetworkRequest & RegionInput,
  GetCoreNetworkResponse,
  GetCoreNetworkError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2368, __c148, 0) as any as S.Schema<GetCoreNetworkRequest>,
  output: __S(1192, __c74, 8) as any as S.Schema<GetCoreNetworkResponse>,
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
  operationName: "GetCoreNetwork",
  telemetry: TELEMETRY,
  span: "GetCoreNetwork",
}));

export type GetCoreNetworkChangeEventsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about a core network change event.
 */
export const getCoreNetworkChangeEvents: API.PaginatedOperationMethod<
  GetCoreNetworkChangeEventsRequest & RegionInput,
  GetCoreNetworkChangeEventsResponse,
  GetCoreNetworkChangeEventsError,
  Credentials | HttpClient.HttpClient,
  CoreNetworkChangeEvent
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2384, __c149, 0) as any as S.Schema<GetCoreNetworkChangeEventsRequest>,
  output: __S(2388, __c149, 4) as any as S.Schema<GetCoreNetworkChangeEventsResponse>,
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
  operationName: "GetCoreNetworkChangeEvents",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "CoreNetworkChangeEvents",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetCoreNetworkChangeEvents",
})) as any;

export type GetCoreNetworkChangeSetError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a change set between the LIVE core network policy and a submitted policy.
 */
export const getCoreNetworkChangeSet: API.PaginatedOperationMethod<
  GetCoreNetworkChangeSetRequest & RegionInput,
  GetCoreNetworkChangeSetResponse,
  GetCoreNetworkChangeSetError,
  Credentials | HttpClient.HttpClient,
  CoreNetworkChange
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2416, __c151, 0) as any as S.Schema<GetCoreNetworkChangeSetRequest>,
  output: __S(2430, __c151, 14) as any as S.Schema<GetCoreNetworkChangeSetResponse>,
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
  operationName: "GetCoreNetworkChangeSet",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "CoreNetworkChanges",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetCoreNetworkChangeSet",
})) as any;

export type GetCoreNetworkPolicyError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns details about a core network policy. You can get details about your current live policy or any previous policy version.
 */
export const getCoreNetworkPolicy: API.OperationMethod<
  GetCoreNetworkPolicyRequest & RegionInput,
  GetCoreNetworkPolicyResponse,
  GetCoreNetworkPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2432, __c152, 0) as any as S.Schema<GetCoreNetworkPolicyRequest>,
  output: __S(1873, __c117, 1) as any as S.Schema<GetCoreNetworkPolicyResponse>,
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
  operationName: "GetCoreNetworkPolicy",
  telemetry: TELEMETRY,
  span: "GetCoreNetworkPolicy",
}));

export type GetCustomerGatewayAssociationsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets the association information for customer gateways that are associated with
 * devices and links in your global network.
 */
export const getCustomerGatewayAssociations: API.PaginatedOperationMethod<
  GetCustomerGatewayAssociationsRequest & RegionInput,
  GetCustomerGatewayAssociationsResponse,
  GetCustomerGatewayAssociationsError,
  Credentials | HttpClient.HttpClient,
  CustomerGatewayAssociation
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2448, __c153, 0) as any as S.Schema<GetCustomerGatewayAssociationsRequest>,
  output: __S(2450, __c153, 2) as any as S.Schema<GetCustomerGatewayAssociationsResponse>,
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
  operationName: "GetCustomerGatewayAssociations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "CustomerGatewayAssociations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetCustomerGatewayAssociations",
})) as any;

export type GetDevicesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets information about one or more of your devices in a global network.
 */
export const getDevices: API.PaginatedOperationMethod<
  GetDevicesRequest & RegionInput,
  GetDevicesResponse,
  GetDevicesError,
  Credentials | HttpClient.HttpClient,
  Device
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2464, __c154, 0) as any as S.Schema<GetDevicesRequest>,
  output: __S(2466, __c154, 2) as any as S.Schema<GetDevicesResponse>,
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
  operationName: "GetDevices",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Devices",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetDevices",
})) as any;

export type GetDirectConnectGatewayAttachmentError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about a specific Amazon Web Services Direct Connect gateway attachment.
 */
export const getDirectConnectGatewayAttachment: API.OperationMethod<
  GetDirectConnectGatewayAttachmentRequest & RegionInput,
  GetDirectConnectGatewayAttachmentResponse,
  GetDirectConnectGatewayAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2480, __c155, 0) as any as S.Schema<GetDirectConnectGatewayAttachmentRequest>,
  output: __S(1313, __c82, 1) as any as S.Schema<GetDirectConnectGatewayAttachmentResponse>,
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
  operationName: "GetDirectConnectGatewayAttachment",
  telemetry: TELEMETRY,
  span: "GetDirectConnectGatewayAttachment",
}));

export type GetLinkAssociationsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets the link associations for a device or a link. Either the device ID or the link ID
 * must be specified.
 */
export const getLinkAssociations: API.PaginatedOperationMethod<
  GetLinkAssociationsRequest & RegionInput,
  GetLinkAssociationsResponse,
  GetLinkAssociationsError,
  Credentials | HttpClient.HttpClient,
  LinkAssociation
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2496, __c156, 0) as any as S.Schema<GetLinkAssociationsRequest>,
  output: __S(2498, __c156, 2) as any as S.Schema<GetLinkAssociationsResponse>,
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
  operationName: "GetLinkAssociations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "LinkAssociations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetLinkAssociations",
})) as any;

export type GetLinksError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets information about one or more links in a specified global network.
 *
 * If you specify the site ID, you cannot specify the type or provider in the same request. You can specify the type and provider in the same request.
 */
export const getLinks: API.PaginatedOperationMethod<
  GetLinksRequest & RegionInput,
  GetLinksResponse,
  GetLinksError,
  Credentials | HttpClient.HttpClient,
  Link
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2512, __c157, 0) as any as S.Schema<GetLinksRequest>,
  output: __S(2514, __c157, 2) as any as S.Schema<GetLinksResponse>,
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
  operationName: "GetLinks",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Links",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetLinks",
})) as any;

export type GetNetworkResourceCountsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets the count of network resources, by resource type, for the specified global network.
 */
export const getNetworkResourceCounts: API.PaginatedOperationMethod<
  GetNetworkResourceCountsRequest & RegionInput,
  GetNetworkResourceCountsResponse,
  GetNetworkResourceCountsError,
  Credentials | HttpClient.HttpClient,
  NetworkResourceCount
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2528, __c158, 0) as any as S.Schema<GetNetworkResourceCountsRequest>,
  output: __S(2531, __c158, 3) as any as S.Schema<GetNetworkResourceCountsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetNetworkResourceCounts",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "NetworkResourceCounts",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetNetworkResourceCounts",
})) as any;

export type GetNetworkResourceRelationshipsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets the network resource relationships for the specified global network.
 */
export const getNetworkResourceRelationships: API.PaginatedOperationMethod<
  GetNetworkResourceRelationshipsRequest & RegionInput,
  GetNetworkResourceRelationshipsResponse,
  GetNetworkResourceRelationshipsError,
  Credentials | HttpClient.HttpClient,
  Relationship
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2544, __c159, 0) as any as S.Schema<GetNetworkResourceRelationshipsRequest>,
  output: __S(2547, __c159, 3) as any as S.Schema<GetNetworkResourceRelationshipsResponse>,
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
  operationName: "GetNetworkResourceRelationships",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Relationships",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetNetworkResourceRelationships",
})) as any;

export type GetNetworkResourcesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Describes the network resources for the specified global network.
 *
 * The results include information from the corresponding Describe call for the resource, minus any sensitive information such as pre-shared keys.
 */
export const getNetworkResources: API.PaginatedOperationMethod<
  GetNetworkResourcesRequest & RegionInput,
  GetNetworkResourcesResponse,
  GetNetworkResourcesError,
  Credentials | HttpClient.HttpClient,
  NetworkResource
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2560, __c160, 0) as any as S.Schema<GetNetworkResourcesRequest>,
  output: __S(2563, __c160, 3) as any as S.Schema<GetNetworkResourcesResponse>,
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
  operationName: "GetNetworkResources",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "NetworkResources",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetNetworkResources",
})) as any;

export type GetNetworkRoutesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets the network routes of the specified global network.
 */
export const getNetworkRoutes: API.PaginatedOperationMethod<
  GetNetworkRoutesRequest & RegionInput,
  GetNetworkRoutesResponse,
  GetNetworkRoutesError,
  Credentials | HttpClient.HttpClient,
  NetworkRoute
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2579, __c161, 3) as any as S.Schema<GetNetworkRoutesRequest>,
  output: __S(2580, __c161, 4) as any as S.Schema<GetNetworkRoutesResponse>,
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
  operationName: "GetNetworkRoutes",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "NetworkRoutes",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetNetworkRoutes",
})) as any;

export type GetNetworkScopeError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about a network scope.
 */
export const getNetworkScope: API.OperationMethod<
  GetNetworkScopeRequest & RegionInput,
  GetNetworkScopeResponse,
  GetNetworkScopeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2640, __c165, 0) as any as S.Schema<GetNetworkScopeRequest>,
  output: __S(1441, __c90, 1) as any as S.Schema<GetNetworkScopeResponse>,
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
  operationName: "GetNetworkScope",
  telemetry: TELEMETRY,
  span: "GetNetworkScope",
}));

export type GetNetworkTelemetryError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets the network telemetry of the specified global network.
 */
export const getNetworkTelemetry: API.PaginatedOperationMethod<
  GetNetworkTelemetryRequest & RegionInput,
  GetNetworkTelemetryResponse,
  GetNetworkTelemetryError,
  Credentials | HttpClient.HttpClient,
  NetworkTelemetry
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2656, __c166, 0) as any as S.Schema<GetNetworkTelemetryRequest>,
  output: __S(2660, __c166, 4) as any as S.Schema<GetNetworkTelemetryResponse>,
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
  operationName: "GetNetworkTelemetry",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "NetworkTelemetry",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetNetworkTelemetry",
})) as any;

export type GetResourcePolicyError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about a resource policy.
 */
export const getResourcePolicy: API.OperationMethod<
  GetResourcePolicyRequest & RegionInput,
  GetResourcePolicyResponse,
  GetResourcePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2672, __c167, 0) as any as S.Schema<GetResourcePolicyRequest>,
  output: __S(2673, __c167, 1) as any as S.Schema<GetResourcePolicyResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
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

export type GetRouteAnalysisError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets information about the specified route analysis.
 */
export const getRouteAnalysis: API.OperationMethod<
  GetRouteAnalysisRequest & RegionInput,
  GetRouteAnalysisResponse,
  GetRouteAnalysisError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2688, __c168, 0) as any as S.Schema<GetRouteAnalysisRequest>,
  output: __S(2711, __c169, 7) as any as S.Schema<GetRouteAnalysisResponse>,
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
  operationName: "GetRouteAnalysis",
  telemetry: TELEMETRY,
  span: "GetRouteAnalysis",
}));

export type GetSitesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets information about one or more of your sites in a global network.
 */
export const getSites: API.PaginatedOperationMethod<
  GetSitesRequest & RegionInput,
  GetSitesResponse,
  GetSitesError,
  Credentials | HttpClient.HttpClient,
  Site
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2720, __c170, 0) as any as S.Schema<GetSitesRequest>,
  output: __S(2722, __c170, 2) as any as S.Schema<GetSitesResponse>,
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
  operationName: "GetSites",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Sites",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetSites",
})) as any;

export type GetSiteToSiteVpnAttachmentError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about a site-to-site VPN attachment.
 */
export const getSiteToSiteVpnAttachment: API.OperationMethod<
  GetSiteToSiteVpnAttachmentRequest & RegionInput,
  GetSiteToSiteVpnAttachmentResponse,
  GetSiteToSiteVpnAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2736, __c171, 0) as any as S.Schema<GetSiteToSiteVpnAttachmentRequest>,
  output: __S(1521, __c95, 1) as any as S.Schema<GetSiteToSiteVpnAttachmentResponse>,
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
  operationName: "GetSiteToSiteVpnAttachment",
  telemetry: TELEMETRY,
  span: "GetSiteToSiteVpnAttachment",
}));

export type GetSseConnectError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about an SSE connect, including its state, link status, Regions, and peer health.
 */
export const getSseConnect: API.OperationMethod<
  GetSseConnectRequest & RegionInput,
  GetSseConnectResponse,
  GetSseConnectError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2752, __c172, 0) as any as S.Schema<GetSseConnectRequest>,
  output: __S(1568, __c98, 0) as any as S.Schema<GetSseConnectResponse>,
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
  operationName: "GetSseConnect",
  telemetry: TELEMETRY,
  span: "GetSseConnect",
}));

export type GetSseConnectAttachmentError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about an attachment between an SSE connect and a Cloud WAN core network.
 */
export const getSseConnectAttachment: API.OperationMethod<
  GetSseConnectAttachmentRequest & RegionInput,
  GetSseConnectAttachmentResponse,
  GetSseConnectAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2768, __c173, 0) as any as S.Schema<GetSseConnectAttachmentRequest>,
  output: __S(1601, __c100, 1) as any as S.Schema<GetSseConnectAttachmentResponse>,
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
  operationName: "GetSseConnectAttachment",
  telemetry: TELEMETRY,
  span: "GetSseConnectAttachment",
}));

export type GetSseConnectRoutesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the routes of an SSE connect in a Region. You can filter the routes by destination CIDR block or by route destination. Results are paginated. Use the `NextToken` parameter to retrieve additional results.
 */
export const getSseConnectRoutes: API.PaginatedOperationMethod<
  GetSseConnectRoutesRequest & RegionInput,
  GetSseConnectRoutesResponse,
  GetSseConnectRoutesError,
  Credentials | HttpClient.HttpClient,
  SseConnectRoute
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2784, __c174, 0) as any as S.Schema<GetSseConnectRoutesRequest>,
  output: __S(2792, __c174, 8) as any as S.Schema<GetSseConnectRoutesResponse>,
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
  operationName: "GetSseConnectRoutes",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Routes",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetSseConnectRoutes",
})) as any;

export type GetSseConnectTransitGatewayAttachmentError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about an SSE connect transit gateway attachment, including the ID of the underlying transit gateway attachment.
 */
export const getSseConnectTransitGatewayAttachment: API.OperationMethod<
  GetSseConnectTransitGatewayAttachmentRequest & RegionInput,
  GetSseConnectTransitGatewayAttachmentResponse,
  GetSseConnectTransitGatewayAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2800, __c175, 0) as any as S.Schema<GetSseConnectTransitGatewayAttachmentRequest>,
  output: __S(1632, __c102, 0) as any as S.Schema<GetSseConnectTransitGatewayAttachmentResponse>,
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
  operationName: "GetSseConnectTransitGatewayAttachment",
  telemetry: TELEMETRY,
  span: "GetSseConnectTransitGatewayAttachment",
}));

export type GetTransitGatewayConnectPeerAssociationsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets information about one or more of your transit gateway Connect peer associations in a global network.
 */
export const getTransitGatewayConnectPeerAssociations: API.PaginatedOperationMethod<
  GetTransitGatewayConnectPeerAssociationsRequest & RegionInput,
  GetTransitGatewayConnectPeerAssociationsResponse,
  GetTransitGatewayConnectPeerAssociationsError,
  Credentials | HttpClient.HttpClient,
  TransitGatewayConnectPeerAssociation
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2912, __c182, 0) as any as S.Schema<GetTransitGatewayConnectPeerAssociationsRequest>,
  output: __S(2914, __c182, 2) as any as S.Schema<GetTransitGatewayConnectPeerAssociationsResponse>,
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
  operationName: "GetTransitGatewayConnectPeerAssociations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "TransitGatewayConnectPeerAssociations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetTransitGatewayConnectPeerAssociations",
})) as any;

export type GetTransitGatewayPeeringError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about a transit gateway peer.
 */
export const getTransitGatewayPeering: API.OperationMethod<
  GetTransitGatewayPeeringRequest & RegionInput,
  GetTransitGatewayPeeringResponse,
  GetTransitGatewayPeeringError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2928, __c183, 0) as any as S.Schema<GetTransitGatewayPeeringRequest>,
  output: __S(1697, __c106, 1) as any as S.Schema<GetTransitGatewayPeeringResponse>,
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
  operationName: "GetTransitGatewayPeering",
  telemetry: TELEMETRY,
  span: "GetTransitGatewayPeering",
}));

export type GetTransitGatewayRegistrationsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets information about the transit gateway registrations in a specified
 * global network.
 */
export const getTransitGatewayRegistrations: API.PaginatedOperationMethod<
  GetTransitGatewayRegistrationsRequest & RegionInput,
  GetTransitGatewayRegistrationsResponse,
  GetTransitGatewayRegistrationsError,
  Credentials | HttpClient.HttpClient,
  TransitGatewayRegistration
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2944, __c184, 0) as any as S.Schema<GetTransitGatewayRegistrationsRequest>,
  output: __S(2946, __c184, 2) as any as S.Schema<GetTransitGatewayRegistrationsResponse>,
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
  operationName: "GetTransitGatewayRegistrations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "TransitGatewayRegistrations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetTransitGatewayRegistrations",
})) as any;

export type GetTransitGatewayRouteTableAttachmentError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about a transit gateway route table attachment.
 */
export const getTransitGatewayRouteTableAttachment: API.OperationMethod<
  GetTransitGatewayRouteTableAttachmentRequest & RegionInput,
  GetTransitGatewayRouteTableAttachmentResponse,
  GetTransitGatewayRouteTableAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2960, __c185, 0) as any as S.Schema<GetTransitGatewayRouteTableAttachmentRequest>,
  output: __S(1729, __c108, 1) as any as S.Schema<GetTransitGatewayRouteTableAttachmentResponse>,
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
  operationName: "GetTransitGatewayRouteTableAttachment",
  telemetry: TELEMETRY,
  span: "GetTransitGatewayRouteTableAttachment",
}));

export type GetVpcAttachmentError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about a VPC attachment.
 */
export const getVpcAttachment: API.OperationMethod<
  GetVpcAttachmentRequest & RegionInput,
  GetVpcAttachmentResponse,
  GetVpcAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2976, __c186, 0) as any as S.Schema<GetVpcAttachmentRequest>,
  output: __S(1762, __c110, 2) as any as S.Schema<GetVpcAttachmentResponse>,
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
  operationName: "GetVpcAttachment",
  telemetry: TELEMETRY,
  span: "GetVpcAttachment",
}));

export type ListAttachmentNatConfigurationsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the NAT configurations of core network attachments. You must specify either a core network ID or an attachment ID. Only the core network owner can list NAT configurations.
 */
export const listAttachmentNatConfigurations: API.PaginatedOperationMethod<
  ListAttachmentNatConfigurationsRequest & RegionInput,
  ListAttachmentNatConfigurationsResponse,
  ListAttachmentNatConfigurationsError,
  Credentials | HttpClient.HttpClient,
  AttachmentNatConfiguration
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2992, __c187, 0) as any as S.Schema<ListAttachmentNatConfigurationsRequest>,
  output: __S(2994, __c187, 2) as any as S.Schema<ListAttachmentNatConfigurationsResponse>,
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
  operationName: "ListAttachmentNatConfigurations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "AttachmentNatConfigurations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAttachmentNatConfigurations",
})) as any;

export type ListAttachmentRoutingPolicyAssociationsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the routing policy associations for attachments in a core network.
 */
export const listAttachmentRoutingPolicyAssociations: API.PaginatedOperationMethod<
  ListAttachmentRoutingPolicyAssociationsRequest & RegionInput,
  ListAttachmentRoutingPolicyAssociationsResponse,
  ListAttachmentRoutingPolicyAssociationsError,
  Credentials | HttpClient.HttpClient,
  AttachmentRoutingPolicyAssociationSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3024, __c189, 0) as any as S.Schema<ListAttachmentRoutingPolicyAssociationsRequest>,
  output: __S(3027, __c189, 3) as any as S.Schema<ListAttachmentRoutingPolicyAssociationsResponse>,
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
  operationName: "ListAttachmentRoutingPolicyAssociations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "AttachmentRoutingPolicyAssociations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAttachmentRoutingPolicyAssociations",
})) as any;

export type ListAttachmentsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of core network attachments.
 */
export const listAttachments: API.PaginatedOperationMethod<
  ListAttachmentsRequest & RegionInput,
  ListAttachmentsResponse,
  ListAttachmentsError,
  Credentials | HttpClient.HttpClient,
  Attachment
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3040, __c190, 0) as any as S.Schema<ListAttachmentsRequest>,
  output: __S(3042, __c190, 2) as any as S.Schema<ListAttachmentsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAttachments",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Attachments",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAttachments",
})) as any;

export type ListConnectPeersError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of core network Connect peers.
 */
export const listConnectPeers: API.PaginatedOperationMethod<
  ListConnectPeersRequest & RegionInput,
  ListConnectPeersResponse,
  ListConnectPeersError,
  Credentials | HttpClient.HttpClient,
  ConnectPeerSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3056, __c191, 0) as any as S.Schema<ListConnectPeersRequest>,
  output: __S(3059, __c191, 3) as any as S.Schema<ListConnectPeersResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListConnectPeers",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ConnectPeers",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListConnectPeers",
})) as any;

export type ListContextChangesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the context entries that were added to or removed from a context store after the specified version. The context store must be in the `AVAILABLE` state.
 */
export const listContextChanges: API.PaginatedOperationMethod<
  ListContextChangesRequest & RegionInput,
  ListContextChangesResponse,
  ListContextChangesError,
  Credentials | HttpClient.HttpClient,
  ContextChange
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3072, __c192, 0) as any as S.Schema<ListContextChangesRequest>,
  output: __S(3075, __c192, 3) as any as S.Schema<ListContextChangesResponse>,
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
  operationName: "ListContextChanges",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ContextChanges",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListContextChanges",
})) as any;

export type ListContextsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the context entries of a context store, and the version of the context entries. To get the context entries that were added or removed after this version, specify the returned `VersionId` in a `ListContextChanges` request. The context store must be in the `AVAILABLE` state.
 */
export const listContexts: API.PaginatedOperationMethod<
  ListContextsRequest & RegionInput,
  ListContextsResponse,
  ListContextsError,
  Credentials | HttpClient.HttpClient,
  ContextEntry
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(48, __c3, 0) as any as S.Schema<ListContextsRequest>,
  output: __S(50, __c3, 2) as any as S.Schema<ListContextsResponse>,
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
  operationName: "ListContexts",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Contexts",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListContexts",
})) as any;

export type ListContextStoreAssociationsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the transit gateway associations of a context store.
 */
export const listContextStoreAssociations: API.PaginatedOperationMethod<
  ListContextStoreAssociationsRequest & RegionInput,
  ListContextStoreAssociationsResponse,
  ListContextStoreAssociationsError,
  Credentials | HttpClient.HttpClient,
  ContextStoreAssociation
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(64, __c4, 0) as any as S.Schema<ListContextStoreAssociationsRequest>,
  output: __S(66, __c4, 2) as any as S.Schema<ListContextStoreAssociationsResponse>,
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
  operationName: "ListContextStoreAssociations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ContextStoreAssociations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListContextStoreAssociations",
})) as any;

export type ListContextStoresError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the context stores in your account. You can optionally return only the context stores in a specific global network.
 */
export const listContextStores: API.PaginatedOperationMethod<
  ListContextStoresRequest & RegionInput,
  ListContextStoresResponse,
  ListContextStoresError,
  Credentials | HttpClient.HttpClient,
  ContextStore
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(80, __c5, 0) as any as S.Schema<ListContextStoresRequest>,
  output: __S(82, __c5, 2) as any as S.Schema<ListContextStoresResponse>,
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
  operationName: "ListContextStores",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ContextStores",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListContextStores",
})) as any;

export type ListCoreNetworkDryRunRoutesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the routes that a core network policy version produces in a segment or network function group at an edge location. Each route shows how it changes compared to the current routes of the core network.
 *
 * Before you call this operation, use `StartCoreNetworkPolicyDryRun` to start a dry run of the policy version, and wait for the dry run to reach the `AVAILABLE` state.
 */
export const listCoreNetworkDryRunRoutes: API.PaginatedOperationMethod<
  ListCoreNetworkDryRunRoutesRequest & RegionInput,
  ListCoreNetworkDryRunRoutesResponse,
  ListCoreNetworkDryRunRoutesError,
  Credentials | HttpClient.HttpClient,
  NetworkRoute
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(96, __c6, 0) as any as S.Schema<ListCoreNetworkDryRunRoutesRequest>,
  output: __S(97, __c6, 1) as any as S.Schema<ListCoreNetworkDryRunRoutesResponse>,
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
  operationName: "ListCoreNetworkDryRunRoutes",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "NetworkRoutes",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCoreNetworkDryRunRoutes",
})) as any;

export type ListCoreNetworkPolicyVersionsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of core network policy versions.
 */
export const listCoreNetworkPolicyVersions: API.PaginatedOperationMethod<
  ListCoreNetworkPolicyVersionsRequest & RegionInput,
  ListCoreNetworkPolicyVersionsResponse,
  ListCoreNetworkPolicyVersionsError,
  Credentials | HttpClient.HttpClient,
  CoreNetworkPolicyVersion
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(112, __c7, 0) as any as S.Schema<ListCoreNetworkPolicyVersionsRequest>,
  output: __S(115, __c7, 3) as any as S.Schema<ListCoreNetworkPolicyVersionsResponse>,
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
  operationName: "ListCoreNetworkPolicyVersions",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "CoreNetworkPolicyVersions",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCoreNetworkPolicyVersions",
})) as any;

export type ListCoreNetworkPrefixListAssociationsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the prefix list associations for a core network.
 */
export const listCoreNetworkPrefixListAssociations: API.PaginatedOperationMethod<
  ListCoreNetworkPrefixListAssociationsRequest & RegionInput,
  ListCoreNetworkPrefixListAssociationsResponse,
  ListCoreNetworkPrefixListAssociationsError,
  Credentials | HttpClient.HttpClient,
  PrefixListAssociation
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(128, __c8, 0) as any as S.Schema<ListCoreNetworkPrefixListAssociationsRequest>,
  output: __S(130, __c8, 2) as any as S.Schema<ListCoreNetworkPrefixListAssociationsResponse>,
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
  operationName: "ListCoreNetworkPrefixListAssociations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "PrefixListAssociations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCoreNetworkPrefixListAssociations",
})) as any;

export type ListCoreNetworkRoutingInformationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists routing information for a core network, including routes and their attributes.
 */
export const listCoreNetworkRoutingInformation: API.PaginatedOperationMethod<
  ListCoreNetworkRoutingInformationRequest & RegionInput,
  ListCoreNetworkRoutingInformationResponse,
  ListCoreNetworkRoutingInformationError,
  Credentials | HttpClient.HttpClient,
  CoreNetworkRoutingInformation
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(144, __c9, 0) as any as S.Schema<ListCoreNetworkRoutingInformationRequest>,
  output: __S(148, __c9, 4) as any as S.Schema<ListCoreNetworkRoutingInformationResponse>,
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
  operationName: "ListCoreNetworkRoutingInformation",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "CoreNetworkRoutingInformation",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCoreNetworkRoutingInformation",
})) as any;

export type ListCoreNetworksError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of owned and shared core networks.
 */
export const listCoreNetworks: API.PaginatedOperationMethod<
  ListCoreNetworksRequest & RegionInput,
  ListCoreNetworksResponse,
  ListCoreNetworksError,
  Credentials | HttpClient.HttpClient,
  CoreNetworkSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(160, __c10, 0) as any as S.Schema<ListCoreNetworksRequest>,
  output: __S(163, __c10, 3) as any as S.Schema<ListCoreNetworksResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCoreNetworks",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "CoreNetworks",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCoreNetworks",
})) as any;

export type ListNetworkScopePrincipalsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the principals associated with a network scope. Results are paginated. To get the next page of results, use `NextToken`.
 */
export const listNetworkScopePrincipals: API.PaginatedOperationMethod<
  ListNetworkScopePrincipalsRequest & RegionInput,
  ListNetworkScopePrincipalsResponse,
  ListNetworkScopePrincipalsError,
  Credentials | HttpClient.HttpClient,
  NetworkScopePrincipal
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(176, __c11, 0) as any as S.Schema<ListNetworkScopePrincipalsRequest>,
  output: __S(178, __c11, 2) as any as S.Schema<ListNetworkScopePrincipalsResponse>,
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
  operationName: "ListNetworkScopePrincipals",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "NetworkScopePrincipals",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNetworkScopePrincipals",
})) as any;

export type ListNetworkScopesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the network scopes owned by your AWS account in the current Region. Results are paginated. To get the next page of results, use `NextToken`.
 */
export const listNetworkScopes: API.PaginatedOperationMethod<
  ListNetworkScopesRequest & RegionInput,
  ListNetworkScopesResponse,
  ListNetworkScopesError,
  Credentials | HttpClient.HttpClient,
  NetworkScopeSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(192, __c12, 0) as any as S.Schema<ListNetworkScopesRequest>,
  output: __S(195, __c12, 3) as any as S.Schema<ListNetworkScopesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListNetworkScopes",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "NetworkScopes",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNetworkScopes",
})) as any;

export type ListOrganizationServiceAccessStatusError = CommonErrors;
/**
 * Gets the status of the Service Linked Role (SLR) deployment for the accounts in a given Amazon Web Services Organization.
 */
export const listOrganizationServiceAccessStatus: API.OperationMethod<
  ListOrganizationServiceAccessStatusRequest & RegionInput,
  ListOrganizationServiceAccessStatusResponse,
  ListOrganizationServiceAccessStatusError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(256, __c16, 0) as any as S.Schema<ListOrganizationServiceAccessStatusRequest>,
  output: __S(257, __c16, 1) as any as S.Schema<ListOrganizationServiceAccessStatusResponse>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListOrganizationServiceAccessStatus",
  telemetry: TELEMETRY,
  span: "ListOrganizationServiceAccessStatus",
}));

export type ListPeeringsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the peerings for a core network.
 */
export const listPeerings: API.PaginatedOperationMethod<
  ListPeeringsRequest & RegionInput,
  ListPeeringsResponse,
  ListPeeringsError,
  Credentials | HttpClient.HttpClient,
  Peering
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(288, __c18, 0) as any as S.Schema<ListPeeringsRequest>,
  output: __S(290, __c18, 2) as any as S.Schema<ListPeeringsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPeerings",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Peerings",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPeerings",
})) as any;

export type ListSseConnectsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the SSE connects in your account. Results are paginated. Use the `NextToken` parameter to retrieve additional results.
 */
export const listSseConnects: API.PaginatedOperationMethod<
  ListSseConnectsRequest & RegionInput,
  ListSseConnectsResponse,
  ListSseConnectsError,
  Credentials | HttpClient.HttpClient,
  SseConnect
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(304, __c19, 0) as any as S.Schema<ListSseConnectsRequest>,
  output: __S(306, __c19, 2) as any as S.Schema<ListSseConnectsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSseConnects",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "SseConnects",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSseConnects",
})) as any;

export type ListSseConnectTransitGatewayAttachmentsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the SSE connect transit gateway attachments in your account. You can return only the attachments of a specific SSE connect. Results are paginated. Use the `NextToken` parameter to retrieve additional results.
 */
export const listSseConnectTransitGatewayAttachments: API.PaginatedOperationMethod<
  ListSseConnectTransitGatewayAttachmentsRequest & RegionInput,
  ListSseConnectTransitGatewayAttachmentsResponse,
  ListSseConnectTransitGatewayAttachmentsError,
  Credentials | HttpClient.HttpClient,
  SseConnectTransitGatewayAttachment
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(320, __c20, 0) as any as S.Schema<ListSseConnectTransitGatewayAttachmentsRequest>,
  output: __S(322, __c20, 2) as any as S.Schema<ListSseConnectTransitGatewayAttachmentsResponse>,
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
  operationName: "ListSseConnectTransitGatewayAttachments",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "SseConnectTransitGatewayAttachments",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSseConnectTransitGatewayAttachments",
})) as any;

export type ListSSERegionsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the Regions where an SSE provider is available. You can specify these Regions when you create or update an SSE connect. Results are paginated. Use the `NextToken` parameter to retrieve additional results.
 */
export const listSSERegions: API.PaginatedOperationMethod<
  ListSSERegionsRequest & RegionInput,
  ListSSERegionsResponse,
  ListSSERegionsError,
  Credentials | HttpClient.HttpClient,
  ExternalRegionCode
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(336, __c21, 0) as any as S.Schema<ListSSERegionsRequest>,
  output: __S(337, __c21, 1) as any as S.Schema<ListSSERegionsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSSERegions",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Regions",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSSERegions",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the tags for a specified resource.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c22, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(353, __c22, 1) as any as S.Schema<ListTagsForResourceResponse>,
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

export type PutAttachmentRoutingPolicyLabelError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Applies a routing policy label to an attachment for traffic routing decisions.
 */
export const putAttachmentRoutingPolicyLabel: API.OperationMethod<
  PutAttachmentRoutingPolicyLabelRequest & RegionInput,
  PutAttachmentRoutingPolicyLabelResponse,
  PutAttachmentRoutingPolicyLabelError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(368, __c23, 0) as any as S.Schema<PutAttachmentRoutingPolicyLabelRequest>,
  output: __S(384, __c24, 0) as any as S.Schema<PutAttachmentRoutingPolicyLabelResponse>,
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
  operationName: "PutAttachmentRoutingPolicyLabel",
  telemetry: TELEMETRY,
  span: "PutAttachmentRoutingPolicyLabel",
}));

export type PutCoreNetworkPolicyError =
  | AccessDeniedException
  | ConflictException
  | CoreNetworkPolicyException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new, immutable version of a core network policy. A subsequent change set is created showing the differences between the LIVE policy and the submitted policy.
 */
export const putCoreNetworkPolicy: API.OperationMethod<
  PutCoreNetworkPolicyRequest & RegionInput,
  PutCoreNetworkPolicyResponse,
  PutCoreNetworkPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(400, __c25, 0) as any as S.Schema<PutCoreNetworkPolicyRequest>,
  output: __S(1873, __c117, 1) as any as S.Schema<PutCoreNetworkPolicyResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    CoreNetworkPolicyException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutCoreNetworkPolicy",
  telemetry: TELEMETRY,
  span: "PutCoreNetworkPolicy",
}));

export type PutResourcePolicyError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates or updates a resource policy.
 */
export const putResourcePolicy: API.OperationMethod<
  PutResourcePolicyRequest & RegionInput,
  PutResourcePolicyResponse,
  PutResourcePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c26, 0) as any as S.Schema<PutResourcePolicyRequest>,
  output: __S(2000, __c125, 0) as any as S.Schema<PutResourcePolicyResponse>,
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
  operationName: "PutResourcePolicy",
  telemetry: TELEMETRY,
  span: "PutResourcePolicy",
}));

export type RegisterTransitGatewayError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Registers a transit gateway in your global network. Not all Regions support transit
 * gateways for global networks. For a list of the supported Regions, see Region Availability in the Amazon Web Services Transit Gateways for Global
 * Networks User Guide. The transit gateway can be in any of the supported
 * Amazon Web Services Regions, but it must be owned by the same Amazon Web Services account that owns the global
 * network. You cannot register a transit gateway in more than one global network.
 */
export const registerTransitGateway: API.OperationMethod<
  RegisterTransitGatewayRequest & RegionInput,
  RegisterTransitGatewayResponse,
  RegisterTransitGatewayError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(432, __c27, 0) as any as S.Schema<RegisterTransitGatewayRequest>,
  output: __S(2096, __c131, 0) as any as S.Schema<RegisterTransitGatewayResponse>,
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
  operationName: "RegisterTransitGateway",
  telemetry: TELEMETRY,
  span: "RegisterTransitGateway",
}));

export type RejectAttachmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Rejects a core network attachment request.
 */
export const rejectAttachment: API.OperationMethod<
  RejectAttachmentRequest & RegionInput,
  RejectAttachmentResponse,
  RejectAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(496, __c31, 0) as any as S.Schema<RejectAttachmentRequest>,
  output: __S(2896, __c181, 0) as any as S.Schema<RejectAttachmentResponse>,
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
  operationName: "RejectAttachment",
  telemetry: TELEMETRY,
  span: "RejectAttachment",
}));

export type RemoveAttachmentRoutingPolicyLabelError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes a routing policy label from an attachment.
 */
export const removeAttachmentRoutingPolicyLabel: API.OperationMethod<
  RemoveAttachmentRoutingPolicyLabelRequest & RegionInput,
  RemoveAttachmentRoutingPolicyLabelResponse,
  RemoveAttachmentRoutingPolicyLabelError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c32, 0) as any as S.Schema<RemoveAttachmentRoutingPolicyLabelRequest>,
  output: __S(384, __c24, 0) as any as S.Schema<RemoveAttachmentRoutingPolicyLabelResponse>,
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
  operationName: "RemoveAttachmentRoutingPolicyLabel",
  telemetry: TELEMETRY,
  span: "RemoveAttachmentRoutingPolicyLabel",
}));

export type RestoreCoreNetworkPolicyVersionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Restores a previous policy version as a new, immutable version of a core network policy. A subsequent change set is created showing the differences between the LIVE policy and restored policy.
 */
export const restoreCoreNetworkPolicyVersion: API.OperationMethod<
  RestoreCoreNetworkPolicyVersionRequest & RegionInput,
  RestoreCoreNetworkPolicyVersionResponse,
  RestoreCoreNetworkPolicyVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(528, __c33, 0) as any as S.Schema<RestoreCoreNetworkPolicyVersionRequest>,
  output: __S(1873, __c117, 1) as any as S.Schema<RestoreCoreNetworkPolicyVersionResponse>,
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
  operationName: "RestoreCoreNetworkPolicyVersion",
  telemetry: TELEMETRY,
  span: "RestoreCoreNetworkPolicyVersion",
}));

export type StartCoreNetworkPolicyDryRunError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts a dry run of a core network policy version. A dry run calculates the routes that the policy version produces, without applying the policy version to your core network. Use `ListCoreNetworkDryRunRoutes` to compare these routes to the current routes of your core network.
 *
 * The dry run is in the `PENDING` state when it starts, and changes to `AVAILABLE` when its results are ready. To check the state of a dry run, call `GetCoreNetworkPolicy` and check the `DryRunState` of the policy version.
 */
export const startCoreNetworkPolicyDryRun: API.OperationMethod<
  StartCoreNetworkPolicyDryRunRequest & RegionInput,
  StartCoreNetworkPolicyDryRunResponse,
  StartCoreNetworkPolicyDryRunError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c34, 0) as any as S.Schema<StartCoreNetworkPolicyDryRunRequest>,
  output: __S(545, __c34, 1) as any as S.Schema<StartCoreNetworkPolicyDryRunResponse>,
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
  operationName: "StartCoreNetworkPolicyDryRun",
  telemetry: TELEMETRY,
  span: "StartCoreNetworkPolicyDryRun",
}));

export type StartOrganizationServiceAccessUpdateError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Enables the Network Manager service for an Amazon Web Services Organization. This can only be called by a management account within the organization.
 */
export const startOrganizationServiceAccessUpdate: API.OperationMethod<
  StartOrganizationServiceAccessUpdateRequest & RegionInput,
  StartOrganizationServiceAccessUpdateResponse,
  StartOrganizationServiceAccessUpdateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(560, __c35, 0) as any as S.Schema<StartOrganizationServiceAccessUpdateRequest>,
  output: __S(561, __c35, 1) as any as S.Schema<StartOrganizationServiceAccessUpdateResponse>,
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
  operationName: "StartOrganizationServiceAccessUpdate",
  telemetry: TELEMETRY,
  span: "StartOrganizationServiceAccessUpdate",
}));

export type StartRouteAnalysisError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts analyzing the routing path between the specified source and destination. For more information,
 * see Route Analyzer.
 */
export const startRouteAnalysis: API.OperationMethod<
  StartRouteAnalysisRequest & RegionInput,
  StartRouteAnalysisResponse,
  StartRouteAnalysisError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(577, __c36, 1) as any as S.Schema<StartRouteAnalysisRequest>,
  output: __S(2711, __c169, 7) as any as S.Schema<StartRouteAnalysisResponse>,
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
  operationName: "StartRouteAnalysis",
  telemetry: TELEMETRY,
  span: "StartRouteAnalysis",
}));

export type TagResourceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Tags a specified resource.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(592, __c37, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(2000, __c125, 0) as any as S.Schema<TagResourceResponse>,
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
 * Removes tags from a specified resource.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c38, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(2000, __c125, 0) as any as S.Schema<UntagResourceResponse>,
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

export type UpdateAttachmentNatConfigurationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the NAT configuration of a core network attachment. You can enable or disable NAT gateway support, specify whether the core network installs system routes for the NAT CIDR blocks, and replace the NAT rules of the attachment. Specify at least one of `NatGatewaySupport`, `NatSystemRouteSupport`, or `NatGatewayRules`.
 *
 * Only the core network owner can update the NAT configuration of an attachment. The attachment must be in the `AVAILABLE`, `PENDING_ATTACHMENT_ACCEPTANCE`, or `PENDING_TAG_ACCEPTANCE` state. Changes are applied asynchronously, and the attachment is in the `UPDATING` state while they are applied. If the attachment is pending acceptance, the NAT configuration is stored and is applied after the attachment is accepted.
 */
export const updateAttachmentNatConfiguration: API.OperationMethod<
  UpdateAttachmentNatConfigurationRequest & RegionInput,
  UpdateAttachmentNatConfigurationResponse,
  UpdateAttachmentNatConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(624, __c39, 0) as any as S.Schema<UpdateAttachmentNatConfigurationRequest>,
  output: __S(3010, __c188, 2) as any as S.Schema<UpdateAttachmentNatConfigurationResponse>,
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
  operationName: "UpdateAttachmentNatConfiguration",
  telemetry: TELEMETRY,
  span: "UpdateAttachmentNatConfiguration",
}));

export type UpdateConnectionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the information for an existing connection. To remove information for any of the parameters,
 * specify an empty string.
 */
export const updateConnection: API.OperationMethod<
  UpdateConnectionRequest & RegionInput,
  UpdateConnectionResponse,
  UpdateConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(640, __c40, 0) as any as S.Schema<UpdateConnectionRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<UpdateConnectionResponse>,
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
  operationName: "UpdateConnection",
  telemetry: TELEMETRY,
  span: "UpdateConnection",
}));

export type UpdateContextStoreError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the description of a context store. The context store must be in the `AVAILABLE` state.
 */
export const updateContextStore: API.OperationMethod<
  UpdateContextStoreRequest & RegionInput,
  UpdateContextStoreResponse,
  UpdateContextStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(704, __c44, 0) as any as S.Schema<UpdateContextStoreRequest>,
  output: __S(1136, __c71, 0) as any as S.Schema<UpdateContextStoreResponse>,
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
  operationName: "UpdateContextStore",
  telemetry: TELEMETRY,
  span: "UpdateContextStore",
}));

export type UpdateCoreNetworkError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the description of a core network.
 */
export const updateCoreNetwork: API.OperationMethod<
  UpdateCoreNetworkRequest & RegionInput,
  UpdateCoreNetworkResponse,
  UpdateCoreNetworkError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(720, __c45, 0) as any as S.Schema<UpdateCoreNetworkRequest>,
  output: __S(1192, __c74, 8) as any as S.Schema<UpdateCoreNetworkResponse>,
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
  operationName: "UpdateCoreNetwork",
  telemetry: TELEMETRY,
  span: "UpdateCoreNetwork",
}));

export type UpdateDeviceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the details for an existing device. To remove information for any of the
 * parameters, specify an empty string.
 */
export const updateDevice: API.OperationMethod<
  UpdateDeviceRequest & RegionInput,
  UpdateDeviceResponse,
  UpdateDeviceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(736, __c46, 0) as any as S.Schema<UpdateDeviceRequest>,
  output: __S(1264, __c79, 0) as any as S.Schema<UpdateDeviceResponse>,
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
  operationName: "UpdateDevice",
  telemetry: TELEMETRY,
  span: "UpdateDevice",
}));

export type UpdateDirectConnectGatewayAttachmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the edge locations associated with an Amazon Web Services Direct Connect gateway attachment.
 */
export const updateDirectConnectGatewayAttachment: API.OperationMethod<
  UpdateDirectConnectGatewayAttachmentRequest & RegionInput,
  UpdateDirectConnectGatewayAttachmentResponse,
  UpdateDirectConnectGatewayAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(752, __c47, 0) as any as S.Schema<UpdateDirectConnectGatewayAttachmentRequest>,
  output: __S(1313, __c82, 1) as any as S.Schema<UpdateDirectConnectGatewayAttachmentResponse>,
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
  operationName: "UpdateDirectConnectGatewayAttachment",
  telemetry: TELEMETRY,
  span: "UpdateDirectConnectGatewayAttachment",
}));

export type UpdateGlobalNetworkError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing global network. To remove information for any of the parameters,
 * specify an empty string.
 */
export const updateGlobalNetwork: API.OperationMethod<
  UpdateGlobalNetworkRequest & RegionInput,
  UpdateGlobalNetworkResponse,
  UpdateGlobalNetworkError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(768, __c48, 0) as any as S.Schema<UpdateGlobalNetworkRequest>,
  output: __S(1344, __c84, 0) as any as S.Schema<UpdateGlobalNetworkResponse>,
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
  operationName: "UpdateGlobalNetwork",
  telemetry: TELEMETRY,
  span: "UpdateGlobalNetwork",
}));

export type UpdateLinkError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the details for an existing link. To remove information for any of the
 * parameters, specify an empty string.
 */
export const updateLink: API.OperationMethod<
  UpdateLinkRequest & RegionInput,
  UpdateLinkResponse,
  UpdateLinkError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(784, __c49, 0) as any as S.Schema<UpdateLinkRequest>,
  output: __S(1392, __c87, 0) as any as S.Schema<UpdateLinkResponse>,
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
  operationName: "UpdateLink",
  telemetry: TELEMETRY,
  span: "UpdateLink",
}));

export type UpdateNetworkResourceMetadataError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the resource metadata for the specified global network.
 */
export const updateNetworkResourceMetadata: API.OperationMethod<
  UpdateNetworkResourceMetadataRequest & RegionInput,
  UpdateNetworkResourceMetadataResponse,
  UpdateNetworkResourceMetadataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c50, 0) as any as S.Schema<UpdateNetworkResourceMetadataRequest>,
  output: __S(801, __c50, 1) as any as S.Schema<UpdateNetworkResourceMetadataResponse>,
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
  operationName: "UpdateNetworkResourceMetadata",
  telemetry: TELEMETRY,
  span: "UpdateNetworkResourceMetadata",
}));

export type UpdateNetworkScopeError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the name or the Regions of a network scope. You must specify at least one of `Name` or `NetworkScopeRegions`. The network scope must be in the `AVAILABLE` state. You can't change the access mode of a network scope.
 *
 * A change to the Regions takes effect asynchronously, and the network scope is in the `UPDATING` state until the change is complete. A change to the name only takes effect immediately.
 */
export const updateNetworkScope: API.OperationMethod<
  UpdateNetworkScopeRequest & RegionInput,
  UpdateNetworkScopeResponse,
  UpdateNetworkScopeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(816, __c51, 0) as any as S.Schema<UpdateNetworkScopeRequest>,
  output: __S(1441, __c90, 1) as any as S.Schema<UpdateNetworkScopeResponse>,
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
  operationName: "UpdateNetworkScope",
  telemetry: TELEMETRY,
  span: "UpdateNetworkScope",
}));

export type UpdateSiteError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the information for an existing site. To remove information for any of the
 * parameters, specify an empty string.
 */
export const updateSite: API.OperationMethod<
  UpdateSiteRequest & RegionInput,
  UpdateSiteResponse,
  UpdateSiteError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(832, __c52, 0) as any as S.Schema<UpdateSiteRequest>,
  output: __S(1472, __c92, 0) as any as S.Schema<UpdateSiteResponse>,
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
  operationName: "UpdateSite",
  telemetry: TELEMETRY,
  span: "UpdateSite",
}));

export type UpdateSseConnectError =
  | AccessDeniedException
  | ConflictException
  | DryRunOperation
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the description or the Regions of an SSE connect. Specify at least one of `Description` or `SseRegions`. You can't change the SSE provider. The SSE connect must be in the `AVAILABLE` state.
 *
 * You can't remove a Region while a core network is attached to the SSE connect in that Region. Update the core network attachment first.
 */
export const updateSseConnect: API.OperationMethod<
  UpdateSseConnectRequest & RegionInput,
  UpdateSseConnectResponse,
  UpdateSseConnectError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(848, __c53, 0) as any as S.Schema<UpdateSseConnectRequest>,
  output: __S(1568, __c98, 0) as any as S.Schema<UpdateSseConnectResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DryRunOperation,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateSseConnect",
  telemetry: TELEMETRY,
  span: "UpdateSseConnect",
}));

export type UpdateVpcAttachmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates a VPC attachment.
 */
export const updateVpcAttachment: API.OperationMethod<
  UpdateVpcAttachmentRequest & RegionInput,
  UpdateVpcAttachmentResponse,
  UpdateVpcAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(912, __c57, 0) as any as S.Schema<UpdateVpcAttachmentRequest>,
  output: __S(1762, __c110, 2) as any as S.Schema<UpdateVpcAttachmentResponse>,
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
  operationName: "UpdateVpcAttachment",
  telemetry: TELEMETRY,
  span: "UpdateVpcAttachment",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          ConnectPeerId: S.String,
          DeviceId: S.String,
          LinkId: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/global-networks/{GlobalNetworkId}/connect-peer-associations",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AssociateConnectPeerRequest" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ConnectPeerAssociation: S.optional(__S(32, __c2, 0)) }),
      ).annotate({ identifier: "AssociateConnectPeerResponse" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ConnectPeerId: S.optional(S.String),
          GlobalNetworkId: S.optional(S.String),
          DeviceId: S.optional(S.String),
          LinkId: S.optional(S.String),
          State: S.optional(S.String),
        }),
      ).annotate({ identifier: "ConnectPeerAssociation" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ContextStoreId: S.String.pipe(T.HttpLabel("ContextStoreId")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/context-stores/{ContextStoreId}/contexts" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListContextsRequest" });
    case 1:
      return S.Array(__S(3088, __c193, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Contexts: S.optional(__S(49, __c3, 1)),
          NextToken: S.optional(S.String),
          VersionId: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListContextsResponse" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ContextStoreId: S.String.pipe(T.HttpLabel("ContextStoreId")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/context-stores/{ContextStoreId}/associations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListContextStoreAssociationsRequest" });
    case 1:
      return S.Array(__S(240, __c15, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          ContextStoreAssociations: S.optional(__S(65, __c4, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListContextStoreAssociationsResponse" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.optional(S.String).pipe(T.HttpQuery("globalNetworkId")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/context-stores" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListContextStoresRequest" });
    case 1:
      return S.Array(__S(1120, __c70, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ ContextStores: S.optional(__S(81, __c5, 1)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListContextStoresResponse" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String.pipe(T.HttpLabel("CoreNetworkId")),
          EdgeLocation: S.String,
          SegmentName: S.optional(S.String),
          NetworkFunctionGroupName: S.optional(S.String),
          PolicyVersionId: S.Number,
          ExactCidrMatches: S.optional(__S(2832, __c177, 0)),
          LongestPrefixMatches: S.optional(__S(2832, __c177, 0)),
          SubnetOfMatches: S.optional(__S(2832, __c177, 0)),
          SupernetOfMatches: S.optional(__S(2832, __c177, 0)),
          PrefixListIds: S.optional(__S(2832, __c177, 0)),
          States: S.optional(__S(2592, __c162, 0)),
          Types: S.optional(__S(2592, __c162, 0)),
          DestinationFilters: S.optional(__S(2608, __c163, 0)),
          DryRunChangeStates: S.optional(__S(2592, __c162, 0)),
          IsOverlappingRoute: S.optional(S.Boolean),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/core-networks/{CoreNetworkId}/core-network-dry-run-routes",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListCoreNetworkDryRunRoutesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          NetworkRoutes: S.optional(__S(2596, __c162, 4)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListCoreNetworkDryRunRoutesResponse" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String.pipe(T.HttpLabel("CoreNetworkId")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/core-networks/{CoreNetworkId}/core-network-policy-versions",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListCoreNetworkPolicyVersionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.optional(S.String),
          PolicyVersionId: S.optional(S.Number),
          Alias: S.optional(S.String),
          Description: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ChangeSetState: S.optional(S.String),
        }),
      ).annotate({ identifier: "CoreNetworkPolicyVersion" });
    case 2:
      return S.Array(__S(113, __c7, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkPolicyVersions: S.optional(__S(114, __c7, 2)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListCoreNetworkPolicyVersionsResponse" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String.pipe(T.HttpLabel("CoreNetworkId")),
          PrefixListArn: S.optional(S.String).pipe(T.HttpQuery("prefixListArn")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/prefix-list/core-network/{CoreNetworkId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListCoreNetworkPrefixListAssociationsRequest" });
    case 1:
      return S.Array(__S(1216, __c76, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          PrefixListAssociations: S.optional(__S(129, __c8, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListCoreNetworkPrefixListAssociationsResponse" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String.pipe(T.HttpLabel("CoreNetworkId")),
          SegmentName: S.String,
          EdgeLocation: S.String,
          NextHopFilters: S.optional(__S(2608, __c163, 0)),
          ExactPrefixMatches: S.optional(__S(2832, __c177, 0)),
          LongestPrefixMatches: S.optional(__S(2832, __c177, 0)),
          SubnetOfMatches: S.optional(__S(2832, __c177, 0)),
          SupernetOfMatches: S.optional(__S(2832, __c177, 0)),
          LocalPreferenceMatches: S.optional(__S(2832, __c177, 0)),
          ExactAsPathMatches: S.optional(__S(2832, __c177, 0)),
          MedMatches: S.optional(__S(2832, __c177, 0)),
          CommunityMatches: S.optional(__S(2832, __c177, 0)),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/core-networks/{CoreNetworkId}/core-network-routing-information",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListCoreNetworkRoutingInformationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          IpAddress: S.optional(S.String),
          CoreNetworkAttachmentId: S.optional(S.String),
          ResourceId: S.optional(S.String),
          ResourceType: S.optional(S.String),
          SegmentName: S.optional(S.String),
          EdgeLocation: S.optional(S.String),
        }),
      ).annotate({ identifier: "RoutingInformationNextHop" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          Prefix: S.optional(S.String),
          NextHop: S.optional(__S(145, __c9, 1)),
          LocalPreference: S.optional(S.String),
          Med: S.optional(S.String),
          AsPath: S.optional(__S(2832, __c177, 0)),
          Communities: S.optional(__S(2832, __c177, 0)),
        }),
      ).annotate({ identifier: "CoreNetworkRoutingInformation" });
    case 3:
      return S.Array(__S(146, __c9, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkRoutingInformation: S.optional(__S(147, __c9, 3)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListCoreNetworkRoutingInformationResponse" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/core-networks" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListCoreNetworksRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.optional(S.String),
          CoreNetworkArn: S.optional(S.String),
          GlobalNetworkId: S.optional(S.String),
          OwnerAccountId: S.optional(S.String),
          State: S.optional(S.String),
          Description: S.optional(S.String),
          Tags: S.optional(__S(2849, __c178, 1)),
        }),
      ).annotate({ identifier: "CoreNetworkSummary" });
    case 2:
      return S.Array(__S(161, __c10, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ CoreNetworks: S.optional(__S(162, __c10, 2)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListCoreNetworksResponse" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NetworkScopeId: S.String.pipe(T.HttpLabel("NetworkScopeId")),
          Principals: S.optional(__S(2832, __c177, 0)).pipe(T.HttpQuery("principals")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/network-scopes/{NetworkScopeId}/principals" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ NetworkAgentRegional: { value: true } }),
          ),
        ),
      ).annotate({ identifier: "ListNetworkScopePrincipalsRequest" });
    case 1:
      return S.Array(__S(880, __c55, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ NetworkScopePrincipals: __S(177, __c11, 1), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListNetworkScopePrincipalsResponse" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/network-scopes" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ NetworkAgentRegional: { value: true } }),
          ),
        ),
      ).annotate({ identifier: "ListNetworkScopesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          NetworkScopeId: S.String,
          NetworkScopeArn: S.String,
          Name: S.String,
          AccessMode: S.String,
          State: S.String,
          StateReason: S.optional(__S(896, __c56, 0)),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "NetworkScopeSummary" });
    case 2:
      return S.Array(__S(193, __c12, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ NetworkScopes: __S(194, __c12, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListNetworkScopesResponse" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ContextStoreId: S.String.pipe(T.HttpLabel("ContextStoreId")),
          TransitGatewayArn: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/context-stores/{ContextStoreId}/associations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AssociateContextStoreRequest" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ContextStoreAssociation: S.optional(__S(240, __c15, 0)) }),
      ).annotate({ identifier: "AssociateContextStoreResponse" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ContextStoreId: S.optional(S.String),
          TransitGatewayArn: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          State: S.optional(S.String),
        }),
      ).annotate({ identifier: "ContextStoreAssociation" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/organizations/service-access" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListOrganizationServiceAccessStatusRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          OrganizationStatus: S.optional(__S(274, __c17, 2)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListOrganizationServiceAccessStatusResponse" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccountId: S.optional(S.String), SLRDeploymentStatus: S.optional(S.String) }),
      ).annotate({ identifier: "AccountStatus" });
    case 1:
      return S.Array(__S(272, __c17, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          OrganizationId: S.optional(S.String),
          OrganizationAwsServiceAccessStatus: S.optional(S.String),
          SLRDeploymentStatus: S.optional(S.String),
          AccountStatusList: S.optional(__S(273, __c17, 1)).pipe(T.XmlName("OrganizationStatus")),
        }),
      ).annotate({ identifier: "OrganizationStatus" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.optional(S.String).pipe(T.HttpQuery("coreNetworkId")),
          PeeringType: S.optional(S.String).pipe(T.HttpQuery("peeringType")),
          EdgeLocation: S.optional(S.String).pipe(T.HttpQuery("edgeLocation")),
          State: S.optional(S.String).pipe(T.HttpQuery("state")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/peerings" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListPeeringsRequest" });
    case 1:
      return S.Array(__S(1683, __c105, 3));
    case 2:
      return S.suspend(() =>
        S.Struct({ Peerings: S.optional(__S(289, __c18, 1)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPeeringsResponse" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/sse-connects" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListSseConnectsRequest" });
    case 1:
      return S.Array(__S(1556, __c97, 4));
    case 2:
      return S.suspend(() =>
        S.Struct({ SseConnects: __S(305, __c19, 1), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListSseConnectsResponse" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SseConnectId: S.optional(S.String).pipe(T.HttpQuery("sseConnectId")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/sse-connect-tgw-attachments" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListSseConnectTransitGatewayAttachmentsRequest" });
    case 1:
      return S.Array(__S(1648, __c103, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          SseConnectTransitGatewayAttachments: __S(321, __c20, 1),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListSseConnectTransitGatewayAttachmentsResponse" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SseVendor: S.String.pipe(T.HttpQuery("sseVendor")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/sse-regions" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListSSERegionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Regions: __S(2832, __c177, 0), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListSSERegionsResponse" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.String.pipe(T.HttpLabel("ResourceArn"), T.ContextParam("ResourceARN")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/tags/{ResourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ OperationType: { value: "TAGGING" } }),
          ),
        ),
      ).annotate({ identifier: "ListTagsForResourceRequest" });
    case 1:
      return S.suspend(() => S.Struct({ TagList: S.optional(__S(2849, __c178, 1)) })).annotate({
        identifier: "ListTagsForResourceResponse",
      });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String,
          AttachmentId: S.String,
          RoutingPolicyLabel: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/routing-policy-label" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutAttachmentRoutingPolicyLabelRequest" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.optional(S.String),
          AttachmentId: S.optional(S.String),
          RoutingPolicyLabel: S.optional(S.String),
        }),
      ).annotate({ identifier: "PutAttachmentRoutingPolicyLabelResponse" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String.pipe(T.HttpLabel("CoreNetworkId")),
          PolicyDocument: S.String,
          Description: S.optional(S.String),
          LatestVersionId: S.optional(S.Number),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/core-networks/{CoreNetworkId}/core-network-policy" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutCoreNetworkPolicyRequest" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PolicyDocument: S.String,
          ResourceArn: S.String.pipe(T.HttpLabel("ResourceArn")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/resource-policy/{ResourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutResourcePolicyRequest" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          TransitGatewayArn: S.String,
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/global-networks/{GlobalNetworkId}/transit-gateway-registrations",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RegisterTransitGatewayRequest" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CustomerGatewayArn: S.String,
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          DeviceId: S.String,
          LinkId: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/global-networks/{GlobalNetworkId}/customer-gateway-associations",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AssociateCustomerGatewayRequest" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CustomerGatewayAssociation: S.optional(__S(480, __c30, 0)) }),
      ).annotate({ identifier: "AssociateCustomerGatewayResponse" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CustomerGatewayArn: S.optional(S.String),
          GlobalNetworkId: S.optional(S.String),
          DeviceId: S.optional(S.String),
          LinkId: S.optional(S.String),
          State: S.optional(S.String),
        }),
      ).annotate({ identifier: "CustomerGatewayAssociation" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AttachmentId: S.String.pipe(T.HttpLabel("AttachmentId")) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/attachments/{AttachmentId}/reject" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RejectAttachmentRequest" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String.pipe(T.HttpLabel("CoreNetworkId")),
          AttachmentId: S.String.pipe(T.HttpLabel("AttachmentId")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/routing-policy-label/core-network/{CoreNetworkId}/attachment/{AttachmentId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RemoveAttachmentRoutingPolicyLabelRequest" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String.pipe(T.HttpLabel("CoreNetworkId")),
          PolicyVersionId: S.Number.pipe(T.HttpLabel("PolicyVersionId")),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/core-networks/{CoreNetworkId}/core-network-policy-versions/{PolicyVersionId}/restore",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RestoreCoreNetworkPolicyVersionRequest" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String.pipe(T.HttpLabel("CoreNetworkId")),
          PolicyVersionId: S.Number.pipe(T.HttpLabel("PolicyVersionId")),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/core-networks/{CoreNetworkId}/core-network-policy-versions/{PolicyVersionId}/dry-run",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartCoreNetworkPolicyDryRunRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.optional(S.String),
          PolicyVersionId: S.optional(S.Number),
          DryRunState: S.optional(S.String),
        }),
      ).annotate({ identifier: "StartCoreNetworkPolicyDryRunResponse" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Action: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/organizations/service-access" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartOrganizationServiceAccessUpdateRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ OrganizationStatus: S.optional(__S(274, __c17, 2)) }),
      ).annotate({ identifier: "StartOrganizationServiceAccessUpdateResponse" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TransitGatewayAttachmentArn: S.optional(S.String),
          IpAddress: S.optional(S.String),
        }),
      ).annotate({ identifier: "RouteAnalysisEndpointOptionsSpecification" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          Source: __S(576, __c36, 0),
          Destination: __S(576, __c36, 0),
          IncludeReturnPath: S.optional(S.Boolean),
          UseMiddleboxes: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/global-networks/{GlobalNetworkId}/route-analyses" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartRouteAnalysisRequest" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.String.pipe(T.HttpLabel("ResourceArn"), T.ContextParam("ResourceARN")),
          Tags: __S(2849, __c178, 1),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/tags/{ResourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ OperationType: { value: "TAGGING" } }),
          ),
        ),
      ).annotate({ identifier: "TagResourceRequest" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.String.pipe(T.HttpLabel("ResourceArn"), T.ContextParam("ResourceARN")),
          TagKeys: __S(2832, __c177, 0).pipe(T.HttpQuery("tagKeys")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/tags/{ResourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ OperationType: { value: "TAGGING" } }),
          ),
        ),
      ).annotate({ identifier: "UntagResourceRequest" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AttachmentId: S.String.pipe(T.HttpLabel("AttachmentId")),
          NatGatewaySupport: S.optional(S.String),
          NatSystemRouteSupport: S.optional(S.Boolean),
          NatGatewayRules: S.optional(__S(993, __c62, 1)),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/attachments/{AttachmentId}/nat-configuration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAttachmentNatConfigurationRequest" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          ConnectionId: S.String.pipe(T.HttpLabel("ConnectionId")),
          LinkId: S.optional(S.String),
          ConnectedLinkId: S.optional(S.String),
          Description: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "PATCH",
              uri: "/global-networks/{GlobalNetworkId}/connections/{ConnectionId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateConnectionRequest" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          DeviceId: S.String,
          LinkId: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/global-networks/{GlobalNetworkId}/link-associations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AssociateLinkRequest" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ LinkAssociation: S.optional(__S(688, __c43, 0)) }),
      ).annotate({ identifier: "AssociateLinkResponse" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.optional(S.String),
          DeviceId: S.optional(S.String),
          LinkId: S.optional(S.String),
          LinkAssociationState: S.optional(S.String),
        }),
      ).annotate({ identifier: "LinkAssociation" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ContextStoreId: S.String.pipe(T.HttpLabel("ContextStoreId")),
          Description: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/context-stores/{ContextStoreId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateContextStoreRequest" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String.pipe(T.HttpLabel("CoreNetworkId")),
          Description: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/core-networks/{CoreNetworkId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateCoreNetworkRequest" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          DeviceId: S.String.pipe(T.HttpLabel("DeviceId")),
          AWSLocation: S.optional(__S(1280, __c80, 0)),
          Description: S.optional(S.String),
          Type: S.optional(S.String),
          Vendor: S.optional(S.String),
          Model: S.optional(S.String),
          SerialNumber: S.optional(S.String),
          Location: S.optional(__S(1248, __c78, 0)),
          SiteId: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "PATCH",
              uri: "/global-networks/{GlobalNetworkId}/devices/{DeviceId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateDeviceRequest" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AttachmentId: S.String.pipe(T.HttpLabel("AttachmentId")),
          EdgeLocations: S.optional(__S(2832, __c177, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/direct-connect-gateway-attachments/{AttachmentId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateDirectConnectGatewayAttachmentRequest" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          Description: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/global-networks/{GlobalNetworkId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateGlobalNetworkRequest" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          LinkId: S.String.pipe(T.HttpLabel("LinkId")),
          Description: S.optional(S.String),
          Type: S.optional(S.String),
          Bandwidth: S.optional(__S(1408, __c88, 0)),
          Provider: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/global-networks/{GlobalNetworkId}/links/{LinkId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateLinkRequest" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          ResourceArn: S.String.pipe(T.HttpLabel("ResourceArn")),
          Metadata: __S(2048, __c128, 0),
        }).pipe(
          T.all(
            T.Http({
              method: "PATCH",
              uri: "/global-networks/{GlobalNetworkId}/network-resources/{ResourceArn}/metadata",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateNetworkResourceMetadataRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.optional(S.String), Metadata: S.optional(__S(2048, __c128, 0)) }),
      ).annotate({ identifier: "UpdateNetworkResourceMetadataResponse" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NetworkScopeId: S.String.pipe(T.HttpLabel("NetworkScopeId")),
          Name: S.optional(S.String),
          NetworkScopeRegions: S.optional(__S(2832, __c177, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/network-scopes/{NetworkScopeId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ NetworkAgentRegional: { value: true } }),
          ),
        ),
      ).annotate({ identifier: "UpdateNetworkScopeRequest" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          SiteId: S.String.pipe(T.HttpLabel("SiteId")),
          Description: S.optional(S.String),
          Location: S.optional(__S(1248, __c78, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/global-networks/{GlobalNetworkId}/sites/{SiteId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateSiteRequest" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SseConnectId: S.String.pipe(T.HttpLabel("SseConnectId")),
          SseRegions: S.optional(__S(2832, __c177, 0)),
          Description: S.optional(S.String),
          DryRun: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/sse-connects/{SseConnectId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateSseConnectRequest" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NetworkScopeId: S.String.pipe(T.HttpLabel("NetworkScopeId")),
          Principal: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/network-scopes/{NetworkScopeId}/principals" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ NetworkAgentRegional: { value: true } }),
          ),
        ),
      ).annotate({ identifier: "AssociateNetworkScopePrincipalRequest" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NetworkScopeId: S.String,
          Principal: S.String,
          PrincipalRegions: __S(2832, __c177, 0),
          State: S.String,
          StateReason: S.optional(__S(896, __c56, 0)),
        }),
      ).annotate({ identifier: "AssociateNetworkScopePrincipalResponse" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Code: S.optional(S.String), Message: S.optional(S.String) }),
      ).annotate({ identifier: "NetworkScopePrincipalStateReason" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AttachmentId: S.String.pipe(T.HttpLabel("AttachmentId")),
          AddSubnetArns: S.optional(__S(2832, __c177, 0)),
          RemoveSubnetArns: S.optional(__S(2832, __c177, 0)),
          Options: S.optional(__S(1760, __c110, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/vpc-attachments/{AttachmentId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateVpcAttachmentRequest" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          TransitGatewayConnectPeerArn: S.String,
          DeviceId: S.String,
          LinkId: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/global-networks/{GlobalNetworkId}/transit-gateway-connect-peer-associations",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AssociateTransitGatewayConnectPeerRequest" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TransitGatewayConnectPeerAssociation: S.optional(__S(960, __c60, 0)) }),
      ).annotate({ identifier: "AssociateTransitGatewayConnectPeerResponse" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TransitGatewayConnectPeerArn: S.optional(S.String),
          GlobalNetworkId: S.optional(S.String),
          DeviceId: S.optional(S.String),
          LinkId: S.optional(S.String),
          State: S.optional(S.String),
        }),
      ).annotate({ identifier: "TransitGatewayConnectPeerAssociation" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String,
          EdgeLocation: S.String,
          TransportAttachmentId: S.String,
          RoutingPolicyLabel: S.optional(S.String),
          NatGatewaySupport: S.optional(S.String),
          NatGatewayRules: S.optional(__S(993, __c62, 1)),
          Options: __S(1008, __c63, 0),
          Tags: S.optional(__S(2849, __c178, 1)),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/connect-attachments" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateConnectAttachmentRequest" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RuleNumber: S.Number, MatchSourceCidr: S.String, NatCidr: S.String }),
      ).annotate({ identifier: "NatRuleRequest" });
    case 1:
      return S.Array(__S(992, __c62, 0));
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Protocol: S.optional(S.String) })).annotate({
        identifier: "ConnectAttachmentOptions",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Attachment: S.optional(__S(2882, __c180, 2)),
          TransportAttachmentId: S.optional(S.String),
          Options: S.optional(__S(1008, __c63, 0)),
        }),
      ).annotate({ identifier: "ConnectAttachment" });
    case 2:
      return S.suspend(() =>
        S.Struct({ ConnectAttachment: S.optional(__S(1009, __c63, 1)) }),
      ).annotate({ identifier: "CreateConnectAttachmentResponse" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          DeviceId: S.String,
          ConnectedDeviceId: S.String,
          LinkId: S.optional(S.String),
          ConnectedLinkId: S.optional(S.String),
          Description: S.optional(S.String),
          Tags: S.optional(__S(2849, __c178, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/global-networks/{GlobalNetworkId}/connections" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateConnectionRequest" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Connection: S.optional(__S(1056, __c66, 0)) })).annotate({
        identifier: "CreateConnectionResponse",
      });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ConnectionId: S.optional(S.String),
          ConnectionArn: S.optional(S.String),
          GlobalNetworkId: S.optional(S.String),
          DeviceId: S.optional(S.String),
          ConnectedDeviceId: S.optional(S.String),
          LinkId: S.optional(S.String),
          ConnectedLinkId: S.optional(S.String),
          Description: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          State: S.optional(S.String),
          Tags: S.optional(__S(2849, __c178, 1)),
        }),
      ).annotate({ identifier: "Connection" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ PeerAsn: S.optional(S.Number) })).annotate({
        identifier: "BgpOptions",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ConnectAttachmentId: S.String,
          CoreNetworkAddress: S.optional(S.String),
          PeerAddress: S.String,
          BgpOptions: S.optional(__S(1072, __c67, 0)),
          InsideCidrBlocks: S.optional(__S(2832, __c177, 0)),
          Tags: S.optional(__S(2849, __c178, 1)),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          SubnetArn: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/connect-peers" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateConnectPeerRequest" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkAsn: S.optional(S.Number),
          PeerAsn: S.optional(S.Number),
          CoreNetworkAddress: S.optional(S.String),
          PeerAddress: S.optional(S.String),
        }),
      ).annotate({ identifier: "ConnectPeerBgpConfiguration" });
    case 1:
      return S.Array(__S(1088, __c68, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkAddress: S.optional(S.String),
          PeerAddress: S.optional(S.String),
          InsideCidrBlocks: S.optional(__S(2832, __c177, 0)),
          Protocol: S.optional(S.String),
          BgpConfigurations: S.optional(__S(1089, __c68, 1)),
        }),
      ).annotate({ identifier: "ConnectPeerConfiguration" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.optional(S.String),
          ConnectAttachmentId: S.optional(S.String),
          ConnectPeerId: S.optional(S.String),
          EdgeLocation: S.optional(S.String),
          State: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Configuration: S.optional(__S(1090, __c68, 2)),
          Tags: S.optional(__S(2849, __c178, 1)),
          SubnetArn: S.optional(S.String),
          LastModificationErrors: S.optional(__S(2865, __c179, 1)),
        }),
      ).annotate({ identifier: "ConnectPeer" });
    case 4:
      return S.suspend(() => S.Struct({ ConnectPeer: S.optional(__S(1091, __c68, 3)) })).annotate({
        identifier: "CreateConnectPeerResponse",
      });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          Description: S.optional(S.String),
          Tags: S.optional(__S(2849, __c178, 1)),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/global-networks/{GlobalNetworkId}/context-stores" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateContextStoreRequest" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.optional(S.String),
          ContextStoreId: S.optional(S.String),
          ContextStoreArn: S.optional(S.String),
          Description: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          State: S.optional(S.String),
          Tags: S.optional(__S(2849, __c178, 1)),
        }),
      ).annotate({ identifier: "ContextStore" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ ContextStore: S.optional(__S(1120, __c70, 0)) })).annotate({
        identifier: "CreateContextStoreResponse",
      });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ErrorCode: S.String, Message: S.String, Path: S.optional(S.String) }),
      ).annotate({ identifier: "CoreNetworkPolicyError" });
    case 1:
      return S.Array(__S(1152, __c72, 0));
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String,
          Description: S.optional(S.String),
          Tags: S.optional(__S(2849, __c178, 1)),
          PolicyDocument: S.optional(S.String),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/core-networks" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateCoreNetworkRequest" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          EdgeLocations: S.optional(__S(2832, __c177, 0)),
          SharedSegments: S.optional(__S(2832, __c177, 0)),
        }),
      ).annotate({ identifier: "CoreNetworkSegment" });
    case 1:
      return S.Array(__S(1184, __c74, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          SendVia: S.optional(__S(2832, __c177, 0)),
          SendTo: S.optional(__S(2832, __c177, 0)),
        }),
      ).annotate({ identifier: "ServiceInsertionSegments" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          EdgeLocations: S.optional(__S(2832, __c177, 0)),
          Segments: S.optional(__S(1186, __c74, 2)),
        }),
      ).annotate({ identifier: "CoreNetworkNetworkFunctionGroup" });
    case 4:
      return S.Array(__S(1187, __c74, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          EdgeLocation: S.optional(S.String),
          Asn: S.optional(S.Number),
          InsideCidrBlocks: S.optional(__S(2832, __c177, 0)),
        }),
      ).annotate({ identifier: "CoreNetworkEdge" });
    case 6:
      return S.Array(__S(1189, __c74, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.optional(S.String),
          CoreNetworkId: S.optional(S.String),
          CoreNetworkArn: S.optional(S.String),
          Description: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          State: S.optional(S.String),
          Segments: S.optional(__S(1185, __c74, 1)),
          NetworkFunctionGroups: S.optional(__S(1188, __c74, 4)),
          Edges: S.optional(__S(1190, __c74, 6)),
          Tags: S.optional(__S(2849, __c178, 1)),
        }),
      ).annotate({ identifier: "CoreNetwork" });
    case 8:
      return S.suspend(() => S.Struct({ CoreNetwork: S.optional(__S(1191, __c74, 7)) })).annotate({
        identifier: "CreateCoreNetworkResponse",
      });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String,
          PrefixListArn: S.String,
          PrefixListAlias: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/prefix-list" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateCoreNetworkPrefixListAssociationRequest" });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.optional(S.String),
          PrefixListArn: S.optional(S.String),
          PrefixListAlias: S.optional(S.String),
        }),
      ).annotate({ identifier: "CreateCoreNetworkPrefixListAssociationResponse" });
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          AWSLocation: S.optional(__S(1280, __c80, 0)),
          Description: S.optional(S.String),
          Type: S.optional(S.String),
          Vendor: S.optional(S.String),
          Model: S.optional(S.String),
          SerialNumber: S.optional(S.String),
          Location: S.optional(__S(1248, __c78, 0)),
          SiteId: S.optional(S.String),
          Tags: S.optional(__S(2849, __c178, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/global-networks/{GlobalNetworkId}/devices" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateDeviceRequest" });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Address: S.optional(SensitiveString),
          Latitude: S.optional(SensitiveString),
          Longitude: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "Location" });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Device: S.optional(__S(1281, __c80, 1)) })).annotate({
        identifier: "CreateDeviceResponse",
      });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Zone: S.optional(S.String), SubnetArn: S.optional(S.String) }),
      ).annotate({ identifier: "AWSLocation" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DeviceId: S.optional(S.String),
          DeviceArn: S.optional(S.String),
          GlobalNetworkId: S.optional(S.String),
          AWSLocation: S.optional(__S(1280, __c80, 0)),
          Description: S.optional(S.String),
          Type: S.optional(S.String),
          Vendor: S.optional(S.String),
          Model: S.optional(S.String),
          SerialNumber: S.optional(S.String),
          Location: S.optional(__S(1248, __c78, 0)),
          SiteId: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          State: S.optional(S.String),
          Tags: S.optional(__S(2849, __c178, 1)),
        }),
      ).annotate({ identifier: "Device" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String,
          DirectConnectGatewayArn: S.String,
          RoutingPolicyLabel: S.optional(S.String),
          EdgeLocations: __S(2832, __c177, 0),
          NatGatewaySupport: S.optional(S.String),
          NatSystemRouteSupport: S.optional(S.Boolean),
          NatGatewayRules: S.optional(__S(993, __c62, 1)),
          Tags: S.optional(__S(2849, __c178, 1)),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/direct-connect-gateway-attachments" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateDirectConnectGatewayAttachmentRequest" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Attachment: S.optional(__S(2882, __c180, 2)),
          DirectConnectGatewayArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "DirectConnectGatewayAttachment" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DirectConnectGatewayAttachment: S.optional(__S(1312, __c82, 0)) }),
      ).annotate({ identifier: "CreateDirectConnectGatewayAttachmentResponse" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Description: S.optional(S.String),
          Tags: S.optional(__S(2849, __c178, 1)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/global-networks" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateGlobalNetworkRequest" });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ GlobalNetwork: S.optional(__S(1360, __c85, 0)) })).annotate(
        { identifier: "CreateGlobalNetworkResponse" },
      );
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.optional(S.String),
          GlobalNetworkArn: S.optional(S.String),
          Description: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          State: S.optional(S.String),
          Tags: S.optional(__S(2849, __c178, 1)),
        }),
      ).annotate({ identifier: "GlobalNetwork" });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          Description: S.optional(S.String),
          Type: S.optional(S.String),
          Bandwidth: __S(1408, __c88, 0),
          Provider: S.optional(S.String),
          SiteId: S.String,
          Tags: S.optional(__S(2849, __c178, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/global-networks/{GlobalNetworkId}/links" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateLinkRequest" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Link: S.optional(__S(1409, __c88, 1)) })).annotate({
        identifier: "CreateLinkResponse",
      });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UploadSpeed: S.optional(S.Number), DownloadSpeed: S.optional(S.Number) }),
      ).annotate({ identifier: "Bandwidth" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          LinkId: S.optional(S.String),
          LinkArn: S.optional(S.String),
          GlobalNetworkId: S.optional(S.String),
          SiteId: S.optional(S.String),
          Description: S.optional(S.String),
          Type: S.optional(S.String),
          Bandwidth: S.optional(__S(1408, __c88, 0)),
          Provider: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          State: S.optional(S.String),
          Tags: S.optional(__S(2849, __c178, 1)),
        }),
      ).annotate({ identifier: "Link" });
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          AccessMode: S.String,
          NetworkScopeRegions: __S(2832, __c177, 0),
          Tags: S.optional(__S(2849, __c178, 1)),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/network-scopes" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ NetworkAgentRegional: { value: true } }),
          ),
        ),
      ).annotate({ identifier: "CreateNetworkScopeRequest" });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NetworkScopeId: S.String,
          NetworkScopeArn: S.String,
          Name: S.String,
          AccessMode: S.String,
          NetworkScopeRegions: __S(2832, __c177, 0),
          State: S.String,
          StateReason: S.optional(__S(896, __c56, 0)),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "NetworkScope" });
    case 1:
      return S.suspend(() => S.Struct({ NetworkScope: __S(1440, __c90, 0) })).annotate({
        identifier: "CreateNetworkScopeResponse",
      });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          Description: S.optional(S.String),
          Location: S.optional(__S(1248, __c78, 0)),
          Tags: S.optional(__S(2849, __c178, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/global-networks/{GlobalNetworkId}/sites" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateSiteRequest" });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Site: S.optional(__S(1488, __c93, 0)) })).annotate({
        identifier: "CreateSiteResponse",
      });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SiteId: S.optional(S.String),
          SiteArn: S.optional(S.String),
          GlobalNetworkId: S.optional(S.String),
          Description: S.optional(S.String),
          Location: S.optional(__S(1248, __c78, 0)),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          State: S.optional(S.String),
          Tags: S.optional(__S(2849, __c178, 1)),
        }),
      ).annotate({ identifier: "Site" });
  }
}
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String,
          VpnConnectionArn: S.String,
          RoutingPolicyLabel: S.optional(S.String),
          NatGatewaySupport: S.optional(S.String),
          NatSystemRouteSupport: S.optional(S.Boolean),
          NatGatewayRules: S.optional(__S(993, __c62, 1)),
          Tags: S.optional(__S(2849, __c178, 1)),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/site-to-site-vpn-attachments" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateSiteToSiteVpnAttachmentRequest" });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Attachment: S.optional(__S(2882, __c180, 2)),
          VpnConnectionArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "SiteToSiteVpnAttachment" });
    case 1:
      return S.suspend(() =>
        S.Struct({ SiteToSiteVpnAttachment: S.optional(__S(1520, __c95, 0)) }),
      ).annotate({ identifier: "CreateSiteToSiteVpnAttachmentResponse" });
  }
}
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Description: S.optional(S.String),
          SseRegions: __S(2832, __c177, 0),
          SseVendor: S.String,
          SseLicenseModel: S.optional(S.String),
          DryRun: S.optional(S.Boolean),
          Tags: S.optional(__S(2849, __c178, 1)),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/sse-connects" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateSseConnectRequest" });
  }
}
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RegionName: S.optional(S.String), PeerHealthStatus: S.optional(S.String) }),
      ).annotate({ identifier: "SseConnectSseRegion" });
    case 1:
      return S.Array(__S(1552, __c97, 0));
    case 2:
      return S.suspend(() => S.Struct({ RegionName: S.optional(S.String) })).annotate({
        identifier: "SseConnectAttachmentRegion",
      });
    case 3:
      return S.Array(__S(1554, __c97, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          SseConnectId: S.optional(S.String),
          SseConnectArn: S.optional(S.String),
          Description: S.optional(S.String),
          SseRegions: S.optional(__S(1553, __c97, 1)),
          AttachmentRegions: S.optional(__S(1555, __c97, 3)),
          SseVendor: S.optional(S.String),
          State: S.optional(S.String),
          PartnerLinkStatus: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Tags: S.optional(__S(2849, __c178, 1)),
        }),
      ).annotate({ identifier: "SseConnect" });
  }
}
function __c98(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ SseConnect: S.optional(__S(1556, __c97, 4)) })).annotate({
        identifier: "CreateSseConnectResponse",
      });
  }
}
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String,
          SseConnectArn: S.String,
          Tags: S.optional(__S(2849, __c178, 1)),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/sse-connect-attachments" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateSseConnectAttachmentRequest" });
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Attachment: S.optional(__S(2882, __c180, 2)),
          SseConnectArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "SseConnectAttachment" });
    case 1:
      return S.suspend(() =>
        S.Struct({ SseConnectAttachment: S.optional(__S(1600, __c100, 0)) }),
      ).annotate({ identifier: "CreateSseConnectAttachmentResponse" });
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SseConnectId: S.String,
          TransitGatewayArn: S.String,
          DryRun: S.optional(S.Boolean),
          Tags: S.optional(__S(2849, __c178, 1)),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/sse-connect-tgw-attachments" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateSseConnectTransitGatewayAttachmentRequest" });
  }
}
function __c102(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SseConnectTransitGatewayAttachment: S.optional(__S(1648, __c103, 0)) }),
      ).annotate({ identifier: "CreateSseConnectTransitGatewayAttachmentResponse" });
  }
}
function __c103(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SseConnectTransitGatewayAttachmentId: S.optional(S.String),
          SseConnectTransitGatewayAttachmentArn: S.optional(S.String),
          SseConnectId: S.optional(S.String),
          OwnerAccountId: S.optional(S.String),
          TransitGatewayArn: S.optional(S.String),
          TransitGatewayAttachmentId: S.optional(S.String),
          State: S.optional(S.String),
          StateReason: S.optional(__S(896, __c56, 0)),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Tags: S.optional(__S(2849, __c178, 1)),
        }),
      ).annotate({ identifier: "SseConnectTransitGatewayAttachment" });
  }
}
function __c104(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String,
          TransitGatewayArn: S.String,
          Tags: S.optional(__S(2849, __c178, 1)),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/transit-gateway-peerings" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateTransitGatewayPeeringRequest" });
  }
}
function __c105(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ MissingPermission: S.optional(S.String) })).annotate({
        identifier: "PermissionsErrorContext",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Code: S.optional(S.String),
          Message: S.optional(S.String),
          ResourceArn: S.optional(S.String),
          RequestId: S.optional(S.String),
          MissingPermissionsContext: S.optional(__S(1680, __c105, 0)),
        }),
      ).annotate({ identifier: "PeeringError" });
    case 2:
      return S.Array(__S(1681, __c105, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.optional(S.String),
          CoreNetworkArn: S.optional(S.String),
          PeeringId: S.optional(S.String),
          OwnerAccountId: S.optional(S.String),
          PeeringType: S.optional(S.String),
          State: S.optional(S.String),
          EdgeLocation: S.optional(S.String),
          ResourceArn: S.optional(S.String),
          Tags: S.optional(__S(2849, __c178, 1)),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastModificationErrors: S.optional(__S(1682, __c105, 2)),
        }),
      ).annotate({ identifier: "Peering" });
  }
}
function __c106(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Peering: S.optional(__S(1683, __c105, 3)),
          TransitGatewayArn: S.optional(S.String),
          TransitGatewayPeeringAttachmentId: S.optional(S.String),
        }),
      ).annotate({ identifier: "TransitGatewayPeering" });
    case 1:
      return S.suspend(() =>
        S.Struct({ TransitGatewayPeering: S.optional(__S(1696, __c106, 0)) }),
      ).annotate({ identifier: "CreateTransitGatewayPeeringResponse" });
  }
}
function __c107(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PeeringId: S.String,
          TransitGatewayRouteTableArn: S.String,
          RoutingPolicyLabel: S.optional(S.String),
          Tags: S.optional(__S(2849, __c178, 1)),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/transit-gateway-route-table-attachments" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateTransitGatewayRouteTableAttachmentRequest" });
  }
}
function __c108(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Attachment: S.optional(__S(2882, __c180, 2)),
          PeeringId: S.optional(S.String),
          TransitGatewayRouteTableArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "TransitGatewayRouteTableAttachment" });
    case 1:
      return S.suspend(() =>
        S.Struct({ TransitGatewayRouteTableAttachment: S.optional(__S(1728, __c108, 0)) }),
      ).annotate({ identifier: "CreateTransitGatewayRouteTableAttachmentResponse" });
  }
}
function __c109(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String,
          VpcArn: S.String,
          SubnetArns: __S(2832, __c177, 0),
          Options: S.optional(__S(1760, __c110, 0)),
          RoutingPolicyLabel: S.optional(S.String),
          NatGatewaySupport: S.optional(S.String),
          NatGatewayRules: S.optional(__S(993, __c62, 1)),
          Tags: S.optional(__S(2849, __c178, 1)),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/vpc-attachments" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateVpcAttachmentRequest" });
  }
}
function __c110(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Ipv6Support: S.optional(S.Boolean),
          ApplianceModeSupport: S.optional(S.Boolean),
          DnsSupport: S.optional(S.Boolean),
          SecurityGroupReferencingSupport: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "VpcOptions" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Attachment: S.optional(__S(2882, __c180, 2)),
          SubnetArns: S.optional(__S(2832, __c177, 0)),
          Options: S.optional(__S(1760, __c110, 0)),
        }),
      ).annotate({ identifier: "VpcAttachment" });
    case 2:
      return S.suspend(() =>
        S.Struct({ VpcAttachment: S.optional(__S(1761, __c110, 1)) }),
      ).annotate({ identifier: "CreateVpcAttachmentResponse" });
  }
}
function __c111(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AttachmentId: S.String.pipe(T.HttpLabel("AttachmentId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/attachments/{AttachmentId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAttachmentRequest" });
  }
}
function __c112(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          ConnectionId: S.String.pipe(T.HttpLabel("ConnectionId")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/global-networks/{GlobalNetworkId}/connections/{ConnectionId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteConnectionRequest" });
  }
}
function __c113(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ConnectPeerId: S.String.pipe(T.HttpLabel("ConnectPeerId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/connect-peers/{ConnectPeerId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteConnectPeerRequest" });
  }
}
function __c114(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ContextStoreId: S.String.pipe(T.HttpLabel("ContextStoreId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/context-stores/{ContextStoreId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteContextStoreRequest" });
  }
}
function __c115(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CoreNetworkId: S.String.pipe(T.HttpLabel("CoreNetworkId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/core-networks/{CoreNetworkId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteCoreNetworkRequest" });
  }
}
function __c116(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String.pipe(T.HttpLabel("CoreNetworkId")),
          PolicyVersionId: S.Number.pipe(T.HttpLabel("PolicyVersionId")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/core-networks/{CoreNetworkId}/core-network-policy-versions/{PolicyVersionId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteCoreNetworkPolicyVersionRequest" });
  }
}
function __c117(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.optional(S.String),
          PolicyVersionId: S.optional(S.Number),
          Alias: S.optional(S.String),
          Description: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ChangeSetState: S.optional(S.String),
          PolicyErrors: S.optional(__S(1153, __c72, 1)),
          PolicyDocument: S.optional(S.String),
          DryRunState: S.optional(S.String),
          DryRunUpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          DryRunFailureReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "CoreNetworkPolicy" });
    case 1:
      return S.suspend(() =>
        S.Struct({ CoreNetworkPolicy: S.optional(__S(1872, __c117, 0)) }),
      ).annotate({ identifier: "DeleteCoreNetworkPolicyVersionResponse" });
  }
}
function __c118(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String.pipe(T.HttpLabel("CoreNetworkId")),
          PrefixListArn: S.String.pipe(T.HttpLabel("PrefixListArn")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/prefix-list/{PrefixListArn}/core-network/{CoreNetworkId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteCoreNetworkPrefixListAssociationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ CoreNetworkId: S.optional(S.String), PrefixListArn: S.optional(S.String) }),
      ).annotate({ identifier: "DeleteCoreNetworkPrefixListAssociationResponse" });
  }
}
function __c119(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          DeviceId: S.String.pipe(T.HttpLabel("DeviceId")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/global-networks/{GlobalNetworkId}/devices/{DeviceId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteDeviceRequest" });
  }
}
function __c120(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/global-networks/{GlobalNetworkId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteGlobalNetworkRequest" });
  }
}
function __c121(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          LinkId: S.String.pipe(T.HttpLabel("LinkId")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/global-networks/{GlobalNetworkId}/links/{LinkId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteLinkRequest" });
  }
}
function __c122(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ NetworkScopeId: S.String.pipe(T.HttpLabel("NetworkScopeId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/network-scopes/{NetworkScopeId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ NetworkAgentRegional: { value: true } }),
          ),
        ),
      ).annotate({ identifier: "DeleteNetworkScopeRequest" });
  }
}
function __c123(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PeeringId: S.String.pipe(T.HttpLabel("PeeringId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/peerings/{PeeringId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeletePeeringRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Peering: S.optional(__S(1683, __c105, 3)) })).annotate({
        identifier: "DeletePeeringResponse",
      });
  }
}
function __c124(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String.pipe(T.HttpLabel("ResourceArn")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/resource-policy/{ResourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteResourcePolicyRequest" });
  }
}
function __c125(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "DeleteResourcePolicyResponse" });
  }
}
function __c126(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          SiteId: S.String.pipe(T.HttpLabel("SiteId")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/global-networks/{GlobalNetworkId}/sites/{SiteId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteSiteRequest" });
  }
}
function __c127(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SseConnectId: S.String.pipe(T.HttpLabel("SseConnectId")),
          DryRun: S.optional(S.Boolean).pipe(T.HttpQuery("dryRun")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/sse-connects/{SseConnectId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteSseConnectRequest" });
  }
}
function __c128(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c129(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SseConnectTransitGatewayAttachmentId: S.String.pipe(
            T.HttpLabel("SseConnectTransitGatewayAttachmentId"),
          ),
          DryRun: S.optional(S.Boolean).pipe(T.HttpQuery("dryRun")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/sse-connect-tgw-attachments/{SseConnectTransitGatewayAttachmentId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteSseConnectTransitGatewayAttachmentRequest" });
  }
}
function __c130(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          TransitGatewayArn: S.String.pipe(T.HttpLabel("TransitGatewayArn")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/global-networks/{GlobalNetworkId}/transit-gateway-registrations/{TransitGatewayArn}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeregisterTransitGatewayRequest" });
  }
}
function __c131(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TransitGatewayRegistration: S.optional(__S(2112, __c132, 0)) }),
      ).annotate({ identifier: "DeregisterTransitGatewayResponse" });
  }
}
function __c132(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.optional(S.String),
          TransitGatewayArn: S.optional(S.String),
          State: S.optional(__S(896, __c56, 0)),
        }),
      ).annotate({ identifier: "TransitGatewayRegistration" });
  }
}
function __c133(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkIds: S.optional(__S(2832, __c177, 0)).pipe(T.HttpQuery("globalNetworkIds")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/global-networks" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeGlobalNetworksRequest" });
    case 1:
      return S.Array(__S(1360, __c85, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworks: S.optional(__S(2129, __c133, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "DescribeGlobalNetworksResponse" });
  }
}
function __c134(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          ConnectPeerId: S.String.pipe(T.HttpLabel("ConnectPeerId")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/global-networks/{GlobalNetworkId}/connect-peer-associations/{ConnectPeerId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DisassociateConnectPeerRequest" });
  }
}
function __c135(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ContextStoreId: S.String.pipe(T.HttpLabel("ContextStoreId")),
          TransitGatewayArn: S.String.pipe(T.HttpLabel("TransitGatewayArn")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/context-stores/{ContextStoreId}/associations/{TransitGatewayArn}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DisassociateContextStoreRequest" });
  }
}
function __c136(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          CustomerGatewayArn: S.String.pipe(T.HttpLabel("CustomerGatewayArn")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/global-networks/{GlobalNetworkId}/customer-gateway-associations/{CustomerGatewayArn}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DisassociateCustomerGatewayRequest" });
  }
}
function __c137(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          DeviceId: S.String.pipe(T.HttpQuery("deviceId")),
          LinkId: S.String.pipe(T.HttpQuery("linkId")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/global-networks/{GlobalNetworkId}/link-associations",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DisassociateLinkRequest" });
  }
}
function __c138(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NetworkScopeId: S.String.pipe(T.HttpLabel("NetworkScopeId")),
          Principal: S.String.pipe(T.HttpLabel("Principal")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/network-scopes/{NetworkScopeId}/principals/{Principal}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ NetworkAgentRegional: { value: true } }),
          ),
        ),
      ).annotate({ identifier: "DisassociateNetworkScopePrincipalRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          NetworkScopeId: S.String,
          Principal: S.String,
          State: S.String,
          StateReason: S.optional(__S(896, __c56, 0)),
        }),
      ).annotate({ identifier: "DisassociateNetworkScopePrincipalResponse" });
  }
}
function __c139(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          TransitGatewayConnectPeerArn: S.String.pipe(T.HttpLabel("TransitGatewayConnectPeerArn")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/global-networks/{GlobalNetworkId}/transit-gateway-connect-peer-associations/{TransitGatewayConnectPeerArn}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DisassociateTransitGatewayConnectPeerRequest" });
  }
}
function __c140(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String.pipe(T.HttpLabel("CoreNetworkId")),
          PolicyVersionId: S.Number.pipe(T.HttpLabel("PolicyVersionId")),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/core-networks/{CoreNetworkId}/core-network-change-sets/{PolicyVersionId}/execute",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ExecuteCoreNetworkChangeSetRequest" });
  }
}
function __c141(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AttachmentId: S.String.pipe(T.HttpLabel("AttachmentId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/connect-attachments/{AttachmentId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetConnectAttachmentRequest" });
  }
}
function __c142(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          ConnectionIds: S.optional(__S(2832, __c177, 0)).pipe(T.HttpQuery("connectionIds")),
          DeviceId: S.optional(S.String).pipe(T.HttpQuery("deviceId")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/global-networks/{GlobalNetworkId}/connections" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetConnectionsRequest" });
    case 1:
      return S.Array(__S(1056, __c66, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Connections: S.optional(__S(2273, __c142, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetConnectionsResponse" });
  }
}
function __c143(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ConnectPeerId: S.String.pipe(T.HttpLabel("ConnectPeerId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/connect-peers/{ConnectPeerId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetConnectPeerRequest" });
  }
}
function __c144(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          ConnectPeerIds: S.optional(__S(2832, __c177, 0)).pipe(T.HttpQuery("connectPeerIds")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/global-networks/{GlobalNetworkId}/connect-peer-associations",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetConnectPeerAssociationsRequest" });
    case 1:
      return S.Array(__S(32, __c2, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          ConnectPeerAssociations: S.optional(__S(2305, __c144, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetConnectPeerAssociationsResponse" });
  }
}
function __c145(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ContextStoreId: S.String.pipe(T.HttpLabel("ContextStoreId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/context-stores/{ContextStoreId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetContextStoreRequest" });
  }
}
function __c146(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ContextStoreId: S.String.pipe(T.HttpLabel("ContextStoreId")),
          TransitGatewayArn: S.String.pipe(T.HttpLabel("TransitGatewayArn")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/context-stores/{ContextStoreId}/associations/{TransitGatewayArn}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetContextStoreAssociationRequest" });
  }
}
function __c147(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ContextStoreId: S.String.pipe(T.HttpLabel("ContextStoreId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/context-stores/{ContextStoreId}/context-version" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetContextVersionRequest" });
    case 1:
      return S.suspend(() => S.Struct({ VersionId: S.optional(S.String) })).annotate({
        identifier: "GetContextVersionResponse",
      });
  }
}
function __c148(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CoreNetworkId: S.String.pipe(T.HttpLabel("CoreNetworkId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/core-networks/{CoreNetworkId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCoreNetworkRequest" });
  }
}
function __c149(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String.pipe(T.HttpLabel("CoreNetworkId")),
          PolicyVersionId: S.Number.pipe(T.HttpLabel("PolicyVersionId")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/core-networks/{CoreNetworkId}/core-network-change-events/{PolicyVersionId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCoreNetworkChangeEventsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          EdgeLocation: S.optional(S.String),
          PeerEdgeLocation: S.optional(S.String),
          RoutingPolicyDirection: S.optional(S.String),
          SegmentName: S.optional(S.String),
          NetworkFunctionGroupName: S.optional(S.String),
          AttachmentId: S.optional(S.String),
          Cidr: S.optional(S.String),
          RoutingPolicyAssociationDetails: S.optional(__S(2401, __c150, 1)),
        }),
      ).annotate({ identifier: "CoreNetworkChangeEventValues" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          Type: S.optional(S.String),
          Action: S.optional(S.String),
          IdentifierPath: S.optional(S.String),
          EventTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Status: S.optional(S.String),
          Values: S.optional(__S(2385, __c149, 1)),
        }),
      ).annotate({ identifier: "CoreNetworkChangeEvent" });
    case 3:
      return S.Array(__S(2386, __c149, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkChangeEvents: S.optional(__S(2387, __c149, 3)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetCoreNetworkChangeEventsResponse" });
  }
}
function __c150(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RoutingPolicyNames: S.optional(__S(2832, __c177, 0)),
          SharedSegments: S.optional(__S(2832, __c177, 0)),
        }),
      ).annotate({ identifier: "RoutingPolicyAssociationDetail" });
    case 1:
      return S.Array(__S(2400, __c150, 0));
  }
}
function __c151(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String.pipe(T.HttpLabel("CoreNetworkId")),
          PolicyVersionId: S.Number.pipe(T.HttpLabel("PolicyVersionId")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/core-networks/{CoreNetworkId}/core-network-change-sets/{PolicyVersionId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCoreNetworkChangeSetRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ WhenSentToSegmentsList: S.optional(__S(2832, __c177, 0)) }),
      ).annotate({ identifier: "WhenSentTo" });
    case 2:
      return S.suspend(() => S.Struct({ Name: S.optional(S.String) })).annotate({
        identifier: "NetworkFunctionGroup",
      });
    case 3:
      return S.Array(__S(2418, __c151, 2));
    case 4:
      return S.Array(__S(2832, __c177, 0));
    case 5:
      return S.suspend(() =>
        S.Struct({ EdgeSets: S.optional(__S(2420, __c151, 4)), UseEdge: S.optional(S.String) }),
      ).annotate({ identifier: "EdgeOverride" });
    case 6:
      return S.Array(__S(2421, __c151, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          NetworkFunctionGroups: S.optional(__S(2419, __c151, 3)),
          WithEdgeOverrides: S.optional(__S(2422, __c151, 6)),
        }),
      ).annotate({ identifier: "Via" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          Action: S.optional(S.String),
          Mode: S.optional(S.String),
          WhenSentTo: S.optional(__S(2417, __c151, 1)),
          Via: S.optional(__S(2423, __c151, 7)),
        }),
      ).annotate({ identifier: "ServiceInsertionAction" });
    case 9:
      return S.Array(__S(2424, __c151, 8));
    case 10:
      return S.suspend(() =>
        S.Struct({ Mode: S.optional(S.String), EdgeSets: S.optional(__S(2420, __c151, 4)) }),
      ).annotate({ identifier: "MultipathResilienceChangeValues" });
    case 11:
      return S.suspend(() =>
        S.Struct({
          SegmentName: S.optional(S.String),
          NetworkFunctionGroupName: S.optional(S.String),
          EdgeLocations: S.optional(__S(2832, __c177, 0)),
          Asn: S.optional(S.Number),
          Cidr: S.optional(S.String),
          DestinationIdentifier: S.optional(S.String),
          InsideCidrBlocks: S.optional(__S(2832, __c177, 0)),
          SharedSegments: S.optional(__S(2832, __c177, 0)),
          ServiceInsertionActions: S.optional(__S(2425, __c151, 9)),
          VpnEcmpSupport: S.optional(S.Boolean),
          DnsSupport: S.optional(S.Boolean),
          SecurityGroupReferencingSupport: S.optional(S.Boolean),
          RoutingPolicyDirection: S.optional(S.String),
          RoutingPolicy: S.optional(S.String),
          PeerEdgeLocations: S.optional(__S(2832, __c177, 0)),
          AttachmentId: S.optional(S.String),
          RoutingPolicyAssociationDetails: S.optional(__S(2401, __c150, 1)),
          MultipathResilience: S.optional(__S(2426, __c151, 10)),
        }),
      ).annotate({ identifier: "CoreNetworkChangeValues" });
    case 12:
      return S.suspend(() =>
        S.Struct({
          Type: S.optional(S.String),
          Action: S.optional(S.String),
          Identifier: S.optional(S.String),
          PreviousValues: S.optional(__S(2427, __c151, 11)),
          NewValues: S.optional(__S(2427, __c151, 11)),
          IdentifierPath: S.optional(S.String),
        }),
      ).annotate({ identifier: "CoreNetworkChange" });
    case 13:
      return S.Array(__S(2428, __c151, 12));
    case 14:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkChanges: S.optional(__S(2429, __c151, 13)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetCoreNetworkChangeSetResponse" });
  }
}
function __c152(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String.pipe(T.HttpLabel("CoreNetworkId")),
          PolicyVersionId: S.optional(S.Number).pipe(T.HttpQuery("policyVersionId")),
          Alias: S.optional(S.String).pipe(T.HttpQuery("alias")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/core-networks/{CoreNetworkId}/core-network-policy" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCoreNetworkPolicyRequest" });
  }
}
function __c153(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          CustomerGatewayArns: S.optional(__S(2832, __c177, 0)).pipe(
            T.HttpQuery("customerGatewayArns"),
          ),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/global-networks/{GlobalNetworkId}/customer-gateway-associations",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCustomerGatewayAssociationsRequest" });
    case 1:
      return S.Array(__S(480, __c30, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          CustomerGatewayAssociations: S.optional(__S(2449, __c153, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetCustomerGatewayAssociationsResponse" });
  }
}
function __c154(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          DeviceIds: S.optional(__S(2832, __c177, 0)).pipe(T.HttpQuery("deviceIds")),
          SiteId: S.optional(S.String).pipe(T.HttpQuery("siteId")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/global-networks/{GlobalNetworkId}/devices" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDevicesRequest" });
    case 1:
      return S.Array(__S(1281, __c80, 1));
    case 2:
      return S.suspend(() =>
        S.Struct({ Devices: S.optional(__S(2465, __c154, 1)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "GetDevicesResponse" });
  }
}
function __c155(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AttachmentId: S.String.pipe(T.HttpLabel("AttachmentId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/direct-connect-gateway-attachments/{AttachmentId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDirectConnectGatewayAttachmentRequest" });
  }
}
function __c156(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          DeviceId: S.optional(S.String).pipe(T.HttpQuery("deviceId")),
          LinkId: S.optional(S.String).pipe(T.HttpQuery("linkId")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/global-networks/{GlobalNetworkId}/link-associations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetLinkAssociationsRequest" });
    case 1:
      return S.Array(__S(688, __c43, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          LinkAssociations: S.optional(__S(2497, __c156, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetLinkAssociationsResponse" });
  }
}
function __c157(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          LinkIds: S.optional(__S(2832, __c177, 0)).pipe(T.HttpQuery("linkIds")),
          SiteId: S.optional(S.String).pipe(T.HttpQuery("siteId")),
          Type: S.optional(S.String).pipe(T.HttpQuery("type")),
          Provider: S.optional(S.String).pipe(T.HttpQuery("provider")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/global-networks/{GlobalNetworkId}/links" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetLinksRequest" });
    case 1:
      return S.Array(__S(1409, __c88, 1));
    case 2:
      return S.suspend(() =>
        S.Struct({ Links: S.optional(__S(2513, __c157, 1)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "GetLinksResponse" });
  }
}
function __c158(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          ResourceType: S.optional(S.String).pipe(T.HttpQuery("resourceType")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/global-networks/{GlobalNetworkId}/network-resource-count",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetNetworkResourceCountsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ResourceType: S.optional(S.String), Count: S.optional(S.Number) }),
      ).annotate({ identifier: "NetworkResourceCount" });
    case 2:
      return S.Array(__S(2529, __c158, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          NetworkResourceCounts: S.optional(__S(2530, __c158, 2)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetNetworkResourceCountsResponse" });
  }
}
function __c159(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          CoreNetworkId: S.optional(S.String).pipe(T.HttpQuery("coreNetworkId")),
          RegisteredGatewayArn: S.optional(S.String).pipe(T.HttpQuery("registeredGatewayArn")),
          AwsRegion: S.optional(S.String).pipe(T.HttpQuery("awsRegion")),
          AccountId: S.optional(S.String).pipe(T.HttpQuery("accountId")),
          ResourceType: S.optional(S.String).pipe(T.HttpQuery("resourceType")),
          ResourceArn: S.optional(S.String).pipe(T.HttpQuery("resourceArn")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/global-networks/{GlobalNetworkId}/network-resource-relationships",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetNetworkResourceRelationshipsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ From: S.optional(S.String), To: S.optional(S.String) }),
      ).annotate({ identifier: "Relationship" });
    case 2:
      return S.Array(__S(2545, __c159, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Relationships: S.optional(__S(2546, __c159, 2)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetNetworkResourceRelationshipsResponse" });
  }
}
function __c160(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          CoreNetworkId: S.optional(S.String).pipe(T.HttpQuery("coreNetworkId")),
          RegisteredGatewayArn: S.optional(S.String).pipe(T.HttpQuery("registeredGatewayArn")),
          AwsRegion: S.optional(S.String).pipe(T.HttpQuery("awsRegion")),
          AccountId: S.optional(S.String).pipe(T.HttpQuery("accountId")),
          ResourceType: S.optional(S.String).pipe(T.HttpQuery("resourceType")),
          ResourceArn: S.optional(S.String).pipe(T.HttpQuery("resourceArn")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/global-networks/{GlobalNetworkId}/network-resources" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetNetworkResourcesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          RegisteredGatewayArn: S.optional(S.String),
          CoreNetworkId: S.optional(S.String),
          AwsRegion: S.optional(S.String),
          AccountId: S.optional(S.String),
          ResourceType: S.optional(S.String),
          ResourceId: S.optional(S.String),
          ResourceArn: S.optional(S.String),
          Definition: S.optional(S.String),
          DefinitionTimestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Tags: S.optional(__S(2849, __c178, 1)),
          Metadata: S.optional(__S(2048, __c128, 0)),
        }),
      ).annotate({ identifier: "NetworkResource" });
    case 2:
      return S.Array(__S(2561, __c160, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          NetworkResources: S.optional(__S(2562, __c160, 2)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetNetworkResourcesResponse" });
  }
}
function __c161(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.optional(S.String),
          SegmentName: S.optional(S.String),
          EdgeLocation: S.optional(S.String),
        }),
      ).annotate({ identifier: "CoreNetworkSegmentEdgeIdentifier" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.optional(S.String),
          NetworkFunctionGroupName: S.optional(S.String),
          EdgeLocation: S.optional(S.String),
        }),
      ).annotate({ identifier: "CoreNetworkNetworkFunctionGroupIdentifier" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          TransitGatewayRouteTableArn: S.optional(S.String),
          CoreNetworkSegmentEdge: S.optional(__S(2576, __c161, 0)),
          CoreNetworkNetworkFunctionGroup: S.optional(__S(2577, __c161, 1)),
        }),
      ).annotate({ identifier: "RouteTableIdentifier" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          RouteTableIdentifier: __S(2578, __c161, 2),
          ExactCidrMatches: S.optional(__S(2832, __c177, 0)),
          LongestPrefixMatches: S.optional(__S(2832, __c177, 0)),
          SubnetOfMatches: S.optional(__S(2832, __c177, 0)),
          SupernetOfMatches: S.optional(__S(2832, __c177, 0)),
          PrefixListIds: S.optional(__S(2832, __c177, 0)),
          States: S.optional(__S(2592, __c162, 0)),
          Types: S.optional(__S(2592, __c162, 0)),
          DestinationFilters: S.optional(__S(2608, __c163, 0)),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/global-networks/{GlobalNetworkId}/network-routes" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetNetworkRoutesRequest" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          RouteTableArn: S.optional(S.String),
          CoreNetworkSegmentEdge: S.optional(__S(2576, __c161, 0)),
          CoreNetworkNetworkFunctionGroup: S.optional(__S(2577, __c161, 1)),
          RouteTableType: S.optional(S.String),
          RouteTableTimestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          NetworkRoutes: S.optional(__S(2596, __c162, 4)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetNetworkRoutesResponse" });
  }
}
function __c162(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkAttachmentId: S.optional(S.String),
          TransitGatewayAttachmentId: S.optional(S.String),
          SegmentName: S.optional(S.String),
          NetworkFunctionGroupName: S.optional(S.String),
          EdgeLocation: S.optional(S.String),
          ResourceType: S.optional(S.String),
          ResourceId: S.optional(S.String),
        }),
      ).annotate({ identifier: "NetworkRouteDestination" });
    case 2:
      return S.Array(__S(2593, __c162, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          DestinationCidrBlock: S.optional(S.String),
          Destinations: S.optional(__S(2594, __c162, 2)),
          PrefixListId: S.optional(S.String),
          State: S.optional(S.String),
          Type: S.optional(S.String),
          IsOverlappingRoute: S.optional(S.Boolean),
          DryRunChangeState: S.optional(S.String),
        }),
      ).annotate({ identifier: "NetworkRoute" });
    case 4:
      return S.Array(__S(2595, __c162, 3));
  }
}
function __c163(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ __S(2832, __c177, 0).pipe(S.optional));
  }
}
function __c164(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Name: S.String, Message: S.String })).annotate({
        identifier: "ValidationExceptionField",
      });
    case 1:
      return S.Array(__S(2624, __c164, 0));
  }
}
function __c165(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ NetworkScopeId: S.String.pipe(T.HttpLabel("NetworkScopeId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/network-scopes/{NetworkScopeId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ NetworkAgentRegional: { value: true } }),
          ),
        ),
      ).annotate({ identifier: "GetNetworkScopeRequest" });
  }
}
function __c166(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          CoreNetworkId: S.optional(S.String).pipe(T.HttpQuery("coreNetworkId")),
          RegisteredGatewayArn: S.optional(S.String).pipe(T.HttpQuery("registeredGatewayArn")),
          AwsRegion: S.optional(S.String).pipe(T.HttpQuery("awsRegion")),
          AccountId: S.optional(S.String).pipe(T.HttpQuery("accountId")),
          ResourceType: S.optional(S.String).pipe(T.HttpQuery("resourceType")),
          ResourceArn: S.optional(S.String).pipe(T.HttpQuery("resourceArn")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/global-networks/{GlobalNetworkId}/network-telemetry" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetNetworkTelemetryRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Type: S.optional(S.String),
          Status: S.optional(S.String),
          Timestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ConnectionHealth" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          RegisteredGatewayArn: S.optional(S.String),
          CoreNetworkId: S.optional(S.String),
          AwsRegion: S.optional(S.String),
          AccountId: S.optional(S.String),
          ResourceType: S.optional(S.String),
          ResourceId: S.optional(S.String),
          ResourceArn: S.optional(S.String),
          Address: S.optional(S.String),
          Health: S.optional(__S(2657, __c166, 1)),
        }),
      ).annotate({ identifier: "NetworkTelemetry" });
    case 3:
      return S.Array(__S(2658, __c166, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          NetworkTelemetry: S.optional(__S(2659, __c166, 3)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetNetworkTelemetryResponse" });
  }
}
function __c167(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String.pipe(T.HttpLabel("ResourceArn")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/resource-policy/{ResourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetResourcePolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({ PolicyDocument: S.optional(S.String) })).annotate({
        identifier: "GetResourcePolicyResponse",
      });
  }
}
function __c168(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          RouteAnalysisId: S.String.pipe(T.HttpLabel("RouteAnalysisId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/global-networks/{GlobalNetworkId}/route-analyses/{RouteAnalysisId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRouteAnalysisRequest" });
  }
}
function __c169(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TransitGatewayAttachmentArn: S.optional(S.String),
          TransitGatewayArn: S.optional(S.String),
          IpAddress: S.optional(S.String),
        }),
      ).annotate({ identifier: "RouteAnalysisEndpointOptions" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ResultCode: S.optional(S.String),
          ReasonCode: S.optional(S.String),
          ReasonContext: S.optional(__S(2048, __c128, 0)),
        }),
      ).annotate({ identifier: "RouteAnalysisCompletion" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          RegisteredGatewayArn: S.optional(S.String),
          ResourceArn: S.optional(S.String),
          ResourceType: S.optional(S.String),
          Definition: S.optional(S.String),
          NameTag: S.optional(S.String),
          IsMiddlebox: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "NetworkResourceSummary" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          Sequence: S.optional(S.Number),
          Resource: S.optional(__S(2706, __c169, 2)),
          DestinationCidrBlock: S.optional(S.String),
        }),
      ).annotate({ identifier: "PathComponent" });
    case 4:
      return S.Array(__S(2707, __c169, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          CompletionStatus: S.optional(__S(2705, __c169, 1)),
          Path: S.optional(__S(2708, __c169, 4)),
        }),
      ).annotate({ identifier: "RouteAnalysisPath" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.optional(S.String),
          OwnerAccountId: S.optional(S.String),
          RouteAnalysisId: S.optional(S.String),
          StartTimestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Status: S.optional(S.String),
          Source: S.optional(__S(2704, __c169, 0)),
          Destination: S.optional(__S(2704, __c169, 0)),
          IncludeReturnPath: S.optional(S.Boolean),
          UseMiddleboxes: S.optional(S.Boolean),
          ForwardPath: S.optional(__S(2709, __c169, 5)),
          ReturnPath: S.optional(__S(2709, __c169, 5)),
        }),
      ).annotate({ identifier: "RouteAnalysis" });
    case 7:
      return S.suspend(() =>
        S.Struct({ RouteAnalysis: S.optional(__S(2710, __c169, 6)) }),
      ).annotate({ identifier: "GetRouteAnalysisResponse" });
  }
}
function __c170(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          SiteIds: S.optional(__S(2832, __c177, 0)).pipe(T.HttpQuery("siteIds")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/global-networks/{GlobalNetworkId}/sites" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSitesRequest" });
    case 1:
      return S.Array(__S(1488, __c93, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ Sites: S.optional(__S(2721, __c170, 1)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "GetSitesResponse" });
  }
}
function __c171(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AttachmentId: S.String.pipe(T.HttpLabel("AttachmentId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/site-to-site-vpn-attachments/{AttachmentId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSiteToSiteVpnAttachmentRequest" });
  }
}
function __c172(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SseConnectId: S.String.pipe(T.HttpLabel("SseConnectId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/sse-connects/{SseConnectId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSseConnectRequest" });
  }
}
function __c173(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AttachmentId: S.String.pipe(T.HttpLabel("AttachmentId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/sse-connect-attachments/{AttachmentId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSseConnectAttachmentRequest" });
  }
}
function __c174(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SseConnectId: S.String.pipe(T.HttpLabel("SseConnectId")),
          RegionName: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          DestinationFilters: S.optional(__S(2608, __c163, 0)),
          ExactCidrMatches: S.optional(__S(2832, __c177, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/sse-connects/{SseConnectId}/routes" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSseConnectRoutesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SseRegion: S.optional(S.String),
          SseVendor: S.optional(S.String),
          SseRouteType: S.optional(S.String),
        }),
      ).annotate({ identifier: "SseRouteSseDestination" });
    case 2:
      return S.suspend(() =>
        S.Struct({ SseConnectTransitGatewayAttachmentId: S.optional(S.String) }),
      ).annotate({ identifier: "SseRouteTransitGatewayDestination" });
    case 3:
      return S.suspend(() =>
        S.Struct({ SseConnectCoreNetworkAttachmentId: S.optional(S.String) }),
      ).annotate({ identifier: "SseRouteCoreNetworkDestination" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          SseDestination: S.optional(__S(2785, __c174, 1)),
          TransitGatewayDestination: S.optional(__S(2786, __c174, 2)),
          CoreNetworkDestination: S.optional(__S(2787, __c174, 3)),
        }),
      ).annotate({ identifier: "SseConnectRouteDestination" });
    case 5:
      return S.Array(__S(2788, __c174, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          DestinationCidrBlock: S.optional(S.String),
          Destinations: S.optional(__S(2789, __c174, 5)),
          Source: S.optional(S.String),
        }),
      ).annotate({ identifier: "SseConnectRoute" });
    case 7:
      return S.Array(__S(2790, __c174, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({ Routes: __S(2791, __c174, 7), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "GetSseConnectRoutesResponse" });
  }
}
function __c175(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SseConnectTransitGatewayAttachmentId: S.String.pipe(
            T.HttpLabel("SseConnectTransitGatewayAttachmentId"),
          ),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/sse-connect-tgw-attachments/{SseConnectTransitGatewayAttachmentId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSseConnectTransitGatewayAttachmentRequest" });
  }
}
function __c176(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AttachmentId: S.String.pipe(T.HttpLabel("AttachmentId")) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/attachments/{AttachmentId}/accept" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AcceptAttachmentRequest" });
  }
}
function __c177(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c178(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Key: S.optional(S.String), Value: S.optional(S.String) }),
      ).annotate({ identifier: "Tag" });
    case 1:
      return S.Array(__S(2848, __c178, 0));
  }
}
function __c179(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Code: S.optional(S.String),
          Message: S.optional(S.String),
          ResourceArn: S.optional(S.String),
          RequestId: S.optional(S.String),
        }),
      ).annotate({ identifier: "AttachmentError" });
    case 1:
      return S.Array(__S(2864, __c179, 0));
  }
}
function __c180(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Tags: S.optional(__S(2849, __c178, 1)),
          AttachmentPolicyRuleNumber: S.optional(S.Number),
          SegmentName: S.optional(S.String),
        }),
      ).annotate({ identifier: "ProposedSegmentChange" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Tags: S.optional(__S(2849, __c178, 1)),
          AttachmentPolicyRuleNumber: S.optional(S.Number),
          NetworkFunctionGroupName: S.optional(S.String),
        }),
      ).annotate({ identifier: "ProposedNetworkFunctionGroupChange" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.optional(S.String),
          CoreNetworkArn: S.optional(S.String),
          AttachmentId: S.optional(S.String),
          OwnerAccountId: S.optional(S.String),
          AttachmentType: S.optional(S.String),
          State: S.optional(S.String),
          EdgeLocation: S.optional(S.String),
          EdgeLocations: S.optional(__S(2832, __c177, 0)),
          ResourceArn: S.optional(S.String),
          AttachmentPolicyRuleNumber: S.optional(S.Number),
          SegmentName: S.optional(S.String),
          NetworkFunctionGroupName: S.optional(S.String),
          NatGatewaySupport: S.optional(S.String),
          NatSystemRouteSupport: S.optional(S.Boolean),
          Tags: S.optional(__S(2849, __c178, 1)),
          ProposedSegmentChange: S.optional(__S(2880, __c180, 0)),
          ProposedNetworkFunctionGroupChange: S.optional(__S(2881, __c180, 1)),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastModificationErrors: S.optional(__S(2865, __c179, 1)),
        }),
      ).annotate({ identifier: "Attachment" });
  }
}
function __c181(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Attachment: S.optional(__S(2882, __c180, 2)) })).annotate({
        identifier: "AcceptAttachmentResponse",
      });
  }
}
function __c182(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          TransitGatewayConnectPeerArns: S.optional(__S(2832, __c177, 0)).pipe(
            T.HttpQuery("transitGatewayConnectPeerArns"),
          ),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/global-networks/{GlobalNetworkId}/transit-gateway-connect-peer-associations",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetTransitGatewayConnectPeerAssociationsRequest" });
    case 1:
      return S.Array(__S(960, __c60, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          TransitGatewayConnectPeerAssociations: S.optional(__S(2913, __c182, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetTransitGatewayConnectPeerAssociationsResponse" });
  }
}
function __c183(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PeeringId: S.String.pipe(T.HttpLabel("PeeringId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/transit-gateway-peerings/{PeeringId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetTransitGatewayPeeringRequest" });
  }
}
function __c184(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalNetworkId: S.String.pipe(T.HttpLabel("GlobalNetworkId")),
          TransitGatewayArns: S.optional(__S(2832, __c177, 0)).pipe(
            T.HttpQuery("transitGatewayArns"),
          ),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/global-networks/{GlobalNetworkId}/transit-gateway-registrations",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetTransitGatewayRegistrationsRequest" });
    case 1:
      return S.Array(__S(2112, __c132, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          TransitGatewayRegistrations: S.optional(__S(2945, __c184, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetTransitGatewayRegistrationsResponse" });
  }
}
function __c185(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AttachmentId: S.String.pipe(T.HttpLabel("AttachmentId")) }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/transit-gateway-route-table-attachments/{AttachmentId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetTransitGatewayRouteTableAttachmentRequest" });
  }
}
function __c186(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AttachmentId: S.String.pipe(T.HttpLabel("AttachmentId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/vpc-attachments/{AttachmentId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetVpcAttachmentRequest" });
  }
}
function __c187(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.optional(S.String),
          AttachmentId: S.optional(S.String),
          Filters: S.optional(__S(2608, __c163, 0)),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/nat-configurations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAttachmentNatConfigurationsRequest" });
    case 1:
      return S.Array(__S(3010, __c188, 2));
    case 2:
      return S.suspend(() =>
        S.Struct({
          AttachmentNatConfigurations: __S(2993, __c187, 1),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListAttachmentNatConfigurationsResponse" });
  }
}
function __c188(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RuleNumber: S.optional(S.Number),
          MatchSourceCidr: S.optional(S.String),
          NatCidr: S.optional(S.String),
          State: S.optional(S.String),
        }),
      ).annotate({ identifier: "NatRule" });
    case 1:
      return S.Array(__S(3008, __c188, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          AttachmentId: S.optional(S.String),
          NatGatewaySupport: S.optional(S.String),
          NatSystemRouteSupport: S.optional(S.Boolean),
          NatGatewayRules: S.optional(__S(3009, __c188, 1)),
        }),
      ).annotate({ identifier: "AttachmentNatConfiguration" });
  }
}
function __c189(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.String.pipe(T.HttpLabel("CoreNetworkId")),
          AttachmentId: S.optional(S.String).pipe(T.HttpQuery("attachmentId")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/routing-policy-label/core-network/{CoreNetworkId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAttachmentRoutingPolicyAssociationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AttachmentId: S.optional(S.String),
          PendingRoutingPolicies: S.optional(__S(2832, __c177, 0)),
          AssociatedRoutingPolicies: S.optional(__S(2832, __c177, 0)),
          RoutingPolicyLabel: S.optional(S.String),
        }),
      ).annotate({ identifier: "AttachmentRoutingPolicyAssociationSummary" });
    case 2:
      return S.Array(__S(3025, __c189, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          AttachmentRoutingPolicyAssociations: S.optional(__S(3026, __c189, 2)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListAttachmentRoutingPolicyAssociationsResponse" });
  }
}
function __c190(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.optional(S.String).pipe(T.HttpQuery("coreNetworkId")),
          AttachmentType: S.optional(S.String).pipe(T.HttpQuery("attachmentType")),
          EdgeLocation: S.optional(S.String).pipe(T.HttpQuery("edgeLocation")),
          State: S.optional(S.String).pipe(T.HttpQuery("state")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/attachments" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListAttachmentsRequest" });
    case 1:
      return S.Array(__S(2882, __c180, 2));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Attachments: S.optional(__S(3041, __c190, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListAttachmentsResponse" });
  }
}
function __c191(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.optional(S.String).pipe(T.HttpQuery("coreNetworkId")),
          ConnectAttachmentId: S.optional(S.String).pipe(T.HttpQuery("connectAttachmentId")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/connect-peers" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListConnectPeersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CoreNetworkId: S.optional(S.String),
          ConnectAttachmentId: S.optional(S.String),
          ConnectPeerId: S.optional(S.String),
          EdgeLocation: S.optional(S.String),
          ConnectPeerState: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Tags: S.optional(__S(2849, __c178, 1)),
          SubnetArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "ConnectPeerSummary" });
    case 2:
      return S.Array(__S(3057, __c191, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          ConnectPeers: S.optional(__S(3058, __c191, 2)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListConnectPeersResponse" });
  }
}
function __c192(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ContextStoreId: S.String.pipe(T.HttpLabel("ContextStoreId")),
          FromVersionId: S.String.pipe(T.HttpQuery("fromVersionId")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/context-stores/{ContextStoreId}/context-changes" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListContextChangesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ChangeType: S.optional(S.String), Context: S.optional(__S(3088, __c193, 0)) }),
      ).annotate({ identifier: "ContextChange" });
    case 2:
      return S.Array(__S(3073, __c192, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          ContextChanges: S.optional(__S(3074, __c192, 2)),
          FromVersionId: S.optional(S.String),
          ToVersionId: S.optional(S.String),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListContextChangesResponse" });
  }
}
function __c193(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ContextId: S.optional(S.String),
          ContextType: S.optional(S.String),
          SegmentType: S.optional(S.String),
          PublicId: S.optional(S.String),
          Region: S.optional(S.String),
          AvailabilityZone: S.optional(S.String),
          AttachmentType: S.optional(S.String),
        }),
      ).annotate({ identifier: "ContextEntry" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
