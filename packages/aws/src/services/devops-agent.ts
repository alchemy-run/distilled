import * as API from "@distilled.cloud/core/api";
import * as S from "@distilled.cloud/core/schema-lite";
import * as __L from "@distilled.cloud/core/schema-lite";
import * as TxXray from "@distilled.cloud/core/telemetry-xray";
import type * as HttpClient from "effect/http/HttpClient";
import type * as redacted from "effect/Redacted";
import type * as stream from "effect/Stream";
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
  sdkId: "DevOps Agent",
  serviceShapeName: "DevOpsAgent",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "aidevops" });
const ver = /*@__PURE__*/ T.ServiceVersion("2026-01-01");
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
              `https://aidevops-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return e(
            `https://aidevops.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://aidevops.{R}.api.aws","properties":{},"headers":{}}',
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
  prefix: "DevOpsAgent",
  service: "DevOpsAgent",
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
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      reason: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => S.String).annotate({ identifier: "ConflictExceptionReason" }),
      ),
    },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class ContentSizeExceededException
  extends /*@__PURE__*/ S.TaggedError<ContentSizeExceededException>()(
    "ContentSizeExceededException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(413),
  ).pipe(C.withBadRequestError) {}
export class IdentityCenterServiceException
  extends /*@__PURE__*/ S.TaggedError<IdentityCenterServiceException>()(
    "IdentityCenterServiceException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      underlyingErrorCode: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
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
  ).pipe(C.withBadRequestError) {}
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
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(429), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()("ValidationException", {
    message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
    fieldList: /*@__PURE__*/ S.optional(
      /*@__PURE__*/ S.suspend(() => __S(2977, __c93, 1)).annotate({
        identifier: "ValidationExceptionFieldList",
      }),
    ),
  }) {}
export type AgentSpaceId = string;
export type ServiceId = string;
export type SourceAccountType = "source" | (string & {});
export type RoleArn = string;
export type ValidationStatus = "valid" | "invalid" | "pending-confirmation" | (string & {});
export interface SourceAwsConfiguration {
  accountId: string;
  accountType: SourceAccountType;
  assumableRoleArn: string;
  externalId?: string | undefined;
  agentElevatedRoleArn?: string | undefined;
  agentElevatedRoleArnStatus?: ValidationStatus | undefined;
}
export type OrgUnitId = string;
export type AwsAccountId = string;
export type AccountIdList = string[];
export interface SourceAwsOrgUnit {
  organizationalUnitId: string;
  accountIds?: string[] | undefined;
}
export type OrgSourceAccountReasonCode =
  | "accountSuspended"
  | "accountNotInScope"
  | "managementAccountNotSupported"
  | "stackInstanceInoperable"
  | "accessDenied"
  | "deploymentFailed"
  | "secondaryAccountLimitExceeded"
  | (string & {});
export type OrgSourceIssueMessage = redacted.Redacted<string>;
export interface OrgSourceIssue {
  reasonCode: OrgSourceAccountReasonCode;
  accountCount: number;
  accountIds: string[];
  message?: redacted.Redacted<string> | undefined;
}
export type OrgSourceIssueList = OrgSourceIssue[];
export interface OrgSourceDeploymentState {
  deployedAccountCount?: number | undefined;
  issues?: OrgSourceIssue[] | undefined;
  lastEvaluatedAt?: Date | undefined;
}
export interface SourceAwsOrgConfiguration {
  accountType: SourceAccountType;
  organizationalUnit: SourceAwsOrgUnit;
  deploymentState?: OrgSourceDeploymentState | undefined;
}
export type MonitorAccountType = "monitor" | (string & {});
export interface AWSConfiguration {
  assumableRoleArn: string;
  accountId: string;
  accountType: MonitorAccountType;
  agentElevatedRoleArn?: string | undefined;
  agentElevatedRoleArnStatus?: ValidationStatus | undefined;
  serviceManagementRoleArn?: string | undefined;
}
export type GithubRepoOwnerType = "organization" | "user" | (string & {});
export type AssociationId = string;
export interface GitHubConfiguration {
  repoName: string;
  repoId: string;
  owner: string;
  ownerType: GithubRepoOwnerType;
  instanceIdentifier?: string | undefined;
  runtimeRoleArn?: string | undefined;
  releaseManagementAssociationId?: string | undefined;
}
export interface SlackChannel {
  channelName?: string | undefined;
  channelId: string;
}
export interface SlackTransmissionTarget {
  opsOncallTarget: SlackChannel;
  opsSRETarget?: SlackChannel | undefined;
}
export interface SlackBidirectionalConfiguration {
  roleArn: string;
  enabled?: boolean | undefined;
}
export interface SlackConfiguration {
  workspaceId: string;
  workspaceName: string;
  transmissionTarget: SlackTransmissionTarget;
  bidirectional?: SlackBidirectionalConfiguration | undefined;
}
export type DynatraceResourceList = string[];
export interface DynatraceConfiguration {
  envId: string;
  resources?: string[] | undefined;
}
export type ServiceNowAuthenticationScopeList = string[];
export interface ServiceNowConfiguration {
  instanceId?: string | undefined;
  authScopes?: string[] | undefined;
}
export interface MCPServerNewRelicConfiguration {
  accountId: string;
  endpoint: string;
}
export type ToolClassification = "READ_ONLY" | "MUTATIVE" | "DESTRUCTIVE" | (string & {});
export interface MCPToolDetail {
  name: string;
  toolClassification?: ToolClassification | undefined;
}
export type MCPToolDetailsList = MCPToolDetail[];
export interface MCPServerDatadogConfiguration {
  enabledElevatedTools?: MCPToolDetail[] | undefined;
}
export type MCPToolsList = string[];
export interface MCPServerConfiguration {
  tools: string[];
  toolDetails?: MCPToolDetail[] | undefined;
}
export interface GitLabConfiguration {
  projectId: string;
  projectPath: string;
  instanceIdentifier?: string | undefined;
  runtimeRoleArn?: string | undefined;
  releaseManagementAssociationId?: string | undefined;
}
export interface MCPServerSplunkConfiguration {}
export interface EventChannelConfiguration {}
export interface AzureConfiguration {
  subscriptionId: string;
}
export interface AzureDevOpsConfiguration {
  organizationName: string;
  projectId: string;
  projectName: string;
}
export interface MCPServerGrafanaConfiguration {
  endpoint: string;
  organizationId?: string | undefined;
  tools?: string[] | undefined;
  enabledElevatedTools?: MCPToolDetail[] | undefined;
}
export type PagerDutyServicesList = string[];
export type EmailAddress = redacted.Redacted<string>;
export interface PagerDutyConfiguration {
  services: string[];
  customerEmail: redacted.Redacted<string>;
}
export interface MCPServerSigV4Configuration {
  tools: string[];
  toolDetails?: MCPToolDetail[] | undefined;
}
export interface RemoteAgentConfiguration {}
export interface RemoteAgentSigV4Configuration {}
export type Guid = string;
export type MSTeamsChannelId = string;
export interface MSTeamsChannel {
  channelName: string;
  channelId: string;
}
export interface MSTeamsTransmissionTarget {
  opsOncallTarget?: MSTeamsChannel | undefined;
  opsSRETarget?: MSTeamsChannel | undefined;
}
export interface MSTeamsBidirectionalConfiguration {
  roleArn: string;
  enabled?: boolean | undefined;
}
export interface MSTeamsConfiguration {
  teamId: string;
  teamName: string;
  transmissionTarget: MSTeamsTransmissionTarget;
  bidirectional?: MSTeamsBidirectionalConfiguration | undefined;
}
export type AgentSpaceArn = string;
export type AgentSpaceRelationshipType =
  | "lead"
  | "member"
  | "dependency"
  | "consumer"
  | (string & {});
export type AgentSpaceName = string;
export type Description = redacted.Redacted<string>;
export interface AgentSpaceConfiguration {
  targetAgentSpaceArn: string;
  relationshipType: AgentSpaceRelationshipType;
  targetAgentSpaceName?: string | undefined;
  targetAgentSpaceDescription?: redacted.Redacted<string> | undefined;
}
export type DisplayName = string;
export type PrivateConnectionName = string;
export interface PrivateNetworkAccess {
  privateConnectionName: string;
  runtimeRoleArn: string;
}
export type NetworkAccessConfiguration = { privateAccess: PrivateNetworkAccess };
export interface ReleaseManagementConfiguration {
  name: string;
  networkAccess: NetworkAccessConfiguration;
}
export type ServiceConfiguration =
  | {
      sourceAws: SourceAwsConfiguration;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg: SourceAwsOrgConfiguration;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws: AWSConfiguration;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github: GitHubConfiguration;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack: SlackConfiguration;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace: DynatraceConfiguration;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow: ServiceNowConfiguration;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic: MCPServerNewRelicConfiguration;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog: MCPServerDatadogConfiguration;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver: MCPServerConfiguration;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab: GitLabConfiguration;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk: MCPServerSplunkConfiguration;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel: EventChannelConfiguration;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure: AzureConfiguration;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops: AzureDevOpsConfiguration;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana: MCPServerGrafanaConfiguration;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty: PagerDutyConfiguration;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4: MCPServerSigV4Configuration;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent: RemoteAgentConfiguration;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4: RemoteAgentSigV4Configuration;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams: MSTeamsConfiguration;
      agentspace?: undefined;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace: AgentSpaceConfiguration;
      releaseManagement?: undefined;
    }
  | {
      sourceAws?: undefined;
      sourceAwsOrg?: undefined;
      aws?: undefined;
      github?: undefined;
      slack?: undefined;
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpservernewrelic?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      eventChannel?: undefined;
      azure?: undefined;
      azuredevops?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      msteams?: undefined;
      agentspace?: undefined;
      releaseManagement: ReleaseManagementConfiguration;
    };
export type CapabilityType =
  | "RELEASE_READINESS_REVIEW"
  | "RELEASE_READINESS_REVIEW_AUTOMATED_TESTING"
  | "CODE_CHANGE_RISK_ANALYSIS"
  | "CODE_CHANGE_RISK_ANALYSIS_AUTOMATED_TESTING"
  | (string & {});
export type TriggerEvent = "PULL_REQUEST_READY_FOR_REVIEW" | "PULL_REQUEST_DRAFT" | (string & {});
export type TriggerEventList = TriggerEvent[];
export type TriggerRegexPattern = string;
export type TriggerRegexPatternList = string[];
export interface PatternFilter {
  patterns: string[];
}
export interface TriggerFilterGroup {
  events?: TriggerEvent[] | undefined;
  targetBranches?: PatternFilter | undefined;
}
export type TriggerFilterGroups = TriggerFilterGroup[];
export interface CapabilityConfiguration {
  enabled?: boolean | undefined;
  triggerFilterGroups?: TriggerFilterGroup[] | undefined;
}
export type AssociationCapabilities = {
  [key in CapabilityType]?: CapabilityConfiguration | undefined;
};
export type NotificationDeliveryStatus = "ENABLED" | "DISABLED" | (string & {});
export type NotificationFilterPriority =
  | "CRITICAL"
  | "HIGH"
  | "MEDIUM"
  | "LOW"
  | "MINIMAL"
  | (string & {});
