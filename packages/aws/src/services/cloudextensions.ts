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
  sdkId: "CloudExtensions",
  serviceShapeName: "ControlPlane",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "cloudextensions" });
const ver = /*@__PURE__*/ T.ServiceVersion("2026-11-29");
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
              `https://cloudextensions-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return e(
            `https://cloudextensions.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://cloudextensions.{R}.api.aws","properties":{},"headers":{}}',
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
  prefix: "CloudExtensions",
  service: "CloudExtensions",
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
      conflict: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => __S(3, __c0, 3)).annotate({ identifier: "Conflict" }),
      ),
    },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      retryAfterSeconds: /*@__PURE__*/ S.optional(S.Number).pipe(
        /*@__PURE__*/ T.HttpHeader("Retry-After"),
      ),
    },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(500), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      resourceType: /*@__PURE__*/ S.optional(S.String),
      identifier: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withBadRequestError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      resourceType: /*@__PURE__*/ S.optional(S.String),
      resourceId: /*@__PURE__*/ S.optional(S.String),
      serviceCode: /*@__PURE__*/ S.optional(S.String),
      quotaCode: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(402),
  ).pipe(C.withQuotaError) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      retryAfterSeconds: /*@__PURE__*/ S.optional(S.Number).pipe(
        /*@__PURE__*/ T.HttpHeader("Retry-After"),
      ),
    },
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
      errors: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => __S(244, __c15, 4)).annotate({
          identifier: "ValidationErrors",
        }),
      ),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type ClientToken = string;
export type Name = string;
export type Description_256 = string;
export type ClearableRoleArn = string;
export interface RuntimeCredentials {}
export type KeyId = string;
export type SecretLiteral = string | redacted.Redacted<string>;
export type SecretReference = string;
export type SecretKey =
  | { literal: string | redacted.Redacted<string>; reference?: undefined }
  | { literal?: undefined; reference: string };
export interface ExtensionKey {
  accessKeyId?: string | undefined;
  secretKey?: SecretKey | undefined;
}
export type Authentication =
  | { none: boolean; runtimeCredentials?: undefined; extensionKey?: undefined }
  | { none?: undefined; runtimeCredentials: RuntimeCredentials; extensionKey?: undefined }
  | { none?: undefined; runtimeCredentials?: undefined; extensionKey: ExtensionKey };
