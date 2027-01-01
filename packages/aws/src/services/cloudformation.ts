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
const ns = /*@__PURE__*/ T.XmlNamespace("http://cloudformation.amazonaws.com/doc/2010-05-15/");
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "CloudFormation",
  serviceShapeName: "CloudFormation",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "cloudformation" });
const ver = /*@__PURE__*/ T.ServiceVersion("2010-05-15");
const proto = /*@__PURE__*/ T.AwsProtocolsAwsQuery();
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
              `https://cloudformation-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            if (_.getAttr(PartitionResult, "name") === "aws-us-gov") {
              return e(`https://cloudformation.${Region}.amazonaws.com`);
            }
            return e(
              `https://cloudformation-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            );
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(
              `https://cloudformation.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://cloudformation.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://cloudformation.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "CloudFormation",
  service: "CloudFormation",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class AlreadyExistsException
  extends /*@__PURE__*/ S.TaggedError<AlreadyExistsException>()(
    "AlreadyExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "AlreadyExistsException", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class CFNRegistryException
  extends /*@__PURE__*/ S.TaggedError<CFNRegistryException>()(
    "CFNRegistryException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "CFNRegistryException", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class ChangeSetNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ChangeSetNotFoundException>()(
    "ChangeSetNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ChangeSetNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withNotFoundError) {}
export class ConcurrentResourcesLimitExceededException
  extends /*@__PURE__*/ S.TaggedError<ConcurrentResourcesLimitExceededException>()(
    "ConcurrentResourcesLimitExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "ConcurrentResourcesLimitExceeded",
        httpResponseCode: 429,
      }),
      /*@__PURE__*/ T.HttpError(429),
    ),
  ).pipe(C.withThrottlingError) {}