export type NotificationFilterPriorityList = NotificationFilterPriority[];
export type NotificationFilterAssociationIdList = string[];
export type NotificationFilterTriageOutcome = "LINKED" | "SKIPPED" | (string & {});
export type NotificationFilterTriageOutcomeList = NotificationFilterTriageOutcome[];
export interface NotificationFilter {
  priorities?: NotificationFilterPriority[] | undefined;
  sourceAssociationIds?: string[] | undefined;
  excludedTriageOutcomes?: NotificationFilterTriageOutcome[] | undefined;
}
export interface NotificationPolicy {
  delivery?: NotificationDeliveryStatus | undefined;
  filter?: NotificationFilter | undefined;
}
export interface AssociateServiceInput {
  agentSpaceId: string;
  serviceId: string;
  configuration: ServiceConfiguration;
  capabilities?: { [key: string]: CapabilityConfiguration | undefined } | undefined;
  notificationPolicy?: NotificationPolicy | undefined;
}
export interface Association {
  agentSpaceId: string;
  createdAt: Date;
  updatedAt: Date;
  status?: ValidationStatus | undefined;
  associationId: string;
  serviceId: string;
  configuration: ServiceConfiguration;
  capabilities?: { [key: string]: CapabilityConfiguration | undefined } | undefined;
  notificationPolicy?: NotificationPolicy | undefined;
}
export type WebhookType = "hmac" | "apikey" | "gitlab" | "pagerduty" | (string & {});
export type WebhookSecret = redacted.Redacted<string>;
export type ApiKeyValue = redacted.Redacted<string>;
export interface GenericWebhook {
  webhookUrl?: string | undefined;
  webhookId?: string | undefined;
  webhookType?: WebhookType | undefined;
  webhookSecret?: redacted.Redacted<string> | undefined;
  apiKey?: redacted.Redacted<string> | undefined;
}
export interface AssociateServiceOutput {
  association: Association;
  webhook?: GenericWebhook | undefined;
}
export type Locale = string;
export type KmsKeyArn = string;
export type TagKey = string;
export type TagValue = string;
export type Tags = { [key: string]: string | undefined };
export type AgentSpacePreferenceKey = "elevatedActionsEnabled" | (string & {});
export type AgentSpacePreferences = { [key in AgentSpacePreferenceKey]?: boolean | undefined };
export type AwsSourceMode = "standalone" | "organization" | (string & {});
export interface CreateAgentSpaceInput {
  name: string;
  description?: redacted.Redacted<string> | undefined;
  locale?: string | undefined;
  kmsKeyArn?: string | undefined;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  preferences?: { [key: string]: boolean | undefined } | undefined;
  awsSourceMode?: AwsSourceMode | undefined;
}
export interface AgentSpace {
  name: string;
  description?: redacted.Redacted<string> | undefined;
  locale?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
  kmsKeyArn?: string | undefined;
  agentSpaceId: string;
  preferences?: { [key: string]: boolean | undefined } | undefined;
  awsSourceMode?: AwsSourceMode | undefined;
}
export interface CreateAgentSpaceOutput {
  agentSpace: AgentSpace;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type AgentSpaceIdentifier = string;
export type AssetType = string;
export type AssetFilePath = string;
export type AssetFileBytes = Uint8Array;
export type AssetFileText = string;
export type AssetFileBody =
  | { bytes: Uint8Array; text?: undefined }
  | { bytes?: undefined; text: string };
export interface AssetFileContent {
  path: string;
  body: AssetFileBody;
  metadata?: any | undefined;
}
export type AssetZipBytes = Uint8Array;
export interface AssetZipContent {
  zipFile: Uint8Array;
}
export type AssetContentUrl = string;
export interface AssetSourceUrlContent {
  url: string;
}
export type AssetContent =
  | { file: AssetFileContent; zip?: undefined; sourceUrl?: undefined }
  | { file?: undefined; zip: AssetZipContent; sourceUrl?: undefined }
  | { file?: undefined; zip?: undefined; sourceUrl: AssetSourceUrlContent };
export interface CreateAssetRequest {
  agentSpaceId: string;
  assetType: string;
  metadata?: any | undefined;
  content: AssetContent;
  clientToken?: string | undefined;
}
export type ResourceId = string;
export interface Asset {
  assetId: string;
  assetType: string;
  metadata: any;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}
export interface CreateAssetResponse {
  asset: Asset;
}
export interface CreateAssetFileRequest {
  agentSpaceId: string;
  assetId: string;
  path: string;
  content: AssetFileBody;
  metadata?: any | undefined;
  clientToken?: string | undefined;
}
export interface AssetFile {
  path: string;
  content: AssetFileBody;
  metadata?: any | undefined;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}
export interface CreateAssetFileResponse {
  file: AssetFile;
}
export interface ReferenceInput {
  system: string;
  title?: string | undefined;
  referenceId: string;
  referenceUrl: string;
  associationId: string;
}
export type TaskType =
  | "INVESTIGATION"
  | "EVALUATION"
  | "RELEASE_READINESS_REVIEW"
  | "RELEASE_TESTING"
  | "CODE_CHANGE_RISK_ANALYSIS"
  | (string & {});
export type BacklogTaskTitle = string;
export type BacklogTaskDescription = string;
export type Priority = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "MINIMAL" | (string & {});
export interface CreateBacklogTaskRequest {
  agentSpaceId: string;
  reference?: ReferenceInput | undefined;
  taskType: TaskType;
  title: string;
  description?: string | undefined;
  priority: Priority;
  clientToken?: string | undefined;
}
export interface ReferenceOutput {
  system: string;
  title?: string | undefined;
  referenceId: string;
  referenceUrl: string;
  associationId: string;
}
export type TaskStatus =
  | "PENDING_TRIAGE"
  | "LINKED"
  | "PENDING_START"
  | "IN_PROGRESS"
  | "PENDING_CUSTOMER_APPROVAL"
  | "COMPLETED"
  | "FAILED"
  | "TIMED_OUT"
  | "CANCELED"
  | "SKIPPED"
  | "WAITING"
  | (string & {});
export type BackLogTimestamp = Date;
export interface Task {
  agentSpaceId: string;
  taskId: string;
  executionId?: string | undefined;
  title: string;
  description?: string | undefined;
  reference?: ReferenceOutput | undefined;
  taskType: TaskType;
  priority: Priority;
  status: TaskStatus;
  createdAt: Date;
  updatedAt: Date;
  version: number;
  supportMetadata?: any | undefined;
  metadata?: any | undefined;
  primaryTaskId?: string | undefined;
  statusReason?: string | undefined;
  hasLinkedTasks?: boolean | undefined;
}
export interface CreateBacklogTaskResponse {
  task: Task;
}
export type UserType = "IAM" | "IDC" | "IDP" | (string & {});
export interface CreateChatRequest {
  agentSpaceId: string;
  userId?: string | undefined;
  userType?: UserType | undefined;
}
export interface CreateChatResponse {
  executionId: string;
  createdAt: Date;
}
export type IpAddressOrDnsName = string;
export type VpcId = string;
export type SubnetId = string;
export type ListOfSubnetIds = string[];
export type SecurityGroupId = string;
export type ListOfSecurityGroupIds = string[];
export type IpAddressType = "IPV4" | "IPV6" | "DUAL_STACK" | (string & {});
export type MaxIpv4AddressesPerEni = number;
export type PortRange = string;
export type PortRanges = string[];
export type CertificateString = string;
export type ResourceConfigDnsResolution = "PUBLIC" | "IN_VPC" | (string & {});
export interface ServiceManagedInput {
  hostAddress: string;
  vpcId: string;
  subnetIds: string[];
  securityGroupIds?: string[] | undefined;
  ipAddressType?: IpAddressType | undefined;
  ipv4AddressesPerEni?: number | undefined;
  portRanges?: string[] | undefined;
  certificate?: string | undefined;
  dnsResolution?: ResourceConfigDnsResolution | undefined;
}
export type ResourceConfigurationArn = string;
export interface SelfManagedInput {
  resourceConfigurationId: string;
  certificate?: string | undefined;
}
export type PrivateConnectionMode =
  | { serviceManaged: ServiceManagedInput; selfManaged?: undefined }
  | { serviceManaged?: undefined; selfManaged: SelfManagedInput };
export interface CreatePrivateConnectionInput {
  name: string;
  mode: PrivateConnectionMode;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type PrivateConnectionType = "SELF_MANAGED" | "SERVICE_MANAGED" | (string & {});
export type ResourceGatewayArn = string;
export type PrivateConnectionStatus =
  | "ACTIVE"
  | "CREATE_IN_PROGRESS"
  | "CREATE_FAILED"
  | "DELETE_IN_PROGRESS"
  | "DELETE_FAILED"
  | (string & {});
export type FailureMessage = string;
export interface CreatePrivateConnectionOutput {
  name: string;
  type: PrivateConnectionType;
  resourceGatewayId?: string | undefined;
  hostAddress?: string | undefined;
  vpcId?: string | undefined;
  resourceConfigurationId?: string | undefined;
  status: PrivateConnectionStatus;
  certificateExpiryTime?: Date | undefined;
  dnsResolution?: ResourceConfigDnsResolution | undefined;
  failureMessage?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type TriggerType = string;
export type ScheduleExpression = string;
export interface CronSchedule {
  expression: string;
}
export type TimeOfDay = string;
export interface DailyRecurrence {}
export type DayOfWeek =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY"
  | (string & {});
export interface WeeklyRecurrence {
  dayOfWeek: DayOfWeek;
}
export interface MonthlyRecurrence {
  dayOfMonth: number;
}
export type Recurrence =
  | { daily: DailyRecurrence; weekly?: undefined; monthly?: undefined }
  | { daily?: undefined; weekly: WeeklyRecurrence; monthly?: undefined }
  | { daily?: undefined; weekly?: undefined; monthly: MonthlyRecurrence };
export interface TimeRangeSchedule {
  startAfter: string;
  startBefore: string;
  recurrence: Recurrence;
}
export type ScheduleSpec =
  | { cron: CronSchedule; timeRange?: undefined }
  | { cron?: undefined; timeRange: TimeRangeSchedule };
export interface ScheduleCondition {
  expression?: string | undefined;
  spec?: ScheduleSpec | undefined;
}
export type TriggerCondition = { schedule: ScheduleCondition };
export type TriggerAction = unknown;
export type TriggerStatus = string;
export interface CreateTriggerRequest {
  agentSpaceId: string;
  type: string;
  condition: TriggerCondition;
  action: any;
  status?: string | undefined;
  clientToken?: string | undefined;
}
export interface Trigger {
  triggerId: string;
  agentSpaceId: string;
  type: string;
  condition: TriggerCondition;
  action: any;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}
export interface CreateTriggerResponse {
  trigger: Trigger;
}
export interface DeleteAgentSpaceInput {
  agentSpaceId: string;
}
export interface DeleteAgentSpaceOutput {}
export interface DeleteAssetRequest {
  agentSpaceId: string;
  assetId: string;
}
export interface DeleteAssetResponse {}
export interface DeleteAssetFileRequest {
  agentSpaceId: string;
  assetId: string;
  path: string;
}
export interface DeleteAssetFileResponse {}
export interface DeletePrivateConnectionInput {
  name: string;
}
export interface DeletePrivateConnectionOutput {
  name: string;
  status: PrivateConnectionStatus;
}
export interface DeleteTriggerRequest {
  agentSpaceId: string;
  triggerId: string;
}
export interface DeleteTriggerResponse {}
export interface DeregisterServiceInput {
  serviceId: string;
}
export interface DeregisterServiceOutput {}
export interface DescribePrivateConnectionInput {
  name: string;
}
export interface DescribePrivateConnectionOutput {
  name: string;
  type: PrivateConnectionType;
  resourceGatewayId?: string | undefined;
  hostAddress?: string | undefined;
  vpcId?: string | undefined;
  resourceConfigurationId?: string | undefined;
  status: PrivateConnectionStatus;
  certificateExpiryTime?: Date | undefined;
  dnsResolution?: ResourceConfigDnsResolution | undefined;
  failureMessage?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type AuthFlow = "iam" | "idc" | "idp" | (string & {});
export interface DisableOperatorAppInput {
  agentSpaceId: string;
  authFlow?: AuthFlow | undefined;
}
export interface DisableOperatorAppResponse {}
export interface DisassociateServiceInput {
  agentSpaceId: string;
  associationId: string;
}
export interface DisassociateServiceOutput {}
export type IdpClientId = string;
export type IdpClientSecret = redacted.Redacted<string>;
export interface EnableOperatorAppInput {
  agentSpaceId: string;
  authFlow: AuthFlow;
  operatorAppRoleArn: string;
  idcInstanceArn?: string | undefined;
  issuerUrl?: string | undefined;
  idpClientId?: string | undefined;
  idpClientSecret?: redacted.Redacted<string> | undefined;
  provider?: string | undefined;
}
export type OperatorAppUrl = string;
export interface IamAuthConfiguration {
  operatorAppRoleArn: string;
  createdAt: Date;
  updatedAt?: Date | undefined;
}
export interface IdcAuthConfiguration {
  operatorAppRoleArn: string;
  idcInstanceArn: string;
  idcApplicationArn?: string | undefined;
  createdAt: Date;
  updatedAt?: Date | undefined;
}
export interface IdpAuthConfiguration {
  issuerUrl: string;
  clientId: string;
  operatorAppRoleArn: string;
  provider: string;
  createdAt: Date;
  updatedAt?: Date | undefined;
}
export interface EnableOperatorAppOutput {
  agentSpaceId: string;
  operatorAppUrl?: string | undefined;
  iam?: IamAuthConfiguration | undefined;
  idc?: IdcAuthConfiguration | undefined;
  idp?: IdpAuthConfiguration | undefined;
}
export interface GetAccountUsageInput {}
export interface UsageMetric {
  limit: number;
  usage: number;
}
export interface GetAccountUsageOutput {
  monthlyAccountInvestigationHours?: UsageMetric | undefined;
  monthlyAccountEvaluationHours?: UsageMetric | undefined;
  monthlyAccountSystemLearningHours?: UsageMetric | undefined;
  monthlyAccountOnDemandHours?: UsageMetric | undefined;
  monthlyAccountGraderHours?: UsageMetric | undefined;
  usagePeriodStartTime: Date;
  usagePeriodEndTime: Date;
}
export type IncludedData = "METADATA_ONLY" | "ALL_DATA" | (string & {});
export interface GetAgentSpaceInput {
  agentSpaceId: string;
  includedData?: IncludedData | undefined;
}
export interface GetAgentSpaceOutput {
  agentSpace: AgentSpace;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface GetAssetRequest {
  agentSpaceId: string;
  assetId: string;
  assetVersion?: number | undefined;
}
export interface GetAssetResponse {
  asset: Asset;
}
export interface GetAssetContentRequest {
  agentSpaceId: string;
  assetId: string;
  assetVersion?: number | undefined;
}
export interface GetAssetContentResponse {
  content: AssetZipContent;
  version: number;
}
export interface GetAssetFileRequest {
  agentSpaceId: string;
  assetId: string;
  path: string;
  assetVersion?: number | undefined;
}
export interface GetAssetFileResponse {
  file: AssetFile;
}
export interface GetAssociationInput {
  agentSpaceId: string;
  associationId: string;
}
export interface GetAssociationOutput {
  association: Association;
}
export interface GetBacklogTaskRequest {
  agentSpaceId: string;
  taskId: string;
}
export interface GetBacklogTaskResponse {
  task: Task;
}
export interface GetChatRequest {
  agentSpaceId: string;
  executionId: string;
}
export type ChatArchiveStatus = "ACTIVE" | "ARCHIVED" | (string & {});
export interface GetChatResponse {
  executionId: string;
  summary?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
  archiveStatus: ChatArchiveStatus;
}
export interface GetOperatorAppInput {
  agentSpaceId: string;
}
export interface GetOperatorAppOutput {
  operatorAppUrl?: string | undefined;
  iam?: IamAuthConfiguration | undefined;
  idc?: IdcAuthConfiguration | undefined;
  idp?: IdpAuthConfiguration | undefined;
}
export interface GetRecommendationRequest {
  agentSpaceId: string;
  recommendationId: string;
  recommendationVersion?: number | undefined;
}
export interface RecommendationContent {
  summary: string;
  spec?: string | undefined;
}
export type RecommendationStatus =
  | "PROPOSED"
  | "ACCEPTED"
  | "REJECTED"
  | "CLOSED"
  | "COMPLETED"
  | "UPDATE_IN_PROGRESS"
  | (string & {});
export type RecommendationPriority = "HIGH" | "MEDIUM" | "LOW" | (string & {});
export interface Recommendation {
  agentSpaceArn: string;
  recommendationId: string;
  taskId: string;
  goalId?: string | undefined;
  title: string;
  content: RecommendationContent;
  status: RecommendationStatus;
  priority: RecommendationPriority;
  goalVersion?: number | undefined;
  additionalContext?: string | undefined;
  rankPosition?: number | undefined;
  rankedAt?: Date | undefined;
  createdAt: Date;
  updatedAt: Date;
  version: number;
}
export interface GetRecommendationResponse {
  recommendation: Recommendation;
}
export interface GetServiceInput {
  serviceId: string;
}
export type Service =
  | "github"
  | "slack"
  | "azure"
  | "azuredevops"
  | "msteams"
  | "dynatrace"
  | "servicenow"
  | "pagerduty"
  | "gitlab"
  | "eventChannel"
  | "mcpservernewrelic"
  | "mcpservergrafana"
  | "mcpserverdatadog"
  | "mcpserver"
  | "mcpserversplunk"
  | "azureidentity"
  | "mcpserversigv4"
  | "remoteagent"
  | "remoteagentsigv4"
  | "agentspace"
  | (string & {});
export type ServiceName = string;
export type DocumentList = any[];
export interface RegisteredGithubServiceDetails {
  owner: string;
  ownerType: GithubRepoOwnerType;
  targetUrl?: string | undefined;
}
export interface RegisteredSlackServiceDetails {
  teamId: string;
  teamName: string;
}
export type MCPServerAuthorizationMethod =
  | "oauth-client-credentials"
  | "oauth-3lo"
  | "api-key"
  | "bearer-token"
  | "custom-headers"
  | (string & {});
export type CustomHeaderName = string;
export type CustomHeaderNames = string[];
export interface RegisteredMCPServerDetails {
  name: string;
  endpoint: string;
  authorizationMethod: MCPServerAuthorizationMethod;
  description?: redacted.Redacted<string> | undefined;
  apiKeyHeader?: string | undefined;
  customHeaderNames?: string[] | undefined;
}
export type ServiceNowInstanceUrl = string;
export interface RegisteredServiceNowDetails {
  instanceUrl?: string | undefined;
}
export type GitLabTokenType = "personal" | "group" | (string & {});
export interface RegisteredGitLabServiceDetails {
  targetUrl: string;
  tokenType: GitLabTokenType;
  groupId?: string | undefined;
}
export type NewRelicRegion = "US" | "EU" | "JP" | (string & {});
export interface RegisteredNewRelicDetails {
  accountId: string;
  region: NewRelicRegion;
  description?: redacted.Redacted<string> | undefined;
}
export interface RegisteredAzureDevOpsServiceDetails {
  organizationName: string;
}
export type WebIdentityTokenAudienceList = string[];
export interface RegisteredAzureIdentityDetails {
  tenantId: string;
  clientId: string;
  webIdentityRoleArn: string;
  webIdentityTokenAudiences: string[];
}
export type MCPServerEndpoint = string;
export interface RegisteredGrafanaServerDetails {
  endpoint: string;
  authorizationMethod: MCPServerAuthorizationMethod;
}
export type PagerDutyScopesList = string[];
export interface RegisteredPagerDutyDetails {
  scopes: string[];
}
export type MCPServerName = string;
export type SigV4Region = string;
export type CustomHeaderValue = redacted.Redacted<string>;
export type CustomHeaders = { [key: string]: redacted.Redacted<string> | undefined };
export interface RegisteredMCPServerSigV4Details {
  name: string;
  endpoint: string;
  description?: redacted.Redacted<string> | undefined;
  region: string;
  service: string;
  roleArn: string;
  mcpRoleArn?: string | undefined;
  customHeaders?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export type RemoteAgentName = string;
export type RemoteAgentEndpoint = string;
export type RemoteAgentAuthorizationMethod =
  | "oauth-client-credentials"
  | "api-key"
  | "bearer-token"
  | (string & {});
export interface RegisteredRemoteAgentDetails {
  name: string;
  endpoint: string;
  description?: redacted.Redacted<string> | undefined;
  authorizationMethod: RemoteAgentAuthorizationMethod;
  apiKeyHeader?: string | undefined;
}
export interface RegisteredRemoteAgentSigV4Details {
  name: string;
  endpoint: string;
  description?: redacted.Redacted<string> | undefined;
  region: string;
  service: string;
  roleArn?: string | undefined;
}
export interface RegisteredAgentSpaceServiceDetails {
  assumableRoleArn: string;
}
export type AdditionalServiceDetails =
  | {
      github: RegisteredGithubServiceDetails;
      slack?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      servicenow?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      azuredevops?: undefined;
      azureidentity?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      github?: undefined;
      slack: RegisteredSlackServiceDetails;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      servicenow?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      azuredevops?: undefined;
      azureidentity?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      github?: undefined;
      slack?: undefined;
      mcpserverdatadog: RegisteredMCPServerDetails;
      mcpserver?: undefined;
      servicenow?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      azuredevops?: undefined;
      azureidentity?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      github?: undefined;
      slack?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver: RegisteredMCPServerDetails;
      servicenow?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      azuredevops?: undefined;
      azureidentity?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      github?: undefined;
      slack?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      servicenow: RegisteredServiceNowDetails;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      azuredevops?: undefined;
      azureidentity?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      github?: undefined;
      slack?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      servicenow?: undefined;
      gitlab: RegisteredGitLabServiceDetails;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      azuredevops?: undefined;
      azureidentity?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      github?: undefined;
      slack?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      servicenow?: undefined;
      gitlab?: undefined;
      mcpserversplunk: RegisteredMCPServerDetails;
      mcpservernewrelic?: undefined;
      azuredevops?: undefined;
      azureidentity?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      github?: undefined;
      slack?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      servicenow?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic: RegisteredNewRelicDetails;
      azuredevops?: undefined;
      azureidentity?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      github?: undefined;
      slack?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      servicenow?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      azuredevops: RegisteredAzureDevOpsServiceDetails;
      azureidentity?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      github?: undefined;
      slack?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      servicenow?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      azuredevops?: undefined;
      azureidentity: RegisteredAzureIdentityDetails;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      github?: undefined;
      slack?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      servicenow?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      azuredevops?: undefined;
      azureidentity?: undefined;
      mcpservergrafana: RegisteredGrafanaServerDetails;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      github?: undefined;
      slack?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      servicenow?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      azuredevops?: undefined;
      azureidentity?: undefined;
      mcpservergrafana?: undefined;
      pagerduty: RegisteredPagerDutyDetails;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      github?: undefined;
      slack?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      servicenow?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      azuredevops?: undefined;
      azureidentity?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4: RegisteredMCPServerSigV4Details;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      github?: undefined;
      slack?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      servicenow?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      azuredevops?: undefined;
      azureidentity?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent: RegisteredRemoteAgentDetails;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      github?: undefined;
      slack?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      servicenow?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      azuredevops?: undefined;
      azureidentity?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4: RegisteredRemoteAgentSigV4Details;
      agentspace?: undefined;
    }
  | {
      github?: undefined;
      slack?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      servicenow?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      azuredevops?: undefined;
      azureidentity?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace: RegisteredAgentSpaceServiceDetails;
    };
export interface RegisteredService {
  serviceId: string;
  serviceType: Service;
  name?: string | undefined;
  accessibleResources?: any[] | undefined;
  additionalServiceDetails?: AdditionalServiceDetails | undefined;
  kmsKeyArn?: string | undefined;
  privateConnectionName?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export interface GetServiceOutput {
  service: RegisteredService & { createdAt: Date; updatedAt: Date };
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface GetTriggerRequest {
  agentSpaceId: string;
  triggerId: string;
}
export interface GetTriggerResponse {
  trigger: Trigger;
}
export type NextToken = string;
export interface ListAgentSpacesInput {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  includedData?: IncludedData | undefined;
}
export type AgentSpaceList = AgentSpace[];
export interface ListAgentSpacesOutput {
  nextToken?: string | undefined;
  agentSpaces: AgentSpace[];
}
export interface ListAssetFilesRequest {
  agentSpaceId: string;
  assetId: string;
  assetVersion?: number | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface AssetFileSummary {
  path: string;
  metadata?: any | undefined;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}
export type AssetFileSummaryList = AssetFileSummary[];
export interface ListAssetFilesResponse {
  items: AssetFileSummary[];
  nextToken?: string | undefined;
}
export interface ListAssetsRequest {
  agentSpaceId: string;
  assetType?: string | undefined;
  updatedAfter?: Date | undefined;
  updatedBefore?: Date | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type AssetList = Asset[];
export interface ListAssetsResponse {
  items: Asset[];
  nextToken?: string | undefined;
}
export interface ListAssetTypesRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface AssetTypeSummary {
  assetType: string;
  description: string;
}
export type AssetTypeList = AssetTypeSummary[];
export interface ListAssetTypesResponse {
  items: AssetTypeSummary[];
  nextToken?: string | undefined;
}
export interface ListAssetVersionsRequest {
  agentSpaceId: string;
  assetId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface AssetVersionMetadata {
  version: number;
  createdAt: Date;
  updatedAt: Date;
}
export type AssetVersionMetadataList = AssetVersionMetadata[];
export interface ListAssetVersionsResponse {
  items: AssetVersionMetadata[];
  nextToken?: string | undefined;
}
export interface ListAssociationsInput {
  agentSpaceId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  filterServiceTypes?: string | undefined;
}
export type AssociationsList = Association[];
export interface ListAssociationsOutput {
  nextToken?: string | undefined;
  associations: Association[];
}
export type PriorityList = Priority[];
export type TaskStatusList = TaskStatus[];
export type TaskTypeList = TaskType[];
export interface TaskFilter {
  createdAfter?: Date | undefined;
  createdBefore?: Date | undefined;
  priority?: Priority[] | undefined;
  status?: TaskStatus[] | undefined;
  taskType?: TaskType[] | undefined;
  primaryTaskId?: string | undefined;
}
export type TaskSortField = "CREATED_AT" | "PRIORITY" | (string & {});
export type TaskSortOrder = "ASC" | "DESC" | (string & {});
export interface ListBacklogTasksRequest {
  agentSpaceId: string;
  filter?: TaskFilter | undefined;
  limit?: number | undefined;
  nextToken?: string | undefined;
  sortField?: TaskSortField | undefined;
  order?: TaskSortOrder | undefined;
}
export type TaskList = Task[];
export interface ListBacklogTasksResponse {
  tasks: Task[];
  nextToken?: string | undefined;
}
export interface ListChatsRequest {
  agentSpaceId: string;
  userId?: string | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  archiveStatus?: ChatArchiveStatus | undefined;
}
export interface ChatExecution {
  executionId: string;
  createdAt: Date;
  updatedAt?: Date | undefined;
  summary?: string | undefined;
  archiveStatus?: ChatArchiveStatus | undefined;
}
export type ChatExecutionList = ChatExecution[];
export interface ListChatsResponse {
  executions: ChatExecution[];
  nextToken?: string | undefined;
}
export interface ListExecutionsRequest {
  agentSpaceId: string;
  taskId: string;
  limit?: number | undefined;
  nextToken?: string | undefined;
}
export type JournalTimestamp = Date;
export type ExecutionStatus =
  | "FAILED"
  | "RUNNING"
  | "STOPPED"
  | "CANCELED"
  | "TIMED_OUT"
  | "WAITING"
  | (string & {});
export interface Execution {
  agentSpaceId: string;
  executionId: string;
  parentExecutionId?: string | undefined;
  agentSubTask: string;
  createdAt: Date;
  updatedAt: Date;
  executionStatus: ExecutionStatus;
  agentType?: string | undefined;
  uid?: string | undefined;
}
export type ExecutionList = Execution[];
export interface ListExecutionsResponse {
  executions: Execution[];
  nextToken?: string | undefined;
}
export type GoalStatus = "ACTIVE" | "PAUSED" | "COMPLETE" | (string & {});
export type GoalType = "CUSTOMER_DEFINED" | "ONCALL_REPORT" | (string & {});
export interface ListGoalsRequest {
  agentSpaceId: string;
  status?: GoalStatus | undefined;
  goalType?: GoalType | undefined;
  limit?: number | undefined;
  nextToken?: string | undefined;
}
export interface GoalContent {
  description: string;
  objectives: string;
}
export type SchedulerState = "ENABLED" | "DISABLED" | (string & {});
export interface GoalSchedule {
  state: SchedulerState;
  expression?: string | undefined;
}
export interface Goal {
  agentSpaceArn: string;
  goalId: string;
  title: string;
  content: GoalContent;
  status: GoalStatus;
  goalType: GoalType;
  createdAt: Date;
  updatedAt: Date;
  lastEvaluatedAt?: Date | undefined;
  lastTaskId?: string | undefined;
  lastSuccessfulTaskId?: string | undefined;
  version: number;
  evaluationSchedule?: GoalSchedule | undefined;
}
export type GoalList = Goal[];
export interface ListGoalsResponse {
  goals: Goal[];
  nextToken?: string | undefined;
}
export type OrderType = "ASC" | "DESC" | (string & {});
export interface ListJournalRecordsRequest {
  agentSpaceId: string;
  executionId: string;
  limit?: number | undefined;
  nextToken?: string | undefined;
  recordType?: string | undefined;
  order?: OrderType | undefined;
}
export interface UserReference {
  userId: string;
  userType: UserType;
}
export interface JournalRecord {
  agentSpaceId: string;
  executionId: string;
  recordId: string;
  content: any;
  createdAt: Date;
  recordType: string;
  userReference?: UserReference | undefined;
}
export type JournalRecordList = JournalRecord[];
export interface ListJournalRecordsResponse {
  records: JournalRecord[];
  nextToken?: string | undefined;
}
export interface ListPendingMessagesRequest {
  agentSpaceId: string;
  executionId: string;
}
export type UserMessageBlock =
  | { text: string; toolResult?: undefined }
  | { text?: undefined; toolResult: any };
export type UserMessage = UserMessageBlock[];
export type AssistantMessageBlock =
  | { text: string; toolUse?: undefined }
  | { text?: undefined; toolUse: any };
export type AssistantMessage = AssistantMessageBlock[];
export type Message =
  | { userMessage: UserMessageBlock[]; assistantMessage?: undefined }
  | { userMessage?: undefined; assistantMessage: AssistantMessageBlock[] };
export interface PendingMessage {
  messageId: string;
  message: Message;
}
export type PendingMessages = PendingMessage[];
export interface ListPendingMessagesResponse {
  agentSpaceId: string;
  executionId: string;
  messages: PendingMessage[];
  createdAt: Date;
}
export interface ListPrivateConnectionsInput {}
export interface PrivateConnectionSummary {
  name: string;
  type: PrivateConnectionType;
  resourceGatewayId?: string | undefined;
  hostAddress?: string | undefined;
  vpcId?: string | undefined;
  resourceConfigurationId?: string | undefined;
  status: PrivateConnectionStatus;
  certificateExpiryTime?: Date | undefined;
  dnsResolution?: ResourceConfigDnsResolution | undefined;
  failureMessage?: string | undefined;
}
export type PrivateConnectionSummaryList = PrivateConnectionSummary[];
export interface ListPrivateConnectionsOutput {
  privateConnections: PrivateConnectionSummary[];
}
export interface ListRecommendationsRequest {
  agentSpaceId: string;
  taskId?: string | undefined;
  goalId?: string | undefined;
  status?: RecommendationStatus | undefined;
  priority?: RecommendationPriority | undefined;
  limit?: number | undefined;
  nextToken?: string | undefined;
}
export type RecommendationList = Recommendation[];
export interface ListRecommendationsResponse {
  recommendations: Recommendation[];
  nextToken?: string | undefined;
}
export interface ListServicesInput {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  filterServiceType?: Service | undefined;
}
export type RegisteredServicesList = RegisteredService[];
export interface ListServicesOutput {
  nextToken?: string | undefined;
  services: (RegisteredService & { createdAt: Date; updatedAt: Date })[];
}
export interface ListTagsForResourceRequest {
  resourceArn: string;
}
export interface ListTagsForResourceResponse {
  tags: { [key: string]: string | undefined };
}
export interface ListTriggersRequest {
  agentSpaceId: string;
  status?: string | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type TriggerList = Trigger[];
export interface ListTriggersResponse {
  items: Trigger[];
  nextToken?: string | undefined;
}
export interface ListWebhooksInput {
  agentSpaceId: string;
  associationId: string;
}
export interface Webhook {
  webhookUrl: string;
  webhookType?: WebhookType | undefined;
  webhookId: string;
}
export type WebhooksList = Webhook[];
export interface ListWebhooksOutput {
  webhooks: Webhook[];
}
export type PostRegisterServiceSupportedService =
  | "dynatrace"
  | "servicenow"
  | "pagerduty"
  | "gitlab"
  | "eventChannel"
  | "mcpservernewrelic"
  | "mcpservergrafana"
  | "mcpserverdatadog"
  | "mcpserver"
  | "mcpserversplunk"
  | "azureidentity"
  | "mcpserversigv4"
  | "remoteagent"
  | "remoteagentsigv4"
  | "agentspace"
  | (string & {});
export type ClientId = redacted.Redacted<string>;
export type ExchangeParameterValue = redacted.Redacted<string>;
export type ExchangeParameters = { [key: string]: redacted.Redacted<string> | undefined };
export type ClientSecret = redacted.Redacted<string>;
export interface DynatraceOAuthClientCredentialsConfig {
  clientName?: string | undefined;
  clientId: redacted.Redacted<string>;
  exchangeParameters?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  clientSecret: redacted.Redacted<string>;
}
export type DynatraceServiceAuthorizationConfig = {
  oAuthClientCredentials: DynatraceOAuthClientCredentialsConfig;
};
export interface DynatraceServiceDetails {
  accountUrn: string;
  authorizationConfig?: DynatraceServiceAuthorizationConfig | undefined;
}
export interface ServiceNowOAuthClientCredentialsConfig {
  clientName?: string | undefined;
  clientId: redacted.Redacted<string>;
  exchangeParameters?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  clientSecret: redacted.Redacted<string>;
}
export type ServiceNowServiceAuthorizationConfig = {
  oAuthClientCredentials: ServiceNowOAuthClientCredentialsConfig;
};
export interface ServiceNowServiceDetails {
  instanceUrl: string;
  authorizationConfig?: ServiceNowServiceAuthorizationConfig | undefined;
}
export interface MCPServerAuthorizationDiscoveryConfig {
  returnToEndpoint: string;
}
export type DatadogAuthorizationConfig = {
  authorizationDiscovery: MCPServerAuthorizationDiscoveryConfig;
};
export interface DatadogServiceDetails {
  name: string;
  endpoint: string;
  description?: redacted.Redacted<string> | undefined;
  authorizationConfig: DatadogAuthorizationConfig;
}
export type OAuthScope = string;
export type Scopes = string[];
export interface MCPServerOAuthClientCredentialsConfig {
  clientName?: string | undefined;
  clientId: redacted.Redacted<string>;
  exchangeParameters?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  clientSecret: redacted.Redacted<string>;
  exchangeUrl: string;
  scopes?: string[] | undefined;
}
export interface MCPServerOAuth3LOConfig {
  clientName?: string | undefined;
  clientId: redacted.Redacted<string>;
  exchangeParameters?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  returnToEndpoint: string;
  authorizationUrl: string;
  exchangeUrl: string;
  clientSecret?: redacted.Redacted<string> | undefined;
  supportCodeChallenge?: boolean | undefined;
  scopes?: string[] | undefined;
}
export interface MCPServerAPIKeyConfig {
  apiKeyName: string;
  apiKeyValue: redacted.Redacted<string>;
  apiKeyHeader: string;
}
export type TokenValue = redacted.Redacted<string>;
export interface MCPServerBearerTokenConfig {
  tokenName: string;
  tokenValue: redacted.Redacted<string>;
  authorizationHeader?: string | undefined;
}
export interface MCPServerCustomHeadersConfig {
  headers: { [key: string]: redacted.Redacted<string> | undefined };
}
export type MCPServerAuthorizationConfig =
  | {
      oAuthClientCredentials: MCPServerOAuthClientCredentialsConfig;
      oAuth3LO?: undefined;
      apiKey?: undefined;
      bearerToken?: undefined;
      customHeaders?: undefined;
      authorizationDiscovery?: undefined;
    }
  | {
      oAuthClientCredentials?: undefined;
      oAuth3LO: MCPServerOAuth3LOConfig;
      apiKey?: undefined;
      bearerToken?: undefined;
      customHeaders?: undefined;
      authorizationDiscovery?: undefined;
    }
  | {
      oAuthClientCredentials?: undefined;
      oAuth3LO?: undefined;
      apiKey: MCPServerAPIKeyConfig;
      bearerToken?: undefined;
      customHeaders?: undefined;
      authorizationDiscovery?: undefined;
    }
  | {
      oAuthClientCredentials?: undefined;
      oAuth3LO?: undefined;
      apiKey?: undefined;
      bearerToken: MCPServerBearerTokenConfig;
      customHeaders?: undefined;
      authorizationDiscovery?: undefined;
    }
  | {
      oAuthClientCredentials?: undefined;
      oAuth3LO?: undefined;
      apiKey?: undefined;
      bearerToken?: undefined;
      customHeaders: MCPServerCustomHeadersConfig;
      authorizationDiscovery?: undefined;
    }
  | {
      oAuthClientCredentials?: undefined;
      oAuth3LO?: undefined;
      apiKey?: undefined;
      bearerToken?: undefined;
      customHeaders?: undefined;
      authorizationDiscovery: MCPServerAuthorizationDiscoveryConfig;
    };
export interface MCPServerDetails {
  name: string;
  endpoint: string;
  description?: redacted.Redacted<string> | undefined;
  authorizationConfig: MCPServerAuthorizationConfig;
}
export type GitLabTokenValue = redacted.Redacted<string>;
export interface GitLabDetails {
  targetUrl: string;
  tokenType: GitLabTokenType;
  tokenValue: redacted.Redacted<string>;
  groupId?: string | undefined;
}
export type NewRelicApiKey = redacted.Redacted<string>;
export type NewRelicApplicationIds = string[];
export type NewRelicEntityGuids = string[];
export type NewRelicAlertPolicyIds = string[];
export interface NewRelicApiKeyConfig {
  apiKey: redacted.Redacted<string>;
  accountId: string;
  region: NewRelicRegion;
  applicationIds?: string[] | undefined;
  entityGuids?: string[] | undefined;
  alertPolicyIds?: string[] | undefined;
}
export type NewRelicServiceAuthorizationConfig = { apiKey: NewRelicApiKeyConfig };
export interface NewRelicServiceDetails {
  authorizationConfig: NewRelicServiceAuthorizationConfig;
}
export type EventChannelType = "webhook" | (string & {});
export interface EventChannelDetails {
  type?: EventChannelType | undefined;
}
export interface GrafanaServiceDetails {
  name: string;
  endpoint: string;
  description?: redacted.Redacted<string> | undefined;
  authorizationConfig: MCPServerAuthorizationConfig;
}
export type PagerDutyScopes = string[];
export interface PagerDutyOAuthClientCredentialsConfig {
  clientName?: string | undefined;
  clientId: redacted.Redacted<string>;
  exchangeParameters?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  clientSecret: redacted.Redacted<string>;
}
export type PagerDutyAuthorizationConfig = {
  oAuthClientCredentials: PagerDutyOAuthClientCredentialsConfig;
};
export interface PagerDutyDetails {
  scopes: string[];
  authorizationConfig: PagerDutyAuthorizationConfig;
}
export interface MCPServerSigV4AuthorizationConfig {
  region: string;
  service: string;
  roleArn?: string | undefined;
  mcpRoleArn?: string | undefined;
  customHeaders?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export interface MCPServerSigV4ServiceDetails {
  name: string;
  endpoint: string;
  description?: redacted.Redacted<string> | undefined;
  authorizationConfig: MCPServerSigV4AuthorizationConfig;
}
export interface RemoteAgentAPIKeyConfig {
  apiKeyName: string;
  apiKeyValue: redacted.Redacted<string>;
  apiKeyHeader: string;
}
export interface RemoteAgentOAuthClientCredentialsConfig {
  clientName?: string | undefined;
  clientId: redacted.Redacted<string>;
  exchangeParameters?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  clientSecret: redacted.Redacted<string>;
  exchangeUrl: string;
  scopes?: string[] | undefined;
}
export interface RemoteAgentBearerTokenConfig {
  tokenName: string;
  tokenValue: redacted.Redacted<string>;
  authorizationHeader?: string | undefined;
}
export type RemoteAgentAuthorizationConfig =
  | { apiKey: RemoteAgentAPIKeyConfig; oAuthClientCredentials?: undefined; bearerToken?: undefined }
  | {
      apiKey?: undefined;
      oAuthClientCredentials: RemoteAgentOAuthClientCredentialsConfig;
      bearerToken?: undefined;
    }
  | {
      apiKey?: undefined;
      oAuthClientCredentials?: undefined;
      bearerToken: RemoteAgentBearerTokenConfig;
    };
export interface RemoteAgentServiceDetails {
  name: string;
  endpoint: string;
  description?: redacted.Redacted<string> | undefined;
  authorizationConfig: RemoteAgentAuthorizationConfig;
}
export interface RemoteAgentSigV4AuthorizationConfig {
  region: string;
  service: string;
  roleArn?: string | undefined;
}
export interface RemoteAgentSigV4ServiceDetails {
  name: string;
  endpoint: string;
  description?: redacted.Redacted<string> | undefined;
  authorizationConfig: RemoteAgentSigV4AuthorizationConfig;
}
export interface AgentSpaceServiceDetails {
  assumableRoleArn: string;
}
export type ServiceDetails =
  | {
      dynatrace: DynatraceServiceDetails;
      servicenow?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      eventChannel?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      azureidentity?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      dynatrace?: undefined;
      servicenow: ServiceNowServiceDetails;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      eventChannel?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      azureidentity?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpserverdatadog: DatadogServiceDetails;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      eventChannel?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      azureidentity?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver: MCPServerDetails;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      eventChannel?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      azureidentity?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab: GitLabDetails;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      eventChannel?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      azureidentity?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk: MCPServerDetails;
      mcpservernewrelic?: undefined;
      eventChannel?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      azureidentity?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic: NewRelicServiceDetails;
      eventChannel?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      azureidentity?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      eventChannel: EventChannelDetails;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      azureidentity?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      eventChannel?: undefined;
      mcpservergrafana: GrafanaServiceDetails;
      pagerduty?: undefined;
      azureidentity?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      eventChannel?: undefined;
      mcpservergrafana?: undefined;
      pagerduty: PagerDutyDetails;
      azureidentity?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      eventChannel?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      azureidentity: RegisteredAzureIdentityDetails;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      eventChannel?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      azureidentity?: undefined;
      mcpserversigv4: MCPServerSigV4ServiceDetails;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      eventChannel?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      azureidentity?: undefined;
      mcpserversigv4?: undefined;
      remoteagent: RemoteAgentServiceDetails;
      remoteagentsigv4?: undefined;
      agentspace?: undefined;
    }
  | {
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      eventChannel?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      azureidentity?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4: RemoteAgentSigV4ServiceDetails;
      agentspace?: undefined;
    }
  | {
      dynatrace?: undefined;
      servicenow?: undefined;
      mcpserverdatadog?: undefined;
      mcpserver?: undefined;
      gitlab?: undefined;
      mcpserversplunk?: undefined;
      mcpservernewrelic?: undefined;
      eventChannel?: undefined;
      mcpservergrafana?: undefined;
      pagerduty?: undefined;
      azureidentity?: undefined;
      mcpserversigv4?: undefined;
      remoteagent?: undefined;
      remoteagentsigv4?: undefined;
      agentspace: AgentSpaceServiceDetails;
    };
export type ServiceNameInput = string;
export interface RegisterServiceInput {
  service: PostRegisterServiceSupportedService;
  serviceDetails: ServiceDetails;
  kmsKeyArn?: string | undefined;
  privateConnectionName?: string | undefined;
  targetUrlPrivateConnectionName?: string | undefined;
  exchangeUrlPrivateConnectionName?: string | undefined;
  name?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface OAuthAdditionalStepDetails {
  authorizationUrl: string;
}
export type AdditionalServiceRegistrationStep = { oauth: OAuthAdditionalStepDetails };
export interface RegisterServiceOutput {
  serviceId?: string | undefined;
  additionalStep?: AdditionalServiceRegistrationStep | undefined;
  kmsKeyArn?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type ChatExecutionId = string;
export type MessageContent = string;
export type ToolUseId = string;
export type InterruptId = string;
export type ApprovalId = string;
export type ButtonText = string;
export type ApprovalActionType = "APPROVED" | "REJECTED" | (string & {});
export interface ApprovalAction {
  toolUseId?: string | undefined;
  interruptId?: string | undefined;
  approvalId?: string | undefined;
  buttonText?: string | undefined;
  action?: ApprovalActionType | undefined;
}
export interface SendMessageContext {
  currentPage?: string | undefined;
  lastMessage?: string | undefined;
  userActionResponse?: string | undefined;
  approvalAction?: ApprovalAction | undefined;
}
export type AssetIdList = string[];
export interface SendMessageRequest {
  agentSpaceId: string;
  executionId: string;
  content: string;
  context?: SendMessageContext | undefined;
  userId?: string | undefined;
  assetIds?: string[] | undefined;
  modelTier?: string | undefined;
}
export interface SendMessageResponseCreatedEvent {
  responseId?: string | undefined;
  sequenceNumber?: number | undefined;
}
export interface SendMessageResponseInProgressEvent {
  responseId?: string | undefined;
  sequenceNumber?: number | undefined;
}
export interface SendMessageUsageInfo {
  inputTokens?: number | undefined;
  outputTokens?: number | undefined;
  totalTokens?: number | undefined;
}
export interface SendMessageResponseCompletedEvent {
  responseId?: string | undefined;
  usage?: SendMessageUsageInfo | undefined;
  sequenceNumber?: number | undefined;
}
export interface SendMessageResponseFailedEvent {
  responseId?: string | undefined;
  errorCode?: string | undefined;
  errorMessage?: string | undefined;
  sequenceNumber?: number | undefined;
}
export interface SendMessageSummaryEvent {
  content?: string | undefined;
  sequenceNumber?: number | undefined;
}
export interface SendMessageHeartbeatEvent {}
export interface SendMessageContentBlockStartEvent {
  index?: number | undefined;
  type?: string | undefined;
  id?: string | undefined;
  parentId?: string | undefined;
  sequenceNumber?: number | undefined;
}
export interface SendMessageTextDelta {
  text?: string | undefined;
}
export interface SendMessageJsonDelta {
  partialJson?: string | undefined;
}
export type SendMessageContentBlockDelta =
  | { textDelta: SendMessageTextDelta; jsonDelta?: undefined }
  | { textDelta?: undefined; jsonDelta: SendMessageJsonDelta };
export interface SendMessageContentBlockDeltaEvent {
  index?: number | undefined;
  delta?: SendMessageContentBlockDelta | undefined;
  sequenceNumber?: number | undefined;
}
export interface SendMessageContentBlockStopEvent {
  index?: number | undefined;
  type?: string | undefined;
  text?: string | undefined;
  last?: boolean | undefined;
  sequenceNumber?: number | undefined;
}
export type SendMessageEvents =
  | {
      responseCreated: SendMessageResponseCreatedEvent;
      responseInProgress?: undefined;
      responseCompleted?: undefined;
      responseFailed?: undefined;
      summary?: undefined;
      heartbeat?: undefined;
      contentBlockStart?: undefined;
      contentBlockDelta?: undefined;
      contentBlockStop?: undefined;
    }
  | {
      responseCreated?: undefined;
      responseInProgress: SendMessageResponseInProgressEvent;
      responseCompleted?: undefined;
      responseFailed?: undefined;
      summary?: undefined;
      heartbeat?: undefined;
      contentBlockStart?: undefined;
      contentBlockDelta?: undefined;
      contentBlockStop?: undefined;
    }
  | {
      responseCreated?: undefined;
      responseInProgress?: undefined;
      responseCompleted: SendMessageResponseCompletedEvent;
      responseFailed?: undefined;
      summary?: undefined;
      heartbeat?: undefined;
      contentBlockStart?: undefined;
      contentBlockDelta?: undefined;
      contentBlockStop?: undefined;
    }
  | {
      responseCreated?: undefined;
      responseInProgress?: undefined;
      responseCompleted?: undefined;
      responseFailed: SendMessageResponseFailedEvent;
      summary?: undefined;
      heartbeat?: undefined;
      contentBlockStart?: undefined;
      contentBlockDelta?: undefined;
      contentBlockStop?: undefined;
    }
  | {
      responseCreated?: undefined;
      responseInProgress?: undefined;
      responseCompleted?: undefined;
      responseFailed?: undefined;
      summary: SendMessageSummaryEvent;
      heartbeat?: undefined;
      contentBlockStart?: undefined;
      contentBlockDelta?: undefined;
      contentBlockStop?: undefined;
    }
  | {
      responseCreated?: undefined;
      responseInProgress?: undefined;
      responseCompleted?: undefined;
      responseFailed?: undefined;
      summary?: undefined;
      heartbeat: SendMessageHeartbeatEvent;
      contentBlockStart?: undefined;
      contentBlockDelta?: undefined;
      contentBlockStop?: undefined;
    }
  | {
      responseCreated?: undefined;
      responseInProgress?: undefined;
      responseCompleted?: undefined;
      responseFailed?: undefined;
      summary?: undefined;
      heartbeat?: undefined;
      contentBlockStart: SendMessageContentBlockStartEvent;
      contentBlockDelta?: undefined;
      contentBlockStop?: undefined;
    }
  | {
      responseCreated?: undefined;
      responseInProgress?: undefined;
      responseCompleted?: undefined;
      responseFailed?: undefined;
      summary?: undefined;
      heartbeat?: undefined;
      contentBlockStart?: undefined;
      contentBlockDelta: SendMessageContentBlockDeltaEvent;
      contentBlockStop?: undefined;
    }
  | {
      responseCreated?: undefined;
      responseInProgress?: undefined;
      responseCompleted?: undefined;
      responseFailed?: undefined;
      summary?: undefined;
      heartbeat?: undefined;
      contentBlockStart?: undefined;
      contentBlockDelta?: undefined;
      contentBlockStop: SendMessageContentBlockStopEvent;
    };
export interface SendMessageResponse {
  events: stream.Stream<SendMessageEvents, Error, never>;
}
export interface TagResourceRequest {
  resourceArn: string;
  tags: { [key: string]: string | undefined };
}
export interface TagResourceResponse {}
export type TagKeyList = string[];
export interface UntagResourceRequest {
  resourceArn: string;
  tagKeys: string[];
}
export interface UntagResourceResponse {}
export interface UpdateAgentSpaceInput {
  agentSpaceId: string;
  name?: string | undefined;
  description?: redacted.Redacted<string> | undefined;
  locale?: string | undefined;
  preferences?: { [key: string]: boolean | undefined } | undefined;
  awsSourceMode?: AwsSourceMode | undefined;
}
export interface UpdateAgentSpaceOutput {
  agentSpace: AgentSpace;
}
export type ToolIdentifier = string;
export type ApprovalPinKey = string;
export type ApprovalPinValue = string;
export type ApprovalArgumentPins = { [key: string]: string | undefined };
export interface ApprovalPattern {
  tool: string;
  argumentPins: { [key: string]: string | undefined };
}
export type ApprovalReason = string;
export interface UpdateApprovalActionRequest {
  agentSpaceId: string;
  approvalId: string;
  action: ApprovalActionType;
  finalPattern?: ApprovalPattern | undefined;
  reason?: string | undefined;
  ttlSeconds?: number | undefined;
  singleUse?: boolean | undefined;
}
export type ApprovalStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "REVOKED"
  | "REDEEMED"
  | (string & {});
export interface UpdateApprovalActionResponse {
  approvalId: string;
  status: ApprovalStatus;
  expiresAt?: Date | undefined;
}
export interface UpdateAssetRequest {
  agentSpaceId: string;
  assetId: string;
  metadata?: any | undefined;
  content?: AssetContent | undefined;
  clientToken?: string | undefined;
}
export interface UpdateAssetResponse {
  asset: Asset;
}
export interface UpdateAssetFileRequest {
  agentSpaceId: string;
  assetId: string;
  path: string;
  content?: AssetFileBody | undefined;
  metadata?: any | undefined;
  clientToken?: string | undefined;
}
export interface UpdateAssetFileResponse {
  file: AssetFile;
}
export interface UpdateAssociationInput {
  agentSpaceId: string;
  associationId: string;
  configuration: ServiceConfiguration;
  capabilities?: { [key: string]: CapabilityConfiguration | undefined } | undefined;
  notificationPolicy?: NotificationPolicy | undefined;
}
export interface UpdateAssociationOutput {
  association: Association;
  webhook?: GenericWebhook | undefined;
}
export interface UpdateBacklogTaskRequest {
  agentSpaceId: string;
  taskId: string;
  taskStatus?: TaskStatus | undefined;
  clientToken?: string | undefined;
}
export interface UpdateBacklogTaskResponse {
  task: Task;
}
export interface UpdateChatRequest {
  agentSpaceId: string;
  executionId: string;
  summary?: string | undefined;
  archiveStatus?: ChatArchiveStatus | undefined;
  clientToken?: string | undefined;
}
export interface UpdateChatResponse {
  executionId: string;
  summary?: string | undefined;
  updatedAt: Date;
  archiveStatus: ChatArchiveStatus;
}
export interface GoalScheduleInput {
  state: SchedulerState;
}
export interface UpdateGoalRequest {
  agentSpaceId: string;
  goalId: string;
  evaluationSchedule?: GoalScheduleInput | undefined;
  clientToken?: string | undefined;
}
export interface UpdateGoalResponse {
  goal: Goal;
}
export interface UpdateOperatorAppIdpConfigInput {
  agentSpaceId: string;
  idpClientSecret?: redacted.Redacted<string> | undefined;
}
export interface UpdateOperatorAppIdpConfigOutput {
  agentSpaceId: string;
  idp: IdpAuthConfiguration;
}
export interface UpdatePrivateConnectionCertificateInput {
  name: string;
  certificate: string;
}
export interface UpdatePrivateConnectionCertificateOutput {
  name: string;
  type: PrivateConnectionType;
  resourceGatewayId?: string | undefined;
  hostAddress?: string | undefined;
  vpcId?: string | undefined;
  resourceConfigurationId?: string | undefined;
  status: PrivateConnectionStatus;
  certificateExpiryTime?: Date | undefined;
  dnsResolution?: ResourceConfigDnsResolution | undefined;
  failureMessage?: string | undefined;
}
export interface UpdateRecommendationRequest {
  agentSpaceId: string;
  recommendationId: string;
  status?: RecommendationStatus | undefined;
  additionalContext?: string | undefined;
  clientToken?: string | undefined;
}
export interface UpdateRecommendationResponse {
  recommendation: Recommendation;
}
export interface UpdateTriggerRequest {
  agentSpaceId: string;
  triggerId: string;
  status?: string | undefined;
  clientToken?: string | undefined;
}
export interface UpdateTriggerResponse {
  trigger: Trigger;
}
export interface ValidateAwsAssociationsInput {
  agentSpaceId: string;
}
export interface ValidateAwsAssociationsOutput {}
export type ConflictExceptionReason = "CHAT_ARCHIVED" | (string & {});
export interface ValidationExceptionField {
  path: string;
  message: string;
}
export type ValidationExceptionFieldList = ValidationExceptionField[];
export type AssociateServiceError =
  | ConflictException
  | InternalServerException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | AccessDeniedException
  | ContentSizeExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Adds a specific service association to an AgentSpace. It overwrites the existing association of the same service. Returns 201 Created on success.
 */
export const associateService: API.OperationMethod<
  AssociateServiceInput & RegionInput,
  AssociateServiceOutput,
  AssociateServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<AssociateServiceInput>,
  output: __S(193, __c6, 1) as any as S.Schema<AssociateServiceOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateService",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "AssociateService",
}));

export type CreateAgentSpaceError =
  | ConflictException
  | InternalServerException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | ValidationException
  | AccessDeniedException
  | ContentSizeExceededException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Creates a new AgentSpace with the specified name and description. Duplicate space names are allowed.
 */
export const createAgentSpace: API.OperationMethod<
  CreateAgentSpaceInput & RegionInput,
  CreateAgentSpaceOutput,
  CreateAgentSpaceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c7, 0) as any as S.Schema<CreateAgentSpaceInput>,
  output: __S(288, __c9, 0) as any as S.Schema<CreateAgentSpaceOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAgentSpace",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "CreateAgentSpace",
}));

export type CreateAssetError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | ContentSizeExceededException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Creates a new asset in the specified agent space
 */
export const createAsset: API.OperationMethod<
  CreateAssetRequest & RegionInput,
  CreateAssetResponse,
  CreateAssetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c11, 0) as any as S.Schema<CreateAssetRequest>,
  output: __S(448, __c14, 0) as any as S.Schema<CreateAssetResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAsset",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "CreateAsset",
}));

export type CreateAssetFileError =
  | AccessDeniedException
  | ConflictException
  | ContentSizeExceededException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Creates a file in an asset
 */
export const createAssetFile: API.OperationMethod<
  CreateAssetFileRequest & RegionInput,
  CreateAssetFileResponse,
  CreateAssetFileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c17, 0) as any as S.Schema<CreateAssetFileRequest>,
  output: __S(577, __c18, 1) as any as S.Schema<CreateAssetFileResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAssetFile",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "CreateAssetFile",
}));