export interface HttpInterfaceDefaults {
  authentication?: Authentication | undefined;
}
export interface InterfaceDefaults {
  http?: HttpInterfaceDefaults | undefined;
}
export interface ExtensionDefaults {
  executionRole?: string | undefined;
  interfaceDefaults?: InterfaceDefaults | undefined;
}
export type TagKey = string;
export type TagValue = string;
export type TagMap = { [key: string]: string | undefined };
export interface CreateProfileInput {
  clientToken?: string | undefined;
  name: string;
  description?: string | undefined;
  extensionDefaults?: ExtensionDefaults | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type Id = string;
export type ProfileArn = string;
export type IsoTimestamp = Date;
export interface CreateProfileOutput {
  id: string;
  name: string;
  arn: string;
  entryCount: number;
  createdAt: Date;
  updatedAt: Date;
  description?: string | undefined;
  extensionDefaults?: ExtensionDefaults | undefined;
}
export type Identifier = string;
export type ExtensionId = string;
export type InterfaceId = string;
export type BasePath = string;
export interface HttpInterfaceOptions {
  authentication?: Authentication | undefined;
  basePath?: string | undefined;
}
export type InterfaceOptions = { http: HttpInterfaceOptions };
export type InterfaceOptionsMap = { [key: string]: InterfaceOptions | undefined };
export type RoleArn = string;
export type UpdateStrategy = "AUTOMATIC" | "MANUAL" | (string & {});
export type SemanticVersionSelector = string;
export interface VersionPolicy {
  updateStrategy?: UpdateStrategy | undefined;
  versionSelector?: string | undefined;
}
export type Settings = unknown;
export type CapabilityPath = string;
export type CapabilityPathList = string[];
export interface CreateProfileEntryInput {
  profileIdentifier: string;
  clientToken?: string | undefined;
  extensionIdentifier: string;
  name?: string | undefined;
  description?: string | undefined;
  interfaces?: { [key: string]: InterfaceOptions | undefined } | undefined;
  executionRole?: string | undefined;
  versionPolicy?: VersionPolicy | undefined;
  settings?: any | undefined;
  approve?: string[] | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type ProfileEntryArn = string;
export type DisplayName = string;
export type SemanticVersion = string;
export type String_0_255 = string;
export type String_1_255 = string;
export type PathList = string[];
export type AccessModeType = "READ_ONLY" | "READ_WRITE" | (string & {});
export type CreateModeType = "PRIVATE" | "PUBLIC" | (string & {});
export interface FileSystemCapability {
  directory?: string | undefined;
  paths?: string[] | undefined;
  accessMode: AccessModeType;
  createMode?: CreateModeType | undefined;
}
export type String_1_32 = string;
export type String_1_128 = string;
export type OperationList = string[];
export type MapServiceToOperationList = { [key: string]: string[] | undefined };
export interface AwsServiceCapability {
  services: { [key: string]: string[] | undefined };
}
export type String_1_512 = string;
export type ArgList = string[];
export type Integer_1_10 = number;
export interface ExecCapability {
  command: string;
  args?: string[] | undefined;
  timeoutInSeconds?: number | undefined;
}
export type CapabilityDefinition =
  | { filesystem: FileSystemCapability; aws?: undefined; exec?: undefined }
  | { filesystem?: undefined; aws: AwsServiceCapability; exec?: undefined }
  | { filesystem?: undefined; aws?: undefined; exec: ExecCapability };
export type ApprovedCapabilities = { [key: string]: CapabilityDefinition | undefined };
export interface CreateProfileEntryOutput {
  id: string;
  name: string;
  arn: string;
  profileId: string;
  profileName: string;
  extensionId: string;
  extensionDisplayName: string;
  versionPolicy?: VersionPolicy | undefined;
  resolvedVersion?: string | undefined;
  latestVersion?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
  executionRole?: string | undefined;
  description?: string | undefined;
  effectiveSettings?: any | undefined;
  approvedCapabilities?: { [key: string]: CapabilityDefinition | undefined } | undefined;
  inherited?: ExtensionDefaults | undefined;
  interfaces?: { [key: string]: InterfaceOptions | undefined } | undefined;
}
export interface DeleteProfileInput {
  identifier: string;
}
export interface DeleteProfileResponse {}
export interface DeleteProfileEntryInput {
  identifier: string;
  profileIdentifier: string;
}
export interface DeleteProfileEntryResponse {}
export interface GetExtensionInput {
  identifier: string;
  extensionVersion?: string | undefined;
}
export type Arn = string;
export type Url = string;
export type String_12_512 = string;
export type Description_2048 = string;
export type ConfigurationId = string;
export type String_1_256 = string;
export type FormatType = "arn" | "filepath" | (string & {});
export type String_1_16 = string;
export type StringEnumList = string[];
export type NonNegativeInteger = number;
export interface StringSetting {
  default?: string | undefined;
  format?: FormatType | undefined;
  pattern?: string | undefined;
  enum?: string[] | undefined;
  minLength?: number | undefined;
  maxLength?: number | undefined;
}
export interface IntegerSetting {
  default?: number | undefined;
  min?: number | undefined;
  max?: number | undefined;
}
export interface FloatSetting {
  default?: number | undefined;
  min?: number | undefined;
  max?: number | undefined;
}
export interface BooleanSetting {
  default?: boolean | undefined;
}
export interface ArraySetting {
  minLength?: number | undefined;
  maxLength?: number | undefined;
  itemDefinition: SettingDefinition;
}
export interface Capability {
  id: string;
  purpose: string;
  required?: boolean | undefined;
  definition: CapabilityDefinition;
}
export type CapabilityList = Capability[];
export interface GroupSetting {
  settings: Setting[];
  capabilities?: Capability[] | undefined;
}
export type SettingDefinition =
  | {
      string: StringSetting;
      integer?: undefined;
      float?: undefined;
      boolean?: undefined;
      array?: undefined;
      group?: undefined;
    }
  | {
      string?: undefined;
      integer: IntegerSetting;
      float?: undefined;
      boolean?: undefined;
      array?: undefined;
      group?: undefined;
    }
  | {
      string?: undefined;
      integer?: undefined;
      float: FloatSetting;
      boolean?: undefined;
      array?: undefined;
      group?: undefined;
    }
  | {
      string?: undefined;
      integer?: undefined;
      float?: undefined;
      boolean: BooleanSetting;
      array?: undefined;
      group?: undefined;
    }
  | {
      string?: undefined;
      integer?: undefined;
      float?: undefined;
      boolean?: undefined;
      array: ArraySetting;
      group?: undefined;
    }
  | {
      string?: undefined;
      integer?: undefined;
      float?: undefined;
      boolean?: undefined;
      array?: undefined;
      group: GroupSetting;
    };
export interface Setting {
  id: string;
  displayName: string;
  description: string;
  required?: boolean | undefined;
  activeWhen?: string | undefined;
  definition: SettingDefinition;
}
export type SettingList = Setting[];
export interface Interface {
  id: string;
}
export type InterfaceList = Interface[];
export interface ExtensionConfiguration {
  settings?: Setting[] | undefined;
  capabilities?: Capability[] | undefined;
  interfaces?: Interface[] | undefined;
}
export interface GetExtensionOutput {
  id: string;
  displayName: string;
  arn: string;
  version: string;
  overview?: string | undefined;
  documentationLink?: string | undefined;
  releaseNotes?: string | undefined;
  releasedAt: Date;
  description?: string | undefined;
  configuration?: ExtensionConfiguration | undefined;
}
export interface GetProfileInput {
  identifier: string;
}
export interface GetProfileOutput {
  id: string;
  name: string;
  arn: string;
  entryCount: number;
  createdAt: Date;
  updatedAt: Date;
  description?: string | undefined;
  extensionDefaults?: ExtensionDefaults | undefined;
}
export interface GetProfileEntryInput {
  identifier: string;
  profileIdentifier: string;
}
export interface GetProfileEntryOutput {
  id: string;
  name: string;
  arn: string;
  profileId: string;
  profileName: string;
  extensionId: string;
  extensionDisplayName: string;
  versionPolicy?: VersionPolicy | undefined;
  resolvedVersion?: string | undefined;
  latestVersion?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
  executionRole?: string | undefined;
  description?: string | undefined;
  effectiveSettings?: any | undefined;
  approvedCapabilities?: { [key: string]: CapabilityDefinition | undefined } | undefined;
  inherited?: ExtensionDefaults | undefined;
  interfaces?: { [key: string]: InterfaceOptions | undefined } | undefined;
}
export type MaxResults = number;
export type NextToken = string;
export interface ListExtensionsInput {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ExtensionSummary {
  id: string;
  displayName: string;
  arn: string;
  version: string;
  overview?: string | undefined;
  documentationLink?: string | undefined;
  releaseNotes?: string | undefined;
  releasedAt: Date;
}
export type ExtensionSummaries = ExtensionSummary[];
export interface ListExtensionsOutput {
  items: ExtensionSummary[];
  nextToken?: string | undefined;
}
export interface ListExtensionVersionsInput {
  identifier: string;
  versionSelector?: string | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ListExtensionVersionsOutput {
  items: ExtensionSummary[];
  nextToken?: string | undefined;
}
export interface ListProfileEntriesInput {
  profileIdentifier: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ProfileEntrySummary {
  id: string;
  name: string;
  arn: string;
  profileId: string;
  profileName: string;
  extensionId: string;
  extensionDisplayName: string;
  versionPolicy?: VersionPolicy | undefined;
  resolvedVersion?: string | undefined;
  latestVersion?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export type ProfileEntrySummaries = ProfileEntrySummary[];
export interface ListProfileEntriesOutput {
  items: ProfileEntrySummary[];
  nextToken?: string | undefined;
}
export interface ListProfilesInput {
  name?: string | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ProfileSummary {
  id: string;
  name: string;
  arn: string;
  entryCount: number;
  createdAt: Date;
  updatedAt: Date;
}
export type ProfileSummaries = ProfileSummary[];
export interface ListProfilesOutput {
  items: ProfileSummary[];
  nextToken?: string | undefined;
}
export interface ListTagsForResourceInput {
  resourceArn: string;
}
export interface ListTagsForResourceOutput {
  tags?: { [key: string]: string | undefined } | undefined;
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
export type ClearableDescription_256 = string;
export interface UpdateProfileInput {
  identifier: string;
  name?: string | undefined;
  description?: string | undefined;
  extensionDefaults?: ExtensionDefaults | undefined;
}
export interface UpdateProfileOutput {
  id: string;
  name: string;
  arn: string;
  entryCount: number;
  createdAt: Date;
  updatedAt: Date;
  description?: string | undefined;
  extensionDefaults?: ExtensionDefaults | undefined;
}
export interface UpdateProfileEntryInput {
  identifier: string;
  profileIdentifier: string;
  name?: string | undefined;
  description?: string | undefined;
  interfaces?: { [key: string]: InterfaceOptions | undefined } | undefined;
  executionRole?: string | undefined;
  versionPolicy?: VersionPolicy | undefined;
  settings?: any | undefined;
  approve?: string[] | undefined;
}
export interface UpdateProfileEntryOutput {
  id: string;
  name: string;
  arn: string;
  profileId: string;
  profileName: string;
  extensionId: string;
  extensionDisplayName: string;
  versionPolicy?: VersionPolicy | undefined;
  resolvedVersion?: string | undefined;
  latestVersion?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
  executionRole?: string | undefined;
  description?: string | undefined;
  effectiveSettings?: any | undefined;
  approvedCapabilities?: { [key: string]: CapabilityDefinition | undefined } | undefined;
  inherited?: ExtensionDefaults | undefined;
  interfaces?: { [key: string]: InterfaceOptions | undefined } | undefined;
}
export interface DuplicateValueConflict {
  field: string;
  value: string;
  conflictsWith?: string | undefined;
}
export interface ResourceStateConflict {
  state?: string | undefined;
  problem?: string | undefined;
}
export interface DependencyStateConflict {
  dependency?: string | undefined;
  identifier?: string | undefined;
  state?: string | undefined;
  problem?: string | undefined;
}
export type Conflict =
  | {
      duplicateValue: DuplicateValueConflict;
      resourceState?: undefined;
      dependencyState?: undefined;
    }
  | {
      duplicateValue?: undefined;
      resourceState: ResourceStateConflict;
      dependencyState?: undefined;
    }
  | {
      duplicateValue?: undefined;
      resourceState?: undefined;
      dependencyState: DependencyStateConflict;
    };
export type ValidationExceptionReason =
  | "FIELD_VALIDATION_FAILED"
  | "UNKNOWN_OPERATION"
  | "CANNOT_PARSE"
  | (string & {});
export type ConstraintValueSources = string[];
export interface FieldConstraint {
  field?: string | undefined;
  value?: string | undefined;
  constraint?: string | undefined;
  constraintValuesFrom?: string[] | undefined;
}
export interface SemanticError {
  problem: string;
  item?: string | undefined;
  value?: string | undefined;
}
export type ValidationError =
  | { fieldConstraint: FieldConstraint; semanticError?: undefined }
  | { fieldConstraint?: undefined; semanticError: SemanticError };
export type ValidationErrors = ValidationError[];
export type CreateProfileError =
  | ConflictException
  | ServiceQuotaExceededException
  | ValidationException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | CommonErrors;
/**
 * Creates a new profile. The profile name must be unique within the account.
 */
export const createProfile: API.OperationMethod<
  CreateProfileInput & RegionInput,
  CreateProfileOutput,
  CreateProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(256, __c16, 0) as any as S.Schema<CreateProfileInput>,
  output: __S(272, __c17, 0) as any as S.Schema<CreateProfileOutput>,
  errors: [ConflictException, ServiceQuotaExceededException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateProfile",
  telemetry: TELEMETRY,
  span: "CreateProfile",
}));

export type CreateProfileEntryError =
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | CommonErrors;
/**
 * Creates a profile entry that binds an extension to a profile. The extension must exist and the profile must not already have an entry for that extension.
 */
export const createProfileEntry: API.OperationMethod<
  CreateProfileEntryInput & RegionInput,
  CreateProfileEntryOutput,
  CreateProfileEntryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(336, __c21, 0) as any as S.Schema<CreateProfileEntryInput>,
  output: __S(388, __c24, 4) as any as S.Schema<CreateProfileEntryOutput>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateProfileEntry",
  telemetry: TELEMETRY,
  span: "CreateProfileEntry",
}));

export type DeleteProfileError =
  | ConflictException
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a profile and its profile entries.
 */
export const deleteProfile: API.OperationMethod<
  DeleteProfileInput & RegionInput,
  DeleteProfileResponse,
  DeleteProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(400, __c25, 0) as any as S.Schema<DeleteProfileInput>,
  output: __S(320, __c20, 0) as any as S.Schema<DeleteProfileResponse>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteProfile",
  telemetry: TELEMETRY,
  span: "DeleteProfile",
}));