export class CreatedButModifiedException
  extends /*@__PURE__*/ S.TaggedError<CreatedButModifiedException>()(
    "CreatedButModifiedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "CreatedButModifiedException", httpResponseCode: 409 }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError) {}
export class GeneratedTemplateNotFoundException
  extends /*@__PURE__*/ S.TaggedError<GeneratedTemplateNotFoundException>()(
    "GeneratedTemplateNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "GeneratedTemplateNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withNotFoundError) {}
export class HookResultNotFoundException
  extends /*@__PURE__*/ S.TaggedError<HookResultNotFoundException>()(
    "HookResultNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "HookResultNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withNotFoundError) {}
export class InsufficientCapabilitiesException
  extends /*@__PURE__*/ S.TaggedError<InsufficientCapabilitiesException>()(
    "InsufficientCapabilitiesException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InsufficientCapabilitiesException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidChangeSetStatusException
  extends /*@__PURE__*/ S.TaggedError<InvalidChangeSetStatusException>()(
    "InvalidChangeSetStatusException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidChangeSetStatus", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidOperationException
  extends /*@__PURE__*/ S.TaggedError<InvalidOperationException>()(
    "InvalidOperationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidOperationException", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidStateTransitionException
  extends /*@__PURE__*/ S.TaggedError<InvalidStateTransitionException>()(
    "InvalidStateTransitionException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidStateTransition", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class LimitExceededException
  extends /*@__PURE__*/ S.TaggedError<LimitExceededException>()(
    "LimitExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "LimitExceededException", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withThrottlingError, C.withRetryableError) {}
export class NameAlreadyExistsException
  extends /*@__PURE__*/ S.TaggedError<NameAlreadyExistsException>()(
    "NameAlreadyExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "NameAlreadyExistsException", httpResponseCode: 409 }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError, C.withAlreadyExistsError) {}
export class NoUpdateToPerform
  extends /*@__PURE__*/ S.TaggedError<NoUpdateToPerform>()(
    "NoUpdateToPerform",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.SyntheticError({
      from: "ValidationError",
      message: { includes: "No updates are to be performed" },
    }),
  ) {}
export class OperationIdAlreadyExistsException
  extends /*@__PURE__*/ S.TaggedError<OperationIdAlreadyExistsException>()(
    "OperationIdAlreadyExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "OperationIdAlreadyExistsException",
        httpResponseCode: 409,
      }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError, C.withAlreadyExistsError) {}
export class OperationInProgressException
  extends /*@__PURE__*/ S.TaggedError<OperationInProgressException>()(
    "OperationInProgressException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "OperationInProgressException",
        httpResponseCode: 409,
      }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError) {}
export class OperationNotFoundException
  extends /*@__PURE__*/ S.TaggedError<OperationNotFoundException>()(
    "OperationNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "OperationNotFoundException", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withNotFoundError) {}
export class OperationStatusCheckFailedException
  extends /*@__PURE__*/ S.TaggedError<OperationStatusCheckFailedException>()(
    "OperationStatusCheckFailedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ConditionalCheckFailed", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class ResourceScanInProgressException
  extends /*@__PURE__*/ S.TaggedError<ResourceScanInProgressException>()(
    "ResourceScanInProgressException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ResourceScanInProgress", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class ResourceScanLimitExceededException
  extends /*@__PURE__*/ S.TaggedError<ResourceScanLimitExceededException>()(
    "ResourceScanLimitExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ResourceScanLimitExceeded", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class ResourceScanNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceScanNotFoundException>()(
    "ResourceScanNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ResourceScanNotFound", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class StackInstanceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<StackInstanceNotFoundException>()(
    "StackInstanceNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "StackInstanceNotFoundException",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withNotFoundError) {}
export class StackNotFound
  extends /*@__PURE__*/ S.TaggedError<StackNotFound>()(
    "StackNotFound",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.SyntheticError({
      from: "ValidationError",
      message: { includes: "does not exist" },
    }),
  ).pipe(C.withNotFoundError) {}
export class StackNotFoundException
  extends /*@__PURE__*/ S.TaggedError<StackNotFoundException>()(
    "StackNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "StackNotFoundException", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withNotFoundError) {}
export class StackRefactorNotFoundException
  extends /*@__PURE__*/ S.TaggedError<StackRefactorNotFoundException>()(
    "StackRefactorNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "StackRefactorNotFoundException",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withNotFoundError) {}
export class StackSetNotEmptyException
  extends /*@__PURE__*/ S.TaggedError<StackSetNotEmptyException>()(
    "StackSetNotEmptyException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "StackSetNotEmptyException", httpResponseCode: 409 }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError) {}
export class StackSetNotFoundException
  extends /*@__PURE__*/ S.TaggedError<StackSetNotFoundException>()(
    "StackSetNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "StackSetNotFoundException", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withNotFoundError) {}
export class StaleRequestException
  extends /*@__PURE__*/ S.TaggedError<StaleRequestException>()(
    "StaleRequestException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "StaleRequestException", httpResponseCode: 409 }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError) {}
export class TokenAlreadyExistsException
  extends /*@__PURE__*/ S.TaggedError<TokenAlreadyExistsException>()(
    "TokenAlreadyExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TokenAlreadyExistsException", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class TypeConfigurationNotFoundException
  extends /*@__PURE__*/ S.TaggedError<TypeConfigurationNotFoundException>()(
    "TypeConfigurationNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "TypeConfigurationNotFoundException",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withNotFoundError) {}
export class TypeNotFoundException
  extends /*@__PURE__*/ S.TaggedError<TypeNotFoundException>()(
    "TypeNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TypeNotFoundException", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withNotFoundError) {}
export class TypePolicyNotFoundException
  extends /*@__PURE__*/ S.TaggedError<TypePolicyNotFoundException>()(
    "TypePolicyNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TypePolicyNotFoundException", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withNotFoundError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ValidationException", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export interface ActivateOrganizationsAccessInput {}
export interface ActivateOrganizationsAccessOutput {}
export type ThirdPartyType = "RESOURCE" | "MODULE" | "HOOK" | (string & {});
export type ThirdPartyTypeArn = string;
export type PublisherId = string;
export type TypeName = string;
export type AutoUpdate = boolean;
export type RoleARN2 = string;
export type LogGroupName = string;
export interface LoggingConfig {
  LogRoleArn?: string | undefined;
  LogGroupName?: string | undefined;
}
export type VersionBump = "MAJOR" | "MINOR" | (string & {});
export type MajorVersion = number;
export interface ActivateTypeInput {
  Type?: ThirdPartyType | undefined;
  PublicTypeArn?: string | undefined;
  PublisherId?: string | undefined;
  TypeName?: string | undefined;
  TypeNameAlias?: string | undefined;
  AutoUpdate?: boolean | undefined;
  LoggingConfig?: LoggingConfig | undefined;
  ExecutionRoleArn?: string | undefined;
  VersionBump?: VersionBump | undefined;
  MajorVersion?: number | undefined;
}
export type PrivateTypeArn = string;
export interface ActivateTypeOutput {
  Arn?: string | undefined;
}
export type TypeArn = string;
export type TypeConfigurationAlias = string;
export type TypeConfigurationArn = string;
export interface TypeConfigurationIdentifier {
  TypeArn?: string | undefined;
  TypeConfigurationAlias?: string | undefined;
  TypeConfigurationArn?: string | undefined;
  Type?: ThirdPartyType | undefined;
  TypeName?: string | undefined;
}
export type TypeConfigurationIdentifiers = TypeConfigurationIdentifier[];
export interface BatchDescribeTypeConfigurationsInput {
  TypeConfigurationIdentifiers?: TypeConfigurationIdentifier[] | undefined;
}
export type ErrorCode = string;
export type ErrorMessage = string;
export interface BatchDescribeTypeConfigurationsError_ {
  ErrorCode?: string | undefined;
  ErrorMessage?: string | undefined;
  TypeConfigurationIdentifier?: TypeConfigurationIdentifier | undefined;
}
export type BatchDescribeTypeConfigurationsErrors = BatchDescribeTypeConfigurationsError_[];
export type UnprocessedTypeConfigurations = TypeConfigurationIdentifier[];
export type TypeConfiguration = string;
export type IsDefaultConfiguration = boolean;
export interface TypeConfigurationDetails {
  Arn?: string | undefined;
  Alias?: string | undefined;
  Configuration?: string | undefined;
  LastUpdated?: Date | undefined;
  TypeArn?: string | undefined;
  TypeName?: string | undefined;
  IsDefaultConfiguration?: boolean | undefined;
}
export type TypeConfigurationDetailsList = TypeConfigurationDetails[];
export interface BatchDescribeTypeConfigurationsOutput {
  Errors?: BatchDescribeTypeConfigurationsError_[] | undefined;
  UnprocessedTypeConfigurations?: TypeConfigurationIdentifier[] | undefined;
  TypeConfigurations?: TypeConfigurationDetails[] | undefined;
}
export type StackName = string;
export type ClientRequestToken = string;
export interface CancelUpdateStackInput {
  StackName?: string | undefined;
  ClientRequestToken?: string | undefined;
}
export interface CancelUpdateStackResponse {}
export type StackNameOrId = string;
export type RoleARN = string;
export type ResourceToSkip = string;
export type ResourcesToSkip = string[];
export type ForceRollback = boolean;
export interface ContinueUpdateRollbackInput {
  StackName?: string | undefined;
  RoleARN?: string | undefined;
  ResourcesToSkip?: string[] | undefined;
  ClientRequestToken?: string | undefined;
  ForceRollback?: boolean | undefined;
}
export interface ContinueUpdateRollbackOutput {}
export type TemplateBody = string;
export type TemplateURL = string;
export type UsePreviousTemplate = boolean;
export type ParameterKey = string;
export type ParameterValue = string;
export type UsePreviousValue = boolean;
export interface Parameter {
  ParameterKey?: string | undefined;
  ParameterValue?: string | undefined;
  UsePreviousValue?: boolean | undefined;
  ResolvedValue?: string | undefined;
}
export type Parameters = Parameter[];
export type Capability =
  | "CAPABILITY_IAM"
  | "CAPABILITY_NAMED_IAM"
  | "CAPABILITY_AUTO_EXPAND"
  | (string & {});
export type Capabilities = Capability[];
export type ResourceType = string;
export type ResourceTypes = string[];
export type Arn = string;
export type Type = string;
export interface RollbackTrigger {
  Arn?: string | undefined;
  Type?: string | undefined;
}
export type RollbackTriggers = RollbackTrigger[];
export type MonitoringTimeInMinutes = number;
export interface RollbackConfiguration {
  RollbackTriggers?: RollbackTrigger[] | undefined;
  MonitoringTimeInMinutes?: number | undefined;
}
export type NotificationARN = string;
export type NotificationARNs = string[];
export type TagKey = string;
export type TagValue = string;
export interface Tag {
  Key?: string | undefined;
  Value?: string | undefined;
}
export type Tags = Tag[];
export type ChangeSetName = string;
export type ClientToken = string;
export type Description = string;
export type ChangeSetType = "CREATE" | "UPDATE" | "IMPORT" | (string & {});
export type LogicalResourceId = string;
export type ResourceIdentifierPropertyKey = string;
export type ResourceIdentifierPropertyValue = string;
export type ResourceIdentifierProperties = { [key: string]: string | undefined };
export interface ResourceToImport {
  ResourceType?: string | undefined;
  LogicalResourceId?: string | undefined;
  ResourceIdentifier?: { [key: string]: string | undefined } | undefined;
}
export type ResourcesToImport = ResourceToImport[];
export type IncludeNestedStacks = boolean;
export type OnStackFailure = "DO_NOTHING" | "ROLLBACK" | "DELETE" | (string & {});
export type ImportExistingResources = boolean;
export type DeploymentMode = "REVERT_DRIFT" | (string & {});
export type DeploymentConfigMode = "STANDARD" | "EXPRESS" | (string & {});
export type DisableRollback = boolean;
export interface DeploymentConfig {
  Mode?: DeploymentConfigMode | undefined;
  DisableRollback?: boolean | undefined;
}
export type DisableValidation = boolean;
export interface CreateChangeSetInput {
  StackName?: string | undefined;
  TemplateBody?: string | undefined;
  TemplateURL?: string | undefined;
  UsePreviousTemplate?: boolean | undefined;
  Parameters?: Parameter[] | undefined;
  Capabilities?: Capability[] | undefined;
  ResourceTypes?: string[] | undefined;
  RoleARN?: string | undefined;
  RollbackConfiguration?: RollbackConfiguration | undefined;
  NotificationARNs?: string[] | undefined;
  Tags?: Tag[] | undefined;
  ChangeSetName?: string | undefined;
  ClientToken?: string | undefined;
  Description?: string | undefined;
  ChangeSetType?: ChangeSetType | undefined;
  ResourcesToImport?: ResourceToImport[] | undefined;
  IncludeNestedStacks?: boolean | undefined;
  OnStackFailure?: OnStackFailure | undefined;
  ImportExistingResources?: boolean | undefined;
  DeploymentMode?: DeploymentMode | undefined;
  DeploymentConfig?: DeploymentConfig | undefined;
  DisableValidation?: boolean | undefined;
}
export type ChangeSetId = string;
export type StackId = string;
export interface CreateChangeSetOutput {
  Id?: string | undefined;
  StackId?: string | undefined;
}
export interface ResourceDefinition {
  ResourceType?: string | undefined;
  LogicalResourceId?: string | undefined;
  ResourceIdentifier?: { [key: string]: string | undefined } | undefined;
}
export type ResourceDefinitions = ResourceDefinition[];
export type GeneratedTemplateName = string;
export type GeneratedTemplateDeletionPolicy = "DELETE" | "RETAIN" | (string & {});
export type GeneratedTemplateUpdateReplacePolicy = "DELETE" | "RETAIN" | (string & {});
export interface TemplateConfiguration {
  DeletionPolicy?: GeneratedTemplateDeletionPolicy | undefined;
  UpdateReplacePolicy?: GeneratedTemplateUpdateReplacePolicy | undefined;
}
export interface CreateGeneratedTemplateInput {
  Resources?: ResourceDefinition[] | undefined;
  GeneratedTemplateName?: string | undefined;
  StackName?: string | undefined;
  TemplateConfiguration?: TemplateConfiguration | undefined;
}
export type GeneratedTemplateId = string;
export interface CreateGeneratedTemplateOutput {
  GeneratedTemplateId?: string | undefined;
}
export type TimeoutMinutes = number;
export type OnFailure = "DO_NOTHING" | "ROLLBACK" | "DELETE" | (string & {});
export type StackPolicyBody = string;
export type StackPolicyURL = string;
export type EnableTerminationProtection = boolean;
export type RetainExceptOnCreate = boolean;
export interface CreateStackInput {
  StackName?: string | undefined;
  TemplateBody?: string | undefined;
  TemplateURL?: string | undefined;
  Parameters?: Parameter[] | undefined;
  DisableRollback?: boolean | undefined;
  RollbackConfiguration?: RollbackConfiguration | undefined;
  TimeoutInMinutes?: number | undefined;
  NotificationARNs?: string[] | undefined;
  Capabilities?: Capability[] | undefined;
  ResourceTypes?: string[] | undefined;
  RoleARN?: string | undefined;
  OnFailure?: OnFailure | undefined;
  StackPolicyBody?: string | undefined;
  StackPolicyURL?: string | undefined;
  Tags?: Tag[] | undefined;
  ClientRequestToken?: string | undefined;
  EnableTerminationProtection?: boolean | undefined;
  RetainExceptOnCreate?: boolean | undefined;
  DeploymentConfig?: DeploymentConfig | undefined;
  DisableValidation?: boolean | undefined;
}
export type OperationId = string;
export interface CreateStackOutput {
  StackId?: string | undefined;
  OperationId?: string | undefined;
}
export type StackSetName = string;
export type Account = string;
export type AccountList = string[];
export type AccountsUrl = string;
export type OrganizationalUnitId = string;
export type OrganizationalUnitIdList = string[];
export type AccountFilterType = "NONE" | "INTERSECTION" | "DIFFERENCE" | "UNION" | (string & {});
export interface DeploymentTargets {
  Accounts?: string[] | undefined;
  AccountsUrl?: string | undefined;
  OrganizationalUnitIds?: string[] | undefined;
  AccountFilterType?: AccountFilterType | undefined;
}
export type Region = string;
export type RegionList = string[];
export type RegionConcurrencyType = "SEQUENTIAL" | "PARALLEL" | (string & {});
export type FailureToleranceCount = number;
export type FailureTolerancePercentage = number;
export type MaxConcurrentCount = number;
export type MaxConcurrentPercentage = number;
export type ConcurrencyMode = "STRICT_FAILURE_TOLERANCE" | "SOFT_FAILURE_TOLERANCE" | (string & {});
export interface StackSetOperationPreferences {
  RegionConcurrencyType?: RegionConcurrencyType | undefined;
  RegionOrder?: string[] | undefined;
  FailureToleranceCount?: number | undefined;
  FailureTolerancePercentage?: number | undefined;
  MaxConcurrentCount?: number | undefined;
  MaxConcurrentPercentage?: number | undefined;
  ConcurrencyMode?: ConcurrencyMode | undefined;
}
export type CallAs = "SELF" | "DELEGATED_ADMIN" | (string & {});
export interface CreateStackInstancesInput {
  StackSetName?: string | undefined;
  Accounts?: string[] | undefined;
  DeploymentTargets?: DeploymentTargets | undefined;
  Regions?: string[] | undefined;
  ParameterOverrides?: Parameter[] | undefined;
  OperationPreferences?: StackSetOperationPreferences | undefined;
  OperationId?: string | undefined;
  CallAs?: CallAs | undefined;
}
export interface CreateStackInstancesOutput {
  OperationId?: string | undefined;
}
export type EnableStackCreation = boolean;
export interface ResourceLocation {
  StackName?: string | undefined;
  LogicalResourceId?: string | undefined;
}
export interface ResourceMapping {
  Source?: ResourceLocation | undefined;
  Destination?: ResourceLocation | undefined;
}
export type ResourceMappings = ResourceMapping[];
export interface StackDefinition {
  StackName?: string | undefined;
  TemplateBody?: string | undefined;
  TemplateURL?: string | undefined;
}
export type StackDefinitions = StackDefinition[];
export interface CreateStackRefactorInput {
  Description?: string | undefined;
  EnableStackCreation?: boolean | undefined;
  ResourceMappings?: ResourceMapping[] | undefined;
  StackDefinitions?: StackDefinition[] | undefined;
}
export type StackRefactorId = string;
export interface CreateStackRefactorOutput {
  StackRefactorId: string;
}
export type ExecutionRoleName = string;
export type PermissionModels = "SERVICE_MANAGED" | "SELF_MANAGED" | (string & {});
export type AutoDeploymentNullable = boolean;
export type RetainStacksOnAccountRemovalNullable = boolean;
export type StackSetARN = string;
export type StackSetARNList = string[];
export interface AutoDeployment {
  Enabled?: boolean | undefined;
  RetainStacksOnAccountRemoval?: boolean | undefined;
  DependsOn?: string[] | undefined;
}
export type ManagedExecutionNullable = boolean;
export interface ManagedExecution {
  Active?: boolean | undefined;
}
export type StackSetOutputBucket = string;
export interface CreateStackSetInput {
  StackSetName?: string | undefined;
  Description?: string | undefined;
  TemplateBody?: string | undefined;
  TemplateURL?: string | undefined;
  StackId?: string | undefined;
  Parameters?: Parameter[] | undefined;
  Capabilities?: Capability[] | undefined;
  Tags?: Tag[] | undefined;
  AdministrationRoleARN?: string | undefined;
  ExecutionRoleName?: string | undefined;
  PermissionModel?: PermissionModels | undefined;
  AutoDeployment?: AutoDeployment | undefined;
  CallAs?: CallAs | undefined;
  ClientRequestToken?: string | undefined;
  ManagedExecution?: ManagedExecution | undefined;
  ExecutionRoleTemplateBody?: string | undefined;
  ExecutionRoleTemplateUrl?: string | undefined;
  StackSetOutputBucket?: string | undefined;
}
export type StackSetId = string;
export interface CreateStackSetOutput {
  StackSetId?: string | undefined;
}
export interface DeactivateOrganizationsAccessInput {}
export interface DeactivateOrganizationsAccessOutput {}
export interface DeactivateTypeInput {
  TypeName?: string | undefined;
  Type?: ThirdPartyType | undefined;
  Arn?: string | undefined;
}
export interface DeactivateTypeOutput {}
export type ChangeSetNameOrId = string;
export interface DeleteChangeSetInput {
  ChangeSetName?: string | undefined;
  StackName?: string | undefined;
}
export interface DeleteChangeSetOutput {}
export interface DeleteGeneratedTemplateInput {
  GeneratedTemplateName?: string | undefined;
}
export interface DeleteGeneratedTemplateResponse {}
export type RetainResources = string[];
export type DeletionMode = "STANDARD" | "FORCE_DELETE_STACK" | (string & {});
export interface DeleteStackInput {
  StackName?: string | undefined;
  RetainResources?: string[] | undefined;
  RoleARN?: string | undefined;
  ClientRequestToken?: string | undefined;
  DeletionMode?: DeletionMode | undefined;
  DeploymentConfig?: DeploymentConfig | undefined;
}
export interface DeleteStackResponse {}
export type RetainStacks = boolean;
export interface DeleteStackInstancesInput {
  StackSetName?: string | undefined;
  Accounts?: string[] | undefined;
  DeploymentTargets?: DeploymentTargets | undefined;
  Regions?: string[] | undefined;
  OperationPreferences?: StackSetOperationPreferences | undefined;
  RetainStacks?: boolean | undefined;
  OperationId?: string | undefined;
  CallAs?: CallAs | undefined;
}
export interface DeleteStackInstancesOutput {
  OperationId?: string | undefined;
}
export interface DeleteStackSetInput {
  StackSetName?: string | undefined;
  CallAs?: CallAs | undefined;
}
export interface DeleteStackSetOutput {}
export type RegistryType = "RESOURCE" | "MODULE" | "HOOK" | (string & {});
export interface DeleteTypePolicyInput {
  Type?: RegistryType | undefined;
  TypeName?: string | undefined;
}
export interface DeleteTypePolicyOutput {}
export type TypeVersionId = string;
export interface DeregisterTypeInput {
  Arn?: string | undefined;
  Type?: RegistryType | undefined;
  TypeName?: string | undefined;
  VersionId?: string | undefined;
}
export interface DeregisterTypeOutput {}
export type NextToken = string;
export interface DescribeAccountLimitsInput {
  NextToken?: string | undefined;
}
export type LimitName = string;
export type LimitValue = number;
export interface AccountLimit {
  Name?: string | undefined;
  Value?: number | undefined;
}
export type AccountLimitList = AccountLimit[];
export interface DescribeAccountLimitsOutput {
  AccountLimits?: AccountLimit[] | undefined;
  NextToken?: string | undefined;
}
export type IncludePropertyValues = boolean;
export interface DescribeChangeSetInput {
  ChangeSetName?: string | undefined;
  StackName?: string | undefined;
  NextToken?: string | undefined;
  IncludePropertyValues?: boolean | undefined;
}
export type CreationTime = Date;
export type ExecutionStatus =
  | "UNAVAILABLE"
  | "AVAILABLE"
  | "EXECUTE_IN_PROGRESS"
  | "EXECUTE_COMPLETE"
  | "EXECUTE_FAILED"
  | "OBSOLETE"
  | (string & {});
export type ChangeSetStatus =
  | "CREATE_PENDING"
  | "CREATE_IN_PROGRESS"
  | "CREATE_COMPLETE"
  | "DELETE_PENDING"
  | "DELETE_IN_PROGRESS"
  | "DELETE_COMPLETE"
  | "DELETE_FAILED"
  | "FAILED"
  | (string & {});
export type ChangeSetStatusReason = string;
export type StackDriftStatus = "DRIFTED" | "IN_SYNC" | "UNKNOWN" | "NOT_CHECKED" | (string & {});
export type ChangeType = "Resource" | (string & {});
export type HookInvocationCount = number;
export type PolicyAction =
  | "Delete"
  | "Retain"
  | "Snapshot"
  | "ReplaceAndDelete"
  | "ReplaceAndRetain"
  | "ReplaceAndSnapshot"
  | (string & {});
export type ChangeAction =
  | "Add"
  | "Modify"
  | "Remove"
  | "Import"
  | "Dynamic"
  | "SyncWithActual"
  | (string & {});
export type PhysicalResourceId = string;
export type Replacement = "True" | "False" | "Conditional" | (string & {});
export type ResourceAttribute =
  | "Properties"
  | "Metadata"
  | "CreationPolicy"
  | "UpdatePolicy"
  | "DeletionPolicy"
  | "UpdateReplacePolicy"
  | "Tags"
  | (string & {});
export type Scope = ResourceAttribute[];
export type StackResourceDriftStatus =
  | "IN_SYNC"
  | "MODIFIED"
  | "DELETED"
  | "NOT_CHECKED"
  | "UNKNOWN"
  | "UNSUPPORTED"
  | (string & {});
export type ResourcePropertyPath = string;
export type DriftIgnoredReason =
  | "MANAGED_BY_AWS"
  | "WRITE_ONLY_PROPERTY"
  | "SENSITIVE_PROPERTY"
  | (string & {});
export interface ResourceDriftIgnoredAttribute {
  Path?: string | undefined;
  Reason?: DriftIgnoredReason | undefined;
}
export type ResourceDriftIgnoredAttributes = ResourceDriftIgnoredAttribute[];
export type PropertyName = string;
export type RequiresRecreation = "Never" | "Conditionally" | "Always" | (string & {});
export type BeforeValue = string;
export type AfterValue = string;
export type BeforeValueFrom = "PREVIOUS_DEPLOYMENT_STATE" | "ACTUAL_STATE" | (string & {});
export type AfterValueFrom = "TEMPLATE" | (string & {});
export type ResourceDriftPreviousValue = string;
export type ResourceDriftActualValue = string;
export interface LiveResourceDrift {
  PreviousValue?: string | undefined;
  ActualValue?: string | undefined;
  DriftDetectionTimestamp?: Date | undefined;
}
export type AttributeChangeType = "Add" | "Remove" | "Modify" | "SyncWithActual" | (string & {});
export interface ResourceTargetDefinition {
  Attribute?: ResourceAttribute | undefined;
  Name?: string | undefined;
  RequiresRecreation?: RequiresRecreation | undefined;
  Path?: string | undefined;
  BeforeValue?: string | undefined;
  AfterValue?: string | undefined;
  BeforeValueFrom?: BeforeValueFrom | undefined;
  AfterValueFrom?: AfterValueFrom | undefined;
  Drift?: LiveResourceDrift | undefined;
  AttributeChangeType?: AttributeChangeType | undefined;
}
export type EvaluationType = "Static" | "Dynamic" | (string & {});
export type ChangeSource =
  | "ResourceReference"
  | "ParameterReference"
  | "ResourceAttribute"
  | "DirectModification"
  | "Automatic"
  | "NoModification"
  | (string & {});
export type CausingEntity = string;
export interface ResourceChangeDetail {
  Target?: ResourceTargetDefinition | undefined;
  Evaluation?: EvaluationType | undefined;
  ChangeSource?: ChangeSource | undefined;
  CausingEntity?: string | undefined;
}
export type ResourceChangeDetails = ResourceChangeDetail[];
export type TypeHierarchy = string;
export type LogicalIdHierarchy = string;
export interface ModuleInfo {
  TypeHierarchy?: string | undefined;
  LogicalIdHierarchy?: string | undefined;
}
export type BeforeContext = string;
export type AfterContext = string;
export type PreviousDeploymentContext = string;
export interface ResourceChange {
  PolicyAction?: PolicyAction | undefined;
  Action?: ChangeAction | undefined;
  LogicalResourceId?: string | undefined;
  PhysicalResourceId?: string | undefined;
  ResourceType?: string | undefined;
  Replacement?: Replacement | undefined;
  Scope?: ResourceAttribute[] | undefined;
  ResourceDriftStatus?: StackResourceDriftStatus | undefined;
  ResourceDriftIgnoredAttributes?: ResourceDriftIgnoredAttribute[] | undefined;
  Details?: ResourceChangeDetail[] | undefined;
  ChangeSetId?: string | undefined;
  ModuleInfo?: ModuleInfo | undefined;
  BeforeContext?: string | undefined;
  AfterContext?: string | undefined;
  PreviousDeploymentContext?: string | undefined;
}
export interface Change {
  Type?: ChangeType | undefined;
  HookInvocationCount?: number | undefined;
  ResourceChange?: ResourceChange | undefined;
}
export type Changes = Change[];
export interface DescribeChangeSetOutput {
  ChangeSetName?: string | undefined;
  ChangeSetId?: string | undefined;
  StackId?: string | undefined;
  StackName?: string | undefined;
  Description?: string | undefined;
  Parameters?: Parameter[] | undefined;
  CreationTime?: Date | undefined;
  ExecutionStatus?: ExecutionStatus | undefined;
  Status?: ChangeSetStatus | undefined;
  StatusReason?: string | undefined;
  StackDriftStatus?: StackDriftStatus | undefined;
  NotificationARNs?: string[] | undefined;
  RollbackConfiguration?:
    | (RollbackConfiguration & { RollbackTriggers: (RollbackTrigger & { Arn: Arn; Type: Type })[] })
    | undefined;
  Capabilities?: Capability[] | undefined;
  Tags?: (Tag & { Key: TagKey; Value: TagValue })[] | undefined;
  Changes?: Change[] | undefined;
  NextToken?: string | undefined;
  IncludeNestedStacks?: boolean | undefined;
  ParentChangeSetId?: string | undefined;
  RootChangeSetId?: string | undefined;
  OnStackFailure?: OnStackFailure | undefined;
  ImportExistingResources?: boolean | undefined;
  DeploymentMode?: DeploymentMode | undefined;
  DeploymentConfig?: DeploymentConfig | undefined;
}
export interface DescribeChangeSetHooksInput {
  ChangeSetName?: string | undefined;
  StackName?: string | undefined;
  NextToken?: string | undefined;
  LogicalResourceId?: string | undefined;
}
export type HookInvocationPoint = "PRE_PROVISION" | (string & {});
export type HookFailureMode = "FAIL" | "WARN" | (string & {});
export type HookTypeName = string;
export type HookTypeVersionId = string;
export type HookTypeConfigurationVersionId = string;
export type HookTargetType = "RESOURCE" | (string & {});
export type HookTargetTypeName = string;
export interface ChangeSetHookResourceTargetDetails {
  LogicalResourceId?: string | undefined;
  ResourceType?: string | undefined;
  ResourceAction?: ChangeAction | undefined;
}
export interface ChangeSetHookTargetDetails {
  TargetType?: HookTargetType | undefined;
  ResourceTargetDetails?: ChangeSetHookResourceTargetDetails | undefined;
}
export interface ChangeSetHook {
  InvocationPoint?: HookInvocationPoint | undefined;
  FailureMode?: HookFailureMode | undefined;
  TypeName?: string | undefined;
  TypeVersionId?: string | undefined;
  TypeConfigurationVersionId?: string | undefined;
  TargetDetails?: ChangeSetHookTargetDetails | undefined;
}
export type ChangeSetHooks = ChangeSetHook[];
export type ChangeSetHooksStatus = "PLANNING" | "PLANNED" | "UNAVAILABLE" | (string & {});
export interface DescribeChangeSetHooksOutput {
  ChangeSetId?: string | undefined;
  ChangeSetName?: string | undefined;
  Hooks?: ChangeSetHook[] | undefined;
  Status?: ChangeSetHooksStatus | undefined;
  NextToken?: string | undefined;
  StackId?: string | undefined;
  StackName?: string | undefined;
}
export type FailedEventsFilter = boolean;
export interface EventFilter {
  FailedEvents?: boolean | undefined;
}
export interface DescribeEventsInput {
  StackName?: string | undefined;
  ChangeSetName?: string | undefined;
  OperationId?: string | undefined;
  Filters?: EventFilter | undefined;
  NextToken?: string | undefined;
}
export type EventId = string;
export type OperationType =
  | "CREATE_STACK"
  | "UPDATE_STACK"
  | "DELETE_STACK"
  | "CONTINUE_ROLLBACK"
  | "ROLLBACK"
  | "CREATE_CHANGESET"
  | (string & {});
export type BeaconStackOperationStatus = "IN_PROGRESS" | "SUCCEEDED" | "FAILED" | (string & {});
export type EventType =
  | "STACK_EVENT"
  | "PROGRESS_EVENT"
  | "VALIDATION_ERROR"
  | "PROVISIONING_ERROR"
  | "HOOK_INVOCATION_ERROR"
  | (string & {});
export type ResourceStatus =
  | "CREATE_IN_PROGRESS"
  | "CREATE_FAILED"
  | "CREATE_COMPLETE"
  | "DELETE_IN_PROGRESS"
  | "DELETE_FAILED"
  | "DELETE_COMPLETE"
  | "DELETE_SKIPPED"
  | "UPDATE_IN_PROGRESS"
  | "UPDATE_FAILED"
  | "UPDATE_COMPLETE"
  | "IMPORT_FAILED"
  | "IMPORT_COMPLETE"
  | "IMPORT_IN_PROGRESS"
  | "IMPORT_ROLLBACK_IN_PROGRESS"
  | "IMPORT_ROLLBACK_FAILED"
  | "IMPORT_ROLLBACK_COMPLETE"
  | "EXPORT_FAILED"
  | "EXPORT_COMPLETE"
  | "EXPORT_IN_PROGRESS"
  | "EXPORT_ROLLBACK_IN_PROGRESS"
  | "EXPORT_ROLLBACK_FAILED"
  | "EXPORT_ROLLBACK_COMPLETE"
  | "UPDATE_ROLLBACK_IN_PROGRESS"
  | "UPDATE_ROLLBACK_COMPLETE"
  | "UPDATE_ROLLBACK_FAILED"
  | "ROLLBACK_IN_PROGRESS"
  | "ROLLBACK_COMPLETE"
  | "ROLLBACK_FAILED"
  | (string & {});
export type ResourceStatusReason = string;
export type ResourceProperties = string;
export type HookType = string;
export type HookStatus =
  | "HOOK_IN_PROGRESS"
  | "HOOK_COMPLETE_SUCCEEDED"
  | "HOOK_COMPLETE_FAILED"
  | "HOOK_FAILED"
  | (string & {});
export type HookStatusReason = string;
export type DetailedStatus = "CONFIGURATION_COMPLETE" | "VALIDATION_FAILED" | (string & {});
export type ValidationName = string;
export type ValidationStatus = "FAILED" | "SKIPPED" | (string & {});
export type ValidationStatusReason = string;
export type ValidationPath = string;
export interface OperationEvent {
  EventId?: string | undefined;
  StackId?: string | undefined;
  OperationId?: string | undefined;
  OperationType?: OperationType | undefined;
  OperationStatus?: BeaconStackOperationStatus | undefined;
  EventType?: EventType | undefined;
  LogicalResourceId?: string | undefined;
  PhysicalResourceId?: string | undefined;
  ResourceType?: string | undefined;
  Timestamp?: Date | undefined;
  StartTime?: Date | undefined;
  EndTime?: Date | undefined;
  ResourceStatus?: ResourceStatus | undefined;
  ResourceStatusReason?: string | undefined;
  ResourceProperties?: string | undefined;
  ClientRequestToken?: string | undefined;
  HookType?: string | undefined;
  HookStatus?: HookStatus | undefined;
  HookStatusReason?: string | undefined;
  HookInvocationPoint?: HookInvocationPoint | undefined;
  HookFailureMode?: HookFailureMode | undefined;
  DetailedStatus?: DetailedStatus | undefined;
  ValidationFailureMode?: HookFailureMode | undefined;
  ValidationName?: string | undefined;
  ValidationStatus?: ValidationStatus | undefined;
  ValidationStatusReason?: string | undefined;
  ValidationPath?: string | undefined;
}
export type OperationEvents = OperationEvent[];
export interface DescribeEventsOutput {
  OperationEvents?: OperationEvent[] | undefined;
  NextToken?: string | undefined;
}
export interface DescribeGeneratedTemplateInput {
  GeneratedTemplateName?: string | undefined;
}
export type GeneratedTemplateResourceStatus =
  | "PENDING"
  | "IN_PROGRESS"
  | "FAILED"
  | "COMPLETE"
  | (string & {});
export type WarningType =
  | "MUTUALLY_EXCLUSIVE_PROPERTIES"
  | "UNSUPPORTED_PROPERTIES"
  | "MUTUALLY_EXCLUSIVE_TYPES"
  | "EXCLUDED_PROPERTIES"
  | "EXCLUDED_RESOURCES"
  | (string & {});
export type PropertyPath = string;
export type RequiredProperty = boolean;
export type PropertyDescription = string;
export interface WarningProperty {
  PropertyPath?: string | undefined;
  Required?: boolean | undefined;
  Description?: string | undefined;
}
export type WarningProperties = WarningProperty[];
export interface WarningDetail {
  Type?: WarningType | undefined;
  Properties?: WarningProperty[] | undefined;
}
export type WarningDetails = WarningDetail[];
export interface ResourceDetail {
  ResourceType?: string | undefined;
  LogicalResourceId?: string | undefined;
  ResourceIdentifier?: { [key: string]: string | undefined } | undefined;
  ResourceStatus?: GeneratedTemplateResourceStatus | undefined;
  ResourceStatusReason?: string | undefined;
  Warnings?: WarningDetail[] | undefined;
}
export type ResourceDetails = ResourceDetail[];
export type GeneratedTemplateStatus =
  | "CREATE_PENDING"
  | "UPDATE_PENDING"
  | "DELETE_PENDING"
  | "CREATE_IN_PROGRESS"
  | "UPDATE_IN_PROGRESS"
  | "DELETE_IN_PROGRESS"
  | "FAILED"
  | "COMPLETE"
  | (string & {});
export type TemplateStatusReason = string;
export type LastUpdatedTime = Date;
export type ResourcesSucceeded = number;
export type ResourcesFailed = number;
export type ResourcesProcessing = number;
export type ResourcesPending = number;
export interface TemplateProgress {
  ResourcesSucceeded?: number | undefined;
  ResourcesFailed?: number | undefined;
  ResourcesProcessing?: number | undefined;
  ResourcesPending?: number | undefined;
}
export type TotalWarnings = number;
export interface DescribeGeneratedTemplateOutput {
  GeneratedTemplateId?: string | undefined;
  GeneratedTemplateName?: string | undefined;
  Resources?: ResourceDetail[] | undefined;
  Status?: GeneratedTemplateStatus | undefined;
  StatusReason?: string | undefined;
  CreationTime?: Date | undefined;
  LastUpdatedTime?: Date | undefined;
  Progress?: TemplateProgress | undefined;
  StackId?: string | undefined;
  TemplateConfiguration?: TemplateConfiguration | undefined;
  TotalWarnings?: number | undefined;
}
export interface DescribeOrganizationsAccessInput {
  CallAs?: CallAs | undefined;
}
export type OrganizationStatus = "ENABLED" | "DISABLED" | "DISABLED_PERMANENTLY" | (string & {});
export interface DescribeOrganizationsAccessOutput {
  Status?: OrganizationStatus | undefined;
}
export interface DescribePublisherInput {
  PublisherId?: string | undefined;
}
export type PublisherStatus = "VERIFIED" | "UNVERIFIED" | (string & {});
export type IdentityProvider = "AWS_Marketplace" | "GitHub" | "Bitbucket" | (string & {});
export type PublisherProfile = string;
export interface DescribePublisherOutput {
  PublisherId?: string | undefined;
  PublisherStatus?: PublisherStatus | undefined;
  IdentityProvider?: IdentityProvider | undefined;
  PublisherProfile?: string | undefined;
}
export type ResourceScanId = string;
export interface DescribeResourceScanInput {
  ResourceScanId?: string | undefined;
}
export type ResourceScanStatus = "IN_PROGRESS" | "FAILED" | "COMPLETE" | "EXPIRED" | (string & {});
export type ResourceScanStatusReason = string;
export type PercentageCompleted = number;
export type ResourcesScanned = number;
export type ResourcesRead = number;
export type ResourceTypeFilter = string;
export type ResourceTypeFilters = string[];
export interface ScanFilter {
  Types?: string[] | undefined;
}
export type ScanFilters = ScanFilter[];
export interface DescribeResourceScanOutput {
  ResourceScanId?: string | undefined;
  Status?: ResourceScanStatus | undefined;
  StatusReason?: string | undefined;
  StartTime?: Date | undefined;
  EndTime?: Date | undefined;
  PercentageCompleted?: number | undefined;
  ResourceTypes?: string[] | undefined;
  ResourcesScanned?: number | undefined;
  ResourcesRead?: number | undefined;
  ScanFilters?: ScanFilter[] | undefined;
}
export type StackDriftDetectionId = string;
export interface DescribeStackDriftDetectionStatusInput {
  StackDriftDetectionId?: string | undefined;
}
export type StackDriftDetectionStatus =
  | "DETECTION_IN_PROGRESS"
  | "DETECTION_FAILED"
  | "DETECTION_COMPLETE"
  | (string & {});
export type StackDriftDetectionStatusReason = string;
export type BoxedInteger = number;
export interface DescribeStackDriftDetectionStatusOutput {
  StackId: string;
  StackDriftDetectionId: string;
  StackDriftStatus?: StackDriftStatus | undefined;
  DetectionStatus: StackDriftDetectionStatus;
  DetectionStatusReason?: string | undefined;
  DriftedStackResourceCount?: number | undefined;
  Timestamp: Date;
}
export interface DescribeStackEventsInput {
  StackName?: string | undefined;
  NextToken?: string | undefined;
}
export type HookInvocationId = string;
export interface StackEvent {
  StackId?: string | undefined;
  EventId?: string | undefined;
  StackName?: string | undefined;
  OperationId?: string | undefined;
  LogicalResourceId?: string | undefined;
  PhysicalResourceId?: string | undefined;
  ResourceType?: string | undefined;
  Timestamp?: Date | undefined;
  ResourceStatus?: ResourceStatus | undefined;
  ResourceStatusReason?: string | undefined;
  ResourceProperties?: string | undefined;
  ClientRequestToken?: string | undefined;
  HookType?: string | undefined;
  HookStatus?: HookStatus | undefined;
  HookStatusReason?: string | undefined;
  HookInvocationPoint?: HookInvocationPoint | undefined;
  HookInvocationId?: string | undefined;
  HookFailureMode?: HookFailureMode | undefined;
  DetailedStatus?: DetailedStatus | undefined;
}
export type StackEvents = StackEvent[];
export interface DescribeStackEventsOutput {
  StackEvents?:
    | (StackEvent & { StackId: StackId; EventId: EventId; StackName: StackName; Timestamp: Date })[]
    | undefined;
  NextToken?: string | undefined;
}
export interface DescribeStackInstanceInput {
  StackSetName?: string | undefined;
  StackInstanceAccount?: string | undefined;
  StackInstanceRegion?: string | undefined;
  CallAs?: CallAs | undefined;
}
export type StackInstanceStatus = "CURRENT" | "OUTDATED" | "INOPERABLE" | (string & {});
export type StackInstanceDetailedStatus =
  | "PENDING"
  | "RUNNING"
  | "SUCCEEDED"
  | "FAILED"
  | "CANCELLED"
  | "INOPERABLE"
  | "SKIPPED_SUSPENDED_ACCOUNT"
  | "FAILED_IMPORT"
  | (string & {});
export interface StackInstanceComprehensiveStatus {
  DetailedStatus?: StackInstanceDetailedStatus | undefined;
}
export type Reason = string;
export interface StackInstance {
  StackSetId?: string | undefined;
  Region?: string | undefined;
  Account?: string | undefined;
  StackId?: string | undefined;
  ParameterOverrides?: Parameter[] | undefined;
  Status?: StackInstanceStatus | undefined;
  StackInstanceStatus?: StackInstanceComprehensiveStatus | undefined;
  StatusReason?: string | undefined;
  OrganizationalUnitId?: string | undefined;
  DriftStatus?: StackDriftStatus | undefined;
  LastDriftCheckTimestamp?: Date | undefined;
  LastOperationId?: string | undefined;
}
export interface DescribeStackInstanceOutput {
  StackInstance?: StackInstance | undefined;
}
export interface DescribeStackRefactorInput {
  StackRefactorId?: string | undefined;
}
export type StackIds = string[];
export type StackRefactorExecutionStatus =
  | "UNAVAILABLE"
  | "AVAILABLE"
  | "OBSOLETE"
  | "EXECUTE_IN_PROGRESS"
  | "EXECUTE_COMPLETE"
  | "EXECUTE_FAILED"
  | "ROLLBACK_IN_PROGRESS"
  | "ROLLBACK_COMPLETE"
  | "ROLLBACK_FAILED"
  | (string & {});
export type ExecutionStatusReason = string;
export type StackRefactorStatus =
  | "CREATE_IN_PROGRESS"
  | "CREATE_COMPLETE"
  | "CREATE_FAILED"
  | "DELETE_IN_PROGRESS"
  | "DELETE_COMPLETE"
  | "DELETE_FAILED"
  | (string & {});
export type StackRefactorStatusReason = string;
export interface DescribeStackRefactorOutput {
  Description?: string | undefined;
  StackRefactorId?: string | undefined;
  StackIds?: string[] | undefined;
  ExecutionStatus?: StackRefactorExecutionStatus | undefined;
  ExecutionStatusReason?: string | undefined;
  Status?: StackRefactorStatus | undefined;
  StatusReason?: string | undefined;
}
export interface DescribeStackResourceInput {
  StackName?: string | undefined;
  LogicalResourceId?: string | undefined;
}
export type Metadata = string;
export interface StackResourceDriftInformation {
  StackResourceDriftStatus?: StackResourceDriftStatus | undefined;
  LastCheckTimestamp?: Date | undefined;
}
export interface StackResourceDetail {
  StackName?: string | undefined;
  StackId?: string | undefined;
  LogicalResourceId?: string | undefined;
  PhysicalResourceId?: string | undefined;
  ResourceType?: string | undefined;
  LastUpdatedTimestamp?: Date | undefined;
  ResourceStatus?: ResourceStatus | undefined;
  ResourceStatusReason?: string | undefined;
  Description?: string | undefined;
  Metadata?: string | undefined;
  DriftInformation?: StackResourceDriftInformation | undefined;
  ModuleInfo?: ModuleInfo | undefined;
}
export interface DescribeStackResourceOutput {
  StackResourceDetail?:
    | (StackResourceDetail & {
        LogicalResourceId: LogicalResourceId;
        ResourceType: ResourceType;
        LastUpdatedTimestamp: Date;
        ResourceStatus: ResourceStatus;
        DriftInformation: StackResourceDriftInformation & {
          StackResourceDriftStatus: StackResourceDriftStatus;
        };
      })
    | undefined;
}
export type StackResourceDriftStatusFilters = StackResourceDriftStatus[];
export type BoxedMaxResults = number;
export interface DescribeStackResourceDriftsInput {
  StackName?: string | undefined;
  StackResourceDriftStatusFilters?: StackResourceDriftStatus[] | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export type Key = string;
export type Value = string;
export interface PhysicalResourceIdContextKeyValuePair {
  Key?: string | undefined;
  Value?: string | undefined;
}
export type PhysicalResourceIdContext = PhysicalResourceIdContextKeyValuePair[];
export type Properties = string;
export type PropertyValue = string;
export type DifferenceType = "ADD" | "REMOVE" | "NOT_EQUAL" | (string & {});
export interface PropertyDifference {
  PropertyPath?: string | undefined;
  ExpectedValue?: string | undefined;
  ActualValue?: string | undefined;
  DifferenceType?: DifferenceType | undefined;
}
export type PropertyDifferences = PropertyDifference[];
export type StackResourceDriftStatusReason = string;
export interface StackResourceDrift {
  StackId?: string | undefined;
  LogicalResourceId?: string | undefined;
  PhysicalResourceId?: string | undefined;
  PhysicalResourceIdContext?: PhysicalResourceIdContextKeyValuePair[] | undefined;
  ResourceType?: string | undefined;
  ExpectedProperties?: string | undefined;
  ActualProperties?: string | undefined;
  PropertyDifferences?: PropertyDifference[] | undefined;
  StackResourceDriftStatus?: StackResourceDriftStatus | undefined;
  Timestamp?: Date | undefined;
  ModuleInfo?: ModuleInfo | undefined;
  DriftStatusReason?: string | undefined;
}
export type StackResourceDrifts = StackResourceDrift[];
export interface DescribeStackResourceDriftsOutput {
  StackResourceDrifts: (StackResourceDrift & {
    StackId: StackId;
    LogicalResourceId: LogicalResourceId;
    ResourceType: ResourceType;
    StackResourceDriftStatus: StackResourceDriftStatus;
    Timestamp: Date;
    PhysicalResourceIdContext: (PhysicalResourceIdContextKeyValuePair & {
      Key: Key;
      Value: Value;
    })[];
    PropertyDifferences: (PropertyDifference & {
      PropertyPath: PropertyPath;
      ExpectedValue: PropertyValue;
      ActualValue: PropertyValue;
      DifferenceType: DifferenceType;
    })[];
  })[];
  NextToken?: string | undefined;
}
export interface DescribeStackResourcesInput {
  StackName?: string | undefined;
  LogicalResourceId?: string | undefined;
  PhysicalResourceId?: string | undefined;
}
export interface StackResource {
  StackName?: string | undefined;
  StackId?: string | undefined;
  LogicalResourceId?: string | undefined;
  PhysicalResourceId?: string | undefined;
  ResourceType?: string | undefined;
  Timestamp?: Date | undefined;
  ResourceStatus?: ResourceStatus | undefined;
  ResourceStatusReason?: string | undefined;
  Description?: string | undefined;
  DriftInformation?: StackResourceDriftInformation | undefined;
  ModuleInfo?: ModuleInfo | undefined;
}
export type StackResources = StackResource[];
export interface DescribeStackResourcesOutput {
  StackResources?:
    | (StackResource & {
        LogicalResourceId: LogicalResourceId;
        ResourceType: ResourceType;
        Timestamp: Date;
        ResourceStatus: ResourceStatus;
        DriftInformation: StackResourceDriftInformation & {
          StackResourceDriftStatus: StackResourceDriftStatus;
        };
      })[]
    | undefined;
}
export interface DescribeStacksInput {
  StackName?: string | undefined;
  NextToken?: string | undefined;
}
export type DeletionTime = Date;
export type StackStatus =
  | "CREATE_IN_PROGRESS"
  | "CREATE_FAILED"
  | "CREATE_COMPLETE"
  | "ROLLBACK_IN_PROGRESS"
  | "ROLLBACK_FAILED"
  | "ROLLBACK_COMPLETE"
  | "DELETE_IN_PROGRESS"
  | "DELETE_FAILED"
  | "DELETE_COMPLETE"
  | "UPDATE_IN_PROGRESS"
  | "UPDATE_COMPLETE_CLEANUP_IN_PROGRESS"
  | "UPDATE_COMPLETE"
  | "UPDATE_FAILED"
  | "UPDATE_ROLLBACK_IN_PROGRESS"
  | "UPDATE_ROLLBACK_FAILED"
  | "UPDATE_ROLLBACK_COMPLETE_CLEANUP_IN_PROGRESS"
  | "UPDATE_ROLLBACK_COMPLETE"
  | "REVIEW_IN_PROGRESS"
  | "IMPORT_IN_PROGRESS"
  | "IMPORT_COMPLETE"
  | "IMPORT_ROLLBACK_IN_PROGRESS"
  | "IMPORT_ROLLBACK_FAILED"
  | "IMPORT_ROLLBACK_COMPLETE"
  | (string & {});
export type StackStatusReason = string;
export type OutputKey = string;
export type OutputValue = string;
export type ExportName = string;
export interface Output {
  OutputKey?: string | undefined;
  OutputValue?: string | undefined;
  Description?: string | undefined;
  ExportName?: string | undefined;
}
export type Outputs = Output[];
export interface StackDriftInformation {
  StackDriftStatus?: StackDriftStatus | undefined;
  LastCheckTimestamp?: Date | undefined;
}
export interface OperationEntry {
  OperationType?: OperationType | undefined;
  OperationId?: string | undefined;
}
export type LastOperations = OperationEntry[];
export type AliasName = string;
export interface Stack {
  StackId?: string | undefined;
  StackName?: string | undefined;
  ChangeSetId?: string | undefined;
  Description?: string | undefined;
  Parameters?: Parameter[] | undefined;
  CreationTime?: Date | undefined;
  DeletionTime?: Date | undefined;
  LastUpdatedTime?: Date | undefined;
  RollbackConfiguration?: RollbackConfiguration | undefined;
  StackStatus?: StackStatus | undefined;
  StackStatusReason?: string | undefined;
  DisableRollback?: boolean | undefined;
  DeploymentConfig?: DeploymentConfig | undefined;
  NotificationARNs?: string[] | undefined;
  TimeoutInMinutes?: number | undefined;
  Capabilities?: Capability[] | undefined;
  Outputs?: Output[] | undefined;
  RoleARN?: string | undefined;
  Tags?: Tag[] | undefined;
  EnableTerminationProtection?: boolean | undefined;
  ParentId?: string | undefined;
  RootId?: string | undefined;
  DriftInformation?: StackDriftInformation | undefined;
  RetainExceptOnCreate?: boolean | undefined;
  DeletionMode?: DeletionMode | undefined;
  DetailedStatus?: DetailedStatus | undefined;
  LastOperations?: OperationEntry[] | undefined;
  AliasName?: string | undefined;
}
export type Stacks = Stack[];
export interface DescribeStacksOutput {
  Stacks?:
    | (Stack & {
        StackName: StackName;
        CreationTime: CreationTime;
        StackStatus: StackStatus;
        RollbackConfiguration: RollbackConfiguration & {
          RollbackTriggers: (RollbackTrigger & { Arn: Arn; Type: Type })[];
        };
        Tags: (Tag & { Key: TagKey; Value: TagValue })[];
        DriftInformation: StackDriftInformation & { StackDriftStatus: StackDriftStatus };
      })[]
    | undefined;
  NextToken?: string | undefined;
}
export interface DescribeStackSetInput {
  StackSetName?: string | undefined;
  CallAs?: CallAs | undefined;
}
export type StackSetStatus = "ACTIVE" | "DELETED" | (string & {});
export type StackSetDriftStatus = "DRIFTED" | "IN_SYNC" | "NOT_CHECKED" | (string & {});
export type StackSetDriftDetectionStatus =
  | "COMPLETED"
  | "FAILED"
  | "PARTIAL_SUCCESS"
  | "IN_PROGRESS"
  | "STOPPED"
  | (string & {});
export type TotalStackInstancesCount = number;
export type DriftedStackInstancesCount = number;
export type InSyncStackInstancesCount = number;
export type InProgressStackInstancesCount = number;
export type FailedStackInstancesCount = number;
export interface StackSetDriftDetectionDetails {
  DriftStatus?: StackSetDriftStatus | undefined;
  DriftDetectionStatus?: StackSetDriftDetectionStatus | undefined;
  LastDriftCheckTimestamp?: Date | undefined;
  TotalStackInstancesCount?: number | undefined;
  DriftedStackInstancesCount?: number | undefined;
  InSyncStackInstancesCount?: number | undefined;
  InProgressStackInstancesCount?: number | undefined;
  FailedStackInstancesCount?: number | undefined;
}
export type StackSetOutputBucketPath = string;
export interface StackSet {
  StackSetName?: string | undefined;
  StackSetId?: string | undefined;
  Description?: string | undefined;
  Status?: StackSetStatus | undefined;
  TemplateBody?: string | undefined;
  Parameters?: Parameter[] | undefined;
  Capabilities?: Capability[] | undefined;
  Tags?: Tag[] | undefined;
  StackSetARN?: string | undefined;
  AdministrationRoleARN?: string | undefined;
  ExecutionRoleName?: string | undefined;
  StackSetDriftDetectionDetails?: StackSetDriftDetectionDetails | undefined;
  AutoDeployment?: AutoDeployment | undefined;
  PermissionModel?: PermissionModels | undefined;
  OrganizationalUnitIds?: string[] | undefined;
  ManagedExecution?: ManagedExecution | undefined;
  Regions?: string[] | undefined;
  StackSetOutputBucketPath?: string | undefined;
}
export interface DescribeStackSetOutput {
  StackSet?: (StackSet & { Tags: (Tag & { Key: TagKey; Value: TagValue })[] }) | undefined;
}
export interface DescribeStackSetOperationInput {
  StackSetName?: string | undefined;
  OperationId?: string | undefined;
  CallAs?: CallAs | undefined;
}
export type StackSetOperationAction =
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "DETECT_DRIFT"
  | (string & {});
export type StackSetOperationStatus =
  | "RUNNING"
  | "SUCCEEDED"
  | "FAILED"
  | "STOPPING"
  | "STOPPED"
  | "QUEUED"
  | (string & {});
export type RetainStacksNullable = boolean;
export type StackSetOperationStatusReason = string;
export type StageStatus =
  | "PENDING"
  | "NOT_APPLICABLE"
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "SUCCEEDED"
  | "PARTIAL_SUCCESS"
  | "FAILED"
  | (string & {});
export type SucceededAccountsCount = number;
export type FailedAccountsCount = number;
export type CompletedAccountsCount = number;
export type PendingAccountsCount = number;
export type StagePercentageCompleted = number;
export interface RoleProvisioning {
  Status?: StageStatus | undefined;
  SucceededAccountsCount?: number | undefined;
  FailedAccountsCount?: number | undefined;
  CompletedAccountsCount?: number | undefined;
  PendingAccountsCount?: number | undefined;
  PercentageCompleted?: number | undefined;
}
export type SucceededStackInstancesCount = number;
export type StackInstancesDeploymentFailedStackInstancesCount = number;
export type CompletedStackInstancesCount = number;
export type PendingStackInstancesCount = number;
export type CancelledStackInstancesCount = number;
export type SkippedStackInstancesCount = number;
export interface StackInstancesDeployment {
  Status?: StageStatus | undefined;
  SucceededStackInstancesCount?: number | undefined;
  FailedStackInstancesCount?: number | undefined;
  CompletedStackInstancesCount?: number | undefined;
  PendingStackInstancesCount?: number | undefined;
  CancelledStackInstancesCount?: number | undefined;
  SkippedStackInstancesCount?: number | undefined;
  PercentageCompleted?: number | undefined;
}
export interface Stages {
  RoleProvisioning?: RoleProvisioning | undefined;
  StackInstancesDeployment?: StackInstancesDeployment | undefined;
}
export type TotalAccountsCount = number;
export type StackSetOperationTotalStackInstancesCount = number;
export interface StackSetOperationStatusDetails {
  Stages?: Stages | undefined;
  TotalAccountsCount?: number | undefined;
  TotalStackInstancesCount?: number | undefined;
  FailedStackInstancesCount?: number | undefined;
}
export type RegionalTotalStackInstancesCount = number;
export interface RegionalStackInstancesDeployment {
  Status?: StageStatus | undefined;
  SucceededStackInstancesCount?: number | undefined;
  FailedStackInstancesCount?: number | undefined;
  CompletedStackInstancesCount?: number | undefined;
  PendingStackInstancesCount?: number | undefined;
  CancelledStackInstancesCount?: number | undefined;
  SkippedStackInstancesCount?: number | undefined;
  TotalStackInstancesCount?: number | undefined;
  PercentageCompleted?: number | undefined;
}
export interface RegionalStages {
  RegionalStackInstancesDeployment?: RegionalStackInstancesDeployment | undefined;
}
export interface RegionalStatusDetail {
  Stages?: RegionalStages | undefined;
}
export type RegionalStatusDetails = { [key: string]: RegionalStatusDetail | undefined };
export interface StackSetOperation {
  OperationId?: string | undefined;
  StackSetId?: string | undefined;
  Action?: StackSetOperationAction | undefined;
  Status?: StackSetOperationStatus | undefined;
  OperationPreferences?: StackSetOperationPreferences | undefined;
  RetainStacks?: boolean | undefined;
  AdministrationRoleARN?: string | undefined;
  ExecutionRoleName?: string | undefined;
  CreationTimestamp?: Date | undefined;
  EndTimestamp?: Date | undefined;
  DeploymentTargets?: DeploymentTargets | undefined;
  StackSetDriftDetectionDetails?: StackSetDriftDetectionDetails | undefined;
  StatusReason?: string | undefined;
  StatusDetails?: StackSetOperationStatusDetails | undefined;
  RegionalStatusDetails?: { [key: string]: RegionalStatusDetail | undefined } | undefined;
}
export interface DescribeStackSetOperationOutput {
  StackSetOperation?: StackSetOperation | undefined;
}
export type PublicVersionNumber = string;
export interface DescribeTypeInput {
  Type?: RegistryType | undefined;
  TypeName?: string | undefined;
  Arn?: string | undefined;
  VersionId?: string | undefined;
  PublisherId?: string | undefined;
  PublicVersionNumber?: string | undefined;
}
export type IsDefaultVersion = boolean;
export type TypeTestsStatus = "PASSED" | "FAILED" | "IN_PROGRESS" | "NOT_TESTED" | (string & {});
export type TypeTestsStatusDescription = string;
export type TypeSchema = string;
export type ProvisioningType = "NON_PROVISIONABLE" | "IMMUTABLE" | "FULLY_MUTABLE" | (string & {});
export type DeprecatedStatus = "LIVE" | "DEPRECATED" | (string & {});
export type SupportedMajorVersion = number;
export type SupportedMajorVersions = number[];
export interface RequiredActivatedType {
  TypeNameAlias?: string | undefined;
  OriginalTypeName?: string | undefined;
  PublisherId?: string | undefined;
  SupportedMajorVersions?: number[] | undefined;
}
export type RequiredActivatedTypes = RequiredActivatedType[];
export type Visibility = "PUBLIC" | "PRIVATE" | "ORG" | (string & {});
export type OptionalSecureUrl = string;
export type ConfigurationSchema = string;
export type IsActivated = boolean;
export interface DescribeTypeOutput {
  Arn?: string | undefined;
  Type?: RegistryType | undefined;
  TypeName?: string | undefined;
  DefaultVersionId?: string | undefined;
  IsDefaultVersion?: boolean | undefined;
  TypeTestsStatus?: TypeTestsStatus | undefined;
  TypeTestsStatusDescription?: string | undefined;
  Description?: string | undefined;
  Schema?: string | undefined;
  ProvisioningType?: ProvisioningType | undefined;
  DeprecatedStatus?: DeprecatedStatus | undefined;
  LoggingConfig?:
    | (LoggingConfig & { LogRoleArn: RoleARN2; LogGroupName: LogGroupName })
    | undefined;
  RequiredActivatedTypes?: RequiredActivatedType[] | undefined;
  ExecutionRoleArn?: string | undefined;
  Visibility?: Visibility | undefined;
  SourceUrl?: string | undefined;
  DocumentationUrl?: string | undefined;
  LastUpdated?: Date | undefined;
  TimeCreated?: Date | undefined;
  ConfigurationSchema?: string | undefined;
  PublisherId?: string | undefined;
  OriginalTypeName?: string | undefined;
  OriginalTypeArn?: string | undefined;
  PublicVersionNumber?: string | undefined;
  LatestPublicVersion?: string | undefined;
  IsActivated?: boolean | undefined;
  AutoUpdate?: boolean | undefined;
}
export type RegistrationToken = string;
export interface DescribeTypeRegistrationInput {
  RegistrationToken?: string | undefined;
}
export type RegistrationStatus = "COMPLETE" | "IN_PROGRESS" | "FAILED" | (string & {});
export interface DescribeTypeRegistrationOutput {
  ProgressStatus?: RegistrationStatus | undefined;
  Description?: string | undefined;
  TypeArn?: string | undefined;
  TypeVersionArn?: string | undefined;
}
export type LogicalResourceIds = string[];
export interface DetectStackDriftInput {
  StackName?: string | undefined;
  LogicalResourceIds?: string[] | undefined;
}
export interface DetectStackDriftOutput {
  StackDriftDetectionId: string;
}
export interface DetectStackResourceDriftInput {
  StackName?: string | undefined;
  LogicalResourceId?: string | undefined;
}
export interface DetectStackResourceDriftOutput {
  StackResourceDrift: StackResourceDrift & {
    StackId: StackId;
    LogicalResourceId: LogicalResourceId;
    ResourceType: ResourceType;
    StackResourceDriftStatus: StackResourceDriftStatus;
    Timestamp: Date;
    PhysicalResourceIdContext: (PhysicalResourceIdContextKeyValuePair & {
      Key: Key;
      Value: Value;
    })[];
    PropertyDifferences: (PropertyDifference & {
      PropertyPath: PropertyPath;
      ExpectedValue: PropertyValue;
      ActualValue: PropertyValue;
      DifferenceType: DifferenceType;
    })[];
  };
}
export type StackSetNameOrId = string;
export interface DetectStackSetDriftInput {
  StackSetName?: string | undefined;
  OperationPreferences?: StackSetOperationPreferences | undefined;
  OperationId?: string | undefined;
  CallAs?: CallAs | undefined;
}
export interface DetectStackSetDriftOutput {
  OperationId?: string | undefined;
}
export interface EstimateTemplateCostInput {
  TemplateBody?: string | undefined;
  TemplateURL?: string | undefined;
  Parameters?: Parameter[] | undefined;
}
export type Url = string;
export interface EstimateTemplateCostOutput {
  Url?: string | undefined;
}
export interface ExecuteChangeSetInput {
  ChangeSetName?: string | undefined;
  StackName?: string | undefined;
  ClientRequestToken?: string | undefined;
  DisableRollback?: boolean | undefined;
  RetainExceptOnCreate?: boolean | undefined;
}
export interface ExecuteChangeSetOutput {}
export interface ExecuteStackRefactorInput {
  StackRefactorId?: string | undefined;
}
export interface ExecuteStackRefactorResponse {}
export type TemplateFormat = "JSON" | "YAML" | (string & {});
export interface GetGeneratedTemplateInput {
  Format?: TemplateFormat | undefined;
  GeneratedTemplateName?: string | undefined;
}
export interface GetGeneratedTemplateOutput {
  Status?: GeneratedTemplateStatus | undefined;
  TemplateBody?: string | undefined;
}
export interface GetHookResultInput {
  HookResultId?: string | undefined;
}
export type HookTypeArn = string;
export type HookTargetId = string;
export type HookTargetAction = "CREATE" | "UPDATE" | "DELETE" | "IMPORT" | (string & {});
export interface HookTarget {
  TargetType?: HookTargetType | undefined;
  TargetTypeName?: string | undefined;
  TargetId?: string | undefined;
  Action?: HookTargetAction | undefined;
}
export type AnnotationName = string;
export type AnnotationStatus = "PASSED" | "FAILED" | "SKIPPED" | (string & {});
export type RemediationMessageStatusMessage = string;
export type RemediationMessageRemediationMessage = string;
export type AnnotationRemediationLink = string;
export type AnnotationSeverityLevel =
  | "INFORMATIONAL"
  | "LOW"
  | "MEDIUM"
  | "HIGH"
  | "CRITICAL"
  | (string & {});
export interface Annotation {
  AnnotationName?: string | undefined;
  Status?: AnnotationStatus | undefined;
  StatusMessage?: string | undefined;
  RemediationMessage?: string | undefined;
  RemediationLink?: string | undefined;
  SeverityLevel?: AnnotationSeverityLevel | undefined;
}
export type AnnotationList = Annotation[];
export interface GetHookResultOutput {
  HookResultId?: string | undefined;
  InvocationPoint?: HookInvocationPoint | undefined;
  FailureMode?: HookFailureMode | undefined;
  TypeName?: string | undefined;
  OriginalTypeName?: string | undefined;
  TypeVersionId?: string | undefined;
  TypeConfigurationVersionId?: string | undefined;
  TypeArn?: string | undefined;
  Status?: HookStatus | undefined;
  HookStatusReason?: string | undefined;
  InvokedAt?: Date | undefined;
  Target?:
    | (HookTarget & {
        TargetType: HookTargetType;
        TargetTypeName: HookTargetTypeName;
        TargetId: HookTargetId;
        Action: HookTargetAction;
      })
    | undefined;
  Annotations?: Annotation[] | undefined;
}
export interface GetStackPolicyInput {
  StackName?: string | undefined;
}
export interface GetStackPolicyOutput {
  StackPolicyBody?: string | undefined;
}
export type TemplateStage = "Original" | "Processed" | (string & {});
export interface GetTemplateInput {
  StackName?: string | undefined;
  ChangeSetName?: string | undefined;
  TemplateStage?: TemplateStage | undefined;
}
export type StageList = TemplateStage[];
export interface GetTemplateOutput {
  TemplateBody?: string | undefined;
  StagesAvailable?: TemplateStage[] | undefined;
}
export type TreatUnrecognizedResourceTypesAsWarnings = boolean;
export interface TemplateSummaryConfig {
  TreatUnrecognizedResourceTypesAsWarnings?: boolean | undefined;
}
export interface GetTemplateSummaryInput {
  TemplateBody?: string | undefined;
  TemplateURL?: string | undefined;
  StackName?: string | undefined;
  StackSetName?: string | undefined;
  CallAs?: CallAs | undefined;
  TemplateSummaryConfig?: TemplateSummaryConfig | undefined;
}
export type ParameterType = string;
export type NoEcho = boolean;
export type AllowedValue = string;
export type AllowedValues = string[];
export interface ParameterConstraints {
  AllowedValues?: string[] | undefined;
}
export interface ParameterDeclaration {
  ParameterKey?: string | undefined;
  DefaultValue?: string | undefined;
  ParameterType?: string | undefined;
  NoEcho?: boolean | undefined;
  Description?: string | undefined;
  ParameterConstraints?: ParameterConstraints | undefined;
}
export type ParameterDeclarations = ParameterDeclaration[];
export type CapabilitiesReason = string;
export type Version = string;
export type TransformName = string;
export type TransformsList = string[];
export type ResourceIdentifiers = string[];
export interface ResourceIdentifierSummary {
  ResourceType?: string | undefined;
  LogicalResourceIds?: string[] | undefined;
  ResourceIdentifiers?: string[] | undefined;
}
export type ResourceIdentifierSummaries = ResourceIdentifierSummary[];
export interface Warnings {
  UnrecognizedResourceTypes?: string[] | undefined;
}
export interface GetTemplateSummaryOutput {
  Parameters?: ParameterDeclaration[] | undefined;
  Description?: string | undefined;
  Capabilities?: Capability[] | undefined;
  CapabilitiesReason?: string | undefined;
  ResourceTypes?: string[] | undefined;
  Version?: string | undefined;
  Metadata?: string | undefined;
  DeclaredTransforms?: string[] | undefined;
  ResourceIdentifierSummaries?: ResourceIdentifierSummary[] | undefined;
  Warnings?: Warnings | undefined;
}
export interface GetTypePolicyInput {
  Type?: RegistryType | undefined;
  TypeName?: string | undefined;
}
export type TypePolicyDocument = string;
export type OrganizationId = string;
export type AccountId = string;
export interface GetTypePolicyOutput {
  PolicyDocument?: string | undefined;
  OrganizationId?: string | undefined;
  OwnerAccountId?: string | undefined;
  UpdatedAt?: Date | undefined;
}
export type StackIdList = string[];
export type StackIdsUrl = string;
export interface ImportStacksToStackSetInput {
  StackSetName?: string | undefined;
  StackIds?: string[] | undefined;
  StackIdsUrl?: string | undefined;
  OrganizationalUnitIds?: string[] | undefined;
  OperationPreferences?: StackSetOperationPreferences | undefined;
  OperationId?: string | undefined;
  CallAs?: CallAs | undefined;
}
export interface ImportStacksToStackSetOutput {
  OperationId?: string | undefined;
}
export interface ListChangeSetsInput {
  StackName?: string | undefined;
  NextToken?: string | undefined;
}
export interface ChangeSetSummary {
  StackId?: string | undefined;
  StackName?: string | undefined;
  ChangeSetId?: string | undefined;
  ChangeSetName?: string | undefined;
  ExecutionStatus?: ExecutionStatus | undefined;
  Status?: ChangeSetStatus | undefined;
  StatusReason?: string | undefined;
  CreationTime?: Date | undefined;
  Description?: string | undefined;
  IncludeNestedStacks?: boolean | undefined;
  ParentChangeSetId?: string | undefined;
  RootChangeSetId?: string | undefined;
  ImportExistingResources?: boolean | undefined;
}
export type ChangeSetSummaries = ChangeSetSummary[];
export interface ListChangeSetsOutput {
  Summaries?: ChangeSetSummary[] | undefined;
  NextToken?: string | undefined;
}
export interface ListExportsInput {
  NextToken?: string | undefined;
}
export type ExportValue = string;
export interface Export {
  ExportingStackId?: string | undefined;
  Name?: string | undefined;
  Value?: string | undefined;
}
export type Exports = Export[];
export interface ListExportsOutput {
  Exports?: Export[] | undefined;
  NextToken?: string | undefined;
}
export type MaxResults = number;
export interface ListGeneratedTemplatesInput {
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export type NumberOfResources = number;
export interface TemplateSummary {
  GeneratedTemplateId?: string | undefined;
  GeneratedTemplateName?: string | undefined;
  Status?: GeneratedTemplateStatus | undefined;
  StatusReason?: string | undefined;
  CreationTime?: Date | undefined;
  LastUpdatedTime?: Date | undefined;
  NumberOfResources?: number | undefined;
}
export type TemplateSummaries = TemplateSummary[];
export interface ListGeneratedTemplatesOutput {
  Summaries?: TemplateSummary[] | undefined;
  NextToken?: string | undefined;
}
export type ListHookResultsTargetType =
  | "CHANGE_SET"
  | "STACK"
  | "RESOURCE"
  | "CLOUD_CONTROL"
  | (string & {});
export type HookResultId = string;
export type HookCategory = "MANAGED" | "CUSTOM" | (string & {});
export interface ListHookResultsInput {
  TargetType?: ListHookResultsTargetType | undefined;
  TargetId?: string | undefined;
  TypeArn?: string | undefined;
  Status?: HookStatus | undefined;
  NextToken?: string | undefined;
  HookCategory?: HookCategory | undefined;
}
export interface HookResultSummary {
  HookResultId?: string | undefined;
  InvocationPoint?: HookInvocationPoint | undefined;
  FailureMode?: HookFailureMode | undefined;
  TypeName?: string | undefined;
  TypeVersionId?: string | undefined;
  TypeConfigurationVersionId?: string | undefined;
  Status?: HookStatus | undefined;
  HookStatusReason?: string | undefined;
  InvokedAt?: Date | undefined;
  TargetType?: ListHookResultsTargetType | undefined;
  TargetId?: string | undefined;
  TypeArn?: string | undefined;
  HookExecutionTarget?: string | undefined;
  HookCategory?: HookCategory | undefined;
}
export type HookResultSummaries = HookResultSummary[];
export interface ListHookResultsOutput {
  TargetType?: ListHookResultsTargetType | undefined;
  TargetId?: string | undefined;
  HookResults?: HookResultSummary[] | undefined;
  NextToken?: string | undefined;
}
export interface ListImportsInput {
  ExportName?: string | undefined;
  NextToken?: string | undefined;
}
export type Imports = string[];
export interface ListImportsOutput {
  Imports?: string[] | undefined;
  NextToken?: string | undefined;
}
export type JazzResourceIdentifierPropertyKey = string;
export type JazzResourceIdentifierPropertyValue = string;
export type JazzResourceIdentifierProperties = { [key: string]: string | undefined };
export interface ScannedResourceIdentifier {
  ResourceType?: string | undefined;
  ResourceIdentifier?: { [key: string]: string | undefined } | undefined;
}
export type ScannedResourceIdentifiers = ScannedResourceIdentifier[];
export interface ListResourceScanRelatedResourcesInput {
  ResourceScanId?: string | undefined;
  Resources?: ScannedResourceIdentifier[] | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export type ManagedByStack = boolean;
export interface ScannedResource {
  ResourceType?: string | undefined;
  ResourceIdentifier?: { [key: string]: string | undefined } | undefined;
  ManagedByStack?: boolean | undefined;
}
export type RelatedResources = ScannedResource[];
export interface ListResourceScanRelatedResourcesOutput {
  RelatedResources?: ScannedResource[] | undefined;
  NextToken?: string | undefined;
}
export type ResourceIdentifier = string;
export type ResourceTypePrefix = string;
export type ResourceScannerMaxResults = number;
export interface ListResourceScanResourcesInput {
  ResourceScanId?: string | undefined;
  ResourceIdentifier?: string | undefined;
  ResourceTypePrefix?: string | undefined;
  TagKey?: string | undefined;
  TagValue?: string | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export type ScannedResources = ScannedResource[];
export interface ListResourceScanResourcesOutput {
  Resources?: ScannedResource[] | undefined;
  NextToken?: string | undefined;
}
export type ScanType = "FULL" | "PARTIAL" | (string & {});
export interface ListResourceScansInput {
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  ScanTypeFilter?: ScanType | undefined;
}
export interface ResourceScanSummary {
  ResourceScanId?: string | undefined;
  Status?: ResourceScanStatus | undefined;
  StatusReason?: string | undefined;
  StartTime?: Date | undefined;
  EndTime?: Date | undefined;
  PercentageCompleted?: number | undefined;
  ScanType?: ScanType | undefined;
}
export type ResourceScanSummaries = ResourceScanSummary[];
export interface ListResourceScansOutput {
  ResourceScanSummaries?: ResourceScanSummary[] | undefined;
  NextToken?: string | undefined;
}
export interface ListStackInstanceResourceDriftsInput {
  StackSetName?: string | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  StackInstanceResourceDriftStatuses?: StackResourceDriftStatus[] | undefined;
  StackInstanceAccount?: string | undefined;
  StackInstanceRegion?: string | undefined;
  OperationId?: string | undefined;
  CallAs?: CallAs | undefined;
}
export interface StackInstanceResourceDriftsSummary {
  StackId?: string | undefined;
  LogicalResourceId?: string | undefined;
  PhysicalResourceId?: string | undefined;
  PhysicalResourceIdContext?: PhysicalResourceIdContextKeyValuePair[] | undefined;
  ResourceType?: string | undefined;
  PropertyDifferences?: PropertyDifference[] | undefined;
  StackResourceDriftStatus?: StackResourceDriftStatus | undefined;
  Timestamp?: Date | undefined;
}
export type StackInstanceResourceDriftsSummaries = StackInstanceResourceDriftsSummary[];
export interface ListStackInstanceResourceDriftsOutput {
  Summaries?:
    | (StackInstanceResourceDriftsSummary & {
        StackId: StackId;
        LogicalResourceId: LogicalResourceId;
        ResourceType: ResourceType;
        StackResourceDriftStatus: StackResourceDriftStatus;
        Timestamp: Date;
        PhysicalResourceIdContext: (PhysicalResourceIdContextKeyValuePair & {
          Key: Key;
          Value: Value;
        })[];
        PropertyDifferences: (PropertyDifference & {
          PropertyPath: PropertyPath;
          ExpectedValue: PropertyValue;
          ActualValue: PropertyValue;
          DifferenceType: DifferenceType;
        })[];
      })[]
    | undefined;
  NextToken?: string | undefined;
}
export type StackInstanceFilterName =
  | "DETAILED_STATUS"
  | "LAST_OPERATION_ID"
  | "DRIFT_STATUS"
  | (string & {});
export type StackInstanceFilterValues = string;
export interface StackInstanceFilter {
  Name?: StackInstanceFilterName | undefined;
  Values?: string | undefined;
}
export type StackInstanceFilters = StackInstanceFilter[];
export interface ListStackInstancesInput {
  StackSetName?: string | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  Filters?: StackInstanceFilter[] | undefined;
  StackInstanceAccount?: string | undefined;
  StackInstanceRegion?: string | undefined;
  CallAs?: CallAs | undefined;
}
export interface StackInstanceSummary {
  StackSetId?: string | undefined;
  Region?: string | undefined;
  Account?: string | undefined;
  StackId?: string | undefined;
  Status?: StackInstanceStatus | undefined;
  StatusReason?: string | undefined;
  StackInstanceStatus?: StackInstanceComprehensiveStatus | undefined;
  OrganizationalUnitId?: string | undefined;
  DriftStatus?: StackDriftStatus | undefined;
  LastDriftCheckTimestamp?: Date | undefined;
  LastOperationId?: string | undefined;
}
export type StackInstanceSummaries = StackInstanceSummary[];
export interface ListStackInstancesOutput {
  Summaries?: StackInstanceSummary[] | undefined;
  NextToken?: string | undefined;
}
export interface ListStackRefactorActionsInput {
  StackRefactorId?: string | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export type StackRefactorActionType = "MOVE" | "CREATE" | (string & {});
export type StackRefactorActionEntity = "RESOURCE" | "STACK" | (string & {});
export type StackRefactorResourceIdentifier = string;
export type StackRefactorDetection = "AUTO" | "MANUAL" | (string & {});
export type DetectionReason = string;
export type StackRefactorTagResources = Tag[];
export type StackRefactorUntagResources = string[];
export interface StackRefactorAction {
  Action?: StackRefactorActionType | undefined;
  Entity?: StackRefactorActionEntity | undefined;
  PhysicalResourceId?: string | undefined;
  ResourceIdentifier?: string | undefined;
  Description?: string | undefined;
  Detection?: StackRefactorDetection | undefined;
  DetectionReason?: string | undefined;
  TagResources?: Tag[] | undefined;
  UntagResources?: string[] | undefined;
  ResourceMapping?: ResourceMapping | undefined;
}
export type StackRefactorActions = StackRefactorAction[];
export interface ListStackRefactorActionsOutput {
  StackRefactorActions: (StackRefactorAction & {
    TagResources: (Tag & { Key: TagKey; Value: TagValue })[];
    ResourceMapping: ResourceMapping & {
      Source: ResourceLocation & { StackName: StackName; LogicalResourceId: LogicalResourceId };
      Destination: ResourceLocation & {
        StackName: StackName;
        LogicalResourceId: LogicalResourceId;
      };
    };
  })[];
  NextToken?: string | undefined;
}
export type StackRefactorExecutionStatusFilter = StackRefactorExecutionStatus[];
export interface ListStackRefactorsInput {
  ExecutionStatusFilter?: StackRefactorExecutionStatus[] | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export interface StackRefactorSummary {
  StackRefactorId?: string | undefined;
  Description?: string | undefined;
  ExecutionStatus?: StackRefactorExecutionStatus | undefined;
  ExecutionStatusReason?: string | undefined;
  Status?: StackRefactorStatus | undefined;
  StatusReason?: string | undefined;
}
export type StackRefactorSummaries = StackRefactorSummary[];
export interface ListStackRefactorsOutput {
  StackRefactorSummaries: StackRefactorSummary[];
  NextToken?: string | undefined;
}
export interface ListStackResourcesInput {
  StackName?: string | undefined;
  NextToken?: string | undefined;
}
export interface StackResourceDriftInformationSummary {
  StackResourceDriftStatus?: StackResourceDriftStatus | undefined;
  LastCheckTimestamp?: Date | undefined;
}
export interface StackResourceSummary {
  LogicalResourceId?: string | undefined;
  PhysicalResourceId?: string | undefined;
  ResourceType?: string | undefined;
  LastUpdatedTimestamp?: Date | undefined;
  ResourceStatus?: ResourceStatus | undefined;
  ResourceStatusReason?: string | undefined;
  DriftInformation?: StackResourceDriftInformationSummary | undefined;
  ModuleInfo?: ModuleInfo | undefined;
}
export type StackResourceSummaries = StackResourceSummary[];
export interface ListStackResourcesOutput {
  StackResourceSummaries?:
    | (StackResourceSummary & {
        LogicalResourceId: LogicalResourceId;
        ResourceType: ResourceType;
        LastUpdatedTimestamp: Date;
        ResourceStatus: ResourceStatus;
        DriftInformation: StackResourceDriftInformationSummary & {
          StackResourceDriftStatus: StackResourceDriftStatus;
        };
      })[]
    | undefined;
  NextToken?: string | undefined;
}
export type StackStatusFilter = StackStatus[];
export interface ListStacksInput {
  NextToken?: string | undefined;
  StackStatusFilter?: StackStatus[] | undefined;
}
export type TemplateDescription = string;
export interface StackDriftInformationSummary {
  StackDriftStatus?: StackDriftStatus | undefined;
  LastCheckTimestamp?: Date | undefined;
}
export interface StackSummary {
  StackId?: string | undefined;
  StackName?: string | undefined;
  TemplateDescription?: string | undefined;
  CreationTime?: Date | undefined;
  LastUpdatedTime?: Date | undefined;
  DeletionTime?: Date | undefined;
  StackStatus?: StackStatus | undefined;
  StackStatusReason?: string | undefined;
  ParentId?: string | undefined;
  RootId?: string | undefined;
  DriftInformation?: StackDriftInformationSummary | undefined;
  LastOperations?: OperationEntry[] | undefined;
  AliasName?: string | undefined;
}
export type StackSummaries = StackSummary[];
export interface ListStacksOutput {
  StackSummaries?:
    | (StackSummary & {
        StackName: StackName;
        CreationTime: CreationTime;
        StackStatus: StackStatus;
        DriftInformation: StackDriftInformationSummary & { StackDriftStatus: StackDriftStatus };
      })[]
    | undefined;
  NextToken?: string | undefined;
}
export interface ListStackSetAutoDeploymentTargetsInput {
  StackSetName?: string | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  CallAs?: CallAs | undefined;
}
export interface StackSetAutoDeploymentTargetSummary {
  OrganizationalUnitId?: string | undefined;
  Regions?: string[] | undefined;
}
export type StackSetAutoDeploymentTargetSummaries = StackSetAutoDeploymentTargetSummary[];
export interface ListStackSetAutoDeploymentTargetsOutput {
  Summaries?: StackSetAutoDeploymentTargetSummary[] | undefined;
  NextToken?: string | undefined;
}
export type OperationResultFilterName = "OPERATION_RESULT_STATUS" | (string & {});
export type OperationResultFilterValues = string;
export interface OperationResultFilter {
  Name?: OperationResultFilterName | undefined;
  Values?: string | undefined;
}
export type OperationResultFilters = OperationResultFilter[];
export interface ListStackSetOperationResultsInput {
  StackSetName?: string | undefined;
  OperationId?: string | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  CallAs?: CallAs | undefined;
  Filters?: OperationResultFilter[] | undefined;
}
export type StackSetOperationResultStatus =
  | "PENDING"
  | "RUNNING"
  | "SUCCEEDED"
  | "FAILED"
  | "CANCELLED"
  | (string & {});
export type AccountGateStatus = "SUCCEEDED" | "FAILED" | "SKIPPED" | (string & {});
export type AccountGateStatusReason = string;
export interface AccountGateResult {
  Status?: AccountGateStatus | undefined;
  StatusReason?: string | undefined;
}
export interface StackSetOperationResultSummary {
  Account?: string | undefined;
  Region?: string | undefined;
  Status?: StackSetOperationResultStatus | undefined;
  StatusReason?: string | undefined;
  AccountGateResult?: AccountGateResult | undefined;
  OrganizationalUnitId?: string | undefined;
}
export type StackSetOperationResultSummaries = StackSetOperationResultSummary[];
export interface ListStackSetOperationResultsOutput {
  Summaries?: StackSetOperationResultSummary[] | undefined;
  NextToken?: string | undefined;
}
export interface ListStackSetOperationsInput {
  StackSetName?: string | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  CallAs?: CallAs | undefined;
}
export interface StackSetOperationSummary {
  OperationId?: string | undefined;
  Action?: StackSetOperationAction | undefined;
  Status?: StackSetOperationStatus | undefined;
  CreationTimestamp?: Date | undefined;
  EndTimestamp?: Date | undefined;
  StatusReason?: string | undefined;
  StatusDetails?: StackSetOperationStatusDetails | undefined;
  OperationPreferences?: StackSetOperationPreferences | undefined;
}
export type StackSetOperationSummaries = StackSetOperationSummary[];
export interface ListStackSetOperationsOutput {
  Summaries?: StackSetOperationSummary[] | undefined;
  NextToken?: string | undefined;
}
export interface ListStackSetsInput {
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  Status?: StackSetStatus | undefined;
  CallAs?: CallAs | undefined;
}
export interface StackSetSummary {
  StackSetName?: string | undefined;
  StackSetId?: string | undefined;
  Description?: string | undefined;
  Status?: StackSetStatus | undefined;
  AutoDeployment?: AutoDeployment | undefined;
  PermissionModel?: PermissionModels | undefined;
  DriftStatus?: StackDriftStatus | undefined;
  LastDriftCheckTimestamp?: Date | undefined;
  ManagedExecution?: ManagedExecution | undefined;
}
export type StackSetSummaries = StackSetSummary[];
export interface ListStackSetsOutput {
  Summaries?: StackSetSummary[] | undefined;
  NextToken?: string | undefined;
}
export interface ListTypeRegistrationsInput {
  Type?: RegistryType | undefined;
  TypeName?: string | undefined;
  TypeArn?: string | undefined;
  RegistrationStatusFilter?: RegistrationStatus | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type RegistrationTokenList = string[];
export interface ListTypeRegistrationsOutput {
  RegistrationTokenList?: string[] | undefined;
  NextToken?: string | undefined;
}
export type Category =
  | "REGISTERED"
  | "ACTIVATED"
  | "THIRD_PARTY"
  | "AWS_TYPES"
  | "AWS_MANAGED"
  | (string & {});
export type TypeNamePrefix = string;
export interface TypeFilters {
  Category?: Category | undefined;
  PublisherId?: string | undefined;
  TypeNamePrefix?: string | undefined;
}
export interface ListTypesInput {
  Visibility?: Visibility | undefined;
  ProvisioningType?: ProvisioningType | undefined;
  DeprecatedStatus?: DeprecatedStatus | undefined;
  Type?: RegistryType | undefined;
  Filters?: TypeFilters | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type PublisherName = string;
export interface TypeSummary {
  Type?: RegistryType | undefined;
  TypeName?: string | undefined;
  DefaultVersionId?: string | undefined;
  TypeArn?: string | undefined;
  LastUpdated?: Date | undefined;
  Description?: string | undefined;
  PublisherId?: string | undefined;
  OriginalTypeName?: string | undefined;
  PublicVersionNumber?: string | undefined;
  LatestPublicVersion?: string | undefined;
  PublisherIdentity?: IdentityProvider | undefined;
  PublisherName?: string | undefined;
  IsActivated?: boolean | undefined;
}
export type TypeSummaries = TypeSummary[];
export interface ListTypesOutput {
  TypeSummaries?: TypeSummary[] | undefined;
  NextToken?: string | undefined;
}
export interface ListTypeVersionsInput {
  Type?: RegistryType | undefined;
  TypeName?: string | undefined;
  Arn?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  DeprecatedStatus?: DeprecatedStatus | undefined;
  PublisherId?: string | undefined;
}
export interface TypeVersionSummary {
  Type?: RegistryType | undefined;
  TypeName?: string | undefined;
  VersionId?: string | undefined;
  IsDefaultVersion?: boolean | undefined;
  Arn?: string | undefined;
  TimeCreated?: Date | undefined;
  Description?: string | undefined;
  PublicVersionNumber?: string | undefined;
}
export type TypeVersionSummaries = TypeVersionSummary[];
export interface ListTypeVersionsOutput {
  TypeVersionSummaries?: TypeVersionSummary[] | undefined;
  NextToken?: string | undefined;
}
export interface PublishTypeInput {
  Type?: ThirdPartyType | undefined;
  Arn?: string | undefined;
  TypeName?: string | undefined;
  PublicVersionNumber?: string | undefined;
}
export interface PublishTypeOutput {
  PublicTypeArn?: string | undefined;
}
export interface PutTypePolicyInput {
  Type?: RegistryType | undefined;
  TypeName?: string | undefined;
  PolicyDocument?: string | undefined;
}
export interface PutTypePolicyOutput {}
export type OperationStatus = "PENDING" | "IN_PROGRESS" | "SUCCESS" | "FAILED" | (string & {});
export type StatusMessage = string;
export type HandlerErrorCode =
  | "NotUpdatable"
  | "InvalidRequest"
  | "AccessDenied"
  | "InvalidCredentials"
  | "AlreadyExists"
  | "NotFound"
  | "ResourceConflict"
  | "Throttling"
  | "ServiceLimitExceeded"
  | "NotStabilized"
  | "GeneralServiceException"
  | "ServiceInternalError"
  | "NetworkFailure"
  | "InternalFailure"
  | "InvalidTypeConfiguration"
  | "HandlerInternalFailure"
  | "NonCompliant"
  | "Unknown"
  | "UnsupportedTarget"
  | (string & {});
export type ResourceModel = string;
export interface RecordHandlerProgressInput {
  BearerToken?: redacted.Redacted<string> | undefined;
  OperationStatus?: OperationStatus | undefined;
  CurrentOperationStatus?: OperationStatus | undefined;
  StatusMessage?: string | undefined;
  ErrorCode?: HandlerErrorCode | undefined;
  ResourceModel?: string | undefined;
  ClientRequestToken?: string | undefined;
}
export interface RecordHandlerProgressOutput {}
export type AcceptTermsAndConditions = boolean;
export type ConnectionArn = string;
export interface RegisterPublisherInput {
  AcceptTermsAndConditions?: boolean | undefined;
  ConnectionArn?: string | undefined;
}
export interface RegisterPublisherOutput {
  PublisherId?: string | undefined;
}
export type S3Url = string;
export type RequestToken = string;
export interface RegisterTypeInput {
  Type?: RegistryType | undefined;
  TypeName?: string | undefined;
  SchemaHandlerPackage?: string | undefined;
  LoggingConfig?: LoggingConfig | undefined;
  ExecutionRoleArn?: string | undefined;
  ClientRequestToken?: string | undefined;
}
export interface RegisterTypeOutput {
  RegistrationToken?: string | undefined;
}
export interface RemoveAliasInput {
  AliasName?: string | undefined;
}
export interface RemoveAliasResponse {}
export interface RollbackStackInput {
  StackName?: string | undefined;
  RoleARN?: string | undefined;
  ClientRequestToken?: string | undefined;
  RetainExceptOnCreate?: boolean | undefined;
  DeploymentConfig?: DeploymentConfig | undefined;
}
export interface RollbackStackOutput {
  StackId?: string | undefined;
  OperationId?: string | undefined;
}
export interface SetAliasInput {
  StackName?: string | undefined;
  AliasName?: string | undefined;
}
export interface SetAliasResponse {}
export interface SetStackPolicyInput {
  StackName?: string | undefined;
  StackPolicyBody?: string | undefined;
  StackPolicyURL?: string | undefined;
}
export interface SetStackPolicyResponse {}
export interface SetTypeConfigurationInput {
  TypeArn?: string | undefined;
  Configuration?: string | undefined;
  ConfigurationAlias?: string | undefined;
  TypeName?: string | undefined;
  Type?: ThirdPartyType | undefined;
}
export interface SetTypeConfigurationOutput {
  ConfigurationArn?: string | undefined;
}
export interface SetTypeDefaultVersionInput {
  Arn?: string | undefined;
  Type?: RegistryType | undefined;
  TypeName?: string | undefined;
  VersionId?: string | undefined;
}
export interface SetTypeDefaultVersionOutput {}
export type ResourceSignalUniqueId = string;
export type ResourceSignalStatus = "SUCCESS" | "FAILURE" | (string & {});
export interface SignalResourceInput {
  StackName?: string | undefined;
  LogicalResourceId?: string | undefined;
  UniqueId?: string | undefined;
  Status?: ResourceSignalStatus | undefined;
}
export interface SignalResourceResponse {}
export interface StartResourceScanInput {
  ClientRequestToken?: string | undefined;
  ScanFilters?: ScanFilter[] | undefined;
}
export interface StartResourceScanOutput {
  ResourceScanId?: string | undefined;
}
export interface StopStackSetOperationInput {
  StackSetName?: string | undefined;
  OperationId?: string | undefined;
  CallAs?: CallAs | undefined;
}
export interface StopStackSetOperationOutput {}
export type S3Bucket = string;
export interface TestTypeInput {
  Arn?: string | undefined;
  Type?: ThirdPartyType | undefined;
  TypeName?: string | undefined;
  VersionId?: string | undefined;
  LogDeliveryBucket?: string | undefined;
}
export interface TestTypeOutput {
  TypeVersionArn?: string | undefined;
}
export type JazzLogicalResourceIds = string[];
export type RefreshAllResources = boolean;
export interface UpdateGeneratedTemplateInput {
  GeneratedTemplateName?: string | undefined;
  NewGeneratedTemplateName?: string | undefined;
  AddResources?: ResourceDefinition[] | undefined;
  RemoveResources?: string[] | undefined;
  RefreshAllResources?: boolean | undefined;
  TemplateConfiguration?: TemplateConfiguration | undefined;
}
export interface UpdateGeneratedTemplateOutput {
  GeneratedTemplateId?: string | undefined;
}
export type StackPolicyDuringUpdateBody = string;
export type StackPolicyDuringUpdateURL = string;
export interface UpdateStackInput {
  StackName?: string | undefined;
  TemplateBody?: string | undefined;
  TemplateURL?: string | undefined;
  UsePreviousTemplate?: boolean | undefined;
  StackPolicyDuringUpdateBody?: string | undefined;
  StackPolicyDuringUpdateURL?: string | undefined;
  Parameters?: Parameter[] | undefined;
  Capabilities?: Capability[] | undefined;
  ResourceTypes?: string[] | undefined;
  RoleARN?: string | undefined;
  RollbackConfiguration?: RollbackConfiguration | undefined;
  StackPolicyBody?: string | undefined;
  StackPolicyURL?: string | undefined;
  NotificationARNs?: string[] | undefined;
  Tags?: Tag[] | undefined;
  DisableRollback?: boolean | undefined;
  ClientRequestToken?: string | undefined;
  RetainExceptOnCreate?: boolean | undefined;
  DeploymentConfig?: DeploymentConfig | undefined;
  DisableValidation?: boolean | undefined;
}
export interface UpdateStackOutput {
  StackId?: string | undefined;
  OperationId?: string | undefined;
}
export interface UpdateStackInstancesInput {
  StackSetName?: string | undefined;
  Accounts?: string[] | undefined;
  DeploymentTargets?: DeploymentTargets | undefined;
  Regions?: string[] | undefined;
  ParameterOverrides?: Parameter[] | undefined;
  OperationPreferences?: StackSetOperationPreferences | undefined;
  OperationId?: string | undefined;
  CallAs?: CallAs | undefined;
}
export interface UpdateStackInstancesOutput {
  OperationId?: string | undefined;
}
export type UseAdminExecutionRoleNullable = boolean;
export interface UpdateStackSetInput {
  StackSetName?: string | undefined;
  Description?: string | undefined;
  TemplateBody?: string | undefined;
  TemplateURL?: string | undefined;
  UsePreviousTemplate?: boolean | undefined;
  Parameters?: Parameter[] | undefined;
  Capabilities?: Capability[] | undefined;
  Tags?: Tag[] | undefined;
  OperationPreferences?: StackSetOperationPreferences | undefined;
  AdministrationRoleARN?: string | undefined;
  ExecutionRoleName?: string | undefined;
  DeploymentTargets?: DeploymentTargets | undefined;
  PermissionModel?: PermissionModels | undefined;
  AutoDeployment?: AutoDeployment | undefined;
  OperationId?: string | undefined;
  Accounts?: string[] | undefined;
  Regions?: string[] | undefined;
  CallAs?: CallAs | undefined;
  ManagedExecution?: ManagedExecution | undefined;
  ExecutionRoleTemplateBody?: string | undefined;
  ExecutionRoleTemplateUrl?: string | undefined;
  UseAdminExecutionRole?: boolean | undefined;
  StackSetOutputBucket?: string | undefined;
}
export interface UpdateStackSetOutput {
  OperationId?: string | undefined;
}
export interface UpdateTerminationProtectionInput {
  EnableTerminationProtection?: boolean | undefined;
  StackName?: string | undefined;
}
export interface UpdateTerminationProtectionOutput {
  StackId?: string | undefined;
}
export interface ValidateTemplateInput {
  TemplateBody?: string | undefined;
  TemplateURL?: string | undefined;
}
export interface TemplateParameter {
  ParameterKey?: string | undefined;
  DefaultValue?: string | undefined;
  NoEcho?: boolean | undefined;
  Description?: string | undefined;
}
export type TemplateParameters = TemplateParameter[];
export interface ValidateTemplateOutput {
  Parameters?: TemplateParameter[] | undefined;
  Description?: string | undefined;
  Capabilities?: Capability[] | undefined;
  CapabilitiesReason?: string | undefined;
  DeclaredTransforms?: string[] | undefined;
}
export type ActivateOrganizationsAccessError =
  | InvalidOperationException
  | OperationNotFoundException
  | CommonErrors;
/**
 * Activate trusted access with Organizations. With trusted access between StackSets
 * and Organizations activated, the management account has permissions to create
 * and manage StackSets for your organization.
 */
export const activateOrganizationsAccess: API.OperationMethod<
  ActivateOrganizationsAccessInput & RegionInput,
  ActivateOrganizationsAccessOutput,
  ActivateOrganizationsAccessError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c28, 0) as any as S.Schema<ActivateOrganizationsAccessInput>,
  output: __S(449, __c28, 1) as any as S.Schema<ActivateOrganizationsAccessOutput>,
  errors: [InvalidOperationException, OperationNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ActivateOrganizationsAccess",
  telemetry: TELEMETRY,
  span: "ActivateOrganizationsAccess",
}));

export type ActivateTypeError = CFNRegistryException | TypeNotFoundException | CommonErrors;
/**
 * Activates a public third-party extension, such as a resource or module, to make it
 * available for use in stack templates in your current account and Region. It can also create
 * CloudFormation Hooks, which allow you to evaluate resource configurations before CloudFormation
 * provisions them. Hooks integrate with both CloudFormation and Cloud Control API operations.
 *
 * After you activate an extension, you can use SetTypeConfiguration to set specific properties for the extension.
 *
 * To see which extensions have been activated, use ListTypes. To see
 * configuration details for an extension, use DescribeType.
 *
 * For more information, see Activate a
 * third-party public extension in your account in the
 * *CloudFormation User Guide*. For information about creating Hooks, see the
 * CloudFormation Hooks User Guide.
 */
export const activateType: API.OperationMethod<
  ActivateTypeInput & RegionInput,
  ActivateTypeOutput,
  ActivateTypeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(464, __c29, 0) as any as S.Schema<ActivateTypeInput>,
  output: __S(465, __c29, 1) as any as S.Schema<ActivateTypeOutput>,
  errors: [CFNRegistryException, TypeNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ActivateType",
  telemetry: TELEMETRY,
  span: "ActivateType",
}));

export type BatchDescribeTypeConfigurationsError =
  | CFNRegistryException
  | TypeConfigurationNotFoundException
  | CommonErrors;
/**
 * Returns configuration data for the specified CloudFormation extensions, from the CloudFormation
 * registry in your current account and Region.
 *
 * For more information, see Edit configuration
 * data for extensions in your account in the
 * *CloudFormation User Guide*.
 */
export const batchDescribeTypeConfigurations: API.OperationMethod<
  BatchDescribeTypeConfigurationsInput & RegionInput,
  BatchDescribeTypeConfigurationsOutput,
  BatchDescribeTypeConfigurationsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(498, __c31, 2) as any as S.Schema<BatchDescribeTypeConfigurationsInput>,
  output: __S(504, __c31, 8) as any as S.Schema<BatchDescribeTypeConfigurationsOutput>,
  errors: [CFNRegistryException, TypeConfigurationNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchDescribeTypeConfigurations",
  telemetry: TELEMETRY,
  span: "BatchDescribeTypeConfigurations",
}));

export type CancelUpdateStackError = TokenAlreadyExistsException | CommonErrors;
/**
 * Cancels an update on the specified stack. If the call completes successfully, the stack
 * rolls back the update and reverts to the previous stack configuration.
 *
 * You can cancel only stacks that are in the `UPDATE_IN_PROGRESS` state.
 */
export const cancelUpdateStack: API.OperationMethod<
  CancelUpdateStackInput & RegionInput,
  CancelUpdateStackResponse,
  CancelUpdateStackError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c32, 0) as any as S.Schema<CancelUpdateStackInput>,
  output: __S(513, __c32, 1) as any as S.Schema<CancelUpdateStackResponse>,
  errors: [TokenAlreadyExistsException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelUpdateStack",
  telemetry: TELEMETRY,
  span: "CancelUpdateStack",
}));

export type ContinueUpdateRollbackError = TokenAlreadyExistsException | CommonErrors;
/**
 * Continues rolling back a stack from `UPDATE_ROLLBACK_FAILED` to
 * `UPDATE_ROLLBACK_COMPLETE` state. Depending on the cause of the failure, you can
 * manually fix the error and continue the rollback. By continuing the rollback, you can return
 * your stack to a working state (the `UPDATE_ROLLBACK_COMPLETE` state) and then try
 * to update the stack again.
 *
 * A stack enters the `UPDATE_ROLLBACK_FAILED` state when CloudFormation can't roll
 * back all changes after a failed stack update. For example, this might occur when a stack
 * attempts to roll back to an old database that was deleted outside of CloudFormation. Because
 * CloudFormation doesn't know the instance was deleted, it assumes the instance still exists and
 * attempts to roll back to it, causing the update rollback to fail.
 *
 * For more information, see Continue rolling back an update in the *CloudFormation User Guide*. For
 * information for troubleshooting a failed update rollback, see Update rollback failed.
 *
 * `ForceRollback` and `ResourcesToSkip` are mutually exclusive.
 * For details, see the `ForceRollback` parameter.
 */
export const continueUpdateRollback: API.OperationMethod<
  ContinueUpdateRollbackInput & RegionInput,
  ContinueUpdateRollbackOutput,
  ContinueUpdateRollbackError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(529, __c33, 1) as any as S.Schema<ContinueUpdateRollbackInput>,
  output: __S(530, __c33, 2) as any as S.Schema<ContinueUpdateRollbackOutput>,
  errors: [TokenAlreadyExistsException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ContinueUpdateRollback",
  telemetry: TELEMETRY,
  span: "ContinueUpdateRollback",
}));

export type CreateChangeSetError =
  | AlreadyExistsException
  | InsufficientCapabilitiesException
  | LimitExceededException
  | CommonErrors;
/**
 * Creates a list of changes that will be applied to a stack so that you can review the
 * changes before executing them. You can create a change set for a stack that doesn't exist or
 * an existing stack. If you create a change set for a stack that doesn't exist, the change set
 * shows all of the resources that CloudFormation will create. If you create a change set for an
 * existing stack, CloudFormation compares the stack's information with the information that you
 * submit in the change set and lists the differences. Use change sets to understand which
 * resources CloudFormation will create or change, and how it will change resources in an existing
 * stack, before you create or update a stack.
 *
 * To create a change set for a stack that doesn't exist, for the `ChangeSetType`
 * parameter, specify `CREATE`. To create a change set for an existing stack, specify
 * `UPDATE` for the `ChangeSetType` parameter. To create a change set for
 * an import operation, specify `IMPORT` for the `ChangeSetType` parameter.
 * After the `CreateChangeSet` call successfully completes, CloudFormation starts creating
 * the change set. To check the status of the change set or to review it, use the DescribeChangeSet action.
 *
 * When you are satisfied with the changes the change set will make, execute the change set
 * by using the ExecuteChangeSet action. CloudFormation doesn't make changes until
 * you execute the change set.
 *
 * To create a change set for the entire stack hierarchy, set
 * `IncludeNestedStacks` to `True`.
 */
export const createChangeSet: API.OperationMethod<
  CreateChangeSetInput & RegionInput,
  CreateChangeSetOutput,
  CreateChangeSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(546, __c34, 2) as any as S.Schema<CreateChangeSetInput>,
  output: __S(547, __c34, 3) as any as S.Schema<CreateChangeSetOutput>,
  errors: [AlreadyExistsException, InsufficientCapabilitiesException, LimitExceededException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateChangeSet",
  telemetry: TELEMETRY,
  span: "CreateChangeSet",
}));

export type CreateGeneratedTemplateError =
  | AlreadyExistsException
  | ConcurrentResourcesLimitExceededException
  | LimitExceededException
  | CommonErrors;
/**
 * Creates a template from existing resources that are not already managed with CloudFormation.
 * You can check the status of the template generation using the
 * `DescribeGeneratedTemplate` API action.
 */
export const createGeneratedTemplate: API.OperationMethod<
  CreateGeneratedTemplateInput & RegionInput,
  CreateGeneratedTemplateOutput,
  CreateGeneratedTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(688, __c43, 0) as any as S.Schema<CreateGeneratedTemplateInput>,
  output: __S(689, __c43, 1) as any as S.Schema<CreateGeneratedTemplateOutput>,
  errors: [
    AlreadyExistsException,
    ConcurrentResourcesLimitExceededException,
    LimitExceededException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateGeneratedTemplate",
  telemetry: TELEMETRY,
  span: "CreateGeneratedTemplate",
}));

export type CreateStackError =
  | AlreadyExistsException
  | InsufficientCapabilitiesException
  | LimitExceededException
  | TokenAlreadyExistsException
  | CommonErrors;
/**
 * Creates a stack as specified in the template. After the call completes successfully, the
 * stack creation starts. You can check the status of the stack through the DescribeStacks operation.
 *
 * For more information about creating a stack and monitoring stack progress, see Managing Amazon Web Services
 * resources as a single unit with CloudFormation stacks in the
 * *CloudFormation User Guide*.
 */
export const createStack: API.OperationMethod<
  CreateStackInput & RegionInput,
  CreateStackOutput,
  CreateStackError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(736, __c46, 0) as any as S.Schema<CreateStackInput>,
  output: __S(737, __c46, 1) as any as S.Schema<CreateStackOutput>,
  errors: [
    AlreadyExistsException,
    InsufficientCapabilitiesException,
    LimitExceededException,
    TokenAlreadyExistsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateStack",
  telemetry: TELEMETRY,
  span: "CreateStack",
}));

export type CreateStackInstancesError =
  | InvalidOperationException
  | LimitExceededException
  | OperationIdAlreadyExistsException
  | OperationInProgressException
  | StackSetNotFoundException
  | StaleRequestException
  | CommonErrors;
/**
 * Creates stack instances for the specified accounts, within the specified Amazon Web Services Regions. A
 * stack instance refers to a stack in a specific account and Region. You must specify at least
 * one value for either `Accounts` or `DeploymentTargets`, and you must
 * specify at least one value for `Regions`.
 *
 * The maximum number of organizational unit (OUs) supported by a
 * `CreateStackInstances` operation is 50.
 *
 * If you need more than 50, consider the following options:
 *
 * - *Batch processing:* If you don't want to expose your OU
 * hierarchy, split up the operations into multiple calls with less than 50 OUs
 * each.
 *
 * - *Parent OU strategy:* If you don't mind exposing the OU
 * hierarchy, target a parent OU that contains all desired child OUs.
 */
export const createStackInstances: API.OperationMethod<
  CreateStackInstancesInput & RegionInput,
  CreateStackInstancesOutput,
  CreateStackInstancesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(752, __c47, 0) as any as S.Schema<CreateStackInstancesInput>,
  output: __S(753, __c47, 1) as any as S.Schema<CreateStackInstancesOutput>,
  errors: [
    InvalidOperationException,
    LimitExceededException,
    OperationIdAlreadyExistsException,
    OperationInProgressException,
    StackSetNotFoundException,
    StaleRequestException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateStackInstances",
  telemetry: TELEMETRY,
  span: "CreateStackInstances",
}));

export type CreateStackRefactorError = CommonErrors;
/**
 * Creates a refactor across multiple stacks, with the list of stacks and resources that are
 * affected.
 */
export const createStackRefactor: API.OperationMethod<
  CreateStackRefactorInput & RegionInput,
  CreateStackRefactorOutput,
  CreateStackRefactorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(835, __c52, 3) as any as S.Schema<CreateStackRefactorInput>,
  output: __S(836, __c52, 4) as any as S.Schema<CreateStackRefactorOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateStackRefactor",
  telemetry: TELEMETRY,
  span: "CreateStackRefactor",
}));

export type CreateStackSetError =
  | CreatedButModifiedException
  | LimitExceededException
  | NameAlreadyExistsException
  | CommonErrors;
/**
 * Creates a StackSet.
 */
export const createStackSet: API.OperationMethod<
  CreateStackSetInput & RegionInput,
  CreateStackSetOutput,
  CreateStackSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(864, __c54, 0) as any as S.Schema<CreateStackSetInput>,
  output: __S(865, __c54, 1) as any as S.Schema<CreateStackSetOutput>,
  errors: [CreatedButModifiedException, LimitExceededException, NameAlreadyExistsException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateStackSet",
  telemetry: TELEMETRY,
  span: "CreateStackSet",
}));

export type DeactivateOrganizationsAccessError =
  | InvalidOperationException
  | OperationNotFoundException
  | CommonErrors;
/**
 * Deactivates trusted access with Organizations. If trusted access is deactivated,
 * the management account does not have permissions to create and manage
 * service-managed StackSets for your organization.
 */
export const deactivateOrganizationsAccess: API.OperationMethod<
  DeactivateOrganizationsAccessInput & RegionInput,
  DeactivateOrganizationsAccessOutput,
  DeactivateOrganizationsAccessError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(896, __c56, 0) as any as S.Schema<DeactivateOrganizationsAccessInput>,
  output: __S(897, __c56, 1) as any as S.Schema<DeactivateOrganizationsAccessOutput>,
  errors: [InvalidOperationException, OperationNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeactivateOrganizationsAccess",
  telemetry: TELEMETRY,
  span: "DeactivateOrganizationsAccess",
}));