export type CreateBacklogTaskError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Creates a new backlog task in the specified agent space
 */
export const createBacklogTask: API.OperationMethod<
  CreateBacklogTaskRequest & RegionInput,
  CreateBacklogTaskResponse,
  CreateBacklogTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c19, 0) as any as S.Schema<CreateBacklogTaskRequest>,
  output: __S(672, __c21, 0) as any as S.Schema<CreateBacklogTaskResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateBacklogTask",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "CreateBacklogTask",
}));

export type CreateChatError =
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | AccessDeniedException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Creates a new chat execution in the specified agent space
 */
export const createChat: API.OperationMethod<
  CreateChatRequest & RegionInput,
  CreateChatResponse,
  CreateChatError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(704, __c22, 0) as any as S.Schema<CreateChatRequest>,
  output: __S(705, __c22, 1) as any as S.Schema<CreateChatResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateChat",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "CreateChat",
}));

export type CreatePrivateConnectionError =
  | AccessDeniedException
  | InternalServerException
  | InvalidParameterException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Creates a Private Connection to a target resource.
 */
export const createPrivateConnection: API.OperationMethod<
  CreatePrivateConnectionInput & RegionInput,
  CreatePrivateConnectionOutput,
  CreatePrivateConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(739, __c23, 3) as any as S.Schema<CreatePrivateConnectionInput>,
  output: __S(768, __c24, 0) as any as S.Schema<CreatePrivateConnectionOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreatePrivateConnection",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "CreatePrivateConnection",
}));