export type DeleteProfileEntryError =
  | ConflictException
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | CommonErrors;
/**
 * Removes a profile entry, unbinding the extension from the profile.
 */
export const deleteProfileEntry: API.OperationMethod<
  DeleteProfileEntryInput & RegionInput,
  DeleteProfileEntryResponse,
  DeleteProfileEntryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(16, __c1, 0) as any as S.Schema<DeleteProfileEntryInput>,
  output: __S(320, __c20, 0) as any as S.Schema<DeleteProfileEntryResponse>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteProfileEntry",
  telemetry: TELEMETRY,
  span: "DeleteProfileEntry",
}));

export type GetExtensionError =
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a released extension by its id. By default returns the latest version; use the version parameter to retrieve a specific release.
 */
export const getExtension: API.OperationMethod<
  GetExtensionInput & RegionInput,
  GetExtensionOutput,
  GetExtensionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c2, 0) as any as S.Schema<GetExtensionInput>,
  output: __S(46, __c2, 14) as any as S.Schema<GetExtensionOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetExtension",
  telemetry: TELEMETRY,
  span: "GetExtension",
}));

export type GetProfileError =
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a profile by its identifier (id or name).
 */
export const getProfile: API.OperationMethod<
  GetProfileInput & RegionInput,
  GetProfileOutput,
  GetProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(48, __c3, 0) as any as S.Schema<GetProfileInput>,
  output: __S(272, __c17, 0) as any as S.Schema<GetProfileOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetProfile",
  telemetry: TELEMETRY,
  span: "GetProfile",
}));