export type DeactivateTypeError = CFNRegistryException | TypeNotFoundException | CommonErrors;
/**
 * Deactivates a public third-party extension, such as a resource or module, or a CloudFormation
 * Hook when you no longer use it.
 *
 * Deactivating an extension deletes the configuration details that are associated with it.
 * To temporarily disable a CloudFormation Hook instead, you can use SetTypeConfiguration.
 *
 * Once deactivated, an extension can't be used in any CloudFormation operation. This includes
 * stack update operations where the stack template includes the extension, even if no updates
 * are being made to the extension. In addition, deactivated extensions aren't automatically
 * updated if a new version of the extension is released.
 *
 * To see which extensions are currently activated, use ListTypes.
 */
export const deactivateType: API.OperationMethod<
  DeactivateTypeInput & RegionInput,
  DeactivateTypeOutput,
  DeactivateTypeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(912, __c57, 0) as any as S.Schema<DeactivateTypeInput>,
  output: __S(913, __c57, 1) as any as S.Schema<DeactivateTypeOutput>,
  errors: [CFNRegistryException, TypeNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeactivateType",
  telemetry: TELEMETRY,
  span: "DeactivateType",
}));

export type DeleteChangeSetError = InvalidChangeSetStatusException | CommonErrors;
/**
 * Deletes the specified change set. Deleting change sets ensures that no one executes the
 * wrong change set.
 *
 * If the call successfully completes, CloudFormation successfully deleted the change set.
 *
 * If `IncludeNestedStacks` specifies `True` during the creation of the
 * nested change set, then `DeleteChangeSet` will delete all change sets that belong
 * to the stacks hierarchy and will also delete all change sets for nested stacks with the status
 * of `REVIEW_IN_PROGRESS`.
 */