export type CreateTriggerError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Creates a new Trigger in the specified agent space
 */
export const createTrigger: API.OperationMethod<
  CreateTriggerRequest & RegionInput,
  CreateTriggerResponse,
  CreateTriggerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c25, 0) as any as S.Schema<CreateTriggerRequest>,
  output: __S(864, __c27, 0) as any as S.Schema<CreateTriggerResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateTrigger",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "CreateTrigger",
}));

export type DeleteAgentSpaceError =
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes an AgentSpace. This operation is idempotent and returns a 204 No Content response on success.
 */
export const deleteAgentSpace: API.OperationMethod<
  DeleteAgentSpaceInput & RegionInput,
  DeleteAgentSpaceOutput,
  DeleteAgentSpaceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(896, __c28, 0) as any as S.Schema<DeleteAgentSpaceInput>,
  output: __S(64, __c2, 0) as any as S.Schema<DeleteAgentSpaceOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAgentSpace",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "DeleteAgentSpace",
}));

export type DeleteAssetError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Deletes an asset and all its files from the specified agent space
 */
export const deleteAsset: API.OperationMethod<
  DeleteAssetRequest & RegionInput,
  DeleteAssetResponse,
  DeleteAssetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(928, __c29, 0) as any as S.Schema<DeleteAssetRequest>,
  output: __S(64, __c2, 0) as any as S.Schema<DeleteAssetResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAsset",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "DeleteAsset",
}));

export type DeleteAssetFileError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Deletes a file from an asset
 */
export const deleteAssetFile: API.OperationMethod<
  DeleteAssetFileRequest & RegionInput,
  DeleteAssetFileResponse,
  DeleteAssetFileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(960, __c30, 0) as any as S.Schema<DeleteAssetFileRequest>,
  output: __S(64, __c2, 0) as any as S.Schema<DeleteAssetFileResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAssetFile",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "DeleteAssetFile",
}));

export type DeletePrivateConnectionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a Private Connection. The deletion is asynchronous and returns DELETE_IN_PROGRESS status.
 */
export const deletePrivateConnection: API.OperationMethod<
  DeletePrivateConnectionInput & RegionInput,
  DeletePrivateConnectionOutput,
  DeletePrivateConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(992, __c31, 0) as any as S.Schema<DeletePrivateConnectionInput>,
  output: __S(993, __c31, 1) as any as S.Schema<DeletePrivateConnectionOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeletePrivateConnection",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "DeletePrivateConnection",
}));

export type DeleteTriggerError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Deletes a Trigger from the specified agent space
 */
export const deleteTrigger: API.OperationMethod<
  DeleteTriggerRequest & RegionInput,
  DeleteTriggerResponse,
  DeleteTriggerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1024, __c32, 0) as any as S.Schema<DeleteTriggerRequest>,
  output: __S(64, __c2, 0) as any as S.Schema<DeleteTriggerResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteTrigger",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "DeleteTrigger",
}));

export type DeregisterServiceError =
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Deregister a service
 */
export const deregisterService: API.OperationMethod<
  DeregisterServiceInput & RegionInput,
  DeregisterServiceOutput,
  DeregisterServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1056, __c33, 0) as any as S.Schema<DeregisterServiceInput>,
  output: __S(64, __c2, 0) as any as S.Schema<DeregisterServiceOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeregisterService",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "DeregisterService",
}));

export type DescribePrivateConnectionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves details of an existing Private Connection.
 */
export const describePrivateConnection: API.OperationMethod<
  DescribePrivateConnectionInput & RegionInput,
  DescribePrivateConnectionOutput,
  DescribePrivateConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1088, __c34, 0) as any as S.Schema<DescribePrivateConnectionInput>,
  output: __S(768, __c24, 0) as any as S.Schema<DescribePrivateConnectionOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribePrivateConnection",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "DescribePrivateConnection",
}));

export type DisableOperatorAppError =
  | IdentityCenterServiceException
  | InternalServerException
  | ValidationException
  | AccessDeniedException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Disable the Operator App for the specified AgentSpace
 */
export const disableOperatorApp: API.OperationMethod<
  DisableOperatorAppInput & RegionInput,
  DisableOperatorAppResponse,
  DisableOperatorAppError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1120, __c35, 0) as any as S.Schema<DisableOperatorAppInput>,
  output: __S(64, __c2, 0) as any as S.Schema<DisableOperatorAppResponse>,
  errors: [IdentityCenterServiceException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisableOperatorApp",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "DisableOperatorApp",
}));

export type DisassociateServiceError =
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a specific service association from an AgentSpace. This operation is idempotent and returns a 204 No Content response on success.
 */
export const disassociateService: API.OperationMethod<
  DisassociateServiceInput & RegionInput,
  DisassociateServiceOutput,
  DisassociateServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1152, __c36, 0) as any as S.Schema<DisassociateServiceInput>,
  output: __S(64, __c2, 0) as any as S.Schema<DisassociateServiceOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateService",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "DisassociateService",
}));

export type EnableOperatorAppError =
  | IdentityCenterServiceException
  | InternalServerException
  | ValidationException
  | AccessDeniedException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Enable the Operator App to access the given AgentSpace
 */
export const enableOperatorApp: API.OperationMethod<
  EnableOperatorAppInput & RegionInput,
  EnableOperatorAppOutput,
  EnableOperatorAppError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1184, __c37, 0) as any as S.Schema<EnableOperatorAppInput>,
  output: __S(1185, __c37, 1) as any as S.Schema<EnableOperatorAppOutput>,
  errors: [IdentityCenterServiceException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "EnableOperatorApp",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "EnableOperatorApp",
}));

export type GetAccountUsageError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Retrieves monthly account usage metrics and limits for the AWS account.
 */
export const getAccountUsage: API.OperationMethod<
  GetAccountUsageInput & RegionInput,
  GetAccountUsageOutput,
  GetAccountUsageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1280, __c40, 0) as any as S.Schema<GetAccountUsageInput>,
  output: __S(1282, __c40, 2) as any as S.Schema<GetAccountUsageOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAccountUsage",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "GetAccountUsage",
}));

export type GetAgentSpaceError =
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves detailed information about a specific AgentSpace.
 */
export const getAgentSpace: API.OperationMethod<
  GetAgentSpaceInput & RegionInput,
  GetAgentSpaceOutput,
  GetAgentSpaceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1312, __c41, 0) as any as S.Schema<GetAgentSpaceInput>,
  output: __S(288, __c9, 0) as any as S.Schema<GetAgentSpaceOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAgentSpace",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "GetAgentSpace",
}));

export type GetAssetError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Gets an asset from the specified agent space
 */
export const getAsset: API.OperationMethod<
  GetAssetRequest & RegionInput,
  GetAssetResponse,
  GetAssetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1344, __c42, 0) as any as S.Schema<GetAssetRequest>,
  output: __S(448, __c14, 0) as any as S.Schema<GetAssetResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAsset",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "GetAsset",
}));

export type GetAssetContentError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Gets an asset's content as a zip bundle
 */
export const getAssetContent: API.OperationMethod<
  GetAssetContentRequest & RegionInput,
  GetAssetContentResponse,
  GetAssetContentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1376, __c43, 0) as any as S.Schema<GetAssetContentRequest>,
  output: __S(1377, __c43, 1) as any as S.Schema<GetAssetContentResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAssetContent",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "GetAssetContent",
}));

export type GetAssetFileError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Gets a file from an asset
 */
export const getAssetFile: API.OperationMethod<
  GetAssetFileRequest & RegionInput,
  GetAssetFileResponse,
  GetAssetFileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1408, __c44, 0) as any as S.Schema<GetAssetFileRequest>,
  output: __S(577, __c18, 1) as any as S.Schema<GetAssetFileResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAssetFile",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "GetAssetFile",
}));

export type GetAssociationError =
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves given associations configured for a specific AgentSpace.
 */