export type GetProfileEntryError =
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a profile entry by its profile identifier and entry identifier.
 */
export const getProfileEntry: API.OperationMethod<
  GetProfileEntryInput & RegionInput,
  GetProfileEntryOutput,
  GetProfileEntryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c4, 0) as any as S.Schema<GetProfileEntryInput>,
  output: __S(388, __c24, 4) as any as S.Schema<GetProfileEntryOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetProfileEntry",
  telemetry: TELEMETRY,
  span: "GetProfileEntry",
}));

export type ListExtensionsError =
  | ValidationException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists released extensions. Returns the latest version of each extension.
 */
export const listExtensions: API.PaginatedOperationMethod<
  ListExtensionsInput & RegionInput,
  ListExtensionsOutput,
  ListExtensionsError,
  Credentials | HttpClient.HttpClient,
  ExtensionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(80, __c5, 0) as any as S.Schema<ListExtensionsInput>,
  output: __S(98, __c6, 2) as any as S.Schema<ListExtensionsOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListExtensions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListExtensions",
})) as any;

export type ListExtensionVersionsError =
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists the released versions of an extension, newest first, optionally filtered by a version selector.
 */
export const listExtensionVersions: API.PaginatedOperationMethod<
  ListExtensionVersionsInput & RegionInput,
  ListExtensionVersionsOutput,
  ListExtensionVersionsError,
  Credentials | HttpClient.HttpClient,
  ExtensionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(112, __c7, 0) as any as S.Schema<ListExtensionVersionsInput>,
  output: __S(98, __c6, 2) as any as S.Schema<ListExtensionVersionsOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListExtensionVersions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListExtensionVersions",
})) as any;