export const deleteChangeSet: API.OperationMethod<
  DeleteChangeSetInput & RegionInput,
  DeleteChangeSetOutput,
  DeleteChangeSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(928, __c58, 0) as any as S.Schema<DeleteChangeSetInput>,
  output: __S(929, __c58, 1) as any as S.Schema<DeleteChangeSetOutput>,
  errors: [InvalidChangeSetStatusException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteChangeSet",
  telemetry: TELEMETRY,
  span: "DeleteChangeSet",
}));

export type DeleteGeneratedTemplateError =
  | ConcurrentResourcesLimitExceededException
  | GeneratedTemplateNotFoundException
  | CommonErrors;
/**
 * Deleted a generated template.
 */
export const deleteGeneratedTemplate: API.OperationMethod<
  DeleteGeneratedTemplateInput & RegionInput,
  DeleteGeneratedTemplateResponse,
  DeleteGeneratedTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(944, __c59, 0) as any as S.Schema<DeleteGeneratedTemplateInput>,
  output: __S(945, __c59, 1) as any as S.Schema<DeleteGeneratedTemplateResponse>,
  errors: [ConcurrentResourcesLimitExceededException, GeneratedTemplateNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteGeneratedTemplate",
  telemetry: TELEMETRY,
  span: "DeleteGeneratedTemplate",
}));

export type DeleteStackError = TokenAlreadyExistsException | CommonErrors;
/**
 * Deletes a specified stack. Once the call completes successfully, stack deletion starts.
 * Deleted stacks don't show up in the DescribeStacks operation if the deletion
 * has been completed successfully.
 *
 * For more information about deleting a stack, see Delete a stack from
 * the CloudFormation console in the *CloudFormation User Guide*.
 */
export const deleteStack: API.OperationMethod<
  DeleteStackInput & RegionInput,
  DeleteStackResponse,
  DeleteStackError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(961, __c60, 1) as any as S.Schema<DeleteStackInput>,
  output: __S(962, __c60, 2) as any as S.Schema<DeleteStackResponse>,
  errors: [TokenAlreadyExistsException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteStack",
  telemetry: TELEMETRY,
  span: "DeleteStack",
}));

export type DeleteStackInstancesError =
  | InvalidOperationException
  | OperationIdAlreadyExistsException
  | OperationInProgressException
  | StackSetNotFoundException
  | StaleRequestException
  | CommonErrors;
/**
 * Deletes stack instances for the specified accounts, in the specified Amazon Web Services Regions.
 *
 * The maximum number of organizational unit (OUs) supported by a
 * `DeleteStackInstances` operation is 50.
 *
 * If you need more than 50, consider the following options:
 *
 * - *Batch processing:* If you don't want to expose your OU
 * hierarchy, split up the operations into multiple calls with less than 50 OUs
 * each.
 *
 * - *Parent OU strategy:* If you don't mind exposing the OU
 * hierarchy, target a parent OU that contains all desired child OUs.
 */
export const deleteStackInstances: API.OperationMethod<
  DeleteStackInstancesInput & RegionInput,
  DeleteStackInstancesOutput,
  DeleteStackInstancesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(976, __c61, 0) as any as S.Schema<DeleteStackInstancesInput>,
  output: __S(977, __c61, 1) as any as S.Schema<DeleteStackInstancesOutput>,
  errors: [
    InvalidOperationException,
    OperationIdAlreadyExistsException,
    OperationInProgressException,
    StackSetNotFoundException,
    StaleRequestException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteStackInstances",
  telemetry: TELEMETRY,
  span: "DeleteStackInstances",
}));

export type DeleteStackSetError =
  | OperationInProgressException
  | StackSetNotEmptyException
  | CommonErrors;
/**
 * Deletes a StackSet. Before you can delete a StackSet, all its member stack instances must
 * be deleted. For more information about how to complete this, see DeleteStackInstances.
 */
export const deleteStackSet: API.OperationMethod<
  DeleteStackSetInput & RegionInput,
  DeleteStackSetOutput,
  DeleteStackSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(992, __c62, 0) as any as S.Schema<DeleteStackSetInput>,
  output: __S(993, __c62, 1) as any as S.Schema<DeleteStackSetOutput>,
  errors: [OperationInProgressException, StackSetNotEmptyException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteStackSet",
  telemetry: TELEMETRY,
  span: "DeleteStackSet",
}));

export type DeleteTypePolicyError = CFNRegistryException | TypeNotFoundException | CommonErrors;
/**
 * Deletes the type policy for a private resource type. The type must be in your current
 * account and Region. After you delete the policy, other accounts can't use the type. Only the
 * management account can call this action. The account must belong to an organization in Organizations.
 *
 * Deleting a type policy doesn't deregister or change the type. The type stays registered in
 * your account. The type might have no type policy. In that case, the call still succeeds and
 * changes nothing.
 *
 * Before you delete a type policy, check your member accounts. They might have stacks that
 * use this type. After you delete the policy, those accounts can't use the type. Stack
 * operations that rely on it might fail.
 *
 * CloudFormation records `DeleteTypePolicy` calls as events in CloudTrail.
 * These events appear in the management account. We recommend that you watch them.
 *
 * For more about sharing resource types, see PutTypePolicy.
 */
export const deleteTypePolicy: API.OperationMethod<
  DeleteTypePolicyInput & RegionInput,
  DeleteTypePolicyOutput,
  DeleteTypePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1008, __c63, 0) as any as S.Schema<DeleteTypePolicyInput>,
  output: __S(1009, __c63, 1) as any as S.Schema<DeleteTypePolicyOutput>,
  errors: [CFNRegistryException, TypeNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteTypePolicy",
  telemetry: TELEMETRY,
  span: "DeleteTypePolicy",
}));

export type DeregisterTypeError = CFNRegistryException | TypeNotFoundException | CommonErrors;
/**
 * Marks an extension or extension version as `DEPRECATED` in the CloudFormation
 * registry, removing it from active use. Deprecated extensions or extension versions cannot be
 * used in CloudFormation operations.
 *
 * To deregister an entire extension, you must individually deregister all active versions of
 * that extension. If an extension has only a single active version, deregistering that version
 * results in the extension itself being deregistered and marked as deprecated in the
 * registry.
 *
 * You can't deregister the default version of an extension if there are other active version
 * of that extension. If you do deregister the default version of an extension, the extension
 * type itself is deregistered as well and marked as deprecated.
 *
 * To view the deprecation status of an extension or extension version, use DescribeType.
 *
 * For more information, see Remove
 * third-party private extensions from your account in the
 * *CloudFormation User Guide*.
 */
export const deregisterType: API.OperationMethod<
  DeregisterTypeInput & RegionInput,
  DeregisterTypeOutput,
  DeregisterTypeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1024, __c64, 0) as any as S.Schema<DeregisterTypeInput>,
  output: __S(1025, __c64, 1) as any as S.Schema<DeregisterTypeOutput>,
  errors: [CFNRegistryException, TypeNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeregisterType",
  telemetry: TELEMETRY,
  span: "DeregisterType",
}));

export type DescribeAccountLimitsError = CommonErrors;
/**
 * Retrieves your account's CloudFormation limits, such as the maximum number of stacks that you
 * can create in your account. For more information about account limits, see Understand CloudFormation quotas in the *CloudFormation User Guide*.
 */
export const describeAccountLimits: API.PaginatedOperationMethod<
  DescribeAccountLimitsInput & RegionInput,
  DescribeAccountLimitsOutput,
  DescribeAccountLimitsError,
  Credentials | HttpClient.HttpClient,
  AccountLimit
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1040, __c65, 0) as any as S.Schema<DescribeAccountLimitsInput>,
  output: __S(1043, __c65, 3) as any as S.Schema<DescribeAccountLimitsOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeAccountLimits",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "AccountLimits",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeAccountLimits",
})) as any;

export type DescribeChangeSetError = ChangeSetNotFoundException | CommonErrors;
/**
 * Returns the inputs for the change set and a list of changes that CloudFormation will make if
 * you execute the change set. For more information, see Update
 * CloudFormation stacks using change sets in the
 * *CloudFormation User Guide*.
 */
export const describeChangeSet: API.PaginatedOperationMethod<
  DescribeChangeSetInput & RegionInput,
  DescribeChangeSetOutput,
  DescribeChangeSetError,
  Credentials | HttpClient.HttpClient,
  Change
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1056, __c66, 0) as any as S.Schema<DescribeChangeSetInput>,
  output: __S(1067, __c66, 11) as any as S.Schema<DescribeChangeSetOutput>,
  errors: [ChangeSetNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeChangeSet",
  pagination: { inputToken: "NextToken", outputToken: "NextToken", items: "Changes" } as const,
  telemetry: TELEMETRY,
  span: "DescribeChangeSet",
})) as any;

export type DescribeChangeSetHooksError = ChangeSetNotFoundException | CommonErrors;
/**
 * Returns Hook-related information for the change set and a list of changes that
 * CloudFormation makes when you run the change set.
 */
export const describeChangeSetHooks: API.OperationMethod<
  DescribeChangeSetHooksInput & RegionInput,
  DescribeChangeSetHooksOutput,
  DescribeChangeSetHooksError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1088, __c68, 0) as any as S.Schema<DescribeChangeSetHooksInput>,
  output: __S(1093, __c68, 5) as any as S.Schema<DescribeChangeSetHooksOutput>,
  errors: [ChangeSetNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeChangeSetHooks",
  telemetry: TELEMETRY,
  span: "DescribeChangeSetHooks",
}));

export type DescribeEventsError = CommonErrors;
/**
 * Returns CloudFormation events based on flexible query criteria. Groups events by operation ID,
 * enabling you to focus on individual stack operations during deployment.
 *
 * An operation is any action performed on a stack, including stack lifecycle actions
 * (Create, Update, Delete, Rollback), change set creation, nested stack creation, and automatic
 * rollbacks triggered by failures. Each operation has a unique identifier (Operation ID) and
 * represents a discrete change attempt on the stack.
 *
 * Returns different types of events including:
 *
 * - **Progress events** - Status updates during stack operation
 * execution.
 *
 * - **Validation errors** - Failures from CloudFormation Early
 * Validations.
 *
 * - **Provisioning errors** - Resource creation and update
 * failures.
 *
 * - **Hook invocation errors** - Failures from CloudFormation
 * Hook during stack operations.
 *
 * One of `ChangeSetName`, `OperationId` or `StackName`
 * must be specified as input.
 */
export const describeEvents: API.PaginatedOperationMethod<
  DescribeEventsInput & RegionInput,
  DescribeEventsOutput,
  DescribeEventsError,
  Credentials | HttpClient.HttpClient,
  OperationEvent
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1105, __c69, 1) as any as S.Schema<DescribeEventsInput>,
  output: __S(1108, __c69, 4) as any as S.Schema<DescribeEventsOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeEvents",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "OperationEvents",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeEvents",
})) as any;

export type DescribeGeneratedTemplateError = GeneratedTemplateNotFoundException | CommonErrors;
/**
 * Describes a generated template. The output includes details about the progress of the
 * creation of a generated template started by a `CreateGeneratedTemplate` API action
 * or the update of a generated template started with an `UpdateGeneratedTemplate` API
 * action.
 */
export const describeGeneratedTemplate: API.OperationMethod<
  DescribeGeneratedTemplateInput & RegionInput,
  DescribeGeneratedTemplateOutput,
  DescribeGeneratedTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1120, __c70, 0) as any as S.Schema<DescribeGeneratedTemplateInput>,
  output: __S(1128, __c70, 8) as any as S.Schema<DescribeGeneratedTemplateOutput>,
  errors: [GeneratedTemplateNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeGeneratedTemplate",
  telemetry: TELEMETRY,
  span: "DescribeGeneratedTemplate",
}));

export type DescribeOrganizationsAccessError =
  | InvalidOperationException
  | OperationNotFoundException
  | CommonErrors;
/**
 * Retrieves information about the account's `OrganizationAccess` status. This API
 * can be called either by the management account or the delegated administrator by using the
 * `CallAs` parameter. This API can also be called without the `CallAs`
 * parameter by the management account.
 */
export const describeOrganizationsAccess: API.OperationMethod<
  DescribeOrganizationsAccessInput & RegionInput,
  DescribeOrganizationsAccessOutput,
  DescribeOrganizationsAccessError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1136, __c71, 0) as any as S.Schema<DescribeOrganizationsAccessInput>,
  output: __S(1137, __c71, 1) as any as S.Schema<DescribeOrganizationsAccessOutput>,
  errors: [InvalidOperationException, OperationNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeOrganizationsAccess",
  telemetry: TELEMETRY,
  span: "DescribeOrganizationsAccess",
}));

export type DescribePublisherError = CFNRegistryException | CommonErrors;
/**
 * Returns information about a CloudFormation extension publisher.
 *
 * If you don't supply a `PublisherId`, and you have registered as an extension
 * publisher, `DescribePublisher` returns information about your own publisher
 * account.
 *
 * For more information about registering as a publisher, see:
 *
 * - RegisterPublisher
 *
 * - Publishing extensions
 * to make them available for public use in the
 * *CloudFormation Command Line Interface (CLI) User Guide*
 */
export const describePublisher: API.OperationMethod<
  DescribePublisherInput & RegionInput,
  DescribePublisherOutput,
  DescribePublisherError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1152, __c72, 0) as any as S.Schema<DescribePublisherInput>,
  output: __S(1153, __c72, 1) as any as S.Schema<DescribePublisherOutput>,
  errors: [CFNRegistryException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribePublisher",
  telemetry: TELEMETRY,
  span: "DescribePublisher",
}));

export type DescribeResourceScanError = ResourceScanNotFoundException | CommonErrors;
/**
 * Describes details of a resource scan.
 */
export const describeResourceScan: API.OperationMethod<
  DescribeResourceScanInput & RegionInput,
  DescribeResourceScanOutput,
  DescribeResourceScanError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1168, __c73, 0) as any as S.Schema<DescribeResourceScanInput>,
  output: __S(1169, __c73, 1) as any as S.Schema<DescribeResourceScanOutput>,
  errors: [ResourceScanNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeResourceScan",
  telemetry: TELEMETRY,
  span: "DescribeResourceScan",
}));

export type DescribeStackDriftDetectionStatusError = CommonErrors;
/**
 * Returns information about a stack drift detection operation. A stack drift detection
 * operation detects whether a stack's actual configuration differs, or has
 * *drifted*, from its expected configuration, as defined in the stack
 * template and any values specified as template parameters. A stack is considered to have
 * drifted if one or more of its resources have drifted. For more information about stack and
 * resource drift, see Detect unmanaged
 * configuration changes to stacks and resources with drift detection.
 *
 * Use DetectStackDrift to initiate a stack drift detection operation.
 * `DetectStackDrift` returns a `StackDriftDetectionId` you can use to
 * monitor the progress of the operation using `DescribeStackDriftDetectionStatus`.
 * Once the drift detection operation has completed, use DescribeStackResourceDrifts to return drift information about the stack and its
 * resources.
 */
export const describeStackDriftDetectionStatus: API.OperationMethod<
  DescribeStackDriftDetectionStatusInput & RegionInput,
  DescribeStackDriftDetectionStatusOutput,
  DescribeStackDriftDetectionStatusError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1200, __c75, 0) as any as S.Schema<DescribeStackDriftDetectionStatusInput>,
  output: __S(1201, __c75, 1) as any as S.Schema<DescribeStackDriftDetectionStatusOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeStackDriftDetectionStatus",
  telemetry: TELEMETRY,
  span: "DescribeStackDriftDetectionStatus",
}));

export type DescribeStackEventsError = CommonErrors;
/**
 * Returns all stack related events for a specified stack in reverse chronological order. For
 * more information about a stack's event history, see Understand CloudFormation stack creation events in the
 * *CloudFormation User Guide*.
 *
 * You can list events for stacks that have failed to create or have been deleted by
 * specifying the unique stack identifier (stack ID).
 */
export const describeStackEvents: API.PaginatedOperationMethod<
  DescribeStackEventsInput & RegionInput,
  DescribeStackEventsOutput,
  DescribeStackEventsError,
  Credentials | HttpClient.HttpClient,
  StackEvent
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1216, __c76, 0) as any as S.Schema<DescribeStackEventsInput>,
  output: __S(1219, __c76, 3) as any as S.Schema<DescribeStackEventsOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeStackEvents",
  pagination: { inputToken: "NextToken", outputToken: "NextToken", items: "StackEvents" } as const,
  telemetry: TELEMETRY,
  span: "DescribeStackEvents",
})) as any;

export type DescribeStackInstanceError =
  | StackInstanceNotFoundException
  | StackSetNotFoundException
  | CommonErrors;
/**
 * Returns the stack instance that's associated with the specified StackSet, Amazon Web Services account,
 * and Amazon Web Services Region.
 *
 * For a list of stack instances that are associated with a specific StackSet, use ListStackInstances.
 */
export const describeStackInstance: API.OperationMethod<
  DescribeStackInstanceInput & RegionInput,
  DescribeStackInstanceOutput,
  DescribeStackInstanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1232, __c77, 0) as any as S.Schema<DescribeStackInstanceInput>,
  output: __S(1234, __c77, 2) as any as S.Schema<DescribeStackInstanceOutput>,
  errors: [StackInstanceNotFoundException, StackSetNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeStackInstance",
  telemetry: TELEMETRY,
  span: "DescribeStackInstance",
}));

export type DescribeStackRefactorError = StackRefactorNotFoundException | CommonErrors;
/**
 * Describes the stack refactor status.
 */
export const describeStackRefactor: API.OperationMethod<
  DescribeStackRefactorInput & RegionInput,
  DescribeStackRefactorOutput,
  DescribeStackRefactorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1264, __c79, 0) as any as S.Schema<DescribeStackRefactorInput>,
  output: __S(1266, __c79, 2) as any as S.Schema<DescribeStackRefactorOutput>,
  errors: [StackRefactorNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeStackRefactor",
  telemetry: TELEMETRY,
  span: "DescribeStackRefactor",
}));