export const getAssociation: API.OperationMethod<
  GetAssociationInput & RegionInput,
  GetAssociationOutput,
  GetAssociationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1440, __c45, 0) as any as S.Schema<GetAssociationInput>,
  output: __S(1441, __c45, 1) as any as S.Schema<GetAssociationOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAssociation",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "GetAssociation",
}));

export type GetBacklogTaskError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Gets a backlog task for the specified agent space and task id
 */
export const getBacklogTask: API.OperationMethod<
  GetBacklogTaskRequest & RegionInput,
  GetBacklogTaskResponse,
  GetBacklogTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1472, __c46, 0) as any as S.Schema<GetBacklogTaskRequest>,
  output: __S(672, __c21, 0) as any as S.Schema<GetBacklogTaskResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetBacklogTask",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "GetBacklogTask",
}));

export type GetChatError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Retrieves the details of a chat execution, including its execution ID, summary, timestamps, and archive status.
 */
export const getChat: API.OperationMethod<
  GetChatRequest & RegionInput,
  GetChatResponse,
  GetChatError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1504, __c47, 0) as any as S.Schema<GetChatRequest>,
  output: __S(1505, __c47, 1) as any as S.Schema<GetChatResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetChat",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "GetChat",
}));

export type GetOperatorAppError =
  | InternalServerException
  | ValidationException
  | AccessDeniedException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Get the full auth configuration of operator including any enabled auth flow
 */
export const getOperatorApp: API.OperationMethod<
  GetOperatorAppInput & RegionInput,
  GetOperatorAppOutput,
  GetOperatorAppError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1536, __c48, 0) as any as S.Schema<GetOperatorAppInput>,
  output: __S(1537, __c48, 1) as any as S.Schema<GetOperatorAppOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOperatorApp",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "GetOperatorApp",
}));

export type GetRecommendationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Retrieves a specific recommendation by its ID
 */
export const getRecommendation: API.OperationMethod<
  GetRecommendationRequest & RegionInput,
  GetRecommendationResponse,
  GetRecommendationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1568, __c49, 0) as any as S.Schema<GetRecommendationRequest>,
  output: __S(1632, __c51, 0) as any as S.Schema<GetRecommendationResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRecommendation",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "GetRecommendation",
}));

export type GetServiceError =
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves given service by it's unique identifier
 */
export const getService: API.OperationMethod<
  GetServiceInput & RegionInput,
  GetServiceOutput,
  GetServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1664, __c52, 0) as any as S.Schema<GetServiceInput>,
  output: __S(1665, __c52, 1) as any as S.Schema<GetServiceOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetService",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "GetService",
}));

export type GetTriggerError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Gets a Trigger from the specified agent space
 */
export const getTrigger: API.OperationMethod<
  GetTriggerRequest & RegionInput,
  GetTriggerResponse,
  GetTriggerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1760, __c55, 0) as any as S.Schema<GetTriggerRequest>,
  output: __S(864, __c27, 0) as any as S.Schema<GetTriggerResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTrigger",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "GetTrigger",
}));

export type ListAgentSpacesError =
  | InternalServerException
  | ValidationException
  | AccessDeniedException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists all AgentSpaces with optional pagination.
 */
export const listAgentSpaces: API.PaginatedOperationMethod<
  ListAgentSpacesInput & RegionInput,
  ListAgentSpacesOutput,
  ListAgentSpacesError,
  Credentials | HttpClient.HttpClient,
  AgentSpace
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1792, __c56, 0) as any as S.Schema<ListAgentSpacesInput>,
  output: __S(1794, __c56, 2) as any as S.Schema<ListAgentSpacesOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAgentSpaces",
  endpointHostPrefix: "cp.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "agentSpaces",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAgentSpaces",
})) as any;

export type ListAssetFilesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Lists files in an asset
 */
export const listAssetFiles: API.PaginatedOperationMethod<
  ListAssetFilesRequest & RegionInput,
  ListAssetFilesResponse,
  ListAssetFilesError,
  Credentials | HttpClient.HttpClient,
  AssetFileSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1824, __c57, 0) as any as S.Schema<ListAssetFilesRequest>,
  output: __S(1827, __c57, 3) as any as S.Schema<ListAssetFilesResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssetFiles",
  endpointHostPrefix: "dp.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssetFiles",
})) as any;

export type ListAssetsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Lists assets in the specified agent space
 */
export const listAssets: API.PaginatedOperationMethod<
  ListAssetsRequest & RegionInput,
  ListAssetsResponse,
  ListAssetsError,
  Credentials | HttpClient.HttpClient,
  Asset
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1856, __c58, 0) as any as S.Schema<ListAssetsRequest>,
  output: __S(1858, __c58, 2) as any as S.Schema<ListAssetsResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssets",
  endpointHostPrefix: "dp.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssets",
})) as any;

export type ListAssetTypesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Lists the supported asset types
 */
export const listAssetTypes: API.PaginatedOperationMethod<
  ListAssetTypesRequest & RegionInput,
  ListAssetTypesResponse,
  ListAssetTypesError,
  Credentials | HttpClient.HttpClient,
  AssetTypeSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1888, __c59, 0) as any as S.Schema<ListAssetTypesRequest>,
  output: __S(1891, __c59, 3) as any as S.Schema<ListAssetTypesResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssetTypes",
  endpointHostPrefix: "dp.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssetTypes",
})) as any;

export type ListAssetVersionsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Lists versions of an asset in the specified agent space
 */
export const listAssetVersions: API.PaginatedOperationMethod<
  ListAssetVersionsRequest & RegionInput,
  ListAssetVersionsResponse,
  ListAssetVersionsError,
  Credentials | HttpClient.HttpClient,
  AssetVersionMetadata
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1920, __c60, 0) as any as S.Schema<ListAssetVersionsRequest>,
  output: __S(1923, __c60, 3) as any as S.Schema<ListAssetVersionsResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssetVersions",
  endpointHostPrefix: "dp.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssetVersions",
})) as any;

export type ListAssociationsError =
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * List all associations for given AgentSpace
 */
export const listAssociations: API.PaginatedOperationMethod<
  ListAssociationsInput & RegionInput,
  ListAssociationsOutput,
  ListAssociationsError,
  Credentials | HttpClient.HttpClient,
  Association
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1952, __c61, 0) as any as S.Schema<ListAssociationsInput>,
  output: __S(1954, __c61, 2) as any as S.Schema<ListAssociationsOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssociations",
  endpointHostPrefix: "cp.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "associations",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssociations",
})) as any;

export type ListBacklogTasksError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Lists backlog tasks in the specified agent space with optional filtering and sorting
 */
export const listBacklogTasks: API.PaginatedOperationMethod<
  ListBacklogTasksRequest & RegionInput,
  ListBacklogTasksResponse,
  ListBacklogTasksError,
  Credentials | HttpClient.HttpClient,
  Task
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1985, __c62, 1) as any as S.Schema<ListBacklogTasksRequest>,
  output: __S(1987, __c62, 3) as any as S.Schema<ListBacklogTasksResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListBacklogTasks",
  endpointHostPrefix: "dp.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "tasks",
    pageSize: "limit",
  } as const,
  telemetry: TELEMETRY,
  span: "ListBacklogTasks",
})) as any;

export type ListChatsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Retrieves a paginated list of the user's recent chat executions
 */
export const listChats: API.OperationMethod<
  ListChatsRequest & RegionInput,
  ListChatsResponse,
  ListChatsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2016, __c63, 0) as any as S.Schema<ListChatsRequest>,
  output: __S(2019, __c63, 3) as any as S.Schema<ListChatsResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListChats",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "ListChats",
}));

export type ListExecutionsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | ContentSizeExceededException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * List executions
 */
export const listExecutions: API.PaginatedOperationMethod<
  ListExecutionsRequest & RegionInput,
  ListExecutionsResponse,
  ListExecutionsError,
  Credentials | HttpClient.HttpClient,
  Execution
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2048, __c64, 0) as any as S.Schema<ListExecutionsRequest>,
  output: __S(2051, __c64, 3) as any as S.Schema<ListExecutionsResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListExecutions",
  endpointHostPrefix: "dp.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "executions",
    pageSize: "limit",
  } as const,
  telemetry: TELEMETRY,
  span: "ListExecutions",
})) as any;

export type ListGoalsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Lists goals in the specified agent space with optional filtering
 */
export const listGoals: API.PaginatedOperationMethod<
  ListGoalsRequest & RegionInput,
  ListGoalsResponse,
  ListGoalsError,
  Credentials | HttpClient.HttpClient,
  Goal
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2080, __c65, 0) as any as S.Schema<ListGoalsRequest>,
  output: __S(2082, __c65, 2) as any as S.Schema<ListGoalsResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListGoals",
  endpointHostPrefix: "dp.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "goals",
    pageSize: "limit",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGoals",
})) as any;

export type ListJournalRecordsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | ContentSizeExceededException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * List journal records for a specific execution
 */
export const listJournalRecords: API.PaginatedOperationMethod<
  ListJournalRecordsRequest & RegionInput,
  ListJournalRecordsResponse,
  ListJournalRecordsError,
  Credentials | HttpClient.HttpClient,
  JournalRecord
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2144, __c67, 0) as any as S.Schema<ListJournalRecordsRequest>,
  output: __S(2148, __c67, 4) as any as S.Schema<ListJournalRecordsResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListJournalRecords",
  endpointHostPrefix: "dp.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "records",
    pageSize: "limit",
  } as const,
  telemetry: TELEMETRY,
  span: "ListJournalRecords",
})) as any;

export type ListPendingMessagesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * List pending messages for a specific execution.
 */
export const listPendingMessages: API.OperationMethod<
  ListPendingMessagesRequest & RegionInput,
  ListPendingMessagesResponse,
  ListPendingMessagesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2176, __c68, 0) as any as S.Schema<ListPendingMessagesRequest>,
  output: __S(2184, __c68, 8) as any as S.Schema<ListPendingMessagesResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPendingMessages",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "ListPendingMessages",
}));

export type ListPrivateConnectionsError =
  | AccessDeniedException
  | InternalServerException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists all Private Connections in the caller's account.
 */
export const listPrivateConnections: API.OperationMethod<
  ListPrivateConnectionsInput & RegionInput,
  ListPrivateConnectionsOutput,
  ListPrivateConnectionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2208, __c69, 0) as any as S.Schema<ListPrivateConnectionsInput>,
  output: __S(2210, __c69, 2) as any as S.Schema<ListPrivateConnectionsOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPrivateConnections",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "ListPrivateConnections",
}));

export type ListRecommendationsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Lists recommendations for the specified agent space
 */
export const listRecommendations: API.OperationMethod<
  ListRecommendationsRequest & RegionInput,
  ListRecommendationsResponse,
  ListRecommendationsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2272, __c71, 0) as any as S.Schema<ListRecommendationsRequest>,
  output: __S(2274, __c71, 2) as any as S.Schema<ListRecommendationsResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRecommendations",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "ListRecommendations",
}));

export type ListServicesError =
  | InternalServerException
  | ValidationException
  | AccessDeniedException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * List a list of registered service on the account level.
 */
export const listServices: API.PaginatedOperationMethod<
  ListServicesInput & RegionInput,
  ListServicesOutput,
  ListServicesError,
  Credentials | HttpClient.HttpClient,
  RegisteredService
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2304, __c72, 0) as any as S.Schema<ListServicesInput>,
  output: __S(2306, __c72, 2) as any as S.Schema<ListServicesOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListServices",
  endpointHostPrefix: "cp.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "services",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListServices",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists tags for the specified AWS DevOps Agent resource.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2336, __c73, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(2337, __c73, 1) as any as S.Schema<ListTagsForResourceResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type ListTriggersError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Lists Triggers in the specified agent space
 */
export const listTriggers: API.PaginatedOperationMethod<
  ListTriggersRequest & RegionInput,
  ListTriggersResponse,
  ListTriggersError,
  Credentials | HttpClient.HttpClient,
  Trigger
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2368, __c74, 0) as any as S.Schema<ListTriggersRequest>,
  output: __S(2370, __c74, 2) as any as S.Schema<ListTriggersResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTriggers",
  endpointHostPrefix: "dp.",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTriggers",
})) as any;

export type ListWebhooksError =
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * List all webhooks for given Association
 */
export const listWebhooks: API.OperationMethod<
  ListWebhooksInput & RegionInput,
  ListWebhooksOutput,
  ListWebhooksError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2400, __c75, 0) as any as S.Schema<ListWebhooksInput>,
  output: __S(2403, __c75, 3) as any as S.Schema<ListWebhooksOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListWebhooks",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "ListWebhooks",
}));

export type RegisterServiceError =
  | InternalServerException
  | InvalidParameterException
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | ConflictException
  | ContentSizeExceededException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * This operation registers the specified service
 */
export const registerService: API.OperationMethod<
  RegisterServiceInput & RegionInput,
  RegisterServiceOutput,
  RegisterServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2459, __c76, 27) as any as S.Schema<RegisterServiceInput>,
  output: __S(2462, __c76, 30) as any as S.Schema<RegisterServiceOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RegisterService",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "RegisterService",
}));

export type SendMessageError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | ContentSizeExceededException
  | InvalidParameterException
  | CommonErrors;
/**
 * Sends a chat message and streams the response for the specified agent space execution
 */
export const sendMessage: API.OperationMethod<
  SendMessageRequest & RegionInput,
  SendMessageResponse,
  SendMessageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2466, __c77, 2) as any as S.Schema<SendMessageRequest>,
  output: __S(2479, __c77, 15) as any as S.Schema<SendMessageResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SendMessage",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "SendMessage",
}));

export type TagResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Adds or overwrites tags for the specified AWS DevOps Agent resource.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2496, __c78, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(64, __c2, 0) as any as S.Schema<TagResourceResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagResource",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type UntagResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Removes tags from the specified AWS DevOps Agent resource.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2528, __c79, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(64, __c2, 0) as any as S.Schema<UntagResourceResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateAgentSpaceError =
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Updates the information of an existing AgentSpace.
 */
export const updateAgentSpace: API.OperationMethod<
  UpdateAgentSpaceInput & RegionInput,
  UpdateAgentSpaceOutput,
  UpdateAgentSpaceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2560, __c80, 0) as any as S.Schema<UpdateAgentSpaceInput>,
  output: __S(2561, __c80, 1) as any as S.Schema<UpdateAgentSpaceOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAgentSpace",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "UpdateAgentSpace",
}));

export type UpdateApprovalActionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | ContentSizeExceededException
  | InvalidParameterException
  | CommonErrors;
/**
 * Updates an approval request with the terminal decision (APPROVED or REJECTED). A single operation handles both verbs via the action enum.
 */
export const updateApprovalAction: API.OperationMethod<
  UpdateApprovalActionRequest & RegionInput,
  UpdateApprovalActionResponse,
  UpdateApprovalActionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2593, __c81, 1) as any as S.Schema<UpdateApprovalActionRequest>,
  output: __S(2594, __c81, 2) as any as S.Schema<UpdateApprovalActionResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateApprovalAction",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "UpdateApprovalAction",
}));

export type UpdateAssetError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Updates an asset in the specified agent space
 */
export const updateAsset: API.OperationMethod<
  UpdateAssetRequest & RegionInput,
  UpdateAssetResponse,
  UpdateAssetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2624, __c82, 0) as any as S.Schema<UpdateAssetRequest>,
  output: __S(448, __c14, 0) as any as S.Schema<UpdateAssetResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAsset",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "UpdateAsset",
}));

export type UpdateAssetFileError =
  | AccessDeniedException
  | ConflictException
  | ContentSizeExceededException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Updates a file in an asset
 */
export const updateAssetFile: API.OperationMethod<
  UpdateAssetFileRequest & RegionInput,
  UpdateAssetFileResponse,
  UpdateAssetFileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2656, __c83, 0) as any as S.Schema<UpdateAssetFileRequest>,
  output: __S(577, __c18, 1) as any as S.Schema<UpdateAssetFileResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAssetFile",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "UpdateAssetFile",
}));

export type UpdateAssociationError =
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | AccessDeniedException
  | ContentSizeExceededException
  | InvalidParameterException
  | ThrottlingException
  | CommonErrors;
/**
 * Partially updates the configuration of an existing service association for an AgentSpace. Present fields are fully replaced; absent fields are left unchanged. Returns 200 OK on success.
 */
export const updateAssociation: API.OperationMethod<
  UpdateAssociationInput & RegionInput,
  UpdateAssociationOutput,
  UpdateAssociationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2688, __c84, 0) as any as S.Schema<UpdateAssociationInput>,
  output: __S(193, __c6, 1) as any as S.Schema<UpdateAssociationOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAssociation",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "UpdateAssociation",
}));

export type UpdateBacklogTaskError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Update an existing backlog task.
 */
export const updateBacklogTask: API.OperationMethod<
  UpdateBacklogTaskRequest & RegionInput,
  UpdateBacklogTaskResponse,
  UpdateBacklogTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2720, __c85, 0) as any as S.Schema<UpdateBacklogTaskRequest>,
  output: __S(672, __c21, 0) as any as S.Schema<UpdateBacklogTaskResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateBacklogTask",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "UpdateBacklogTask",
}));

export type UpdateChatError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Updates a chat execution. You can use this operation to change the chat execution's summary or to archive or unarchive it.
 *
 * Archiving a chat execution hides it from the default chat list. Unarchiving a chat execution restores it to the default chat list.
 */
export const updateChat: API.OperationMethod<
  UpdateChatRequest & RegionInput,
  UpdateChatResponse,
  UpdateChatError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2752, __c86, 0) as any as S.Schema<UpdateChatRequest>,
  output: __S(2753, __c86, 1) as any as S.Schema<UpdateChatResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateChat",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "UpdateChat",
}));

export type UpdateGoalError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Update an existing goal
 */
export const updateGoal: API.OperationMethod<
  UpdateGoalRequest & RegionInput,
  UpdateGoalResponse,
  UpdateGoalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2785, __c87, 1) as any as S.Schema<UpdateGoalRequest>,
  output: __S(2786, __c87, 2) as any as S.Schema<UpdateGoalResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateGoal",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "UpdateGoal",
}));

export type UpdateOperatorAppIdpConfigError =
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Update the external Identity Provider configuration for the Operator App
 */
export const updateOperatorAppIdpConfig: API.OperationMethod<
  UpdateOperatorAppIdpConfigInput & RegionInput,
  UpdateOperatorAppIdpConfigOutput,
  UpdateOperatorAppIdpConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2816, __c88, 0) as any as S.Schema<UpdateOperatorAppIdpConfigInput>,
  output: __S(2817, __c88, 1) as any as S.Schema<UpdateOperatorAppIdpConfigOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateOperatorAppIdpConfig",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "UpdateOperatorAppIdpConfig",
}));

export type UpdatePrivateConnectionCertificateError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Updates the certificate associated with a Private Connection.
 */
export const updatePrivateConnectionCertificate: API.OperationMethod<
  UpdatePrivateConnectionCertificateInput & RegionInput,
  UpdatePrivateConnectionCertificateOutput,
  UpdatePrivateConnectionCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2848, __c89, 0) as any as S.Schema<UpdatePrivateConnectionCertificateInput>,
  output: __S(2240, __c70, 0) as any as S.Schema<UpdatePrivateConnectionCertificateOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdatePrivateConnectionCertificate",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "UpdatePrivateConnectionCertificate",
}));

export type UpdateRecommendationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Updates an existing recommendation with new content, status, or metadata
 */
export const updateRecommendation: API.OperationMethod<
  UpdateRecommendationRequest & RegionInput,
  UpdateRecommendationResponse,
  UpdateRecommendationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2880, __c90, 0) as any as S.Schema<UpdateRecommendationRequest>,
  output: __S(1632, __c51, 0) as any as S.Schema<UpdateRecommendationResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateRecommendation",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "UpdateRecommendation",
}));