export type ListProfileEntriesError =
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists profile entries for a given profile.
 */
export const listProfileEntries: API.PaginatedOperationMethod<
  ListProfileEntriesInput & RegionInput,
  ListProfileEntriesOutput,
  ListProfileEntriesError,
  Credentials | HttpClient.HttpClient,
  ProfileEntrySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(128, __c8, 0) as any as S.Schema<ListProfileEntriesInput>,
  output: __S(131, __c8, 3) as any as S.Schema<ListProfileEntriesOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListProfileEntries",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListProfileEntries",
})) as any;

export type ListProfilesError =
  | ValidationException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists profiles in the account, optionally filtered by name.
 */
export const listProfiles: API.PaginatedOperationMethod<
  ListProfilesInput & RegionInput,
  ListProfilesOutput,
  ListProfilesError,
  Credentials | HttpClient.HttpClient,
  ProfileSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(144, __c9, 0) as any as S.Schema<ListProfilesInput>,
  output: __S(147, __c9, 3) as any as S.Schema<ListProfilesOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListProfiles",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListProfiles",
})) as any;

export type ListTagsForResourceError =
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists the tags on a profile or profile entry.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceInput & RegionInput,
  ListTagsForResourceOutput,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c10, 0) as any as S.Schema<ListTagsForResourceInput>,
  output: __S(161, __c10, 1) as any as S.Schema<ListTagsForResourceOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type TagResourceError =
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | CommonErrors;
/**
 * Adds tags to a profile or profile entry. A tag whose key the resource already has replaces that tag's value.
 */
export const tagResource: API.OperationMethod<
  TagResourceInput & RegionInput,
  TagResourceOutput,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(176, __c11, 0) as any as S.Schema<TagResourceInput>,
  output: __S(320, __c20, 0) as any as S.Schema<TagResourceOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagResource",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type UntagResourceError =
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | CommonErrors;
/**
 * Removes tags from a profile or profile entry.
 */
export const untagResource: API.OperationMethod<
  UntagResourceInput & RegionInput,
  UntagResourceOutput,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c12, 0) as any as S.Schema<UntagResourceInput>,
  output: __S(320, __c20, 0) as any as S.Schema<UntagResourceOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateProfileError =
  | ConflictException
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | CommonErrors;
/**
 * Updates a profile's mutable properties. Only provided fields are changed; omitted fields remain unchanged.
 */
export const updateProfile: API.OperationMethod<
  UpdateProfileInput & RegionInput,
  UpdateProfileOutput,
  UpdateProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(208, __c13, 0) as any as S.Schema<UpdateProfileInput>,
  output: __S(272, __c17, 0) as any as S.Schema<UpdateProfileOutput>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateProfile",
  telemetry: TELEMETRY,
  span: "UpdateProfile",
}));

export type UpdateProfileEntryError =
  | ConflictException
  | ResourceNotFoundException
  | ValidationException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | CommonErrors;