export type DescribeStackResourceError = CommonErrors;
/**
 * Returns a description of the specified resource in the specified stack.
 *
 * For deleted stacks, DescribeStackResource returns resource information for up to 90 days
 * after the stack has been deleted.
 */
export const describeStackResource: API.OperationMethod<
  DescribeStackResourceInput & RegionInput,
  DescribeStackResourceOutput,
  DescribeStackResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1280, __c80, 0) as any as S.Schema<DescribeStackResourceInput>,
  output: __S(1282, __c80, 2) as any as S.Schema<DescribeStackResourceOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeStackResource",
  telemetry: TELEMETRY,
  span: "DescribeStackResource",
}));

export type DescribeStackResourceDriftsError = CommonErrors;
/**
 * Returns drift information for the resources that have been checked for drift in the
 * specified stack. This includes actual and expected configuration values for resources where
 * CloudFormation detects configuration drift.
 *
 * For a given stack, there will be one `StackResourceDrift` for each stack
 * resource that has been checked for drift. Resources that haven't yet been checked for drift
 * aren't included. Resources that don't currently support drift detection aren't checked, and so
 * not included. For a list of resources that support drift detection, see Resource
 * type support for imports and drift detection.
 *
 * Use DetectStackResourceDrift to detect drift on individual resources, or
 * DetectStackDrift to detect drift on all supported resources for a given
 * stack.
 */
export const describeStackResourceDrifts: API.PaginatedOperationMethod<
  DescribeStackResourceDriftsInput & RegionInput,
  DescribeStackResourceDriftsOutput,
  DescribeStackResourceDriftsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1312, __c82, 0) as any as S.Schema<DescribeStackResourceDriftsInput>,
  output: __S(1314, __c82, 2) as any as S.Schema<DescribeStackResourceDriftsOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeStackResourceDrifts",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeStackResourceDrifts",
})) as any;

export type DescribeStackResourcesError = CommonErrors;
/**
 * Returns Amazon Web Services resource descriptions for running and deleted stacks. If
 * `StackName` is specified, all the associated resources that are part of the stack
 * are returned. If `PhysicalResourceId` is specified, the associated resources of the
 * stack that the resource belongs to are returned.
 *
 * Only the first 100 resources will be returned. If your stack has more resources than
 * this, you should use `ListStackResources` instead.
 *
 * For deleted stacks, `DescribeStackResources` returns resource information for
 * up to 90 days after the stack has been deleted.
 *
 * You must specify either `StackName` or `PhysicalResourceId`, but not
 * both. In addition, you can specify `LogicalResourceId` to filter the returned
 * result. For more information about resources, the `LogicalResourceId` and
 * `PhysicalResourceId`, see the CloudFormation User Guide.
 *
 * A `ValidationError` is returned if you specify both `StackName`
 * and `PhysicalResourceId` in the same request.
 */
export const describeStackResources: API.OperationMethod<
  DescribeStackResourcesInput & RegionInput,
  DescribeStackResourcesOutput,
  DescribeStackResourcesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1376, __c86, 0) as any as S.Schema<DescribeStackResourcesInput>,
  output: __S(1379, __c86, 3) as any as S.Schema<DescribeStackResourcesOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeStackResources",
  telemetry: TELEMETRY,
  span: "DescribeStackResources",
}));

export type DescribeStacksError = StackNotFound | CommonErrors;
/**
 * Returns the description for the specified stack; if no stack name was specified, then it
 * returns the description for all the stacks created. For more information about a stack's event
 * history, see Understand CloudFormation stack creation events in the
 * *CloudFormation User Guide*.
 *
 * If the stack doesn't exist, a `ValidationError` is returned.
 */
export const describeStacks: API.PaginatedOperationMethod<
  DescribeStacksInput & RegionInput,
  DescribeStacksOutput,
  DescribeStacksError,
  Credentials | HttpClient.HttpClient,
  Stack
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1392, __c87, 0) as any as S.Schema<DescribeStacksInput>,
  output: __S(1398, __c87, 6) as any as S.Schema<DescribeStacksOutput>,
  errors: [StackNotFound],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeStacks",
  pagination: { inputToken: "NextToken", outputToken: "NextToken", items: "Stacks" } as const,
  telemetry: TELEMETRY,
  span: "DescribeStacks",
})) as any;

export type DescribeStackSetError = StackSetNotFoundException | CommonErrors;
/**
 * Returns the description of the specified StackSet.
 *
 * This API provides *strongly consistent* reads meaning it will always
 * return the most up-to-date data.
 */
export const describeStackSet: API.OperationMethod<
  DescribeStackSetInput & RegionInput,
  DescribeStackSetOutput,
  DescribeStackSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1424, __c89, 0) as any as S.Schema<DescribeStackSetInput>,
  output: __S(1426, __c89, 2) as any as S.Schema<DescribeStackSetOutput>,
  errors: [StackSetNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeStackSet",
  telemetry: TELEMETRY,
  span: "DescribeStackSet",
}));

export type DescribeStackSetOperationError =
  | OperationNotFoundException
  | StackSetNotFoundException
  | CommonErrors;
/**
 * Returns the description of the specified StackSet operation.
 *
 * Reports role provisioning and stack instances deployment progress in `StatusDetails.Stages`. A breakdown for each Amazon Web Services Region is available in `RegionalStatusDetails`.
 *
 * This API provides *strongly consistent* reads meaning it will always
 * return the most up-to-date data.
 */
export const describeStackSetOperation: API.OperationMethod<
  DescribeStackSetOperationInput & RegionInput,
  DescribeStackSetOperationOutput,
  DescribeStackSetOperationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1456, __c91, 0) as any as S.Schema<DescribeStackSetOperationInput>,
  output: __S(1462, __c91, 6) as any as S.Schema<DescribeStackSetOperationOutput>,
  errors: [OperationNotFoundException, StackSetNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeStackSetOperation",
  telemetry: TELEMETRY,
  span: "DescribeStackSetOperation",
}));

export type DescribeTypeError = CFNRegistryException | TypeNotFoundException | CommonErrors;
/**
 * Returns detailed information about an extension from the CloudFormation registry in your
 * current account and Region.
 *
 * If you specify a `VersionId`, `DescribeType` returns information
 * about that specific extension version. Otherwise, it returns information about the default
 * extension version.
 *
 * For more information, see Edit configuration
 * data for extensions in your account in the
 * *CloudFormation User Guide*.
 */
export const describeType: API.OperationMethod<
  DescribeTypeInput & RegionInput,
  DescribeTypeOutput,
  DescribeTypeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1488, __c93, 0) as any as S.Schema<DescribeTypeInput>,
  output: __S(1492, __c93, 4) as any as S.Schema<DescribeTypeOutput>,
  errors: [CFNRegistryException, TypeNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeType",
  telemetry: TELEMETRY,
  span: "DescribeType",
}));

export type DescribeTypeRegistrationError = CFNRegistryException | CommonErrors;
/**
 * Returns information about an extension's registration, including its current status and
 * type and version identifiers.
 *
 * When you initiate a registration request using RegisterType, you can
 * then use DescribeTypeRegistration to monitor the progress of that
 * registration request.
 *
 * Once the registration request has completed, use DescribeType to return
 * detailed information about an extension.
 */
export const describeTypeRegistration: API.OperationMethod<
  DescribeTypeRegistrationInput & RegionInput,
  DescribeTypeRegistrationOutput,
  DescribeTypeRegistrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1504, __c94, 0) as any as S.Schema<DescribeTypeRegistrationInput>,
  output: __S(1505, __c94, 1) as any as S.Schema<DescribeTypeRegistrationOutput>,
  errors: [CFNRegistryException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeTypeRegistration",
  telemetry: TELEMETRY,
  span: "DescribeTypeRegistration",
}));

export type DetectStackDriftError = CommonErrors;
/**
 * Detects whether a stack's actual configuration differs, or has
 * *drifted*, from its expected configuration, as defined in the stack
 * template and any values specified as template parameters. For each resource in the stack that
 * supports drift detection, CloudFormation compares the actual configuration of the resource with
 * its expected template configuration. Only resource properties explicitly defined in the stack
 * template are checked for drift. A stack is considered to have drifted if one or more of its
 * resources differ from their expected template configurations. For more information, see Detect unmanaged configuration changes to stacks and resources with drift
 * detection.
 *
 * Use `DetectStackDrift` to detect drift on all supported resources for a given
 * stack, or DetectStackResourceDrift to detect drift on individual
 * resources.
 *
 * For a list of stack resources that currently support drift detection, see Resource
 * type support for imports and drift detection.
 *
 * `DetectStackDrift` can take up to several minutes, depending on the number of
 * resources contained within the stack. Use DescribeStackDriftDetectionStatus
 * to monitor the progress of a detect stack drift operation. Once the drift detection operation
 * has completed, use DescribeStackResourceDrifts to return drift information
 * about the stack and its resources.
 *
 * When detecting drift on a stack, CloudFormation doesn't detect drift on any nested stacks
 * belonging to that stack. Perform `DetectStackDrift` directly on the nested stack
 * itself.
 */
export const detectStackDrift: API.OperationMethod<
  DetectStackDriftInput & RegionInput,
  DetectStackDriftOutput,
  DetectStackDriftError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1520, __c95, 0) as any as S.Schema<DetectStackDriftInput>,
  output: __S(1521, __c95, 1) as any as S.Schema<DetectStackDriftOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DetectStackDrift",
  telemetry: TELEMETRY,
  span: "DetectStackDrift",
}));

export type DetectStackResourceDriftError = CommonErrors;
/**
 * Returns information about whether a resource's actual configuration differs, or has
 * *drifted*, from its expected configuration, as defined in the stack
 * template and any values specified as template parameters. This information includes actual and
 * expected property values for resources in which CloudFormation detects drift. Only resource
 * properties explicitly defined in the stack template are checked for drift. For more
 * information about stack and resource drift, see Detect unmanaged
 * configuration changes to stacks and resources with drift detection.
 *
 * Use `DetectStackResourceDrift` to detect drift on individual resources, or
 * DetectStackDrift to detect drift on all resources in a given stack that
 * support drift detection.
 *
 * Resources that don't currently support drift detection can't be checked. For a list of
 * resources that support drift detection, see Resource
 * type support for imports and drift detection.
 */
export const detectStackResourceDrift: API.OperationMethod<
  DetectStackResourceDriftInput & RegionInput,
  DetectStackResourceDriftOutput,
  DetectStackResourceDriftError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1552, __c97, 0) as any as S.Schema<DetectStackResourceDriftInput>,
  output: __S(1553, __c97, 1) as any as S.Schema<DetectStackResourceDriftOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DetectStackResourceDrift",
  telemetry: TELEMETRY,
  span: "DetectStackResourceDrift",
}));

export type DetectStackSetDriftError =
  | InvalidOperationException
  | OperationInProgressException
  | StackSetNotFoundException
  | CommonErrors;
/**
 * Detect drift on a StackSet. When CloudFormation performs drift detection on a StackSet, it
 * performs drift detection on the stack associated with each stack instance in the StackSet. For
 * more information, see Performing drift detection on
 * CloudFormation StackSets.
 *
 * `DetectStackSetDrift` returns the `OperationId` of the StackSet
 * drift detection operation. Use this operation id with DescribeStackSetOperation to monitor the progress of the drift detection
 * operation. The drift detection operation may take some time, depending on the number of stack
 * instances included in the StackSet, in addition to the number of resources included in each
 * stack.
 *
 * Once the operation has completed, use the following actions to return drift
 * information:
 *
 * - Use DescribeStackSet to return detailed information about the stack
 * set, including detailed information about the last *completed* drift
 * operation performed on the StackSet. (Information about drift operations that are in
 * progress isn't included.)
 *
 * - Use ListStackInstances to return a list of stack instances belonging
 * to the StackSet, including the drift status and last drift time checked of each
 * instance.
 *
 * - Use DescribeStackInstance to return detailed information about a
 * specific stack instance, including its drift status and last drift time checked.
 *
 * You can only run a single drift detection operation on a given StackSet at one
 * time.
 *
 * To stop a drift detection StackSet operation, use StopStackSetOperation.
 */
export const detectStackSetDrift: API.OperationMethod<
  DetectStackSetDriftInput & RegionInput,
  DetectStackSetDriftOutput,
  DetectStackSetDriftError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1568, __c98, 0) as any as S.Schema<DetectStackSetDriftInput>,
  output: __S(1569, __c98, 1) as any as S.Schema<DetectStackSetDriftOutput>,
  errors: [InvalidOperationException, OperationInProgressException, StackSetNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DetectStackSetDrift",
  telemetry: TELEMETRY,
  span: "DetectStackSetDrift",
}));

export type EstimateTemplateCostError = CommonErrors;
/**
 * Returns the estimated monthly cost of a template. The return value is an Amazon Web Services Simple
 * Monthly Calculator URL with a query string that describes the resources required to run the
 * template.
 */
export const estimateTemplateCost: API.OperationMethod<
  EstimateTemplateCostInput & RegionInput,
  EstimateTemplateCostOutput,
  EstimateTemplateCostError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1584, __c99, 0) as any as S.Schema<EstimateTemplateCostInput>,
  output: __S(1585, __c99, 1) as any as S.Schema<EstimateTemplateCostOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "EstimateTemplateCost",
  telemetry: TELEMETRY,
  span: "EstimateTemplateCost",
}));

export type ExecuteChangeSetError =
  | ChangeSetNotFoundException
  | InsufficientCapabilitiesException
  | InvalidChangeSetStatusException
  | TokenAlreadyExistsException
  | CommonErrors;
/**
 * Updates a stack using the input information that was provided when the specified change
 * set was created. After the call successfully completes, CloudFormation starts updating the stack.
 * Use the DescribeStacks action to view the status of the update.
 *
 * When you execute a change set, CloudFormation deletes all other change sets associated with
 * the stack because they aren't valid for the updated stack.
 *
 * If a stack policy is associated with the stack, CloudFormation enforces the policy during the
 * update. You can't specify a temporary stack policy that overrides the current policy.
 *
 * To create a change set for the entire stack hierarchy, `IncludeNestedStacks`
 * must have been set to `True`.
 */
export const executeChangeSet: API.OperationMethod<
  ExecuteChangeSetInput & RegionInput,
  ExecuteChangeSetOutput,
  ExecuteChangeSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1600, __c100, 0) as any as S.Schema<ExecuteChangeSetInput>,
  output: __S(1601, __c100, 1) as any as S.Schema<ExecuteChangeSetOutput>,
  errors: [
    ChangeSetNotFoundException,
    InsufficientCapabilitiesException,
    InvalidChangeSetStatusException,
    TokenAlreadyExistsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ExecuteChangeSet",
  telemetry: TELEMETRY,
  span: "ExecuteChangeSet",
}));

export type ExecuteStackRefactorError = CommonErrors;
/**
 * Executes the stack refactor operation.
 */
export const executeStackRefactor: API.OperationMethod<
  ExecuteStackRefactorInput & RegionInput,
  ExecuteStackRefactorResponse,
  ExecuteStackRefactorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1616, __c101, 0) as any as S.Schema<ExecuteStackRefactorInput>,
  output: __S(1617, __c101, 1) as any as S.Schema<ExecuteStackRefactorResponse>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ExecuteStackRefactor",
  telemetry: TELEMETRY,
  span: "ExecuteStackRefactor",
}));

export type GetGeneratedTemplateError = GeneratedTemplateNotFoundException | CommonErrors;
/**
 * Retrieves a generated template. If the template is in an `InProgress` or
 * `Pending` status then the template returned will be the template when the
 * template was last in a `Complete` status. If the template has not yet been in a
 * `Complete` status then an empty template will be returned.
 */
export const getGeneratedTemplate: API.OperationMethod<
  GetGeneratedTemplateInput & RegionInput,
  GetGeneratedTemplateOutput,
  GetGeneratedTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1632, __c102, 0) as any as S.Schema<GetGeneratedTemplateInput>,
  output: __S(1633, __c102, 1) as any as S.Schema<GetGeneratedTemplateOutput>,
  errors: [GeneratedTemplateNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetGeneratedTemplate",
  telemetry: TELEMETRY,
  span: "GetGeneratedTemplate",
}));

export type GetHookResultError = HookResultNotFoundException | CommonErrors;
/**
 * Retrieves detailed information and remediation guidance for a Hook invocation
 * result.
 *
 * If the Hook uses a KMS key to encrypt annotations, callers of the
 * `GetHookResult` operation must have `kms:Decrypt` permissions. For
 * more information, see KMS key policy
 * and permissions for encrypting CloudFormation Hooks results at rest in the
 * *CloudFormation Hooks User Guide*.
 */
export const getHookResult: API.OperationMethod<
  GetHookResultInput & RegionInput,
  GetHookResultOutput,
  GetHookResultError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1648, __c103, 0) as any as S.Schema<GetHookResultInput>,
  output: __S(1652, __c103, 4) as any as S.Schema<GetHookResultOutput>,
  errors: [HookResultNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetHookResult",
  telemetry: TELEMETRY,
  span: "GetHookResult",
}));

export type GetStackPolicyError = CommonErrors;
/**
 * Returns the stack policy for a specified stack. If a stack doesn't have a policy, a null
 * value is returned.
 */
export const getStackPolicy: API.OperationMethod<
  GetStackPolicyInput & RegionInput,
  GetStackPolicyOutput,
  GetStackPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1664, __c104, 0) as any as S.Schema<GetStackPolicyInput>,
  output: __S(1665, __c104, 1) as any as S.Schema<GetStackPolicyOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetStackPolicy",
  telemetry: TELEMETRY,
  span: "GetStackPolicy",
}));

export type GetTemplateError = ChangeSetNotFoundException | CommonErrors;
/**
 * Returns the template body for a specified stack. You can get the template for running or
 * deleted stacks.
 *
 * For deleted stacks, `GetTemplate` returns the template for up to 90 days after
 * the stack has been deleted.
 *
 * If the template doesn't exist, a `ValidationError` is returned.
 */
export const getTemplate: API.OperationMethod<
  GetTemplateInput & RegionInput,
  GetTemplateOutput,
  GetTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1680, __c105, 0) as any as S.Schema<GetTemplateInput>,
  output: __S(1682, __c105, 2) as any as S.Schema<GetTemplateOutput>,
  errors: [ChangeSetNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTemplate",
  telemetry: TELEMETRY,
  span: "GetTemplate",
}));

export type GetTemplateSummaryError = StackSetNotFoundException | CommonErrors;
/**
 * Returns information about a new or existing template. The `GetTemplateSummary`
 * action is useful for viewing parameter information, such as default parameter values and
 * parameter types, before you create or update a stack or StackSet.
 *
 * You can use the `GetTemplateSummary` action when you submit a template, or you
 * can get template information for a StackSet, or a running or deleted stack.
 *
 * For deleted stacks, `GetTemplateSummary` returns the template information for
 * up to 90 days after the stack has been deleted. If the template doesn't exist, a
 * `ValidationError` is returned.
 */
export const getTemplateSummary: API.OperationMethod<
  GetTemplateSummaryInput & RegionInput,
  GetTemplateSummaryOutput,
  GetTemplateSummaryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1697, __c106, 1) as any as S.Schema<GetTemplateSummaryInput>,
  output: __S(1706, __c106, 10) as any as S.Schema<GetTemplateSummaryOutput>,
  errors: [StackSetNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTemplateSummary",
  telemetry: TELEMETRY,
  span: "GetTemplateSummary",
}));

export type GetTypePolicyError =
  | CFNRegistryException
  | TypeNotFoundException
  | TypePolicyNotFoundException
  | CommonErrors;
/**
 * Returns the type policy for a private resource type. The type must be in your current
 * account and Region. A type policy says which accounts can use the type. Those accounts are in
 * your organization. Only the management account can call this action. The account must belong
 * to an organization in Organizations.
 *
 * The type might have no type policy yet. In that case, this action returns a
 * `TypePolicyNotFoundException` error.
 *
 * For more about sharing resource types, see PutTypePolicy.
 */
export const getTypePolicy: API.OperationMethod<
  GetTypePolicyInput & RegionInput,
  GetTypePolicyOutput,
  GetTypePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1728, __c108, 0) as any as S.Schema<GetTypePolicyInput>,
  output: __S(1729, __c108, 1) as any as S.Schema<GetTypePolicyOutput>,
  errors: [CFNRegistryException, TypeNotFoundException, TypePolicyNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTypePolicy",
  telemetry: TELEMETRY,
  span: "GetTypePolicy",
}));

export type ImportStacksToStackSetError =
  | InvalidOperationException
  | LimitExceededException
  | OperationIdAlreadyExistsException
  | OperationInProgressException
  | StackNotFoundException
  | StackSetNotFoundException
  | StaleRequestException
  | CommonErrors;
/**
 * Import existing stacks into a new StackSets. Use the stack import operation to import up
 * to 10 stacks into a new StackSet in the same account as the source stack or in a different
 * administrator account and Region, by specifying the stack ID of the stack you intend to
 * import.
 */
export const importStacksToStackSet: API.OperationMethod<
  ImportStacksToStackSetInput & RegionInput,
  ImportStacksToStackSetOutput,
  ImportStacksToStackSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1745, __c109, 1) as any as S.Schema<ImportStacksToStackSetInput>,
  output: __S(1746, __c109, 2) as any as S.Schema<ImportStacksToStackSetOutput>,
  errors: [
    InvalidOperationException,
    LimitExceededException,
    OperationIdAlreadyExistsException,
    OperationInProgressException,
    StackNotFoundException,
    StackSetNotFoundException,
    StaleRequestException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ImportStacksToStackSet",
  telemetry: TELEMETRY,
  span: "ImportStacksToStackSet",
}));

export type ListChangeSetsError = CommonErrors;
/**
 * Returns the ID and status of each active change set for a stack. For example, CloudFormation
 * lists change sets that are in the `CREATE_IN_PROGRESS` or
 * `CREATE_PENDING` state.
 */
export const listChangeSets: API.PaginatedOperationMethod<
  ListChangeSetsInput & RegionInput,
  ListChangeSetsOutput,
  ListChangeSetsError,
  Credentials | HttpClient.HttpClient,
  ChangeSetSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1760, __c110, 0) as any as S.Schema<ListChangeSetsInput>,
  output: __S(1763, __c110, 3) as any as S.Schema<ListChangeSetsOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListChangeSets",
  pagination: { inputToken: "NextToken", outputToken: "NextToken", items: "Summaries" } as const,
  telemetry: TELEMETRY,
  span: "ListChangeSets",
})) as any;

export type ListExportsError = CommonErrors;
/**
 * Lists all exported output values in the account and Region in which you call this action.
 * Use this action to see the exported output values that you can import into other stacks. To
 * import values, use the Fn::ImportValue function.
 *
 * For more information, see Get exported outputs
 * from a deployed CloudFormation stack.
 */
export const listExports: API.PaginatedOperationMethod<
  ListExportsInput & RegionInput,
  ListExportsOutput,
  ListExportsError,
  Credentials | HttpClient.HttpClient,
  Export
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1776, __c111, 0) as any as S.Schema<ListExportsInput>,
  output: __S(1779, __c111, 3) as any as S.Schema<ListExportsOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListExports",
  pagination: { inputToken: "NextToken", outputToken: "NextToken", items: "Exports" } as const,
  telemetry: TELEMETRY,
  span: "ListExports",
})) as any;

export type ListGeneratedTemplatesError = CommonErrors;
/**
 * Lists your generated templates in this Region.
 */
export const listGeneratedTemplates: API.PaginatedOperationMethod<
  ListGeneratedTemplatesInput & RegionInput,
  ListGeneratedTemplatesOutput,
  ListGeneratedTemplatesError,
  Credentials | HttpClient.HttpClient,
  TemplateSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1792, __c112, 0) as any as S.Schema<ListGeneratedTemplatesInput>,
  output: __S(1795, __c112, 3) as any as S.Schema<ListGeneratedTemplatesOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListGeneratedTemplates",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Summaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGeneratedTemplates",
})) as any;

export type ListHookResultsError = HookResultNotFoundException | CommonErrors;
/**
 * Returns summaries of invoked Hooks. For more information, see View invocation
 * summaries for CloudFormation Hooks in the *CloudFormation Hooks User Guide*.
 *
 * This operation supports the following parameter combinations:
 *
 * - No parameters: Returns all Hook invocation summaries.
 *
 * - `TypeArn` only: Returns summaries for a specific Hook.
 *
 * - `TypeArn` and `Status`: Returns summaries for a specific Hook
 * filtered by status.
 *
 * - `TargetId` and `TargetType`: Returns summaries for a specific
 * Hook invocation target.
 *
 * - `HookCategory` only: Returns summaries for the specified category.
 *
 * - `HookCategory`, `TargetId`, and `TargetType` set to
 * `CHANGE_SET`: Returns summaries for the specified category and change
 * set.
 *
 * A response can contain no results and a `NextToken`. Continue calling with
 * `NextToken` until no token is returned.
 */
export const listHookResults: API.OperationMethod<
  ListHookResultsInput & RegionInput,
  ListHookResultsOutput,
  ListHookResultsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1808, __c113, 0) as any as S.Schema<ListHookResultsInput>,
  output: __S(1811, __c113, 3) as any as S.Schema<ListHookResultsOutput>,
  errors: [HookResultNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListHookResults",
  telemetry: TELEMETRY,
  span: "ListHookResults",
}));

export type ListImportsError = CommonErrors;
/**
 * Lists all stacks that are importing an exported output value. To modify or remove an
 * exported output value, first use this action to see which stacks are using it. To see the
 * exported output values in your account, see ListExports.
 *
 * For more information about importing an exported output value, see the Fn::ImportValue function.
 */
export const listImports: API.PaginatedOperationMethod<
  ListImportsInput & RegionInput,
  ListImportsOutput,
  ListImportsError,
  Credentials | HttpClient.HttpClient,
  StackName
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1824, __c114, 0) as any as S.Schema<ListImportsInput>,
  output: __S(1826, __c114, 2) as any as S.Schema<ListImportsOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListImports",
  pagination: { inputToken: "NextToken", outputToken: "NextToken", items: "Imports" } as const,
  telemetry: TELEMETRY,
  span: "ListImports",
})) as any;

export type ListResourceScanRelatedResourcesError =
  | ResourceScanInProgressException
  | ResourceScanNotFoundException
  | CommonErrors;
/**
 * Lists the related resources for a list of resources from a resource scan. The response
 * indicates whether each returned resource is already managed by CloudFormation.
 */
export const listResourceScanRelatedResources: API.PaginatedOperationMethod<
  ListResourceScanRelatedResourcesInput & RegionInput,
  ListResourceScanRelatedResourcesOutput,
  ListResourceScanRelatedResourcesError,
  Credentials | HttpClient.HttpClient,
  ScannedResource
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1842, __c115, 2) as any as S.Schema<ListResourceScanRelatedResourcesInput>,
  output: __S(1844, __c115, 4) as any as S.Schema<ListResourceScanRelatedResourcesOutput>,
  errors: [ResourceScanInProgressException, ResourceScanNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResourceScanRelatedResources",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "RelatedResources",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResourceScanRelatedResources",
})) as any;

export type ListResourceScanResourcesError =
  | ResourceScanInProgressException
  | ResourceScanNotFoundException
  | CommonErrors;
/**
 * Lists the resources from a resource scan. The results can be filtered by resource
 * identifier, resource type prefix, tag key, and tag value. Only resources that match all
 * specified filters are returned. The response indicates whether each returned resource is
 * already managed by CloudFormation.
 */
export const listResourceScanResources: API.PaginatedOperationMethod<
  ListResourceScanResourcesInput & RegionInput,
  ListResourceScanResourcesOutput,
  ListResourceScanResourcesError,
  Credentials | HttpClient.HttpClient,
  ScannedResource
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1872, __c117, 0) as any as S.Schema<ListResourceScanResourcesInput>,
  output: __S(1874, __c117, 2) as any as S.Schema<ListResourceScanResourcesOutput>,
  errors: [ResourceScanInProgressException, ResourceScanNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResourceScanResources",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Resources",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResourceScanResources",
})) as any;

export type ListResourceScansError = CommonErrors;
/**
 * List the resource scans from newest to oldest. By default it will return up to 10 resource
 * scans.
 */
export const listResourceScans: API.PaginatedOperationMethod<
  ListResourceScansInput & RegionInput,
  ListResourceScansOutput,
  ListResourceScansError,
  Credentials | HttpClient.HttpClient,
  ResourceScanSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1888, __c118, 0) as any as S.Schema<ListResourceScansInput>,
  output: __S(1891, __c118, 3) as any as S.Schema<ListResourceScansOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResourceScans",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ResourceScanSummaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResourceScans",
})) as any;

export type ListStackInstanceResourceDriftsError =
  | OperationNotFoundException
  | StackInstanceNotFoundException
  | StackSetNotFoundException
  | CommonErrors;
/**
 * Returns drift information for resources in a stack instance.
 *
 * `ListStackInstanceResourceDrifts` returns drift information for the most
 * recent drift detection operation. If an operation is in progress, it may only return partial
 * results.
 */
export const listStackInstanceResourceDrifts: API.OperationMethod<
  ListStackInstanceResourceDriftsInput & RegionInput,
  ListStackInstanceResourceDriftsOutput,
  ListStackInstanceResourceDriftsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1904, __c119, 0) as any as S.Schema<ListStackInstanceResourceDriftsInput>,
  output: __S(1907, __c119, 3) as any as S.Schema<ListStackInstanceResourceDriftsOutput>,
  errors: [OperationNotFoundException, StackInstanceNotFoundException, StackSetNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListStackInstanceResourceDrifts",
  telemetry: TELEMETRY,
  span: "ListStackInstanceResourceDrifts",
}));

export type ListStackInstancesError = StackSetNotFoundException | CommonErrors;
/**
 * Returns summary information about stack instances that are associated with the specified
 * StackSet. You can filter for stack instances that are associated with a specific Amazon Web Services account
 * name or Region, or that have a specific status.
 */
export const listStackInstances: API.PaginatedOperationMethod<
  ListStackInstancesInput & RegionInput,
  ListStackInstancesOutput,
  ListStackInstancesError,
  Credentials | HttpClient.HttpClient,
  StackInstanceSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1922, __c120, 2) as any as S.Schema<ListStackInstancesInput>,
  output: __S(1925, __c120, 5) as any as S.Schema<ListStackInstancesOutput>,
  errors: [StackSetNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListStackInstances",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Summaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListStackInstances",
})) as any;

export type ListStackRefactorActionsError = CommonErrors;
/**
 * Lists the stack refactor actions that will be taken after calling the ExecuteStackRefactor action.
 */
export const listStackRefactorActions: API.PaginatedOperationMethod<
  ListStackRefactorActionsInput & RegionInput,
  ListStackRefactorActionsOutput,
  ListStackRefactorActionsError,
  Credentials | HttpClient.HttpClient,
  StackRefactorAction
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1936, __c121, 0) as any as S.Schema<ListStackRefactorActionsInput>,
  output: __S(1941, __c121, 5) as any as S.Schema<ListStackRefactorActionsOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListStackRefactorActions",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "StackRefactorActions",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListStackRefactorActions",
})) as any;

export type ListStackRefactorsError = CommonErrors;
/**
 * Lists all account stack refactor operations and their statuses.
 */
export const listStackRefactors: API.PaginatedOperationMethod<
  ListStackRefactorsInput & RegionInput,
  ListStackRefactorsOutput,
  ListStackRefactorsError,
  Credentials | HttpClient.HttpClient,
  StackRefactorSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1953, __c122, 1) as any as S.Schema<ListStackRefactorsInput>,
  output: __S(1956, __c122, 4) as any as S.Schema<ListStackRefactorsOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListStackRefactors",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "StackRefactorSummaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListStackRefactors",
})) as any;

export type ListStackResourcesError = CommonErrors;
/**
 * Returns descriptions of all resources of the specified stack.
 *
 * For deleted stacks, ListStackResources returns resource information for up to 90 days
 * after the stack has been deleted.
 */
export const listStackResources: API.PaginatedOperationMethod<
  ListStackResourcesInput & RegionInput,
  ListStackResourcesOutput,
  ListStackResourcesError,
  Credentials | HttpClient.HttpClient,
  StackResourceSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1968, __c123, 0) as any as S.Schema<ListStackResourcesInput>,
  output: __S(1972, __c123, 4) as any as S.Schema<ListStackResourcesOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListStackResources",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "StackResourceSummaries",
  } as const,
  telemetry: TELEMETRY,
  span: "ListStackResources",
})) as any;

export type ListStacksError = CommonErrors;
/**
 * Returns the summary information for stacks whose status matches the specified
 * `StackStatusFilter`. Summary information for stacks that have been deleted is
 * kept for 90 days after the stack is deleted. If no `StackStatusFilter` is
 * specified, summary information for all stacks is returned (including existing stacks and
 * stacks that have been deleted).
 */
export const listStacks: API.PaginatedOperationMethod<
  ListStacksInput & RegionInput,
  ListStacksOutput,
  ListStacksError,
  Credentials | HttpClient.HttpClient,
  StackSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1985, __c124, 1) as any as S.Schema<ListStacksInput>,
  output: __S(1989, __c124, 5) as any as S.Schema<ListStacksOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListStacks",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "StackSummaries",
  } as const,
  telemetry: TELEMETRY,
  span: "ListStacks",
})) as any;

export type ListStackSetAutoDeploymentTargetsError = StackSetNotFoundException | CommonErrors;
/**
 * Returns summary information about deployment targets for a StackSet.
 */