export type UpdateTriggerError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | CommonErrors;
/**
 * Updates the status of an existing Trigger
 */
export const updateTrigger: API.OperationMethod<
  UpdateTriggerRequest & RegionInput,
  UpdateTriggerResponse,
  UpdateTriggerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2912, __c91, 0) as any as S.Schema<UpdateTriggerRequest>,
  output: __S(864, __c27, 0) as any as S.Schema<UpdateTriggerResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateTrigger",
  endpointHostPrefix: "dp.",
  telemetry: TELEMETRY,
  span: "UpdateTrigger",
}));

export type ValidateAwsAssociationsError =
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | ConflictException
  | ContentSizeExceededException
  | InvalidParameterException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Validates an aws association and set status and returns a 204 No Content response on success.
 */
export const validateAwsAssociations: API.OperationMethod<
  ValidateAwsAssociationsInput & RegionInput,
  ValidateAwsAssociationsOutput,
  ValidateAwsAssociationsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2944, __c92, 0) as any as S.Schema<ValidateAwsAssociationsInput>,
  output: __S(64, __c2, 0) as any as S.Schema<ValidateAwsAssociationsOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    ContentSizeExceededException,
    InternalServerException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ValidateAwsAssociations",
  endpointHostPrefix: "cp.",
  telemetry: TELEMETRY,
  span: "ValidateAwsAssociations",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          serviceId: S.String,
          configuration: __S(159, __c4, 31),
          capabilities: S.optional(__S(164, __c5, 4)),
          notificationPolicy: S.optional(__S(166, __c5, 6)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v1/agentspaces/{agentSpaceId}/associations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AssociateServiceInput" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "MCPServerSplunkConfiguration" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          accountId: S.String,
          accountType: S.String,
          assumableRoleArn: S.String,
          externalId: S.optional(S.String),
          agentElevatedRoleArn: S.optional(S.String),
          agentElevatedRoleArnStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "SourceAwsConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({ organizationalUnitId: S.String, accountIds: S.optional(__S(32, __c1, 0)) }),
      ).annotate({ identifier: "SourceAwsOrgUnit" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          reasonCode: S.String,
          accountCount: S.Number,
          accountIds: __S(32, __c1, 0),
          message: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "OrgSourceIssue" });
    case 3:
      return S.Array(__S(130, __c4, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          deployedAccountCount: S.optional(S.Number),
          issues: S.optional(__S(131, __c4, 3)),
          lastEvaluatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "OrgSourceDeploymentState" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          accountType: S.String,
          organizationalUnit: __S(129, __c4, 1),
          deploymentState: S.optional(__S(132, __c4, 4)),
        }),
      ).annotate({ identifier: "SourceAwsOrgConfiguration" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          assumableRoleArn: S.String,
          accountId: S.String,
          accountType: S.String,
          agentElevatedRoleArn: S.optional(S.String),
          agentElevatedRoleArnStatus: S.optional(S.String),
          serviceManagementRoleArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "AWSConfiguration" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          repoName: S.String,
          repoId: S.String,
          owner: S.String,
          ownerType: S.String,
          instanceIdentifier: S.optional(S.String),
          runtimeRoleArn: S.optional(S.String),
          releaseManagementAssociationId: S.optional(S.String),
        }),
      ).annotate({ identifier: "GitHubConfiguration" });
    case 8:
      return S.suspend(() =>
        S.Struct({ channelName: S.optional(S.String), channelId: S.String }),
      ).annotate({ identifier: "SlackChannel" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          opsOncallTarget: __S(136, __c4, 8),
          opsSRETarget: S.optional(__S(136, __c4, 8)),
        }),
      ).annotate({ identifier: "SlackTransmissionTarget" });
    case 10:
      return S.suspend(() =>
        S.Struct({ roleArn: S.String, enabled: S.optional(S.Boolean) }),
      ).annotate({ identifier: "SlackBidirectionalConfiguration" });
    case 11:
      return S.suspend(() =>
        S.Struct({
          workspaceId: S.String,
          workspaceName: S.String,
          transmissionTarget: __S(137, __c4, 9),
          bidirectional: S.optional(__S(138, __c4, 10)),
        }),
      ).annotate({ identifier: "SlackConfiguration" });
    case 12:
      return S.suspend(() =>
        S.Struct({ envId: S.String, resources: S.optional(__S(32, __c1, 0)) }),
      ).annotate({ identifier: "DynatraceConfiguration" });
    case 13:
      return S.suspend(() =>
        S.Struct({ instanceId: S.optional(S.String), authScopes: S.optional(__S(32, __c1, 0)) }),
      ).annotate({ identifier: "ServiceNowConfiguration" });
    case 14:
      return S.suspend(() => S.Struct({ accountId: S.String, endpoint: S.String })).annotate({
        identifier: "MCPServerNewRelicConfiguration",
      });
    case 15:
      return S.suspend(() =>
        S.Struct({ name: S.String, toolClassification: S.optional(S.String) }),
      ).annotate({ identifier: "MCPToolDetail" });
    case 16:
      return S.Array(__S(143, __c4, 15));
    case 17:
      return S.suspend(() =>
        S.Struct({ enabledElevatedTools: S.optional(__S(144, __c4, 16)) }),
      ).annotate({ identifier: "MCPServerDatadogConfiguration" });
    case 18:
      return S.suspend(() =>
        S.Struct({ tools: __S(32, __c1, 0), toolDetails: S.optional(__S(144, __c4, 16)) }),
      ).annotate({ identifier: "MCPServerConfiguration" });
    case 19:
      return S.suspend(() =>
        S.Struct({
          projectId: S.String,
          projectPath: S.String,
          instanceIdentifier: S.optional(S.String),
          runtimeRoleArn: S.optional(S.String),
          releaseManagementAssociationId: S.optional(S.String),
        }),
      ).annotate({ identifier: "GitLabConfiguration" });
    case 20:
      return S.suspend(() => S.Struct({ subscriptionId: S.String })).annotate({
        identifier: "AzureConfiguration",
      });
    case 21:
      return S.suspend(() =>
        S.Struct({ organizationName: S.String, projectId: S.String, projectName: S.String }),
      ).annotate({ identifier: "AzureDevOpsConfiguration" });
    case 22:
      return S.suspend(() =>
        S.Struct({
          endpoint: S.String,
          organizationId: S.optional(S.String),
          tools: S.optional(__S(32, __c1, 0)),
          enabledElevatedTools: S.optional(__S(144, __c4, 16)),
        }),
      ).annotate({ identifier: "MCPServerGrafanaConfiguration" });
    case 23:
      return S.suspend(() =>
        S.Struct({ services: __S(32, __c1, 0), customerEmail: SensitiveString }),
      ).annotate({ identifier: "PagerDutyConfiguration" });
    case 24:
      return S.suspend(() => S.Struct({ channelName: S.String, channelId: S.String })).annotate({
        identifier: "MSTeamsChannel",
      });
    case 25:
      return S.suspend(() =>
        S.Struct({
          opsOncallTarget: S.optional(__S(152, __c4, 24)),
          opsSRETarget: S.optional(__S(152, __c4, 24)),
        }),
      ).annotate({ identifier: "MSTeamsTransmissionTarget" });
    case 26:
      return S.suspend(() =>
        S.Struct({
          teamId: S.String,
          teamName: S.String,
          transmissionTarget: __S(153, __c4, 25),
          bidirectional: S.optional(__S(138, __c4, 10)),
        }),
      ).annotate({ identifier: "MSTeamsConfiguration" });
    case 27:
      return S.suspend(() =>
        S.Struct({
          targetAgentSpaceArn: S.String,
          relationshipType: S.String,
          targetAgentSpaceName: S.optional(S.String),
          targetAgentSpaceDescription: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "AgentSpaceConfiguration" });
    case 28:
      return S.suspend(() =>
        S.Struct({ privateConnectionName: S.String, runtimeRoleArn: S.String }),
      ).annotate({ identifier: "PrivateNetworkAccess" });
    case 29:
      return S.Union([/*@__PURE__*/ S.Struct({ privateAccess: __S(156, __c4, 28) })]);
    case 30:
      return S.suspend(() =>
        S.Struct({ name: S.String, networkAccess: __S(157, __c4, 29) }),
      ).annotate({ identifier: "ReleaseManagementConfiguration" });
    case 31:
      return S.Union([
        /*@__PURE__*/ S.Struct({ sourceAws: __S(128, __c4, 0) }),
        /*@__PURE__*/ S.Struct({ sourceAwsOrg: __S(133, __c4, 5) }),
        /*@__PURE__*/ S.Struct({ aws: __S(134, __c4, 6) }),
        /*@__PURE__*/ S.Struct({ github: __S(135, __c4, 7) }),
        /*@__PURE__*/ S.Struct({ slack: __S(139, __c4, 11) }),
        /*@__PURE__*/ S.Struct({ dynatrace: __S(140, __c4, 12) }),
        /*@__PURE__*/ S.Struct({ servicenow: __S(141, __c4, 13) }),
        /*@__PURE__*/ S.Struct({ mcpservernewrelic: __S(142, __c4, 14) }),
        /*@__PURE__*/ S.Struct({ mcpserverdatadog: __S(145, __c4, 17) }),
        /*@__PURE__*/ S.Struct({ mcpserver: __S(146, __c4, 18) }),
        /*@__PURE__*/ S.Struct({ gitlab: __S(147, __c4, 19) }),
        /*@__PURE__*/ S.Struct({ mcpserversplunk: __S(64, __c2, 0) }),
        /*@__PURE__*/ S.Struct({ eventChannel: __S(64, __c2, 0) }),
        /*@__PURE__*/ S.Struct({ azure: __S(148, __c4, 20) }),
        /*@__PURE__*/ S.Struct({ azuredevops: __S(149, __c4, 21) }),
        /*@__PURE__*/ S.Struct({ mcpservergrafana: __S(150, __c4, 22) }),
        /*@__PURE__*/ S.Struct({ pagerduty: __S(151, __c4, 23) }),
        /*@__PURE__*/ S.Struct({ mcpserversigv4: __S(146, __c4, 18) }),
        /*@__PURE__*/ S.Struct({ remoteagent: __S(64, __c2, 0) }),
        /*@__PURE__*/ S.Struct({ remoteagentsigv4: __S(64, __c2, 0) }),
        /*@__PURE__*/ S.Struct({ msteams: __S(154, __c4, 26) }),
        /*@__PURE__*/ S.Struct({ agentspace: __S(155, __c4, 27) }),
        /*@__PURE__*/ S.Struct({ releaseManagement: __S(158, __c4, 30) }),
      ]);
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ patterns: __S(32, __c1, 0) })).annotate({
        identifier: "PatternFilter",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          events: S.optional(__S(96, __c3, 0)),
          targetBranches: S.optional(__S(160, __c5, 0)),
        }),
      ).annotate({ identifier: "TriggerFilterGroup" });
    case 2:
      return S.Array(__S(161, __c5, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          enabled: S.optional(S.Boolean),
          triggerFilterGroups: S.optional(__S(162, __c5, 2)),
        }),
      ).annotate({ identifier: "CapabilityConfiguration" });
    case 4:
      return S.Record(S.String, /*@__PURE__*/ __S(163, __c5, 3).pipe(S.optional));
    case 5:
      return S.suspend(() =>
        S.Struct({
          priorities: S.optional(__S(96, __c3, 0)),
          sourceAssociationIds: S.optional(__S(32, __c1, 0)),
          excludedTriageOutcomes: S.optional(__S(96, __c3, 0)),
        }),
      ).annotate({ identifier: "NotificationFilter" });
    case 6:
      return S.suspend(() =>
        S.Struct({ delivery: S.optional(S.String), filter: S.optional(__S(165, __c5, 5)) }),
      ).annotate({ identifier: "NotificationPolicy" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.optional(S.String),
          associationId: S.String,
          serviceId: S.String,
          configuration: __S(159, __c4, 31),
          capabilities: S.optional(__S(164, __c5, 4)),
          notificationPolicy: S.optional(__S(166, __c5, 6)),
        }),
      ).annotate({ identifier: "Association" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          webhookUrl: S.optional(S.String),
          webhookId: S.optional(S.String),
          webhookType: S.optional(S.String),
          webhookSecret: S.optional(SensitiveString),
          apiKey: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "GenericWebhook" });
    case 1:
      return S.suspend(() =>
        S.Struct({ association: __S(167, __c5, 7), webhook: S.optional(__S(192, __c6, 0)) }),
      ).annotate({ identifier: "AssociateServiceOutput" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(SensitiveString),
          locale: S.optional(S.String),
          kmsKeyArn: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(256, __c8, 0)),
          preferences: S.optional(__S(320, __c10, 0)),
          awsSourceMode: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/v1/agentspaces" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateAgentSpaceInput" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ agentSpace: __S(321, __c10, 1), tags: S.optional(__S(256, __c8, 0)) }),
      ).annotate({ identifier: "CreateAgentSpaceOutput" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.Boolean.pipe(S.optional));
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(SensitiveString),
          locale: S.optional(S.String),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          kmsKeyArn: S.optional(S.String),
          agentSpaceId: S.String,
          preferences: S.optional(__S(320, __c10, 0)),
          awsSourceMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "AgentSpace" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          assetType: S.String,
          metadata: S.optional(S.Any),
          content: __S(514, __c16, 2),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/asset/agent-space/{agentSpaceId}/assets" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateAssetRequest" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ bytes: T.Blob }),
        /*@__PURE__*/ S.Struct({ text: S.String }),
      ]);
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          assetId: S.String,
          assetType: S.String,
          metadata: S.Any,
          version: S.Number,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "Asset" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ asset: __S(416, __c13, 0) })).annotate({
        identifier: "CreateAssetResponse",
      });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ zipFile: T.Blob })).annotate({
        identifier: "AssetZipContent",
      });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ path: S.String, body: __S(384, __c12, 0), metadata: S.optional(S.Any) }),
      ).annotate({ identifier: "AssetFileContent" });
    case 1:
      return S.suspend(() => S.Struct({ url: S.String })).annotate({
        identifier: "AssetSourceUrlContent",
      });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ file: __S(512, __c16, 0) }),
        /*@__PURE__*/ S.Struct({ zip: __S(480, __c15, 0) }),
        /*@__PURE__*/ S.Struct({ sourceUrl: __S(513, __c16, 1) }),
      ]);
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          path: S.String.pipe(T.HttpLabel("path")),
          content: __S(384, __c12, 0),
          metadata: S.optional(S.Any),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/asset/agent-space/{agentSpaceId}/assets/{assetId}/files/{path+}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateAssetFileRequest" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          path: S.String,
          content: __S(384, __c12, 0),
          metadata: S.optional(S.Any),
          version: S.Number,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "AssetFile" });
    case 1:
      return S.suspend(() => S.Struct({ file: __S(576, __c18, 0) })).annotate({
        identifier: "CreateAssetFileResponse",
      });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          reference: S.optional(__S(640, __c20, 0)),
          taskType: S.String,
          title: S.String,
          description: S.optional(S.String),
          priority: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/backlog/agent-space/{agentSpaceId}/tasks" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateBacklogTaskRequest" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          system: S.String,
          title: S.optional(S.String),
          referenceId: S.String,
          referenceUrl: S.String,
          associationId: S.String,
        }),
      ).annotate({ identifier: "ReferenceInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String,
          taskId: S.String,
          executionId: S.optional(S.String),
          title: S.String,
          description: S.optional(S.String),
          reference: S.optional(__S(640, __c20, 0)),
          taskType: S.String,
          priority: S.String,
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          version: S.Number,
          supportMetadata: S.optional(S.Any),
          metadata: S.optional(S.Any),
          primaryTaskId: S.optional(S.String),
          statusReason: S.optional(S.String),
          hasLinkedTasks: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "Task" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ task: __S(641, __c20, 1) })).annotate({
        identifier: "CreateBacklogTaskResponse",
      });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          userId: S.optional(S.String).pipe(T.HttpQuery("userId")),
          userType: S.optional(S.String).pipe(T.HttpQuery("userType")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/agents/agent-space/{agentSpaceId}/chat/create" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateChatRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          executionId: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "CreateChatResponse" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          hostAddress: S.String,
          vpcId: S.String,
          subnetIds: __S(32, __c1, 0),
          securityGroupIds: S.optional(__S(32, __c1, 0)),
          ipAddressType: S.optional(S.String),
          ipv4AddressesPerEni: S.optional(S.Number),
          portRanges: S.optional(__S(32, __c1, 0)),
          certificate: S.optional(S.String),
          dnsResolution: S.optional(S.String),
        }),
      ).annotate({ identifier: "ServiceManagedInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ resourceConfigurationId: S.String, certificate: S.optional(S.String) }),
      ).annotate({ identifier: "SelfManagedInput" });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ serviceManaged: __S(736, __c23, 0) }),
        /*@__PURE__*/ S.Struct({ selfManaged: __S(737, __c23, 1) }),
      ]);
    case 3:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          mode: __S(738, __c23, 2),
          tags: S.optional(__S(256, __c8, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v1/private-connections" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreatePrivateConnectionInput" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          type: S.String,
          resourceGatewayId: S.optional(S.String),
          hostAddress: S.optional(S.String),
          vpcId: S.optional(S.String),
          resourceConfigurationId: S.optional(S.String),
          status: S.String,
          certificateExpiryTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          dnsResolution: S.optional(S.String),
          failureMessage: S.optional(S.String),
          tags: S.optional(__S(256, __c8, 0)),
        }),
      ).annotate({ identifier: "CreatePrivateConnectionOutput" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          type: S.String,
          condition: __S(839, __c26, 7),
          action: S.Any,
          status: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/trigger/agent-space/{agentSpaceId}/triggers" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateTriggerRequest" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ expression: S.String })).annotate({
        identifier: "CronSchedule",
      });
    case 1:
      return S.suspend(() => S.Struct({ dayOfWeek: S.String })).annotate({
        identifier: "WeeklyRecurrence",
      });
    case 2:
      return S.suspend(() => S.Struct({ dayOfMonth: S.Number })).annotate({
        identifier: "MonthlyRecurrence",
      });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ daily: __S(64, __c2, 0) }),
        /*@__PURE__*/ S.Struct({ weekly: __S(833, __c26, 1) }),
        /*@__PURE__*/ S.Struct({ monthly: __S(834, __c26, 2) }),
      ]);
    case 4:
      return S.suspend(() =>
        S.Struct({ startAfter: S.String, startBefore: S.String, recurrence: __S(835, __c26, 3) }),
      ).annotate({ identifier: "TimeRangeSchedule" });
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({ cron: __S(832, __c26, 0) }),
        /*@__PURE__*/ S.Struct({ timeRange: __S(836, __c26, 4) }),
      ]);
    case 6:
      return S.suspend(() =>
        S.Struct({ expression: S.optional(S.String), spec: S.optional(__S(837, __c26, 5)) }),
      ).annotate({ identifier: "ScheduleCondition" });
    case 7:
      return S.Union([/*@__PURE__*/ S.Struct({ schedule: __S(838, __c26, 6) })]);
    case 8:
      return S.suspend(() =>
        S.Struct({
          triggerId: S.String,
          agentSpaceId: S.String,
          type: S.String,
          condition: __S(839, __c26, 7),
          action: S.Any,
          status: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "Trigger" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ trigger: __S(840, __c26, 8) })).annotate({
        identifier: "CreateTriggerResponse",
      });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/v1/agentspaces/{agentSpaceId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAgentSpaceInput" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          assetId: S.String.pipe(T.HttpLabel("assetId")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/asset/agent-space/{agentSpaceId}/assets/{assetId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAssetRequest" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          path: S.String.pipe(T.HttpLabel("path")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/asset/agent-space/{agentSpaceId}/assets/{assetId}/files/{path+}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAssetFileRequest" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String.pipe(T.HttpLabel("name")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/v1/private-connections/{name}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeletePrivateConnectionInput" });
    case 1:
      return S.suspend(() => S.Struct({ name: S.String, status: S.String })).annotate({
        identifier: "DeletePrivateConnectionOutput",
      });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          triggerId: S.String.pipe(T.HttpLabel("triggerId")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/trigger/agent-space/{agentSpaceId}/triggers/{triggerId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteTriggerRequest" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceId: S.String.pipe(T.HttpLabel("serviceId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/v1/services/{serviceId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeregisterServiceInput" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String.pipe(T.HttpLabel("name")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v1/private-connections/{name}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribePrivateConnectionInput" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          authFlow: S.optional(S.String).pipe(T.HttpHeader("x-amzn-app-auth-flow")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/v1/agentspaces/{agentSpaceId}/operator" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DisableOperatorAppInput" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          associationId: S.String.pipe(T.HttpLabel("associationId")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/v1/agentspaces/{agentSpaceId}/associations/{associationId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DisassociateServiceInput" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          authFlow: S.String,
          operatorAppRoleArn: S.String,
          idcInstanceArn: S.optional(S.String),
          issuerUrl: S.optional(S.String),
          idpClientId: S.optional(S.String),
          idpClientSecret: S.optional(SensitiveString),
          provider: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v1/agentspaces/{agentSpaceId}/operator" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "EnableOperatorAppInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String,
          operatorAppUrl: S.optional(S.String),
          iam: S.optional(__S(1216, __c38, 0)),
          idc: S.optional(__S(1217, __c38, 1)),
          idp: S.optional(__S(1248, __c39, 0)),
        }),
      ).annotate({ identifier: "EnableOperatorAppOutput" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          operatorAppRoleArn: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "IamAuthConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          operatorAppRoleArn: S.String,
          idcInstanceArn: S.String,
          idcApplicationArn: S.optional(S.String),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "IdcAuthConfiguration" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          issuerUrl: S.String,
          clientId: S.String,
          operatorAppRoleArn: S.String,
          provider: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "IdpAuthConfiguration" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(T.Http({ method: "GET", uri: "/usage/account" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAccountUsageInput" });
    case 1:
      return S.suspend(() => S.Struct({ limit: S.Number, usage: S.Number })).annotate({
        identifier: "UsageMetric",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          monthlyAccountInvestigationHours: S.optional(__S(1281, __c40, 1)),
          monthlyAccountEvaluationHours: S.optional(__S(1281, __c40, 1)),
          monthlyAccountSystemLearningHours: S.optional(__S(1281, __c40, 1)),
          monthlyAccountOnDemandHours: S.optional(__S(1281, __c40, 1)),
          monthlyAccountGraderHours: S.optional(__S(1281, __c40, 1)),
          usagePeriodStartTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          usagePeriodEndTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "GetAccountUsageOutput" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          includedData: S.optional(S.String).pipe(T.HttpQuery("includedData")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v1/agentspaces/{agentSpaceId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAgentSpaceInput" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          assetVersion: S.optional(S.Number).pipe(T.HttpQuery("assetVersion")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/asset/agent-space/{agentSpaceId}/assets/{assetId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAssetRequest" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          assetVersion: S.optional(S.Number).pipe(T.HttpQuery("assetVersion")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/asset/agent-space/{agentSpaceId}/assets/{assetId}/content",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAssetContentRequest" });
    case 1:
      return S.suspend(() => S.Struct({ content: __S(480, __c15, 0), version: S.Number })).annotate(
        { identifier: "GetAssetContentResponse" },
      );
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          path: S.String.pipe(T.HttpLabel("path")),
          assetVersion: S.optional(S.Number).pipe(T.HttpQuery("assetVersion")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/asset/agent-space/{agentSpaceId}/assets/{assetId}/files/{path+}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAssetFileRequest" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          associationId: S.String.pipe(T.HttpLabel("associationId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/v1/agentspaces/{agentSpaceId}/associations/{associationId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAssociationInput" });
    case 1:
      return S.suspend(() => S.Struct({ association: __S(167, __c5, 7) })).annotate({
        identifier: "GetAssociationOutput",
      });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          taskId: S.String.pipe(T.HttpLabel("taskId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/backlog/agent-space/{agentSpaceId}/tasks/{taskId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetBacklogTaskRequest" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          executionId: S.String.pipe(T.HttpLabel("executionId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/agents/agent-space/{agentSpaceId}/chat/get/{executionId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetChatRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          executionId: S.String,
          summary: S.optional(S.String),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          archiveStatus: S.String,
        }),
      ).annotate({ identifier: "GetChatResponse" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/agentspaces/{agentSpaceId}/operator" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetOperatorAppInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          operatorAppUrl: S.optional(S.String),
          iam: S.optional(__S(1216, __c38, 0)),
          idc: S.optional(__S(1217, __c38, 1)),
          idp: S.optional(__S(1248, __c39, 0)),
        }),
      ).annotate({ identifier: "GetOperatorAppOutput" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          recommendationId: S.String.pipe(T.HttpLabel("recommendationId")),
          recommendationVersion: S.optional(S.Number).pipe(T.HttpQuery("recommendationVersion")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/backlog/agent-space/{agentSpaceId}/recommendations/{recommendationId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRecommendationRequest" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ summary: S.String, spec: S.optional(S.String) })).annotate({
        identifier: "RecommendationContent",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          agentSpaceArn: S.String,
          recommendationId: S.String,
          taskId: S.String,
          goalId: S.optional(S.String),
          title: S.String,
          content: __S(1600, __c50, 0),
          status: S.String,
          priority: S.String,
          goalVersion: S.optional(S.Number),
          additionalContext: S.optional(S.String),
          rankPosition: S.optional(S.Number),
          rankedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          version: S.Number,
        }),
      ).annotate({ identifier: "Recommendation" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ recommendation: __S(1601, __c50, 1) })).annotate({
        identifier: "GetRecommendationResponse",
      });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceId: S.String.pipe(T.HttpLabel("serviceId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v1/services/{serviceId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetServiceInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ service: __S(1710, __c53, 14), tags: S.optional(__S(256, __c8, 0)) }),
      ).annotate({ identifier: "GetServiceOutput" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.Any);
    case 1:
      return S.suspend(() =>
        S.Struct({ owner: S.String, ownerType: S.String, targetUrl: S.optional(S.String) }),
      ).annotate({ identifier: "RegisteredGithubServiceDetails" });
    case 2:
      return S.suspend(() => S.Struct({ teamId: S.String, teamName: S.String })).annotate({
        identifier: "RegisteredSlackServiceDetails",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          endpoint: S.String,
          authorizationMethod: S.String,
          description: S.optional(SensitiveString),
          apiKeyHeader: S.optional(S.String),
          customHeaderNames: S.optional(__S(32, __c1, 0)),
        }),
      ).annotate({ identifier: "RegisteredMCPServerDetails" });
    case 4:
      return S.suspend(() => S.Struct({ instanceUrl: S.optional(S.String) })).annotate({
        identifier: "RegisteredServiceNowDetails",
      });
    case 5:
      return S.suspend(() =>
        S.Struct({ targetUrl: S.String, tokenType: S.String, groupId: S.optional(S.String) }),
      ).annotate({ identifier: "RegisteredGitLabServiceDetails" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          accountId: S.String,
          region: S.String,
          description: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "RegisteredNewRelicDetails" });
    case 7:
      return S.suspend(() => S.Struct({ organizationName: S.String })).annotate({
        identifier: "RegisteredAzureDevOpsServiceDetails",
      });
    case 8:
      return S.suspend(() =>
        S.Struct({ endpoint: S.String, authorizationMethod: S.String }),
      ).annotate({ identifier: "RegisteredGrafanaServerDetails" });
    case 9:
      return S.suspend(() => S.Struct({ scopes: __S(32, __c1, 0) })).annotate({
        identifier: "RegisteredPagerDutyDetails",
      });
    case 10:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          endpoint: S.String,
          description: S.optional(SensitiveString),
          region: S.String,
          service: S.String,
          roleArn: S.String,
          mcpRoleArn: S.optional(S.String),
          customHeaders: S.optional(__S(1729, __c54, 1)),
        }),
      ).annotate({ identifier: "RegisteredMCPServerSigV4Details" });
    case 11:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          endpoint: S.String,
          description: S.optional(SensitiveString),
          authorizationMethod: S.String,
          apiKeyHeader: S.optional(S.String),
        }),
      ).annotate({ identifier: "RegisteredRemoteAgentDetails" });
    case 12:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          endpoint: S.String,
          description: S.optional(SensitiveString),
          region: S.String,
          service: S.String,
          roleArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "RegisteredRemoteAgentSigV4Details" });
    case 13:
      return S.Union([
        /*@__PURE__*/ S.Struct({ github: __S(1697, __c53, 1) }),
        /*@__PURE__*/ S.Struct({ slack: __S(1698, __c53, 2) }),
        /*@__PURE__*/ S.Struct({ mcpserverdatadog: __S(1699, __c53, 3) }),
        /*@__PURE__*/ S.Struct({ mcpserver: __S(1699, __c53, 3) }),
        /*@__PURE__*/ S.Struct({ servicenow: __S(1700, __c53, 4) }),
        /*@__PURE__*/ S.Struct({ gitlab: __S(1701, __c53, 5) }),
        /*@__PURE__*/ S.Struct({ mcpserversplunk: __S(1699, __c53, 3) }),
        /*@__PURE__*/ S.Struct({ mcpservernewrelic: __S(1702, __c53, 6) }),
        /*@__PURE__*/ S.Struct({ azuredevops: __S(1703, __c53, 7) }),
        /*@__PURE__*/ S.Struct({ azureidentity: __S(1728, __c54, 0) }),
        /*@__PURE__*/ S.Struct({ mcpservergrafana: __S(1704, __c53, 8) }),
        /*@__PURE__*/ S.Struct({ pagerduty: __S(1705, __c53, 9) }),
        /*@__PURE__*/ S.Struct({ mcpserversigv4: __S(1706, __c53, 10) }),
        /*@__PURE__*/ S.Struct({ remoteagent: __S(1707, __c53, 11) }),
        /*@__PURE__*/ S.Struct({ remoteagentsigv4: __S(1708, __c53, 12) }),
        /*@__PURE__*/ S.Struct({ agentspace: __S(1730, __c54, 2) }),
      ]);
    case 14:
      return S.suspend(() =>
        S.Struct({
          serviceId: S.String,
          serviceType: S.String,
          name: S.optional(S.String),
          accessibleResources: S.optional(__S(1696, __c53, 0)),
          additionalServiceDetails: S.optional(__S(1709, __c53, 13)),
          kmsKeyArn: S.optional(S.String),
          privateConnectionName: S.optional(S.String),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "RegisteredService" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          tenantId: S.String,
          clientId: S.String,
          webIdentityRoleArn: S.String,
          webIdentityTokenAudiences: __S(32, __c1, 0),
        }),
      ).annotate({ identifier: "RegisteredAzureIdentityDetails" });
    case 1:
      return S.Record(S.String, /*@__PURE__*/ SensitiveString.pipe(S.optional));
    case 2:
      return S.suspend(() => S.Struct({ assumableRoleArn: S.String })).annotate({
        identifier: "RegisteredAgentSpaceServiceDetails",
      });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          triggerId: S.String.pipe(T.HttpLabel("triggerId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/trigger/agent-space/{agentSpaceId}/triggers/{triggerId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetTriggerRequest" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          includedData: S.optional(S.String).pipe(T.HttpQuery("includedData")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v1/agentspaces/list" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAgentSpacesInput" });
    case 1:
      return S.Array(__S(321, __c10, 1));
    case 2:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), agentSpaces: __S(1793, __c56, 1) }),
      ).annotate({ identifier: "ListAgentSpacesOutput" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          assetVersion: S.optional(S.Number).pipe(T.HttpQuery("assetVersion")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/asset/agent-space/{agentSpaceId}/assets/{assetId}/files",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAssetFilesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          path: S.String,
          metadata: S.optional(S.Any),
          version: S.Number,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "AssetFileSummary" });
    case 2:
      return S.Array(__S(1825, __c57, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(1826, __c57, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAssetFilesResponse" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          assetType: S.optional(S.String).pipe(T.HttpQuery("assetType")),
          updatedAfter: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("updatedAfter"),
          ),
          updatedBefore: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("updatedBefore"),
          ),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/asset/agent-space/{agentSpaceId}/assets" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAssetsRequest" });
    case 1:
      return S.Array(__S(416, __c13, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ items: __S(1857, __c58, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAssetsResponse" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/asset/types" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListAssetTypesRequest" });
    case 1:
      return S.suspend(() => S.Struct({ assetType: S.String, description: S.String })).annotate({
        identifier: "AssetTypeSummary",
      });
    case 2:
      return S.Array(__S(1889, __c59, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(1890, __c59, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAssetTypesResponse" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/asset/agent-space/{agentSpaceId}/assets/{assetId}/versions",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAssetVersionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          version: S.Number,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "AssetVersionMetadata" });
    case 2:
      return S.Array(__S(1921, __c60, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(1922, __c60, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAssetVersionsResponse" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          filterServiceTypes: S.optional(S.String).pipe(T.HttpQuery("filterServiceTypes")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v1/agentspaces/{agentSpaceId}/associations/list" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAssociationsInput" });
    case 1:
      return S.Array(__S(167, __c5, 7));
    case 2:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), associations: __S(1953, __c61, 1) }),
      ).annotate({ identifier: "ListAssociationsOutput" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          createdAfter: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          createdBefore: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          priority: S.optional(__S(96, __c3, 0)),
          status: S.optional(__S(96, __c3, 0)),
          taskType: S.optional(__S(96, __c3, 0)),
          primaryTaskId: S.optional(S.String),
        }),
      ).annotate({ identifier: "TaskFilter" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          filter: S.optional(__S(1984, __c62, 0)),
          limit: S.optional(S.Number),
          nextToken: S.optional(S.String),
          sortField: S.optional(S.String),
          order: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/backlog/agent-space/{agentSpaceId}/tasks/list" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListBacklogTasksRequest" });
    case 2:
      return S.Array(__S(641, __c20, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ tasks: __S(1986, __c62, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListBacklogTasksResponse" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          userId: S.optional(S.String).pipe(T.HttpQuery("userId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          archiveStatus: S.optional(S.String).pipe(T.HttpQuery("archiveStatus")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/agents/agent-space/{agentSpaceId}/chat/list" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListChatsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          executionId: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          summary: S.optional(S.String),
          archiveStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "ChatExecution" });
    case 2:
      return S.Array(__S(2017, __c63, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ executions: __S(2018, __c63, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListChatsResponse" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          taskId: S.String,
          limit: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/journal/agent-space/{agentSpaceId}/executions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListExecutionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String,
          executionId: S.String,
          parentExecutionId: S.optional(S.String),
          agentSubTask: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          executionStatus: S.String,
          agentType: S.optional(S.String),
          uid: S.optional(S.String),
        }),
      ).annotate({ identifier: "Execution" });
    case 2:
      return S.Array(__S(2049, __c64, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ executions: __S(2050, __c64, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListExecutionsResponse" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          status: S.optional(S.String),
          goalType: S.optional(S.String),
          limit: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/backlog/agent-space/{agentSpaceId}/goals/list" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListGoalsRequest" });
    case 1:
      return S.Array(__S(2114, __c66, 2));
    case 2:
      return S.suspend(() =>
        S.Struct({ goals: __S(2081, __c65, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListGoalsResponse" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ description: S.String, objectives: S.String })).annotate({
        identifier: "GoalContent",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({ state: S.String, expression: S.optional(S.String) }),
      ).annotate({ identifier: "GoalSchedule" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          agentSpaceArn: S.String,
          goalId: S.String,
          title: S.String,
          content: __S(2112, __c66, 0),
          status: S.String,
          goalType: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          lastEvaluatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          lastTaskId: S.optional(S.String),
          lastSuccessfulTaskId: S.optional(S.String),
          version: S.Number,
          evaluationSchedule: S.optional(__S(2113, __c66, 1)),
        }),
      ).annotate({ identifier: "Goal" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          executionId: S.String,
          limit: S.optional(S.Number),
          nextToken: S.optional(S.String),
          recordType: S.optional(S.String),
          order: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/journal/agent-space/{agentSpaceId}/journalRecords" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListJournalRecordsRequest" });
    case 1:
      return S.suspend(() => S.Struct({ userId: S.String, userType: S.String })).annotate({
        identifier: "UserReference",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String,
          executionId: S.String,
          recordId: S.String,
          content: S.Any,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          recordType: S.String,
          userReference: S.optional(__S(2145, __c67, 1)),
        }),
      ).annotate({ identifier: "JournalRecord" });
    case 3:
      return S.Array(__S(2146, __c67, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ records: __S(2147, __c67, 3), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListJournalRecordsResponse" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          executionId: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/agents/agent-space/{agentSpaceId}/pendingMessages" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPendingMessagesRequest" });
    case 1:
      return S.Union([
        /*@__PURE__*/ S.Struct({ text: S.String }),
        /*@__PURE__*/ S.Struct({ toolResult: S.Any }),
      ]);
    case 2:
      return S.Array(__S(2177, __c68, 1));
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ text: S.String }),
        /*@__PURE__*/ S.Struct({ toolUse: S.Any }),
      ]);
    case 4:
      return S.Array(__S(2179, __c68, 3));
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({ userMessage: __S(2178, __c68, 2) }),
        /*@__PURE__*/ S.Struct({ assistantMessage: __S(2180, __c68, 4) }),
      ]);
    case 6:
      return S.suspend(() =>
        S.Struct({ messageId: S.String, message: __S(2181, __c68, 5) }),
      ).annotate({ identifier: "PendingMessage" });
    case 7:
      return S.Array(__S(2182, __c68, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String,
          executionId: S.String,
          messages: __S(2183, __c68, 7),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "ListPendingMessagesResponse" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v1/private-connections" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPrivateConnectionsInput" });
    case 1:
      return S.Array(__S(2240, __c70, 0));
    case 2:
      return S.suspend(() => S.Struct({ privateConnections: __S(2209, __c69, 1) })).annotate({
        identifier: "ListPrivateConnectionsOutput",
      });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          type: S.String,
          resourceGatewayId: S.optional(S.String),
          hostAddress: S.optional(S.String),
          vpcId: S.optional(S.String),
          resourceConfigurationId: S.optional(S.String),
          status: S.String,
          certificateExpiryTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          dnsResolution: S.optional(S.String),
          failureMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "PrivateConnectionSummary" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          taskId: S.optional(S.String),
          goalId: S.optional(S.String),
          status: S.optional(S.String),
          priority: S.optional(S.String),
          limit: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/backlog/agent-space/{agentSpaceId}/recommendations/list",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListRecommendationsRequest" });
    case 1:
      return S.Array(__S(1601, __c50, 1));
    case 2:
      return S.suspend(() =>
        S.Struct({ recommendations: __S(2273, __c71, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListRecommendationsResponse" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          filterServiceType: S.optional(S.String).pipe(T.HttpQuery("filterServiceType")),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/v1/services/list" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListServicesInput" });
    case 1:
      return S.Array(__S(1710, __c53, 14));
    case 2:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), services: __S(2305, __c72, 1) }),
      ).annotate({ identifier: "ListServicesOutput" });
  }
}
function __c73(j: number): any {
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
      ).annotate({ identifier: "ListTagsForResourceRequest" });
    case 1:
      return S.suspend(() => S.Struct({ tags: __S(256, __c8, 0) })).annotate({
        identifier: "ListTagsForResourceResponse",
      });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          status: S.optional(S.String).pipe(T.HttpQuery("status")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/trigger/agent-space/{agentSpaceId}/triggers" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTriggersRequest" });
    case 1:
      return S.Array(__S(840, __c26, 8));
    case 2:
      return S.suspend(() =>
        S.Struct({ items: __S(2369, __c74, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListTriggersResponse" });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          associationId: S.String.pipe(T.HttpLabel("associationId")),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/v1/agentspaces/{agentSpaceId}/associations/{associationId}/webhooks/list",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListWebhooksInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ webhookUrl: S.String, webhookType: S.optional(S.String), webhookId: S.String }),
      ).annotate({ identifier: "Webhook" });
    case 2:
      return S.Array(__S(2401, __c75, 1));
    case 3:
      return S.suspend(() => S.Struct({ webhooks: __S(2402, __c75, 2) })).annotate({
        identifier: "ListWebhooksOutput",
      });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientName: S.optional(S.String),
          clientId: SensitiveString,
          exchangeParameters: S.optional(__S(1729, __c54, 1)),
          clientSecret: SensitiveString,
        }),
      ).annotate({ identifier: "DynatraceOAuthClientCredentialsConfig" });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ oAuthClientCredentials: __S(2432, __c76, 0) })]);
    case 2:
      return S.suspend(() =>
        S.Struct({ accountUrn: S.String, authorizationConfig: S.optional(__S(2433, __c76, 1)) }),
      ).annotate({ identifier: "DynatraceServiceDetails" });
    case 3:
      return S.suspend(() =>
        S.Struct({ instanceUrl: S.String, authorizationConfig: S.optional(__S(2433, __c76, 1)) }),
      ).annotate({ identifier: "ServiceNowServiceDetails" });
    case 4:
      return S.suspend(() => S.Struct({ returnToEndpoint: S.String })).annotate({
        identifier: "MCPServerAuthorizationDiscoveryConfig",
      });
    case 5:
      return S.Union([/*@__PURE__*/ S.Struct({ authorizationDiscovery: __S(2436, __c76, 4) })]);
    case 6:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          endpoint: S.String,
          description: S.optional(SensitiveString),
          authorizationConfig: __S(2437, __c76, 5),
        }),
      ).annotate({ identifier: "DatadogServiceDetails" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          clientName: S.optional(S.String),
          clientId: SensitiveString,
          exchangeParameters: S.optional(__S(1729, __c54, 1)),
          clientSecret: SensitiveString,
          exchangeUrl: S.String,
          scopes: S.optional(__S(32, __c1, 0)),
        }),
      ).annotate({ identifier: "MCPServerOAuthClientCredentialsConfig" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          clientName: S.optional(S.String),
          clientId: SensitiveString,
          exchangeParameters: S.optional(__S(1729, __c54, 1)),
          returnToEndpoint: S.String,
          authorizationUrl: S.String,
          exchangeUrl: S.String,
          clientSecret: S.optional(SensitiveString),
          supportCodeChallenge: S.optional(S.Boolean),
          scopes: S.optional(__S(32, __c1, 0)),
        }),
      ).annotate({ identifier: "MCPServerOAuth3LOConfig" });
    case 9:
      return S.suspend(() =>
        S.Struct({ apiKeyName: S.String, apiKeyValue: SensitiveString, apiKeyHeader: S.String }),
      ).annotate({ identifier: "MCPServerAPIKeyConfig" });
    case 10:
      return S.suspend(() =>
        S.Struct({
          tokenName: S.String,
          tokenValue: SensitiveString,
          authorizationHeader: S.optional(S.String),
        }),
      ).annotate({ identifier: "MCPServerBearerTokenConfig" });
    case 11:
      return S.suspend(() => S.Struct({ headers: __S(1729, __c54, 1) })).annotate({
        identifier: "MCPServerCustomHeadersConfig",
      });
    case 12:
      return S.Union([
        /*@__PURE__*/ S.Struct({ oAuthClientCredentials: __S(2439, __c76, 7) }),
        /*@__PURE__*/ S.Struct({ oAuth3LO: __S(2440, __c76, 8) }),
        /*@__PURE__*/ S.Struct({ apiKey: __S(2441, __c76, 9) }),
        /*@__PURE__*/ S.Struct({ bearerToken: __S(2442, __c76, 10) }),
        /*@__PURE__*/ S.Struct({ customHeaders: __S(2443, __c76, 11) }),
        /*@__PURE__*/ S.Struct({ authorizationDiscovery: __S(2436, __c76, 4) }),
      ]);
    case 13:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          endpoint: S.String,
          description: S.optional(SensitiveString),
          authorizationConfig: __S(2444, __c76, 12),
        }),
      ).annotate({ identifier: "MCPServerDetails" });
    case 14:
      return S.suspend(() =>
        S.Struct({
          targetUrl: S.String,
          tokenType: S.String,
          tokenValue: SensitiveString,
          groupId: S.optional(S.String),
        }),
      ).annotate({ identifier: "GitLabDetails" });
    case 15:
      return S.suspend(() =>
        S.Struct({
          apiKey: SensitiveString,
          accountId: S.String,
          region: S.String,
          applicationIds: S.optional(__S(32, __c1, 0)),
          entityGuids: S.optional(__S(32, __c1, 0)),
          alertPolicyIds: S.optional(__S(32, __c1, 0)),
        }),
      ).annotate({ identifier: "NewRelicApiKeyConfig" });
    case 16:
      return S.Union([/*@__PURE__*/ S.Struct({ apiKey: __S(2447, __c76, 15) })]);
    case 17:
      return S.suspend(() => S.Struct({ authorizationConfig: __S(2448, __c76, 16) })).annotate({
        identifier: "NewRelicServiceDetails",
      });
    case 18:
      return S.suspend(() => S.Struct({ type: S.optional(S.String) })).annotate({
        identifier: "EventChannelDetails",
      });
    case 19:
      return S.suspend(() =>
        S.Struct({ scopes: __S(32, __c1, 0), authorizationConfig: __S(2433, __c76, 1) }),
      ).annotate({ identifier: "PagerDutyDetails" });
    case 20:
      return S.suspend(() =>
        S.Struct({
          region: S.String,
          service: S.String,
          roleArn: S.optional(S.String),
          mcpRoleArn: S.optional(S.String),
          customHeaders: S.optional(__S(1729, __c54, 1)),
        }),
      ).annotate({ identifier: "MCPServerSigV4AuthorizationConfig" });
    case 21:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          endpoint: S.String,
          description: S.optional(SensitiveString),
          authorizationConfig: __S(2452, __c76, 20),
        }),
      ).annotate({ identifier: "MCPServerSigV4ServiceDetails" });
    case 22:
      return S.Union([
        /*@__PURE__*/ S.Struct({ apiKey: __S(2441, __c76, 9) }),
        /*@__PURE__*/ S.Struct({ oAuthClientCredentials: __S(2439, __c76, 7) }),
        /*@__PURE__*/ S.Struct({ bearerToken: __S(2442, __c76, 10) }),
      ]);
    case 23:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          endpoint: S.String,
          description: S.optional(SensitiveString),
          authorizationConfig: __S(2454, __c76, 22),
        }),
      ).annotate({ identifier: "RemoteAgentServiceDetails" });
    case 24:
      return S.suspend(() =>
        S.Struct({ region: S.String, service: S.String, roleArn: S.optional(S.String) }),
      ).annotate({ identifier: "RemoteAgentSigV4AuthorizationConfig" });
    case 25:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          endpoint: S.String,
          description: S.optional(SensitiveString),
          authorizationConfig: __S(2456, __c76, 24),
        }),
      ).annotate({ identifier: "RemoteAgentSigV4ServiceDetails" });
    case 26:
      return S.Union([
        /*@__PURE__*/ S.Struct({ dynatrace: __S(2434, __c76, 2) }),
        /*@__PURE__*/ S.Struct({ servicenow: __S(2435, __c76, 3) }),
        /*@__PURE__*/ S.Struct({ mcpserverdatadog: __S(2438, __c76, 6) }),
        /*@__PURE__*/ S.Struct({ mcpserver: __S(2445, __c76, 13) }),
        /*@__PURE__*/ S.Struct({ gitlab: __S(2446, __c76, 14) }),
        /*@__PURE__*/ S.Struct({ mcpserversplunk: __S(2445, __c76, 13) }),
        /*@__PURE__*/ S.Struct({ mcpservernewrelic: __S(2449, __c76, 17) }),
        /*@__PURE__*/ S.Struct({ eventChannel: __S(2450, __c76, 18) }),
        /*@__PURE__*/ S.Struct({ mcpservergrafana: __S(2445, __c76, 13) }),
        /*@__PURE__*/ S.Struct({ pagerduty: __S(2451, __c76, 19) }),
        /*@__PURE__*/ S.Struct({ azureidentity: __S(1728, __c54, 0) }),
        /*@__PURE__*/ S.Struct({ mcpserversigv4: __S(2453, __c76, 21) }),
        /*@__PURE__*/ S.Struct({ remoteagent: __S(2455, __c76, 23) }),
        /*@__PURE__*/ S.Struct({ remoteagentsigv4: __S(2457, __c76, 25) }),
        /*@__PURE__*/ S.Struct({ agentspace: __S(1730, __c54, 2) }),
      ]);
    case 27:
      return S.suspend(() =>
        S.Struct({
          service: S.String.pipe(T.HttpLabel("service")),
          serviceDetails: __S(2458, __c76, 26),
          kmsKeyArn: S.optional(S.String),
          privateConnectionName: S.optional(S.String),
          targetUrlPrivateConnectionName: S.optional(S.String),
          exchangeUrlPrivateConnectionName: S.optional(S.String),
          name: S.optional(S.String),
          tags: S.optional(__S(256, __c8, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v1/register/{service}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RegisterServiceInput" });
    case 28:
      return S.suspend(() => S.Struct({ authorizationUrl: S.String })).annotate({
        identifier: "OAuthAdditionalStepDetails",
      });
    case 29:
      return S.Union([/*@__PURE__*/ S.Struct({ oauth: __S(2460, __c76, 28) })]);
    case 30:
      return S.suspend(() =>
        S.Struct({
          serviceId: S.optional(S.String),
          additionalStep: S.optional(__S(2461, __c76, 29)),
          kmsKeyArn: S.optional(S.String),
          tags: S.optional(__S(256, __c8, 0)),
        }),
      ).annotate({ identifier: "RegisterServiceOutput" });
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          toolUseId: S.optional(S.String),
          interruptId: S.optional(S.String),
          approvalId: S.optional(S.String),
          buttonText: S.optional(S.String),
          action: S.optional(S.String),
        }),
      ).annotate({ identifier: "ApprovalAction" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          currentPage: S.optional(S.String),
          lastMessage: S.optional(S.String),
          userActionResponse: S.optional(S.String),
          approvalAction: S.optional(__S(2464, __c77, 0)),
        }),
      ).annotate({ identifier: "SendMessageContext" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          executionId: S.String,
          content: S.String,
          context: S.optional(__S(2465, __c77, 1)),
          userId: S.optional(S.String),
          assetIds: S.optional(__S(32, __c1, 0)),
          modelTier: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/agents/agent-space/{agentSpaceId}/chat/sendMessage" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "SendMessageRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({ responseId: S.optional(S.String), sequenceNumber: S.optional(S.Number) }),
      ).annotate({ identifier: "SendMessageResponseCreatedEvent" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          inputTokens: S.optional(S.Number),
          outputTokens: S.optional(S.Number),
          totalTokens: S.optional(S.Number),
        }),
      ).annotate({ identifier: "SendMessageUsageInfo" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          responseId: S.optional(S.String),
          usage: S.optional(__S(2468, __c77, 4)),
          sequenceNumber: S.optional(S.Number),
        }),
      ).annotate({ identifier: "SendMessageResponseCompletedEvent" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          responseId: S.optional(S.String),
          errorCode: S.optional(S.String),
          errorMessage: S.optional(S.String),
          sequenceNumber: S.optional(S.Number),
        }),
      ).annotate({ identifier: "SendMessageResponseFailedEvent" });
    case 7:
      return S.suspend(() =>
        S.Struct({ content: S.optional(S.String), sequenceNumber: S.optional(S.Number) }),
      ).annotate({ identifier: "SendMessageSummaryEvent" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          index: S.optional(S.Number),
          type: S.optional(S.String),
          id: S.optional(S.String),
          parentId: S.optional(S.String),
          sequenceNumber: S.optional(S.Number),
        }),
      ).annotate({ identifier: "SendMessageContentBlockStartEvent" });
    case 9:
      return S.suspend(() => S.Struct({ text: S.optional(S.String) })).annotate({
        identifier: "SendMessageTextDelta",
      });
    case 10:
      return S.suspend(() => S.Struct({ partialJson: S.optional(S.String) })).annotate({
        identifier: "SendMessageJsonDelta",
      });
    case 11:
      return S.Union([
        /*@__PURE__*/ S.Struct({ textDelta: __S(2473, __c77, 9) }),
        /*@__PURE__*/ S.Struct({ jsonDelta: __S(2474, __c77, 10) }),
      ]);
    case 12:
      return S.suspend(() =>
        S.Struct({
          index: S.optional(S.Number),
          delta: S.optional(__S(2475, __c77, 11)),
          sequenceNumber: S.optional(S.Number),
        }),
      ).annotate({ identifier: "SendMessageContentBlockDeltaEvent" });
    case 13:
      return S.suspend(() =>
        S.Struct({
          index: S.optional(S.Number),
          type: S.optional(S.String),
          text: S.optional(S.String),
          last: S.optional(S.Boolean),
          sequenceNumber: S.optional(S.Number),
        }),
      ).annotate({ identifier: "SendMessageContentBlockStopEvent" });
    case 14:
      return T.EventStream(
        /*@__PURE__*/ S.Union([
          /*@__PURE__*/ S.Struct({ responseCreated: __S(2467, __c77, 3) }),
          /*@__PURE__*/ S.Struct({ responseInProgress: __S(2467, __c77, 3) }),
          /*@__PURE__*/ S.Struct({ responseCompleted: __S(2469, __c77, 5) }),
          /*@__PURE__*/ S.Struct({ responseFailed: __S(2470, __c77, 6) }),
          /*@__PURE__*/ S.Struct({ summary: __S(2471, __c77, 7) }),
          /*@__PURE__*/ S.Struct({ heartbeat: __S(64, __c2, 0) }),
          /*@__PURE__*/ S.Struct({ contentBlockStart: __S(2472, __c77, 8) }),
          /*@__PURE__*/ S.Struct({ contentBlockDelta: __S(2476, __c77, 12) }),
          /*@__PURE__*/ S.Struct({ contentBlockStop: __S(2477, __c77, 13) }),
        ]),
      );
    case 15:
      return S.suspend(() =>
        S.Struct({ events: __S(2478, __c77, 14).pipe(T.HttpPayload()) }),
      ).annotate({ identifier: "SendMessageResponse" });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tags: __S(256, __c8, 0),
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
      ).annotate({ identifier: "TagResourceRequest" });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tagKeys: __S(32, __c1, 0).pipe(T.HttpQuery("tagKeys")),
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
      ).annotate({ identifier: "UntagResourceRequest" });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          name: S.optional(S.String),
          description: S.optional(SensitiveString),
          locale: S.optional(S.String),
          preferences: S.optional(__S(320, __c10, 0)),
          awsSourceMode: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/v1/agentspaces/{agentSpaceId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAgentSpaceInput" });
    case 1:
      return S.suspend(() => S.Struct({ agentSpace: __S(321, __c10, 1) })).annotate({
        identifier: "UpdateAgentSpaceOutput",
      });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ tool: S.String, argumentPins: __S(256, __c8, 0) }),
      ).annotate({ identifier: "ApprovalPattern" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          approvalId: S.String.pipe(T.HttpLabel("approvalId")),
          action: S.String,
          finalPattern: S.optional(__S(2592, __c81, 0)),
          reason: S.optional(S.String),
          ttlSeconds: S.optional(S.Number),
          singleUse: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/agents/agent-space/{agentSpaceId}/approvals/{approvalId}/update-action",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateApprovalActionRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          approvalId: S.String,
          status: S.String,
          expiresAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "UpdateApprovalActionResponse" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          metadata: S.optional(S.Any),
          content: S.optional(__S(514, __c16, 2)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/asset/agent-space/{agentSpaceId}/assets/{assetId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAssetRequest" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          assetId: S.String.pipe(T.HttpLabel("assetId")),
          path: S.String.pipe(T.HttpLabel("path")),
          content: S.optional(__S(384, __c12, 0)),
          metadata: S.optional(S.Any),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({
              method: "PATCH",
              uri: "/asset/agent-space/{agentSpaceId}/assets/{assetId}/files/{path+}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAssetFileRequest" });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          associationId: S.String.pipe(T.HttpLabel("associationId")),
          configuration: __S(159, __c4, 31),
          capabilities: S.optional(__S(164, __c5, 4)),
          notificationPolicy: S.optional(__S(166, __c5, 6)),
        }).pipe(
          T.all(
            T.Http({
              method: "PATCH",
              uri: "/v1/agentspaces/{agentSpaceId}/associations/{associationId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAssociationInput" });
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          taskId: S.String.pipe(T.HttpLabel("taskId")),
          taskStatus: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/backlog/agent-space/{agentSpaceId}/tasks/{taskId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateBacklogTaskRequest" });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          executionId: S.String.pipe(T.HttpLabel("executionId")),
          summary: S.optional(S.String),
          archiveStatus: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({
              method: "PATCH",
              uri: "/agents/agent-space/{agentSpaceId}/chat/{executionId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateChatRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          executionId: S.String,
          summary: S.optional(S.String),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          archiveStatus: S.String,
        }),
      ).annotate({ identifier: "UpdateChatResponse" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ state: S.String })).annotate({
        identifier: "GoalScheduleInput",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          goalId: S.String.pipe(T.HttpLabel("goalId")),
          evaluationSchedule: S.optional(__S(2784, __c87, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/backlog/agent-space/{agentSpaceId}/goals/{goalId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateGoalRequest" });
    case 2:
      return S.suspend(() => S.Struct({ goal: __S(2114, __c66, 2) })).annotate({
        identifier: "UpdateGoalResponse",
      });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          idpClientSecret: S.optional(SensitiveString),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/v1/agentspaces/{agentSpaceId}/operator/idp" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateOperatorAppIdpConfigInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ agentSpaceId: S.String, idp: __S(1248, __c39, 0) }),
      ).annotate({ identifier: "UpdateOperatorAppIdpConfigOutput" });
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String.pipe(T.HttpLabel("name")), certificate: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v1/private-connections/{name}/certificate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdatePrivateConnectionCertificateInput" });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          recommendationId: S.String.pipe(T.HttpLabel("recommendationId")),
          status: S.optional(S.String),
          additionalContext: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({
              method: "PATCH",
              uri: "/backlog/agent-space/{agentSpaceId}/recommendations/{recommendationId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateRecommendationRequest" });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")),
          triggerId: S.String.pipe(T.HttpLabel("triggerId")),
          status: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({
              method: "PATCH",
              uri: "/trigger/agent-space/{agentSpaceId}/triggers/{triggerId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateTriggerRequest" });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ agentSpaceId: S.String.pipe(T.HttpLabel("agentSpaceId")) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v1/agentspaces/{agentSpaceId}/associations/validate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ValidateAwsAssociationsInput" });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ path: S.String, message: S.String })).annotate({
        identifier: "ValidationExceptionField",
      });
    case 1:
      return S.Array(__S(2976, __c93, 0));
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