/**
 * Updates a profile entry's configuration. Only provided fields are changed; omitted fields remain unchanged.
 */
export const updateProfileEntry: API.OperationMethod<
  UpdateProfileEntryInput & RegionInput,
  UpdateProfileEntryOutput,
  UpdateProfileEntryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c14, 0) as any as S.Schema<UpdateProfileEntryInput>,
  output: __S(388, __c24, 4) as any as S.Schema<UpdateProfileEntryOutput>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateProfileEntry",
  telemetry: TELEMETRY,
  span: "UpdateProfileEntry",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ field: S.String, value: S.String, conflictsWith: S.optional(S.String) }),
      ).annotate({ identifier: "DuplicateValueConflict" });
    case 1:
      return S.suspend(() =>
        S.Struct({ state: S.optional(S.String), problem: S.optional(S.String) }),
      ).annotate({ identifier: "ResourceStateConflict" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          dependency: S.optional(S.String),
          identifier: S.optional(S.String),
          state: S.optional(S.String),
          problem: S.optional(S.String),
        }),
      ).annotate({ identifier: "DependencyStateConflict" });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ duplicateValue: __S(0, __c0, 0) }),
        /*@__PURE__*/ S.Struct({ resourceState: __S(1, __c0, 1) }),
        /*@__PURE__*/ S.Struct({ dependencyState: __S(2, __c0, 2) }),
      ]);
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          identifier: S.String.pipe(T.HttpLabel("identifier")),
          profileIdentifier: S.String.pipe(T.HttpLabel("profileIdentifier")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/profiles/{profileIdentifier}/entries/{identifier}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteProfileEntryInput" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          identifier: S.String.pipe(T.HttpLabel("identifier")),
          extensionVersion: S.optional(S.String).pipe(T.HttpQuery("version")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/extensions/{identifier}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetExtensionInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          default: S.optional(S.String),
          format: S.optional(S.String),
          pattern: S.optional(S.String),
          enum: S.optional(__S(240, __c15, 0)),
          minLength: S.optional(S.Number),
          maxLength: S.optional(S.Number),
        }),
      ).annotate({ identifier: "StringSetting" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          default: S.optional(S.Number),
          min: S.optional(S.Number),
          max: S.optional(S.Number),
        }),
      ).annotate({ identifier: "IntegerSetting" });
    case 3:
      return S.suspend(() => S.Struct({ default: S.optional(S.Boolean) })).annotate({
        identifier: "BooleanSetting",
      });
    case 4:
      return S.suspend(() =>
        S.Struct({
          minLength: S.optional(S.Number),
          maxLength: S.optional(S.Number),
          itemDefinition: S.suspend(() => __S(40, __c2, 8)).annotate({
            identifier: "SettingDefinition",
          }),
        }),
      ).annotate({ identifier: "ArraySetting" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          purpose: S.String,
          required: S.optional(S.Boolean),
          definition: __S(356, __c22, 4),
        }),
      ).annotate({ identifier: "Capability" });
    case 6:
      return S.Array(__S(37, __c2, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          settings: S.suspend(() => __S(42, __c2, 10)).annotate({ identifier: "SettingList" }),
          capabilities: S.optional(__S(38, __c2, 6)),
        }),
      ).annotate({ identifier: "GroupSetting" });
    case 8:
      return S.Union([
        /*@__PURE__*/ S.Struct({ string: __S(33, __c2, 1) }),
        /*@__PURE__*/ S.Struct({ integer: __S(34, __c2, 2) }),
        /*@__PURE__*/ S.Struct({ float: __S(34, __c2, 2) }),
        /*@__PURE__*/ S.Struct({ boolean: __S(35, __c2, 3) }),
        /*@__PURE__*/ S.Struct({
          array: /*@__PURE__*/ S.suspend((): S.Schema<ArraySetting> => __S(36, __c2, 4)).annotate({
            identifier: "ArraySetting",
          }),
        }),
        /*@__PURE__*/ S.Struct({
          group: /*@__PURE__*/ S.suspend((): S.Schema<GroupSetting> => __S(39, __c2, 7)).annotate({
            identifier: "GroupSetting",
          }),
        }),
      ]);
    case 9:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          displayName: S.String,
          description: S.String,
          required: S.optional(S.Boolean),
          activeWhen: S.optional(S.String),
          definition: S.suspend(() => __S(40, __c2, 8)).annotate({
            identifier: "SettingDefinition",
          }),
        }),
      ).annotate({ identifier: "Setting" });
    case 10:
      return S.Array(
        /*@__PURE__*/ S.suspend((): S.Schema<Setting> => __S(41, __c2, 9)).annotate({
          identifier: "Setting",
        }),
      );
    case 11:
      return S.suspend(() => S.Struct({ id: S.String })).annotate({ identifier: "Interface" });
    case 12:
      return S.Array(__S(43, __c2, 11));
    case 13:
      return S.suspend(() =>
        S.Struct({
          settings: S.optional(__S(42, __c2, 10)),
          capabilities: S.optional(__S(38, __c2, 6)),
          interfaces: S.optional(__S(44, __c2, 12)),
        }),
      ).annotate({ identifier: "ExtensionConfiguration" });
    case 14:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          displayName: S.String,
          arn: S.String,
          version: S.String,
          overview: S.optional(S.String),
          documentationLink: S.optional(S.String),
          releaseNotes: S.optional(S.String),
          releasedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          description: S.optional(S.String),
          configuration: S.optional(__S(45, __c2, 13)),
        }),
      ).annotate({ identifier: "GetExtensionOutput" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ identifier: S.String.pipe(T.HttpLabel("identifier")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/profiles/{identifier}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetProfileInput" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          identifier: S.String.pipe(T.HttpLabel("identifier")),
          profileIdentifier: S.String.pipe(T.HttpLabel("profileIdentifier")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/profiles/{profileIdentifier}/entries/{identifier}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetProfileEntryInput" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/extensions" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListExtensionsInput" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          displayName: S.String,
          arn: S.String,
          version: S.String,
          overview: S.optional(S.String),
          documentationLink: S.optional(S.String),
          releaseNotes: S.optional(S.String),
          releasedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "ExtensionSummary" });
    case 1:
      return S.Array(__S(96, __c6, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ items: __S(97, __c6, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListExtensionsOutput" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          identifier: S.String.pipe(T.HttpLabel("identifier")),
          versionSelector: S.optional(S.String).pipe(T.HttpQuery("versionSelector")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/extensions/{identifier}/versions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListExtensionVersionsInput" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          profileIdentifier: S.String.pipe(T.HttpLabel("profileIdentifier")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/profiles/{profileIdentifier}/entries" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListProfileEntriesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          name: S.String,
          arn: S.String,
          profileId: S.String,
          profileName: S.String,
          extensionId: S.String,
          extensionDisplayName: S.String,
          versionPolicy: S.optional(__S(368, __c23, 0)),
          resolvedVersion: S.optional(S.String),
          latestVersion: S.optional(S.String),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "ProfileEntrySummary" });
    case 2:
      return S.Array(__S(129, __c8, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(130, __c8, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListProfileEntriesOutput" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String).pipe(T.HttpQuery("name")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/profiles" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListProfilesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          name: S.String,
          arn: S.String,
          entryCount: S.Number,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "ProfileSummary" });
    case 2:
      return S.Array(__S(145, __c9, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(146, __c9, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListProfilesOutput" });
  }
}
function __c10(j: number): any {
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
      ).annotate({ identifier: "ListTagsForResourceInput" });
    case 1:
      return S.suspend(() => S.Struct({ tags: S.optional(__S(304, __c19, 0)) })).annotate({
        identifier: "ListTagsForResourceOutput",
      });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tags: __S(304, __c19, 0),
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
      ).annotate({ identifier: "TagResourceInput" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tagKeys: __S(240, __c15, 0).pipe(T.HttpQuery("tagKeys")),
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
      ).annotate({ identifier: "UntagResourceInput" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          identifier: S.String.pipe(T.HttpLabel("identifier")),
          name: S.optional(S.String),
          description: S.optional(S.String),
          extensionDefaults: S.optional(__S(293, __c18, 5)),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/profiles/{identifier}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateProfileInput" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          identifier: S.String.pipe(T.HttpLabel("identifier")),
          profileIdentifier: S.String.pipe(T.HttpLabel("profileIdentifier")),
          name: S.optional(S.String),
          description: S.optional(S.String),
          interfaces: S.optional(__S(386, __c24, 2)),
          executionRole: S.optional(S.String),
          versionPolicy: S.optional(__S(368, __c23, 0)),
          settings: S.optional(S.Any),
          approve: S.optional(__S(240, __c15, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/profiles/{profileIdentifier}/entries/{identifier}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateProfileEntryInput" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          field: S.optional(S.String),
          value: S.optional(S.String),
          constraint: S.optional(S.String),
          constraintValuesFrom: S.optional(__S(240, __c15, 0)),
        }),
      ).annotate({ identifier: "FieldConstraint" });
    case 2:
      return S.suspend(() =>
        S.Struct({ problem: S.String, item: S.optional(S.String), value: S.optional(S.String) }),
      ).annotate({ identifier: "SemanticError" });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ fieldConstraint: __S(241, __c15, 1) }),
        /*@__PURE__*/ S.Struct({ semanticError: __S(242, __c15, 2) }),
      ]);
    case 4:
      return S.Array(__S(243, __c15, 3));
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          name: S.String,
          description: S.optional(S.String),
          extensionDefaults: S.optional(__S(293, __c18, 5)),
          tags: S.optional(__S(304, __c19, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/profiles" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateProfileInput" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          name: S.String,
          arn: S.String,
          entryCount: S.Number,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          description: S.optional(S.String),
          extensionDefaults: S.optional(__S(293, __c18, 5)),
        }),
      ).annotate({ identifier: "CreateProfileOutput" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ literal: SensitiveString }),
        /*@__PURE__*/ S.Struct({ reference: S.String }),
      ]);
    case 1:
      return S.suspend(() =>
        S.Struct({ accessKeyId: S.optional(S.String), secretKey: S.optional(__S(288, __c18, 0)) }),
      ).annotate({ identifier: "ExtensionKey" });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ none: S.Boolean }),
        /*@__PURE__*/ S.Struct({ runtimeCredentials: __S(320, __c20, 0) }),
        /*@__PURE__*/ S.Struct({ extensionKey: __S(289, __c18, 1) }),
      ]);
    case 3:
      return S.suspend(() => S.Struct({ authentication: S.optional(__S(290, __c18, 2)) })).annotate(
        { identifier: "HttpInterfaceDefaults" },
      );
    case 4:
      return S.suspend(() => S.Struct({ http: S.optional(__S(291, __c18, 3)) })).annotate({
        identifier: "InterfaceDefaults",
      });
    case 5:
      return S.suspend(() =>
        S.Struct({
          executionRole: S.optional(S.String),
          interfaceDefaults: S.optional(__S(292, __c18, 4)),
        }),
      ).annotate({ identifier: "ExtensionDefaults" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "RuntimeCredentials" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          profileIdentifier: S.String.pipe(T.HttpLabel("profileIdentifier")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          extensionIdentifier: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
          interfaces: S.optional(__S(386, __c24, 2)),
          executionRole: S.optional(S.String),
          versionPolicy: S.optional(__S(368, __c23, 0)),
          settings: S.optional(S.Any),
          approve: S.optional(__S(240, __c15, 0)),
          tags: S.optional(__S(304, __c19, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/profiles/{profileIdentifier}/entries" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateProfileEntryInput" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          directory: S.optional(S.String),
          paths: S.optional(__S(240, __c15, 0)),
          accessMode: S.String,
          createMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "FileSystemCapability" });
    case 1:
      return S.Record(S.String, /*@__PURE__*/ __S(240, __c15, 0).pipe(S.optional));
    case 2:
      return S.suspend(() => S.Struct({ services: __S(353, __c22, 1) })).annotate({
        identifier: "AwsServiceCapability",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({
          command: S.String,
          args: S.optional(__S(240, __c15, 0)),
          timeoutInSeconds: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ExecCapability" });
    case 4:
      return S.Union([
        /*@__PURE__*/ S.Struct({ filesystem: __S(352, __c22, 0) }),
        /*@__PURE__*/ S.Struct({ aws: __S(354, __c22, 2) }),
        /*@__PURE__*/ S.Struct({ exec: __S(355, __c22, 3) }),
      ]);
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ updateStrategy: S.optional(S.String), versionSelector: S.optional(S.String) }),
      ).annotate({ identifier: "VersionPolicy" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          authentication: S.optional(__S(290, __c18, 2)),
          basePath: S.optional(S.String),
        }),
      ).annotate({ identifier: "HttpInterfaceOptions" });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ http: __S(384, __c24, 0) })]);
    case 2:
      return S.Record(S.String, /*@__PURE__*/ __S(385, __c24, 1).pipe(S.optional));
    case 3:
      return S.Record(S.String, /*@__PURE__*/ __S(356, __c22, 4).pipe(S.optional));
    case 4:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          name: S.String,
          arn: S.String,
          profileId: S.String,
          profileName: S.String,
          extensionId: S.String,
          extensionDisplayName: S.String,
          versionPolicy: S.optional(__S(368, __c23, 0)),
          resolvedVersion: S.optional(S.String),
          latestVersion: S.optional(S.String),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          executionRole: S.optional(S.String),
          description: S.optional(S.String),
          effectiveSettings: S.optional(S.Any),
          approvedCapabilities: S.optional(__S(387, __c24, 3)),
          inherited: S.optional(__S(293, __c18, 5)),
          interfaces: S.optional(__S(386, __c24, 2)),
        }),
      ).annotate({ identifier: "CreateProfileEntryOutput" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ identifier: S.String.pipe(T.HttpLabel("identifier")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/profiles/{identifier}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteProfileInput" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
