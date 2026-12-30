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
const ns = /*@__PURE__*/ T.XmlNamespace("http://workspaces.amazonaws.com/api/v1");
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "WorkSpaces",
  serviceShapeName: "WorkspacesService",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "workspaces" });
const ver = /*@__PURE__*/ T.ServiceVersion("2015-04-08");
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
              `https://workspaces-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(
              `https://workspaces-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            );
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(
              `https://workspaces.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://workspaces.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://workspaces.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "WorkSpaces",
  service: "WorkSpaces",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()("AccessDeniedException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withAuthError) {}
export class ApplicationNotSupportedException
  extends /*@__PURE__*/ S.TaggedError<ApplicationNotSupportedException>()(
    "ApplicationNotSupportedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class ComputeNotCompatibleException
  extends /*@__PURE__*/ S.TaggedError<ComputeNotCompatibleException>()(
    "ComputeNotCompatibleException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()("ConflictException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
    ResourceId: /*@__PURE__*/ S.optional(S.String),
  }) {}
export class IncompatibleApplicationsException
  extends /*@__PURE__*/ S.TaggedError<IncompatibleApplicationsException>()(
    "IncompatibleApplicationsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()("InternalServerException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InvalidParameterCombinationException
  extends /*@__PURE__*/ S.TaggedError<InvalidParameterCombinationException>()(
    "InvalidParameterCombinationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class InvalidParameterValuesException
  extends /*@__PURE__*/ S.TaggedError<InvalidParameterValuesException>()(
    "InvalidParameterValuesException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class InvalidResourceStateException
  extends /*@__PURE__*/ S.TaggedError<InvalidResourceStateException>()(
    "InvalidResourceStateException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class OperatingSystemNotCompatibleException
  extends /*@__PURE__*/ S.TaggedError<OperatingSystemNotCompatibleException>()(
    "OperatingSystemNotCompatibleException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class OperationInProgressException
  extends /*@__PURE__*/ S.TaggedError<OperationInProgressException>()(
    "OperationInProgressException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class OperationNotSupportedException
  extends /*@__PURE__*/ S.TaggedError<OperationNotSupportedException>()(
    "OperationNotSupportedException",
    {
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      reason: /*@__PURE__*/ S.optional(S.String),
    },
  ) {}
export class PolicyApplyFailedException
  extends /*@__PURE__*/ S.TaggedError<PolicyApplyFailedException>()("PolicyApplyFailedException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class ResourceAlreadyExistsException
  extends /*@__PURE__*/ S.TaggedError<ResourceAlreadyExistsException>()(
    "ResourceAlreadyExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ).pipe(C.withAlreadyExistsError) {}
export class ResourceAssociatedException
  extends /*@__PURE__*/ S.TaggedError<ResourceAssociatedException>()(
    "ResourceAssociatedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class ResourceCreationFailedException
  extends /*@__PURE__*/ S.TaggedError<ResourceCreationFailedException>()(
    "ResourceCreationFailedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class ResourceInUseException
  extends /*@__PURE__*/ S.TaggedError<ResourceInUseException>()("ResourceInUseException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
    ResourceId: /*@__PURE__*/ S.optional(S.String),
  }) {}
export class ResourceLimitExceededException
  extends /*@__PURE__*/ S.TaggedError<ResourceLimitExceededException>()(
    "ResourceLimitExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()("ResourceNotFoundException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
    ResourceId: /*@__PURE__*/ S.optional(S.String),
    ResourceType: /*@__PURE__*/ S.optional(S.String),
  }) {}
export class ResourceUnavailableException
  extends /*@__PURE__*/ S.TaggedError<ResourceUnavailableException>()(
    "ResourceUnavailableException",
    {
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      ResourceId: /*@__PURE__*/ S.optional(S.String),
    },
  ) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      ResourceId: /*@__PURE__*/ S.optional(S.String),
      ResourceType: /*@__PURE__*/ S.optional(S.String),
      ServiceCode: /*@__PURE__*/ S.optional(S.String),
      QuotaCode: /*@__PURE__*/ S.optional(S.String),
    },
  ) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()("ThrottlingException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withThrottlingError, C.withRetryableError) {}
export class UnsupportedNetworkConfigurationException
  extends /*@__PURE__*/ S.TaggedError<UnsupportedNetworkConfigurationException>()(
    "UnsupportedNetworkConfigurationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class UnsupportedWorkspaceConfigurationException
  extends /*@__PURE__*/ S.TaggedError<UnsupportedWorkspaceConfigurationException>()(
    "UnsupportedWorkspaceConfigurationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()("ValidationException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class WorkspacesDefaultRoleNotFoundException
  extends /*@__PURE__*/ S.TaggedError<WorkspacesDefaultRoleNotFoundException>()(
    "WorkspacesDefaultRoleNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export type LinkId = string;
export type ClientToken = string;
export interface AcceptAccountLinkInvitationRequest {
  LinkId: string;
  ClientToken?: string | undefined;
}
export type AccountLinkStatusEnum =
  | "LINKED"
  | "LINKING_FAILED"
  | "LINK_NOT_FOUND"
  | "PENDING_ACCEPTANCE_BY_TARGET_ACCOUNT"
  | "REJECTED"
  | (string & {});
export type AwsAccount = string;
export interface AccountLink {
  AccountLinkId?: string | undefined;
  AccountLinkStatus?: AccountLinkStatusEnum | undefined;
  SourceAccountId?: string | undefined;
  TargetAccountId?: string | undefined;
}
export interface AcceptAccountLinkInvitationResult {
  AccountLink?: AccountLink | undefined;
}
export type ModelId = string;
export type AccountModelIdList = string[];
export interface AssociateAccountModelsRequest {
  ModelIds: string[];
}
export interface AssociateAccountModelsResult {}
export type WorkspaceId = string;
export type AgentEnforcedPolicyId = string;
export interface AssociateAgentEnforcedPolicyRequest {
  WorkspaceId: string;
  PolicyId: string;
}
export interface AssociateAgentEnforcedPolicyResult {}
export type ConnectionAliasId = string;
export type NonEmptyString = string;
export interface AssociateConnectionAliasRequest {
  AliasId: string;
  ResourceId: string;
}
export type ConnectionIdentifier = string;
export interface AssociateConnectionAliasResult {
  ConnectionIdentifier?: string | undefined;
}
export type DirectoryId = string;
export type IpGroupId = string;
export type IpGroupIdList = string[];
export interface AssociateIpGroupsRequest {
  DirectoryId: string;
  GroupIds: string[];
}
export interface AssociateIpGroupsResult {}
export type AgenticConnectorId = string;
export type WorkspaceAgenticConnectorIdList = string[];
export interface AssociateWorkspaceAgenticConnectorsRequest {
  WorkspaceId: string;
  AgenticConnectorIds: string[];
}
export interface AssociateWorkspaceAgenticConnectorsResult {}
export type AgenticContextId = string;
export type WorkspaceAgenticContextIdList = string[];
export interface AssociateWorkspaceAgenticContextsRequest {
  WorkspaceId: string;
  AgenticContextIds: string[];
}
export interface AssociateWorkspaceAgenticContextsResult {}
export type WorkSpaceApplicationId = string;
export interface AssociateWorkspaceApplicationRequest {
  WorkspaceId: string;
  ApplicationId: string;
}
export type WorkSpaceAssociatedResourceType = "APPLICATION" | (string & {});
export type AssociationState =
  | "PENDING_INSTALL"
  | "PENDING_INSTALL_DEPLOYMENT"
  | "PENDING_UNINSTALL"
  | "PENDING_UNINSTALL_DEPLOYMENT"
  | "INSTALLING"
  | "UNINSTALLING"
  | "ERROR"
  | "COMPLETED"
  | "REMOVED"
  | (string & {});
export type AssociationErrorCode =
  | "ValidationError.InsufficientDiskSpace"
  | "ValidationError.InsufficientMemory"
  | "ValidationError.UnsupportedOperatingSystem"
  | "DeploymentError.InternalServerError"
  | "DeploymentError.WorkspaceUnreachable"
  | "ValidationError.ApplicationOldVersionExists"
  | (string & {});
export type String2048 = string;
export interface AssociationStateReason {
  ErrorCode?: AssociationErrorCode | undefined;
  ErrorMessage?: string | undefined;
}
export interface WorkspaceResourceAssociation {
  AssociatedResourceId?: string | undefined;
  AssociatedResourceType?: WorkSpaceAssociatedResourceType | undefined;
  Created?: Date | undefined;
  LastUpdatedTime?: Date | undefined;
  State?: AssociationState | undefined;
  StateReason?: AssociationStateReason | undefined;
  WorkspaceId?: string | undefined;
}
export interface AssociateWorkspaceApplicationResult {
  Association?: WorkspaceResourceAssociation | undefined;
}
export type WorkspaceEnforcedPolicyId = string;
export interface AssociateWorkspaceEnforcedPolicyRequest {
  WorkspaceId: string;
  PolicyId: string;
}
export interface AssociateWorkspaceEnforcedPolicyResult {}
export type WorkspaceModelIdList = string[];
export interface AssociateWorkspaceModelsRequest {
  WorkspaceId: string;
  ModelIds: string[];
}
export interface AssociateWorkspaceModelsResult {}
export type IpRule = string;
export type IpRuleDesc = string;
export interface IpRuleItem {
  ipRule?: string | undefined;
  ruleDesc?: string | undefined;
}
export type IpRuleList = IpRuleItem[];
export interface AuthorizeIpRulesRequest {
  GroupId: string;
  UserRules: IpRuleItem[];
}
export interface AuthorizeIpRulesResult {}
export type AgentEnforcedPolicyLookupIdList = string[];
export interface BatchGetAgentEnforcedPolicyRequest {
  PolicyIds: string[];
}
export type EnforcedPolicyName = string;
export type EnforcedPolicyBody = redacted.Redacted<string>;
export type ResourceOwnerType = "SELF" | "AMAZON" | (string & {});
export interface AgentEnforcedPolicy {
  Id: string;
  Name: string;
  PolicyBody: redacted.Redacted<string>;
  CreatedAt: Date;
  Owner: ResourceOwnerType;
}
export type AgentEnforcedPolicyList = AgentEnforcedPolicy[];
export type AgentEnforcedPolicyErrorCode = "NOT_FOUND" | (string & {});
export type AgenticBatchErrorMessage = string;
export interface AgentEnforcedPolicyError {
  PolicyId: string;
  ErrorCode: AgentEnforcedPolicyErrorCode;
  Message: string;
}
export type AgentEnforcedPolicyErrorList = AgentEnforcedPolicyError[];
export interface BatchGetAgentEnforcedPolicyResult {
  Policies: AgentEnforcedPolicy[];
  Errors: AgentEnforcedPolicyError[];
}
export type AgenticConnectorLookupIdList = string[];
export interface BatchGetAgenticConnectorRequest {
  AgenticConnectorIds: string[];
}
export type AgenticConnectorName = string;
export type AgenticConnectorDescription = string;
export type AgenticConnectorServerType = "HOSTED" | "LOCAL" | (string & {});
export type AgenticConnectorUrl = string;
export type AgenticConnectorCommand = string;
export type AgenticConnectorArgument = string;
export type AgenticConnectorArguments = string[];
export type AgenticConnectorAuthType = "OAUTH" | "API_KEY" | "NONE" | (string & {});
export type OAuthClientId = string;
export type SecretsManagerArn = string;
export type OAuthScope = string;
export type OAuthScopes = string[];
export interface AgenticConnectorOAuthConfig {
  ClientId?: string | undefined;
  ClientSecretArn?: string | undefined;
  Scopes?: string[] | undefined;
  AuthorizationUrl?: string | undefined;
  TokenUrl?: string | undefined;
}
export type AgenticConnectorToolName = string;
export type AgenticConnectorToolNames = string[];
export type AgenticConnectorActivationStatus =
  | "ACTIVATED"
  | "DEACTIVATED"
  | "PENDING"
  | "PENDING_DELETE"
  | "ACTIVATION_ERROR"
  | "DEACTIVATION_ERROR"
  | (string & {});
export interface AgenticConnector {
  Id: string;
  Name: string;
  Description?: string | undefined;
  ServerType: AgenticConnectorServerType;
  Url?: string | undefined;
  Command?: string | undefined;
  Args?: string[] | undefined;
  AuthType: AgenticConnectorAuthType;
  OAuthConfig?: AgenticConnectorOAuthConfig | undefined;
  ApiKeySecretArn?: string | undefined;
  AllowedTools?: string[] | undefined;
  BlockedTools?: string[] | undefined;
  CreatedAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
  ActivationStatus: AgenticConnectorActivationStatus;
}
export type AgenticConnectorDetailList = AgenticConnector[];
export type AgenticConnectorErrorCode = "NOT_FOUND" | (string & {});
export interface AgenticConnectorError {
  AgenticConnectorId: string;
  ErrorCode: AgenticConnectorErrorCode;
  Message: string;
}
export type AgenticConnectorErrorList = AgenticConnectorError[];
export interface BatchGetAgenticConnectorResult {
  Connectors: AgenticConnector[];
  Errors: AgenticConnectorError[];
}
export type AgenticContextLookupIdList = string[];
export interface BatchGetAgenticContextMetadataRequest {
  AgenticContextIds: string[];
}
export type AgenticContextName = string;
export type AgenticContextDescription = string;
export type AgenticContextType = "STEERING" | "SKILL" | "WORKFLOW" | (string & {});
export type AgenticContextTargetFilePath = string;
export type AgenticContextBodySizeBytes = number;
export interface AgenticContextMetadata {
  Id: string;
  Name: string;
  Description?: string | undefined;
  ContextType: AgenticContextType;
  TargetFilePath: string;
  ContextBodySizeBytes?: number | undefined;
  CreatedAt: Date;
  UpdatedAt: Date;
}
export type AgenticContextMetadataList = AgenticContextMetadata[];
export type AgenticContextErrorCode = "NOT_FOUND" | (string & {});
export interface AgenticContextError {
  AgenticContextId: string;
  ErrorCode: AgenticContextErrorCode;
  Message: string;
}
export type AgenticContextErrorList = AgenticContextError[];
export interface BatchGetAgenticContextMetadataResult {
  AgenticContextMetadata: AgenticContextMetadata[];
  Errors: AgenticContextError[];
}
export type AgenticPersonaConfigurationId = string;
export type AgenticPersonaConfigurationLookupIdList = string[];
export interface BatchGetAgenticPersonaConfigurationRequest {
  AgenticPersonaConfigurationIds: string[];
}
export type AgenticPersonaConfigurationName = string;
export type AgenticPersonaConfigurationDescription = string;
export type AgentRuntimeId = string;
export type AgenticModelIdList = string[];
export type AgenticConnectorIdList = string[];
export type AgenticContextIdList = string[];
export type AgenticManagementMode = "SELF_MANAGED" | "AMAZON_MANAGED" | (string & {});
export interface AgenticPersonaConfiguration {
  Id: string;
  Name: string;
  Description?: string | undefined;
  AgentRuntimeId: string;
  ModelIds: string[];
  AgenticConnectorIds?: string[] | undefined;
  AgenticContextIds?: string[] | undefined;
  CreatedAt: Date;
  WorkspaceEnforcedPolicyId?: string | undefined;
  AgentEnforcedPolicyId?: string | undefined;
  AgenticManagementMode?: AgenticManagementMode | undefined;
}
export type AgenticPersonaConfigurationList = AgenticPersonaConfiguration[];
export type AgenticPersonaConfigurationErrorCode = "NOT_FOUND" | (string & {});
export interface AgenticPersonaConfigurationError {
  AgenticPersonaConfigurationId: string;
  ErrorCode: AgenticPersonaConfigurationErrorCode;
  Message: string;
}
export type AgenticPersonaConfigurationErrorList = AgenticPersonaConfigurationError[];
export interface BatchGetAgenticPersonaConfigurationResult {
  AgenticPersonaConfigurations: AgenticPersonaConfiguration[];
  Errors: AgenticPersonaConfigurationError[];
}
export type AgentRuntimeLookupIdList = string[];
export interface BatchGetAgentRuntimeRequest {
  AgentRuntimeIds: string[];
}
export type AgentRuntimeName = string;
export interface AgentRuntime {
  Id: string;
  Name: string;
}
export type AgentRuntimeList = AgentRuntime[];
export type AgentRuntimeErrorCode = "NOT_FOUND" | (string & {});
export interface AgentRuntimeError {
  AgentRuntimeId: string;
  ErrorCode: AgentRuntimeErrorCode;
  Message: string;
}
export type AgentRuntimeErrorList = AgentRuntimeError[];
export interface BatchGetAgentRuntimeResult {
  AgentRuntimes: AgentRuntime[];
  Errors: AgentRuntimeError[];
}
export type ModelLookupIdList = string[];
export interface BatchGetModelRequest {
  ModelIds: string[];
}
export type ModelName = string;
export interface Model {
  ModelId: string;
  Name: string;
}
export type ModelList = Model[];
export type ModelErrorCode = "NOT_FOUND" | (string & {});
export interface ModelError {
  ModelId: string;
  ErrorCode: ModelErrorCode;
  Message: string;
}
export type ModelErrorList = ModelError[];
export interface BatchGetModelResult {
  Models: Model[];
  Errors: ModelError[];
}
export type WorkspaceEnforcedPolicyLookupIdList = string[];
export interface BatchGetWorkspaceEnforcedPolicyRequest {
  PolicyIds: string[];
}
export interface WorkspaceEnforcedPolicy {
  Id: string;
  Name: string;
  PolicyBody: redacted.Redacted<string>;
  CreatedAt: Date;
  Owner: ResourceOwnerType;
}
export type WorkspaceEnforcedPolicyList = WorkspaceEnforcedPolicy[];
export type WorkspaceEnforcedPolicyErrorCode = "NOT_FOUND" | (string & {});
export interface WorkspaceEnforcedPolicyError {
  PolicyId: string;
  ErrorCode: WorkspaceEnforcedPolicyErrorCode;
  Message: string;
}
export type WorkspaceEnforcedPolicyErrorList = WorkspaceEnforcedPolicyError[];
export interface BatchGetWorkspaceEnforcedPolicyResult {
  Policies: WorkspaceEnforcedPolicy[];
  Errors: WorkspaceEnforcedPolicyError[];
}
export type WorkspaceImageName = string;
export type WorkspaceImageDescription = string;
export type WorkspaceImageId = string;
export type Region = string;
export type TagKey = string;
export type TagValue = string;
export interface Tag {
  Key: string;
  Value?: string | undefined;
}
export type TagList = Tag[];
export interface CopyWorkspaceImageRequest {
  Name: string;
  Description?: string | undefined;
  SourceImageId: string;
  SourceRegion: string;
  Tags?: Tag[] | undefined;
}
export interface CopyWorkspaceImageResult {
  ImageId?: string | undefined;
}
export interface CreateAccountLinkInvitationRequest {
  TargetAccountId: string;
  ClientToken?: string | undefined;
}
export interface CreateAccountLinkInvitationResult {
  AccountLink?: AccountLink | undefined;
}
export type IdempotencyToken = string;
export interface CreateAgentEnforcedPolicyRequest {
  ClientToken?: string | undefined;
  Name: string;
  PolicyBody: redacted.Redacted<string>;
  Tags?: Tag[] | undefined;
}
export interface AgentEnforcedPolicySummary {
  Id: string;
  Name: string;
  CreatedAt: Date;
  Owner: ResourceOwnerType;
}
export interface CreateAgentEnforcedPolicyResult {
  PolicySummary: AgentEnforcedPolicySummary;
}
export type AgenticContextBody = redacted.Redacted<string>;
export interface CreateAgenticContextRequest {
  ClientToken?: string | undefined;
  Name: string;
  Description?: string | undefined;
  ContextType: AgenticContextType;
  TargetFilePath: string;
  ContextBody?: redacted.Redacted<string> | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateAgenticContextResult {
  AgenticContextId: string;
}
export interface CreateAgenticPersonaConfigurationRequest {
  ClientToken?: string | undefined;
  Name: string;
  Description?: string | undefined;
  ModelIds: string[];
  AgenticConnectorIds?: string[] | undefined;
  AgenticContextIds?: string[] | undefined;
  WorkspaceEnforcedPolicyId?: string | undefined;
  AgentEnforcedPolicyId?: string | undefined;
  AgenticManagementMode?: AgenticManagementMode | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateAgenticPersonaConfigurationResult {
  AgenticPersonaConfigurationId: string;
}
export type AddInName = string;
export type AddInUrl = string;
export interface CreateConnectClientAddInRequest {
  ResourceId: string;
  Name: string;
  URL: string;
}
export type AmazonUuid = string;
export interface CreateConnectClientAddInResult {
  AddInId?: string | undefined;
}
export type ConnectionString = string;
export interface CreateConnectionAliasRequest {
  ConnectionString: string;
  Tags?: Tag[] | undefined;
}
export interface CreateConnectionAliasResult {
  AliasId?: string | undefined;
}
export type IpGroupName = string;
export type IpGroupDesc = string;
export interface CreateIpGroupRequest {
  GroupName: string;
  GroupDesc?: string | undefined;
  UserRules?: IpRuleItem[] | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateIpGroupResult {
  GroupId?: string | undefined;
}
export type VolumeEncryptionKey = string;
export type DataReplication = "NO_REPLICATION" | "PRIMARY_AS_SOURCE" | (string & {});
export interface StandbyWorkspace {
  PrimaryWorkspaceId: string;
  VolumeEncryptionKey?: string | undefined;
  DirectoryId: string;
  Tags?: Tag[] | undefined;
  DataReplication?: DataReplication | undefined;
}
export type StandbyWorkspacesList = StandbyWorkspace[];
export interface CreateStandbyWorkspacesRequest {
  PrimaryRegion: string;
  StandbyWorkspaces: StandbyWorkspace[];
}
export type WorkspaceErrorCode = string;
export type Description = string;
export interface FailedCreateStandbyWorkspacesRequest {
  StandbyWorkspaceRequest?: StandbyWorkspace | undefined;
  ErrorCode?: string | undefined;
  ErrorMessage?: string | undefined;
}
export type FailedCreateStandbyWorkspacesRequestList = FailedCreateStandbyWorkspacesRequest[];
export type UserName = string;
export type WorkspaceState =
  | "PENDING"
  | "AVAILABLE"
  | "IMPAIRED"
  | "UNHEALTHY"
  | "REBOOTING"
  | "STARTING"
  | "REBUILDING"
  | "RESTORING"
  | "MAINTENANCE"
  | "ADMIN_MAINTENANCE"
  | "TERMINATING"
  | "TERMINATED"
  | "SUSPENDED"
  | "UPDATING"
  | "STOPPING"
  | "STOPPED"
  | "ERROR"
  | (string & {});
export interface PendingCreateStandbyWorkspacesRequest {
  UserName?: string | undefined;
  DirectoryId?: string | undefined;
  State?: WorkspaceState | undefined;
  WorkspaceId?: string | undefined;
}
export type PendingCreateStandbyWorkspacesRequestList = PendingCreateStandbyWorkspacesRequest[];
export interface CreateStandbyWorkspacesResult {
  FailedStandbyRequests?: FailedCreateStandbyWorkspacesRequest[] | undefined;
  PendingStandbyRequests?: PendingCreateStandbyWorkspacesRequest[] | undefined;
}
export interface CreateTagsRequest {
  ResourceId: string;
  Tags: Tag[];
}
export interface CreateTagsResult {}
export interface CreateUpdatedWorkspaceImageRequest {
  Name: string;
  Description: string;
  SourceImageId: string;
  Tags?: Tag[] | undefined;
}
export interface CreateUpdatedWorkspaceImageResult {
  ImageId?: string | undefined;
}
export type WorkspaceBundleName = string;
export type WorkspaceBundleDescription = string;
export type Compute =
  | "VALUE"
  | "STANDARD"
  | "PERFORMANCE"
  | "POWER"
  | "GRAPHICS"
  | "POWERPRO"
  | "GENERALPURPOSE_4XLARGE"
  | "GENERALPURPOSE_8XLARGE"
  | "GRAPHICSPRO"
  | "GRAPHICS_G4DN"
  | "GRAPHICSPRO_G4DN"
  | "GRAPHICS_G6_XLARGE"
  | "GRAPHICS_G6_2XLARGE"
  | "GRAPHICS_G6_4XLARGE"
  | "GRAPHICS_G6_8XLARGE"
  | "GRAPHICS_G6_16XLARGE"
  | "GRAPHICS_GR6_4XLARGE"
  | "GRAPHICS_GR6_8XLARGE"
  | "GRAPHICS_G6F_LARGE"
  | "GRAPHICS_G6F_XLARGE"
  | "GRAPHICS_G6F_2XLARGE"
  | "GRAPHICS_G6F_4XLARGE"
  | "GRAPHICS_GR6F_4XLARGE"
  | "GRAPHICS_G7_2XLARGE"
  | "GRAPHICS_G7_4XLARGE"
  | "GRAPHICS_G7_8XLARGE"
  | "GRAPHICS_G7_12XLARGE"
  | (string & {});
export interface ComputeType {
  Name?: Compute | undefined;
}
export interface UserStorage {
  Capacity: string;
}
export interface RootStorage {
  Capacity: string;
}
export interface CreateWorkspaceBundleRequest {
  BundleName: string;
  BundleDescription: string;
  ImageId: string;
  ComputeType: ComputeType;
  UserStorage: UserStorage;
  RootStorage?: RootStorage | undefined;
  Tags?: Tag[] | undefined;
}
export type BundleId = string;
export type BundleOwner = string;
export type WorkspaceBundleState = "AVAILABLE" | "PENDING" | "ERROR" | (string & {});
export type BundleType = "REGULAR" | "STANDBY" | (string & {});
export interface WorkspaceBundle {
  BundleId?: string | undefined;
  Name?: string | undefined;
  Owner?: string | undefined;
  Description?: string | undefined;
  ImageId?: string | undefined;
  RootStorage?: RootStorage | undefined;
  UserStorage?: UserStorage | undefined;
  ComputeType?: ComputeType | undefined;
  LastUpdatedTime?: Date | undefined;
  CreationTime?: Date | undefined;
  State?: WorkspaceBundleState | undefined;
  BundleType?: BundleType | undefined;
}
export interface CreateWorkspaceBundleResult {
  WorkspaceBundle?: WorkspaceBundle | undefined;
}
export interface CreateWorkspaceEnforcedPolicyRequest {
  ClientToken?: string | undefined;
  Name: string;
  PolicyBody: redacted.Redacted<string>;
  Tags?: Tag[] | undefined;
}
export interface WorkspaceEnforcedPolicySummary {
  Id: string;
  Name: string;
  CreatedAt: Date;
  Owner: ResourceOwnerType;
}
export interface CreateWorkspaceEnforcedPolicyResult {
  PolicySummary: WorkspaceEnforcedPolicySummary;
}
export interface CreateWorkspaceImageRequest {
  Name: string;
  Description: string;
  WorkspaceId: string;
  Tags?: Tag[] | undefined;
}
export type OperatingSystemType = "WINDOWS" | "LINUX" | (string & {});
export interface OperatingSystem {
  Type?: OperatingSystemType | undefined;
}
export type WorkspaceImageState = "AVAILABLE" | "PENDING" | "ERROR" | (string & {});
export type WorkspaceImageRequiredTenancy = "DEFAULT" | "DEDICATED" | (string & {});
export interface CreateWorkspaceImageResult {
  ImageId?: string | undefined;
  Name?: string | undefined;
  Description?: string | undefined;
  OperatingSystem?: OperatingSystem | undefined;
  State?: WorkspaceImageState | undefined;
  RequiredTenancy?: WorkspaceImageRequiredTenancy | undefined;
  Created?: Date | undefined;
  OwnerAccountId?: string | undefined;
}
export type RunningMode = "AUTO_STOP" | "ALWAYS_ON" | "MANUAL" | (string & {});
export type RunningModeAutoStopTimeoutInMinutes = number;
export type RootVolumeSizeGib = number;
export type UserVolumeSizeGib = number;
export type Protocol = "PCOIP" | "WSP" | (string & {});
export type ProtocolList = Protocol[];
export type OperatingSystemName =
  | "AMAZON_LINUX_2"
  | "UBUNTU_18_04"
  | "UBUNTU_20_04"
  | "UBUNTU_22_04"
  | "UNKNOWN"
  | "WINDOWS_10"
  | "WINDOWS_11"
  | "WINDOWS_7"
  | "WINDOWS_SERVER_2016"
  | "WINDOWS_SERVER_2019"
  | "WINDOWS_SERVER_2022"
  | "WINDOWS_SERVER_2025"
  | "RHEL_8"
  | "ROCKY_8"
  | "UBUNTU_24_04"
  | "RHEL_9"
  | "ROCKY_9"
  | "UBUNTU_26_04"
  | "RHEL_10"
  | "ROCKY_10"
  | (string & {});
export type AGAModeForWorkSpaceEnum = "ENABLED_AUTO" | "DISABLED" | "INHERITED" | (string & {});
export type AGAPreferredProtocolForWorkSpace = "TCP" | "NONE" | "INHERITED" | (string & {});
export interface GlobalAcceleratorForWorkSpace {
  Mode: AGAModeForWorkSpaceEnum;
  PreferredProtocol?: AGAPreferredProtocolForWorkSpace | undefined;
}
export interface WorkspaceProperties {
  RunningMode?: RunningMode | undefined;
  RunningModeAutoStopTimeoutInMinutes?: number | undefined;
  RootVolumeSizeGib?: number | undefined;
  UserVolumeSizeGib?: number | undefined;
  ComputeTypeName?: Compute | undefined;
  Protocols?: Protocol[] | undefined;
  OperatingSystemName?: OperatingSystemName | undefined;
  GlobalAccelerator?: GlobalAcceleratorForWorkSpace | undefined;
  NestedVirtualizationEnabled?: boolean | undefined;
}
export type WorkspaceName = string;
export type Ipv6Address = string;
export type ARN = string;
export interface IamProperties {
  WorkspaceIamRoleArn?: string | undefined;
}
export interface WorkspaceRequest {
  DirectoryId: string;
  UserName: string;
  BundleId: string;
  VolumeEncryptionKey?: string | undefined;
  UserVolumeEncryptionEnabled?: boolean | undefined;
  RootVolumeEncryptionEnabled?: boolean | undefined;
  WorkspaceProperties?: WorkspaceProperties | undefined;
  Tags?: Tag[] | undefined;
  WorkspaceName?: string | undefined;
  Ipv6Address?: string | undefined;
  AgenticPersonaConfigurationId?: string | undefined;
  IamProperties?: IamProperties | undefined;
}
export type WorkspaceRequestList = WorkspaceRequest[];
export interface CreateWorkspacesRequest {
  Workspaces: WorkspaceRequest[];
}
export type ErrorType = string;
export interface FailedCreateWorkspaceRequest {
  WorkspaceRequest?: WorkspaceRequest | undefined;
  ErrorCode?: string | undefined;
  ErrorMessage?: string | undefined;
}
export type FailedCreateWorkspaceRequests = FailedCreateWorkspaceRequest[];
export type IpAddress = string;
export type SubnetId = string;
export type ComputerName = string;
export type ModificationResourceEnum =
  | "ROOT_VOLUME"
  | "USER_VOLUME"
  | "COMPUTE_TYPE"
  | "PROTOCOL"
  | "NESTED_VIRTUALIZATION"
  | (string & {});
export type ModificationStateEnum =
  | "UPDATE_INITIATED"
  | "UPDATE_IN_PROGRESS"
  | "UPDATE_FAILED"
  | (string & {});
export interface ModificationState {
  Resource?: ModificationResourceEnum | undefined;
  State?: ModificationStateEnum | undefined;
}
export type ModificationStateList = ModificationState[];
export type StandbyWorkspaceRelationshipType = "PRIMARY" | "STANDBY" | (string & {});
export interface RelatedWorkspaceProperties {
  WorkspaceId?: string | undefined;
  Region?: string | undefined;
  State?: WorkspaceState | undefined;
  Type?: StandbyWorkspaceRelationshipType | undefined;
}
export type RelatedWorkspaces = RelatedWorkspaceProperties[];
export interface DataReplicationSettings {
  DataReplication?: DataReplication | undefined;
  RecoverySnapshotTime?: Date | undefined;
}
export interface StandbyWorkspacesProperties {
  StandbyWorkspaceId?: string | undefined;
  DataReplication?: DataReplication | undefined;
  RecoverySnapshotTime?: Date | undefined;
}
export type StandbyWorkspacesPropertiesList = StandbyWorkspacesProperties[];
export type WorkspaceCategory = "PERSONAL" | "AGENTIC" | (string & {});
export interface Workspace {
  WorkspaceId?: string | undefined;
  DirectoryId?: string | undefined;
  UserName?: string | undefined;
  IpAddress?: string | undefined;
  Ipv6Address?: string | undefined;
  State?: WorkspaceState | undefined;
  BundleId?: string | undefined;
  SubnetId?: string | undefined;
  ErrorMessage?: string | undefined;
  ErrorCode?: string | undefined;
  ComputerName?: string | undefined;
  VolumeEncryptionKey?: string | undefined;
  UserVolumeEncryptionEnabled?: boolean | undefined;
  RootVolumeEncryptionEnabled?: boolean | undefined;
  WorkspaceName?: string | undefined;
  IamProperties?: IamProperties | undefined;
  WorkspaceProperties?: WorkspaceProperties | undefined;
  ModificationStates?: ModificationState[] | undefined;
  RelatedWorkspaces?: RelatedWorkspaceProperties[] | undefined;
  DataReplicationSettings?: DataReplicationSettings | undefined;
  StandbyWorkspacesProperties?: StandbyWorkspacesProperties[] | undefined;
  WorkspaceCategory?: WorkspaceCategory | undefined;
}
export type WorkspaceList = Workspace[];
export interface CreateWorkspacesResult {
  FailedRequests?: FailedCreateWorkspaceRequest[] | undefined;
  PendingRequests?: Workspace[] | undefined;
}
export type WorkspacesPoolName = string;
export type UpdateDescription = string;
export type DesiredUserSessions = number;
export interface Capacity {
  DesiredUserSessions: number;
}
export type ApplicationSettingsStatusEnum = "DISABLED" | "ENABLED" | (string & {});
export type SettingsGroup = string;
export interface ApplicationSettingsRequest {
  Status: ApplicationSettingsStatusEnum;
  SettingsGroup?: string | undefined;
}
export type DisconnectTimeoutInSeconds = number;
export type IdleDisconnectTimeoutInSeconds = number;
export type MaxUserDurationInSeconds = number;
export interface TimeoutSettings {
  DisconnectTimeoutInSeconds?: number | undefined;
  IdleDisconnectTimeoutInSeconds?: number | undefined;
  MaxUserDurationInSeconds?: number | undefined;
}
export type PoolsRunningMode = "AUTO_STOP" | "ALWAYS_ON" | (string & {});
export interface CreateWorkspacesPoolRequest {
  PoolName: string;
  Description: string;
  BundleId: string;
  DirectoryId: string;
  Capacity: Capacity;
  Tags?: Tag[] | undefined;
  ApplicationSettings?: ApplicationSettingsRequest | undefined;
  TimeoutSettings?: TimeoutSettings | undefined;
  RunningMode?: PoolsRunningMode | undefined;
}
export type WorkspacesPoolId = string;
export type AvailableUserSessions = number;
export type ActualUserSessions = number;
export type ActiveUserSessions = number;
export interface CapacityStatus {
  AvailableUserSessions: number;
  DesiredUserSessions: number;
  ActualUserSessions: number;
  ActiveUserSessions: number;
}
export type WorkspacesPoolState =
  | "CREATING"
  | "DELETING"
  | "RUNNING"
  | "STARTING"
  | "STOPPED"
  | "STOPPING"
  | "UPDATING"
  | (string & {});
export type WorkspacesPoolErrorCode =
  | "IAM_SERVICE_ROLE_IS_MISSING"
  | "IAM_SERVICE_ROLE_MISSING_ENI_DESCRIBE_ACTION"
  | "IAM_SERVICE_ROLE_MISSING_ENI_CREATE_ACTION"
  | "IAM_SERVICE_ROLE_MISSING_ENI_DELETE_ACTION"
  | "NETWORK_INTERFACE_LIMIT_EXCEEDED"
  | "INTERNAL_SERVICE_ERROR"
  | "MACHINE_ROLE_IS_MISSING"
  | "STS_DISABLED_IN_REGION"
  | "SUBNET_HAS_INSUFFICIENT_IP_ADDRESSES"
  | "IAM_SERVICE_ROLE_MISSING_DESCRIBE_SUBNET_ACTION"
  | "SUBNET_NOT_FOUND"
  | "IMAGE_NOT_FOUND"
  | "INVALID_SUBNET_CONFIGURATION"
  | "SECURITY_GROUPS_NOT_FOUND"
  | "IGW_NOT_ATTACHED"
  | "IAM_SERVICE_ROLE_MISSING_DESCRIBE_SECURITY_GROUPS_ACTION"
  | "WORKSPACES_POOL_STOPPED"
  | "WORKSPACES_POOL_INSTANCE_PROVISIONING_FAILURE"
  | "DOMAIN_JOIN_ERROR_FILE_NOT_FOUND"
  | "DOMAIN_JOIN_ERROR_ACCESS_DENIED"
  | "DOMAIN_JOIN_ERROR_LOGON_FAILURE"
  | "DOMAIN_JOIN_ERROR_INVALID_PARAMETER"
  | "DOMAIN_JOIN_ERROR_MORE_DATA"
  | "DOMAIN_JOIN_ERROR_NO_SUCH_DOMAIN"
  | "DOMAIN_JOIN_ERROR_NOT_SUPPORTED"
  | "DOMAIN_JOIN_NERR_INVALID_WORKGROUP_NAME"
  | "DOMAIN_JOIN_NERR_WORKSTATION_NOT_STARTED"
  | "DOMAIN_JOIN_ERROR_DS_MACHINE_ACCOUNT_QUOTA_EXCEEDED"
  | "DOMAIN_JOIN_NERR_PASSWORD_EXPIRED"
  | "DOMAIN_JOIN_INTERNAL_SERVICE_ERROR"
  | "DOMAIN_JOIN_ERROR_SECRET_ACTION_PERMISSION_IS_MISSING"
  | "DOMAIN_JOIN_ERROR_SECRET_DECRYPTION_FAILURE"
  | "DOMAIN_JOIN_ERROR_SECRET_STATE_INVALID"
  | "DOMAIN_JOIN_ERROR_SECRET_NOT_FOUND"
  | "DOMAIN_JOIN_ERROR_SECRET_VALUE_KEY_NOT_FOUND"
  | "DOMAIN_JOIN_ERROR_SECRET_INVALID"
  | "BUNDLE_NOT_FOUND"
  | "DIRECTORY_NOT_FOUND"
  | "INSUFFICIENT_PERMISSIONS_ERROR"
  | "DEFAULT_OU_IS_MISSING"
  | (string & {});
export type ErrorMessage = string;
export interface WorkspacesPoolError {
  ErrorCode?: WorkspacesPoolErrorCode | undefined;
  ErrorMessage?: string | undefined;
}
export type WorkspacesPoolErrors = WorkspacesPoolError[];
export type S3BucketName = string;
export interface ApplicationSettingsResponse {
  Status: ApplicationSettingsStatusEnum;
  SettingsGroup?: string | undefined;
  S3BucketName?: string | undefined;
}
export interface WorkspacesPool {
  PoolId: string;
  PoolArn: string;
  CapacityStatus: CapacityStatus;
  PoolName: string;
  Description?: string | undefined;
  State: WorkspacesPoolState;
  CreatedAt: Date;
  BundleId: string;
  DirectoryId: string;
  Errors?: WorkspacesPoolError[] | undefined;
  ApplicationSettings?: ApplicationSettingsResponse | undefined;
  TimeoutSettings?: TimeoutSettings | undefined;
  RunningMode: PoolsRunningMode;
}
export interface CreateWorkspacesPoolResult {
  WorkspacesPool?: WorkspacesPool | undefined;
}
export interface DeleteAccountLinkInvitationRequest {
  LinkId: string;
  ClientToken?: string | undefined;
}
export interface DeleteAccountLinkInvitationResult {
  AccountLink?: AccountLink | undefined;
}
export interface DeleteAgentEnforcedPolicyRequest {
  PolicyId: string;
}
export interface DeleteAgentEnforcedPolicyResult {}
export interface DeleteAgenticContextRequest {
  AgenticContextId: string;
}
export interface DeleteAgenticContextResult {}
export interface DeleteAgenticPersonaConfigurationRequest {
  AgenticPersonaConfigurationId: string;
}
export interface DeleteAgenticPersonaConfigurationResult {}
export type ClientDeviceType =
  | "DeviceTypeWindows"
  | "DeviceTypeOsx"
  | "DeviceTypeAndroid"
  | "DeviceTypeIos"
  | "DeviceTypeLinux"
  | "DeviceTypeWeb"
  | (string & {});
export type ClientDeviceTypeList = ClientDeviceType[];
export interface DeleteClientBrandingRequest {
  ResourceId: string;
  Platforms: ClientDeviceType[];
}
export interface DeleteClientBrandingResult {}
export interface DeleteConnectClientAddInRequest {
  AddInId: string;
  ResourceId: string;
}
export interface DeleteConnectClientAddInResult {}
export interface DeleteConnectionAliasRequest {
  AliasId: string;
}
export interface DeleteConnectionAliasResult {}
export interface DeleteIpGroupRequest {
  GroupId: string;
}
export interface DeleteIpGroupResult {}
export type TagKeyList = string[];
export interface DeleteTagsRequest {
  ResourceId: string;
  TagKeys: string[];
}
export interface DeleteTagsResult {}
export interface DeleteWorkspaceBundleRequest {
  BundleId?: string | undefined;
}
export interface DeleteWorkspaceBundleResult {}
export interface DeleteWorkspaceEnforcedPolicyRequest {
  PolicyId: string;
}
export interface DeleteWorkspaceEnforcedPolicyResult {}
export interface DeleteWorkspaceImageRequest {
  ImageId: string;
}
export interface DeleteWorkspaceImageResult {}
export interface DeployWorkspaceApplicationsRequest {
  WorkspaceId: string;
  Force?: boolean | undefined;
}
export type WorkspaceResourceAssociationList = WorkspaceResourceAssociation[];
export interface WorkSpaceApplicationDeployment {
  Associations?: WorkspaceResourceAssociation[] | undefined;
}
export interface DeployWorkspaceApplicationsResult {
  Deployment?: WorkSpaceApplicationDeployment | undefined;
}
export interface DeregisterWorkspaceDirectoryRequest {
  DirectoryId: string;
}
export interface DeregisterWorkspaceDirectoryResult {}
export interface DescribeAccountRequest {}
export type DedicatedTenancySupportResultEnum = "ENABLED" | "DISABLED" | (string & {});
export type DedicatedTenancyManagementCidrRange = string;
export type DedicatedTenancyAccountType = "SOURCE_ACCOUNT" | "TARGET_ACCOUNT" | (string & {});
export type Message = string;
export interface DescribeAccountResult {
  DedicatedTenancySupport?: DedicatedTenancySupportResultEnum | undefined;
  DedicatedTenancyManagementCidrRange?: string | undefined;
  DedicatedTenancyAccountType?: DedicatedTenancyAccountType | undefined;
  Message?: string | undefined;
}
export type PaginationToken = string;
export interface DescribeAccountModificationsRequest {
  NextToken?: string | undefined;
}
export type DedicatedTenancyModificationStateEnum =
  | "PENDING"
  | "COMPLETED"
  | "FAILED"
  | (string & {});
export interface AccountModification {
  ModificationState?: DedicatedTenancyModificationStateEnum | undefined;
  DedicatedTenancySupport?: DedicatedTenancySupportResultEnum | undefined;
  DedicatedTenancyManagementCidrRange?: string | undefined;
  StartTime?: Date | undefined;
  ErrorCode?: string | undefined;
  ErrorMessage?: string | undefined;
}
export type AccountModificationList = AccountModification[];
export interface DescribeAccountModificationsResult {
  AccountModifications?: AccountModification[] | undefined;
  NextToken?: string | undefined;
}
export type Limit = number;
export type ApplicationAssociatedResourceType = "WORKSPACE" | "BUNDLE" | "IMAGE" | (string & {});
export type ApplicationAssociatedResourceTypeList = ApplicationAssociatedResourceType[];
export interface DescribeApplicationAssociationsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  ApplicationId: string;
  AssociatedResourceTypes: ApplicationAssociatedResourceType[];
}
export interface ApplicationResourceAssociation {
  ApplicationId?: string | undefined;
  AssociatedResourceId?: string | undefined;
  AssociatedResourceType?: ApplicationAssociatedResourceType | undefined;
  Created?: Date | undefined;
  LastUpdatedTime?: Date | undefined;
  State?: AssociationState | undefined;
  StateReason?: AssociationStateReason | undefined;
}
export type ApplicationResourceAssociationList = ApplicationResourceAssociation[];
export interface DescribeApplicationAssociationsResult {
  Associations?: ApplicationResourceAssociation[] | undefined;
  NextToken?: string | undefined;
}
export type WorkSpaceApplicationIdList = string[];
export type ComputeList = Compute[];
export type WorkSpaceApplicationLicenseType = "LICENSED" | "UNLICENSED" | (string & {});
export type OperatingSystemNameList = OperatingSystemName[];
export type WorkSpaceApplicationOwner = string;
export interface DescribeApplicationsRequest {
  ApplicationIds?: string[] | undefined;
  ComputeTypeNames?: Compute[] | undefined;
  LicenseType?: WorkSpaceApplicationLicenseType | undefined;
  OperatingSystemNames?: OperatingSystemName[] | undefined;
  Owner?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type WorkSpaceApplicationState =
  | "PENDING"
  | "ERROR"
  | "AVAILABLE"
  | "UNINSTALL_ONLY"
  | (string & {});
export interface WorkSpaceApplication {
  ApplicationId?: string | undefined;
  Created?: Date | undefined;
  Description?: string | undefined;
  LicenseType?: WorkSpaceApplicationLicenseType | undefined;
  Name?: string | undefined;
  Owner?: string | undefined;
  State?: WorkSpaceApplicationState | undefined;
  SupportedComputeTypeNames?: Compute[] | undefined;
  SupportedOperatingSystemNames?: OperatingSystemName[] | undefined;
}
export type WorkSpaceApplicationList = WorkSpaceApplication[];
export interface DescribeApplicationsResult {
  Applications?: WorkSpaceApplication[] | undefined;
  NextToken?: string | undefined;
}
export type BundleAssociatedResourceType = "APPLICATION" | (string & {});
export type BundleAssociatedResourceTypeList = BundleAssociatedResourceType[];
export interface DescribeBundleAssociationsRequest {
  BundleId: string;
  AssociatedResourceTypes: BundleAssociatedResourceType[];
}
export interface BundleResourceAssociation {
  AssociatedResourceId?: string | undefined;
  AssociatedResourceType?: BundleAssociatedResourceType | undefined;
  BundleId?: string | undefined;
  Created?: Date | undefined;
  LastUpdatedTime?: Date | undefined;
  State?: AssociationState | undefined;
  StateReason?: AssociationStateReason | undefined;
}
export type BundleResourceAssociationList = BundleResourceAssociation[];
export interface DescribeBundleAssociationsResult {
  Associations?: BundleResourceAssociation[] | undefined;
}
export interface DescribeClientBrandingRequest {
  ResourceId: string;
}
export type ClientUrl = string;
export type ClientEmail = string;
export type ClientLocale = string;
export type ClientLoginMessage = string;
export type LoginMessage = { [key: string]: string | undefined };
export interface DefaultClientBrandingAttributes {
  LogoUrl?: string | undefined;
  SupportEmail?: string | undefined;
  SupportLink?: string | undefined;
  ForgotPasswordLink?: string | undefined;
  LoginMessage?: { [key: string]: string | undefined } | undefined;
}
export interface IosClientBrandingAttributes {
  LogoUrl?: string | undefined;
  Logo2xUrl?: string | undefined;
  Logo3xUrl?: string | undefined;
  SupportEmail?: string | undefined;
  SupportLink?: string | undefined;
  ForgotPasswordLink?: string | undefined;
  LoginMessage?: { [key: string]: string | undefined } | undefined;
}
export interface DescribeClientBrandingResult {
  DeviceTypeWindows?: DefaultClientBrandingAttributes | undefined;
  DeviceTypeOsx?: DefaultClientBrandingAttributes | undefined;
  DeviceTypeAndroid?: DefaultClientBrandingAttributes | undefined;
  DeviceTypeIos?: IosClientBrandingAttributes | undefined;
  DeviceTypeLinux?: DefaultClientBrandingAttributes | undefined;
  DeviceTypeWeb?: DefaultClientBrandingAttributes | undefined;
}
export type ResourceIdList = string[];
export interface DescribeClientPropertiesRequest {
  ResourceIds: string[];
}
export type ReconnectEnum = "ENABLED" | "DISABLED" | (string & {});
export type LogUploadEnum = "ENABLED" | "DISABLED" | (string & {});
export type ClientExperiencePolicy = string;
export interface ClientProperties {
  ReconnectEnabled?: ReconnectEnum | undefined;
  LogUploadEnabled?: LogUploadEnum | undefined;
  ClientExperiencePolicy?: string | undefined;
}
export interface ClientPropertiesResult {
  ResourceId?: string | undefined;
  ClientProperties?: ClientProperties | undefined;
}
export type ClientPropertiesList = ClientPropertiesResult[];
export interface DescribeClientPropertiesResult {
  ClientPropertiesList?: ClientPropertiesResult[] | undefined;
}
export interface DescribeConnectClientAddInsRequest {
  ResourceId: string;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export interface ConnectClientAddIn {
  AddInId?: string | undefined;
  ResourceId?: string | undefined;
  Name?: string | undefined;
  URL?: string | undefined;
}
export type ConnectClientAddInList = ConnectClientAddIn[];
export interface DescribeConnectClientAddInsResult {
  AddIns?: ConnectClientAddIn[] | undefined;
  NextToken?: string | undefined;
}
export type ConnectionAliasIdList = string[];
export interface DescribeConnectionAliasesRequest {
  AliasIds?: string[] | undefined;
  ResourceId?: string | undefined;
  Limit?: number | undefined;
  NextToken?: string | undefined;
}
export type ConnectionAliasState = "CREATING" | "CREATED" | "DELETING" | (string & {});
export type AssociationStatus =
  | "NOT_ASSOCIATED"
  | "ASSOCIATED_WITH_OWNER_ACCOUNT"
  | "ASSOCIATED_WITH_SHARED_ACCOUNT"
  | "PENDING_ASSOCIATION"
  | "PENDING_DISASSOCIATION"
  | (string & {});
export interface ConnectionAliasAssociation {
  AssociationStatus?: AssociationStatus | undefined;
  AssociatedAccountId?: string | undefined;
  ResourceId?: string | undefined;
  ConnectionIdentifier?: string | undefined;
}
export type ConnectionAliasAssociationList = ConnectionAliasAssociation[];
export interface ConnectionAlias {
  ConnectionString?: string | undefined;
  AliasId?: string | undefined;
  State?: ConnectionAliasState | undefined;
  OwnerAccountId?: string | undefined;
  Associations?: ConnectionAliasAssociation[] | undefined;
}
export type ConnectionAliasList = ConnectionAlias[];
export interface DescribeConnectionAliasesResult {
  ConnectionAliases?: ConnectionAlias[] | undefined;
  NextToken?: string | undefined;
}
export interface DescribeConnectionAliasPermissionsRequest {
  AliasId: string;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export interface ConnectionAliasPermission {
  SharedAccountId: string;
  AllowAssociation: boolean;
}
export type ConnectionAliasPermissions = ConnectionAliasPermission[];
export interface DescribeConnectionAliasPermissionsResult {
  AliasId?: string | undefined;
  ConnectionAliasPermissions?: ConnectionAliasPermission[] | undefined;
  NextToken?: string | undefined;
}
export interface DescribeCustomWorkspaceImageImportRequest {
  ImageId: string;
}
export type InfrastructureConfigurationArn = string;
export type CustomWorkspaceImageImportState =
  | "PENDING"
  | "IN_PROGRESS"
  | "PROCESSING_SOURCE_IMAGE"
  | "IMAGE_TESTING_START"
  | "UPDATING_OPERATING_SYSTEM"
  | "IMAGE_COMPATIBILITY_CHECKING"
  | "IMAGE_TESTING_GENERALIZATION"
  | "CREATING_TEST_INSTANCE"
  | "INSTALLING_COMPONENTS"
  | "GENERALIZING"
  | "VALIDATING"
  | "PUBLISHING"
  | "COMPLETED"
  | "ERROR"
  | (string & {});
export type WorkflowStateMessage = string;
export type Percentage = number;
export type Ec2ImportTaskId = string;
export type ImageBuildVersionArn = string;
export type Ec2ImageId = string;
export type ImageSourceIdentifier =
  | { Ec2ImportTaskId: string; ImageBuildVersionArn?: undefined; Ec2ImageId?: undefined }
  | { Ec2ImportTaskId?: undefined; ImageBuildVersionArn: string; Ec2ImageId?: undefined }
  | { Ec2ImportTaskId?: undefined; ImageBuildVersionArn?: undefined; Ec2ImageId: string };
export type ErrorCode = string;
export type ImageErrorMessage = string;
export interface CustomWorkspaceImageImportErrorDetails {
  ErrorCode?: string | undefined;
  ErrorMessage?: string | undefined;
}
export type CustomWorkspaceImageImportErrorDetailsList = CustomWorkspaceImageImportErrorDetails[];
export interface DescribeCustomWorkspaceImageImportResult {
  ImageId?: string | undefined;
  InfrastructureConfigurationArn?: string | undefined;
  State?: CustomWorkspaceImageImportState | undefined;
  StateMessage?: string | undefined;
  ProgressPercentage?: number | undefined;
  Created?: Date | undefined;
  LastUpdatedTime?: Date | undefined;
  ImageSource?: ImageSourceIdentifier | undefined;
  ImageBuilderInstanceId?: string | undefined;
  ErrorDetails?: CustomWorkspaceImageImportErrorDetails[] | undefined;
}
export type ImageAssociatedResourceType = "APPLICATION" | (string & {});
export type ImageAssociatedResourceTypeList = ImageAssociatedResourceType[];
export interface DescribeImageAssociationsRequest {
  ImageId: string;
  AssociatedResourceTypes: ImageAssociatedResourceType[];
}
export interface ImageResourceAssociation {
  AssociatedResourceId?: string | undefined;
  AssociatedResourceType?: ImageAssociatedResourceType | undefined;
  Created?: Date | undefined;
  LastUpdatedTime?: Date | undefined;
  ImageId?: string | undefined;
  State?: AssociationState | undefined;
  StateReason?: AssociationStateReason | undefined;
}
export type ImageResourceAssociationList = ImageResourceAssociation[];
export interface DescribeImageAssociationsResult {
  Associations?: ImageResourceAssociation[] | undefined;
}
export interface DescribeIpGroupsRequest {
  GroupIds?: string[] | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export interface WorkspacesIpGroup {
  groupId?: string | undefined;
  groupName?: string | undefined;
  groupDesc?: string | undefined;
  userRules?: IpRuleItem[] | undefined;
}
export type WorkspacesIpGroupsList = WorkspacesIpGroup[];
export interface DescribeIpGroupsResult {
  Result?: WorkspacesIpGroup[] | undefined;
  NextToken?: string | undefined;
}
export interface DescribeTagsRequest {
  ResourceId: string;
}
export interface DescribeTagsResult {
  TagList?: Tag[] | undefined;
}
export type WorkSpaceAssociatedResourceTypeList = WorkSpaceAssociatedResourceType[];
export interface DescribeWorkspaceAssociationsRequest {
  WorkspaceId: string;
  AssociatedResourceTypes: WorkSpaceAssociatedResourceType[];
}
export interface DescribeWorkspaceAssociationsResult {
  Associations?: WorkspaceResourceAssociation[] | undefined;
}
export type BundleIdList = string[];
export interface DescribeWorkspaceBundlesRequest {
  BundleIds?: string[] | undefined;
  Owner?: string | undefined;
  NextToken?: string | undefined;
}
export type BundleList = WorkspaceBundle[];
export interface DescribeWorkspaceBundlesResult {
  Bundles?: WorkspaceBundle[] | undefined;
  NextToken?: string | undefined;
}
export type DirectoryIdList = string[];
export type WorkspaceDirectoryName = string;
export type WorkspaceDirectoryNameList = string[];
export type DescribeWorkspaceDirectoriesFilterName =
  | "USER_IDENTITY_TYPE"
  | "WORKSPACE_TYPE"
  | (string & {});
export type DescribeWorkspaceDirectoriesFilterValue = string;
export type DescribeWorkspaceDirectoriesFilterValues = string[];
export interface DescribeWorkspaceDirectoriesFilter {
  Name: DescribeWorkspaceDirectoriesFilterName;
  Values: string[];
}
export type DescribeWorkspaceDirectoriesFilterList = DescribeWorkspaceDirectoriesFilter[];
export interface DescribeWorkspaceDirectoriesRequest {
  DirectoryIds?: string[] | undefined;
  WorkspaceDirectoryNames?: string[] | undefined;
  Limit?: number | undefined;
  NextToken?: string | undefined;
  Filters?: DescribeWorkspaceDirectoriesFilter[] | undefined;
}
export type Alias = string;
export type DirectoryName = string;
export type RegistrationCode = string;
export type SubnetIds = string[];
export type DnsIpAddresses = string[];
export type DnsIpv6Addresses = string[];
export type WorkspaceDirectoryType =
  | "SIMPLE_AD"
  | "AD_CONNECTOR"
  | "CUSTOMER_MANAGED"
  | "AWS_IAM_IDENTITY_CENTER"
  | (string & {});
export type SecurityGroupId = string;
export type WorkspaceDirectoryState =
  | "REGISTERING"
  | "REGISTERED"
  | "DEREGISTERING"
  | "DEREGISTERED"
  | "ERROR"
  | (string & {});
export type DefaultOu = string;
export interface DefaultWorkspaceCreationProperties {
  EnableInternetAccess?: boolean | undefined;
  DefaultOu?: string | undefined;
  CustomSecurityGroupId?: string | undefined;
  UserEnabledAsLocalAdministrator?: boolean | undefined;
  EnableMaintenanceMode?: boolean | undefined;
  InstanceIamRoleArn?: string | undefined;
}
export type AccessPropertyValue = "ALLOW" | "DENY" | (string & {});
export type AccessEndpointType = "STREAMING_WSP" | (string & {});
export type AlphanumericDashUnderscoreNonEmptyString = string;
export interface AccessEndpoint {
  AccessEndpointType?: AccessEndpointType | undefined;
  VpcEndpointId?: string | undefined;
}
export type AccessEndpointList = AccessEndpoint[];
export type InternetFallbackProtocol = "PCOIP" | (string & {});
export type InternetFallbackProtocolList = InternetFallbackProtocol[];
export interface AccessEndpointConfig {
  AccessEndpoints: AccessEndpoint[];
  InternetFallbackProtocols?: InternetFallbackProtocol[] | undefined;
}
export interface WorkspaceAccessProperties {
  DeviceTypeWindows?: AccessPropertyValue | undefined;
  DeviceTypeOsx?: AccessPropertyValue | undefined;
  DeviceTypeWeb?: AccessPropertyValue | undefined;
  DeviceTypeIos?: AccessPropertyValue | undefined;
  DeviceTypeAndroid?: AccessPropertyValue | undefined;
  DeviceTypeChromeOs?: AccessPropertyValue | undefined;
  DeviceTypeZeroClient?: AccessPropertyValue | undefined;
  DeviceTypeLinux?: AccessPropertyValue | undefined;
  DeviceTypeWorkSpacesThinClient?: AccessPropertyValue | undefined;
  AccessEndpointConfig?: AccessEndpointConfig | undefined;
}
export type Tenancy = "DEDICATED" | "SHARED" | (string & {});
export interface SelfservicePermissions {
  RestartWorkspace?: ReconnectEnum | undefined;
  IncreaseVolumeSize?: ReconnectEnum | undefined;
  ChangeComputeType?: ReconnectEnum | undefined;
  SwitchRunningMode?: ReconnectEnum | undefined;
  RebuildWorkspace?: ReconnectEnum | undefined;
  NestedVirtualization?: ReconnectEnum | undefined;
  EnableEndUserAdvisor?: ReconnectEnum | undefined;
}
export type SamlStatusEnum =
  | "DISABLED"
  | "ENABLED"
  | "ENABLED_WITH_DIRECTORY_LOGIN_FALLBACK"
  | (string & {});
export type SamlUserAccessUrl = string;
export interface SamlProperties {
  Status?: SamlStatusEnum | undefined;
  UserAccessUrl?: string | undefined;
  RelayStateParameterName?: string | undefined;
}
export type CertificateBasedAuthStatusEnum = "DISABLED" | "ENABLED" | (string & {});
export type CertificateAuthorityArn = string;
export interface CertificateBasedAuthProperties {
  Status?: CertificateBasedAuthStatusEnum | undefined;
  CertificateAuthorityArn?: string | undefined;
}
export type EndpointEncryptionMode = "STANDARD_TLS" | "FIPS_VALIDATED" | (string & {});
export type MicrosoftEntraConfigTenantId = string;
export interface MicrosoftEntraConfig {
  TenantId?: string | undefined;
  ApplicationConfigSecretArn?: string | undefined;
}
export type WorkspaceDirectoryDescription = string;
export type UserIdentityType =
  | "CUSTOMER_MANAGED"
  | "AWS_DIRECTORY_SERVICE"
  | "AWS_IAM_IDENTITY_CENTER"
  | (string & {});
export type WorkspaceType = "PERSONAL" | "POOLS" | (string & {});
export interface IDCConfig {
  InstanceArn?: string | undefined;
  ApplicationArn?: string | undefined;
}
export type DomainName = string;
export interface ActiveDirectoryConfig {
  DomainName: string;
  ServiceAccountSecretArn: string;
}
export type StreamingExperiencePreferredProtocolEnum = "TCP" | "UDP" | (string & {});
export type UserSettingActionEnum =
  | "CLIPBOARD_COPY_FROM_LOCAL_DEVICE"
  | "CLIPBOARD_COPY_TO_LOCAL_DEVICE"
  | "PRINTING_TO_LOCAL_DEVICE"
  | "SMART_CARD"
  | (string & {});
export type UserSettingPermissionEnum = "ENABLED" | "DISABLED" | (string & {});
export type MaximumLength = number;
export interface UserSetting {
  Action: UserSettingActionEnum;
  Permission: UserSettingPermissionEnum;
  MaximumLength?: number | undefined;
}
export type UserSettings = UserSetting[];
export type StorageConnectorTypeEnum = "HOME_FOLDER" | (string & {});
export type StorageConnectorStatusEnum = "ENABLED" | "DISABLED" | (string & {});
export interface StorageConnector {
  ConnectorType: StorageConnectorTypeEnum;
  Status: StorageConnectorStatusEnum;
}
export type StorageConnectors = StorageConnector[];
export type AGAModeForDirectoryEnum = "ENABLED_AUTO" | "DISABLED" | (string & {});
export type AGAPreferredProtocolForDirectory = "TCP" | "NONE" | (string & {});
export interface GlobalAcceleratorForDirectory {
  Mode: AGAModeForDirectoryEnum;
  PreferredProtocol?: AGAPreferredProtocolForDirectory | undefined;
}
export interface StreamingProperties {
  StreamingExperiencePreferredProtocol?: StreamingExperiencePreferredProtocolEnum | undefined;
  UserSettings?: UserSetting[] | undefined;
  StorageConnectors?: StorageConnector[] | undefined;
  GlobalAccelerator?: GlobalAcceleratorForDirectory | undefined;
}
export type WorkspaceOSUserMode =
  | "LOCAL_USER"
  | "DOMAIN_JOIN"
  | "ENTRA_JOIN"
  | "SELF_MANAGED"
  | (string & {});
export interface WorkspaceDirectory {
  DirectoryId?: string | undefined;
  Alias?: string | undefined;
  DirectoryName?: string | undefined;
  RegistrationCode?: string | undefined;
  SubnetIds?: string[] | undefined;
  DnsIpAddresses?: string[] | undefined;
  DnsIpv6Addresses?: string[] | undefined;
  CustomerUserName?: string | undefined;
  IamRoleId?: string | undefined;
  DirectoryType?: WorkspaceDirectoryType | undefined;
  WorkspaceSecurityGroupId?: string | undefined;
  State?: WorkspaceDirectoryState | undefined;
  WorkspaceCreationProperties?: DefaultWorkspaceCreationProperties | undefined;
  ipGroupIds?: string[] | undefined;
  WorkspaceAccessProperties?: WorkspaceAccessProperties | undefined;
  Tenancy?: Tenancy | undefined;
  SelfservicePermissions?: SelfservicePermissions | undefined;
  SamlProperties?: SamlProperties | undefined;
  CertificateBasedAuthProperties?: CertificateBasedAuthProperties | undefined;
  EndpointEncryptionMode?: EndpointEncryptionMode | undefined;
  MicrosoftEntraConfig?: MicrosoftEntraConfig | undefined;
  WorkspaceDirectoryName?: string | undefined;
  WorkspaceDirectoryDescription?: string | undefined;
  UserIdentityType?: UserIdentityType | undefined;
  WorkspaceType?: WorkspaceType | undefined;
  IDCConfig?: IDCConfig | undefined;
  ActiveDirectoryConfig?: ActiveDirectoryConfig | undefined;
  StreamingProperties?: StreamingProperties | undefined;
  WorkspaceOsUserMode?: WorkspaceOSUserMode | undefined;
  IamProperties?: IamProperties | undefined;
  ErrorMessage?: string | undefined;
}
export type DirectoryList = WorkspaceDirectory[];
export interface DescribeWorkspaceDirectoriesResult {
  Directories?: WorkspaceDirectory[] | undefined;
  NextToken?: string | undefined;
}
export interface DescribeWorkspaceImagePermissionsRequest {
  ImageId: string;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export interface ImagePermission {
  SharedAccountId?: string | undefined;
}
export type ImagePermissions = ImagePermission[];
export interface DescribeWorkspaceImagePermissionsResult {
  ImageId?: string | undefined;
  ImagePermissions?: ImagePermission[] | undefined;
  NextToken?: string | undefined;
}
export type WorkspaceImageIdList = string[];
export type ImageType = "OWNED" | "SHARED" | (string & {});
export interface DescribeWorkspaceImagesRequest {
  ImageIds?: string[] | undefined;
  ImageType?: ImageType | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export type WorkspaceImageErrorCode = string;
export interface UpdateResult {
  UpdateAvailable?: boolean | undefined;
  Description?: string | undefined;
}
export type WorkspaceImageErrorDetailCode =
  | "OutdatedPowershellVersion"
  | "OfficeInstalled"
  | "PCoIPAgentInstalled"
  | "WindowsUpdatesEnabled"
  | "AutoMountDisabled"
  | "WorkspacesBYOLAccountNotFound"
  | "WorkspacesBYOLAccountDisabled"
  | "DHCPDisabled"
  | "DiskFreeSpace"
  | "AdditionalDrivesAttached"
  | "OSNotSupported"
  | "DomainJoined"
  | "AzureDomainJoined"
  | "FirewallEnabled"
  | "VMWareToolsInstalled"
  | "DiskSizeExceeded"
  | "IncompatiblePartitioning"
  | "PendingReboot"
  | "AutoLogonEnabled"
  | "RealTimeUniversalDisabled"
  | "MultipleBootPartition"
  | "Requires64BitOS"
  | "ZeroRearmCount"
  | "InPlaceUpgrade"
  | "AntiVirusInstalled"
  | "UEFINotSupported"
  | "UnknownError"
  | "AppXPackagesInstalled"
  | "ReservedStorageInUse"
  | "AdditionalDrivesPresent"
  | "WindowsUpdatesRequired"
  | "SysPrepFileMissing"
  | "UserProfileMissing"
  | "InsufficientDiskSpace"
  | "EnvironmentVariablesPathMissingEntries"
  | "DomainAccountServicesFound"
  | "InvalidIp"
  | "RemoteDesktopServicesDisabled"
  | "WindowsModulesInstallerDisabled"
  | "AmazonSsmAgentEnabled"
  | "UnsupportedSecurityProtocol"
  | "MultipleUserProfiles"
  | "StagedAppxPackage"
  | "UnsupportedOsUpgrade"
  | "InsufficientRearmCount"
  | "ProtocolOSIncompatibility"
  | "MemoryIntegrityIncompatibility"
  | "RestrictedDriveLetterInUse"
  | (string & {});
export interface ErrorDetails {
  ErrorCode?: WorkspaceImageErrorDetailCode | undefined;
  ErrorMessage?: string | undefined;
}
export type ErrorDetailsList = ErrorDetails[];
export interface WorkspaceImage {
  ImageId?: string | undefined;
  Name?: string | undefined;
  Description?: string | undefined;
  OperatingSystem?: OperatingSystem | undefined;
  State?: WorkspaceImageState | undefined;
  RequiredTenancy?: WorkspaceImageRequiredTenancy | undefined;
  ErrorCode?: string | undefined;
  ErrorMessage?: string | undefined;
  Created?: Date | undefined;
  OwnerAccountId?: string | undefined;
  Updates?: UpdateResult | undefined;
  ErrorDetails?: ErrorDetails[] | undefined;
}
export type WorkspaceImageList = WorkspaceImage[];
export interface DescribeWorkspaceImagesResult {
  Images?: WorkspaceImage[] | undefined;
  NextToken?: string | undefined;
}
export type WorkspaceIdList = string[];
export interface DescribeWorkspacesRequest {
  WorkspaceIds?: string[] | undefined;
  DirectoryId?: string | undefined;
  UserName?: string | undefined;
  BundleId?: string | undefined;
  Limit?: number | undefined;
  NextToken?: string | undefined;
  WorkspaceName?: string | undefined;
}
export interface DescribeWorkspacesResult {
  Workspaces?: Workspace[] | undefined;
  NextToken?: string | undefined;
}
export interface DescribeWorkspacesConnectionStatusRequest {
  WorkspaceIds?: string[] | undefined;
  NextToken?: string | undefined;
}
export type ConnectionState = "CONNECTED" | "DISCONNECTED" | "UNKNOWN" | (string & {});
export interface WorkspaceConnectionStatus {
  WorkspaceId?: string | undefined;
  ConnectionState?: ConnectionState | undefined;
  ConnectionStateCheckTimestamp?: Date | undefined;
  LastKnownUserConnectionTimestamp?: Date | undefined;
}
export type WorkspaceConnectionStatusList = WorkspaceConnectionStatus[];
export interface DescribeWorkspacesConnectionStatusResult {
  WorkspacesConnectionStatus?: WorkspaceConnectionStatus[] | undefined;
  NextToken?: string | undefined;
}
export interface DescribeWorkspaceSnapshotsRequest {
  WorkspaceId: string;
}
export type SnapshotPropertyName =
  | "INSTALLED_APPLICATIONS"
  | "PROTOCOL_COMPATIBILITY"
  | "FIRMWARE_COMPATIBILITY"
  | (string & {});
export type WorkSpaceApplicationSummaryDisplayName = string;
export interface WorkSpaceApplicationSummary {
  ApplicationId: string;
  DisplayName?: string | undefined;
}
export type WorkSpaceApplicationSummaryList = WorkSpaceApplicationSummary[];
export interface InstalledApplicationsDifference {
  RemovedApplications?: WorkSpaceApplicationSummary[] | undefined;
}
export interface SnapshotPropertyDifferenceDetails {
  InstalledApplications?: InstalledApplicationsDifference | undefined;
}
export interface SnapshotPropertyDifference {
  PropertyName?: SnapshotPropertyName | undefined;
  Details?: SnapshotPropertyDifferenceDetails | undefined;
}
export type SnapshotPropertyDifferenceList = SnapshotPropertyDifference[];
export interface SnapshotProperties {
  PropertyDifferences?: SnapshotPropertyDifference[] | undefined;
}
export interface Snapshot {
  SnapshotTime?: Date | undefined;
  ExpirationTime?: Date | undefined;
  SnapshotProperties?: SnapshotProperties | undefined;
}
export type SnapshotList = Snapshot[];
export interface DescribeWorkspaceSnapshotsResult {
  RebuildSnapshots?: Snapshot[] | undefined;
  RestoreSnapshots?: Snapshot[] | undefined;
}
export type WorkspacesPoolIds = string[];
export type DescribeWorkspacesPoolsFilterName = "PoolName" | (string & {});
export type DescribeWorkspacesPoolsFilterValue = string;
export type DescribeWorkspacesPoolsFilterValues = string[];
export type DescribeWorkspacesPoolsFilterOperator =
  | "EQUALS"
  | "NOTEQUALS"
  | "CONTAINS"
  | "NOTCONTAINS"
  | (string & {});
export interface DescribeWorkspacesPoolsFilter {
  Name: DescribeWorkspacesPoolsFilterName;
  Values: string[];
  Operator: DescribeWorkspacesPoolsFilterOperator;
}
export type DescribeWorkspacesPoolsFilters = DescribeWorkspacesPoolsFilter[];
export interface DescribeWorkspacesPoolsRequest {
  PoolIds?: string[] | undefined;
  Filters?: DescribeWorkspacesPoolsFilter[] | undefined;
  Limit?: number | undefined;
  NextToken?: string | undefined;
}
export type WorkspacesPools = WorkspacesPool[];
export interface DescribeWorkspacesPoolsResult {
  WorkspacesPools?: WorkspacesPool[] | undefined;
  NextToken?: string | undefined;
}
export type WorkspacesPoolUserId = string;
export type Limit50 = number;
export interface DescribeWorkspacesPoolSessionsRequest {
  PoolId: string;
  UserId?: string | undefined;
  Limit?: number | undefined;
  NextToken?: string | undefined;
}
export type AuthenticationType = "SAML" | (string & {});
export type SessionConnectionState = "CONNECTED" | "NOT_CONNECTED" | (string & {});
export type SessionInstanceId = string;
export interface NetworkAccessConfiguration {
  EniPrivateIpAddress?: string | undefined;
  EniId?: string | undefined;
}
export interface WorkspacesPoolSession {
  AuthenticationType?: AuthenticationType | undefined;
  ConnectionState?: SessionConnectionState | undefined;
  SessionId: string;
  InstanceId?: string | undefined;
  PoolId: string;
  ExpirationTime?: Date | undefined;
  NetworkAccessConfiguration?: NetworkAccessConfiguration | undefined;
  StartTime?: Date | undefined;
  UserId: string;
}
export type WorkspacesPoolSessions = WorkspacesPoolSession[];
export interface DescribeWorkspacesPoolSessionsResult {
  Sessions?: WorkspacesPoolSession[] | undefined;
  NextToken?: string | undefined;
}
export interface DisassociateAccountModelsRequest {
  ModelIds: string[];
}
export interface DisassociateAccountModelsResult {}
export interface DisassociateConnectionAliasRequest {
  AliasId: string;
}
export interface DisassociateConnectionAliasResult {}
export interface DisassociateIpGroupsRequest {
  DirectoryId: string;
  GroupIds: string[];
}
export interface DisassociateIpGroupsResult {}
export interface DisassociateWorkspaceAgenticConnectorsRequest {
  WorkspaceId: string;
  AgenticConnectorIds: string[];
}
export interface DisassociateWorkspaceAgenticConnectorsResult {}
export interface DisassociateWorkspaceAgenticContextsRequest {
  WorkspaceId: string;
  AgenticContextIds: string[];
}
export interface DisassociateWorkspaceAgenticContextsResult {}
export interface DisassociateWorkspaceApplicationRequest {
  WorkspaceId: string;
  ApplicationId: string;
}
export interface DisassociateWorkspaceApplicationResult {
  Association?: WorkspaceResourceAssociation | undefined;
}
export interface DisassociateWorkspaceModelsRequest {
  WorkspaceId: string;
  ModelIds: string[];
}
export interface DisassociateWorkspaceModelsResult {}
export interface GetAccountLinkRequest {
  LinkId?: string | undefined;
  LinkedAccountId?: string | undefined;
}
export interface GetAccountLinkResult {
  AccountLink?: AccountLink | undefined;
}
export interface GetAgenticAccountSetupRequest {}
export type AgenticAccountSetupStatus =
  | "NOT_SET_UP"
  | "SETTING_UP"
  | "READY"
  | "SETUP_FAILED"
  | "FAILED"
  | "UPDATING"
  | "UPDATE_FAILED"
  | (string & {});
export type AgenticAccountSetupErrorCode =
  | "INFERENCE_PROVIDER_ACCESS_DENIED"
  | "GATEWAY_FAILED"
  | "ROLE_NOT_ASSUMABLE"
  | "INSUFFICIENT_CAPACITY"
  | "UNKNOWN"
  | "INTERNAL_ERROR"
  | (string & {});
export type AgenticAccountSetupErrorMessage = string;
export interface AgenticAccountSetup {
  Status: AgenticAccountSetupStatus;
  ErrorCode?: AgenticAccountSetupErrorCode | undefined;
  ErrorMessage?: string | undefined;
}
export interface GetAgenticAccountSetupResult {
  AgenticAccountSetup: AgenticAccountSetup;
}
export interface GetAgenticContextRequest {
  AgenticContextId: string;
}
export interface AgenticContext {
  Id: string;
  Name: string;
  Description?: string | undefined;
  ContextType: AgenticContextType;
  TargetFilePath: string;
  ContextBody?: redacted.Redacted<string> | undefined;
  ContextBodySizeBytes?: number | undefined;
  CreatedAt: Date;
  UpdatedAt: Date;
}
export interface GetAgenticContextResult {
  AgenticContext: AgenticContext;
}
export interface GetAgenticWorkspaceConfigurationRequest {
  WorkspaceId: string;
}
export interface WorkspaceModel {
  Id: string;
  Name: string;
}
export type WorkspaceModelList = WorkspaceModel[];
export interface WorkspaceAgentRuntime {
  Id: string;
  Name: string;
}
export interface WorkspaceAgenticConnector {
  Id: string;
  Name: string;
}
export type WorkspaceAgenticConnectorList = WorkspaceAgenticConnector[];
export type ContextFileName = string;
export interface WorkspaceAgenticContext {
  Id: string;
  Name: string;
  ContextType: AgenticContextType;
  FileName: string;
}
export type WorkspaceAgenticContextList = WorkspaceAgenticContext[];
export type EnforcedPolicySyncStatus = "PENDING_UPDATE" | "IN_SYNC" | "FAILED" | (string & {});
export type EnforcedPolicyErrorCode = "POLICY_APPLY_FAILED" | (string & {});
export type AgenticRuntimeErrorMessage = string;
export interface WorkspaceEnforcedPolicyAssociation {
  PolicyId: string;
  SyncStatus?: EnforcedPolicySyncStatus | undefined;
  ErrorCode?: EnforcedPolicyErrorCode | undefined;
  ErrorMessage?: string | undefined;
}
export interface AgentEnforcedPolicyAssociation {
  PolicyId: string;
  SyncStatus?: EnforcedPolicySyncStatus | undefined;
  ErrorCode?: EnforcedPolicyErrorCode | undefined;
  ErrorMessage?: string | undefined;
}
export type AgenticRuntimeStatus =
  | "AVAILABLE"
  | "PENDING"
  | "IMPAIRED"
  | "ERROR"
  | "UNKNOWN"
  | (string & {});
export type AgenticRuntimeErrorCode =
  | "BOOT"
  | "INSTALL"
  | "RECONCILE"
  | "SELF_UPDATE"
  | "ROLLBACK"
  | "AGENT_UPDATE_REQUIRED"
  | "CREDENTIAL_REFRESH_FAILING"
  | "PERMISSION_DENIED"
  | "SESSION_CAPACITY_EXHAUSTED"
  | "BOOT_TIMED_OUT"
  | "RECONCILE_TIMED_OUT"
  | "CODING_AGENT_BINARY_MISSING"
  | "CODING_AGENT_BINARY_CORRUPT"
  | "CREDENTIALS_EXPIRED"
  | "CONFIG_APPLY_FAILED"
  | "DCV_CHANNEL_UNAVAILABLE"
  | "WORKSPACE_NOT_RUNNING"
  | "AGENT_UNREACHABLE"
  | (string & {});
export interface AgenticRuntimeState {
  Status: AgenticRuntimeStatus;
  ErrorCode?: AgenticRuntimeErrorCode | undefined;
  ErrorMessage?: string | undefined;
}
export interface AgenticWorkspaceConfiguration {
  Models: WorkspaceModel[];
  AgentRuntime: WorkspaceAgentRuntime;
  Connectors?: WorkspaceAgenticConnector[] | undefined;
  Contexts?: WorkspaceAgenticContext[] | undefined;
  WorkspaceEnforcedPolicy?: WorkspaceEnforcedPolicyAssociation | undefined;
  AgentEnforcedPolicy?: AgentEnforcedPolicyAssociation | undefined;
  AgenticRuntimeState?: AgenticRuntimeState | undefined;
  AgenticManagementMode?: AgenticManagementMode | undefined;
}
export interface GetAgenticWorkspaceConfigurationResult {
  AgenticWorkspaceConfiguration: AgenticWorkspaceConfiguration;
}
export type DefaultLogo = Uint8Array;
export interface DefaultImportClientBrandingAttributes {
  Logo?: Uint8Array | undefined;
  SupportEmail?: string | undefined;
  SupportLink?: string | undefined;
  ForgotPasswordLink?: string | undefined;
  LoginMessage?: { [key: string]: string | undefined } | undefined;
}
export type IosLogo = Uint8Array;
export type Ios2XLogo = Uint8Array;
export type Ios3XLogo = Uint8Array;
export interface IosImportClientBrandingAttributes {
  Logo?: Uint8Array | undefined;
  Logo2x?: Uint8Array | undefined;
  Logo3x?: Uint8Array | undefined;
  SupportEmail?: string | undefined;
  SupportLink?: string | undefined;
  ForgotPasswordLink?: string | undefined;
  LoginMessage?: { [key: string]: string | undefined } | undefined;
}
export interface ImportClientBrandingRequest {
  ResourceId: string;
  DeviceTypeWindows?: DefaultImportClientBrandingAttributes | undefined;
  DeviceTypeOsx?: DefaultImportClientBrandingAttributes | undefined;
  DeviceTypeAndroid?: DefaultImportClientBrandingAttributes | undefined;
  DeviceTypeIos?: IosImportClientBrandingAttributes | undefined;
  DeviceTypeLinux?: DefaultImportClientBrandingAttributes | undefined;
  DeviceTypeWeb?: DefaultImportClientBrandingAttributes | undefined;
}
export interface ImportClientBrandingResult {
  DeviceTypeWindows?: DefaultClientBrandingAttributes | undefined;
  DeviceTypeOsx?: DefaultClientBrandingAttributes | undefined;
  DeviceTypeAndroid?: DefaultClientBrandingAttributes | undefined;
  DeviceTypeIos?: IosClientBrandingAttributes | undefined;
  DeviceTypeLinux?: DefaultClientBrandingAttributes | undefined;
  DeviceTypeWeb?: DefaultClientBrandingAttributes | undefined;
}
export type ImageComputeType =
  | "BASE"
  | "GRAPHICS_G4DN"
  | "GRAPHICS_G6"
  | "GRAPHICS_G7"
  | (string & {});
export type CustomImageProtocol = "PCOIP" | "DCV" | "BYOP" | (string & {});
export type Platform = "WINDOWS" | (string & {});
export type OSVersion = "Windows_10" | "Windows_11" | (string & {});
export type ImageValidationMode = "CUSTOMER_MANAGED" | "SERVICE_MANAGED" | (string & {});
export interface ImportCustomWorkspaceImageRequest {
  ImageName: string;
  ImageDescription: string;
  ComputeType: ImageComputeType;
  Protocol: CustomImageProtocol;
  ImageSource: ImageSourceIdentifier;
  InfrastructureConfigurationArn: string;
  Platform: Platform;
  OsVersion: OSVersion;
  Tags?: Tag[] | undefined;
  ImageValidationMode?: ImageValidationMode | undefined;
}
export interface ImportCustomWorkspaceImageResult {
  ImageId?: string | undefined;
  State?: CustomWorkspaceImageImportState | undefined;
}
export type WorkspaceImageIngestionProcess =
  | "BYOL_REGULAR"
  | "BYOL_GRAPHICS"
  | "BYOL_GRAPHICSPRO"
  | "BYOL_GRAPHICS_G4DN"
  | "BYOL_REGULAR_WSP"
  | "BYOL_GRAPHICS_G4DN_WSP"
  | "BYOL_REGULAR_BYOP"
  | "BYOL_GRAPHICS_G4DN_BYOP"
  | (string & {});
export type Application = "Microsoft_Office_2016" | "Microsoft_Office_2019" | (string & {});
export type ApplicationList = Application[];
export interface ImportWorkspaceImageRequest {
  Ec2ImageId: string;
  IngestionProcess: WorkspaceImageIngestionProcess;
  ImageName: string;
  ImageDescription: string;
  Tags?: Tag[] | undefined;
  Applications?: Application[] | undefined;
}
export interface ImportWorkspaceImageResult {
  ImageId?: string | undefined;
}
export type LinkStatusFilterList = AccountLinkStatusEnum[];
export interface ListAccountLinksRequest {
  LinkStatusFilter?: AccountLinkStatusEnum[] | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export type AccountLinkList = AccountLink[];
export interface ListAccountLinksResult {
  AccountLinks?: AccountLink[] | undefined;
  NextToken?: string | undefined;
}
export type Limit100 = number;
export interface ListAccountModelsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type AccountModelStatus = "ASSOCIATED" | (string & {});
export interface AccountModel {
  ModelId: string;
  Name?: string | undefined;
  Status: AccountModelStatus;
}
export type AccountModelList = AccountModel[];
export interface ListAccountModelsResult {
  Models: AccountModel[];
  NextToken?: string | undefined;
}
export interface ListAgentEnforcedPoliciesRequest {
  Owner?: ResourceOwnerType | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface AgentEnforcedPolicyListSummary {
  Id: string;
  Name: string;
  Owner: ResourceOwnerType;
}
export type AgentEnforcedPolicyListSummaryPage = AgentEnforcedPolicyListSummary[];
export interface ListAgentEnforcedPoliciesResult {
  PolicySummaries: AgentEnforcedPolicyListSummary[];
  NextToken?: string | undefined;
}
export interface ListAgenticConnectorsRequest {
  ActivationStatus?: AgenticConnectorActivationStatus | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface AgenticConnectorSummary {
  Id: string;
  Name: string;
  Description?: string | undefined;
  ServerType: AgenticConnectorServerType;
  AuthType: AgenticConnectorAuthType;
  ActivationStatus: AgenticConnectorActivationStatus;
}
export type AgenticConnectorSummaryPage = AgenticConnectorSummary[];
export interface ListAgenticConnectorsResult {
  AgenticConnectorSummaries: AgenticConnectorSummary[];
  NextToken?: string | undefined;
}
export interface ListAgenticContextsRequest {
  ContextType?: AgenticContextType | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface AgenticContextSummary {
  Id: string;
  Name: string;
  Description?: string | undefined;
  ContextType: AgenticContextType;
}
export type AgenticContextSummaryPage = AgenticContextSummary[];
export interface ListAgenticContextsResult {
  AgenticContextSummaries: AgenticContextSummary[];
  NextToken?: string | undefined;
}
export interface ListAgenticPersonaConfigurationsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface AgenticPersonaConfigurationSummary {
  Id: string;
  Name: string;
  Description?: string | undefined;
  AgenticManagementMode?: AgenticManagementMode | undefined;
}
export type AgenticPersonaConfigurationSummaryPage = AgenticPersonaConfigurationSummary[];
export interface ListAgenticPersonaConfigurationsResult {
  AgenticPersonaConfigurationSummaries: AgenticPersonaConfigurationSummary[];
  NextToken?: string | undefined;
}
export type ManagementCidrRangeConstraint = string;
export type ManagementCidrRangeMaxResults = number;
export interface ListAvailableManagementCidrRangesRequest {
  ManagementCidrRangeConstraint: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type DedicatedTenancyCidrRangeList = string[];
export interface ListAvailableManagementCidrRangesResult {
  ManagementCidrRanges?: string[] | undefined;
  NextToken?: string | undefined;
}
export interface ListSupportedModelsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ModelSummary {
  ModelId: string;
  Name: string;
}
export type ModelSummaryList = ModelSummary[];
export interface ListSupportedModelsResult {
  ModelSummaries: ModelSummary[];
  NextToken?: string | undefined;
}
export interface ListWorkspaceEnforcedPoliciesRequest {
  Owner?: ResourceOwnerType | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface WorkspaceEnforcedPolicyListSummary {
  Id: string;
  Name: string;
  Owner: ResourceOwnerType;
}
export type WorkspaceEnforcedPolicyListSummaryPage = WorkspaceEnforcedPolicyListSummary[];
export interface ListWorkspaceEnforcedPoliciesResult {
  PolicySummaries: WorkspaceEnforcedPolicyListSummary[];
  NextToken?: string | undefined;
}
export interface MigrateWorkspaceRequest {
  SourceWorkspaceId: string;
  BundleId: string;
}
export interface MigrateWorkspaceResult {
  SourceWorkspaceId?: string | undefined;
  TargetWorkspaceId?: string | undefined;
}
export type DedicatedTenancySupportEnum = "ENABLED" | (string & {});
export interface ModifyAccountRequest {
  DedicatedTenancySupport?: DedicatedTenancySupportEnum | undefined;
  DedicatedTenancyManagementCidrRange?: string | undefined;
}
export interface ModifyAccountResult {
  Message?: string | undefined;
}
export type DeletableCertificateBasedAuthProperty =
  | "CERTIFICATE_BASED_AUTH_PROPERTIES_CERTIFICATE_AUTHORITY_ARN"
  | (string & {});
export type DeletableCertificateBasedAuthPropertiesList = DeletableCertificateBasedAuthProperty[];
export interface ModifyCertificateBasedAuthPropertiesRequest {
  ResourceId: string;
  CertificateBasedAuthProperties?: CertificateBasedAuthProperties | undefined;
  PropertiesToDelete?: DeletableCertificateBasedAuthProperty[] | undefined;
}
export interface ModifyCertificateBasedAuthPropertiesResult {}
export interface ModifyClientPropertiesRequest {
  ResourceId: string;
  ClientProperties: ClientProperties;
}
export interface ModifyClientPropertiesResult {}
export interface ModifyEndpointEncryptionModeRequest {
  DirectoryId: string;
  EndpointEncryptionMode: EndpointEncryptionMode;
}
export interface ModifyEndpointEncryptionModeResponse {}
export type DeletableSamlProperty =
  | "SAML_PROPERTIES_USER_ACCESS_URL"
  | "SAML_PROPERTIES_RELAY_STATE_PARAMETER_NAME"
  | (string & {});
export type DeletableSamlPropertiesList = DeletableSamlProperty[];
export interface ModifySamlPropertiesRequest {
  ResourceId: string;
  SamlProperties?: SamlProperties | undefined;
  PropertiesToDelete?: DeletableSamlProperty[] | undefined;
}
export interface ModifySamlPropertiesResult {}
export interface ModifySelfservicePermissionsRequest {
  ResourceId: string;
  SelfservicePermissions: SelfservicePermissions;
}
export interface ModifySelfservicePermissionsResult {}
export interface ModifyStreamingPropertiesRequest {
  ResourceId: string;
  StreamingProperties?: StreamingProperties | undefined;
}
export interface ModifyStreamingPropertiesResult {}
export interface ModifyWorkspaceAccessPropertiesRequest {
  ResourceId: string;
  WorkspaceAccessProperties: WorkspaceAccessProperties;
}
export interface ModifyWorkspaceAccessPropertiesResult {}
export interface WorkspaceCreationProperties {
  EnableInternetAccess?: boolean | undefined;
  DefaultOu?: string | undefined;
  CustomSecurityGroupId?: string | undefined;
  UserEnabledAsLocalAdministrator?: boolean | undefined;
  EnableMaintenanceMode?: boolean | undefined;
  InstanceIamRoleArn?: string | undefined;
}
export interface ModifyWorkspaceCreationPropertiesRequest {
  ResourceId: string;
  WorkspaceCreationProperties: WorkspaceCreationProperties;
}
export interface ModifyWorkspaceCreationPropertiesResult {}
export type WorkspaceIamResourceId = string;
export type DeletableIamProperty = "WORKSPACE_IAM_ROLE_ARN" | (string & {});
export type DeletableIamPropertiesList = DeletableIamProperty[];
export interface ModifyWorkspaceIamPropertiesRequest {
  ResourceId: string;
  WorkspaceIamRoleArn?: string | undefined;
  PropertiesToDelete?: DeletableIamProperty[] | undefined;
}
export interface ModifyWorkspaceIamPropertiesResult {}
export interface ModifyWorkspacePropertiesRequest {
  WorkspaceId: string;
  WorkspaceProperties?: WorkspaceProperties | undefined;
  DataReplication?: DataReplication | undefined;
}
export interface ModifyWorkspacePropertiesResult {}
export type TargetWorkspaceState = "AVAILABLE" | "ADMIN_MAINTENANCE" | (string & {});
export interface ModifyWorkspaceStateRequest {
  WorkspaceId: string;
  WorkspaceState: TargetWorkspaceState;
}
export interface ModifyWorkspaceStateResult {}
export interface RebootRequest {
  WorkspaceId: string;
}
export type RebootWorkspaceRequests = RebootRequest[];
export interface RebootWorkspacesRequest {
  RebootWorkspaceRequests: RebootRequest[];
}
export interface FailedWorkspaceChangeRequest {
  WorkspaceId?: string | undefined;
  ErrorCode?: string | undefined;
  ErrorMessage?: string | undefined;
}
export type FailedRebootWorkspaceRequests = FailedWorkspaceChangeRequest[];
export interface RebootWorkspacesResult {
  FailedRequests?: FailedWorkspaceChangeRequest[] | undefined;
}
export interface RebuildRequest {
  WorkspaceId: string;
  SelectedSnapshotTimestamp?: Date | undefined;
}
export type RebuildWorkspaceRequests = RebuildRequest[];
export interface RebuildWorkspacesRequest {
  RebuildWorkspaceRequests: RebuildRequest[];
}
export type FailedRebuildWorkspaceRequests = FailedWorkspaceChangeRequest[];
export interface RebuildWorkspacesResult {
  FailedRequests?: FailedWorkspaceChangeRequest[] | undefined;
}
export interface RegisterWorkspaceDirectoryRequest {
  DirectoryId?: string | undefined;
  SubnetIds?: string[] | undefined;
  EnableSelfService?: boolean | undefined;
  Tenancy?: Tenancy | undefined;
  Tags?: Tag[] | undefined;
  WorkspaceDirectoryName?: string | undefined;
  WorkspaceDirectoryDescription?: string | undefined;
  UserIdentityType?: UserIdentityType | undefined;
  WorkspaceOsUserMode?: WorkspaceOSUserMode | undefined;
  IdcInstanceArn?: string | undefined;
  MicrosoftEntraConfig?: MicrosoftEntraConfig | undefined;
  WorkspaceType?: WorkspaceType | undefined;
  ActiveDirectoryConfig?: ActiveDirectoryConfig | undefined;
}
export interface RegisterWorkspaceDirectoryResult {
  DirectoryId?: string | undefined;
  State?: WorkspaceDirectoryState | undefined;
}
export interface RejectAccountLinkInvitationRequest {
  LinkId: string;
  ClientToken?: string | undefined;
}
export interface RejectAccountLinkInvitationResult {
  AccountLink?: AccountLink | undefined;
}
export interface RestoreWorkspaceRequest {
  WorkspaceId: string;
  SelectedSnapshotTimestamp?: Date | undefined;
}
export interface RestoreWorkspaceResult {}
export type IpRevokedRuleList = string[];
export interface RevokeIpRulesRequest {
  GroupId: string;
  UserRules: string[];
}
export interface RevokeIpRulesResult {}
export interface StartAgenticAccountSetupRequest {
  ClientToken?: string | undefined;
}
export interface StartAgenticAccountSetupResult {
  AgenticAccountSetup: AgenticAccountSetup;
}
export interface StartRequest {
  WorkspaceId?: string | undefined;
}
export type StartWorkspaceRequests = StartRequest[];
export interface StartWorkspacesRequest {
  StartWorkspaceRequests: StartRequest[];
}
export type FailedStartWorkspaceRequests = FailedWorkspaceChangeRequest[];
export interface StartWorkspacesResult {
  FailedRequests?: FailedWorkspaceChangeRequest[] | undefined;
}
export interface StartWorkspacesPoolRequest {
  PoolId: string;
}
export interface StartWorkspacesPoolResult {}
export interface StopRequest {
  WorkspaceId?: string | undefined;
}
export type StopWorkspaceRequests = StopRequest[];
export interface StopWorkspacesRequest {
  StopWorkspaceRequests: StopRequest[];
}
export type FailedStopWorkspaceRequests = FailedWorkspaceChangeRequest[];
export interface StopWorkspacesResult {
  FailedRequests?: FailedWorkspaceChangeRequest[] | undefined;
}
export interface StopWorkspacesPoolRequest {
  PoolId: string;
}
export interface StopWorkspacesPoolResult {}
export interface TerminateRequest {
  WorkspaceId: string;
}
export type TerminateWorkspaceRequests = TerminateRequest[];
export interface TerminateWorkspacesRequest {
  TerminateWorkspaceRequests: TerminateRequest[];
}
export type FailedTerminateWorkspaceRequests = FailedWorkspaceChangeRequest[];
export interface TerminateWorkspacesResult {
  FailedRequests?: FailedWorkspaceChangeRequest[] | undefined;
}
export interface TerminateWorkspacesPoolRequest {
  PoolId: string;
}
export interface TerminateWorkspacesPoolResult {}
export interface TerminateWorkspacesPoolSessionRequest {
  SessionId: string;
}
export interface TerminateWorkspacesPoolSessionResult {}
export type AgenticConnectorTargetActivationStatus = "ACTIVATED" | "DEACTIVATED" | (string & {});
export interface UpdateAgenticConnectorActivationStatusRequest {
  AgenticConnectorId: string;
  ActivationStatus: AgenticConnectorTargetActivationStatus;
}
export interface UpdateAgenticConnectorActivationStatusResult {
  AgenticConnector: AgenticConnector;
}
export interface UpdateConnectClientAddInRequest {
  AddInId: string;
  ResourceId: string;
  Name?: string | undefined;
  URL?: string | undefined;
}
export interface UpdateConnectClientAddInResult {}
export interface UpdateConnectionAliasPermissionRequest {
  AliasId: string;
  ConnectionAliasPermission: ConnectionAliasPermission;
}
export interface UpdateConnectionAliasPermissionResult {}
export interface UpdateRulesOfIpGroupRequest {
  GroupId: string;
  UserRules: IpRuleItem[];
}
export interface UpdateRulesOfIpGroupResult {}
export interface UpdateWorkspaceBundleRequest {
  BundleId?: string | undefined;
  ImageId?: string | undefined;
}
export interface UpdateWorkspaceBundleResult {}
export interface UpdateWorkspaceImagePermissionRequest {
  ImageId: string;
  AllowCopyImage: boolean;
  SharedAccountId: string;
}
export interface UpdateWorkspaceImagePermissionResult {}
export interface UpdateWorkspacesPoolRequest {
  PoolId: string;
  Description?: string | undefined;
  BundleId?: string | undefined;
  DirectoryId?: string | undefined;
  Capacity?: Capacity | undefined;
  ApplicationSettings?: ApplicationSettingsRequest | undefined;
  TimeoutSettings?: TimeoutSettings | undefined;
  RunningMode?: PoolsRunningMode | undefined;
}
export interface UpdateWorkspacesPoolResult {
  WorkspacesPool?: WorkspacesPool | undefined;
}
export type ExceptionMessage = string;
export type ExceptionResourceId = string;
export type ExceptionResourceType = string;
export type ExceptionServiceCode = string;
export type ExceptionQuotaCode = string;
export type ExceptionErrorCode = string;
export type AcceptAccountLinkInvitationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Accepts the account link invitation.
 *
 * There's currently no unlinking capability after you accept the account linking invitation.
 */
export const acceptAccountLinkInvitation: API.OperationMethod<
  AcceptAccountLinkInvitationRequest & RegionInput,
  AcceptAccountLinkInvitationResult,
  AcceptAccountLinkInvitationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(976, __c61, 0) as any as S.Schema<AcceptAccountLinkInvitationRequest>,
  output: __S(1008, __c63, 0) as any as S.Schema<AcceptAccountLinkInvitationResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AcceptAccountLinkInvitation",
  telemetry: TELEMETRY,
  span: "AcceptAccountLinkInvitation",
}));

export type AssociateAccountModelsError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Adds models from the supported model catalog to your account's model list. The operation ignores models that are already on the list. You can specify up to 25 models in a request. If a model isn't in the supported model catalog, the operation returns an error. If the request would exceed the maximum number of models on your account's model list, the operation returns `ServiceQuotaExceededException`.
 */
export const associateAccountModels: API.OperationMethod<
  AssociateAccountModelsRequest & RegionInput,
  AssociateAccountModelsResult,
  AssociateAccountModelsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1024, __c64, 0) as any as S.Schema<AssociateAccountModelsRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<AssociateAccountModelsResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateAccountModels",
  telemetry: TELEMETRY,
  span: "AssociateAccountModels",
}));

export type AssociateAgentEnforcedPolicyError =
  | AccessDeniedException
  | ConflictException
  | PolicyApplyFailedException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Associates an agent-enforced policy with the specified WorkSpace, replacing its current agent-enforced policy. If the WorkSpace can't apply the policy, the policy stays associated and the operation returns `PolicyApplyFailedException`. If the WorkSpace is in a state that doesn't allow the change, the policy is being deleted, or another request changed the WorkSpace's agent-enforced policy at the same time, the operation returns `ConflictException`.
 */
export const associateAgentEnforcedPolicy: API.OperationMethod<
  AssociateAgentEnforcedPolicyRequest & RegionInput,
  AssociateAgentEnforcedPolicyResult,
  AssociateAgentEnforcedPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1072, __c67, 0) as any as S.Schema<AssociateAgentEnforcedPolicyRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<AssociateAgentEnforcedPolicyResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    PolicyApplyFailedException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateAgentEnforcedPolicy",
  telemetry: TELEMETRY,
  span: "AssociateAgentEnforcedPolicy",
}));

export type AssociateConnectionAliasError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | OperationNotSupportedException
  | ResourceAssociatedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Associates the specified connection alias with the specified directory to enable
 * cross-Region redirection. For more information, see Cross-Region
 * Redirection for Amazon WorkSpaces.
 *
 * Before performing this operation, call
 * DescribeConnectionAliases to make sure that the current state of the
 * connection alias is `CREATED`.
 */
export const associateConnectionAlias: API.OperationMethod<
  AssociateConnectionAliasRequest & RegionInput,
  AssociateConnectionAliasResult,
  AssociateConnectionAliasError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1088, __c68, 0) as any as S.Schema<AssociateConnectionAliasRequest>,
  output: __S(1089, __c68, 1) as any as S.Schema<AssociateConnectionAliasResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    OperationNotSupportedException,
    ResourceAssociatedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateConnectionAlias",
  telemetry: TELEMETRY,
  span: "AssociateConnectionAlias",
}));

export type AssociateIpGroupsError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | OperationNotSupportedException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Associates the specified IP access control group with the specified directory.
 */
export const associateIpGroups: API.OperationMethod<
  AssociateIpGroupsRequest & RegionInput,
  AssociateIpGroupsResult,
  AssociateIpGroupsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1104, __c69, 0) as any as S.Schema<AssociateIpGroupsRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<AssociateIpGroupsResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    OperationNotSupportedException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateIpGroups",
  telemetry: TELEMETRY,
  span: "AssociateIpGroups",
}));

export type AssociateWorkspaceAgenticConnectorsError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Associates agentic connectors with the specified WorkSpace. The operation ignores connectors that are already associated with the WorkSpace. The connectors must be activated for your account. To activate a connector, call `UpdateAgenticConnectorActivationStatus`. A WorkSpace can have up to 25 connectors. If the request would exceed this limit, the operation returns `ServiceQuotaExceededException`.
 */
export const associateWorkspaceAgenticConnectors: API.OperationMethod<
  AssociateWorkspaceAgenticConnectorsRequest & RegionInput,
  AssociateWorkspaceAgenticConnectorsResult,
  AssociateWorkspaceAgenticConnectorsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1120, __c70, 0) as any as S.Schema<AssociateWorkspaceAgenticConnectorsRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<AssociateWorkspaceAgenticConnectorsResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateWorkspaceAgenticConnectors",
  telemetry: TELEMETRY,
  span: "AssociateWorkspaceAgenticConnectors",
}));

export type AssociateWorkspaceAgenticContextsError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Associates agentic contexts with the specified WorkSpace. The operation ignores contexts that are already associated with the WorkSpace. A WorkSpace can have up to 50 contexts. If the request would exceed this limit, the operation returns `ServiceQuotaExceededException`.
 */
export const associateWorkspaceAgenticContexts: API.OperationMethod<
  AssociateWorkspaceAgenticContextsRequest & RegionInput,
  AssociateWorkspaceAgenticContextsResult,
  AssociateWorkspaceAgenticContextsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1136, __c71, 0) as any as S.Schema<AssociateWorkspaceAgenticContextsRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<AssociateWorkspaceAgenticContextsResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateWorkspaceAgenticContexts",
  telemetry: TELEMETRY,
  span: "AssociateWorkspaceAgenticContexts",
}));

export type AssociateWorkspaceApplicationError =
  | AccessDeniedException
  | ApplicationNotSupportedException
  | ComputeNotCompatibleException
  | IncompatibleApplicationsException
  | InvalidParameterValuesException
  | OperatingSystemNotCompatibleException
  | OperationNotSupportedException
  | ResourceAlreadyExistsException
  | ResourceInUseException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Associates the specified application to the specified WorkSpace.
 */
export const associateWorkspaceApplication: API.OperationMethod<
  AssociateWorkspaceApplicationRequest & RegionInput,
  AssociateWorkspaceApplicationResult,
  AssociateWorkspaceApplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1152, __c72, 0) as any as S.Schema<AssociateWorkspaceApplicationRequest>,
  output: __S(1168, __c73, 0) as any as S.Schema<AssociateWorkspaceApplicationResult>,
  errors: [
    AccessDeniedException,
    ApplicationNotSupportedException,
    ComputeNotCompatibleException,
    IncompatibleApplicationsException,
    InvalidParameterValuesException,
    OperatingSystemNotCompatibleException,
    OperationNotSupportedException,
    ResourceAlreadyExistsException,
    ResourceInUseException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateWorkspaceApplication",
  telemetry: TELEMETRY,
  span: "AssociateWorkspaceApplication",
}));

export type AssociateWorkspaceEnforcedPolicyError =
  | AccessDeniedException
  | ConflictException
  | PolicyApplyFailedException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Associates a WorkSpace-enforced policy with the specified WorkSpace, replacing its current WorkSpace-enforced policy. If the WorkSpace can't apply the policy, the policy stays associated and the operation returns `PolicyApplyFailedException`. If the WorkSpace is in a state that doesn't allow the change, the policy is being deleted, or another request changed the WorkSpace's WorkSpace-enforced policy at the same time, the operation returns `ConflictException`.
 */
export const associateWorkspaceEnforcedPolicy: API.OperationMethod<
  AssociateWorkspaceEnforcedPolicyRequest & RegionInput,
  AssociateWorkspaceEnforcedPolicyResult,
  AssociateWorkspaceEnforcedPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1216, __c76, 0) as any as S.Schema<AssociateWorkspaceEnforcedPolicyRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<AssociateWorkspaceEnforcedPolicyResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    PolicyApplyFailedException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateWorkspaceEnforcedPolicy",
  telemetry: TELEMETRY,
  span: "AssociateWorkspaceEnforcedPolicy",
}));

export type AssociateWorkspaceModelsError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Associates models with the specified WorkSpace. The models must be on your account's model list. The operation ignores models that are already associated with the WorkSpace. A WorkSpace can have up to 25 models. If the request would exceed this limit, the operation returns `ServiceQuotaExceededException`.
 */
export const associateWorkspaceModels: API.OperationMethod<
  AssociateWorkspaceModelsRequest & RegionInput,
  AssociateWorkspaceModelsResult,
  AssociateWorkspaceModelsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1232, __c77, 0) as any as S.Schema<AssociateWorkspaceModelsRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<AssociateWorkspaceModelsResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateWorkspaceModels",
  telemetry: TELEMETRY,
  span: "AssociateWorkspaceModels",
}));

export type AuthorizeIpRulesError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Adds one or more rules to the specified IP access control group.
 *
 * This action gives users permission to access their WorkSpaces from the CIDR address
 * ranges specified in the rules.
 */
export const authorizeIpRules: API.OperationMethod<
  AuthorizeIpRulesRequest & RegionInput,
  AuthorizeIpRulesResult,
  AuthorizeIpRulesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1248, __c78, 0) as any as S.Schema<AuthorizeIpRulesRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<AuthorizeIpRulesResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AuthorizeIpRules",
  telemetry: TELEMETRY,
  span: "AuthorizeIpRules",
}));

export type BatchGetAgentEnforcedPolicyError =
  | AccessDeniedException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Describes the specified agent-enforced policies.
 */
export const batchGetAgentEnforcedPolicy: API.OperationMethod<
  BatchGetAgentEnforcedPolicyRequest & RegionInput,
  BatchGetAgentEnforcedPolicyResult,
  BatchGetAgentEnforcedPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1280, __c80, 0) as any as S.Schema<BatchGetAgentEnforcedPolicyRequest>,
  output: __S(1300, __c81, 4) as any as S.Schema<BatchGetAgentEnforcedPolicyResult>,
  errors: [AccessDeniedException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetAgentEnforcedPolicy",
  telemetry: TELEMETRY,
  span: "BatchGetAgentEnforcedPolicy",
}));

export type BatchGetAgenticConnectorError =
  | AccessDeniedException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Describes the specified agentic connectors.
 */
export const batchGetAgenticConnector: API.OperationMethod<
  BatchGetAgenticConnectorRequest & RegionInput,
  BatchGetAgenticConnectorResult,
  BatchGetAgenticConnectorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1312, __c82, 0) as any as S.Schema<BatchGetAgenticConnectorRequest>,
  output: __S(1316, __c82, 4) as any as S.Schema<BatchGetAgenticConnectorResult>,
  errors: [AccessDeniedException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetAgenticConnector",
  telemetry: TELEMETRY,
  span: "BatchGetAgenticConnector",
}));

export type BatchGetAgenticContextMetadataError =
  | AccessDeniedException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Describes the specified agentic contexts, without their bodies. To get the body of a context, call `GetAgenticContext`. If you don't have permission to describe any one of the specified contexts, the operation returns `AccessDeniedException` and no results.
 */
export const batchGetAgenticContextMetadata: API.OperationMethod<
  BatchGetAgenticContextMetadataRequest & RegionInput,
  BatchGetAgenticContextMetadataResult,
  BatchGetAgenticContextMetadataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1344, __c84, 0) as any as S.Schema<BatchGetAgenticContextMetadataRequest>,
  output: __S(1349, __c84, 5) as any as S.Schema<BatchGetAgenticContextMetadataResult>,
  errors: [AccessDeniedException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetAgenticContextMetadata",
  telemetry: TELEMETRY,
  span: "BatchGetAgenticContextMetadata",
}));

export type BatchGetAgenticPersonaConfigurationError =
  | AccessDeniedException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Describes the specified agentic persona configurations. If you don't have permission to describe any one of the specified persona configurations, the operation returns `AccessDeniedException` and no results.
 */
export const batchGetAgenticPersonaConfiguration: API.OperationMethod<
  BatchGetAgenticPersonaConfigurationRequest & RegionInput,
  BatchGetAgenticPersonaConfigurationResult,
  BatchGetAgenticPersonaConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1360, __c85, 0) as any as S.Schema<BatchGetAgenticPersonaConfigurationRequest>,
  output: __S(1365, __c85, 5) as any as S.Schema<BatchGetAgenticPersonaConfigurationResult>,
  errors: [AccessDeniedException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetAgenticPersonaConfiguration",
  telemetry: TELEMETRY,
  span: "BatchGetAgenticPersonaConfiguration",
}));

export type BatchGetAgentRuntimeError =
  | AccessDeniedException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Describes the specified agent runtimes.
 */
export const batchGetAgentRuntime: API.OperationMethod<
  BatchGetAgentRuntimeRequest & RegionInput,
  BatchGetAgentRuntimeResult,
  BatchGetAgentRuntimeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1376, __c86, 0) as any as S.Schema<BatchGetAgentRuntimeRequest>,
  output: __S(1379, __c86, 3) as any as S.Schema<BatchGetAgentRuntimeResult>,
  errors: [AccessDeniedException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetAgentRuntime",
  telemetry: TELEMETRY,
  span: "BatchGetAgentRuntime",
}));

export type BatchGetModelError =
  | AccessDeniedException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Describes the specified models from the supported model catalog.
 */
export const batchGetModel: API.OperationMethod<
  BatchGetModelRequest & RegionInput,
  BatchGetModelResult,
  BatchGetModelError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1408, __c88, 0) as any as S.Schema<BatchGetModelRequest>,
  output: __S(1411, __c88, 3) as any as S.Schema<BatchGetModelResult>,
  errors: [AccessDeniedException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetModel",
  telemetry: TELEMETRY,
  span: "BatchGetModel",
}));

export type BatchGetWorkspaceEnforcedPolicyError =
  | AccessDeniedException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Describes the specified WorkSpace-enforced policies.
 */
export const batchGetWorkspaceEnforcedPolicy: API.OperationMethod<
  BatchGetWorkspaceEnforcedPolicyRequest & RegionInput,
  BatchGetWorkspaceEnforcedPolicyResult,
  BatchGetWorkspaceEnforcedPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1440, __c90, 0) as any as S.Schema<BatchGetWorkspaceEnforcedPolicyRequest>,
  output: __S(1300, __c81, 4) as any as S.Schema<BatchGetWorkspaceEnforcedPolicyResult>,
  errors: [AccessDeniedException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetWorkspaceEnforcedPolicy",
  telemetry: TELEMETRY,
  span: "BatchGetWorkspaceEnforcedPolicy",
}));

export type CopyWorkspaceImageError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceAlreadyExistsException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | ResourceUnavailableException
  | CommonErrors;
/**
 * Copies the specified image from the specified Region to the current Region. For more
 * information about copying images, see Copy a Custom WorkSpaces
 * Image.
 *
 * In the China (Ningxia) Region, you can copy images only within the same Region.
 *
 * In Amazon Web Services GovCloud (US), to copy images to and from other Regions, contact Amazon Web Services Support.
 *
 * Before copying a shared image, be sure to verify that it has been shared from the
 * correct Amazon Web Services account. To determine if an image has been shared and to see
 * the ID of the Amazon Web Services account that owns an image, use the DescribeWorkSpaceImages and DescribeWorkspaceImagePermissions API operations.
 */
export const copyWorkspaceImage: API.OperationMethod<
  CopyWorkspaceImageRequest & RegionInput,
  CopyWorkspaceImageResult,
  CopyWorkspaceImageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1456, __c91, 0) as any as S.Schema<CopyWorkspaceImageRequest>,
  output: __S(1488, __c93, 0) as any as S.Schema<CopyWorkspaceImageResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceAlreadyExistsException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
    ResourceUnavailableException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CopyWorkspaceImage",
  telemetry: TELEMETRY,
  span: "CopyWorkspaceImage",
}));

export type CreateAccountLinkInvitationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ValidationException
  | CommonErrors;
/**
 * Creates the account link invitation.
 */
export const createAccountLinkInvitation: API.OperationMethod<
  CreateAccountLinkInvitationRequest & RegionInput,
  CreateAccountLinkInvitationResult,
  CreateAccountLinkInvitationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1504, __c94, 0) as any as S.Schema<CreateAccountLinkInvitationRequest>,
  output: __S(1008, __c63, 0) as any as S.Schema<CreateAccountLinkInvitationResult>,
  errors: [AccessDeniedException, ConflictException, InternalServerException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAccountLinkInvitation",
  telemetry: TELEMETRY,
  span: "CreateAccountLinkInvitation",
}));

export type CreateAgentEnforcedPolicyError =
  | AccessDeniedException
  | ConflictException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an agent-enforced policy, which the agent on the WorkSpace applies. The name must be unique among the agent-enforced policies in your account. If it isn't, the operation returns `ConflictException`, and its `ResourceId` identifies the existing policy. If your account would exceed its maximum number of agent-enforced policies, the operation returns `ServiceQuotaExceededException`.
 */
export const createAgentEnforcedPolicy: API.OperationMethod<
  CreateAgentEnforcedPolicyRequest & RegionInput,
  CreateAgentEnforcedPolicyResult,
  CreateAgentEnforcedPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1520, __c95, 0) as any as S.Schema<CreateAgentEnforcedPolicyRequest>,
  output: __S(1537, __c96, 1) as any as S.Schema<CreateAgentEnforcedPolicyResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAgentEnforcedPolicy",
  telemetry: TELEMETRY,
  span: "CreateAgentEnforcedPolicy",
}));

export type CreateAgenticContextError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an agentic context, which is Markdown content that the service writes to a file on the WorkSpace for the agent to use. The name must be unique among the contexts in your account. If it isn't, the operation returns `ConflictException`, and its `ResourceId` identifies the existing context. If the tags would exceed the limit of 50 tags per resource, the operation returns `ServiceQuotaExceededException`.
 */
export const createAgenticContext: API.OperationMethod<
  CreateAgenticContextRequest & RegionInput,
  CreateAgenticContextResult,
  CreateAgenticContextError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1552, __c97, 0) as any as S.Schema<CreateAgenticContextRequest>,
  output: __S(1553, __c97, 1) as any as S.Schema<CreateAgenticContextResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAgenticContext",
  telemetry: TELEMETRY,
  span: "CreateAgenticContext",
}));

export type CreateAgenticPersonaConfigurationError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an Amazon WorkSpaces agentic persona configuration with the specified models, connectors, contexts, and enforced policies. The name must be unique among the persona configurations in your account.
 *
 * If the name is in use, the operation returns `ConflictException`, and its `ResourceId` identifies the existing persona configuration. If you exceed the persona or tag limit, it returns `ServiceQuotaExceededException`.
 */
export const createAgenticPersonaConfiguration: API.OperationMethod<
  CreateAgenticPersonaConfigurationRequest & RegionInput,
  CreateAgenticPersonaConfigurationResult,
  CreateAgenticPersonaConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1568, __c98, 0) as any as S.Schema<CreateAgenticPersonaConfigurationRequest>,
  output: __S(1569, __c98, 1) as any as S.Schema<CreateAgenticPersonaConfigurationResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAgenticPersonaConfiguration",
  telemetry: TELEMETRY,
  span: "CreateAgenticPersonaConfiguration",
}));

export type CreateConnectClientAddInError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | ResourceAlreadyExistsException
  | ResourceCreationFailedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Creates a client-add-in for Connect Customer within a directory. You can create only
 * one Connect Customer client add-in within a directory.
 *
 * This client add-in allows WorkSpaces users to seamlessly connect to Connect Customer.
 */
export const createConnectClientAddIn: API.OperationMethod<
  CreateConnectClientAddInRequest & RegionInput,
  CreateConnectClientAddInResult,
  CreateConnectClientAddInError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1584, __c99, 0) as any as S.Schema<CreateConnectClientAddInRequest>,
  output: __S(1585, __c99, 1) as any as S.Schema<CreateConnectClientAddInResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    ResourceAlreadyExistsException,
    ResourceCreationFailedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateConnectClientAddIn",
  telemetry: TELEMETRY,
  span: "CreateConnectClientAddIn",
}));

export type CreateConnectionAliasError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | OperationNotSupportedException
  | ResourceAlreadyExistsException
  | ResourceLimitExceededException
  | CommonErrors;
/**
 * Creates the specified connection alias for use with cross-Region redirection. For more
 * information, see Cross-Region
 * Redirection for Amazon WorkSpaces.
 */
export const createConnectionAlias: API.OperationMethod<
  CreateConnectionAliasRequest & RegionInput,
  CreateConnectionAliasResult,
  CreateConnectionAliasError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1600, __c100, 0) as any as S.Schema<CreateConnectionAliasRequest>,
  output: __S(1601, __c100, 1) as any as S.Schema<CreateConnectionAliasResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    OperationNotSupportedException,
    ResourceAlreadyExistsException,
    ResourceLimitExceededException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateConnectionAlias",
  telemetry: TELEMETRY,
  span: "CreateConnectionAlias",
}));

export type CreateIpGroupError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | ResourceAlreadyExistsException
  | ResourceCreationFailedException
  | ResourceLimitExceededException
  | CommonErrors;
/**
 * Creates an IP access control group.
 *
 * An IP access control group provides you with the ability to control the IP addresses
 * from which users are allowed to access their WorkSpaces. To specify the CIDR address
 * ranges, add rules to your IP access control group and then associate the group with your
 * directory. You can add rules when you create the group or at any time using AuthorizeIpRules.
 *
 * There is a default IP access control group associated with your directory. If you don't
 * associate an IP access control group with your directory, the default group is used. The
 * default group includes a default rule that allows users to access their WorkSpaces from
 * anywhere. You cannot modify the default IP access control group for your directory.
 */
export const createIpGroup: API.OperationMethod<
  CreateIpGroupRequest & RegionInput,
  CreateIpGroupResult,
  CreateIpGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1616, __c101, 0) as any as S.Schema<CreateIpGroupRequest>,
  output: __S(1617, __c101, 1) as any as S.Schema<CreateIpGroupResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    ResourceAlreadyExistsException,
    ResourceCreationFailedException,
    ResourceLimitExceededException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateIpGroup",
  telemetry: TELEMETRY,
  span: "CreateIpGroup",
}));

export type CreateStandbyWorkspacesError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Creates a standby WorkSpace in a secondary Region.
 */
export const createStandbyWorkspaces: API.OperationMethod<
  CreateStandbyWorkspacesRequest & RegionInput,
  CreateStandbyWorkspacesResult,
  CreateStandbyWorkspacesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1634, __c102, 2) as any as S.Schema<CreateStandbyWorkspacesRequest>,
  output: __S(1639, __c102, 7) as any as S.Schema<CreateStandbyWorkspacesResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateStandbyWorkspaces",
  telemetry: TELEMETRY,
  span: "CreateStandbyWorkspaces",
}));

export type CreateTagsError =
  | InvalidParameterValuesException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Creates the specified tags for the specified WorkSpaces resource.
 */
export const createTags: API.OperationMethod<
  CreateTagsRequest & RegionInput,
  CreateTagsResult,
  CreateTagsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1648, __c103, 0) as any as S.Schema<CreateTagsRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<CreateTagsResult>,
  errors: [
    InvalidParameterValuesException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateTags",
  telemetry: TELEMETRY,
  span: "CreateTags",
}));

export type CreateUpdatedWorkspaceImageError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | OperationNotSupportedException
  | ResourceAlreadyExistsException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Creates a new updated WorkSpace image based on the specified source image. The new
 * updated WorkSpace image has the latest drivers and other updates required by the
 * Amazon WorkSpaces components.
 *
 * To determine which WorkSpace images need to be updated with the latest Amazon WorkSpaces
 * requirements, use
 * DescribeWorkspaceImages.
 *
 * - Only Windows 10, Windows Server 2016, and Windows Server 2019 WorkSpace images
 * can be programmatically updated at this time.
 *
 * - Microsoft Windows updates and other application updates are not included in the
 * update process.
 *
 * - The source WorkSpace image is not deleted. You can delete the source image
 * after you've verified your new updated image and created a new bundle.
 */
export const createUpdatedWorkspaceImage: API.OperationMethod<
  CreateUpdatedWorkspaceImageRequest & RegionInput,
  CreateUpdatedWorkspaceImageResult,
  CreateUpdatedWorkspaceImageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1664, __c104, 0) as any as S.Schema<CreateUpdatedWorkspaceImageRequest>,
  output: __S(1488, __c93, 0) as any as S.Schema<CreateUpdatedWorkspaceImageResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    OperationNotSupportedException,
    ResourceAlreadyExistsException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateUpdatedWorkspaceImage",
  telemetry: TELEMETRY,
  span: "CreateUpdatedWorkspaceImage",
}));

export type CreateWorkspaceBundleError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | ResourceAlreadyExistsException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | ResourceUnavailableException
  | CommonErrors;
/**
 * Creates the specified WorkSpace bundle. For more information about creating WorkSpace bundles, see
 *
 * Create a Custom WorkSpaces Image and Bundle.
 */
export const createWorkspaceBundle: API.OperationMethod<
  CreateWorkspaceBundleRequest & RegionInput,
  CreateWorkspaceBundleResult,
  CreateWorkspaceBundleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1680, __c105, 0) as any as S.Schema<CreateWorkspaceBundleRequest>,
  output: __S(1681, __c105, 1) as any as S.Schema<CreateWorkspaceBundleResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    ResourceAlreadyExistsException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
    ResourceUnavailableException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateWorkspaceBundle",
  telemetry: TELEMETRY,
  span: "CreateWorkspaceBundle",
}));

export type CreateWorkspaceEnforcedPolicyError =
  | AccessDeniedException
  | ConflictException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a WorkSpace-enforced policy, which the WorkSpace applies. The name must be unique among the WorkSpace-enforced policies in your account. If it isn't, the operation returns `ConflictException`, and its `ResourceId` identifies the existing policy. If your account would exceed its maximum number of WorkSpace-enforced policies, the operation returns `ServiceQuotaExceededException`.
 */
export const createWorkspaceEnforcedPolicy: API.OperationMethod<
  CreateWorkspaceEnforcedPolicyRequest & RegionInput,
  CreateWorkspaceEnforcedPolicyResult,
  CreateWorkspaceEnforcedPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1712, __c107, 0) as any as S.Schema<CreateWorkspaceEnforcedPolicyRequest>,
  output: __S(1537, __c96, 1) as any as S.Schema<CreateWorkspaceEnforcedPolicyResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateWorkspaceEnforcedPolicy",
  telemetry: TELEMETRY,
  span: "CreateWorkspaceEnforcedPolicy",
}));

export type CreateWorkspaceImageError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | OperationNotSupportedException
  | ResourceAlreadyExistsException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Creates a new WorkSpace image from an existing WorkSpace.
 */
export const createWorkspaceImage: API.OperationMethod<
  CreateWorkspaceImageRequest & RegionInput,
  CreateWorkspaceImageResult,
  CreateWorkspaceImageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1728, __c108, 0) as any as S.Schema<CreateWorkspaceImageRequest>,
  output: __S(1729, __c108, 1) as any as S.Schema<CreateWorkspaceImageResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    OperationNotSupportedException,
    ResourceAlreadyExistsException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateWorkspaceImage",
  telemetry: TELEMETRY,
  span: "CreateWorkspaceImage",
}));

export type CreateWorkspacesError =
  | InvalidParameterValuesException
  | ResourceLimitExceededException
  | CommonErrors;
/**
 * Creates one or more WorkSpaces.
 *
 * This operation is asynchronous and returns before the WorkSpaces are created.
 *
 * - The `MANUAL` running mode value is only supported by Amazon WorkSpaces
 * Core. Contact your account team to be allow-listed to use this value. For more
 * information, see Amazon WorkSpaces
 * Core.
 *
 * - You don't need to specify the `PCOIP` protocol for Linux bundles
 * because DCV (formerly WSP) is the default protocol for those bundles.
 *
 * - User-decoupled WorkSpaces are only supported by Amazon WorkSpaces
 * Core.
 *
 * - Review your running mode to ensure you are using one that is optimal for your needs and budget.
 * For more information on switching running modes, see
 *
 * Can I switch between hourly and monthly billing?
 */
export const createWorkspaces: API.OperationMethod<
  CreateWorkspacesRequest & RegionInput,
  CreateWorkspacesResult,
  CreateWorkspacesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1762, __c110, 2) as any as S.Schema<CreateWorkspacesRequest>,
  output: __S(1765, __c110, 5) as any as S.Schema<CreateWorkspacesResult>,
  errors: [InvalidParameterValuesException, ResourceLimitExceededException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateWorkspaces",
  telemetry: TELEMETRY,
  span: "CreateWorkspaces",
}));

export type CreateWorkspacesPoolError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceAlreadyExistsException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * End of support notice: On December 31, 2027, Amazon Web Services will end support for Amazon WorkSpaces Pools. After December 31, 2027,
 * you will no longer be able to access the Amazon WorkSpaces Pools console or Amazon WorkSpaces Pools resources. For more information, see
 * Amazon WorkSpaces Pools end of support.
 *
 * Creates a pool of WorkSpaces.
 */
export const createWorkspacesPool: API.OperationMethod<
  CreateWorkspacesPoolRequest & RegionInput,
  CreateWorkspacesPoolResult,
  CreateWorkspacesPoolError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1856, __c116, 0) as any as S.Schema<CreateWorkspacesPoolRequest>,
  output: __S(1874, __c117, 2) as any as S.Schema<CreateWorkspacesPoolResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceAlreadyExistsException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateWorkspacesPool",
  telemetry: TELEMETRY,
  span: "CreateWorkspacesPool",
}));

export type DeleteAccountLinkInvitationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the account link invitation.
 */
export const deleteAccountLinkInvitation: API.OperationMethod<
  DeleteAccountLinkInvitationRequest & RegionInput,
  DeleteAccountLinkInvitationResult,
  DeleteAccountLinkInvitationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1920, __c120, 0) as any as S.Schema<DeleteAccountLinkInvitationRequest>,
  output: __S(1008, __c63, 0) as any as S.Schema<DeleteAccountLinkInvitationResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAccountLinkInvitation",
  telemetry: TELEMETRY,
  span: "DeleteAccountLinkInvitation",
}));

export type DeleteAgentEnforcedPolicyError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an agent-enforced policy that you created. You can't undo this action. You can't delete a policy that Amazon owns. If you try, the operation returns `ValidationException`. You can't delete a policy that a persona configuration or a WorkSpace uses. If you try, the operation returns `ConflictException`, and its `ResourceId` identifies a persona configuration or WorkSpace that uses the policy.
 */
export const deleteAgentEnforcedPolicy: API.OperationMethod<
  DeleteAgentEnforcedPolicyRequest & RegionInput,
  DeleteAgentEnforcedPolicyResult,
  DeleteAgentEnforcedPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1936, __c121, 0) as any as S.Schema<DeleteAgentEnforcedPolicyRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DeleteAgentEnforcedPolicyResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAgentEnforcedPolicy",
  telemetry: TELEMETRY,
  span: "DeleteAgentEnforcedPolicy",
}));

export type DeleteAgenticContextError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an agentic context. You can't undo this action. You can't delete a context that a persona configuration or WorkSpace uses. If you try, the operation returns `ConflictException`, and its `ResourceId` identifies a persona configuration or WorkSpace that uses the context.
 */
export const deleteAgenticContext: API.OperationMethod<
  DeleteAgenticContextRequest & RegionInput,
  DeleteAgenticContextResult,
  DeleteAgenticContextError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1952, __c122, 0) as any as S.Schema<DeleteAgenticContextRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DeleteAgenticContextResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAgenticContext",
  telemetry: TELEMETRY,
  span: "DeleteAgenticContext",
}));

export type DeleteAgenticPersonaConfigurationError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an agentic persona configuration. You can't undo this action. Deleting a persona configuration doesn't affect WorkSpaces that you already created with it. If another request is already deleting the persona configuration, the operation returns `ConflictException`.
 */
export const deleteAgenticPersonaConfiguration: API.OperationMethod<
  DeleteAgenticPersonaConfigurationRequest & RegionInput,
  DeleteAgenticPersonaConfigurationResult,
  DeleteAgenticPersonaConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1968, __c123, 0) as any as S.Schema<DeleteAgenticPersonaConfigurationRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DeleteAgenticPersonaConfigurationResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAgenticPersonaConfiguration",
  telemetry: TELEMETRY,
  span: "DeleteAgenticPersonaConfiguration",
}));

export type DeleteClientBrandingError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Deletes customized client branding. Client branding allows you to customize your
 * WorkSpace's client login portal. You can tailor your login portal company logo, the support
 * email address, support link, link to reset password, and a custom message for users trying
 * to sign in.
 *
 * After you delete your customized client branding, your login portal reverts to the
 * default client branding.
 */
export const deleteClientBranding: API.OperationMethod<
  DeleteClientBrandingRequest & RegionInput,
  DeleteClientBrandingResult,
  DeleteClientBrandingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1984, __c124, 0) as any as S.Schema<DeleteClientBrandingRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DeleteClientBrandingResult>,
  errors: [AccessDeniedException, InvalidParameterValuesException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteClientBranding",
  telemetry: TELEMETRY,
  span: "DeleteClientBranding",
}));

export type DeleteConnectClientAddInError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Deletes a client-add-in for Connect Customer that is configured within a
 * directory.
 */
export const deleteConnectClientAddIn: API.OperationMethod<
  DeleteConnectClientAddInRequest & RegionInput,
  DeleteConnectClientAddInResult,
  DeleteConnectClientAddInError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2000, __c125, 0) as any as S.Schema<DeleteConnectClientAddInRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DeleteConnectClientAddInResult>,
  errors: [AccessDeniedException, InvalidParameterValuesException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteConnectClientAddIn",
  telemetry: TELEMETRY,
  span: "DeleteConnectClientAddIn",
}));

export type DeleteConnectionAliasError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | OperationNotSupportedException
  | ResourceAssociatedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Deletes the specified connection alias. For more information, see
 * Cross-Region Redirection for Amazon WorkSpaces.
 *
 * If you will no longer be using a fully qualified domain name
 * (FQDN) as the registration code for your WorkSpaces users, you must take certain
 * precautions to prevent potential security issues. For more information,
 * see Security Considerations if You Stop Using Cross-Region Redirection.
 *
 * To delete a connection alias that has been shared, the shared account must first
 * disassociate the connection alias from any directories it has been associated with. Then
 * you must unshare the connection alias from the account it has been shared with. You can
 * delete a connection alias only after it is no longer shared with any accounts or
 * associated with any directories.
 */
export const deleteConnectionAlias: API.OperationMethod<
  DeleteConnectionAliasRequest & RegionInput,
  DeleteConnectionAliasResult,
  DeleteConnectionAliasError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2016, __c126, 0) as any as S.Schema<DeleteConnectionAliasRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DeleteConnectionAliasResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    OperationNotSupportedException,
    ResourceAssociatedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteConnectionAlias",
  telemetry: TELEMETRY,
  span: "DeleteConnectionAlias",
}));

export type DeleteIpGroupError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | ResourceAssociatedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Deletes the specified IP access control group.
 *
 * You cannot delete an IP access control group that is associated with a directory.
 */
export const deleteIpGroup: API.OperationMethod<
  DeleteIpGroupRequest & RegionInput,
  DeleteIpGroupResult,
  DeleteIpGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2032, __c127, 0) as any as S.Schema<DeleteIpGroupRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DeleteIpGroupResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    ResourceAssociatedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteIpGroup",
  telemetry: TELEMETRY,
  span: "DeleteIpGroup",
}));

export type DeleteTagsError =
  | InvalidParameterValuesException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Deletes the specified tags from the specified WorkSpaces resource.
 */
export const deleteTags: API.OperationMethod<
  DeleteTagsRequest & RegionInput,
  DeleteTagsResult,
  DeleteTagsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2048, __c128, 0) as any as S.Schema<DeleteTagsRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DeleteTagsResult>,
  errors: [InvalidParameterValuesException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteTags",
  telemetry: TELEMETRY,
  span: "DeleteTags",
}));

export type DeleteWorkspaceBundleError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | ResourceAssociatedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Deletes the specified WorkSpace bundle. For more information about deleting WorkSpace bundles, see
 *
 * Delete a Custom WorkSpaces Bundle or Image.
 */
export const deleteWorkspaceBundle: API.OperationMethod<
  DeleteWorkspaceBundleRequest & RegionInput,
  DeleteWorkspaceBundleResult,
  DeleteWorkspaceBundleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2064, __c129, 0) as any as S.Schema<DeleteWorkspaceBundleRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DeleteWorkspaceBundleResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    ResourceAssociatedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteWorkspaceBundle",
  telemetry: TELEMETRY,
  span: "DeleteWorkspaceBundle",
}));

export type DeleteWorkspaceEnforcedPolicyError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a WorkSpace-enforced policy that you created. You can't undo this action. You can't delete a policy that Amazon owns. If you try, the operation returns `ValidationException`. You can't delete a policy that a persona configuration or a WorkSpace uses. If you try, the operation returns `ConflictException`, and its `ResourceId` identifies a persona configuration or WorkSpace that uses the policy.
 */
export const deleteWorkspaceEnforcedPolicy: API.OperationMethod<
  DeleteWorkspaceEnforcedPolicyRequest & RegionInput,
  DeleteWorkspaceEnforcedPolicyResult,
  DeleteWorkspaceEnforcedPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2080, __c130, 0) as any as S.Schema<DeleteWorkspaceEnforcedPolicyRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DeleteWorkspaceEnforcedPolicyResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteWorkspaceEnforcedPolicy",
  telemetry: TELEMETRY,
  span: "DeleteWorkspaceEnforcedPolicy",
}));

export type DeleteWorkspaceImageError =
  | AccessDeniedException
  | InvalidResourceStateException
  | ResourceAssociatedException
  | CommonErrors;
/**
 * Deletes the specified image from your account. To delete an image, you must first delete
 * any bundles that are associated with the image and unshare the image if it is shared with
 * other accounts.
 */
export const deleteWorkspaceImage: API.OperationMethod<
  DeleteWorkspaceImageRequest & RegionInput,
  DeleteWorkspaceImageResult,
  DeleteWorkspaceImageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2096, __c131, 0) as any as S.Schema<DeleteWorkspaceImageRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DeleteWorkspaceImageResult>,
  errors: [AccessDeniedException, InvalidResourceStateException, ResourceAssociatedException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteWorkspaceImage",
  telemetry: TELEMETRY,
  span: "DeleteWorkspaceImage",
}));

export type DeployWorkspaceApplicationsError =
  | AccessDeniedException
  | IncompatibleApplicationsException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceInUseException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Deploys associated applications to the specified WorkSpace
 */
export const deployWorkspaceApplications: API.OperationMethod<
  DeployWorkspaceApplicationsRequest & RegionInput,
  DeployWorkspaceApplicationsResult,
  DeployWorkspaceApplicationsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2112, __c132, 0) as any as S.Schema<DeployWorkspaceApplicationsRequest>,
  output: __S(2114, __c132, 2) as any as S.Schema<DeployWorkspaceApplicationsResult>,
  errors: [
    AccessDeniedException,
    IncompatibleApplicationsException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceInUseException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeployWorkspaceApplications",
  telemetry: TELEMETRY,
  span: "DeployWorkspaceApplications",
}));

export type DeregisterWorkspaceDirectoryError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Deregisters the specified directory. This operation is asynchronous and returns before
 * the WorkSpace directory is deregistered. If any WorkSpaces are registered to this
 * directory, you must remove them before you can deregister the directory.
 *
 * Simple AD and AD Connector are made available to you free of charge to use with
 * WorkSpaces. If there are no WorkSpaces being used with your Simple AD or AD Connector
 * directory for 30 consecutive days, this directory will be automatically deregistered for
 * use with Amazon WorkSpaces, and you will be charged for this directory as per the Directory Service pricing
 * terms.
 *
 * To delete empty directories, see Delete the
 * Directory for Your WorkSpaces. If you delete your Simple AD or AD Connector
 * directory, you can always create a new one when you want to start using WorkSpaces
 * again.
 */
export const deregisterWorkspaceDirectory: API.OperationMethod<
  DeregisterWorkspaceDirectoryRequest & RegionInput,
  DeregisterWorkspaceDirectoryResult,
  DeregisterWorkspaceDirectoryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2144, __c134, 0) as any as S.Schema<DeregisterWorkspaceDirectoryRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DeregisterWorkspaceDirectoryResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeregisterWorkspaceDirectory",
  telemetry: TELEMETRY,
  span: "DeregisterWorkspaceDirectory",
}));

export type DescribeAccountError = AccessDeniedException | CommonErrors;
/**
 * Retrieves a list that describes the configuration of Bring Your Own License (BYOL) for
 * the specified account.
 */
export const describeAccount: API.OperationMethod<
  DescribeAccountRequest & RegionInput,
  DescribeAccountResult,
  DescribeAccountError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2160, __c135, 0) as any as S.Schema<DescribeAccountRequest>,
  output: __S(2161, __c135, 1) as any as S.Schema<DescribeAccountResult>,
  errors: [AccessDeniedException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeAccount",
  telemetry: TELEMETRY,
  span: "DescribeAccount",
}));

export type DescribeAccountModificationsError = AccessDeniedException | CommonErrors;
/**
 * Retrieves a list that describes modifications to the configuration of Bring Your Own
 * License (BYOL) for the specified account.
 */
export const describeAccountModifications: API.OperationMethod<
  DescribeAccountModificationsRequest & RegionInput,
  DescribeAccountModificationsResult,
  DescribeAccountModificationsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2176, __c136, 0) as any as S.Schema<DescribeAccountModificationsRequest>,
  output: __S(2179, __c136, 3) as any as S.Schema<DescribeAccountModificationsResult>,
  errors: [AccessDeniedException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeAccountModifications",
  telemetry: TELEMETRY,
  span: "DescribeAccountModifications",
}));

export type DescribeApplicationAssociationsError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Describes the associations between the application and the specified associated resources.
 */
export const describeApplicationAssociations: API.PaginatedOperationMethod<
  DescribeApplicationAssociationsRequest & RegionInput,
  DescribeApplicationAssociationsResult,
  DescribeApplicationAssociationsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2192, __c137, 0) as any as S.Schema<DescribeApplicationAssociationsRequest>,
  output: __S(2195, __c137, 3) as any as S.Schema<DescribeApplicationAssociationsResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeApplicationAssociations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeApplicationAssociations",
})) as any;

export type DescribeApplicationsError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Describes the specified applications by filtering based on their compute types, license availability, operating systems, and owners.
 */
export const describeApplications: API.PaginatedOperationMethod<
  DescribeApplicationsRequest & RegionInput,
  DescribeApplicationsResult,
  DescribeApplicationsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2208, __c138, 0) as any as S.Schema<DescribeApplicationsRequest>,
  output: __S(2211, __c138, 3) as any as S.Schema<DescribeApplicationsResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeApplications",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeApplications",
})) as any;

export type DescribeBundleAssociationsError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Describes the associations between the applications and the specified bundle.
 */
export const describeBundleAssociations: API.OperationMethod<
  DescribeBundleAssociationsRequest & RegionInput,
  DescribeBundleAssociationsResult,
  DescribeBundleAssociationsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2224, __c139, 0) as any as S.Schema<DescribeBundleAssociationsRequest>,
  output: __S(2227, __c139, 3) as any as S.Schema<DescribeBundleAssociationsResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeBundleAssociations",
  telemetry: TELEMETRY,
  span: "DescribeBundleAssociations",
}));

export type DescribeClientBrandingError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Describes the specified client branding. Client branding allows you to customize the log
 * in page of various device types for your users. You can add your company logo, the support
 * email address, support link, link to reset password, and a custom message for users trying
 * to sign in.
 *
 * Only device types that have branding information configured will be shown in the
 * response.
 */
export const describeClientBranding: API.OperationMethod<
  DescribeClientBrandingRequest & RegionInput,
  DescribeClientBrandingResult,
  DescribeClientBrandingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2240, __c140, 0) as any as S.Schema<DescribeClientBrandingRequest>,
  output: __S(2259, __c141, 3) as any as S.Schema<DescribeClientBrandingResult>,
  errors: [AccessDeniedException, InvalidParameterValuesException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeClientBranding",
  telemetry: TELEMETRY,
  span: "DescribeClientBranding",
}));

export type DescribeClientPropertiesError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Retrieves a list that describes one or more specified Amazon WorkSpaces clients.
 */
export const describeClientProperties: API.OperationMethod<
  DescribeClientPropertiesRequest & RegionInput,
  DescribeClientPropertiesResult,
  DescribeClientPropertiesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2272, __c142, 0) as any as S.Schema<DescribeClientPropertiesRequest>,
  output: __S(2275, __c142, 3) as any as S.Schema<DescribeClientPropertiesResult>,
  errors: [AccessDeniedException, InvalidParameterValuesException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeClientProperties",
  telemetry: TELEMETRY,
  span: "DescribeClientProperties",
}));

export type DescribeConnectClientAddInsError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Retrieves a list of Connect Customer client add-ins that have been created.
 */
export const describeConnectClientAddIns: API.OperationMethod<
  DescribeConnectClientAddInsRequest & RegionInput,
  DescribeConnectClientAddInsResult,
  DescribeConnectClientAddInsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2304, __c144, 0) as any as S.Schema<DescribeConnectClientAddInsRequest>,
  output: __S(2307, __c144, 3) as any as S.Schema<DescribeConnectClientAddInsResult>,
  errors: [AccessDeniedException, InvalidParameterValuesException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeConnectClientAddIns",
  telemetry: TELEMETRY,
  span: "DescribeConnectClientAddIns",
}));

export type DescribeConnectionAliasesError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | CommonErrors;
/**
 * Retrieves a list that describes the connection aliases used for cross-Region
 * redirection. For more information, see Cross-Region
 * Redirection for Amazon WorkSpaces.
 */
export const describeConnectionAliases: API.OperationMethod<
  DescribeConnectionAliasesRequest & RegionInput,
  DescribeConnectionAliasesResult,
  DescribeConnectionAliasesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2320, __c145, 0) as any as S.Schema<DescribeConnectionAliasesRequest>,
  output: __S(2325, __c145, 5) as any as S.Schema<DescribeConnectionAliasesResult>,
  errors: [AccessDeniedException, InvalidParameterValuesException, OperationNotSupportedException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeConnectionAliases",
  telemetry: TELEMETRY,
  span: "DescribeConnectionAliases",
}));

export type DescribeConnectionAliasPermissionsError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Describes the permissions that the owner of a connection alias has granted to another
 * Amazon Web Services account for the specified connection alias. For more information, see
 * Cross-Region
 * Redirection for Amazon WorkSpaces.
 */
export const describeConnectionAliasPermissions: API.OperationMethod<
  DescribeConnectionAliasPermissionsRequest & RegionInput,
  DescribeConnectionAliasPermissionsResult,
  DescribeConnectionAliasPermissionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2336, __c146, 0) as any as S.Schema<DescribeConnectionAliasPermissionsRequest>,
  output: __S(2338, __c146, 2) as any as S.Schema<DescribeConnectionAliasPermissionsResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeConnectionAliasPermissions",
  telemetry: TELEMETRY,
  span: "DescribeConnectionAliasPermissions",
}));

export type DescribeCustomWorkspaceImageImportError =
  | AccessDeniedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Retrieves information about a WorkSpace BYOL image being imported via ImportCustomWorkspaceImage.
 */
export const describeCustomWorkspaceImageImport: API.OperationMethod<
  DescribeCustomWorkspaceImageImportRequest & RegionInput,
  DescribeCustomWorkspaceImageImportResult,
  DescribeCustomWorkspaceImageImportError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2368, __c148, 0) as any as S.Schema<DescribeCustomWorkspaceImageImportRequest>,
  output: __S(2371, __c148, 3) as any as S.Schema<DescribeCustomWorkspaceImageImportResult>,
  errors: [AccessDeniedException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeCustomWorkspaceImageImport",
  telemetry: TELEMETRY,
  span: "DescribeCustomWorkspaceImageImport",
}));

export type DescribeImageAssociationsError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Describes the associations between the applications and the specified image.
 */
export const describeImageAssociations: API.OperationMethod<
  DescribeImageAssociationsRequest & RegionInput,
  DescribeImageAssociationsResult,
  DescribeImageAssociationsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2400, __c150, 0) as any as S.Schema<DescribeImageAssociationsRequest>,
  output: __S(2403, __c150, 3) as any as S.Schema<DescribeImageAssociationsResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeImageAssociations",
  telemetry: TELEMETRY,
  span: "DescribeImageAssociations",
}));

export type DescribeIpGroupsError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | CommonErrors;
/**
 * Describes one or more of your IP access control groups.
 */
export const describeIpGroups: API.OperationMethod<
  DescribeIpGroupsRequest & RegionInput,
  DescribeIpGroupsResult,
  DescribeIpGroupsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2416, __c151, 0) as any as S.Schema<DescribeIpGroupsRequest>,
  output: __S(2419, __c151, 3) as any as S.Schema<DescribeIpGroupsResult>,
  errors: [AccessDeniedException, InvalidParameterValuesException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeIpGroups",
  telemetry: TELEMETRY,
  span: "DescribeIpGroups",
}));

export type DescribeTagsError = ResourceNotFoundException | CommonErrors;
/**
 * Describes the specified tags for the specified WorkSpaces resource.
 */
export const describeTags: API.OperationMethod<
  DescribeTagsRequest & RegionInput,
  DescribeTagsResult,
  DescribeTagsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2432, __c152, 0) as any as S.Schema<DescribeTagsRequest>,
  output: __S(2433, __c152, 1) as any as S.Schema<DescribeTagsResult>,
  errors: [ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeTags",
  telemetry: TELEMETRY,
  span: "DescribeTags",
}));

export type DescribeWorkspaceAssociationsError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Describes the associations betweens applications and the specified WorkSpace.
 */
export const describeWorkspaceAssociations: API.OperationMethod<
  DescribeWorkspaceAssociationsRequest & RegionInput,
  DescribeWorkspaceAssociationsResult,
  DescribeWorkspaceAssociationsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2448, __c153, 0) as any as S.Schema<DescribeWorkspaceAssociationsRequest>,
  output: __S(2449, __c153, 1) as any as S.Schema<DescribeWorkspaceAssociationsResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeWorkspaceAssociations",
  telemetry: TELEMETRY,
  span: "DescribeWorkspaceAssociations",
}));

export type DescribeWorkspaceBundlesError = InvalidParameterValuesException | CommonErrors;
/**
 * Retrieves a list that describes the available WorkSpace bundles.
 *
 * You can filter the results using either bundle ID or owner, but not both.
 */
export const describeWorkspaceBundles: API.PaginatedOperationMethod<
  DescribeWorkspaceBundlesRequest & RegionInput,
  DescribeWorkspaceBundlesResult,
  DescribeWorkspaceBundlesError,
  Credentials | HttpClient.HttpClient,
  WorkspaceBundle
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2464, __c154, 0) as any as S.Schema<DescribeWorkspaceBundlesRequest>,
  output: __S(2466, __c154, 2) as any as S.Schema<DescribeWorkspaceBundlesResult>,
  errors: [InvalidParameterValuesException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeWorkspaceBundles",
  pagination: { inputToken: "NextToken", outputToken: "NextToken", items: "Bundles" } as const,
  telemetry: TELEMETRY,
  span: "DescribeWorkspaceBundles",
})) as any;

export type DescribeWorkspaceDirectoriesError = InvalidParameterValuesException | CommonErrors;
/**
 * Describes the available directories that are registered with Amazon WorkSpaces.
 */
export const describeWorkspaceDirectories: API.PaginatedOperationMethod<
  DescribeWorkspaceDirectoriesRequest & RegionInput,
  DescribeWorkspaceDirectoriesResult,
  DescribeWorkspaceDirectoriesError,
  Credentials | HttpClient.HttpClient,
  WorkspaceDirectory
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2482, __c155, 2) as any as S.Schema<DescribeWorkspaceDirectoriesRequest>,
  output: __S(2486, __c155, 6) as any as S.Schema<DescribeWorkspaceDirectoriesResult>,
  errors: [InvalidParameterValuesException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeWorkspaceDirectories",
  pagination: { inputToken: "NextToken", outputToken: "NextToken", items: "Directories" } as const,
  telemetry: TELEMETRY,
  span: "DescribeWorkspaceDirectories",
})) as any;

export type DescribeWorkspaceImagePermissionsError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Describes the permissions that the owner of an image has granted to other Amazon Web Services accounts for an image.
 */
export const describeWorkspaceImagePermissions: API.OperationMethod<
  DescribeWorkspaceImagePermissionsRequest & RegionInput,
  DescribeWorkspaceImagePermissionsResult,
  DescribeWorkspaceImagePermissionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2608, __c163, 0) as any as S.Schema<DescribeWorkspaceImagePermissionsRequest>,
  output: __S(2611, __c163, 3) as any as S.Schema<DescribeWorkspaceImagePermissionsResult>,
  errors: [AccessDeniedException, InvalidParameterValuesException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeWorkspaceImagePermissions",
  telemetry: TELEMETRY,
  span: "DescribeWorkspaceImagePermissions",
}));

export type DescribeWorkspaceImagesError = AccessDeniedException | CommonErrors;
/**
 * Retrieves a list that describes one or more specified images, if the image identifiers
 * are provided. Otherwise, all images in the account are described.
 */
export const describeWorkspaceImages: API.OperationMethod<
  DescribeWorkspaceImagesRequest & RegionInput,
  DescribeWorkspaceImagesResult,
  DescribeWorkspaceImagesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2624, __c164, 0) as any as S.Schema<DescribeWorkspaceImagesRequest>,
  output: __S(2628, __c164, 4) as any as S.Schema<DescribeWorkspaceImagesResult>,
  errors: [AccessDeniedException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeWorkspaceImages",
  telemetry: TELEMETRY,
  span: "DescribeWorkspaceImages",
}));

export type DescribeWorkspacesError =
  | InvalidParameterValuesException
  | ResourceUnavailableException
  | CommonErrors;
/**
 * Describes the specified WorkSpaces.
 *
 * You can filter the results by using the bundle identifier, directory identifier, or
 * owner, but you can specify only one filter at a time.
 */
export const describeWorkspaces: API.PaginatedOperationMethod<
  DescribeWorkspacesRequest & RegionInput,
  DescribeWorkspacesResult,
  DescribeWorkspacesError,
  Credentials | HttpClient.HttpClient,
  Workspace
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2640, __c165, 0) as any as S.Schema<DescribeWorkspacesRequest>,
  output: __S(2641, __c165, 1) as any as S.Schema<DescribeWorkspacesResult>,
  errors: [InvalidParameterValuesException, ResourceUnavailableException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeWorkspaces",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Workspaces",
    pageSize: "Limit",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeWorkspaces",
})) as any;

export type DescribeWorkspacesConnectionStatusError =
  | InvalidParameterValuesException
  | CommonErrors;
/**
 * Describes the connection status of the specified WorkSpaces.
 */
export const describeWorkspacesConnectionStatus: API.OperationMethod<
  DescribeWorkspacesConnectionStatusRequest & RegionInput,
  DescribeWorkspacesConnectionStatusResult,
  DescribeWorkspacesConnectionStatusError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2656, __c166, 0) as any as S.Schema<DescribeWorkspacesConnectionStatusRequest>,
  output: __S(2659, __c166, 3) as any as S.Schema<DescribeWorkspacesConnectionStatusResult>,
  errors: [InvalidParameterValuesException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeWorkspacesConnectionStatus",
  telemetry: TELEMETRY,
  span: "DescribeWorkspacesConnectionStatus",
}));

export type DescribeWorkspaceSnapshotsError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Describes the snapshots for the specified WorkSpace.
 */
export const describeWorkspaceSnapshots: API.OperationMethod<
  DescribeWorkspaceSnapshotsRequest & RegionInput,
  DescribeWorkspaceSnapshotsResult,
  DescribeWorkspaceSnapshotsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2672, __c167, 0) as any as S.Schema<DescribeWorkspaceSnapshotsRequest>,
  output: __S(2682, __c167, 10) as any as S.Schema<DescribeWorkspaceSnapshotsResult>,
  errors: [AccessDeniedException, InvalidParameterValuesException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeWorkspaceSnapshots",
  telemetry: TELEMETRY,
  span: "DescribeWorkspaceSnapshots",
}));

export type DescribeWorkspacesPoolsError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * End of support notice: On December 31, 2027, Amazon Web Services will end support for Amazon WorkSpaces Pools. After December 31, 2027,
 * you will no longer be able to access the Amazon WorkSpaces Pools console or Amazon WorkSpaces Pools resources. For more information, see
 * Amazon WorkSpaces Pools end of support.
 *
 * Describes the specified WorkSpaces Pools.
 */
export const describeWorkspacesPools: API.OperationMethod<
  DescribeWorkspacesPoolsRequest & RegionInput,
  DescribeWorkspacesPoolsResult,
  DescribeWorkspacesPoolsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2690, __c168, 2) as any as S.Schema<DescribeWorkspacesPoolsRequest>,
  output: __S(2692, __c168, 4) as any as S.Schema<DescribeWorkspacesPoolsResult>,
  errors: [AccessDeniedException, InvalidParameterValuesException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeWorkspacesPools",
  telemetry: TELEMETRY,
  span: "DescribeWorkspacesPools",
}));

export type DescribeWorkspacesPoolSessionsError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * End of support notice: On December 31, 2027, Amazon Web Services will end support for Amazon WorkSpaces Pools. After December 31, 2027,
 * you will no longer be able to access the Amazon WorkSpaces Pools console or Amazon WorkSpaces Pools resources. For more information, see
 * Amazon WorkSpaces Pools end of support.
 *
 * Retrieves a list that describes the streaming sessions for a specified pool.
 */
export const describeWorkspacesPoolSessions: API.OperationMethod<
  DescribeWorkspacesPoolSessionsRequest & RegionInput,
  DescribeWorkspacesPoolSessionsResult,
  DescribeWorkspacesPoolSessionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2704, __c169, 0) as any as S.Schema<DescribeWorkspacesPoolSessionsRequest>,
  output: __S(2708, __c169, 4) as any as S.Schema<DescribeWorkspacesPoolSessionsResult>,
  errors: [AccessDeniedException, InvalidParameterValuesException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeWorkspacesPoolSessions",
  telemetry: TELEMETRY,
  span: "DescribeWorkspacesPoolSessions",
}));

export type DisassociateAccountModelsError =
  | AccessDeniedException
  | ConflictException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes models from your account's model list. The operation ignores models that aren't on the list. WorkSpaces and persona configurations that use a removed model continue to reference it in their configuration, but the service blocks requests to the model. Your account must keep at least one model. If the request would remove the last model, the operation returns `ValidationException`.
 */
export const disassociateAccountModels: API.OperationMethod<
  DisassociateAccountModelsRequest & RegionInput,
  DisassociateAccountModelsResult,
  DisassociateAccountModelsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2720, __c170, 0) as any as S.Schema<DisassociateAccountModelsRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DisassociateAccountModelsResult>,
  errors: [AccessDeniedException, ConflictException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateAccountModels",
  telemetry: TELEMETRY,
  span: "DisassociateAccountModels",
}));

export type DisassociateConnectionAliasError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Disassociates a connection alias from a directory. Disassociating a connection alias
 * disables cross-Region redirection between two directories in different Regions. For more
 * information, see Cross-Region
 * Redirection for Amazon WorkSpaces.
 *
 * Before performing this operation, call
 * DescribeConnectionAliases to make sure that the current state of the
 * connection alias is `CREATED`.
 */
export const disassociateConnectionAlias: API.OperationMethod<
  DisassociateConnectionAliasRequest & RegionInput,
  DisassociateConnectionAliasResult,
  DisassociateConnectionAliasError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2736, __c171, 0) as any as S.Schema<DisassociateConnectionAliasRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DisassociateConnectionAliasResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateConnectionAlias",
  telemetry: TELEMETRY,
  span: "DisassociateConnectionAlias",
}));

export type DisassociateIpGroupsError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Disassociates the specified IP access control group from the specified directory.
 */
export const disassociateIpGroups: API.OperationMethod<
  DisassociateIpGroupsRequest & RegionInput,
  DisassociateIpGroupsResult,
  DisassociateIpGroupsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<DisassociateIpGroupsRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DisassociateIpGroupsResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateIpGroups",
  telemetry: TELEMETRY,
  span: "DisassociateIpGroups",
}));

export type DisassociateWorkspaceAgenticConnectorsError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Disassociates agentic connectors from the specified WorkSpace. The operation ignores connectors that aren't associated with the WorkSpace. If the WorkSpace is in a state that doesn't allow the change, the operation returns `ConflictException`.
 */
export const disassociateWorkspaceAgenticConnectors: API.OperationMethod<
  DisassociateWorkspaceAgenticConnectorsRequest & RegionInput,
  DisassociateWorkspaceAgenticConnectorsResult,
  DisassociateWorkspaceAgenticConnectorsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(16, __c1, 0) as any as S.Schema<DisassociateWorkspaceAgenticConnectorsRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DisassociateWorkspaceAgenticConnectorsResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateWorkspaceAgenticConnectors",
  telemetry: TELEMETRY,
  span: "DisassociateWorkspaceAgenticConnectors",
}));

export type DisassociateWorkspaceAgenticContextsError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Disassociates agentic contexts from the specified WorkSpace. The operation ignores contexts that aren't associated with the WorkSpace. If the WorkSpace is in a state that doesn't allow the change, the operation returns `ConflictException`.
 */
export const disassociateWorkspaceAgenticContexts: API.OperationMethod<
  DisassociateWorkspaceAgenticContextsRequest & RegionInput,
  DisassociateWorkspaceAgenticContextsResult,
  DisassociateWorkspaceAgenticContextsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c2, 0) as any as S.Schema<DisassociateWorkspaceAgenticContextsRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DisassociateWorkspaceAgenticContextsResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateWorkspaceAgenticContexts",
  telemetry: TELEMETRY,
  span: "DisassociateWorkspaceAgenticContexts",
}));

export type DisassociateWorkspaceApplicationError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceInUseException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Disassociates the specified application from a WorkSpace.
 */
export const disassociateWorkspaceApplication: API.OperationMethod<
  DisassociateWorkspaceApplicationRequest & RegionInput,
  DisassociateWorkspaceApplicationResult,
  DisassociateWorkspaceApplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(48, __c3, 0) as any as S.Schema<DisassociateWorkspaceApplicationRequest>,
  output: __S(1168, __c73, 0) as any as S.Schema<DisassociateWorkspaceApplicationResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceInUseException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateWorkspaceApplication",
  telemetry: TELEMETRY,
  span: "DisassociateWorkspaceApplication",
}));

export type DisassociateWorkspaceModelsError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Disassociates models from the specified WorkSpace. The operation ignores models that aren't associated with the WorkSpace. A WorkSpace must keep at least one model. If the request would remove the last model, the operation returns `ValidationException`. If the WorkSpace is in a state that doesn't allow the change, the operation returns `ConflictException`.
 */
export const disassociateWorkspaceModels: API.OperationMethod<
  DisassociateWorkspaceModelsRequest & RegionInput,
  DisassociateWorkspaceModelsResult,
  DisassociateWorkspaceModelsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c4, 0) as any as S.Schema<DisassociateWorkspaceModelsRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<DisassociateWorkspaceModelsResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateWorkspaceModels",
  telemetry: TELEMETRY,
  span: "DisassociateWorkspaceModels",
}));

export type GetAccountLinkError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves account link information.
 */
export const getAccountLink: API.OperationMethod<
  GetAccountLinkRequest & RegionInput,
  GetAccountLinkResult,
  GetAccountLinkError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(80, __c5, 0) as any as S.Schema<GetAccountLinkRequest>,
  output: __S(1008, __c63, 0) as any as S.Schema<GetAccountLinkResult>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAccountLink",
  telemetry: TELEMETRY,
  span: "GetAccountLink",
}));

export type GetAgenticAccountSetupError =
  | AccessDeniedException
  | ThrottlingException
  | CommonErrors;
/**
 * Describes the agentic setup of your account in the current Region. If you haven't set up your account, the status is `NOT_SET_UP`.
 */
export const getAgenticAccountSetup: API.OperationMethod<
  GetAgenticAccountSetupRequest & RegionInput,
  GetAgenticAccountSetupResult,
  GetAgenticAccountSetupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c6, 0) as any as S.Schema<GetAgenticAccountSetupRequest>,
  output: __S(128, __c8, 0) as any as S.Schema<GetAgenticAccountSetupResult>,
  errors: [AccessDeniedException, ThrottlingException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAgenticAccountSetup",
  telemetry: TELEMETRY,
  span: "GetAgenticAccountSetup",
}));

export type GetAgenticContextError =
  | AccessDeniedException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Describes an agentic context, including its body.
 */
export const getAgenticContext: API.OperationMethod<
  GetAgenticContextRequest & RegionInput,
  GetAgenticContextResult,
  GetAgenticContextError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(144, __c9, 0) as any as S.Schema<GetAgenticContextRequest>,
  output: __S(146, __c9, 2) as any as S.Schema<GetAgenticContextResult>,
  errors: [
    AccessDeniedException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAgenticContext",
  telemetry: TELEMETRY,
  span: "GetAgenticContext",
}));

export type GetAgenticWorkspaceConfigurationError =
  | AccessDeniedException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Describes the agentic configuration of the specified WorkSpace, including its models, agent runtime, connectors, contexts, enforced policies, and agent health.
 */
export const getAgenticWorkspaceConfiguration: API.OperationMethod<
  GetAgenticWorkspaceConfigurationRequest & RegionInput,
  GetAgenticWorkspaceConfigurationResult,
  GetAgenticWorkspaceConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c10, 0) as any as S.Schema<GetAgenticWorkspaceConfigurationRequest>,
  output: __S(165, __c10, 5) as any as S.Schema<GetAgenticWorkspaceConfigurationResult>,
  errors: [
    AccessDeniedException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAgenticWorkspaceConfiguration",
  telemetry: TELEMETRY,
  span: "GetAgenticWorkspaceConfiguration",
}));

export type ImportClientBrandingError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Imports client branding. Client branding allows you to customize your WorkSpace's client
 * login portal. You can tailor your login portal company logo, the support email address,
 * support link, link to reset password, and a custom message for users trying to sign
 * in.
 *
 * After you import client branding, the default branding experience for the specified
 * platform type is replaced with the imported experience
 *
 * - You must specify at least one platform type when importing client
 * branding.
 *
 * - You can import up to 6 MB of data with each request. If your request exceeds
 * this limit, you can import client branding for different platform types using
 * separate requests.
 *
 * - In each platform type, the `SupportEmail` and
 * `SupportLink` parameters are mutually exclusive. You can specify
 * only one parameter for each platform type, but not both.
 *
 * - Imported data can take up to a minute to appear in the WorkSpaces
 * client.
 */
export const importClientBranding: API.OperationMethod<
  ImportClientBrandingRequest & RegionInput,
  ImportClientBrandingResult,
  ImportClientBrandingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(178, __c11, 2) as any as S.Schema<ImportClientBrandingRequest>,
  output: __S(2259, __c141, 3) as any as S.Schema<ImportClientBrandingResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ImportClientBranding",
  telemetry: TELEMETRY,
  span: "ImportClientBranding",
}));

export type ImportCustomWorkspaceImageError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceAlreadyExistsException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Imports the specified Windows 10 or 11 Bring Your Own License (BYOL)
 * image into Amazon WorkSpaces using EC2 Image Builder. The image must be an already licensed image that is
 * in your Amazon Web Services account, and you must own the image. For more information about
 * creating BYOL images, see Bring Your Own Windows
 * Desktop Licenses.
 */
export const importCustomWorkspaceImage: API.OperationMethod<
  ImportCustomWorkspaceImageRequest & RegionInput,
  ImportCustomWorkspaceImageResult,
  ImportCustomWorkspaceImageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c12, 0) as any as S.Schema<ImportCustomWorkspaceImageRequest>,
  output: __S(193, __c12, 1) as any as S.Schema<ImportCustomWorkspaceImageResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceAlreadyExistsException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ImportCustomWorkspaceImage",
  telemetry: TELEMETRY,
  span: "ImportCustomWorkspaceImage",
}));

export type ImportWorkspaceImageError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceAlreadyExistsException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Imports the specified Windows 10 or 11 Bring Your Own License (BYOL)
 * image into Amazon WorkSpaces. The image must be an already licensed Amazon EC2 image that is
 * in your Amazon Web Services account, and you must own the image. For more information about
 * creating BYOL images, see Bring Your Own Windows
 * Desktop Licenses.
 */
export const importWorkspaceImage: API.OperationMethod<
  ImportWorkspaceImageRequest & RegionInput,
  ImportWorkspaceImageResult,
  ImportWorkspaceImageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(208, __c13, 0) as any as S.Schema<ImportWorkspaceImageRequest>,
  output: __S(1488, __c93, 0) as any as S.Schema<ImportWorkspaceImageResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceAlreadyExistsException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ImportWorkspaceImage",
  telemetry: TELEMETRY,
  span: "ImportWorkspaceImage",
}));

export type ListAccountLinksError =
  | AccessDeniedException
  | InternalServerException
  | ValidationException
  | CommonErrors;
/**
 * Lists all account links.
 */
export const listAccountLinks: API.PaginatedOperationMethod<
  ListAccountLinksRequest & RegionInput,
  ListAccountLinksResult,
  ListAccountLinksError,
  Credentials | HttpClient.HttpClient,
  AccountLink
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(224, __c14, 0) as any as S.Schema<ListAccountLinksRequest>,
  output: __S(226, __c14, 2) as any as S.Schema<ListAccountLinksResult>,
  errors: [AccessDeniedException, InternalServerException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAccountLinks",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "AccountLinks",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAccountLinks",
})) as any;

export type ListAccountModelsError =
  | AccessDeniedException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the models on your account's model list, sorted by model ID. This operation is paginated. To get the next page, pass the `NextToken` from the previous response.
 */
export const listAccountModels: API.PaginatedOperationMethod<
  ListAccountModelsRequest & RegionInput,
  ListAccountModelsResult,
  ListAccountModelsError,
  Credentials | HttpClient.HttpClient,
  AccountModel
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(240, __c15, 0) as any as S.Schema<ListAccountModelsRequest>,
  output: __S(243, __c15, 3) as any as S.Schema<ListAccountModelsResult>,
  errors: [AccessDeniedException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAccountModels",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Models",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAccountModels",
})) as any;

export type ListAgentEnforcedPoliciesError =
  | AccessDeniedException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the agent-enforced policies that you can use, including policies that Amazon owns. This operation is paginated. To get the next page, pass the `NextToken` from the previous response.
 */
export const listAgentEnforcedPolicies: API.PaginatedOperationMethod<
  ListAgentEnforcedPoliciesRequest & RegionInput,
  ListAgentEnforcedPoliciesResult,
  ListAgentEnforcedPoliciesError,
  Credentials | HttpClient.HttpClient,
  AgentEnforcedPolicyListSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(256, __c16, 0) as any as S.Schema<ListAgentEnforcedPoliciesRequest>,
  output: __S(274, __c17, 2) as any as S.Schema<ListAgentEnforcedPoliciesResult>,
  errors: [AccessDeniedException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAgentEnforcedPolicies",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "PolicySummaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAgentEnforcedPolicies",
})) as any;

export type ListAgenticConnectorsError =
  | AccessDeniedException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the agentic connectors available to your account, with their activation status. This operation is paginated. To get the next page, pass the `NextToken` from the previous response.
 */
export const listAgenticConnectors: API.PaginatedOperationMethod<
  ListAgenticConnectorsRequest & RegionInput,
  ListAgenticConnectorsResult,
  ListAgenticConnectorsError,
  Credentials | HttpClient.HttpClient,
  AgenticConnectorSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(288, __c18, 0) as any as S.Schema<ListAgenticConnectorsRequest>,
  output: __S(291, __c18, 3) as any as S.Schema<ListAgenticConnectorsResult>,
  errors: [AccessDeniedException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAgenticConnectors",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "AgenticConnectorSummaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAgenticConnectors",
})) as any;

export type ListAgenticContextsError =
  | AccessDeniedException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the agentic contexts in your account. This operation is paginated. To get the next page, pass the `NextToken` from the previous response.
 */
export const listAgenticContexts: API.PaginatedOperationMethod<
  ListAgenticContextsRequest & RegionInput,
  ListAgenticContextsResult,
  ListAgenticContextsError,
  Credentials | HttpClient.HttpClient,
  AgenticContextSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(304, __c19, 0) as any as S.Schema<ListAgenticContextsRequest>,
  output: __S(307, __c19, 3) as any as S.Schema<ListAgenticContextsResult>,
  errors: [AccessDeniedException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAgenticContexts",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "AgenticContextSummaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAgenticContexts",
})) as any;

export type ListAgenticPersonaConfigurationsError =
  | AccessDeniedException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the agentic persona configurations in your account. This operation is paginated. To get the next page, pass the `NextToken` from the previous response.
 */
export const listAgenticPersonaConfigurations: API.PaginatedOperationMethod<
  ListAgenticPersonaConfigurationsRequest & RegionInput,
  ListAgenticPersonaConfigurationsResult,
  ListAgenticPersonaConfigurationsError,
  Credentials | HttpClient.HttpClient,
  AgenticPersonaConfigurationSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(320, __c20, 0) as any as S.Schema<ListAgenticPersonaConfigurationsRequest>,
  output: __S(323, __c20, 3) as any as S.Schema<ListAgenticPersonaConfigurationsResult>,
  errors: [AccessDeniedException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAgenticPersonaConfigurations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "AgenticPersonaConfigurationSummaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAgenticPersonaConfigurations",
})) as any;

export type ListAvailableManagementCidrRangesError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | CommonErrors;
/**
 * Retrieves a list of IP address ranges, specified as IPv4 CIDR blocks, that you can use
 * for the network management interface when you enable Bring Your Own License (BYOL).
 *
 * This operation can be run only by Amazon Web Services accounts that are enabled for BYOL.
 * If your account isn't enabled for BYOL, you'll receive an
 * `AccessDeniedException` error.
 *
 * The management network interface is connected to a secure Amazon WorkSpaces management
 * network. It is used for interactive streaming of the WorkSpace desktop to Amazon WorkSpaces
 * clients, and to allow Amazon WorkSpaces to manage the WorkSpace.
 */
export const listAvailableManagementCidrRanges: API.OperationMethod<
  ListAvailableManagementCidrRangesRequest & RegionInput,
  ListAvailableManagementCidrRangesResult,
  ListAvailableManagementCidrRangesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(336, __c21, 0) as any as S.Schema<ListAvailableManagementCidrRangesRequest>,
  output: __S(337, __c21, 1) as any as S.Schema<ListAvailableManagementCidrRangesResult>,
  errors: [AccessDeniedException, InvalidParameterValuesException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAvailableManagementCidrRanges",
  telemetry: TELEMETRY,
  span: "ListAvailableManagementCidrRanges",
}));

export type ListSupportedModelsError =
  | AccessDeniedException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the models that you can add to your account's model list, sorted by model ID. This operation is paginated. To get the next page, pass the `NextToken` from the previous response.
 */
export const listSupportedModels: API.PaginatedOperationMethod<
  ListSupportedModelsRequest & RegionInput,
  ListSupportedModelsResult,
  ListSupportedModelsError,
  Credentials | HttpClient.HttpClient,
  ModelSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(352, __c22, 0) as any as S.Schema<ListSupportedModelsRequest>,
  output: __S(353, __c22, 1) as any as S.Schema<ListSupportedModelsResult>,
  errors: [AccessDeniedException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSupportedModels",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ModelSummaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSupportedModels",
})) as any;

export type ListWorkspaceEnforcedPoliciesError =
  | AccessDeniedException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the WorkSpace-enforced policies that you can use, including policies that Amazon owns. This operation is paginated. To get the next page, pass the `NextToken` from the previous response.
 */
export const listWorkspaceEnforcedPolicies: API.PaginatedOperationMethod<
  ListWorkspaceEnforcedPoliciesRequest & RegionInput,
  ListWorkspaceEnforcedPoliciesResult,
  ListWorkspaceEnforcedPoliciesError,
  Credentials | HttpClient.HttpClient,
  WorkspaceEnforcedPolicyListSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(368, __c23, 0) as any as S.Schema<ListWorkspaceEnforcedPoliciesRequest>,
  output: __S(274, __c17, 2) as any as S.Schema<ListWorkspaceEnforcedPoliciesResult>,
  errors: [AccessDeniedException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListWorkspaceEnforcedPolicies",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "PolicySummaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListWorkspaceEnforcedPolicies",
})) as any;

export type MigrateWorkspaceError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationInProgressException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | ResourceUnavailableException
  | CommonErrors;
/**
 * Migrates a WorkSpace from one operating system or bundle type to another, while
 * retaining the data on the user volume.
 *
 * The migration process recreates the WorkSpace by using a new root volume from the target
 * bundle image and the user volume from the last available snapshot of the original
 * WorkSpace. During migration, the original `D:\Users\%USERNAME%` user profile
 * folder is renamed to `D:\Users\%USERNAME%MMddyyTHHmmss%.NotMigrated`. A new
 * `D:\Users\%USERNAME%\` folder is generated by the new OS. Certain files in
 * the old user profile are moved to the new user profile.
 *
 * For available migration scenarios, details about what happens during migration, and best
 * practices, see Migrate a
 * WorkSpace.
 *
 * If the source WorkSpace has nested virtualization enabled and the target bundle does
 * not support nested virtualization, the migration fails.
 */
export const migrateWorkspace: API.OperationMethod<
  MigrateWorkspaceRequest & RegionInput,
  MigrateWorkspaceResult,
  MigrateWorkspaceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(384, __c24, 0) as any as S.Schema<MigrateWorkspaceRequest>,
  output: __S(385, __c24, 1) as any as S.Schema<MigrateWorkspaceResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationInProgressException,
    OperationNotSupportedException,
    ResourceNotFoundException,
    ResourceUnavailableException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "MigrateWorkspace",
  telemetry: TELEMETRY,
  span: "MigrateWorkspace",
}));

export type ModifyAccountError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | ResourceNotFoundException
  | ResourceUnavailableException
  | CommonErrors;
/**
 * Modifies the configuration of Bring Your Own License (BYOL) for the specified
 * account.
 */
export const modifyAccount: API.OperationMethod<
  ModifyAccountRequest & RegionInput,
  ModifyAccountResult,
  ModifyAccountError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(400, __c25, 0) as any as S.Schema<ModifyAccountRequest>,
  output: __S(401, __c25, 1) as any as S.Schema<ModifyAccountResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    ResourceNotFoundException,
    ResourceUnavailableException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyAccount",
  telemetry: TELEMETRY,
  span: "ModifyAccount",
}));

export type ModifyCertificateBasedAuthPropertiesError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Modifies the properties of the certificate-based authentication you want
 * to use with your WorkSpaces.
 */
export const modifyCertificateBasedAuthProperties: API.OperationMethod<
  ModifyCertificateBasedAuthPropertiesRequest & RegionInput,
  ModifyCertificateBasedAuthPropertiesResult,
  ModifyCertificateBasedAuthPropertiesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c26, 0) as any as S.Schema<ModifyCertificateBasedAuthPropertiesRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<ModifyCertificateBasedAuthPropertiesResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyCertificateBasedAuthProperties",
  telemetry: TELEMETRY,
  span: "ModifyCertificateBasedAuthProperties",
}));

export type ModifyClientPropertiesError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Modifies the properties of the specified Amazon WorkSpaces clients.
 */
export const modifyClientProperties: API.OperationMethod<
  ModifyClientPropertiesRequest & RegionInput,
  ModifyClientPropertiesResult,
  ModifyClientPropertiesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(432, __c27, 0) as any as S.Schema<ModifyClientPropertiesRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<ModifyClientPropertiesResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyClientProperties",
  telemetry: TELEMETRY,
  span: "ModifyClientProperties",
}));

export type ModifyEndpointEncryptionModeError =
  | AccessDeniedException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Modifies the endpoint encryption mode that allows you to configure the specified
 * directory between Standard TLS and FIPS 140-2 validated mode.
 */
export const modifyEndpointEncryptionMode: API.OperationMethod<
  ModifyEndpointEncryptionModeRequest & RegionInput,
  ModifyEndpointEncryptionModeResponse,
  ModifyEndpointEncryptionModeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c28, 0) as any as S.Schema<ModifyEndpointEncryptionModeRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<ModifyEndpointEncryptionModeResponse>,
  errors: [AccessDeniedException, OperationNotSupportedException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyEndpointEncryptionMode",
  telemetry: TELEMETRY,
  span: "ModifyEndpointEncryptionMode",
}));

export type ModifySamlPropertiesError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Modifies multiple properties related to SAML 2.0 authentication, including the enablement status,
 * user access URL, and relay state parameter name that are used for configuring federation with an
 * SAML 2.0 identity provider.
 */
export const modifySamlProperties: API.OperationMethod<
  ModifySamlPropertiesRequest & RegionInput,
  ModifySamlPropertiesResult,
  ModifySamlPropertiesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(464, __c29, 0) as any as S.Schema<ModifySamlPropertiesRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<ModifySamlPropertiesResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifySamlProperties",
  telemetry: TELEMETRY,
  span: "ModifySamlProperties",
}));

export type ModifySelfservicePermissionsError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Modifies the self-service WorkSpace management capabilities for your users. For more
 * information, see Enable Self-Service WorkSpace Management Capabilities for Your Users.
 */
export const modifySelfservicePermissions: API.OperationMethod<
  ModifySelfservicePermissionsRequest & RegionInput,
  ModifySelfservicePermissionsResult,
  ModifySelfservicePermissionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c30, 0) as any as S.Schema<ModifySelfservicePermissionsRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<ModifySelfservicePermissionsResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifySelfservicePermissions",
  telemetry: TELEMETRY,
  span: "ModifySelfservicePermissions",
}));

export type ModifyStreamingPropertiesError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Modifies the specified streaming properties.
 */
export const modifyStreamingProperties: API.OperationMethod<
  ModifyStreamingPropertiesRequest & RegionInput,
  ModifyStreamingPropertiesResult,
  ModifyStreamingPropertiesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(496, __c31, 0) as any as S.Schema<ModifyStreamingPropertiesRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<ModifyStreamingPropertiesResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyStreamingProperties",
  telemetry: TELEMETRY,
  span: "ModifyStreamingProperties",
}));

export type ModifyWorkspaceAccessPropertiesError =
  | AccessDeniedException
  | InvalidParameterCombinationException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Specifies which devices and operating systems users can use to access their WorkSpaces.
 * For more information, see
 * Control Device Access.
 */
export const modifyWorkspaceAccessProperties: API.OperationMethod<
  ModifyWorkspaceAccessPropertiesRequest & RegionInput,
  ModifyWorkspaceAccessPropertiesResult,
  ModifyWorkspaceAccessPropertiesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c32, 0) as any as S.Schema<ModifyWorkspaceAccessPropertiesRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<ModifyWorkspaceAccessPropertiesResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterCombinationException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyWorkspaceAccessProperties",
  telemetry: TELEMETRY,
  span: "ModifyWorkspaceAccessProperties",
}));

export type ModifyWorkspaceCreationPropertiesError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Modify the default properties used to create WorkSpaces.
 */
export const modifyWorkspaceCreationProperties: API.OperationMethod<
  ModifyWorkspaceCreationPropertiesRequest & RegionInput,
  ModifyWorkspaceCreationPropertiesResult,
  ModifyWorkspaceCreationPropertiesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(528, __c33, 0) as any as S.Schema<ModifyWorkspaceCreationPropertiesRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<ModifyWorkspaceCreationPropertiesResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyWorkspaceCreationProperties",
  telemetry: TELEMETRY,
  span: "ModifyWorkspaceCreationProperties",
}));

export type ModifyWorkspaceIamPropertiesError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Modifies the IAM role associated with a WorkSpace or with a WorkSpace
 * directory.
 *
 * Specify the identifier of a WorkSpace to set the role for that WorkSpace, or the
 * identifier of a directory to set the default role for the WorkSpaces in that directory.
 * WorkSpaces that have a role of their own keep it; a WorkSpace that has no role of its own
 * uses the default role of its directory.
 *
 * To remove a role instead of replacing it, specify `WORKSPACE_IAM_ROLE_ARN` in
 * `PropertiesToDelete`.
 *
 * Removing or replacing a role does not revoke credentials that a WorkSpace already
 * obtained for it. Those credentials remain valid until they expire. To end them sooner,
 * revoke the active sessions for the role in IAM.
 *
 * Revoking sessions affects every use of the role, not only the WorkSpaces that you
 * changed. A WorkSpace that still uses the role obtains new credentials the next time it
 * requests them.
 */
export const modifyWorkspaceIamProperties: API.OperationMethod<
  ModifyWorkspaceIamPropertiesRequest & RegionInput,
  ModifyWorkspaceIamPropertiesResult,
  ModifyWorkspaceIamPropertiesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c34, 0) as any as S.Schema<ModifyWorkspaceIamPropertiesRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<ModifyWorkspaceIamPropertiesResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyWorkspaceIamProperties",
  telemetry: TELEMETRY,
  span: "ModifyWorkspaceIamProperties",
}));

export type ModifyWorkspacePropertiesError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | OperationInProgressException
  | ResourceNotFoundException
  | ResourceUnavailableException
  | UnsupportedWorkspaceConfigurationException
  | CommonErrors;
/**
 * Modifies the specified WorkSpace properties. For important information about how to
 * modify the size of the root and user volumes, see Modify a WorkSpace.
 *
 * The `MANUAL` running mode value is only supported by Amazon WorkSpaces
 * Core. Contact your account team to be allow-listed to use this value. For more
 * information, see Amazon WorkSpaces
 * Core.
 */
export const modifyWorkspaceProperties: API.OperationMethod<
  ModifyWorkspacePropertiesRequest & RegionInput,
  ModifyWorkspacePropertiesResult,
  ModifyWorkspacePropertiesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(560, __c35, 0) as any as S.Schema<ModifyWorkspacePropertiesRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<ModifyWorkspacePropertiesResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    OperationInProgressException,
    ResourceNotFoundException,
    ResourceUnavailableException,
    UnsupportedWorkspaceConfigurationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyWorkspaceProperties",
  telemetry: TELEMETRY,
  span: "ModifyWorkspaceProperties",
}));

export type ModifyWorkspaceStateError =
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Sets the state of the specified WorkSpace.
 *
 * To maintain a WorkSpace without being interrupted, set the WorkSpace state to
 * `ADMIN_MAINTENANCE`. WorkSpaces in this state do not respond to requests to
 * reboot, stop, start, rebuild, or restore. An AutoStop WorkSpace in this state is not
 * stopped. Users cannot log into a WorkSpace in the `ADMIN_MAINTENANCE`
 * state.
 */
export const modifyWorkspaceState: API.OperationMethod<
  ModifyWorkspaceStateRequest & RegionInput,
  ModifyWorkspaceStateResult,
  ModifyWorkspaceStateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(576, __c36, 0) as any as S.Schema<ModifyWorkspaceStateRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<ModifyWorkspaceStateResult>,
  errors: [
    InvalidParameterValuesException,
    InvalidResourceStateException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyWorkspaceState",
  telemetry: TELEMETRY,
  span: "ModifyWorkspaceState",
}));

export type RebootWorkspacesError = OperationNotSupportedException | CommonErrors;
/**
 * Reboots the specified WorkSpaces.
 *
 * You cannot reboot a WorkSpace unless its state is `AVAILABLE`,
 * `UNHEALTHY`, or `REBOOTING`. Reboot a WorkSpace in the `REBOOTING`
 * state only if your WorkSpace has been stuck in the `REBOOTING` state for over 20 minutes.
 *
 * This operation is asynchronous and returns before the WorkSpaces have rebooted.
 */
export const rebootWorkspaces: API.OperationMethod<
  RebootWorkspacesRequest & RegionInput,
  RebootWorkspacesResult,
  RebootWorkspacesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(592, __c37, 0) as any as S.Schema<RebootWorkspacesRequest>,
  output: __S(610, __c38, 2) as any as S.Schema<RebootWorkspacesResult>,
  errors: [OperationNotSupportedException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RebootWorkspaces",
  telemetry: TELEMETRY,
  span: "RebootWorkspaces",
}));

export type RebuildWorkspacesError =
  | AccessDeniedException
  | OperationNotSupportedException
  | CommonErrors;
/**
 * Rebuilds the specified WorkSpace.
 *
 * You cannot rebuild a WorkSpace unless its state is `AVAILABLE`,
 * `ERROR`, `UNHEALTHY`, `STOPPED`, or
 * `REBOOTING`.
 *
 * Rebuilding a WorkSpace is a potentially destructive action that can result in the loss
 * of data. For more information, see Rebuild a
 * WorkSpace.
 *
 * This operation is asynchronous and returns before the WorkSpaces have been completely
 * rebuilt.
 */
export const rebuildWorkspaces: API.OperationMethod<
  RebuildWorkspacesRequest & RegionInput,
  RebuildWorkspacesResult,
  RebuildWorkspacesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(642, __c40, 2) as any as S.Schema<RebuildWorkspacesRequest>,
  output: __S(610, __c38, 2) as any as S.Schema<RebuildWorkspacesResult>,
  errors: [AccessDeniedException, OperationNotSupportedException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RebuildWorkspaces",
  telemetry: TELEMETRY,
  span: "RebuildWorkspaces",
}));

export type RegisterWorkspaceDirectoryError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | OperationNotSupportedException
  | ResourceAlreadyExistsException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | UnsupportedNetworkConfigurationException
  | WorkspacesDefaultRoleNotFoundException
  | CommonErrors;
/**
 * Registers the specified directory. This operation is asynchronous and returns before the
 * WorkSpace directory is registered. If this is the first time you are registering a
 * directory, you will need to create the workspaces_DefaultRole role before you can register
 * a directory. For more information, see
 * Creating the workspaces_DefaultRole Role.
 */
export const registerWorkspaceDirectory: API.OperationMethod<
  RegisterWorkspaceDirectoryRequest & RegionInput,
  RegisterWorkspaceDirectoryResult,
  RegisterWorkspaceDirectoryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(656, __c41, 0) as any as S.Schema<RegisterWorkspaceDirectoryRequest>,
  output: __S(657, __c41, 1) as any as S.Schema<RegisterWorkspaceDirectoryResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    OperationNotSupportedException,
    ResourceAlreadyExistsException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
    UnsupportedNetworkConfigurationException,
    WorkspacesDefaultRoleNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RegisterWorkspaceDirectory",
  telemetry: TELEMETRY,
  span: "RegisterWorkspaceDirectory",
}));

export type RejectAccountLinkInvitationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Rejects the account link invitation.
 */
export const rejectAccountLinkInvitation: API.OperationMethod<
  RejectAccountLinkInvitationRequest & RegionInput,
  RejectAccountLinkInvitationResult,
  RejectAccountLinkInvitationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(672, __c42, 0) as any as S.Schema<RejectAccountLinkInvitationRequest>,
  output: __S(1008, __c63, 0) as any as S.Schema<RejectAccountLinkInvitationResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RejectAccountLinkInvitation",
  telemetry: TELEMETRY,
  span: "RejectAccountLinkInvitation",
}));

export type RestoreWorkspaceError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Restores the specified WorkSpace to its last known healthy state.
 *
 * You cannot restore a WorkSpace unless its state is ` AVAILABLE`,
 * `ERROR`, `UNHEALTHY`, or `STOPPED`.
 *
 * Restoring a WorkSpace is a potentially destructive action that can result in the loss of
 * data. For more information, see Restore a
 * WorkSpace.
 *
 * This operation is asynchronous and returns before the WorkSpace is completely
 * restored.
 */
export const restoreWorkspace: API.OperationMethod<
  RestoreWorkspaceRequest & RegionInput,
  RestoreWorkspaceResult,
  RestoreWorkspaceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(688, __c43, 0) as any as S.Schema<RestoreWorkspaceRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<RestoreWorkspaceResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RestoreWorkspace",
  telemetry: TELEMETRY,
  span: "RestoreWorkspace",
}));

export type RevokeIpRulesError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Removes one or more rules from the specified IP access control group.
 */
export const revokeIpRules: API.OperationMethod<
  RevokeIpRulesRequest & RegionInput,
  RevokeIpRulesResult,
  RevokeIpRulesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(704, __c44, 0) as any as S.Schema<RevokeIpRulesRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<RevokeIpRulesResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RevokeIpRules",
  telemetry: TELEMETRY,
  span: "RevokeIpRules",
}));

export type StartAgenticAccountSetupError =
  | AccessDeniedException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts setting up Agentic WorkSpaces for your account in the current Region. Setup is asynchronous. To track its progress, call `GetAgenticAccountSetup`. If setup fails, this operation doesn't return an error. Instead, `GetAgenticAccountSetup` returns the `SETUP_FAILED` status.
 */
export const startAgenticAccountSetup: API.OperationMethod<
  StartAgenticAccountSetupRequest & RegionInput,
  StartAgenticAccountSetupResult,
  StartAgenticAccountSetupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(720, __c45, 0) as any as S.Schema<StartAgenticAccountSetupRequest>,
  output: __S(128, __c8, 0) as any as S.Schema<StartAgenticAccountSetupResult>,
  errors: [AccessDeniedException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartAgenticAccountSetup",
  telemetry: TELEMETRY,
  span: "StartAgenticAccountSetup",
}));

export type StartWorkspacesError = CommonErrors;
/**
 * Starts the specified WorkSpaces.
 *
 * You cannot start a WorkSpace unless it has a running mode of `AutoStop` or
 * `Manual` and a state of `STOPPED`.
 */
export const startWorkspaces: API.OperationMethod<
  StartWorkspacesRequest & RegionInput,
  StartWorkspacesResult,
  StartWorkspacesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(736, __c46, 0) as any as S.Schema<StartWorkspacesRequest>,
  output: __S(610, __c38, 2) as any as S.Schema<StartWorkspacesResult>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartWorkspaces",
  telemetry: TELEMETRY,
  span: "StartWorkspaces",
}));

export type StartWorkspacesPoolError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | OperationInProgressException
  | OperationNotSupportedException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * End of support notice: On December 31, 2027, Amazon Web Services will end support for Amazon WorkSpaces Pools. After December 31, 2027,
 * you will no longer be able to access the Amazon WorkSpaces Pools console or Amazon WorkSpaces Pools resources. For more information, see
 * Amazon WorkSpaces Pools end of support.
 *
 * Starts the specified pool.
 *
 * You cannot start a pool unless it has a running mode of
 * `AutoStop` and a state of `STOPPED`.
 */
export const startWorkspacesPool: API.OperationMethod<
  StartWorkspacesPoolRequest & RegionInput,
  StartWorkspacesPoolResult,
  StartWorkspacesPoolError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(768, __c48, 0) as any as S.Schema<StartWorkspacesPoolRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<StartWorkspacesPoolResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    OperationInProgressException,
    OperationNotSupportedException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartWorkspacesPool",
  telemetry: TELEMETRY,
  span: "StartWorkspacesPool",
}));

export type StopWorkspacesError = CommonErrors;
/**
 * Stops the specified WorkSpaces.
 *
 * You cannot stop a WorkSpace unless it has a running mode of `AutoStop` or
 * `Manual` and a state of `AVAILABLE`, `IMPAIRED`,
 * `UNHEALTHY`, or `ERROR`.
 */
export const stopWorkspaces: API.OperationMethod<
  StopWorkspacesRequest & RegionInput,
  StopWorkspacesResult,
  StopWorkspacesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(784, __c49, 0) as any as S.Schema<StopWorkspacesRequest>,
  output: __S(610, __c38, 2) as any as S.Schema<StopWorkspacesResult>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopWorkspaces",
  telemetry: TELEMETRY,
  span: "StopWorkspaces",
}));

export type StopWorkspacesPoolError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | OperationInProgressException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * End of support notice: On December 31, 2027, Amazon Web Services will end support for Amazon WorkSpaces Pools. After December 31, 2027,
 * you will no longer be able to access the Amazon WorkSpaces Pools console or Amazon WorkSpaces Pools resources. For more information, see
 * Amazon WorkSpaces Pools end of support.
 *
 * Stops the specified pool.
 *
 * You cannot stop a WorkSpace pool unless it has a running mode of `AutoStop`
 * and a state of `AVAILABLE`, `IMPAIRED`, `UNHEALTHY`, or `ERROR`.
 */
export const stopWorkspacesPool: API.OperationMethod<
  StopWorkspacesPoolRequest & RegionInput,
  StopWorkspacesPoolResult,
  StopWorkspacesPoolError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c50, 0) as any as S.Schema<StopWorkspacesPoolRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<StopWorkspacesPoolResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    OperationInProgressException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopWorkspacesPool",
  telemetry: TELEMETRY,
  span: "StopWorkspacesPool",
}));

export type TerminateWorkspacesError = CommonErrors;
/**
 * Terminates the specified WorkSpaces.
 *
 * Terminating a WorkSpace is a permanent action and cannot be undone. The user's data
 * is destroyed. If you need to archive any user data, contact Amazon Web Services Support before
 * terminating the WorkSpace.
 *
 * You can terminate a WorkSpace that is in any state except `SUSPENDED`.
 *
 * This operation is asynchronous and returns before the WorkSpaces have been completely
 * terminated. After a WorkSpace is terminated, the `TERMINATED` state is returned
 * only briefly before the WorkSpace directory metadata is cleaned up, so this state is rarely
 * returned. To confirm that a WorkSpace is terminated, check for the WorkSpace ID by using
 *
 * DescribeWorkSpaces. If the WorkSpace ID isn't returned, then the WorkSpace has
 * been successfully terminated.
 *
 * Simple AD and AD Connector are made available to you free of charge to use with
 * WorkSpaces. If there are no WorkSpaces being used with your Simple AD or AD Connector
 * directory for 30 consecutive days, this directory will be automatically deregistered for
 * use with Amazon WorkSpaces, and you will be charged for this directory as per the Directory Service pricing
 * terms.
 *
 * To delete empty directories, see Delete the
 * Directory for Your WorkSpaces. If you delete your Simple AD or AD Connector
 * directory, you can always create a new one when you want to start using WorkSpaces
 * again.
 */
export const terminateWorkspaces: API.OperationMethod<
  TerminateWorkspacesRequest & RegionInput,
  TerminateWorkspacesResult,
  TerminateWorkspacesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(816, __c51, 0) as any as S.Schema<TerminateWorkspacesRequest>,
  output: __S(610, __c38, 2) as any as S.Schema<TerminateWorkspacesResult>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TerminateWorkspaces",
  telemetry: TELEMETRY,
  span: "TerminateWorkspaces",
}));

export type TerminateWorkspacesPoolError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | OperationInProgressException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * End of support notice: On December 31, 2027, Amazon Web Services will end support for Amazon WorkSpaces Pools. After December 31, 2027,
 * you will no longer be able to access the Amazon WorkSpaces Pools console or Amazon WorkSpaces Pools resources. For more information, see
 * Amazon WorkSpaces Pools end of support.
 *
 * Terminates the specified pool.
 */
export const terminateWorkspacesPool: API.OperationMethod<
  TerminateWorkspacesPoolRequest & RegionInput,
  TerminateWorkspacesPoolResult,
  TerminateWorkspacesPoolError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(832, __c52, 0) as any as S.Schema<TerminateWorkspacesPoolRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<TerminateWorkspacesPoolResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    OperationInProgressException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TerminateWorkspacesPool",
  telemetry: TELEMETRY,
  span: "TerminateWorkspacesPool",
}));

export type TerminateWorkspacesPoolSessionError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationInProgressException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * End of support notice: On December 31, 2027, Amazon Web Services will end support for Amazon WorkSpaces Pools. After December 31, 2027,
 * you will no longer be able to access the Amazon WorkSpaces Pools console or Amazon WorkSpaces Pools resources. For more information, see
 * Amazon WorkSpaces Pools end of support.
 *
 * Terminates the pool session.
 */
export const terminateWorkspacesPoolSession: API.OperationMethod<
  TerminateWorkspacesPoolSessionRequest & RegionInput,
  TerminateWorkspacesPoolSessionResult,
  TerminateWorkspacesPoolSessionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(848, __c53, 0) as any as S.Schema<TerminateWorkspacesPoolSessionRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<TerminateWorkspacesPoolSessionResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationInProgressException,
    OperationNotSupportedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TerminateWorkspacesPoolSession",
  telemetry: TELEMETRY,
  span: "TerminateWorkspacesPoolSession",
}));

export type UpdateAgenticConnectorActivationStatusError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Activates or deactivates an agentic connector for your account. Your account setup must be `READY` first. The change is asynchronous. To track it, check the connector's `ActivationStatus`. You can repeat the same change safely. An account can have up to 25 activated connectors. If activating a connector would exceed this limit, the operation returns `ServiceQuotaExceededException`.
 */
export const updateAgenticConnectorActivationStatus: API.OperationMethod<
  UpdateAgenticConnectorActivationStatusRequest & RegionInput,
  UpdateAgenticConnectorActivationStatusResult,
  UpdateAgenticConnectorActivationStatusError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(864, __c54, 0) as any as S.Schema<UpdateAgenticConnectorActivationStatusRequest>,
  output: __S(865, __c54, 1) as any as S.Schema<UpdateAgenticConnectorActivationStatusResult>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAgenticConnectorActivationStatus",
  telemetry: TELEMETRY,
  span: "UpdateAgenticConnectorActivationStatus",
}));

export type UpdateConnectClientAddInError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Updates a Connect Customer client add-in. Use this action to update the name and
 * endpoint URL of a Connect Customer client add-in.
 */
export const updateConnectClientAddIn: API.OperationMethod<
  UpdateConnectClientAddInRequest & RegionInput,
  UpdateConnectClientAddInResult,
  UpdateConnectClientAddInError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(880, __c55, 0) as any as S.Schema<UpdateConnectClientAddInRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<UpdateConnectClientAddInResult>,
  errors: [AccessDeniedException, InvalidParameterValuesException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateConnectClientAddIn",
  telemetry: TELEMETRY,
  span: "UpdateConnectClientAddIn",
}));

export type UpdateConnectionAliasPermissionError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | OperationNotSupportedException
  | ResourceAssociatedException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Shares or unshares a connection alias with one account by specifying whether that
 * account has permission to associate the connection alias with a directory. If the
 * association permission is granted, the connection alias is shared with that account. If the
 * association permission is revoked, the connection alias is unshared with the account. For
 * more information, see Cross-Region
 * Redirection for Amazon WorkSpaces.
 *
 * - Before performing this operation, call
 * DescribeConnectionAliases to make sure that the current state of the
 * connection alias is `CREATED`.
 *
 * - To delete a connection alias that has been shared, the shared account must
 * first disassociate the connection alias from any directories it has been
 * associated with. Then you must unshare the connection alias from the account it
 * has been shared with. You can delete a connection alias only after it is no longer
 * shared with any accounts or associated with any directories.
 */
export const updateConnectionAliasPermission: API.OperationMethod<
  UpdateConnectionAliasPermissionRequest & RegionInput,
  UpdateConnectionAliasPermissionResult,
  UpdateConnectionAliasPermissionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(896, __c56, 0) as any as S.Schema<UpdateConnectionAliasPermissionRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<UpdateConnectionAliasPermissionResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    OperationNotSupportedException,
    ResourceAssociatedException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateConnectionAliasPermission",
  telemetry: TELEMETRY,
  span: "UpdateConnectionAliasPermission",
}));

export type UpdateRulesOfIpGroupError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Replaces the current rules of the specified IP access control group with the specified
 * rules.
 */
export const updateRulesOfIpGroup: API.OperationMethod<
  UpdateRulesOfIpGroupRequest & RegionInput,
  UpdateRulesOfIpGroupResult,
  UpdateRulesOfIpGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(912, __c57, 0) as any as S.Schema<UpdateRulesOfIpGroupRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<UpdateRulesOfIpGroupResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateRulesOfIpGroup",
  telemetry: TELEMETRY,
  span: "UpdateRulesOfIpGroup",
}));

export type UpdateWorkspaceBundleError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | ResourceUnavailableException
  | CommonErrors;
/**
 * Updates a WorkSpace bundle with a new image. For more information about updating WorkSpace bundles, see
 *
 * Update a Custom WorkSpaces Bundle.
 *
 * Existing WorkSpaces aren't automatically updated when you update the bundle that they're
 * based on. To update existing WorkSpaces that are based on a bundle that you've updated, you
 * must either rebuild the WorkSpaces or delete and recreate them.
 */
export const updateWorkspaceBundle: API.OperationMethod<
  UpdateWorkspaceBundleRequest & RegionInput,
  UpdateWorkspaceBundleResult,
  UpdateWorkspaceBundleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(928, __c58, 0) as any as S.Schema<UpdateWorkspaceBundleRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<UpdateWorkspaceBundleResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceNotFoundException,
    ResourceUnavailableException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateWorkspaceBundle",
  telemetry: TELEMETRY,
  span: "UpdateWorkspaceBundle",
}));

export type UpdateWorkspaceImagePermissionError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | OperationNotSupportedException
  | ResourceNotFoundException
  | ResourceUnavailableException
  | CommonErrors;
/**
 * Shares or unshares an image with one account in the same Amazon Web Services Region by
 * specifying whether that account has permission to copy the image. If the copy image
 * permission is granted, the image is shared with that account. If the copy image permission
 * is revoked, the image is unshared with the account.
 *
 * After an image has been shared, the recipient account can copy the image to other
 * Regions as needed.
 *
 * In the China (Ningxia) Region, you can copy images only within the same Region.
 *
 * In Amazon Web Services GovCloud (US), to copy images to and from other Regions, contact Amazon Web Services Support.
 *
 * For more information about sharing images, see Share or Unshare a Custom
 * WorkSpaces Image.
 *
 * - To delete an image that has been shared, you must unshare the image before you
 * delete it.
 *
 * - Sharing Bring Your Own License (BYOL) images across Amazon Web Services accounts
 * isn't supported at this time in Amazon Web Services GovCloud (US). To share BYOL images
 * across accounts in Amazon Web Services GovCloud (US), contact Amazon Web Services Support.
 */
export const updateWorkspaceImagePermission: API.OperationMethod<
  UpdateWorkspaceImagePermissionRequest & RegionInput,
  UpdateWorkspaceImagePermissionResult,
  UpdateWorkspaceImagePermissionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(944, __c59, 0) as any as S.Schema<UpdateWorkspaceImagePermissionRequest>,
  output: __S(1040, __c65, 0) as any as S.Schema<UpdateWorkspaceImagePermissionResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    OperationNotSupportedException,
    ResourceNotFoundException,
    ResourceUnavailableException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateWorkspaceImagePermission",
  telemetry: TELEMETRY,
  span: "UpdateWorkspaceImagePermission",
}));

export type UpdateWorkspacesPoolError =
  | AccessDeniedException
  | InvalidParameterValuesException
  | InvalidResourceStateException
  | OperationInProgressException
  | OperationNotSupportedException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * End of support notice: On December 31, 2027, Amazon Web Services will end support for Amazon WorkSpaces Pools. After December 31, 2027,
 * you will no longer be able to access the Amazon WorkSpaces Pools console or Amazon WorkSpaces Pools resources. For more information, see
 * Amazon WorkSpaces Pools end of support.
 *
 * Updates the specified pool.
 */
export const updateWorkspacesPool: API.OperationMethod<
  UpdateWorkspacesPoolRequest & RegionInput,
  UpdateWorkspacesPoolResult,
  UpdateWorkspacesPoolError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(960, __c60, 0) as any as S.Schema<UpdateWorkspacesPoolRequest>,
  output: __S(1874, __c117, 2) as any as S.Schema<UpdateWorkspacesPoolResult>,
  errors: [
    AccessDeniedException,
    InvalidParameterValuesException,
    InvalidResourceStateException,
    OperationInProgressException,
    OperationNotSupportedException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateWorkspacesPool",
  telemetry: TELEMETRY,
  span: "UpdateWorkspacesPool",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DirectoryId: S.String, GroupIds: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisassociateIpGroupsRequest" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkspaceId: S.String, AgenticConnectorIds: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisassociateWorkspaceAgenticConnectorsRequest" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkspaceId: S.String, AgenticContextIds: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisassociateWorkspaceAgenticContextsRequest" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkspaceId: S.String, ApplicationId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisassociateWorkspaceApplicationRequest" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkspaceId: S.String, ModelIds: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisassociateWorkspaceModelsRequest" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ LinkId: S.optional(S.String), LinkedAccountId: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAccountLinkRequest" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAgenticAccountSetupRequest" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Status: S.String,
          ErrorCode: S.optional(S.String),
          ErrorMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "AgenticAccountSetup" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AgenticAccountSetup: __S(112, __c7, 0) }).pipe(ns),
      ).annotate({ identifier: "GetAgenticAccountSetupResult" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AgenticContextId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAgenticContextRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Name: S.String,
          Description: S.optional(S.String),
          ContextType: S.String,
          TargetFilePath: S.String,
          ContextBody: S.optional(SensitiveString),
          ContextBodySizeBytes: S.optional(S.Number),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "AgenticContext" });
    case 2:
      return S.suspend(() => S.Struct({ AgenticContext: __S(145, __c9, 1) }).pipe(ns)).annotate({
        identifier: "GetAgenticContextResult",
      });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkspaceId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAgenticWorkspaceConfigurationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Id: S.String, Name: S.String, ContextType: S.String, FileName: S.String }),
      ).annotate({ identifier: "WorkspaceAgenticContext" });
    case 2:
      return S.Array(__S(161, __c10, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          PolicyId: S.String,
          SyncStatus: S.optional(S.String),
          ErrorCode: S.optional(S.String),
          ErrorMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "WorkspaceEnforcedPolicyAssociation" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          Models: __S(1393, __c87, 1),
          AgentRuntime: __S(1392, __c87, 0),
          Connectors: S.optional(__S(1393, __c87, 1)),
          Contexts: S.optional(__S(162, __c10, 2)),
          WorkspaceEnforcedPolicy: S.optional(__S(163, __c10, 3)),
          AgentEnforcedPolicy: S.optional(__S(163, __c10, 3)),
          AgenticRuntimeState: S.optional(__S(112, __c7, 0)),
          AgenticManagementMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "AgenticWorkspaceConfiguration" });
    case 5:
      return S.suspend(() =>
        S.Struct({ AgenticWorkspaceConfiguration: __S(164, __c10, 4) }).pipe(ns),
      ).annotate({ identifier: "GetAgenticWorkspaceConfigurationResult" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Logo: S.optional(T.Blob),
          SupportEmail: S.optional(S.String),
          SupportLink: S.optional(S.String),
          ForgotPasswordLink: S.optional(S.String),
          LoginMessage: S.optional(__S(2256, __c141, 0)),
        }),
      ).annotate({ identifier: "DefaultImportClientBrandingAttributes" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Logo: S.optional(T.Blob),
          Logo2x: S.optional(T.Blob),
          Logo3x: S.optional(T.Blob),
          SupportEmail: S.optional(S.String),
          SupportLink: S.optional(S.String),
          ForgotPasswordLink: S.optional(S.String),
          LoginMessage: S.optional(__S(2256, __c141, 0)),
        }),
      ).annotate({ identifier: "IosImportClientBrandingAttributes" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          ResourceId: S.String,
          DeviceTypeWindows: S.optional(__S(176, __c11, 0)),
          DeviceTypeOsx: S.optional(__S(176, __c11, 0)),
          DeviceTypeAndroid: S.optional(__S(176, __c11, 0)),
          DeviceTypeIos: S.optional(__S(177, __c11, 1)),
          DeviceTypeLinux: S.optional(__S(176, __c11, 0)),
          DeviceTypeWeb: S.optional(__S(176, __c11, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ImportClientBrandingRequest" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ImageName: S.String,
          ImageDescription: S.String,
          ComputeType: S.String,
          Protocol: S.String,
          ImageSource: __S(2384, __c149, 0),
          InfrastructureConfigurationArn: S.String,
          Platform: S.String,
          OsVersion: S.String,
          Tags: S.optional(__S(1473, __c92, 1)),
          ImageValidationMode: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ImportCustomWorkspaceImageRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ImageId: S.optional(S.String), State: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "ImportCustomWorkspaceImageResult" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Ec2ImageId: S.String,
          IngestionProcess: S.String,
          ImageName: S.String,
          ImageDescription: S.String,
          Tags: S.optional(__S(1473, __c92, 1)),
          Applications: S.optional(__S(1776, __c111, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ImportWorkspaceImageRequest" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          LinkStatusFilter: S.optional(__S(1776, __c111, 0)),
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAccountLinksRequest" });
    case 1:
      return S.Array(__S(992, __c62, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          AccountLinks: S.optional(__S(225, __c14, 1)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListAccountLinksResult" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ MaxResults: S.optional(S.Number), NextToken: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListAccountModelsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ModelId: S.String, Name: S.optional(S.String), Status: S.String }),
      ).annotate({ identifier: "AccountModel" });
    case 2:
      return S.Array(__S(241, __c15, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Models: __S(242, __c15, 2), NextToken: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "ListAccountModelsResult" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Owner: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAgentEnforcedPoliciesRequest" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Id: S.String, Name: S.String, Owner: S.String })).annotate({
        identifier: "AgentEnforcedPolicyListSummary",
      });
    case 1:
      return S.Array(__S(272, __c17, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ PolicySummaries: __S(273, __c17, 1), NextToken: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "ListAgentEnforcedPoliciesResult" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ActivationStatus: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAgenticConnectorsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Name: S.String,
          Description: S.optional(S.String),
          ServerType: S.String,
          AuthType: S.String,
          ActivationStatus: S.String,
        }),
      ).annotate({ identifier: "AgenticConnectorSummary" });
    case 2:
      return S.Array(__S(289, __c18, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          AgenticConnectorSummaries: __S(290, __c18, 2),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListAgenticConnectorsResult" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ContextType: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAgenticContextsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Name: S.String,
          Description: S.optional(S.String),
          ContextType: S.String,
        }),
      ).annotate({ identifier: "AgenticContextSummary" });
    case 2:
      return S.Array(__S(305, __c19, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          AgenticContextSummaries: __S(306, __c19, 2),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListAgenticContextsResult" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ MaxResults: S.optional(S.Number), NextToken: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListAgenticPersonaConfigurationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Name: S.String,
          Description: S.optional(S.String),
          AgenticManagementMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "AgenticPersonaConfigurationSummary" });
    case 2:
      return S.Array(__S(321, __c20, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          AgenticPersonaConfigurationSummaries: __S(322, __c20, 2),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListAgenticPersonaConfigurationsResult" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ManagementCidrRangeConstraint: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAvailableManagementCidrRangesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ManagementCidrRanges: S.optional(__S(1056, __c66, 0)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListAvailableManagementCidrRangesResult" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ MaxResults: S.optional(S.Number), NextToken: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListSupportedModelsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ModelSummaries: __S(1425, __c89, 1), NextToken: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "ListSupportedModelsResult" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Owner: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListWorkspaceEnforcedPoliciesRequest" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SourceWorkspaceId: S.String, BundleId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "MigrateWorkspaceRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SourceWorkspaceId: S.optional(S.String),
          TargetWorkspaceId: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "MigrateWorkspaceResult" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DedicatedTenancySupport: S.optional(S.String),
          DedicatedTenancyManagementCidrRange: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyAccountRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Message: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "ModifyAccountResult",
      });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceId: S.String,
          CertificateBasedAuthProperties: S.optional(__S(2496, __c156, 0)),
          PropertiesToDelete: S.optional(__S(1776, __c111, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyCertificateBasedAuthPropertiesRequest" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceId: S.String, ClientProperties: __S(2288, __c143, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ModifyClientPropertiesRequest" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DirectoryId: S.String, EndpointEncryptionMode: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ModifyEndpointEncryptionModeRequest" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceId: S.String,
          SamlProperties: S.optional(__S(2512, __c157, 0)),
          PropertiesToDelete: S.optional(__S(1776, __c111, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifySamlPropertiesRequest" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceId: S.String, SelfservicePermissions: __S(2528, __c158, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ModifySelfservicePermissionsRequest" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceId: S.String,
          StreamingProperties: S.optional(__S(2548, __c159, 4)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyStreamingPropertiesRequest" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceId: S.String, WorkspaceAccessProperties: __S(2563, __c160, 3) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ModifyWorkspaceAccessPropertiesRequest" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceId: S.String, WorkspaceCreationProperties: __S(2576, __c161, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ModifyWorkspaceCreationPropertiesRequest" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceId: S.String,
          WorkspaceIamRoleArn: S.optional(S.String),
          PropertiesToDelete: S.optional(__S(1776, __c111, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyWorkspaceIamPropertiesRequest" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          WorkspaceId: S.String,
          WorkspaceProperties: S.optional(__S(1840, __c115, 0)),
          DataReplication: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyWorkspacePropertiesRequest" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkspaceId: S.String, WorkspaceState: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ModifyWorkspaceStateRequest" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RebootWorkspaceRequests: __S(625, __c39, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "RebootWorkspacesRequest" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          WorkspaceId: S.optional(S.String),
          ErrorCode: S.optional(S.String),
          ErrorMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "FailedWorkspaceChangeRequest" });
    case 1:
      return S.Array(__S(608, __c38, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ FailedRequests: S.optional(__S(609, __c38, 1)) }).pipe(ns),
      ).annotate({ identifier: "RebootWorkspacesResult" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ WorkspaceId: S.String })).annotate({
        identifier: "RebootRequest",
      });
    case 1:
      return S.Array(__S(624, __c39, 0));
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          WorkspaceId: S.String,
          SelectedSnapshotTimestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "RebuildRequest" });
    case 1:
      return S.Array(__S(640, __c40, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ RebuildWorkspaceRequests: __S(641, __c40, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "RebuildWorkspacesRequest" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DirectoryId: S.optional(S.String),
          SubnetIds: S.optional(__S(1056, __c66, 0)),
          EnableSelfService: S.optional(S.Boolean),
          Tenancy: S.optional(S.String),
          Tags: S.optional(__S(1473, __c92, 1)),
          WorkspaceDirectoryName: S.optional(S.String),
          WorkspaceDirectoryDescription: S.optional(S.String),
          UserIdentityType: S.optional(S.String),
          WorkspaceOsUserMode: S.optional(S.String),
          IdcInstanceArn: S.optional(S.String),
          MicrosoftEntraConfig: S.optional(__S(2592, __c162, 0)),
          WorkspaceType: S.optional(S.String),
          ActiveDirectoryConfig: S.optional(__S(2593, __c162, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RegisterWorkspaceDirectoryRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DirectoryId: S.optional(S.String), State: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "RegisterWorkspaceDirectoryResult" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ LinkId: S.String, ClientToken: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "RejectAccountLinkInvitationRequest" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          WorkspaceId: S.String,
          SelectedSnapshotTimestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RestoreWorkspaceRequest" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GroupId: S.String, UserRules: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "RevokeIpRulesRequest" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StartAgenticAccountSetupRequest" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ StartWorkspaceRequests: __S(753, __c47, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StartWorkspacesRequest" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ WorkspaceId: S.optional(S.String) })).annotate({
        identifier: "StartRequest",
      });
    case 1:
      return S.Array(__S(752, __c47, 0));
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PoolId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StartWorkspacesPoolRequest" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ StopWorkspaceRequests: __S(753, __c47, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StopWorkspacesRequest" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PoolId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StopWorkspacesPoolRequest" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TerminateWorkspaceRequests: __S(625, __c39, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TerminateWorkspacesRequest" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PoolId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TerminateWorkspacesPoolRequest" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SessionId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TerminateWorkspacesPoolSessionRequest" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AgenticConnectorId: S.String, ActivationStatus: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateAgenticConnectorActivationStatusRequest" });
    case 1:
      return S.suspend(() => S.Struct({ AgenticConnector: __S(1329, __c83, 1) }).pipe(ns)).annotate(
        { identifier: "UpdateAgenticConnectorActivationStatusResult" },
      );
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AddInId: S.String,
          ResourceId: S.String,
          Name: S.optional(S.String),
          URL: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateConnectClientAddInRequest" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AliasId: S.String, ConnectionAliasPermission: __S(2352, __c147, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateConnectionAliasPermissionRequest" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GroupId: S.String, UserRules: __S(1265, __c79, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateRulesOfIpGroupRequest" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ BundleId: S.optional(S.String), ImageId: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateWorkspaceBundleRequest" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ImageId: S.String, AllowCopyImage: S.Boolean, SharedAccountId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateWorkspaceImagePermissionRequest" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PoolId: S.String,
          Description: S.optional(S.String),
          BundleId: S.optional(S.String),
          DirectoryId: S.optional(S.String),
          Capacity: S.optional(__S(1872, __c117, 0)),
          ApplicationSettings: S.optional(__S(1873, __c117, 1)),
          TimeoutSettings: S.optional(__S(1904, __c119, 0)),
          RunningMode: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateWorkspacesPoolRequest" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ LinkId: S.String, ClientToken: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AcceptAccountLinkInvitationRequest" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AccountLinkId: S.optional(S.String),
          AccountLinkStatus: S.optional(S.String),
          SourceAccountId: S.optional(S.String),
          TargetAccountId: S.optional(S.String),
        }),
      ).annotate({ identifier: "AccountLink" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccountLink: S.optional(__S(992, __c62, 0)) }).pipe(ns),
      ).annotate({ identifier: "AcceptAccountLinkInvitationResult" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ModelIds: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AssociateAccountModelsRequest" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "AssociateAccountModelsResult",
      });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkspaceId: S.String, PolicyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AssociateAgentEnforcedPolicyRequest" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AliasId: S.String, ResourceId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AssociateConnectionAliasRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ConnectionIdentifier: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "AssociateConnectionAliasResult" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DirectoryId: S.String, GroupIds: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AssociateIpGroupsRequest" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkspaceId: S.String, AgenticConnectorIds: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AssociateWorkspaceAgenticConnectorsRequest" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkspaceId: S.String, AgenticContextIds: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AssociateWorkspaceAgenticContextsRequest" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkspaceId: S.String, ApplicationId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AssociateWorkspaceApplicationRequest" });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Association: S.optional(__S(1200, __c75, 0)) }).pipe(ns),
      ).annotate({ identifier: "AssociateWorkspaceApplicationResult" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ErrorCode: S.optional(S.String), ErrorMessage: S.optional(S.String) }),
      ).annotate({ identifier: "AssociationStateReason" });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AssociatedResourceId: S.optional(S.String),
          AssociatedResourceType: S.optional(S.String),
          Created: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastUpdatedTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          State: S.optional(S.String),
          StateReason: S.optional(__S(1184, __c74, 0)),
          WorkspaceId: S.optional(S.String),
        }),
      ).annotate({ identifier: "WorkspaceResourceAssociation" });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkspaceId: S.String, PolicyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AssociateWorkspaceEnforcedPolicyRequest" });
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkspaceId: S.String, ModelIds: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AssociateWorkspaceModelsRequest" });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GroupId: S.String, UserRules: __S(1265, __c79, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AuthorizeIpRulesRequest" });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ipRule: S.optional(S.String), ruleDesc: S.optional(S.String) }),
      ).annotate({ identifier: "IpRuleItem" });
    case 1:
      return S.Array(__S(1264, __c79, 0));
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PolicyIds: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "BatchGetAgentEnforcedPolicyRequest" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Name: S.String,
          PolicyBody: SensitiveString,
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          Owner: S.String,
        }),
      ).annotate({ identifier: "AgentEnforcedPolicy" });
    case 1:
      return S.Array(__S(1296, __c81, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ PolicyId: S.String, ErrorCode: S.String, Message: S.String }),
      ).annotate({ identifier: "AgentEnforcedPolicyError" });
    case 3:
      return S.Array(__S(1298, __c81, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ Policies: __S(1297, __c81, 1), Errors: __S(1299, __c81, 3) }).pipe(ns),
      ).annotate({ identifier: "BatchGetAgentEnforcedPolicyResult" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AgenticConnectorIds: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "BatchGetAgenticConnectorRequest" });
    case 1:
      return S.Array(__S(1329, __c83, 1));
    case 2:
      return S.suspend(() =>
        S.Struct({ AgenticConnectorId: S.String, ErrorCode: S.String, Message: S.String }),
      ).annotate({ identifier: "AgenticConnectorError" });
    case 3:
      return S.Array(__S(1314, __c82, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ Connectors: __S(1313, __c82, 1), Errors: __S(1315, __c82, 3) }).pipe(ns),
      ).annotate({ identifier: "BatchGetAgenticConnectorResult" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientId: S.optional(S.String),
          ClientSecretArn: S.optional(S.String),
          Scopes: S.optional(__S(1056, __c66, 0)),
          AuthorizationUrl: S.optional(S.String),
          TokenUrl: S.optional(S.String),
        }),
      ).annotate({ identifier: "AgenticConnectorOAuthConfig" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Name: S.String,
          Description: S.optional(S.String),
          ServerType: S.String,
          Url: S.optional(S.String),
          Command: S.optional(S.String),
          Args: S.optional(__S(1056, __c66, 0)),
          AuthType: S.String,
          OAuthConfig: S.optional(__S(1328, __c83, 0)),
          ApiKeySecretArn: S.optional(S.String),
          AllowedTools: S.optional(__S(1056, __c66, 0)),
          BlockedTools: S.optional(__S(1056, __c66, 0)),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ActivationStatus: S.String,
        }),
      ).annotate({ identifier: "AgenticConnector" });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AgenticContextIds: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "BatchGetAgenticContextMetadataRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Name: S.String,
          Description: S.optional(S.String),
          ContextType: S.String,
          TargetFilePath: S.String,
          ContextBodySizeBytes: S.optional(S.Number),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "AgenticContextMetadata" });
    case 2:
      return S.Array(__S(1345, __c84, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ AgenticContextId: S.String, ErrorCode: S.String, Message: S.String }),
      ).annotate({ identifier: "AgenticContextError" });
    case 4:
      return S.Array(__S(1347, __c84, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ AgenticContextMetadata: __S(1346, __c84, 2), Errors: __S(1348, __c84, 4) }).pipe(
          ns,
        ),
      ).annotate({ identifier: "BatchGetAgenticContextMetadataResult" });
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AgenticPersonaConfigurationIds: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "BatchGetAgenticPersonaConfigurationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Name: S.String,
          Description: S.optional(S.String),
          AgentRuntimeId: S.String,
          ModelIds: __S(1056, __c66, 0),
          AgenticConnectorIds: S.optional(__S(1056, __c66, 0)),
          AgenticContextIds: S.optional(__S(1056, __c66, 0)),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          WorkspaceEnforcedPolicyId: S.optional(S.String),
          AgentEnforcedPolicyId: S.optional(S.String),
          AgenticManagementMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "AgenticPersonaConfiguration" });
    case 2:
      return S.Array(__S(1361, __c85, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          AgenticPersonaConfigurationId: S.String,
          ErrorCode: S.String,
          Message: S.String,
        }),
      ).annotate({ identifier: "AgenticPersonaConfigurationError" });
    case 4:
      return S.Array(__S(1363, __c85, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          AgenticPersonaConfigurations: __S(1362, __c85, 2),
          Errors: __S(1364, __c85, 4),
        }).pipe(ns),
      ).annotate({ identifier: "BatchGetAgenticPersonaConfigurationResult" });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AgentRuntimeIds: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "BatchGetAgentRuntimeRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ AgentRuntimeId: S.String, ErrorCode: S.String, Message: S.String }),
      ).annotate({ identifier: "AgentRuntimeError" });
    case 2:
      return S.Array(__S(1377, __c86, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ AgentRuntimes: __S(1393, __c87, 1), Errors: __S(1378, __c86, 2) }).pipe(ns),
      ).annotate({ identifier: "BatchGetAgentRuntimeResult" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Id: S.String, Name: S.String })).annotate({
        identifier: "AgentRuntime",
      });
    case 1:
      return S.Array(__S(1392, __c87, 0));
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ModelIds: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "BatchGetModelRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ModelId: S.String, ErrorCode: S.String, Message: S.String }),
      ).annotate({ identifier: "ModelError" });
    case 2:
      return S.Array(__S(1409, __c88, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Models: __S(1425, __c89, 1), Errors: __S(1410, __c88, 2) }).pipe(ns),
      ).annotate({ identifier: "BatchGetModelResult" });
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ ModelId: S.String, Name: S.String })).annotate({
        identifier: "Model",
      });
    case 1:
      return S.Array(__S(1424, __c89, 0));
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PolicyIds: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "BatchGetWorkspaceEnforcedPolicyRequest" });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Description: S.optional(S.String),
          SourceImageId: S.String,
          SourceRegion: S.String,
          Tags: S.optional(__S(1473, __c92, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CopyWorkspaceImageRequest" });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Key: S.String, Value: S.optional(S.String) })).annotate({
        identifier: "Tag",
      });
    case 1:
      return S.Array(__S(1472, __c92, 0));
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ ImageId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "CopyWorkspaceImageResult",
      });
  }
}
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TargetAccountId: S.String, ClientToken: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateAccountLinkInvitationRequest" });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          Name: S.String,
          PolicyBody: SensitiveString,
          Tags: S.optional(__S(1473, __c92, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateAgentEnforcedPolicyRequest" });
  }
}
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Name: S.String,
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          Owner: S.String,
        }),
      ).annotate({ identifier: "AgentEnforcedPolicySummary" });
    case 1:
      return S.suspend(() => S.Struct({ PolicySummary: __S(1536, __c96, 0) }).pipe(ns)).annotate({
        identifier: "CreateAgentEnforcedPolicyResult",
      });
  }
}
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          Name: S.String,
          Description: S.optional(S.String),
          ContextType: S.String,
          TargetFilePath: S.String,
          ContextBody: S.optional(SensitiveString),
          Tags: S.optional(__S(1473, __c92, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateAgenticContextRequest" });
    case 1:
      return S.suspend(() => S.Struct({ AgenticContextId: S.String }).pipe(ns)).annotate({
        identifier: "CreateAgenticContextResult",
      });
  }
}
function __c98(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          Name: S.String,
          Description: S.optional(S.String),
          ModelIds: __S(1056, __c66, 0),
          AgenticConnectorIds: S.optional(__S(1056, __c66, 0)),
          AgenticContextIds: S.optional(__S(1056, __c66, 0)),
          WorkspaceEnforcedPolicyId: S.optional(S.String),
          AgentEnforcedPolicyId: S.optional(S.String),
          AgenticManagementMode: S.optional(S.String),
          Tags: S.optional(__S(1473, __c92, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateAgenticPersonaConfigurationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ AgenticPersonaConfigurationId: S.String }).pipe(ns),
      ).annotate({ identifier: "CreateAgenticPersonaConfigurationResult" });
  }
}
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceId: S.String, Name: S.String, URL: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateConnectClientAddInRequest" });
    case 1:
      return S.suspend(() => S.Struct({ AddInId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "CreateConnectClientAddInResult",
      });
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ConnectionString: S.String, Tags: S.optional(__S(1473, __c92, 1)) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateConnectionAliasRequest" });
    case 1:
      return S.suspend(() => S.Struct({ AliasId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "CreateConnectionAliasResult",
      });
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GroupName: S.String,
          GroupDesc: S.optional(S.String),
          UserRules: S.optional(__S(1265, __c79, 1)),
          Tags: S.optional(__S(1473, __c92, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateIpGroupRequest" });
    case 1:
      return S.suspend(() => S.Struct({ GroupId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "CreateIpGroupResult",
      });
  }
}
function __c102(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PrimaryWorkspaceId: S.String,
          VolumeEncryptionKey: S.optional(S.String),
          DirectoryId: S.String,
          Tags: S.optional(__S(1473, __c92, 1)),
          DataReplication: S.optional(S.String),
        }),
      ).annotate({ identifier: "StandbyWorkspace" });
    case 1:
      return S.Array(__S(1632, __c102, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ PrimaryRegion: S.String, StandbyWorkspaces: __S(1633, __c102, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateStandbyWorkspacesRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          StandbyWorkspaceRequest: S.optional(__S(1632, __c102, 0)),
          ErrorCode: S.optional(S.String),
          ErrorMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "FailedCreateStandbyWorkspacesRequest" });
    case 4:
      return S.Array(__S(1635, __c102, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          UserName: S.optional(S.String),
          DirectoryId: S.optional(S.String),
          State: S.optional(S.String),
          WorkspaceId: S.optional(S.String),
        }),
      ).annotate({ identifier: "PendingCreateStandbyWorkspacesRequest" });
    case 6:
      return S.Array(__S(1637, __c102, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          FailedStandbyRequests: S.optional(__S(1636, __c102, 4)),
          PendingStandbyRequests: S.optional(__S(1638, __c102, 6)),
        }).pipe(ns),
      ).annotate({ identifier: "CreateStandbyWorkspacesResult" });
  }
}
function __c103(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceId: S.String, Tags: __S(1473, __c92, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateTagsRequest" });
  }
}
function __c104(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Description: S.String,
          SourceImageId: S.String,
          Tags: S.optional(__S(1473, __c92, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateUpdatedWorkspaceImageRequest" });
  }
}
function __c105(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          BundleName: S.String,
          BundleDescription: S.String,
          ImageId: S.String,
          ComputeType: __S(1696, __c106, 0),
          UserStorage: __S(1697, __c106, 1),
          RootStorage: S.optional(__S(1697, __c106, 1)),
          Tags: S.optional(__S(1473, __c92, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateWorkspaceBundleRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ WorkspaceBundle: S.optional(__S(1698, __c106, 2)) }).pipe(ns),
      ).annotate({ identifier: "CreateWorkspaceBundleResult" });
  }
}
function __c106(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Name: S.optional(S.String) })).annotate({
        identifier: "ComputeType",
      });
    case 1:
      return S.suspend(() => S.Struct({ Capacity: S.String })).annotate({
        identifier: "UserStorage",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          BundleId: S.optional(S.String),
          Name: S.optional(S.String),
          Owner: S.optional(S.String),
          Description: S.optional(S.String),
          ImageId: S.optional(S.String),
          RootStorage: S.optional(__S(1697, __c106, 1)),
          UserStorage: S.optional(__S(1697, __c106, 1)),
          ComputeType: S.optional(__S(1696, __c106, 0)),
          LastUpdatedTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CreationTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          State: S.optional(S.String),
          BundleType: S.optional(S.String),
        }),
      ).annotate({ identifier: "WorkspaceBundle" });
  }
}
function __c107(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          Name: S.String,
          PolicyBody: SensitiveString,
          Tags: S.optional(__S(1473, __c92, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateWorkspaceEnforcedPolicyRequest" });
  }
}
function __c108(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Description: S.String,
          WorkspaceId: S.String,
          Tags: S.optional(__S(1473, __c92, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateWorkspaceImageRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ImageId: S.optional(S.String),
          Name: S.optional(S.String),
          Description: S.optional(S.String),
          OperatingSystem: S.optional(__S(1744, __c109, 0)),
          State: S.optional(S.String),
          RequiredTenancy: S.optional(S.String),
          Created: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          OwnerAccountId: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "CreateWorkspaceImageResult" });
  }
}
function __c109(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Type: S.optional(S.String) })).annotate({
        identifier: "OperatingSystem",
      });
  }
}
function __c110(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DirectoryId: S.String,
          UserName: S.String,
          BundleId: S.String,
          VolumeEncryptionKey: S.optional(S.String),
          UserVolumeEncryptionEnabled: S.optional(S.Boolean),
          RootVolumeEncryptionEnabled: S.optional(S.Boolean),
          WorkspaceProperties: S.optional(__S(1840, __c115, 0)),
          Tags: S.optional(__S(1473, __c92, 1)),
          WorkspaceName: S.optional(S.String),
          Ipv6Address: S.optional(S.String),
          AgenticPersonaConfigurationId: S.optional(S.String),
          IamProperties: S.optional(__S(1792, __c112, 0)),
        }),
      ).annotate({ identifier: "WorkspaceRequest" });
    case 1:
      return S.Array(__S(1760, __c110, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ Workspaces: __S(1761, __c110, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateWorkspacesRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          WorkspaceRequest: S.optional(__S(1760, __c110, 0)),
          ErrorCode: S.optional(S.String),
          ErrorMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "FailedCreateWorkspaceRequest" });
    case 4:
      return S.Array(__S(1763, __c110, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          FailedRequests: S.optional(__S(1764, __c110, 4)),
          PendingRequests: S.optional(__S(1832, __c114, 8)),
        }).pipe(ns),
      ).annotate({ identifier: "CreateWorkspacesResult" });
  }
}
function __c111(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c112(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ WorkspaceIamRoleArn: S.optional(S.String) })).annotate({
        identifier: "IamProperties",
      });
  }
}
function __c113(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Mode: S.String, PreferredProtocol: S.optional(S.String) }),
      ).annotate({ identifier: "GlobalAcceleratorForWorkSpace" });
  }
}
function __c114(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Resource: S.optional(S.String), State: S.optional(S.String) }),
      ).annotate({ identifier: "ModificationState" });
    case 1:
      return S.Array(__S(1824, __c114, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          WorkspaceId: S.optional(S.String),
          Region: S.optional(S.String),
          State: S.optional(S.String),
          Type: S.optional(S.String),
        }),
      ).annotate({ identifier: "RelatedWorkspaceProperties" });
    case 3:
      return S.Array(__S(1826, __c114, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          DataReplication: S.optional(S.String),
          RecoverySnapshotTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "DataReplicationSettings" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          StandbyWorkspaceId: S.optional(S.String),
          DataReplication: S.optional(S.String),
          RecoverySnapshotTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "StandbyWorkspacesProperties" });
    case 6:
      return S.Array(__S(1829, __c114, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          WorkspaceId: S.optional(S.String),
          DirectoryId: S.optional(S.String),
          UserName: S.optional(S.String),
          IpAddress: S.optional(S.String),
          Ipv6Address: S.optional(S.String),
          State: S.optional(S.String),
          BundleId: S.optional(S.String),
          SubnetId: S.optional(S.String),
          ErrorMessage: S.optional(S.String),
          ErrorCode: S.optional(S.String),
          ComputerName: S.optional(S.String),
          VolumeEncryptionKey: S.optional(S.String),
          UserVolumeEncryptionEnabled: S.optional(S.Boolean),
          RootVolumeEncryptionEnabled: S.optional(S.Boolean),
          WorkspaceName: S.optional(S.String),
          IamProperties: S.optional(__S(1792, __c112, 0)),
          WorkspaceProperties: S.optional(__S(1840, __c115, 0)),
          ModificationStates: S.optional(__S(1825, __c114, 1)),
          RelatedWorkspaces: S.optional(__S(1827, __c114, 3)),
          DataReplicationSettings: S.optional(__S(1828, __c114, 4)),
          StandbyWorkspacesProperties: S.optional(__S(1830, __c114, 6)),
          WorkspaceCategory: S.optional(S.String),
        }),
      ).annotate({ identifier: "Workspace" });
    case 8:
      return S.Array(__S(1831, __c114, 7));
  }
}
function __c115(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RunningMode: S.optional(S.String),
          RunningModeAutoStopTimeoutInMinutes: S.optional(S.Number),
          RootVolumeSizeGib: S.optional(S.Number),
          UserVolumeSizeGib: S.optional(S.Number),
          ComputeTypeName: S.optional(S.String),
          Protocols: S.optional(__S(1776, __c111, 0)),
          OperatingSystemName: S.optional(S.String),
          GlobalAccelerator: S.optional(__S(1808, __c113, 0)),
          NestedVirtualizationEnabled: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "WorkspaceProperties" });
  }
}
function __c116(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PoolName: S.String,
          Description: S.String,
          BundleId: S.String,
          DirectoryId: S.String,
          Capacity: __S(1872, __c117, 0),
          Tags: S.optional(__S(1473, __c92, 1)),
          ApplicationSettings: S.optional(__S(1873, __c117, 1)),
          TimeoutSettings: S.optional(__S(1904, __c119, 0)),
          RunningMode: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateWorkspacesPoolRequest" });
  }
}
function __c117(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ DesiredUserSessions: S.Number })).annotate({
        identifier: "Capacity",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({ Status: S.String, SettingsGroup: S.optional(S.String) }),
      ).annotate({ identifier: "ApplicationSettingsRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({ WorkspacesPool: S.optional(__S(1907, __c119, 3)) }).pipe(ns),
      ).annotate({ identifier: "CreateWorkspacesPoolResult" });
  }
}
function __c118(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(1184, __c74, 0));
  }
}
function __c119(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DisconnectTimeoutInSeconds: S.optional(S.Number),
          IdleDisconnectTimeoutInSeconds: S.optional(S.Number),
          MaxUserDurationInSeconds: S.optional(S.Number),
        }),
      ).annotate({ identifier: "TimeoutSettings" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AvailableUserSessions: S.Number,
          DesiredUserSessions: S.Number,
          ActualUserSessions: S.Number,
          ActiveUserSessions: S.Number,
        }),
      ).annotate({ identifier: "CapacityStatus" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          Status: S.String,
          SettingsGroup: S.optional(S.String),
          S3BucketName: S.optional(S.String),
        }),
      ).annotate({ identifier: "ApplicationSettingsResponse" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          PoolId: S.String,
          PoolArn: S.String,
          CapacityStatus: __S(1905, __c119, 1),
          PoolName: S.String,
          Description: S.optional(S.String),
          State: S.String,
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          BundleId: S.String,
          DirectoryId: S.String,
          Errors: S.optional(__S(1888, __c118, 0)),
          ApplicationSettings: S.optional(__S(1906, __c119, 2)),
          TimeoutSettings: S.optional(__S(1904, __c119, 0)),
          RunningMode: S.String,
        }),
      ).annotate({ identifier: "WorkspacesPool" });
  }
}
function __c120(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ LinkId: S.String, ClientToken: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteAccountLinkInvitationRequest" });
  }
}
function __c121(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PolicyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteAgentEnforcedPolicyRequest" });
  }
}
function __c122(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AgenticContextId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteAgenticContextRequest" });
  }
}
function __c123(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AgenticPersonaConfigurationId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteAgenticPersonaConfigurationRequest" });
  }
}
function __c124(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceId: S.String, Platforms: __S(1776, __c111, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteClientBrandingRequest" });
  }
}
function __c125(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AddInId: S.String, ResourceId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteConnectClientAddInRequest" });
  }
}
function __c126(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AliasId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteConnectionAliasRequest" });
  }
}
function __c127(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GroupId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteIpGroupRequest" });
  }
}
function __c128(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceId: S.String, TagKeys: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteTagsRequest" });
  }
}
function __c129(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ BundleId: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteWorkspaceBundleRequest" });
  }
}
function __c130(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PolicyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteWorkspaceEnforcedPolicyRequest" });
  }
}
function __c131(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ImageId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteWorkspaceImageRequest" });
  }
}
function __c132(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkspaceId: S.String, Force: S.optional(S.Boolean) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeployWorkspaceApplicationsRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Associations: S.optional(__S(2128, __c133, 0)) })).annotate(
        { identifier: "WorkSpaceApplicationDeployment" },
      );
    case 2:
      return S.suspend(() =>
        S.Struct({ Deployment: S.optional(__S(2113, __c132, 1)) }).pipe(ns),
      ).annotate({ identifier: "DeployWorkspaceApplicationsResult" });
  }
}
function __c133(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(1200, __c75, 0));
  }
}
function __c134(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DirectoryId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeregisterWorkspaceDirectoryRequest" });
  }
}
function __c135(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeAccountRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DedicatedTenancySupport: S.optional(S.String),
          DedicatedTenancyManagementCidrRange: S.optional(S.String),
          DedicatedTenancyAccountType: S.optional(S.String),
          Message: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeAccountResult" });
  }
}
function __c136(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeAccountModificationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ModificationState: S.optional(S.String),
          DedicatedTenancySupport: S.optional(S.String),
          DedicatedTenancyManagementCidrRange: S.optional(S.String),
          StartTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ErrorCode: S.optional(S.String),
          ErrorMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "AccountModification" });
    case 2:
      return S.Array(__S(2177, __c136, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          AccountModifications: S.optional(__S(2178, __c136, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeAccountModificationsResult" });
  }
}
function __c137(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          ApplicationId: S.String,
          AssociatedResourceTypes: __S(1776, __c111, 0),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeApplicationAssociationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ApplicationId: S.optional(S.String),
          AssociatedResourceId: S.optional(S.String),
          AssociatedResourceType: S.optional(S.String),
          Created: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastUpdatedTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          State: S.optional(S.String),
          StateReason: S.optional(__S(1184, __c74, 0)),
        }),
      ).annotate({ identifier: "ApplicationResourceAssociation" });
    case 2:
      return S.Array(__S(2193, __c137, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Associations: S.optional(__S(2194, __c137, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeApplicationAssociationsResult" });
  }
}
function __c138(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ApplicationIds: S.optional(__S(1056, __c66, 0)),
          ComputeTypeNames: S.optional(__S(1776, __c111, 0)),
          LicenseType: S.optional(S.String),
          OperatingSystemNames: S.optional(__S(1776, __c111, 0)),
          Owner: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeApplicationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ApplicationId: S.optional(S.String),
          Created: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Description: S.optional(S.String),
          LicenseType: S.optional(S.String),
          Name: S.optional(S.String),
          Owner: S.optional(S.String),
          State: S.optional(S.String),
          SupportedComputeTypeNames: S.optional(__S(1776, __c111, 0)),
          SupportedOperatingSystemNames: S.optional(__S(1776, __c111, 0)),
        }),
      ).annotate({ identifier: "WorkSpaceApplication" });
    case 2:
      return S.Array(__S(2209, __c138, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Applications: S.optional(__S(2210, __c138, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeApplicationsResult" });
  }
}
function __c139(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ BundleId: S.String, AssociatedResourceTypes: __S(1776, __c111, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeBundleAssociationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AssociatedResourceId: S.optional(S.String),
          AssociatedResourceType: S.optional(S.String),
          BundleId: S.optional(S.String),
          Created: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastUpdatedTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          State: S.optional(S.String),
          StateReason: S.optional(__S(1184, __c74, 0)),
        }),
      ).annotate({ identifier: "BundleResourceAssociation" });
    case 2:
      return S.Array(__S(2225, __c139, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Associations: S.optional(__S(2226, __c139, 2)) }).pipe(ns),
      ).annotate({ identifier: "DescribeBundleAssociationsResult" });
  }
}
function __c140(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeClientBrandingRequest" });
  }
}
function __c141(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
    case 1:
      return S.suspend(() =>
        S.Struct({
          LogoUrl: S.optional(S.String),
          SupportEmail: S.optional(S.String),
          SupportLink: S.optional(S.String),
          ForgotPasswordLink: S.optional(S.String),
          LoginMessage: S.optional(__S(2256, __c141, 0)),
        }),
      ).annotate({ identifier: "DefaultClientBrandingAttributes" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          LogoUrl: S.optional(S.String),
          Logo2xUrl: S.optional(S.String),
          Logo3xUrl: S.optional(S.String),
          SupportEmail: S.optional(S.String),
          SupportLink: S.optional(S.String),
          ForgotPasswordLink: S.optional(S.String),
          LoginMessage: S.optional(__S(2256, __c141, 0)),
        }),
      ).annotate({ identifier: "IosClientBrandingAttributes" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          DeviceTypeWindows: S.optional(__S(2257, __c141, 1)),
          DeviceTypeOsx: S.optional(__S(2257, __c141, 1)),
          DeviceTypeAndroid: S.optional(__S(2257, __c141, 1)),
          DeviceTypeIos: S.optional(__S(2258, __c141, 2)),
          DeviceTypeLinux: S.optional(__S(2257, __c141, 1)),
          DeviceTypeWeb: S.optional(__S(2257, __c141, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeClientBrandingResult" });
  }
}
function __c142(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceIds: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeClientPropertiesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ResourceId: S.optional(S.String),
          ClientProperties: S.optional(__S(2288, __c143, 0)),
        }),
      ).annotate({ identifier: "ClientPropertiesResult" });
    case 2:
      return S.Array(__S(2273, __c142, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ ClientPropertiesList: S.optional(__S(2274, __c142, 2)) }).pipe(ns),
      ).annotate({ identifier: "DescribeClientPropertiesResult" });
  }
}
function __c143(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ReconnectEnabled: S.optional(S.String),
          LogUploadEnabled: S.optional(S.String),
          ClientExperiencePolicy: S.optional(S.String),
        }),
      ).annotate({ identifier: "ClientProperties" });
  }
}
function __c144(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceId: S.String,
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeConnectClientAddInsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AddInId: S.optional(S.String),
          ResourceId: S.optional(S.String),
          Name: S.optional(S.String),
          URL: S.optional(S.String),
        }),
      ).annotate({ identifier: "ConnectClientAddIn" });
    case 2:
      return S.Array(__S(2305, __c144, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          AddIns: S.optional(__S(2306, __c144, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeConnectClientAddInsResult" });
  }
}
function __c145(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AliasIds: S.optional(__S(1056, __c66, 0)),
          ResourceId: S.optional(S.String),
          Limit: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeConnectionAliasesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AssociationStatus: S.optional(S.String),
          AssociatedAccountId: S.optional(S.String),
          ResourceId: S.optional(S.String),
          ConnectionIdentifier: S.optional(S.String),
        }),
      ).annotate({ identifier: "ConnectionAliasAssociation" });
    case 2:
      return S.Array(__S(2321, __c145, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          ConnectionString: S.optional(S.String),
          AliasId: S.optional(S.String),
          State: S.optional(S.String),
          OwnerAccountId: S.optional(S.String),
          Associations: S.optional(__S(2322, __c145, 2)),
        }),
      ).annotate({ identifier: "ConnectionAlias" });
    case 4:
      return S.Array(__S(2323, __c145, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          ConnectionAliases: S.optional(__S(2324, __c145, 4)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeConnectionAliasesResult" });
  }
}
function __c146(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AliasId: S.String,
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeConnectionAliasPermissionsRequest" });
    case 1:
      return S.Array(__S(2352, __c147, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          AliasId: S.optional(S.String),
          ConnectionAliasPermissions: S.optional(__S(2337, __c146, 1)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeConnectionAliasPermissionsResult" });
  }
}
function __c147(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SharedAccountId: S.String, AllowAssociation: S.Boolean }),
      ).annotate({ identifier: "ConnectionAliasPermission" });
  }
}
function __c148(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ImageId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeCustomWorkspaceImageImportRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ErrorCode: S.optional(S.String), ErrorMessage: S.optional(S.String) }),
      ).annotate({ identifier: "CustomWorkspaceImageImportErrorDetails" });
    case 2:
      return S.Array(__S(2369, __c148, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          ImageId: S.optional(S.String),
          InfrastructureConfigurationArn: S.optional(S.String),
          State: S.optional(S.String),
          StateMessage: S.optional(S.String),
          ProgressPercentage: S.optional(S.Number),
          Created: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastUpdatedTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ImageSource: S.optional(__S(2384, __c149, 0)),
          ImageBuilderInstanceId: S.optional(S.String),
          ErrorDetails: S.optional(__S(2370, __c148, 2)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeCustomWorkspaceImageImportResult" });
  }
}
function __c149(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ Ec2ImportTaskId: S.String }),
        /*@__PURE__*/ S.Struct({ ImageBuildVersionArn: S.String }),
        /*@__PURE__*/ S.Struct({ Ec2ImageId: S.String }),
      ]);
  }
}
function __c150(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ImageId: S.String, AssociatedResourceTypes: __S(1776, __c111, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeImageAssociationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AssociatedResourceId: S.optional(S.String),
          AssociatedResourceType: S.optional(S.String),
          Created: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastUpdatedTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ImageId: S.optional(S.String),
          State: S.optional(S.String),
          StateReason: S.optional(__S(1184, __c74, 0)),
        }),
      ).annotate({ identifier: "ImageResourceAssociation" });
    case 2:
      return S.Array(__S(2401, __c150, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Associations: S.optional(__S(2402, __c150, 2)) }).pipe(ns),
      ).annotate({ identifier: "DescribeImageAssociationsResult" });
  }
}
function __c151(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GroupIds: S.optional(__S(1056, __c66, 0)),
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeIpGroupsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          groupId: S.optional(S.String),
          groupName: S.optional(S.String),
          groupDesc: S.optional(S.String),
          userRules: S.optional(__S(1265, __c79, 1)),
        }),
      ).annotate({ identifier: "WorkspacesIpGroup" });
    case 2:
      return S.Array(__S(2417, __c151, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Result: S.optional(__S(2418, __c151, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeIpGroupsResult" });
  }
}
function __c152(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ TagList: S.optional(__S(1473, __c92, 1)) }).pipe(ns),
      ).annotate({ identifier: "DescribeTagsResult" });
  }
}
function __c153(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkspaceId: S.String, AssociatedResourceTypes: __S(1776, __c111, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeWorkspaceAssociationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Associations: S.optional(__S(2128, __c133, 0)) }).pipe(ns),
      ).annotate({ identifier: "DescribeWorkspaceAssociationsResult" });
  }
}
function __c154(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          BundleIds: S.optional(__S(1056, __c66, 0)),
          Owner: S.optional(S.String),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeWorkspaceBundlesRequest" });
    case 1:
      return S.Array(__S(1698, __c106, 2));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Bundles: S.optional(__S(2465, __c154, 1)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeWorkspaceBundlesResult" });
  }
}
function __c155(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Name: S.String, Values: __S(1056, __c66, 0) })).annotate({
        identifier: "DescribeWorkspaceDirectoriesFilter",
      });
    case 1:
      return S.Array(__S(2480, __c155, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          DirectoryIds: S.optional(__S(1056, __c66, 0)),
          WorkspaceDirectoryNames: S.optional(__S(1056, __c66, 0)),
          Limit: S.optional(S.Number),
          NextToken: S.optional(S.String),
          Filters: S.optional(__S(2481, __c155, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeWorkspaceDirectoriesRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({ InstanceArn: S.optional(S.String), ApplicationArn: S.optional(S.String) }),
      ).annotate({ identifier: "IDCConfig" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          DirectoryId: S.optional(S.String),
          Alias: S.optional(S.String),
          DirectoryName: S.optional(S.String),
          RegistrationCode: S.optional(S.String),
          SubnetIds: S.optional(__S(1056, __c66, 0)),
          DnsIpAddresses: S.optional(__S(1056, __c66, 0)),
          DnsIpv6Addresses: S.optional(__S(1056, __c66, 0)),
          CustomerUserName: S.optional(S.String),
          IamRoleId: S.optional(S.String),
          DirectoryType: S.optional(S.String),
          WorkspaceSecurityGroupId: S.optional(S.String),
          State: S.optional(S.String),
          WorkspaceCreationProperties: S.optional(__S(2576, __c161, 0)),
          ipGroupIds: S.optional(__S(1056, __c66, 0)),
          WorkspaceAccessProperties: S.optional(__S(2563, __c160, 3)),
          Tenancy: S.optional(S.String),
          SelfservicePermissions: S.optional(__S(2528, __c158, 0)),
          SamlProperties: S.optional(__S(2512, __c157, 0)),
          CertificateBasedAuthProperties: S.optional(__S(2496, __c156, 0)),
          EndpointEncryptionMode: S.optional(S.String),
          MicrosoftEntraConfig: S.optional(__S(2592, __c162, 0)),
          WorkspaceDirectoryName: S.optional(S.String),
          WorkspaceDirectoryDescription: S.optional(S.String),
          UserIdentityType: S.optional(S.String),
          WorkspaceType: S.optional(S.String),
          IDCConfig: S.optional(__S(2483, __c155, 3)),
          ActiveDirectoryConfig: S.optional(__S(2593, __c162, 1)),
          StreamingProperties: S.optional(__S(2548, __c159, 4)),
          WorkspaceOsUserMode: S.optional(S.String),
          IamProperties: S.optional(__S(1792, __c112, 0)),
          ErrorMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "WorkspaceDirectory" });
    case 5:
      return S.Array(__S(2484, __c155, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          Directories: S.optional(__S(2485, __c155, 5)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeWorkspaceDirectoriesResult" });
  }
}
function __c156(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Status: S.optional(S.String), CertificateAuthorityArn: S.optional(S.String) }),
      ).annotate({ identifier: "CertificateBasedAuthProperties" });
  }
}
function __c157(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Status: S.optional(S.String),
          UserAccessUrl: S.optional(S.String),
          RelayStateParameterName: S.optional(S.String),
        }),
      ).annotate({ identifier: "SamlProperties" });
  }
}
function __c158(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RestartWorkspace: S.optional(S.String),
          IncreaseVolumeSize: S.optional(S.String),
          ChangeComputeType: S.optional(S.String),
          SwitchRunningMode: S.optional(S.String),
          RebuildWorkspace: S.optional(S.String),
          NestedVirtualization: S.optional(S.String),
          EnableEndUserAdvisor: S.optional(S.String),
        }),
      ).annotate({ identifier: "SelfservicePermissions" });
  }
}
function __c159(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Action: S.String, Permission: S.String, MaximumLength: S.optional(S.Number) }),
      ).annotate({ identifier: "UserSetting" });
    case 1:
      return S.Array(__S(2544, __c159, 0));
    case 2:
      return S.suspend(() => S.Struct({ ConnectorType: S.String, Status: S.String })).annotate({
        identifier: "StorageConnector",
      });
    case 3:
      return S.Array(__S(2546, __c159, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          StreamingExperiencePreferredProtocol: S.optional(S.String),
          UserSettings: S.optional(__S(2545, __c159, 1)),
          StorageConnectors: S.optional(__S(2547, __c159, 3)),
          GlobalAccelerator: S.optional(__S(1808, __c113, 0)),
        }),
      ).annotate({ identifier: "StreamingProperties" });
  }
}
function __c160(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccessEndpointType: S.optional(S.String), VpcEndpointId: S.optional(S.String) }),
      ).annotate({ identifier: "AccessEndpoint" });
    case 1:
      return S.Array(__S(2560, __c160, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          AccessEndpoints: __S(2561, __c160, 1),
          InternetFallbackProtocols: S.optional(__S(1776, __c111, 0)),
        }),
      ).annotate({ identifier: "AccessEndpointConfig" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          DeviceTypeWindows: S.optional(S.String),
          DeviceTypeOsx: S.optional(S.String),
          DeviceTypeWeb: S.optional(S.String),
          DeviceTypeIos: S.optional(S.String),
          DeviceTypeAndroid: S.optional(S.String),
          DeviceTypeChromeOs: S.optional(S.String),
          DeviceTypeZeroClient: S.optional(S.String),
          DeviceTypeLinux: S.optional(S.String),
          DeviceTypeWorkSpacesThinClient: S.optional(S.String),
          AccessEndpointConfig: S.optional(__S(2562, __c160, 2)),
        }),
      ).annotate({ identifier: "WorkspaceAccessProperties" });
  }
}
function __c161(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          EnableInternetAccess: S.optional(S.Boolean),
          DefaultOu: S.optional(S.String),
          CustomSecurityGroupId: S.optional(S.String),
          UserEnabledAsLocalAdministrator: S.optional(S.Boolean),
          EnableMaintenanceMode: S.optional(S.Boolean),
          InstanceIamRoleArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "DefaultWorkspaceCreationProperties" });
  }
}
function __c162(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TenantId: S.optional(S.String),
          ApplicationConfigSecretArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "MicrosoftEntraConfig" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DomainName: S.String, ServiceAccountSecretArn: S.String }),
      ).annotate({ identifier: "ActiveDirectoryConfig" });
  }
}
function __c163(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ImageId: S.String,
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeWorkspaceImagePermissionsRequest" });
    case 1:
      return S.suspend(() => S.Struct({ SharedAccountId: S.optional(S.String) })).annotate({
        identifier: "ImagePermission",
      });
    case 2:
      return S.Array(__S(2609, __c163, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          ImageId: S.optional(S.String),
          ImagePermissions: S.optional(__S(2610, __c163, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeWorkspaceImagePermissionsResult" });
  }
}
function __c164(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ImageIds: S.optional(__S(1056, __c66, 0)),
          ImageType: S.optional(S.String),
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeWorkspaceImagesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ UpdateAvailable: S.optional(S.Boolean), Description: S.optional(S.String) }),
      ).annotate({ identifier: "UpdateResult" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          ImageId: S.optional(S.String),
          Name: S.optional(S.String),
          Description: S.optional(S.String),
          OperatingSystem: S.optional(__S(1744, __c109, 0)),
          State: S.optional(S.String),
          RequiredTenancy: S.optional(S.String),
          ErrorCode: S.optional(S.String),
          ErrorMessage: S.optional(S.String),
          Created: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          OwnerAccountId: S.optional(S.String),
          Updates: S.optional(__S(2625, __c164, 1)),
          ErrorDetails: S.optional(__S(1888, __c118, 0)),
        }),
      ).annotate({ identifier: "WorkspaceImage" });
    case 3:
      return S.Array(__S(2626, __c164, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          Images: S.optional(__S(2627, __c164, 3)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeWorkspaceImagesResult" });
  }
}
function __c165(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          WorkspaceIds: S.optional(__S(1056, __c66, 0)),
          DirectoryId: S.optional(S.String),
          UserName: S.optional(S.String),
          BundleId: S.optional(S.String),
          Limit: S.optional(S.Number),
          NextToken: S.optional(S.String),
          WorkspaceName: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeWorkspacesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Workspaces: S.optional(__S(1832, __c114, 8)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeWorkspacesResult" });
  }
}
function __c166(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          WorkspaceIds: S.optional(__S(1056, __c66, 0)),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeWorkspacesConnectionStatusRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          WorkspaceId: S.optional(S.String),
          ConnectionState: S.optional(S.String),
          ConnectionStateCheckTimestamp: S.optional(
            S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          ),
          LastKnownUserConnectionTimestamp: S.optional(
            S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          ),
        }),
      ).annotate({ identifier: "WorkspaceConnectionStatus" });
    case 2:
      return S.Array(__S(2657, __c166, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          WorkspacesConnectionStatus: S.optional(__S(2658, __c166, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeWorkspacesConnectionStatusResult" });
  }
}
function __c167(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkspaceId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeWorkspaceSnapshotsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ApplicationId: S.String, DisplayName: S.optional(S.String) }),
      ).annotate({ identifier: "WorkSpaceApplicationSummary" });
    case 2:
      return S.Array(__S(2673, __c167, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ RemovedApplications: S.optional(__S(2674, __c167, 2)) }),
      ).annotate({ identifier: "InstalledApplicationsDifference" });
    case 4:
      return S.suspend(() =>
        S.Struct({ InstalledApplications: S.optional(__S(2675, __c167, 3)) }),
      ).annotate({ identifier: "SnapshotPropertyDifferenceDetails" });
    case 5:
      return S.suspend(() =>
        S.Struct({ PropertyName: S.optional(S.String), Details: S.optional(__S(2676, __c167, 4)) }),
      ).annotate({ identifier: "SnapshotPropertyDifference" });
    case 6:
      return S.Array(__S(2677, __c167, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({ PropertyDifferences: S.optional(__S(2678, __c167, 6)) }),
      ).annotate({ identifier: "SnapshotProperties" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          SnapshotTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ExpirationTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          SnapshotProperties: S.optional(__S(2679, __c167, 7)),
        }),
      ).annotate({ identifier: "Snapshot" });
    case 9:
      return S.Array(__S(2680, __c167, 8));
    case 10:
      return S.suspend(() =>
        S.Struct({
          RebuildSnapshots: S.optional(__S(2681, __c167, 9)),
          RestoreSnapshots: S.optional(__S(2681, __c167, 9)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeWorkspaceSnapshotsResult" });
  }
}
function __c168(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.String, Values: __S(1056, __c66, 0), Operator: S.String }),
      ).annotate({ identifier: "DescribeWorkspacesPoolsFilter" });
    case 1:
      return S.Array(__S(2688, __c168, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          PoolIds: S.optional(__S(1056, __c66, 0)),
          Filters: S.optional(__S(2689, __c168, 1)),
          Limit: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeWorkspacesPoolsRequest" });
    case 3:
      return S.Array(__S(1907, __c119, 3));
    case 4:
      return S.suspend(() =>
        S.Struct({
          WorkspacesPools: S.optional(__S(2691, __c168, 3)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeWorkspacesPoolsResult" });
  }
}
function __c169(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PoolId: S.String,
          UserId: S.optional(S.String),
          Limit: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeWorkspacesPoolSessionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ EniPrivateIpAddress: S.optional(S.String), EniId: S.optional(S.String) }),
      ).annotate({ identifier: "NetworkAccessConfiguration" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          AuthenticationType: S.optional(S.String),
          ConnectionState: S.optional(S.String),
          SessionId: S.String,
          InstanceId: S.optional(S.String),
          PoolId: S.String,
          ExpirationTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          NetworkAccessConfiguration: S.optional(__S(2705, __c169, 1)),
          StartTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UserId: S.String,
        }),
      ).annotate({ identifier: "WorkspacesPoolSession" });
    case 3:
      return S.Array(__S(2706, __c169, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          Sessions: S.optional(__S(2707, __c169, 3)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeWorkspacesPoolSessionsResult" });
  }
}
function __c170(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ModelIds: __S(1056, __c66, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisassociateAccountModelsRequest" });
  }
}
function __c171(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AliasId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisassociateConnectionAliasRequest" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