export const listStackSetAutoDeploymentTargets: API.OperationMethod<
  ListStackSetAutoDeploymentTargetsInput & RegionInput,
  ListStackSetAutoDeploymentTargetsOutput,
  ListStackSetAutoDeploymentTargetsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<ListStackSetAutoDeploymentTargetsInput>,
  output: __S(3, __c0, 3) as any as S.Schema<ListStackSetAutoDeploymentTargetsOutput>,
  errors: [StackSetNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListStackSetAutoDeploymentTargets",
  telemetry: TELEMETRY,
  span: "ListStackSetAutoDeploymentTargets",
}));

export type ListStackSetOperationResultsError =
  | OperationNotFoundException
  | StackSetNotFoundException
  | CommonErrors;
/**
 * Returns summary information about the results of a StackSet operation.
 *
 * This API provides *eventually consistent* reads meaning it may take
 * some time but will eventually return the most up-to-date data.
 */
export const listStackSetOperationResults: API.PaginatedOperationMethod<
  ListStackSetOperationResultsInput & RegionInput,
  ListStackSetOperationResultsOutput,
  ListStackSetOperationResultsError,
  Credentials | HttpClient.HttpClient,
  StackSetOperationResultSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(18, __c1, 2) as any as S.Schema<ListStackSetOperationResultsInput>,
  output: __S(22, __c1, 6) as any as S.Schema<ListStackSetOperationResultsOutput>,
  errors: [OperationNotFoundException, StackSetNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListStackSetOperationResults",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Summaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListStackSetOperationResults",
})) as any;

export type ListStackSetOperationsError = StackSetNotFoundException | CommonErrors;
/**
 * Returns summary information about operations performed on a StackSet.
 *
 * Reports role provisioning and stack instances deployment progress in `StatusDetails.Stages`. The breakdown for each Amazon Web Services Region is available only from DescribeStackSetOperation.
 *
 * This API provides *eventually consistent* reads meaning it may take
 * some time but will eventually return the most up-to-date data.
 */
export const listStackSetOperations: API.PaginatedOperationMethod<
  ListStackSetOperationsInput & RegionInput,
  ListStackSetOperationsOutput,
  ListStackSetOperationsError,
  Credentials | HttpClient.HttpClient,
  StackSetOperationSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(32, __c2, 0) as any as S.Schema<ListStackSetOperationsInput>,
  output: __S(35, __c2, 3) as any as S.Schema<ListStackSetOperationsOutput>,
  errors: [StackSetNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListStackSetOperations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Summaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListStackSetOperations",
})) as any;

export type ListStackSetsError = CommonErrors;
/**
 * Returns summary information about StackSets that are associated with the user.
 *
 * This API provides *strongly consistent* reads meaning it will always
 * return the most up-to-date data.
 *
 * - [Self-managed permissions] If you set the `CallAs` parameter to
 * `SELF` while signed in to your Amazon Web Services account, `ListStackSets`
 * returns all self-managed StackSets in your Amazon Web Services account.
 *
 * - [Service-managed permissions] If you set the `CallAs` parameter to
 * `SELF` while signed in to the organization's management account,
 * `ListStackSets` returns all StackSets in the management account.
 *
 * - [Service-managed permissions] If you set the `CallAs` parameter to
 * `DELEGATED_ADMIN` while signed in to your member account,
 * `ListStackSets` returns all StackSets with service-managed permissions in the
 * management account.
 */
export const listStackSets: API.PaginatedOperationMethod<
  ListStackSetsInput & RegionInput,
  ListStackSetsOutput,
  ListStackSetsError,
  Credentials | HttpClient.HttpClient,
  StackSetSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(48, __c3, 0) as any as S.Schema<ListStackSetsInput>,
  output: __S(51, __c3, 3) as any as S.Schema<ListStackSetsOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListStackSets",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Summaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListStackSets",
})) as any;

export type ListTypeRegistrationsError = CFNRegistryException | CommonErrors;
/**
 * Returns a list of registration tokens for the specified extension(s).
 */
export const listTypeRegistrations: API.PaginatedOperationMethod<
  ListTypeRegistrationsInput & RegionInput,
  ListTypeRegistrationsOutput,
  ListTypeRegistrationsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(64, __c4, 0) as any as S.Schema<ListTypeRegistrationsInput>,
  output: __S(66, __c4, 2) as any as S.Schema<ListTypeRegistrationsOutput>,
  errors: [CFNRegistryException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTypeRegistrations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTypeRegistrations",
})) as any;

export type ListTypesError = CFNRegistryException | CommonErrors;
/**
 * Returns summary information about all extensions, including your private resource types,
 * modules, and Hooks as well as all public extensions from Amazon Web Services and third-party
 * publishers.
 */
export const listTypes: API.PaginatedOperationMethod<
  ListTypesInput & RegionInput,
  ListTypesOutput,
  ListTypesError,
  Credentials | HttpClient.HttpClient,
  TypeSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(81, __c5, 1) as any as S.Schema<ListTypesInput>,
  output: __S(84, __c5, 4) as any as S.Schema<ListTypesOutput>,
  errors: [CFNRegistryException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTypes",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "TypeSummaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTypes",
})) as any;

export type ListTypeVersionsError = CFNRegistryException | CommonErrors;
/**
 * Returns summary information about the versions of an extension.
 */
export const listTypeVersions: API.PaginatedOperationMethod<
  ListTypeVersionsInput & RegionInput,
  ListTypeVersionsOutput,
  ListTypeVersionsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(96, __c6, 0) as any as S.Schema<ListTypeVersionsInput>,
  output: __S(99, __c6, 3) as any as S.Schema<ListTypeVersionsOutput>,
  errors: [CFNRegistryException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTypeVersions",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTypeVersions",
})) as any;

export type PublishTypeError = CFNRegistryException | TypeNotFoundException | CommonErrors;
/**
 * Publishes the specified extension to the CloudFormation registry as a public extension in this
 * Region. Public extensions are available for use by all CloudFormation users. For more information
 * about publishing extensions, see Publishing extensions to
 * make them available for public use in the
 * *CloudFormation Command Line Interface (CLI) User Guide*.
 *
 * To publish an extension, you must be registered as a publisher with CloudFormation. For more
 * information, see RegisterPublisher.
 */
export const publishType: API.OperationMethod<
  PublishTypeInput & RegionInput,
  PublishTypeOutput,
  PublishTypeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(112, __c7, 0) as any as S.Schema<PublishTypeInput>,
  output: __S(113, __c7, 1) as any as S.Schema<PublishTypeOutput>,
  errors: [CFNRegistryException, TypeNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PublishType",
  telemetry: TELEMETRY,
  span: "PublishType",
}));

export type PutTypePolicyError =
  | CFNRegistryException
  | TypeNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Creates or replaces the type policy for a private resource type. The type must be in your
 * current account and Region. A type policy shares the type with other accounts. Those accounts
 * are in your organization in Organizations. Allowed accounts can use the type in their
 * templates. They refer to it by its type name. They don't need to register or activate
 * it.
 *
 * You must call this action as the organization's management account. That account must own
 * the type. To register the type, use RegisterType. You can share only private
 * resource types (`RESOURCE`). You can't share modules or Hooks. You can't share a
 * type with accounts outside the organization. A type policy works only in the Region where you
 * create it.
 *
 * Each type has no more than one type policy. If a policy already exists,
 * `PutTypePolicy` replaces it.
 *
 * A type policy uses the IAM JSON policy format. It can have 1 to 25 statements. The
 * document can be up to 8,192 characters. A type policy must meet the following requirements:
 *
 * - `Version` must be `2012-10-17`.
 *
 * - `Effect` must be `Allow` or `Deny`. An explicit
 * `Deny` beats any `Allow`.
 *
 * - `Action` must be exactly `cloudformation:DescribeType`.
 *
 * - `Resource` must be the unversioned ARN of the type. Use the ARN in the
 * management account and current Region. For example:
 * `arn:aws:cloudformation:us-east-1:123456789012:type/resource/MyOrg-Storage-Bucket`.
 * Don't add a version ID. Don't add a trailing wildcard such as `/*`.
 *
 * - `Principal` must be `"*"` or an `AWS` principal. An
 * `AWS` principal lists 1 to 50 account IDs or account root ARNs. A
 * `"*"` principal must also include a `Condition`. The condition must
 * use `aws:PrincipalOrgID` or `aws:PrincipalOrgPaths`.
 *
 * - `Condition` supports only a few operators and keys. Use
 * `StringEquals` with `aws:PrincipalOrgID`. Or use
 * `ForAnyValue:StringEquals` or `ForAnyValue:StringLike` with
 * `aws:PrincipalOrgPaths`. Condition values must stay in your own organization.
 * `ForAnyValue:StringEquals` matches an account's full path. To cover an
 * organizational unit (OU), use `ForAnyValue:StringLike`. This also covers its
 * child OUs. Use a path that ends in `/*`.
 *
 * - `NotAction`, `NotResource`, and `NotPrincipal` aren't
 * supported. `Sid` values must be alphanumeric.
 *
 * A shared type has these security notes:
 *
 * - **Credentials in member accounts** - The type's
 * execution role isn't shared. The management account set that role. It did so when it
 * registered the type. In a member account, the type's handlers need Amazon Web Services credentials. They
 * get them from the stack operation's `RoleARN` parameter. The caller sets this
 * service role. Without a `RoleARN`, the handlers get no credentials. CloudFormation
 * doesn't pass the caller's credentials to them. The shared type might call Amazon Web Services services.
 * Then the member account must set a `RoleARN`. That role must grant the
 * permissions the type needs.
 *
 * - **Handler logs** - The management account can set a
 * logging configuration (`LoggingConfig`). It sets this when it registers the
 * type. If it does, CloudFormation sends handler logs to the management account's log group.
 * These logs come from stack operations in member accounts. They can include resource
 * property values. They can also include error messages.
 *
 * - **Name precedence** - Templates refer to types by name. A
 * member account might have its own private type with the same name. A public or Amazon Web Services type
 * might also share the name. In either case, CloudFormation uses that type instead of the shared
 * type. To prevent this, deny `cloudformation:RegisterType` for those accounts.
 * Use IAM policies or service control policies (SCPs).
 *
 * - **Monitoring** - CloudFormation records
 * `PutTypePolicy` and `DeleteTypePolicy` calls as events in CloudTrail. These events appear in the management account. Watch them. They track
 * which accounts can use your types.
 *
 * To view a type policy, use GetTypePolicy. To stop sharing a type, use
 * DeleteTypePolicy.
 *
 * Type policies aren't supported in the Amazon Web Services GovCloud (US) Regions or the Amazon Web Services China Regions.
 */
export const putTypePolicy: API.OperationMethod<
  PutTypePolicyInput & RegionInput,
  PutTypePolicyOutput,
  PutTypePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c8, 0) as any as S.Schema<PutTypePolicyInput>,
  output: __S(129, __c8, 1) as any as S.Schema<PutTypePolicyOutput>,
  errors: [CFNRegistryException, TypeNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutTypePolicy",
  telemetry: TELEMETRY,
  span: "PutTypePolicy",
}));

export type RecordHandlerProgressError =
  | InvalidStateTransitionException
  | OperationStatusCheckFailedException
  | CommonErrors;
/**
 * Reports progress of a resource handler to CloudFormation.
 *
 * Reserved for use by the CloudFormation
 * CLI. Don't use this API in your code.
 */
export const recordHandlerProgress: API.OperationMethod<
  RecordHandlerProgressInput & RegionInput,
  RecordHandlerProgressOutput,
  RecordHandlerProgressError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(144, __c9, 0) as any as S.Schema<RecordHandlerProgressInput>,
  output: __S(145, __c9, 1) as any as S.Schema<RecordHandlerProgressOutput>,
  errors: [InvalidStateTransitionException, OperationStatusCheckFailedException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RecordHandlerProgress",
  telemetry: TELEMETRY,
  span: "RecordHandlerProgress",
}));

export type RegisterPublisherError = CFNRegistryException | CommonErrors;
/**
 * Registers your account as a publisher of public extensions in the CloudFormation registry.
 * Public extensions are available for use by all CloudFormation users. This publisher ID applies to
 * your account in all Amazon Web Services Regions.
 *
 * For information about requirements for registering as a public extension publisher, see
 * Prerequisite: Registering your account to publish CloudFormation extensions in the
 * *CloudFormation Command Line Interface (CLI) User Guide*.
 */
export const registerPublisher: API.OperationMethod<
  RegisterPublisherInput & RegionInput,
  RegisterPublisherOutput,
  RegisterPublisherError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c10, 0) as any as S.Schema<RegisterPublisherInput>,
  output: __S(161, __c10, 1) as any as S.Schema<RegisterPublisherOutput>,
  errors: [CFNRegistryException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RegisterPublisher",
  telemetry: TELEMETRY,
  span: "RegisterPublisher",
}));

export type RegisterTypeError = CFNRegistryException | CommonErrors;
/**
 * Registers an extension with the CloudFormation service. Registering an extension makes it
 * available for use in CloudFormation templates in your Amazon Web Services account, and includes:
 *
 * - Validating the extension schema.
 *
 * - Determining which handlers, if any, have been specified for the extension.
 *
 * - Making the extension available for use in your account.
 *
 * For more information about how to develop extensions and ready them for registration, see
 * Creating resource types using the CloudFormation CLI in the
 * *CloudFormation Command Line Interface (CLI) User Guide*.
 *
 * You can have a maximum of 50 resource extension versions registered at a time. This
 * maximum is per account and per Region. Use DeregisterType
 * to deregister specific extension versions if necessary.
 *
 * Once you have initiated a registration request using RegisterType, you
 * can use DescribeTypeRegistration to monitor the progress of the registration
 * request.
 *
 * Once you have registered a private extension in your account and Region, use SetTypeConfiguration to specify configuration properties for the extension. For
 * more information, see Edit configuration
 * data for extensions in your account in the
 * *CloudFormation User Guide*.
 */
export const registerType: API.OperationMethod<
  RegisterTypeInput & RegionInput,
  RegisterTypeOutput,
  RegisterTypeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(176, __c11, 0) as any as S.Schema<RegisterTypeInput>,
  output: __S(177, __c11, 1) as any as S.Schema<RegisterTypeOutput>,
  errors: [CFNRegistryException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RegisterType",
  telemetry: TELEMETRY,
  span: "RegisterType",
}));

export type RemoveAliasError = CommonErrors;
/**
 * Removes an alias from a stack. After the alias is removed successfully, it can no longer be used to
 * reference the stack in API calls.
 */
export const removeAlias: API.OperationMethod<
  RemoveAliasInput & RegionInput,
  RemoveAliasResponse,
  RemoveAliasError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c12, 0) as any as S.Schema<RemoveAliasInput>,
  output: __S(193, __c12, 1) as any as S.Schema<RemoveAliasResponse>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveAlias",
  telemetry: TELEMETRY,
  span: "RemoveAlias",
}));

export type RollbackStackError = TokenAlreadyExistsException | CommonErrors;
/**
 * When specifying `RollbackStack`, you preserve the state of previously
 * provisioned resources when an operation fails. You can check the status of the stack through
 * the DescribeStacks operation.
 *
 * Rolls back the specified stack to the last known stable state from
 * `CREATE_FAILED` or `UPDATE_FAILED` stack statuses.
 *
 * This operation will delete a stack if it doesn't contain a last known stable state. A last
 * known stable state includes any status in a `*_COMPLETE`. This includes the
 * following stack statuses.
 *
 * - `CREATE_COMPLETE`
 *
 * - `UPDATE_COMPLETE`
 *
 * - `UPDATE_ROLLBACK_COMPLETE`
 *
 * - `IMPORT_COMPLETE`
 *
 * - `IMPORT_ROLLBACK_COMPLETE`
 */
export const rollbackStack: API.OperationMethod<
  RollbackStackInput & RegionInput,
  RollbackStackOutput,
  RollbackStackError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(208, __c13, 0) as any as S.Schema<RollbackStackInput>,
  output: __S(209, __c13, 1) as any as S.Schema<RollbackStackOutput>,
  errors: [TokenAlreadyExistsException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RollbackStack",
  telemetry: TELEMETRY,
  span: "RollbackStack",
}));

export type SetAliasError = AlreadyExistsException | LimitExceededException | CommonErrors;
/**
 * Assigns an alias to an existing stack. An alias is an alternative name for a stack that
 * can be used in place of the stack name in any CloudFormation API call that accepts the
 * `StackName` parameter. This enables you to effectively rename a stack without
 * recreating it.
 *
 * After setting an alias, both the original stack name and the alias resolve to the same
 * stack. Setting an alias does not change the stack's ARN, physical resource IDs, or any
 * deployed resources.
 *
 * Each stack can have at most one alias. To change a stack's alias, first remove the
 * existing alias using RemoveAlias, then set a new one.
 */
export const setAlias: API.OperationMethod<
  SetAliasInput & RegionInput,
  SetAliasResponse,
  SetAliasError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c14, 0) as any as S.Schema<SetAliasInput>,
  output: __S(225, __c14, 1) as any as S.Schema<SetAliasResponse>,
  errors: [AlreadyExistsException, LimitExceededException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetAlias",
  telemetry: TELEMETRY,
  span: "SetAlias",
}));

export type SetStackPolicyError = CommonErrors;
/**
 * Sets a stack policy for a specified stack.
 */
export const setStackPolicy: API.OperationMethod<
  SetStackPolicyInput & RegionInput,
  SetStackPolicyResponse,
  SetStackPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(240, __c15, 0) as any as S.Schema<SetStackPolicyInput>,
  output: __S(241, __c15, 1) as any as S.Schema<SetStackPolicyResponse>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetStackPolicy",
  telemetry: TELEMETRY,
  span: "SetStackPolicy",
}));

export type SetTypeConfigurationError = CFNRegistryException | TypeNotFoundException | CommonErrors;
/**
 * Specifies the configuration data for a CloudFormation extension, such as a resource or Hook,
 * in the given account and Region.
 *
 * For more information, see Edit configuration
 * data for extensions in your account in the
 * *CloudFormation User Guide*.
 *
 * To view the current configuration data for an extension, refer to the
 * `ConfigurationSchema` element of DescribeType.
 *
 * It's strongly recommended that you use dynamic references to restrict sensitive
 * configuration definitions, such as third-party credentials. For more information, see Specify values stored in other services using dynamic references in the
 * *CloudFormation User Guide*.
 *
 * For more information about setting the configuration data for resource types, see Defining the account-level configuration of an extension in the
 * *CloudFormation Command Line Interface (CLI) User Guide*. For more information about setting the configuration
 * data for Hooks, see the CloudFormation Hooks User Guide.
 */
export const setTypeConfiguration: API.OperationMethod<
  SetTypeConfigurationInput & RegionInput,
  SetTypeConfigurationOutput,
  SetTypeConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(256, __c16, 0) as any as S.Schema<SetTypeConfigurationInput>,
  output: __S(257, __c16, 1) as any as S.Schema<SetTypeConfigurationOutput>,
  errors: [CFNRegistryException, TypeNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetTypeConfiguration",
  telemetry: TELEMETRY,
  span: "SetTypeConfiguration",
}));

export type SetTypeDefaultVersionError =
  | CFNRegistryException
  | TypeNotFoundException
  | CommonErrors;
/**
 * Specify the default version of an extension. The default version of an extension will be
 * used in CloudFormation operations.
 */
export const setTypeDefaultVersion: API.OperationMethod<
  SetTypeDefaultVersionInput & RegionInput,
  SetTypeDefaultVersionOutput,
  SetTypeDefaultVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(272, __c17, 0) as any as S.Schema<SetTypeDefaultVersionInput>,
  output: __S(273, __c17, 1) as any as S.Schema<SetTypeDefaultVersionOutput>,
  errors: [CFNRegistryException, TypeNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetTypeDefaultVersion",
  telemetry: TELEMETRY,
  span: "SetTypeDefaultVersion",
}));

export type SignalResourceError = CommonErrors;
/**
 * Sends a signal to the specified resource with a success or failure status. You can use the
 * `SignalResource` operation in conjunction with a creation policy or update
 * policy. CloudFormation doesn't proceed with a stack creation or update until resources receive the
 * required number of signals or the timeout period is exceeded. The `SignalResource`
 * operation is useful in cases where you want to send signals from anywhere other than an Amazon EC2
 * instance.
 */
export const signalResource: API.OperationMethod<
  SignalResourceInput & RegionInput,
  SignalResourceResponse,
  SignalResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(288, __c18, 0) as any as S.Schema<SignalResourceInput>,
  output: __S(289, __c18, 1) as any as S.Schema<SignalResourceResponse>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SignalResource",
  telemetry: TELEMETRY,
  span: "SignalResource",
}));

export type StartResourceScanError =
  | ResourceScanInProgressException
  | ResourceScanLimitExceededException
  | CommonErrors;
/**
 * Starts a scan of the resources in this account in this Region. You can the status of a
 * scan using the `ListResourceScans` API action.
 */
export const startResourceScan: API.OperationMethod<
  StartResourceScanInput & RegionInput,
  StartResourceScanOutput,
  StartResourceScanError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(304, __c19, 0) as any as S.Schema<StartResourceScanInput>,
  output: __S(305, __c19, 1) as any as S.Schema<StartResourceScanOutput>,
  errors: [ResourceScanInProgressException, ResourceScanLimitExceededException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartResourceScan",
  telemetry: TELEMETRY,
  span: "StartResourceScan",
}));

export type StopStackSetOperationError =
  | InvalidOperationException
  | OperationNotFoundException
  | StackSetNotFoundException
  | CommonErrors;
/**
 * Stops an in-progress operation on a StackSet and its associated stack instances. StackSets
 * will cancel all the unstarted stack instance deployments and wait for those are in-progress to
 * complete.
 */
export const stopStackSetOperation: API.OperationMethod<
  StopStackSetOperationInput & RegionInput,
  StopStackSetOperationOutput,
  StopStackSetOperationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(320, __c20, 0) as any as S.Schema<StopStackSetOperationInput>,
  output: __S(321, __c20, 1) as any as S.Schema<StopStackSetOperationOutput>,
  errors: [InvalidOperationException, OperationNotFoundException, StackSetNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopStackSetOperation",
  telemetry: TELEMETRY,
  span: "StopStackSetOperation",
}));

export type TestTypeError = CFNRegistryException | TypeNotFoundException | CommonErrors;
/**
 * Tests a registered extension to make sure it meets all necessary requirements for being
 * published in the CloudFormation registry.
 *
 * - For resource types, this includes passing all contracts tests defined for the
 * type.
 *
 * - For modules, this includes determining if the module's model meets all necessary
 * requirements.
 *
 * For more information, see Testing your public extension before publishing in the
 * *CloudFormation Command Line Interface (CLI) User Guide*.
 *
 * If you don't specify a version, CloudFormation uses the default version of the extension in
 * your account and Region for testing.
 *
 * To perform testing, CloudFormation assumes the execution role specified when the type was
 * registered. For more information, see RegisterType.
 *
 * Once you've initiated testing on an extension using `TestType`, you can pass
 * the returned `TypeVersionArn` into DescribeType to
 * monitor the current test status and test status description for the extension.
 *
 * An extension must have a test status of `PASSED` before it can be published.
 * For more information, see Publishing extensions
 * to make them available for public use in the
 * *CloudFormation Command Line Interface (CLI) User Guide*.
 */
export const testType: API.OperationMethod<
  TestTypeInput & RegionInput,
  TestTypeOutput,
  TestTypeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(336, __c21, 0) as any as S.Schema<TestTypeInput>,
  output: __S(337, __c21, 1) as any as S.Schema<TestTypeOutput>,
  errors: [CFNRegistryException, TypeNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TestType",
  telemetry: TELEMETRY,
  span: "TestType",
}));

export type UpdateGeneratedTemplateError =
  | AlreadyExistsException
  | GeneratedTemplateNotFoundException
  | LimitExceededException
  | CommonErrors;
/**
 * Updates a generated template. This can be used to change the name, add and remove
 * resources, refresh resources, and change the `DeletionPolicy` and
 * `UpdateReplacePolicy` settings. You can check the status of the update to the
 * generated template using the `DescribeGeneratedTemplate` API action.
 */
export const updateGeneratedTemplate: API.OperationMethod<
  UpdateGeneratedTemplateInput & RegionInput,
  UpdateGeneratedTemplateOutput,
  UpdateGeneratedTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(353, __c22, 1) as any as S.Schema<UpdateGeneratedTemplateInput>,
  output: __S(354, __c22, 2) as any as S.Schema<UpdateGeneratedTemplateOutput>,
  errors: [AlreadyExistsException, GeneratedTemplateNotFoundException, LimitExceededException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateGeneratedTemplate",
  telemetry: TELEMETRY,
  span: "UpdateGeneratedTemplate",
}));

export type UpdateStackError =
  | InsufficientCapabilitiesException
  | TokenAlreadyExistsException
  | NoUpdateToPerform
  | CommonErrors;
/**
 * Updates a stack as specified in the template. After the call completes successfully, the
 * stack update starts. You can check the status of the stack through the DescribeStacks action.
 *
 * To get a copy of the template for an existing stack, you can use the GetTemplate action.
 *
 * For more information about updating a stack and monitoring the progress of the update, see
 * Managing
 * Amazon Web Services resources as a single unit with CloudFormation stacks in the
 * *CloudFormation User Guide*.
 */
export const updateStack: API.OperationMethod<
  UpdateStackInput & RegionInput,
  UpdateStackOutput,
  UpdateStackError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(368, __c23, 0) as any as S.Schema<UpdateStackInput>,
  output: __S(369, __c23, 1) as any as S.Schema<UpdateStackOutput>,
  errors: [InsufficientCapabilitiesException, TokenAlreadyExistsException, NoUpdateToPerform],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateStack",
  telemetry: TELEMETRY,
  span: "UpdateStack",
}));

export type UpdateStackInstancesError =
  | InvalidOperationException
  | OperationIdAlreadyExistsException
  | OperationInProgressException
  | StackInstanceNotFoundException
  | StackSetNotFoundException
  | StaleRequestException
  | CommonErrors;
/**
 * Updates the parameter values for stack instances for the specified accounts, within the
 * specified Amazon Web Services Regions. A stack instance refers to a stack in a specific account and
 * Region.
 *
 * You can only update stack instances in Amazon Web Services Regions and accounts where they already
 * exist; to create additional stack instances, use CreateStackInstances.
 *
 * During StackSet updates, any parameters overridden for a stack instance aren't updated,
 * but retain their overridden value.
 *
 * You can only update the parameter *values* that are specified in the
 * StackSet. To add or delete a parameter itself, use UpdateStackSet
 * to update the StackSet template. If you add a parameter to a template, before you can override
 * the parameter value specified in the StackSet you must first use UpdateStackSet
 * to update all stack instances with the updated template and parameter value specified in the
 * StackSet. Once a stack instance has been updated with the new parameter, you can then override
 * the parameter value using `UpdateStackInstances`.
 *
 * The maximum number of organizational unit (OUs) supported by a
 * `UpdateStackInstances` operation is 50.
 *
 * If you need more than 50, consider the following options:
 *
 * - *Batch processing:* If you don't want to expose your OU
 * hierarchy, split up the operations into multiple calls with less than 50 OUs
 * each.
 *
 * - *Parent OU strategy:* If you don't mind exposing the OU
 * hierarchy, target a parent OU that contains all desired child OUs.
 */
export const updateStackInstances: API.OperationMethod<
  UpdateStackInstancesInput & RegionInput,
  UpdateStackInstancesOutput,
  UpdateStackInstancesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(384, __c24, 0) as any as S.Schema<UpdateStackInstancesInput>,
  output: __S(385, __c24, 1) as any as S.Schema<UpdateStackInstancesOutput>,
  errors: [
    InvalidOperationException,
    OperationIdAlreadyExistsException,
    OperationInProgressException,
    StackInstanceNotFoundException,
    StackSetNotFoundException,
    StaleRequestException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateStackInstances",
  telemetry: TELEMETRY,
  span: "UpdateStackInstances",
}));

export type UpdateStackSetError =
  | InvalidOperationException
  | OperationIdAlreadyExistsException
  | OperationInProgressException
  | StackInstanceNotFoundException
  | StackSetNotFoundException
  | StaleRequestException
  | CommonErrors;
/**
 * Updates the StackSet and associated stack instances in the specified accounts and
 * Amazon Web Services Regions.
 *
 * Even if the StackSet operation created by updating the StackSet fails (completely or
 * partially, below or above a specified failure tolerance), the StackSet is updated with your
 * changes. Subsequent CreateStackInstances calls on the specified StackSet use
 * the updated StackSet.
 *
 * The maximum number of organizational unit (OUs) supported by a
 * `UpdateStackSet` operation is 50.
 *
 * If you need more than 50, consider the following options:
 *
 * - *Batch processing:* If you don't want to expose your OU
 * hierarchy, split up the operations into multiple calls with less than 50 OUs
 * each.
 *
 * - *Parent OU strategy:* If you don't mind exposing the OU
 * hierarchy, target a parent OU that contains all desired child OUs.
 */
export const updateStackSet: API.OperationMethod<
  UpdateStackSetInput & RegionInput,
  UpdateStackSetOutput,
  UpdateStackSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(400, __c25, 0) as any as S.Schema<UpdateStackSetInput>,
  output: __S(401, __c25, 1) as any as S.Schema<UpdateStackSetOutput>,
  errors: [
    InvalidOperationException,
    OperationIdAlreadyExistsException,
    OperationInProgressException,
    StackInstanceNotFoundException,
    StackSetNotFoundException,
    StaleRequestException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateStackSet",
  telemetry: TELEMETRY,
  span: "UpdateStackSet",
}));

export type UpdateTerminationProtectionError = CommonErrors;
/**
 * Updates termination protection for the specified stack. If a user attempts to delete a
 * stack with termination protection enabled, the operation fails and the stack remains
 * unchanged. For more information, see Protect a CloudFormation
 * stack from being deleted in the *CloudFormation User Guide*.
 *
 * For nested stacks,
 * termination protection is set on the root stack and can't be changed directly on the nested
 * stack.
 */
export const updateTerminationProtection: API.OperationMethod<
  UpdateTerminationProtectionInput & RegionInput,
  UpdateTerminationProtectionOutput,
  UpdateTerminationProtectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c26, 0) as any as S.Schema<UpdateTerminationProtectionInput>,
  output: __S(417, __c26, 1) as any as S.Schema<UpdateTerminationProtectionOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateTerminationProtection",
  telemetry: TELEMETRY,
  span: "UpdateTerminationProtection",
}));

export type ValidateTemplateError = CommonErrors;
/**
 * Validates a specified template. CloudFormation first checks if the template is valid JSON. If
 * it isn't, CloudFormation checks if the template is valid YAML. If both these checks fail,
 * CloudFormation returns a template validation error.
 */
export const validateTemplate: API.OperationMethod<
  ValidateTemplateInput & RegionInput,
  ValidateTemplateOutput,
  ValidateTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(432, __c27, 0) as any as S.Schema<ValidateTemplateInput>,
  output: __S(435, __c27, 3) as any as S.Schema<ValidateTemplateOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ValidateTemplate",
  telemetry: TELEMETRY,
  span: "ValidateTemplate",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackSetName: S.optional(S.String),
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          CallAs: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListStackSetAutoDeploymentTargetsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          OrganizationalUnitId: S.optional(S.String),
          Regions: S.optional(__S(768, __c48, 0)),
        }),
      ).annotate({ identifier: "StackSetAutoDeploymentTargetSummary" });
    case 2:
      return S.Array(__S(1, __c0, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Summaries: S.optional(__S(2, __c0, 2)), NextToken: S.optional(S.String) }).pipe(
          ns,
        ),
      ).annotate({ identifier: "ListStackSetAutoDeploymentTargetsOutput" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), Values: S.optional(S.String) }),
      ).annotate({ identifier: "OperationResultFilter" });
    case 1:
      return S.Array(__S(16, __c1, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          StackSetName: S.optional(S.String),
          OperationId: S.optional(S.String),
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          CallAs: S.optional(S.String),
          Filters: S.optional(__S(17, __c1, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListStackSetOperationResultsInput" });
    case 3:
      return S.suspend(() =>
        S.Struct({ Status: S.optional(S.String), StatusReason: S.optional(S.String) }),
      ).annotate({ identifier: "AccountGateResult" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          Account: S.optional(S.String),
          Region: S.optional(S.String),
          Status: S.optional(S.String),
          StatusReason: S.optional(S.String),
          AccountGateResult: S.optional(__S(19, __c1, 3)),
          OrganizationalUnitId: S.optional(S.String),
        }),
      ).annotate({ identifier: "StackSetOperationResultSummary" });
    case 5:
      return S.Array(__S(20, __c1, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({ Summaries: S.optional(__S(21, __c1, 5)), NextToken: S.optional(S.String) }).pipe(
          ns,
        ),
      ).annotate({ identifier: "ListStackSetOperationResultsOutput" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackSetName: S.optional(S.String),
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          CallAs: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListStackSetOperationsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          OperationId: S.optional(S.String),
          Action: S.optional(S.String),
          Status: S.optional(S.String),
          CreationTimestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          EndTimestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          StatusReason: S.optional(S.String),
          StatusDetails: S.optional(__S(1475, __c92, 3)),
          OperationPreferences: S.optional(__S(816, __c51, 0)),
        }),
      ).annotate({ identifier: "StackSetOperationSummary" });
    case 2:
      return S.Array(__S(33, __c2, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Summaries: S.optional(__S(34, __c2, 2)), NextToken: S.optional(S.String) }).pipe(
          ns,
        ),
      ).annotate({ identifier: "ListStackSetOperationsOutput" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          Status: S.optional(S.String),
          CallAs: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListStackSetsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          StackSetName: S.optional(S.String),
          StackSetId: S.optional(S.String),
          Description: S.optional(S.String),
          Status: S.optional(S.String),
          AutoDeployment: S.optional(__S(881, __c55, 1)),
          PermissionModel: S.optional(S.String),
          DriftStatus: S.optional(S.String),
          LastDriftCheckTimestamp: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
          ManagedExecution: S.optional(__S(882, __c55, 2)),
        }),
      ).annotate({ identifier: "StackSetSummary" });
    case 2:
      return S.Array(__S(49, __c3, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Summaries: S.optional(__S(50, __c3, 2)), NextToken: S.optional(S.String) }).pipe(
          ns,
        ),
      ).annotate({ identifier: "ListStackSetsOutput" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Type: S.optional(S.String),
          TypeName: S.optional(S.String),
          TypeArn: S.optional(S.String),
          RegistrationStatusFilter: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListTypeRegistrationsInput" });
    case 1:
      return S.Array(S.String);
    case 2:
      return S.suspend(() =>
        S.Struct({
          RegistrationTokenList: S.optional(__S(65, __c4, 1)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListTypeRegistrationsOutput" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Category: S.optional(S.String),
          PublisherId: S.optional(S.String),
          TypeNamePrefix: S.optional(S.String),
        }),
      ).annotate({ identifier: "TypeFilters" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Visibility: S.optional(S.String),
          ProvisioningType: S.optional(S.String),
          DeprecatedStatus: S.optional(S.String),
          Type: S.optional(S.String),
          Filters: S.optional(__S(80, __c5, 0)),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListTypesInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          Type: S.optional(S.String),
          TypeName: S.optional(S.String),
          DefaultVersionId: S.optional(S.String),
          TypeArn: S.optional(S.String),
          LastUpdated: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Description: S.optional(S.String),
          PublisherId: S.optional(S.String),
          OriginalTypeName: S.optional(S.String),
          PublicVersionNumber: S.optional(S.String),
          LatestPublicVersion: S.optional(S.String),
          PublisherIdentity: S.optional(S.String),
          PublisherName: S.optional(S.String),
          IsActivated: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "TypeSummary" });
    case 3:
      return S.Array(__S(82, __c5, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          TypeSummaries: S.optional(__S(83, __c5, 3)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListTypesOutput" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Type: S.optional(S.String),
          TypeName: S.optional(S.String),
          Arn: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          DeprecatedStatus: S.optional(S.String),
          PublisherId: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListTypeVersionsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Type: S.optional(S.String),
          TypeName: S.optional(S.String),
          VersionId: S.optional(S.String),
          IsDefaultVersion: S.optional(S.Boolean),
          Arn: S.optional(S.String),
          TimeCreated: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Description: S.optional(S.String),
          PublicVersionNumber: S.optional(S.String),
        }),
      ).annotate({ identifier: "TypeVersionSummary" });
    case 2:
      return S.Array(__S(97, __c6, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          TypeVersionSummaries: S.optional(__S(98, __c6, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListTypeVersionsOutput" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Type: S.optional(S.String),
          Arn: S.optional(S.String),
          TypeName: S.optional(S.String),
          PublicVersionNumber: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "PublishTypeInput" });
    case 1:
      return S.suspend(() => S.Struct({ PublicTypeArn: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "PublishTypeOutput",
      });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Type: S.optional(S.String),
          TypeName: S.optional(S.String),
          PolicyDocument: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "PutTypePolicyInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "PutTypePolicyOutput" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          BearerToken: S.optional(SensitiveString),
          OperationStatus: S.optional(S.String),
          CurrentOperationStatus: S.optional(S.String),
          StatusMessage: S.optional(S.String),
          ErrorCode: S.optional(S.String),
          ResourceModel: S.optional(S.String),
          ClientRequestToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RecordHandlerProgressInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "RecordHandlerProgressOutput",
      });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AcceptTermsAndConditions: S.optional(S.Boolean),
          ConnectionArn: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RegisterPublisherInput" });
    case 1:
      return S.suspend(() => S.Struct({ PublisherId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "RegisterPublisherOutput",
      });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Type: S.optional(S.String),
          TypeName: S.optional(S.String),
          SchemaHandlerPackage: S.optional(S.String),
          LoggingConfig: S.optional(__S(480, __c30, 0)),
          ExecutionRoleArn: S.optional(S.String),
          ClientRequestToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RegisterTypeInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ RegistrationToken: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "RegisterTypeOutput" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AliasName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "RemoveAliasInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "RemoveAliasResponse" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackName: S.optional(S.String),
          RoleARN: S.optional(S.String),
          ClientRequestToken: S.optional(S.String),
          RetainExceptOnCreate: S.optional(S.Boolean),
          DeploymentConfig: S.optional(__S(640, __c40, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RollbackStackInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ StackId: S.optional(S.String), OperationId: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "RollbackStackOutput" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ StackName: S.optional(S.String), AliasName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "SetAliasInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "SetAliasResponse" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackName: S.optional(S.String),
          StackPolicyBody: S.optional(S.String),
          StackPolicyURL: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SetStackPolicyInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "SetStackPolicyResponse",
      });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TypeArn: S.optional(S.String),
          Configuration: S.optional(S.String),
          ConfigurationAlias: S.optional(S.String),
          TypeName: S.optional(S.String),
          Type: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SetTypeConfigurationInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ConfigurationArn: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "SetTypeConfigurationOutput" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Arn: S.optional(S.String),
          Type: S.optional(S.String),
          TypeName: S.optional(S.String),
          VersionId: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SetTypeDefaultVersionInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "SetTypeDefaultVersionOutput",
      });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackName: S.optional(S.String),
          LogicalResourceId: S.optional(S.String),
          UniqueId: S.optional(S.String),
          Status: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SignalResourceInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "SignalResourceResponse",
      });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientRequestToken: S.optional(S.String),
          ScanFilters: S.optional(__S(1186, __c74, 2)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StartResourceScanInput" });
    case 1:
      return S.suspend(() => S.Struct({ ResourceScanId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "StartResourceScanOutput",
      });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackSetName: S.optional(S.String),
          OperationId: S.optional(S.String),
          CallAs: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StopStackSetOperationInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "StopStackSetOperationOutput",
      });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Arn: S.optional(S.String),
          Type: S.optional(S.String),
          TypeName: S.optional(S.String),
          VersionId: S.optional(S.String),
          LogDeliveryBucket: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "TestTypeInput" });
    case 1:
      return S.suspend(() => S.Struct({ TypeVersionArn: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "TestTypeOutput",
      });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          GeneratedTemplateName: S.optional(S.String),
          NewGeneratedTemplateName: S.optional(S.String),
          AddResources: S.optional(__S(705, __c44, 1)),
          RemoveResources: S.optional(__S(352, __c22, 0)),
          RefreshAllResources: S.optional(S.Boolean),
          TemplateConfiguration: S.optional(__S(720, __c45, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateGeneratedTemplateInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({ GeneratedTemplateId: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "UpdateGeneratedTemplateOutput" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackName: S.optional(S.String),
          TemplateBody: S.optional(S.String),
          TemplateURL: S.optional(S.String),
          UsePreviousTemplate: S.optional(S.Boolean),
          StackPolicyDuringUpdateBody: S.optional(S.String),
          StackPolicyDuringUpdateURL: S.optional(S.String),
          Parameters: S.optional(__S(577, __c36, 1)),
          Capabilities: S.optional(__S(608, __c38, 0)),
          ResourceTypes: S.optional(__S(672, __c42, 0)),
          RoleARN: S.optional(S.String),
          RollbackConfiguration: S.optional(__S(658, __c41, 2)),
          StackPolicyBody: S.optional(S.String),
          StackPolicyURL: S.optional(S.String),
          NotificationARNs: S.optional(__S(659, __c41, 3)),
          Tags: S.optional(__S(592, __c37, 0)),
          DisableRollback: S.optional(S.Boolean),
          ClientRequestToken: S.optional(S.String),
          RetainExceptOnCreate: S.optional(S.Boolean),
          DeploymentConfig: S.optional(__S(640, __c40, 0)),
          DisableValidation: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateStackInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ StackId: S.optional(S.String), OperationId: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "UpdateStackOutput" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackSetName: S.optional(S.String),
          Accounts: S.optional(__S(800, __c50, 0)),
          DeploymentTargets: S.optional(__S(801, __c50, 1)),
          Regions: S.optional(__S(768, __c48, 0)),
          ParameterOverrides: S.optional(__S(577, __c36, 1)),
          OperationPreferences: S.optional(__S(816, __c51, 0)),
          OperationId: S.optional(S.String).pipe(T.IdempotencyToken()),
          CallAs: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateStackInstancesInput" });
    case 1:
      return S.suspend(() => S.Struct({ OperationId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "UpdateStackInstancesOutput",
      });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackSetName: S.optional(S.String),
          Description: S.optional(S.String),
          TemplateBody: S.optional(S.String),
          TemplateURL: S.optional(S.String),
          UsePreviousTemplate: S.optional(S.Boolean),
          Parameters: S.optional(__S(577, __c36, 1)),
          Capabilities: S.optional(__S(608, __c38, 0)),
          Tags: S.optional(__S(592, __c37, 0)),
          OperationPreferences: S.optional(__S(816, __c51, 0)),
          AdministrationRoleARN: S.optional(S.String),
          ExecutionRoleName: S.optional(S.String),
          DeploymentTargets: S.optional(__S(801, __c50, 1)),
          PermissionModel: S.optional(S.String),
          AutoDeployment: S.optional(__S(881, __c55, 1)),
          OperationId: S.optional(S.String).pipe(T.IdempotencyToken()),
          Accounts: S.optional(__S(800, __c50, 0)),
          Regions: S.optional(__S(768, __c48, 0)),
          CallAs: S.optional(S.String),
          ManagedExecution: S.optional(__S(882, __c55, 2)),
          ExecutionRoleTemplateBody: S.optional(S.String),
          ExecutionRoleTemplateUrl: S.optional(S.String),
          UseAdminExecutionRole: S.optional(S.Boolean),
          StackSetOutputBucket: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateStackSetInput" });
    case 1:
      return S.suspend(() => S.Struct({ OperationId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "UpdateStackSetOutput",
      });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          EnableTerminationProtection: S.optional(S.Boolean),
          StackName: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateTerminationProtectionInput" });
    case 1:
      return S.suspend(() => S.Struct({ StackId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "UpdateTerminationProtectionOutput",
      });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TemplateBody: S.optional(S.String), TemplateURL: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ValidateTemplateInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ParameterKey: S.optional(S.String),
          DefaultValue: S.optional(S.String),
          NoEcho: S.optional(S.Boolean),
          Description: S.optional(S.String),
        }),
      ).annotate({ identifier: "TemplateParameter" });
    case 2:
      return S.Array(__S(433, __c27, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Parameters: S.optional(__S(434, __c27, 2)),
          Description: S.optional(S.String),
          Capabilities: S.optional(__S(608, __c38, 0)),
          CapabilitiesReason: S.optional(S.String),
          DeclaredTransforms: S.optional(__S(1712, __c107, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "ValidateTemplateOutput" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ActivateOrganizationsAccessInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "ActivateOrganizationsAccessOutput",
      });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Type: S.optional(S.String),
          PublicTypeArn: S.optional(S.String),
          PublisherId: S.optional(S.String),
          TypeName: S.optional(S.String),
          TypeNameAlias: S.optional(S.String),
          AutoUpdate: S.optional(S.Boolean),
          LoggingConfig: S.optional(__S(480, __c30, 0)),
          ExecutionRoleArn: S.optional(S.String),
          VersionBump: S.optional(S.String),
          MajorVersion: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ActivateTypeInput" });
    case 1:
      return S.suspend(() => S.Struct({ Arn: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "ActivateTypeOutput",
      });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ LogRoleArn: S.optional(S.String), LogGroupName: S.optional(S.String) }),
      ).annotate({ identifier: "LoggingConfig" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TypeArn: S.optional(S.String),
          TypeConfigurationAlias: S.optional(S.String),
          TypeConfigurationArn: S.optional(S.String),
          Type: S.optional(S.String),
          TypeName: S.optional(S.String),
        }),
      ).annotate({ identifier: "TypeConfigurationIdentifier" });
    case 1:
      return S.Array(__S(496, __c31, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ TypeConfigurationIdentifiers: S.optional(__S(497, __c31, 1)) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "BatchDescribeTypeConfigurationsInput" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          ErrorCode: S.optional(S.String),
          ErrorMessage: S.optional(S.String),
          TypeConfigurationIdentifier: S.optional(__S(496, __c31, 0)),
        }),
      ).annotate({ identifier: "BatchDescribeTypeConfigurationsError" });
    case 4:
      return S.Array(__S(499, __c31, 3));
    case 5:
      return S.Array(__S(496, __c31, 0));
    case 6:
      return S.suspend(() =>
        S.Struct({
          Arn: S.optional(S.String),
          Alias: S.optional(S.String),
          Configuration: S.optional(S.String),
          LastUpdated: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          TypeArn: S.optional(S.String),
          TypeName: S.optional(S.String),
          IsDefaultConfiguration: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "TypeConfigurationDetails" });
    case 7:
      return S.Array(__S(502, __c31, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          Errors: S.optional(__S(500, __c31, 4)),
          UnprocessedTypeConfigurations: S.optional(__S(501, __c31, 5)),
          TypeConfigurations: S.optional(__S(503, __c31, 7)),
        }).pipe(ns),
      ).annotate({ identifier: "BatchDescribeTypeConfigurationsOutput" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackName: S.optional(S.String),
          ClientRequestToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CancelUpdateStackInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "CancelUpdateStackResponse",
      });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          StackName: S.optional(S.String),
          RoleARN: S.optional(S.String),
          ResourcesToSkip: S.optional(__S(528, __c33, 0)),
          ClientRequestToken: S.optional(S.String),
          ForceRollback: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ContinueUpdateRollbackInput" });
    case 2:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "ContinueUpdateRollbackOutput",
      });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceType: S.optional(S.String),
          LogicalResourceId: S.optional(S.String),
          ResourceIdentifier: S.optional(__S(560, __c35, 0)),
        }),
      ).annotate({ identifier: "ResourceToImport" });
    case 1:
      return S.Array(__S(544, __c34, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          StackName: S.optional(S.String),
          TemplateBody: S.optional(S.String),
          TemplateURL: S.optional(S.String),
          UsePreviousTemplate: S.optional(S.Boolean),
          Parameters: S.optional(__S(577, __c36, 1)),
          Capabilities: S.optional(__S(608, __c38, 0)),
          ResourceTypes: S.optional(__S(672, __c42, 0)),
          RoleARN: S.optional(S.String),
          RollbackConfiguration: S.optional(__S(658, __c41, 2)),
          NotificationARNs: S.optional(__S(659, __c41, 3)),
          Tags: S.optional(__S(592, __c37, 0)),
          ChangeSetName: S.optional(S.String),
          ClientToken: S.optional(S.String),
          Description: S.optional(S.String),
          ChangeSetType: S.optional(S.String),
          ResourcesToImport: S.optional(__S(545, __c34, 1)),
          IncludeNestedStacks: S.optional(S.Boolean),
          OnStackFailure: S.optional(S.String),
          ImportExistingResources: S.optional(S.Boolean),
          DeploymentMode: S.optional(S.String),
          DeploymentConfig: S.optional(__S(640, __c40, 0)),
          DisableValidation: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateChangeSetInput" });
    case 3:
      return S.suspend(() =>
        S.Struct({ Id: S.optional(S.String), StackId: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "CreateChangeSetOutput" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ParameterKey: S.optional(S.String),
          ParameterValue: S.optional(S.String),
          UsePreviousValue: S.optional(S.Boolean),
          ResolvedValue: S.optional(S.String),
        }),
      ).annotate({ identifier: "Parameter" });
    case 1:
      return S.Array(__S(576, __c36, 0));
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(624, __c39, 0));
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Key: S.optional(S.String), Value: S.optional(S.String) }),
      ).annotate({ identifier: "Tag" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Mode: S.optional(S.String), DisableRollback: S.optional(S.Boolean) }),
      ).annotate({ identifier: "DeploymentConfig" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Arn: S.optional(S.String), Type: S.optional(S.String) }),
      ).annotate({ identifier: "RollbackTrigger" });
    case 1:
      return S.Array(__S(656, __c41, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          RollbackTriggers: S.optional(__S(657, __c41, 1)),
          MonitoringTimeInMinutes: S.optional(S.Number),
        }),
      ).annotate({ identifier: "RollbackConfiguration" });
    case 3:
      return S.Array(S.String);
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Resources: S.optional(__S(705, __c44, 1)),
          GeneratedTemplateName: S.optional(S.String),
          StackName: S.optional(S.String),
          TemplateConfiguration: S.optional(__S(720, __c45, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateGeneratedTemplateInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ GeneratedTemplateId: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "CreateGeneratedTemplateOutput" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceType: S.optional(S.String),
          LogicalResourceId: S.optional(S.String),
          ResourceIdentifier: S.optional(__S(560, __c35, 0)),
        }),
      ).annotate({ identifier: "ResourceDefinition" });
    case 1:
      return S.Array(__S(704, __c44, 0));
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DeletionPolicy: S.optional(S.String),
          UpdateReplacePolicy: S.optional(S.String),
        }),
      ).annotate({ identifier: "TemplateConfiguration" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackName: S.optional(S.String),
          TemplateBody: S.optional(S.String),
          TemplateURL: S.optional(S.String),
          Parameters: S.optional(__S(577, __c36, 1)),
          DisableRollback: S.optional(S.Boolean),
          RollbackConfiguration: S.optional(__S(658, __c41, 2)),
          TimeoutInMinutes: S.optional(S.Number),
          NotificationARNs: S.optional(__S(659, __c41, 3)),
          Capabilities: S.optional(__S(608, __c38, 0)),
          ResourceTypes: S.optional(__S(672, __c42, 0)),
          RoleARN: S.optional(S.String),
          OnFailure: S.optional(S.String),
          StackPolicyBody: S.optional(S.String),
          StackPolicyURL: S.optional(S.String),
          Tags: S.optional(__S(592, __c37, 0)),
          ClientRequestToken: S.optional(S.String),
          EnableTerminationProtection: S.optional(S.Boolean),
          RetainExceptOnCreate: S.optional(S.Boolean),
          DeploymentConfig: S.optional(__S(640, __c40, 0)),
          DisableValidation: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateStackInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ StackId: S.optional(S.String), OperationId: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "CreateStackOutput" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackSetName: S.optional(S.String),
          Accounts: S.optional(__S(800, __c50, 0)),
          DeploymentTargets: S.optional(__S(801, __c50, 1)),
          Regions: S.optional(__S(768, __c48, 0)),
          ParameterOverrides: S.optional(__S(577, __c36, 1)),
          OperationPreferences: S.optional(__S(816, __c51, 0)),
          OperationId: S.optional(S.String).pipe(T.IdempotencyToken()),
          CallAs: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateStackInstancesInput" });
    case 1:
      return S.suspend(() => S.Struct({ OperationId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "CreateStackInstancesOutput",
      });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          Accounts: S.optional(__S(800, __c50, 0)),
          AccountsUrl: S.optional(S.String),
          OrganizationalUnitIds: S.optional(__S(784, __c49, 0)),
          AccountFilterType: S.optional(S.String),
        }),
      ).annotate({ identifier: "DeploymentTargets" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RegionConcurrencyType: S.optional(S.String),
          RegionOrder: S.optional(__S(768, __c48, 0)),
          FailureToleranceCount: S.optional(S.Number),
          FailureTolerancePercentage: S.optional(S.Number),
          MaxConcurrentCount: S.optional(S.Number),
          MaxConcurrentPercentage: S.optional(S.Number),
          ConcurrencyMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "StackSetOperationPreferences" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(849, __c53, 1));
    case 1:
      return S.suspend(() =>
        S.Struct({
          StackName: S.optional(S.String),
          TemplateBody: S.optional(S.String),
          TemplateURL: S.optional(S.String),
        }),
      ).annotate({ identifier: "StackDefinition" });
    case 2:
      return S.Array(__S(833, __c52, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Description: S.optional(S.String),
          EnableStackCreation: S.optional(S.Boolean),
          ResourceMappings: S.optional(__S(832, __c52, 0)),
          StackDefinitions: S.optional(__S(834, __c52, 2)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateStackRefactorInput" });
    case 4:
      return S.suspend(() => S.Struct({ StackRefactorId: S.optional(S.String) }).pipe(ns)).annotate(
        { identifier: "CreateStackRefactorOutput" },
      );
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ StackName: S.optional(S.String), LogicalResourceId: S.optional(S.String) }),
      ).annotate({ identifier: "ResourceLocation" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Source: S.optional(__S(848, __c53, 0)),
          Destination: S.optional(__S(848, __c53, 0)),
        }),
      ).annotate({ identifier: "ResourceMapping" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackSetName: S.optional(S.String),
          Description: S.optional(S.String),
          TemplateBody: S.optional(S.String),
          TemplateURL: S.optional(S.String),
          StackId: S.optional(S.String),
          Parameters: S.optional(__S(577, __c36, 1)),
          Capabilities: S.optional(__S(608, __c38, 0)),
          Tags: S.optional(__S(592, __c37, 0)),
          AdministrationRoleARN: S.optional(S.String),
          ExecutionRoleName: S.optional(S.String),
          PermissionModel: S.optional(S.String),
          AutoDeployment: S.optional(__S(881, __c55, 1)),
          CallAs: S.optional(S.String),
          ClientRequestToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          ManagedExecution: S.optional(__S(882, __c55, 2)),
          ExecutionRoleTemplateBody: S.optional(S.String),
          ExecutionRoleTemplateUrl: S.optional(S.String),
          StackSetOutputBucket: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateStackSetInput" });
    case 1:
      return S.suspend(() => S.Struct({ StackSetId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "CreateStackSetOutput",
      });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          Enabled: S.optional(S.Boolean),
          RetainStacksOnAccountRemoval: S.optional(S.Boolean),
          DependsOn: S.optional(__S(880, __c55, 0)),
        }),
      ).annotate({ identifier: "AutoDeployment" });
    case 2:
      return S.suspend(() => S.Struct({ Active: S.optional(S.Boolean) })).annotate({
        identifier: "ManagedExecution",
      });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeactivateOrganizationsAccessInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeactivateOrganizationsAccessOutput",
      });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TypeName: S.optional(S.String),
          Type: S.optional(S.String),
          Arn: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeactivateTypeInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeactivateTypeOutput",
      });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ChangeSetName: S.optional(S.String), StackName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteChangeSetInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteChangeSetOutput",
      });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GeneratedTemplateName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteGeneratedTemplateInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteGeneratedTemplateResponse",
      });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          StackName: S.optional(S.String),
          RetainResources: S.optional(__S(960, __c60, 0)),
          RoleARN: S.optional(S.String),
          ClientRequestToken: S.optional(S.String),
          DeletionMode: S.optional(S.String),
          DeploymentConfig: S.optional(__S(640, __c40, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteStackInput" });
    case 2:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "DeleteStackResponse" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackSetName: S.optional(S.String),
          Accounts: S.optional(__S(800, __c50, 0)),
          DeploymentTargets: S.optional(__S(801, __c50, 1)),
          Regions: S.optional(__S(768, __c48, 0)),
          OperationPreferences: S.optional(__S(816, __c51, 0)),
          RetainStacks: S.optional(S.Boolean),
          OperationId: S.optional(S.String).pipe(T.IdempotencyToken()),
          CallAs: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteStackInstancesInput" });
    case 1:
      return S.suspend(() => S.Struct({ OperationId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "DeleteStackInstancesOutput",
      });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ StackSetName: S.optional(S.String), CallAs: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteStackSetInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteStackSetOutput",
      });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Type: S.optional(S.String), TypeName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteTypePolicyInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteTypePolicyOutput",
      });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Arn: S.optional(S.String),
          Type: S.optional(S.String),
          TypeName: S.optional(S.String),
          VersionId: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeregisterTypeInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeregisterTypeOutput",
      });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeAccountLimitsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), Value: S.optional(S.Number) }),
      ).annotate({ identifier: "AccountLimit" });
    case 2:
      return S.Array(__S(1041, __c65, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          AccountLimits: S.optional(__S(1042, __c65, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeAccountLimitsOutput" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ChangeSetName: S.optional(S.String),
          StackName: S.optional(S.String),
          NextToken: S.optional(S.String),
          IncludePropertyValues: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeChangeSetInput" });
    case 1:
      return S.Array(S.String);
    case 2:
      return S.suspend(() =>
        S.Struct({ Path: S.optional(S.String), Reason: S.optional(S.String) }),
      ).annotate({ identifier: "ResourceDriftIgnoredAttribute" });
    case 3:
      return S.Array(__S(1058, __c66, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          PreviousValue: S.optional(S.String),
          ActualValue: S.optional(S.String),
          DriftDetectionTimestamp: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
        }),
      ).annotate({ identifier: "LiveResourceDrift" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          Attribute: S.optional(S.String),
          Name: S.optional(S.String),
          RequiresRecreation: S.optional(S.String),
          Path: S.optional(S.String),
          BeforeValue: S.optional(S.String),
          AfterValue: S.optional(S.String),
          BeforeValueFrom: S.optional(S.String),
          AfterValueFrom: S.optional(S.String),
          Drift: S.optional(__S(1060, __c66, 4)),
          AttributeChangeType: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResourceTargetDefinition" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          Target: S.optional(__S(1061, __c66, 5)),
          Evaluation: S.optional(S.String),
          ChangeSource: S.optional(S.String),
          CausingEntity: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResourceChangeDetail" });
    case 7:
      return S.Array(__S(1062, __c66, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          PolicyAction: S.optional(S.String),
          Action: S.optional(S.String),
          LogicalResourceId: S.optional(S.String),
          PhysicalResourceId: S.optional(S.String),
          ResourceType: S.optional(S.String),
          Replacement: S.optional(S.String),
          Scope: S.optional(__S(1057, __c66, 1)),
          ResourceDriftStatus: S.optional(S.String),
          ResourceDriftIgnoredAttributes: S.optional(__S(1059, __c66, 3)),
          Details: S.optional(__S(1063, __c66, 7)),
          ChangeSetId: S.optional(S.String),
          ModuleInfo: S.optional(__S(1072, __c67, 0)),
          BeforeContext: S.optional(S.String),
          AfterContext: S.optional(S.String),
          PreviousDeploymentContext: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResourceChange" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          Type: S.optional(S.String),
          HookInvocationCount: S.optional(S.Number),
          ResourceChange: S.optional(__S(1064, __c66, 8)),
        }),
      ).annotate({ identifier: "Change" });
    case 10:
      return S.Array(__S(1065, __c66, 9));
    case 11:
      return S.suspend(() =>
        S.Struct({
          ChangeSetName: S.optional(S.String),
          ChangeSetId: S.optional(S.String),
          StackId: S.optional(S.String),
          StackName: S.optional(S.String),
          Description: S.optional(S.String),
          Parameters: S.optional(__S(577, __c36, 1)),
          CreationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ExecutionStatus: S.optional(S.String),
          Status: S.optional(S.String),
          StatusReason: S.optional(S.String),
          StackDriftStatus: S.optional(S.String),
          NotificationARNs: S.optional(__S(659, __c41, 3)),
          RollbackConfiguration: S.optional(__S(658, __c41, 2)),
          Capabilities: S.optional(__S(608, __c38, 0)),
          Tags: S.optional(__S(592, __c37, 0)),
          Changes: S.optional(__S(1066, __c66, 10)),
          NextToken: S.optional(S.String),
          IncludeNestedStacks: S.optional(S.Boolean),
          ParentChangeSetId: S.optional(S.String),
          RootChangeSetId: S.optional(S.String),
          OnStackFailure: S.optional(S.String),
          ImportExistingResources: S.optional(S.Boolean),
          DeploymentMode: S.optional(S.String),
          DeploymentConfig: S.optional(__S(640, __c40, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeChangeSetOutput" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TypeHierarchy: S.optional(S.String), LogicalIdHierarchy: S.optional(S.String) }),
      ).annotate({ identifier: "ModuleInfo" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ChangeSetName: S.optional(S.String),
          StackName: S.optional(S.String),
          NextToken: S.optional(S.String),
          LogicalResourceId: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeChangeSetHooksInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          LogicalResourceId: S.optional(S.String),
          ResourceType: S.optional(S.String),
          ResourceAction: S.optional(S.String),
        }),
      ).annotate({ identifier: "ChangeSetHookResourceTargetDetails" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          TargetType: S.optional(S.String),
          ResourceTargetDetails: S.optional(__S(1089, __c68, 1)),
        }),
      ).annotate({ identifier: "ChangeSetHookTargetDetails" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          InvocationPoint: S.optional(S.String),
          FailureMode: S.optional(S.String),
          TypeName: S.optional(S.String),
          TypeVersionId: S.optional(S.String),
          TypeConfigurationVersionId: S.optional(S.String),
          TargetDetails: S.optional(__S(1090, __c68, 2)),
        }),
      ).annotate({ identifier: "ChangeSetHook" });
    case 4:
      return S.Array(__S(1091, __c68, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          ChangeSetId: S.optional(S.String),
          ChangeSetName: S.optional(S.String),
          Hooks: S.optional(__S(1092, __c68, 4)),
          Status: S.optional(S.String),
          NextToken: S.optional(S.String),
          StackId: S.optional(S.String),
          StackName: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeChangeSetHooksOutput" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ FailedEvents: S.optional(S.Boolean) })).annotate({
        identifier: "EventFilter",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          StackName: S.optional(S.String),
          ChangeSetName: S.optional(S.String),
          OperationId: S.optional(S.String),
          Filters: S.optional(__S(1104, __c69, 0)),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeEventsInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          EventId: S.optional(S.String),
          StackId: S.optional(S.String),
          OperationId: S.optional(S.String),
          OperationType: S.optional(S.String),
          OperationStatus: S.optional(S.String),
          EventType: S.optional(S.String),
          LogicalResourceId: S.optional(S.String),
          PhysicalResourceId: S.optional(S.String),
          ResourceType: S.optional(S.String),
          Timestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          StartTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          EndTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ResourceStatus: S.optional(S.String),
          ResourceStatusReason: S.optional(S.String),
          ResourceProperties: S.optional(S.String),
          ClientRequestToken: S.optional(S.String),
          HookType: S.optional(S.String),
          HookStatus: S.optional(S.String),
          HookStatusReason: S.optional(S.String),
          HookInvocationPoint: S.optional(S.String),
          HookFailureMode: S.optional(S.String),
          DetailedStatus: S.optional(S.String),
          ValidationFailureMode: S.optional(S.String),
          ValidationName: S.optional(S.String),
          ValidationStatus: S.optional(S.String),
          ValidationStatusReason: S.optional(S.String),
          ValidationPath: S.optional(S.String),
        }),
      ).annotate({ identifier: "OperationEvent" });
    case 3:
      return S.Array(__S(1106, __c69, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          OperationEvents: S.optional(__S(1107, __c69, 3)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeEventsOutput" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GeneratedTemplateName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeGeneratedTemplateInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PropertyPath: S.optional(S.String),
          Required: S.optional(S.Boolean),
          Description: S.optional(S.String),
        }),
      ).annotate({ identifier: "WarningProperty" });
    case 2:
      return S.Array(__S(1121, __c70, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Type: S.optional(S.String), Properties: S.optional(__S(1122, __c70, 2)) }),
      ).annotate({ identifier: "WarningDetail" });
    case 4:
      return S.Array(__S(1123, __c70, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          ResourceType: S.optional(S.String),
          LogicalResourceId: S.optional(S.String),
          ResourceIdentifier: S.optional(__S(560, __c35, 0)),
          ResourceStatus: S.optional(S.String),
          ResourceStatusReason: S.optional(S.String),
          Warnings: S.optional(__S(1124, __c70, 4)),
        }),
      ).annotate({ identifier: "ResourceDetail" });
    case 6:
      return S.Array(__S(1125, __c70, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          ResourcesSucceeded: S.optional(S.Number),
          ResourcesFailed: S.optional(S.Number),
          ResourcesProcessing: S.optional(S.Number),
          ResourcesPending: S.optional(S.Number),
        }),
      ).annotate({ identifier: "TemplateProgress" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          GeneratedTemplateId: S.optional(S.String),
          GeneratedTemplateName: S.optional(S.String),
          Resources: S.optional(__S(1126, __c70, 6)),
          Status: S.optional(S.String),
          StatusReason: S.optional(S.String),
          CreationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          LastUpdatedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Progress: S.optional(__S(1127, __c70, 7)),
          StackId: S.optional(S.String),
          TemplateConfiguration: S.optional(__S(720, __c45, 0)),
          TotalWarnings: S.optional(S.Number),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeGeneratedTemplateOutput" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CallAs: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeOrganizationsAccessInput" });
    case 1:
      return S.suspend(() => S.Struct({ Status: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "DescribeOrganizationsAccessOutput",
      });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PublisherId: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribePublisherInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PublisherId: S.optional(S.String),
          PublisherStatus: S.optional(S.String),
          IdentityProvider: S.optional(S.String),
          PublisherProfile: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribePublisherOutput" });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceScanId: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeResourceScanInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ResourceScanId: S.optional(S.String),
          Status: S.optional(S.String),
          StatusReason: S.optional(S.String),
          StartTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          EndTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          PercentageCompleted: S.optional(S.Number),
          ResourceTypes: S.optional(__S(672, __c42, 0)),
          ResourcesScanned: S.optional(S.Number),
          ResourcesRead: S.optional(S.Number),
          ScanFilters: S.optional(__S(1186, __c74, 2)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeResourceScanOutput" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() => S.Struct({ Types: S.optional(__S(1184, __c74, 0)) })).annotate({
        identifier: "ScanFilter",
      });
    case 2:
      return S.Array(__S(1185, __c74, 1));
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ StackDriftDetectionId: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeStackDriftDetectionStatusInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          StackId: S.optional(S.String),
          StackDriftDetectionId: S.optional(S.String),
          StackDriftStatus: S.optional(S.String),
          DetectionStatus: S.optional(S.String),
          DetectionStatusReason: S.optional(S.String),
          DriftedStackResourceCount: S.optional(S.Number),
          Timestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeStackDriftDetectionStatusOutput" });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ StackName: S.optional(S.String), NextToken: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeStackEventsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          StackId: S.optional(S.String),
          EventId: S.optional(S.String),
          StackName: S.optional(S.String),
          OperationId: S.optional(S.String),
          LogicalResourceId: S.optional(S.String),
          PhysicalResourceId: S.optional(S.String),
          ResourceType: S.optional(S.String),
          Timestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ResourceStatus: S.optional(S.String),
          ResourceStatusReason: S.optional(S.String),
          ResourceProperties: S.optional(S.String),
          ClientRequestToken: S.optional(S.String),
          HookType: S.optional(S.String),
          HookStatus: S.optional(S.String),
          HookStatusReason: S.optional(S.String),
          HookInvocationPoint: S.optional(S.String),
          HookInvocationId: S.optional(S.String),
          HookFailureMode: S.optional(S.String),
          DetailedStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "StackEvent" });
    case 2:
      return S.Array(__S(1217, __c76, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          StackEvents: S.optional(__S(1218, __c76, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeStackEventsOutput" });
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackSetName: S.optional(S.String),
          StackInstanceAccount: S.optional(S.String),
          StackInstanceRegion: S.optional(S.String),
          CallAs: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeStackInstanceInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          StackSetId: S.optional(S.String),
          Region: S.optional(S.String),
          Account: S.optional(S.String),
          StackId: S.optional(S.String),
          ParameterOverrides: S.optional(__S(577, __c36, 1)),
          Status: S.optional(S.String),
          StackInstanceStatus: S.optional(__S(1248, __c78, 0)),
          StatusReason: S.optional(S.String),
          OrganizationalUnitId: S.optional(S.String),
          DriftStatus: S.optional(S.String),
          LastDriftCheckTimestamp: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
          LastOperationId: S.optional(S.String),
        }),
      ).annotate({ identifier: "StackInstance" });
    case 2:
      return S.suspend(() =>
        S.Struct({ StackInstance: S.optional(__S(1233, __c77, 1)) }).pipe(ns),
      ).annotate({ identifier: "DescribeStackInstanceOutput" });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ DetailedStatus: S.optional(S.String) })).annotate({
        identifier: "StackInstanceComprehensiveStatus",
      });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ StackRefactorId: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeStackRefactorInput" });
    case 1:
      return S.Array(S.String);
    case 2:
      return S.suspend(() =>
        S.Struct({
          Description: S.optional(S.String),
          StackRefactorId: S.optional(S.String),
          StackIds: S.optional(__S(1265, __c79, 1)),
          ExecutionStatus: S.optional(S.String),
          ExecutionStatusReason: S.optional(S.String),
          Status: S.optional(S.String),
          StatusReason: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeStackRefactorOutput" });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ StackName: S.optional(S.String), LogicalResourceId: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeStackResourceInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          StackName: S.optional(S.String),
          StackId: S.optional(S.String),
          LogicalResourceId: S.optional(S.String),
          PhysicalResourceId: S.optional(S.String),
          ResourceType: S.optional(S.String),
          LastUpdatedTimestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ResourceStatus: S.optional(S.String),
          ResourceStatusReason: S.optional(S.String),
          Description: S.optional(S.String),
          Metadata: S.optional(S.String),
          DriftInformation: S.optional(__S(1296, __c81, 0)),
          ModuleInfo: S.optional(__S(1072, __c67, 0)),
        }),
      ).annotate({ identifier: "StackResourceDetail" });
    case 2:
      return S.suspend(() =>
        S.Struct({ StackResourceDetail: S.optional(__S(1281, __c80, 1)) }).pipe(ns),
      ).annotate({ identifier: "DescribeStackResourceOutput" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackResourceDriftStatus: S.optional(S.String),
          LastCheckTimestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "StackResourceDriftInformation" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackName: S.optional(S.String),
          StackResourceDriftStatusFilters: S.optional(__S(1360, __c85, 0)),
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeStackResourceDriftsInput" });
    case 1:
      return S.Array(__S(1328, __c83, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          StackResourceDrifts: S.optional(__S(1313, __c82, 1)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeStackResourceDriftsOutput" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackId: S.optional(S.String),
          LogicalResourceId: S.optional(S.String),
          PhysicalResourceId: S.optional(S.String),
          PhysicalResourceIdContext: S.optional(__S(1345, __c84, 1)),
          ResourceType: S.optional(S.String),
          ExpectedProperties: S.optional(S.String),
          ActualProperties: S.optional(S.String),
          PropertyDifferences: S.optional(__S(1347, __c84, 3)),
          StackResourceDriftStatus: S.optional(S.String),
          Timestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ModuleInfo: S.optional(__S(1072, __c67, 0)),
          DriftStatusReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "StackResourceDrift" });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Key: S.optional(S.String), Value: S.optional(S.String) }),
      ).annotate({ identifier: "PhysicalResourceIdContextKeyValuePair" });
    case 1:
      return S.Array(__S(1344, __c84, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          PropertyPath: S.optional(S.String),
          ExpectedValue: S.optional(S.String),
          ActualValue: S.optional(S.String),
          DifferenceType: S.optional(S.String),
        }),
      ).annotate({ identifier: "PropertyDifference" });
    case 3:
      return S.Array(__S(1346, __c84, 2));
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackName: S.optional(S.String),
          LogicalResourceId: S.optional(S.String),
          PhysicalResourceId: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeStackResourcesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          StackName: S.optional(S.String),
          StackId: S.optional(S.String),
          LogicalResourceId: S.optional(S.String),
          PhysicalResourceId: S.optional(S.String),
          ResourceType: S.optional(S.String),
          Timestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ResourceStatus: S.optional(S.String),
          ResourceStatusReason: S.optional(S.String),
          Description: S.optional(S.String),
          DriftInformation: S.optional(__S(1296, __c81, 0)),
          ModuleInfo: S.optional(__S(1072, __c67, 0)),
        }),
      ).annotate({ identifier: "StackResource" });
    case 2:
      return S.Array(__S(1377, __c86, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ StackResources: S.optional(__S(1378, __c86, 2)) }).pipe(ns),
      ).annotate({ identifier: "DescribeStackResourcesOutput" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ StackName: S.optional(S.String), NextToken: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeStacksInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          OutputKey: S.optional(S.String),
          OutputValue: S.optional(S.String),
          Description: S.optional(S.String),
          ExportName: S.optional(S.String),
        }),
      ).annotate({ identifier: "Output" });
    case 2:
      return S.Array(__S(1393, __c87, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          StackDriftStatus: S.optional(S.String),
          LastCheckTimestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "StackDriftInformation" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          StackId: S.optional(S.String),
          StackName: S.optional(S.String),
          ChangeSetId: S.optional(S.String),
          Description: S.optional(S.String),
          Parameters: S.optional(__S(577, __c36, 1)),
          CreationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          DeletionTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          LastUpdatedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          RollbackConfiguration: S.optional(__S(658, __c41, 2)),
          StackStatus: S.optional(S.String),
          StackStatusReason: S.optional(S.String),
          DisableRollback: S.optional(S.Boolean),
          DeploymentConfig: S.optional(__S(640, __c40, 0)),
          NotificationARNs: S.optional(__S(659, __c41, 3)),
          TimeoutInMinutes: S.optional(S.Number),
          Capabilities: S.optional(__S(608, __c38, 0)),
          Outputs: S.optional(__S(1394, __c87, 2)),
          RoleARN: S.optional(S.String),
          Tags: S.optional(__S(592, __c37, 0)),
          EnableTerminationProtection: S.optional(S.Boolean),
          ParentId: S.optional(S.String),
          RootId: S.optional(S.String),
          DriftInformation: S.optional(__S(1395, __c87, 3)),
          RetainExceptOnCreate: S.optional(S.Boolean),
          DeletionMode: S.optional(S.String),
          DetailedStatus: S.optional(S.String),
          LastOperations: S.optional(__S(1409, __c88, 1)),
          AliasName: S.optional(S.String),
        }),
      ).annotate({ identifier: "Stack" });
    case 5:
      return S.Array(__S(1396, __c87, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({ Stacks: S.optional(__S(1397, __c87, 5)), NextToken: S.optional(S.String) }).pipe(
          ns,
        ),
      ).annotate({ identifier: "DescribeStacksOutput" });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ OperationType: S.optional(S.String), OperationId: S.optional(S.String) }),
      ).annotate({ identifier: "OperationEntry" });
    case 1:
      return S.Array(__S(1408, __c88, 0));
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ StackSetName: S.optional(S.String), CallAs: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeStackSetInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          StackSetName: S.optional(S.String),
          StackSetId: S.optional(S.String),
          Description: S.optional(S.String),
          Status: S.optional(S.String),
          TemplateBody: S.optional(S.String),
          Parameters: S.optional(__S(577, __c36, 1)),
          Capabilities: S.optional(__S(608, __c38, 0)),
          Tags: S.optional(__S(592, __c37, 0)),
          StackSetARN: S.optional(S.String),
          AdministrationRoleARN: S.optional(S.String),
          ExecutionRoleName: S.optional(S.String),
          StackSetDriftDetectionDetails: S.optional(__S(1440, __c90, 0)),
          AutoDeployment: S.optional(__S(881, __c55, 1)),
          PermissionModel: S.optional(S.String),
          OrganizationalUnitIds: S.optional(__S(784, __c49, 0)),
          ManagedExecution: S.optional(__S(882, __c55, 2)),
          Regions: S.optional(__S(768, __c48, 0)),
          StackSetOutputBucketPath: S.optional(S.String),
        }),
      ).annotate({ identifier: "StackSet" });
    case 2:
      return S.suspend(() =>
        S.Struct({ StackSet: S.optional(__S(1425, __c89, 1)) }).pipe(ns),
      ).annotate({ identifier: "DescribeStackSetOutput" });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DriftStatus: S.optional(S.String),
          DriftDetectionStatus: S.optional(S.String),
          LastDriftCheckTimestamp: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
          TotalStackInstancesCount: S.optional(S.Number),
          DriftedStackInstancesCount: S.optional(S.Number),
          InSyncStackInstancesCount: S.optional(S.Number),
          InProgressStackInstancesCount: S.optional(S.Number),
          FailedStackInstancesCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "StackSetDriftDetectionDetails" });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackSetName: S.optional(S.String),
          OperationId: S.optional(S.String),
          CallAs: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeStackSetOperationInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Status: S.optional(S.String),
          SucceededStackInstancesCount: S.optional(S.Number),
          FailedStackInstancesCount: S.optional(S.Number),
          CompletedStackInstancesCount: S.optional(S.Number),
          PendingStackInstancesCount: S.optional(S.Number),
          CancelledStackInstancesCount: S.optional(S.Number),
          SkippedStackInstancesCount: S.optional(S.Number),
          TotalStackInstancesCount: S.optional(S.Number),
          PercentageCompleted: S.optional(S.Number),
        }),
      ).annotate({ identifier: "RegionalStackInstancesDeployment" });
    case 2:
      return S.suspend(() =>
        S.Struct({ RegionalStackInstancesDeployment: S.optional(__S(1457, __c91, 1)) }),
      ).annotate({ identifier: "RegionalStages" });
    case 3:
      return S.suspend(() => S.Struct({ Stages: S.optional(__S(1458, __c91, 2)) })).annotate({
        identifier: "RegionalStatusDetail",
      });
    case 4:
      return S.Record(S.String, /*@__PURE__*/ __S(1459, __c91, 3).pipe(S.optional));
    case 5:
      return S.suspend(() =>
        S.Struct({
          OperationId: S.optional(S.String),
          StackSetId: S.optional(S.String),
          Action: S.optional(S.String),
          Status: S.optional(S.String),
          OperationPreferences: S.optional(__S(816, __c51, 0)),
          RetainStacks: S.optional(S.Boolean),
          AdministrationRoleARN: S.optional(S.String),
          ExecutionRoleName: S.optional(S.String),
          CreationTimestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          EndTimestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          DeploymentTargets: S.optional(__S(801, __c50, 1)),
          StackSetDriftDetectionDetails: S.optional(__S(1440, __c90, 0)),
          StatusReason: S.optional(S.String),
          StatusDetails: S.optional(__S(1475, __c92, 3)),
          RegionalStatusDetails: S.optional(__S(1460, __c91, 4)),
        }),
      ).annotate({ identifier: "StackSetOperation" });
    case 6:
      return S.suspend(() =>
        S.Struct({ StackSetOperation: S.optional(__S(1461, __c91, 5)) }).pipe(ns),
      ).annotate({ identifier: "DescribeStackSetOperationOutput" });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Status: S.optional(S.String),
          SucceededAccountsCount: S.optional(S.Number),
          FailedAccountsCount: S.optional(S.Number),
          CompletedAccountsCount: S.optional(S.Number),
          PendingAccountsCount: S.optional(S.Number),
          PercentageCompleted: S.optional(S.Number),
        }),
      ).annotate({ identifier: "RoleProvisioning" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Status: S.optional(S.String),
          SucceededStackInstancesCount: S.optional(S.Number),
          FailedStackInstancesCount: S.optional(S.Number),
          CompletedStackInstancesCount: S.optional(S.Number),
          PendingStackInstancesCount: S.optional(S.Number),
          CancelledStackInstancesCount: S.optional(S.Number),
          SkippedStackInstancesCount: S.optional(S.Number),
          PercentageCompleted: S.optional(S.Number),
        }),
      ).annotate({ identifier: "StackInstancesDeployment" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          RoleProvisioning: S.optional(__S(1472, __c92, 0)),
          StackInstancesDeployment: S.optional(__S(1473, __c92, 1)),
        }),
      ).annotate({ identifier: "Stages" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          Stages: S.optional(__S(1474, __c92, 2)),
          TotalAccountsCount: S.optional(S.Number),
          TotalStackInstancesCount: S.optional(S.Number),
          FailedStackInstancesCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "StackSetOperationStatusDetails" });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Type: S.optional(S.String),
          TypeName: S.optional(S.String),
          Arn: S.optional(S.String),
          VersionId: S.optional(S.String),
          PublisherId: S.optional(S.String),
          PublicVersionNumber: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeTypeInput" });
    case 1:
      return S.Array(S.Number);
    case 2:
      return S.suspend(() =>
        S.Struct({
          TypeNameAlias: S.optional(S.String),
          OriginalTypeName: S.optional(S.String),
          PublisherId: S.optional(S.String),
          SupportedMajorVersions: S.optional(__S(1489, __c93, 1)),
        }),
      ).annotate({ identifier: "RequiredActivatedType" });
    case 3:
      return S.Array(__S(1490, __c93, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          Arn: S.optional(S.String),
          Type: S.optional(S.String),
          TypeName: S.optional(S.String),
          DefaultVersionId: S.optional(S.String),
          IsDefaultVersion: S.optional(S.Boolean),
          TypeTestsStatus: S.optional(S.String),
          TypeTestsStatusDescription: S.optional(S.String),
          Description: S.optional(S.String),
          Schema: S.optional(S.String),
          ProvisioningType: S.optional(S.String),
          DeprecatedStatus: S.optional(S.String),
          LoggingConfig: S.optional(__S(480, __c30, 0)),
          RequiredActivatedTypes: S.optional(__S(1491, __c93, 3)),
          ExecutionRoleArn: S.optional(S.String),
          Visibility: S.optional(S.String),
          SourceUrl: S.optional(S.String),
          DocumentationUrl: S.optional(S.String),
          LastUpdated: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          TimeCreated: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ConfigurationSchema: S.optional(S.String),
          PublisherId: S.optional(S.String),
          OriginalTypeName: S.optional(S.String),
          OriginalTypeArn: S.optional(S.String),
          PublicVersionNumber: S.optional(S.String),
          LatestPublicVersion: S.optional(S.String),
          IsActivated: S.optional(S.Boolean),
          AutoUpdate: S.optional(S.Boolean),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeTypeOutput" });
  }
}
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RegistrationToken: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeTypeRegistrationInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ProgressStatus: S.optional(S.String),
          Description: S.optional(S.String),
          TypeArn: S.optional(S.String),
          TypeVersionArn: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeTypeRegistrationOutput" });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackName: S.optional(S.String),
          LogicalResourceIds: S.optional(__S(1536, __c96, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DetectStackDriftInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ StackDriftDetectionId: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "DetectStackDriftOutput" });
  }
}
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ StackName: S.optional(S.String), LogicalResourceId: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DetectStackResourceDriftInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ StackResourceDrift: S.optional(__S(1328, __c83, 0)) }).pipe(ns),
      ).annotate({ identifier: "DetectStackResourceDriftOutput" });
  }
}
function __c98(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackSetName: S.optional(S.String),
          OperationPreferences: S.optional(__S(816, __c51, 0)),
          OperationId: S.optional(S.String).pipe(T.IdempotencyToken()),
          CallAs: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DetectStackSetDriftInput" });
    case 1:
      return S.suspend(() => S.Struct({ OperationId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "DetectStackSetDriftOutput",
      });
  }
}
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TemplateBody: S.optional(S.String),
          TemplateURL: S.optional(S.String),
          Parameters: S.optional(__S(577, __c36, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "EstimateTemplateCostInput" });
    case 1:
      return S.suspend(() => S.Struct({ Url: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "EstimateTemplateCostOutput",
      });
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ChangeSetName: S.optional(S.String),
          StackName: S.optional(S.String),
          ClientRequestToken: S.optional(S.String),
          DisableRollback: S.optional(S.Boolean),
          RetainExceptOnCreate: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ExecuteChangeSetInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "ExecuteChangeSetOutput",
      });
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ StackRefactorId: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ExecuteStackRefactorInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "ExecuteStackRefactorResponse",
      });
  }
}
function __c102(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Format: S.optional(S.String),
          GeneratedTemplateName: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetGeneratedTemplateInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Status: S.optional(S.String), TemplateBody: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "GetGeneratedTemplateOutput" });
  }
}
function __c103(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ HookResultId: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetHookResultInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          TargetType: S.optional(S.String),
          TargetTypeName: S.optional(S.String),
          TargetId: S.optional(S.String),
          Action: S.optional(S.String),
        }),
      ).annotate({ identifier: "HookTarget" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          AnnotationName: S.optional(S.String),
          Status: S.optional(S.String),
          StatusMessage: S.optional(S.String),
          RemediationMessage: S.optional(S.String),
          RemediationLink: S.optional(S.String),
          SeverityLevel: S.optional(S.String),
        }),
      ).annotate({ identifier: "Annotation" });
    case 3:
      return S.Array(__S(1650, __c103, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          HookResultId: S.optional(S.String),
          InvocationPoint: S.optional(S.String),
          FailureMode: S.optional(S.String),
          TypeName: S.optional(S.String),
          OriginalTypeName: S.optional(S.String),
          TypeVersionId: S.optional(S.String),
          TypeConfigurationVersionId: S.optional(S.String),
          TypeArn: S.optional(S.String),
          Status: S.optional(S.String),
          HookStatusReason: S.optional(S.String),
          InvokedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Target: S.optional(__S(1649, __c103, 1)),
          Annotations: S.optional(__S(1651, __c103, 3)),
        }).pipe(ns),
      ).annotate({ identifier: "GetHookResultOutput" });
  }
}
function __c104(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ StackName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetStackPolicyInput" });
    case 1:
      return S.suspend(() => S.Struct({ StackPolicyBody: S.optional(S.String) }).pipe(ns)).annotate(
        { identifier: "GetStackPolicyOutput" },
      );
  }
}
function __c105(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackName: S.optional(S.String),
          ChangeSetName: S.optional(S.String),
          TemplateStage: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetTemplateInput" });
    case 1:
      return S.Array(S.String);
    case 2:
      return S.suspend(() =>
        S.Struct({
          TemplateBody: S.optional(S.String),
          StagesAvailable: S.optional(__S(1681, __c105, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "GetTemplateOutput" });
  }
}
function __c106(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TreatUnrecognizedResourceTypesAsWarnings: S.optional(S.Boolean) }),
      ).annotate({ identifier: "TemplateSummaryConfig" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          TemplateBody: S.optional(S.String),
          TemplateURL: S.optional(S.String),
          StackName: S.optional(S.String),
          StackSetName: S.optional(S.String),
          CallAs: S.optional(S.String),
          TemplateSummaryConfig: S.optional(__S(1696, __c106, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetTemplateSummaryInput" });
    case 2:
      return S.Array(S.String);
    case 3:
      return S.suspend(() =>
        S.Struct({ AllowedValues: S.optional(__S(1698, __c106, 2)) }),
      ).annotate({ identifier: "ParameterConstraints" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          ParameterKey: S.optional(S.String),
          DefaultValue: S.optional(S.String),
          ParameterType: S.optional(S.String),
          NoEcho: S.optional(S.Boolean),
          Description: S.optional(S.String),
          ParameterConstraints: S.optional(__S(1699, __c106, 3)),
        }),
      ).annotate({ identifier: "ParameterDeclaration" });
    case 5:
      return S.Array(__S(1700, __c106, 4));
    case 6:
      return S.Array(S.String);
    case 7:
      return S.suspend(() =>
        S.Struct({
          ResourceType: S.optional(S.String),
          LogicalResourceIds: S.optional(__S(1536, __c96, 0)),
          ResourceIdentifiers: S.optional(__S(1702, __c106, 6)),
        }),
      ).annotate({ identifier: "ResourceIdentifierSummary" });
    case 8:
      return S.Array(__S(1703, __c106, 7));
    case 9:
      return S.suspend(() =>
        S.Struct({ UnrecognizedResourceTypes: S.optional(__S(672, __c42, 0)) }),
      ).annotate({ identifier: "Warnings" });
    case 10:
      return S.suspend(() =>
        S.Struct({
          Parameters: S.optional(__S(1701, __c106, 5)),
          Description: S.optional(S.String),
          Capabilities: S.optional(__S(608, __c38, 0)),
          CapabilitiesReason: S.optional(S.String),
          ResourceTypes: S.optional(__S(672, __c42, 0)),
          Version: S.optional(S.String),
          Metadata: S.optional(S.String),
          DeclaredTransforms: S.optional(__S(1712, __c107, 0)),
          ResourceIdentifierSummaries: S.optional(__S(1704, __c106, 8)),
          Warnings: S.optional(__S(1705, __c106, 9)),
        }).pipe(ns),
      ).annotate({ identifier: "GetTemplateSummaryOutput" });
  }
}
function __c107(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c108(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Type: S.optional(S.String), TypeName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetTypePolicyInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PolicyDocument: S.optional(S.String),
          OrganizationId: S.optional(S.String),
          OwnerAccountId: S.optional(S.String),
          UpdatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }).pipe(ns),
      ).annotate({ identifier: "GetTypePolicyOutput" });
  }
}
function __c109(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          StackSetName: S.optional(S.String),
          StackIds: S.optional(__S(1744, __c109, 0)),
          StackIdsUrl: S.optional(S.String),
          OrganizationalUnitIds: S.optional(__S(784, __c49, 0)),
          OperationPreferences: S.optional(__S(816, __c51, 0)),
          OperationId: S.optional(S.String).pipe(T.IdempotencyToken()),
          CallAs: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ImportStacksToStackSetInput" });
    case 2:
      return S.suspend(() => S.Struct({ OperationId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "ImportStacksToStackSetOutput",
      });
  }
}
function __c110(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ StackName: S.optional(S.String), NextToken: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListChangeSetsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          StackId: S.optional(S.String),
          StackName: S.optional(S.String),
          ChangeSetId: S.optional(S.String),
          ChangeSetName: S.optional(S.String),
          ExecutionStatus: S.optional(S.String),
          Status: S.optional(S.String),
          StatusReason: S.optional(S.String),
          CreationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Description: S.optional(S.String),
          IncludeNestedStacks: S.optional(S.Boolean),
          ParentChangeSetId: S.optional(S.String),
          RootChangeSetId: S.optional(S.String),
          ImportExistingResources: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "ChangeSetSummary" });
    case 2:
      return S.Array(__S(1761, __c110, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Summaries: S.optional(__S(1762, __c110, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListChangeSetsOutput" });
  }
}
function __c111(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListExportsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ExportingStackId: S.optional(S.String),
          Name: S.optional(S.String),
          Value: S.optional(S.String),
        }),
      ).annotate({ identifier: "Export" });
    case 2:
      return S.Array(__S(1777, __c111, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Exports: S.optional(__S(1778, __c111, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListExportsOutput" });
  }
}
function __c112(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), MaxResults: S.optional(S.Number) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListGeneratedTemplatesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          GeneratedTemplateId: S.optional(S.String),
          GeneratedTemplateName: S.optional(S.String),
          Status: S.optional(S.String),
          StatusReason: S.optional(S.String),
          CreationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          LastUpdatedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          NumberOfResources: S.optional(S.Number),
        }),
      ).annotate({ identifier: "TemplateSummary" });
    case 2:
      return S.Array(__S(1793, __c112, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Summaries: S.optional(__S(1794, __c112, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListGeneratedTemplatesOutput" });
  }
}
function __c113(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TargetType: S.optional(S.String),
          TargetId: S.optional(S.String),
          TypeArn: S.optional(S.String),
          Status: S.optional(S.String),
          NextToken: S.optional(S.String),
          HookCategory: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListHookResultsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          HookResultId: S.optional(S.String),
          InvocationPoint: S.optional(S.String),
          FailureMode: S.optional(S.String),
          TypeName: S.optional(S.String),
          TypeVersionId: S.optional(S.String),
          TypeConfigurationVersionId: S.optional(S.String),
          Status: S.optional(S.String),
          HookStatusReason: S.optional(S.String),
          InvokedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          TargetType: S.optional(S.String),
          TargetId: S.optional(S.String),
          TypeArn: S.optional(S.String),
          HookExecutionTarget: S.optional(S.String),
          HookCategory: S.optional(S.String),
        }),
      ).annotate({ identifier: "HookResultSummary" });
    case 2:
      return S.Array(__S(1809, __c113, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          TargetType: S.optional(S.String),
          TargetId: S.optional(S.String),
          HookResults: S.optional(__S(1810, __c113, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListHookResultsOutput" });
  }
}
function __c114(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ExportName: S.optional(S.String), NextToken: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListImportsInput" });
    case 1:
      return S.Array(S.String);
    case 2:
      return S.suspend(() =>
        S.Struct({
          Imports: S.optional(__S(1825, __c114, 1)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListImportsOutput" });
  }
}
function __c115(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceType: S.optional(S.String),
          ResourceIdentifier: S.optional(__S(1856, __c116, 0)),
        }),
      ).annotate({ identifier: "ScannedResourceIdentifier" });
    case 1:
      return S.Array(__S(1840, __c115, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          ResourceScanId: S.optional(S.String),
          Resources: S.optional(__S(1841, __c115, 1)),
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListResourceScanRelatedResourcesInput" });
    case 3:
      return S.Array(__S(1857, __c116, 1));
    case 4:
      return S.suspend(() =>
        S.Struct({
          RelatedResources: S.optional(__S(1843, __c115, 3)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListResourceScanRelatedResourcesOutput" });
  }
}
function __c116(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
    case 1:
      return S.suspend(() =>
        S.Struct({
          ResourceType: S.optional(S.String),
          ResourceIdentifier: S.optional(__S(1856, __c116, 0)),
          ManagedByStack: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "ScannedResource" });
  }
}
function __c117(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceScanId: S.optional(S.String),
          ResourceIdentifier: S.optional(S.String),
          ResourceTypePrefix: S.optional(S.String),
          TagKey: S.optional(S.String),
          TagValue: S.optional(S.String),
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListResourceScanResourcesInput" });
    case 1:
      return S.Array(__S(1857, __c116, 1));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Resources: S.optional(__S(1873, __c117, 1)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListResourceScanResourcesOutput" });
  }
}
function __c118(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          ScanTypeFilter: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListResourceScansInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ResourceScanId: S.optional(S.String),
          Status: S.optional(S.String),
          StatusReason: S.optional(S.String),
          StartTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          EndTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          PercentageCompleted: S.optional(S.Number),
          ScanType: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResourceScanSummary" });
    case 2:
      return S.Array(__S(1889, __c118, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          ResourceScanSummaries: S.optional(__S(1890, __c118, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListResourceScansOutput" });
  }
}
function __c119(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackSetName: S.optional(S.String),
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          StackInstanceResourceDriftStatuses: S.optional(__S(1360, __c85, 0)),
          StackInstanceAccount: S.optional(S.String),
          StackInstanceRegion: S.optional(S.String),
          OperationId: S.optional(S.String),
          CallAs: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListStackInstanceResourceDriftsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          StackId: S.optional(S.String),
          LogicalResourceId: S.optional(S.String),
          PhysicalResourceId: S.optional(S.String),
          PhysicalResourceIdContext: S.optional(__S(1345, __c84, 1)),
          ResourceType: S.optional(S.String),
          PropertyDifferences: S.optional(__S(1347, __c84, 3)),
          StackResourceDriftStatus: S.optional(S.String),
          Timestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "StackInstanceResourceDriftsSummary" });
    case 2:
      return S.Array(__S(1905, __c119, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Summaries: S.optional(__S(1906, __c119, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListStackInstanceResourceDriftsOutput" });
  }
}
function __c120(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), Values: S.optional(S.String) }),
      ).annotate({ identifier: "StackInstanceFilter" });
    case 1:
      return S.Array(__S(1920, __c120, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          StackSetName: S.optional(S.String),
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          Filters: S.optional(__S(1921, __c120, 1)),
          StackInstanceAccount: S.optional(S.String),
          StackInstanceRegion: S.optional(S.String),
          CallAs: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListStackInstancesInput" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          StackSetId: S.optional(S.String),
          Region: S.optional(S.String),
          Account: S.optional(S.String),
          StackId: S.optional(S.String),
          Status: S.optional(S.String),
          StatusReason: S.optional(S.String),
          StackInstanceStatus: S.optional(__S(1248, __c78, 0)),
          OrganizationalUnitId: S.optional(S.String),
          DriftStatus: S.optional(S.String),
          LastDriftCheckTimestamp: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
          LastOperationId: S.optional(S.String),
        }),
      ).annotate({ identifier: "StackInstanceSummary" });
    case 4:
      return S.Array(__S(1923, __c120, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          Summaries: S.optional(__S(1924, __c120, 4)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListStackInstancesOutput" });
  }
}
function __c121(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StackRefactorId: S.optional(S.String),
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListStackRefactorActionsInput" });
    case 1:
      return S.Array(__S(624, __c39, 0));
    case 2:
      return S.Array(S.String);
    case 3:
      return S.suspend(() =>
        S.Struct({
          Action: S.optional(S.String),
          Entity: S.optional(S.String),
          PhysicalResourceId: S.optional(S.String),
          ResourceIdentifier: S.optional(S.String),
          Description: S.optional(S.String),
          Detection: S.optional(S.String),
          DetectionReason: S.optional(S.String),
          TagResources: S.optional(__S(1937, __c121, 1)),
          UntagResources: S.optional(__S(1938, __c121, 2)),
          ResourceMapping: S.optional(__S(849, __c53, 1)),
        }),
      ).annotate({ identifier: "StackRefactorAction" });
    case 4:
      return S.Array(__S(1939, __c121, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          StackRefactorActions: S.optional(__S(1940, __c121, 4)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListStackRefactorActionsOutput" });
  }
}
function __c122(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          ExecutionStatusFilter: S.optional(__S(1952, __c122, 0)),
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListStackRefactorsInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          StackRefactorId: S.optional(S.String),
          Description: S.optional(S.String),
          ExecutionStatus: S.optional(S.String),
          ExecutionStatusReason: S.optional(S.String),
          Status: S.optional(S.String),
          StatusReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "StackRefactorSummary" });
    case 3:
      return S.Array(__S(1954, __c122, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          StackRefactorSummaries: S.optional(__S(1955, __c122, 3)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListStackRefactorsOutput" });
  }
}
function __c123(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ StackName: S.optional(S.String), NextToken: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListStackResourcesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          StackResourceDriftStatus: S.optional(S.String),
          LastCheckTimestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "StackResourceDriftInformationSummary" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          LogicalResourceId: S.optional(S.String),
          PhysicalResourceId: S.optional(S.String),
          ResourceType: S.optional(S.String),
          LastUpdatedTimestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ResourceStatus: S.optional(S.String),
          ResourceStatusReason: S.optional(S.String),
          DriftInformation: S.optional(__S(1969, __c123, 1)),
          ModuleInfo: S.optional(__S(1072, __c67, 0)),
        }),
      ).annotate({ identifier: "StackResourceSummary" });
    case 3:
      return S.Array(__S(1970, __c123, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          StackResourceSummaries: S.optional(__S(1971, __c123, 3)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListStackResourcesOutput" });
  }
}
function __c124(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          StackStatusFilter: S.optional(__S(1984, __c124, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListStacksInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          StackDriftStatus: S.optional(S.String),
          LastCheckTimestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "StackDriftInformationSummary" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          StackId: S.optional(S.String),
          StackName: S.optional(S.String),
          TemplateDescription: S.optional(S.String),
          CreationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          LastUpdatedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          DeletionTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          StackStatus: S.optional(S.String),
          StackStatusReason: S.optional(S.String),
          ParentId: S.optional(S.String),
          RootId: S.optional(S.String),
          DriftInformation: S.optional(__S(1986, __c124, 2)),
          LastOperations: S.optional(__S(1409, __c88, 1)),
          AliasName: S.optional(S.String),
        }),
      ).annotate({ identifier: "StackSummary" });
    case 4:
      return S.Array(__S(1987, __c124, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          StackSummaries: S.optional(__S(1988, __c124, 4)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListStacksOutput" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
