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
const svc = /*@__PURE__*/ T.AwsApiService({ sdkId: "Account", serviceShapeName: "Account" });
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "account" });
const ver = /*@__PURE__*/ T.ServiceVersion("2021-02-01");
const proto = /*@__PURE__*/ T.AwsProtocolsRestJson1();
const rules = /*@__PURE__*/ T.EndpointResolver(
  (p, _) => {
    const { UseDualStack = false, UseFIPS = false, Endpoint, Region } = p;
    const e = (u: unknown, p = {}, h = {}): T.EndpointResolverResult => ({
      type: "endpoint" as const,
      endpoint: { url: u as string, properties: p, headers: h },
    });
    const err = (m: unknown): T.EndpointResolverResult => ({
      type: "error" as const,
      message: m as string,
    });
    const _p0 = (_0: unknown) => ({
      authSchemes: [{ name: "sigv4", signingRegion: `${_.getAttr(_0, "implicitGlobalRegion")}` }],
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
                `https://account-fips.${_.getAttr(PartitionResult, "implicitGlobalRegion")}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
                _p0(PartitionResult),
                {},
              );
            }
            return err(
              "FIPS and DualStack are enabled, but this partition does not support one or both",
            );
          }
          if (UseFIPS === true && UseDualStack === false) {
            if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
              return e(
                `https://account-fips.${_.getAttr(PartitionResult, "implicitGlobalRegion")}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
                _p0(PartitionResult),
                {},
              );
            }
            return err("FIPS is enabled but this partition does not support FIPS");
          }
          if (UseFIPS === false && UseDualStack === true) {
            if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
              return e(
                `https://account.${_.getAttr(PartitionResult, "implicitGlobalRegion")}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
                _p0(PartitionResult),
                {},
              );
            }
            return err("DualStack is enabled but this partition does not support DualStack");
          }
          return e(
            `https://account.${_.getAttr(PartitionResult, "implicitGlobalRegion")}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            _p0(PartitionResult),
            {},
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://account.us-east-1.{D}","properties":{"authSchemes":[{"name":"sigv4","signingRegion":"us-east-1"}]},"headers":{}}',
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
  prefix: "Account",
  service: "Account",
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      errorType: /*@__PURE__*/ S.optional(S.String).pipe(
        /*@__PURE__*/ T.HttpHeader("x-amzn-ErrorType"),
      ),
    },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()(
    "ConflictException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      errorType: /*@__PURE__*/ S.optional(S.String).pipe(
        /*@__PURE__*/ T.HttpHeader("x-amzn-ErrorType"),
      ),
    },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      errorType: /*@__PURE__*/ S.optional(S.String).pipe(
        /*@__PURE__*/ T.HttpHeader("x-amzn-ErrorType"),
      ),
    },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(500), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      errorType: /*@__PURE__*/ S.optional(S.String).pipe(
        /*@__PURE__*/ T.HttpHeader("x-amzn-ErrorType"),
      ),
    },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withNotFoundError) {}
export class ResourceUnavailableException
  extends /*@__PURE__*/ S.TaggedError<ResourceUnavailableException>()(
    "ResourceUnavailableException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      errorType: /*@__PURE__*/ S.optional(S.String).pipe(
        /*@__PURE__*/ T.HttpHeader("x-amzn-ErrorType"),
      ),
    },
    /*@__PURE__*/ T.HttpError(424),
  ) {}
export class TooManyRequestsException
  extends /*@__PURE__*/ S.TaggedError<TooManyRequestsException>()(
    "TooManyRequestsException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      errorType: /*@__PURE__*/ S.optional(S.String).pipe(
        /*@__PURE__*/ T.HttpHeader("x-amzn-ErrorType"),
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
      message: /*@__PURE__*/ SensitiveString.pipe(/*@__PURE__*/ T.ErrorMessage()),
      reason: /*@__PURE__*/ S.optional(S.String),
      fieldList: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => __S(81, __c20, 1)).annotate({
          identifier: "ValidationExceptionFieldList",
        }),
      ),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type AccountId = string;
export type PrimaryEmailAddress = redacted.Redacted<string>;
export type Otp = redacted.Redacted<string>;
export type RequesterComment = redacted.Redacted<string>;
export interface AcceptPrimaryEmailUpdateRequest {
  AccountId?: string | undefined;
  PrimaryEmail: redacted.Redacted<string>;
  Otp: redacted.Redacted<string>;
  RequesterComment?: redacted.Redacted<string> | undefined;
}
export type PrimaryEmailUpdateStatus = string;
export type MpaSessionArn = string;
export interface AcceptPrimaryEmailUpdateResponse {
  Status?: string | undefined;
  MpaSessionArn?: string | undefined;
}
export type AlternateContactType = string;
export interface DeleteAlternateContactRequest {
  AlternateContactType: string;
  AccountId?: string | undefined;
}
export interface DeleteAlternateContactResponse {}
export interface DeleteMpaConfigurationRequest {
  ClientToken?: string | undefined;
  RequesterComment?: redacted.Redacted<string> | undefined;
}
export interface DeleteMpaConfigurationResponse {
  MpaSessionArn?: string | undefined;
}
export type RegionName = string;
export interface DisableRegionRequest {
  AccountId?: string | undefined;
  RegionName: string;
}
export interface DisableRegionResponse {}
export interface EnableRegionRequest {
  AccountId?: string | undefined;
  RegionName: string;
}
export interface EnableRegionResponse {}
export interface GetAccountInformationRequest {
  AccountId?: string | undefined;
}
export type AccountName = redacted.Redacted<string>;
export type AccountCreatedDate = Date;
export type AccountState = string;
export interface GetAccountInformationResponse {
  AccountId?: string | undefined;
  AccountName?: redacted.Redacted<string> | undefined;
  AccountCreatedDate?: Date | undefined;
  AccountState?: string | undefined;
}
export interface GetAlternateContactRequest {
  AlternateContactType: string;
  AccountId?: string | undefined;
}
export type Name = redacted.Redacted<string>;
export type Title = redacted.Redacted<string>;
export type EmailAddress = redacted.Redacted<string>;
export type PhoneNumber = redacted.Redacted<string>;
export interface AlternateContact {
  Name?: redacted.Redacted<string> | undefined;
  Title?: redacted.Redacted<string> | undefined;
  EmailAddress?: redacted.Redacted<string> | undefined;
  PhoneNumber?: redacted.Redacted<string> | undefined;
  AlternateContactType?: string | undefined;
}
export interface GetAlternateContactResponse {
  AlternateContact?: AlternateContact | undefined;
}
export interface GetContactInformationRequest {
  AccountId?: string | undefined;
}
export type FullName = redacted.Redacted<string>;
export type AddressLine = redacted.Redacted<string>;
export type City = redacted.Redacted<string>;
export type StateOrRegion = redacted.Redacted<string>;
export type DistrictOrCounty = redacted.Redacted<string>;
export type PostalCode = redacted.Redacted<string>;
export type CountryCode = redacted.Redacted<string>;
export type ContactInformationPhoneNumber = redacted.Redacted<string>;
export type CompanyName = redacted.Redacted<string>;
export type WebsiteUrl = redacted.Redacted<string>;
export interface ContactInformation {
  FullName: redacted.Redacted<string>;
  AddressLine1: redacted.Redacted<string>;
  AddressLine2?: redacted.Redacted<string> | undefined;
  AddressLine3?: redacted.Redacted<string> | undefined;
  City: redacted.Redacted<string>;
  StateOrRegion?: redacted.Redacted<string> | undefined;
  DistrictOrCounty?: redacted.Redacted<string> | undefined;
  PostalCode: redacted.Redacted<string>;
  CountryCode: redacted.Redacted<string>;
  PhoneNumber: redacted.Redacted<string>;
  CompanyName?: redacted.Redacted<string> | undefined;
  WebsiteUrl?: redacted.Redacted<string> | undefined;
}
export type PhoneNumberVerificationStatus = string;
export interface GetContactInformationResponse {
  ContactInformation?: ContactInformation | undefined;
  VerificationStatus?: string | undefined;
}
export interface GetGovCloudAccountInformationRequest {
  StandardAccountId?: string | undefined;
}
export type AwsAccountState = string;
export interface GetGovCloudAccountInformationResponse {
  GovCloudAccountId: string;
  AccountState: string;
}
export interface GetMpaConfigurationRequest {}
export type MpaApprovalTeamArn = string;
export type ProtectedActionsVersion = string;
export type Operation = string;
export type RequestStatus = string;
export type IsoTimestamp = Date;
export interface ConfigurationRequestDetails {
  CurrentTeamSessionArn?: string | undefined;
  NewTeamSessionArn?: string | undefined;
  Operation?: string | undefined;
  Status?: string | undefined;
  RequestedTeamArn?: string | undefined;
  RequestedProtectedActionsVersion?: string | undefined;
  StartedAt?: Date | undefined;
  CompletedAt?: Date | undefined;
}
export interface GetMpaConfigurationResponse {
  MpaApprovalTeamArn?: string | undefined;
  ProtectedActionsVersion?: string | undefined;
  ConfigurationRequest?: ConfigurationRequestDetails | undefined;
}
export interface GetPrimaryEmailRequest {
  AccountId?: string | undefined;
}
export interface GetPrimaryEmailResponse {
  PrimaryEmail?: redacted.Redacted<string> | undefined;
}
export interface GetPrimaryEmailUpdateStatusRequest {
  AccountId?: string | undefined;
}
export type PrimaryEmailMpaSessionStatus = string;
export interface PrimaryEmailMpaStatus {
  SessionArn?: string | undefined;
  Status?: string | undefined;
}
export interface GetPrimaryEmailUpdateStatusResponse {
  Status: string;
  UpdatedAt?: Date | undefined;
  MpaStatus?: PrimaryEmailMpaStatus | undefined;
}
export interface GetRegionOptStatusRequest {
  AccountId?: string | undefined;
  RegionName: string;
}
export type RegionOptStatus = string;
export interface GetRegionOptStatusResponse {
  RegionName?: string | undefined;
  RegionOptStatus?: string | undefined;
}
export type RegionOptStatusList = string[];
export interface ListRegionsRequest {
  AccountId?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  RegionOptStatusContains?: string[] | undefined;
}
export interface Region {
  RegionName?: string | undefined;
  RegionOptStatus?: string | undefined;
}
const Region = __S(88, __c22, 0) as any as S.Schema<Region>;
export type RegionOptList = Region[];
export interface ListRegionsResponse {
  NextToken?: string | undefined;
  Regions?: Region[] | undefined;
}
export interface PutAccountNameRequest {
  AccountName: redacted.Redacted<string>;
  AccountId?: string | undefined;
}
export interface PutAccountNameResponse {}
export interface PutAlternateContactRequest {
  Name: redacted.Redacted<string>;
  Title: redacted.Redacted<string>;
  EmailAddress: redacted.Redacted<string>;
  PhoneNumber: redacted.Redacted<string>;
  AlternateContactType: string;
  AccountId?: string | undefined;
}
export interface PutAlternateContactResponse {}
export interface PutContactInformationRequest {
  ContactInformation: ContactInformation;
  AccountId?: string | undefined;
}
export interface PutContactInformationResponse {}
export interface PutMpaConfigurationRequest {
  MpaApprovalTeamArn: string;
  ProtectedActionsVersion: string;
  ClientToken?: string | undefined;
  RequesterComment?: redacted.Redacted<string> | undefined;
}
export interface PutMpaConfigurationResponse {
  CurrentTeamSessionArn?: string | undefined;
  NewTeamSessionArn?: string | undefined;
}
export interface SendPhoneNumberVerificationRequest {
  AccountId?: string | undefined;
}
export interface SendPhoneNumberVerificationResponse {
  Status?: string | undefined;
}
export interface StartPrimaryEmailUpdateRequest {
  AccountId?: string | undefined;
  PrimaryEmail: redacted.Redacted<string>;
}
export interface StartPrimaryEmailUpdateResponse {
  Status?: string | undefined;
}
export interface VerifyPhoneNumberRequest {
  AccountId?: string | undefined;
  Otp: redacted.Redacted<string>;
}
export interface VerifyPhoneNumberResponse {
  Status?: string | undefined;
}
export type SensitiveString = redacted.Redacted<string>;
export type ValidationExceptionReason = string;
export interface ValidationExceptionField {
  name: string;
  message: redacted.Redacted<string>;
}
export type ValidationExceptionFieldList = ValidationExceptionField[];
export type AcceptPrimaryEmailUpdateError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Accepts the request that originated from StartPrimaryEmailUpdate to update the primary email address (also known as the root user email address) for the specified account.
 */
export const acceptPrimaryEmailUpdate: API.OperationMethod<
  AcceptPrimaryEmailUpdateRequest & RegionInput,
  AcceptPrimaryEmailUpdateResponse,
  AcceptPrimaryEmailUpdateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(84, __c21, 0) as any as S.Schema<AcceptPrimaryEmailUpdateRequest>,
  output: __S(85, __c21, 1) as any as S.Schema<AcceptPrimaryEmailUpdateResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AcceptPrimaryEmailUpdate",
  telemetry: TELEMETRY,
  span: "AcceptPrimaryEmailUpdate",
}));

export type DeleteAlternateContactError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the specified alternate contact from an Amazon Web Services account.
 *
 * For complete details about how to use the alternate contact operations, see Update the alternate contacts for your Amazon Web Services account.
 *
 * Before you can update the alternate contact information for an Amazon Web Services account that is managed by Organizations, you must first enable integration between Amazon Web Services Account Management and Organizations. For more information, see Enable trusted access for Amazon Web Services Account Management.
 */
export const deleteAlternateContact: API.OperationMethod<
  DeleteAlternateContactRequest & RegionInput,
  DeleteAlternateContactResponse,
  DeleteAlternateContactError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(92, __c23, 0) as any as S.Schema<DeleteAlternateContactRequest>,
  output: __S(96, __c24, 0) as any as S.Schema<DeleteAlternateContactResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAlternateContact",
  telemetry: TELEMETRY,
  span: "DeleteAlternateContact",
}));

export type DeleteMpaConfigurationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Removes multi-party approval from the calling management account. This operation starts an approval session for the currently associated team and returns an HTTP 202 response. Multi-party approval stays in effect for your account until the team approves the session.
 */
export const deleteMpaConfiguration: API.OperationMethod<
  DeleteMpaConfigurationRequest & RegionInput,
  DeleteMpaConfigurationResponse,
  DeleteMpaConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(100, __c25, 0) as any as S.Schema<DeleteMpaConfigurationRequest>,
  output: __S(101, __c25, 1) as any as S.Schema<DeleteMpaConfigurationResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteMpaConfiguration",
  telemetry: TELEMETRY,
  span: "DeleteMpaConfiguration",
}));

export type DisableRegionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Disables (opts-out) a particular Region for an account.
 *
 * The act of disabling a Region will remove all IAM access to any resources that reside in that Region.
 */
export const disableRegion: API.OperationMethod<
  DisableRegionRequest & RegionInput,
  DisableRegionResponse,
  DisableRegionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<DisableRegionRequest>,
  output: __S(96, __c24, 0) as any as S.Schema<DisableRegionResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisableRegion",
  telemetry: TELEMETRY,
  span: "DisableRegion",
}));

export type EnableRegionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Enables (opts-in) a particular Region for an account.
 */
export const enableRegion: API.OperationMethod<
  EnableRegionRequest & RegionInput,
  EnableRegionResponse,
  EnableRegionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4, __c1, 0) as any as S.Schema<EnableRegionRequest>,
  output: __S(96, __c24, 0) as any as S.Schema<EnableRegionResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "EnableRegion",
  telemetry: TELEMETRY,
  span: "EnableRegion",
}));

export type GetAccountInformationError =
  | AccessDeniedException
  | InternalServerException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about the specified account including its account name, account ID, account creation date and time, and account state. To use this API, an IAM user or role must have the `account:GetAccountInformation` IAM permission.
 */
export const getAccountInformation: API.OperationMethod<
  GetAccountInformationRequest & RegionInput,
  GetAccountInformationResponse,
  GetAccountInformationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8, __c2, 0) as any as S.Schema<GetAccountInformationRequest>,
  output: __S(9, __c2, 1) as any as S.Schema<GetAccountInformationResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAccountInformation",
  telemetry: TELEMETRY,
  span: "GetAccountInformation",
}));

export type GetAlternateContactError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the specified alternate contact attached to an Amazon Web Services account.
 *
 * For complete details about how to use the alternate contact operations, see Update the alternate contacts for your Amazon Web Services account.
 *
 * Before you can update the alternate contact information for an Amazon Web Services account that is managed by Organizations, you must first enable integration between Amazon Web Services Account Management and Organizations. For more information, see Enable trusted access for Amazon Web Services Account Management.
 */
export const getAlternateContact: API.OperationMethod<
  GetAlternateContactRequest & RegionInput,
  GetAlternateContactResponse,
  GetAlternateContactError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(12, __c3, 0) as any as S.Schema<GetAlternateContactRequest>,
  output: __S(14, __c3, 2) as any as S.Schema<GetAlternateContactResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAlternateContact",
  telemetry: TELEMETRY,
  span: "GetAlternateContact",
}));

export type GetContactInformationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the primary contact information of an Amazon Web Services account.
 *
 * For complete details about how to use the primary contact operations, see Update the primary contact for your Amazon Web Services account.
 */
export const getContactInformation: API.OperationMethod<
  GetContactInformationRequest & RegionInput,
  GetContactInformationResponse,
  GetContactInformationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(16, __c4, 0) as any as S.Schema<GetContactInformationRequest>,
  output: __S(17, __c4, 1) as any as S.Schema<GetContactInformationResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetContactInformation",
  telemetry: TELEMETRY,
  span: "GetContactInformation",
}));

export type GetGovCloudAccountInformationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ResourceUnavailableException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about the GovCloud account linked to the specified standard account (if it exists) including the GovCloud account ID and state. To use this API, an IAM user or role must have the `account:GetGovCloudAccountInformation` IAM permission.
 */
export const getGovCloudAccountInformation: API.OperationMethod<
  GetGovCloudAccountInformationRequest & RegionInput,
  GetGovCloudAccountInformationResponse,
  GetGovCloudAccountInformationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(24, __c6, 0) as any as S.Schema<GetGovCloudAccountInformationRequest>,
  output: __S(25, __c6, 1) as any as S.Schema<GetGovCloudAccountInformationResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ResourceUnavailableException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetGovCloudAccountInformation",
  telemetry: TELEMETRY,
  span: "GetGovCloudAccountInformation",
}));

export type GetMpaConfigurationError =
  | AccessDeniedException
  | InternalServerException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Returns the multi-party approval configuration of the calling account, which must be the management account of an organization. A call from any other account returns an `AccessDeniedException`.
 */
export const getMpaConfiguration: API.OperationMethod<
  GetMpaConfigurationRequest & RegionInput,
  GetMpaConfigurationResponse,
  GetMpaConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(28, __c7, 0) as any as S.Schema<GetMpaConfigurationRequest>,
  output: __S(30, __c7, 2) as any as S.Schema<GetMpaConfigurationResponse>,
  errors: [AccessDeniedException, InternalServerException, TooManyRequestsException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetMpaConfiguration",
  telemetry: TELEMETRY,
  span: "GetMpaConfiguration",
}));

export type GetPrimaryEmailError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the primary email address for the specified account.
 */
export const getPrimaryEmail: API.OperationMethod<
  GetPrimaryEmailRequest & RegionInput,
  GetPrimaryEmailResponse,
  GetPrimaryEmailError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c8, 0) as any as S.Schema<GetPrimaryEmailRequest>,
  output: __S(33, __c8, 1) as any as S.Schema<GetPrimaryEmailResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPrimaryEmail",
  telemetry: TELEMETRY,
  span: "GetPrimaryEmail",
}));

export type GetPrimaryEmailUpdateStatusError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the status of the most recent primary email update for the specified account. For more information about updating the primary email address, see Update the primary email address for your AWS account.
 */
export const getPrimaryEmailUpdateStatus: API.OperationMethod<
  GetPrimaryEmailUpdateStatusRequest & RegionInput,
  GetPrimaryEmailUpdateStatusResponse,
  GetPrimaryEmailUpdateStatusError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(36, __c9, 0) as any as S.Schema<GetPrimaryEmailUpdateStatusRequest>,
  output: __S(38, __c9, 2) as any as S.Schema<GetPrimaryEmailUpdateStatusResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPrimaryEmailUpdateStatus",
  telemetry: TELEMETRY,
  span: "GetPrimaryEmailUpdateStatus",
}));

export type GetRegionOptStatusError =
  | AccessDeniedException
  | InternalServerException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the opt-in status of a particular Region.
 */
export const getRegionOptStatus: API.OperationMethod<
  GetRegionOptStatusRequest & RegionInput,
  GetRegionOptStatusResponse,
  GetRegionOptStatusError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(40, __c10, 0) as any as S.Schema<GetRegionOptStatusRequest>,
  output: __S(88, __c22, 0) as any as S.Schema<GetRegionOptStatusResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRegionOptStatus",
  telemetry: TELEMETRY,
  span: "GetRegionOptStatus",
}));

export type ListRegionsError =
  | AccessDeniedException
  | InternalServerException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Lists all the Regions for a given account and their respective opt-in statuses. Optionally, this list can be filtered by the `region-opt-status-contains` parameter.
 */
export const listRegions: API.PaginatedOperationMethod<
  ListRegionsRequest & RegionInput,
  ListRegionsResponse,
  ListRegionsError,
  Credentials | HttpClient.HttpClient,
  Region
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(45, __c11, 1) as any as S.Schema<ListRegionsRequest>,
  output: __S(47, __c11, 3) as any as S.Schema<ListRegionsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRegions",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Regions",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRegions",
})) as any;

export type PutAccountNameError =
  | AccessDeniedException
  | InternalServerException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Updates the account name of the specified account. To use this API, IAM principals must have the `account:PutAccountName` IAM permission.
 */
export const putAccountName: API.OperationMethod<
  PutAccountNameRequest & RegionInput,
  PutAccountNameResponse,
  PutAccountNameError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(48, __c12, 0) as any as S.Schema<PutAccountNameRequest>,
  output: __S(96, __c24, 0) as any as S.Schema<PutAccountNameResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutAccountName",
  telemetry: TELEMETRY,
  span: "PutAccountName",
}));

export type PutAlternateContactError =
  | AccessDeniedException
  | InternalServerException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Modifies the specified alternate contact attached to an Amazon Web Services account.
 *
 * For complete details about how to use the alternate contact operations, see Update the alternate contacts for your Amazon Web Services account.
 *
 * Before you can update the alternate contact information for an Amazon Web Services account that is managed by Organizations, you must first enable integration between Amazon Web Services Account Management and Organizations. For more information, see Enable trusted access for Amazon Web Services Account Management.
 */
export const putAlternateContact: API.OperationMethod<
  PutAlternateContactRequest & RegionInput,
  PutAlternateContactResponse,
  PutAlternateContactError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(52, __c13, 0) as any as S.Schema<PutAlternateContactRequest>,
  output: __S(96, __c24, 0) as any as S.Schema<PutAlternateContactResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutAlternateContact",
  telemetry: TELEMETRY,
  span: "PutAlternateContact",
}));

export type PutContactInformationError =
  | AccessDeniedException
  | InternalServerException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Updates the primary contact information of an Amazon Web Services account.
 *
 * Changing the phone number doesn't send a verification code. To verify the new phone number, call SendPhoneNumberVerification.
 *
 * For complete details about how to use the primary contact operations, see Update the primary contact for your Amazon Web Services account.
 */
export const putContactInformation: API.OperationMethod<
  PutContactInformationRequest & RegionInput,
  PutContactInformationResponse,
  PutContactInformationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(56, __c14, 0) as any as S.Schema<PutContactInformationRequest>,
  output: __S(96, __c24, 0) as any as S.Schema<PutContactInformationResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutContactInformation",
  telemetry: TELEMETRY,
  span: "PutContactInformation",
}));

export type PutMpaConfigurationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Enables multi-party approval for the calling management account, or changes its approval team. The operation starts the required approval sessions and returns an HTTP 202 response. The change takes effect only after every session is approved.
 *
 * To enable multi-party approval, the new team must approve. To change the team, both the new team and the currently associated team must approve.
 *
 * Each approval session lasts 24 hours. If a session is rejected or expires, the configuration doesn't change. The account can have only one pending configuration request at a time.
 *
 * When multi-party approval isn't yet enabled, the request must come from the root user of the management account.
 */
export const putMpaConfiguration: API.OperationMethod<
  PutMpaConfigurationRequest & RegionInput,
  PutMpaConfigurationResponse,
  PutMpaConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(60, __c15, 0) as any as S.Schema<PutMpaConfigurationRequest>,
  output: __S(61, __c15, 1) as any as S.Schema<PutMpaConfigurationResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutMpaConfiguration",
  telemetry: TELEMETRY,
  span: "PutMpaConfiguration",
}));

export type SendPhoneNumberVerificationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Sends a one-time passcode (OTP) by SMS to the primary contact phone number that is currently associated with the specified Amazon Web Services account, to begin verifying that phone number. You do not supply a phone number in the request; the operation uses the number currently on file for the account. To use this operation, you must have the `account:SendPhoneNumberVerification` IAM permission. After the code is delivered, call VerifyPhoneNumber with that code to complete verification.
 *
 * For complete details about how to use the primary contact operations, see Update the primary contact for your Amazon Web Services account.
 */
export const sendPhoneNumberVerification: API.OperationMethod<
  SendPhoneNumberVerificationRequest & RegionInput,
  SendPhoneNumberVerificationResponse,
  SendPhoneNumberVerificationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c16, 0) as any as S.Schema<SendPhoneNumberVerificationRequest>,
  output: __S(68, __c17, 0) as any as S.Schema<SendPhoneNumberVerificationResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SendPhoneNumberVerification",
  telemetry: TELEMETRY,
  span: "SendPhoneNumberVerification",
}));

export type StartPrimaryEmailUpdateError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Starts the process to update the primary email address for the specified account.
 */
export const startPrimaryEmailUpdate: API.OperationMethod<
  StartPrimaryEmailUpdateRequest & RegionInput,
  StartPrimaryEmailUpdateResponse,
  StartPrimaryEmailUpdateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(72, __c18, 0) as any as S.Schema<StartPrimaryEmailUpdateRequest>,
  output: __S(68, __c17, 0) as any as S.Schema<StartPrimaryEmailUpdateResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartPrimaryEmailUpdate",
  telemetry: TELEMETRY,
  span: "StartPrimaryEmailUpdate",
}));

export type VerifyPhoneNumberError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | TooManyRequestsException
  | ValidationException
  | CommonErrors;
/**
 * Completes verification of the primary contact phone number for the specified Amazon Web Services account by submitting the one-time passcode (OTP) that was delivered by SendPhoneNumberVerification. You do not supply a phone number in the request; the operation verifies the number that the code was sent to. To use this operation, you must have the `account:VerifyPhoneNumber` IAM permission.
 *
 * If the primary contact phone number changes after you call SendPhoneNumberVerification, this operation returns a `ConflictException`. Call SendPhoneNumberVerification again to send a code to the current phone number. If the code is incorrect or has expired, request a new code and try again.
 *
 * For complete details about how to use the primary contact operations, see Update the primary contact for your Amazon Web Services account.
 */
export const verifyPhoneNumber: API.OperationMethod<
  VerifyPhoneNumberRequest & RegionInput,
  VerifyPhoneNumberResponse,
  VerifyPhoneNumberError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(76, __c19, 0) as any as S.Schema<VerifyPhoneNumberRequest>,
  output: __S(68, __c17, 0) as any as S.Schema<VerifyPhoneNumberResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    TooManyRequestsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "VerifyPhoneNumber",
  telemetry: TELEMETRY,
  span: "VerifyPhoneNumber",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccountId: S.optional(S.String), RegionName: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/disableRegion" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisableRegionRequest" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccountId: S.optional(S.String), RegionName: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/enableRegion" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "EnableRegionRequest" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccountId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/getAccountInformation" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAccountInformationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AccountId: S.optional(S.String),
          AccountName: S.optional(SensitiveString),
          AccountCreatedDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          AccountState: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetAccountInformationResponse" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AlternateContactType: S.String, AccountId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/getAlternateContact" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAlternateContactRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(SensitiveString),
          Title: S.optional(SensitiveString),
          EmailAddress: S.optional(SensitiveString),
          PhoneNumber: S.optional(SensitiveString),
          AlternateContactType: S.optional(S.String),
        }),
      ).annotate({ identifier: "AlternateContact" });
    case 2:
      return S.suspend(() => S.Struct({ AlternateContact: S.optional(__S(13, __c3, 1)) })).annotate(
        { identifier: "GetAlternateContactResponse" },
      );
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccountId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/getContactInformation" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetContactInformationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ContactInformation: S.optional(__S(20, __c5, 0)),
          VerificationStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetContactInformationResponse" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          FullName: SensitiveString,
          AddressLine1: SensitiveString,
          AddressLine2: S.optional(SensitiveString),
          AddressLine3: S.optional(SensitiveString),
          City: SensitiveString,
          StateOrRegion: S.optional(SensitiveString),
          DistrictOrCounty: S.optional(SensitiveString),
          PostalCode: SensitiveString,
          CountryCode: SensitiveString,
          PhoneNumber: SensitiveString,
          CompanyName: S.optional(SensitiveString),
          WebsiteUrl: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "ContactInformation" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ StandardAccountId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/getGovCloudAccountInformation" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetGovCloudAccountInformationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ GovCloudAccountId: S.String, AccountState: S.String }),
      ).annotate({ identifier: "GetGovCloudAccountInformationResponse" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/getMpaConfiguration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetMpaConfigurationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CurrentTeamSessionArn: S.optional(S.String),
          NewTeamSessionArn: S.optional(S.String),
          Operation: S.optional(S.String),
          Status: S.optional(S.String),
          RequestedTeamArn: S.optional(S.String),
          RequestedProtectedActionsVersion: S.optional(S.String),
          StartedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          CompletedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "ConfigurationRequestDetails" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          MpaApprovalTeamArn: S.optional(S.String),
          ProtectedActionsVersion: S.optional(S.String),
          ConfigurationRequest: S.optional(__S(29, __c7, 1)),
        }),
      ).annotate({ identifier: "GetMpaConfigurationResponse" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccountId: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/getPrimaryEmail" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetPrimaryEmailRequest" });
    case 1:
      return S.suspend(() => S.Struct({ PrimaryEmail: S.optional(SensitiveString) })).annotate({
        identifier: "GetPrimaryEmailResponse",
      });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccountId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/getPrimaryEmailUpdateStatus" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPrimaryEmailUpdateStatusRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ SessionArn: S.optional(S.String), Status: S.optional(S.String) }),
      ).annotate({ identifier: "PrimaryEmailMpaStatus" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          Status: S.String,
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          MpaStatus: S.optional(__S(37, __c9, 1)),
        }),
      ).annotate({ identifier: "GetPrimaryEmailUpdateStatusResponse" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccountId: S.optional(S.String), RegionName: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/getRegionOptStatus" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRegionOptStatusRequest" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          AccountId: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          RegionOptStatusContains: S.optional(__S(44, __c11, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/listRegions" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListRegionsRequest" });
    case 2:
      return S.Array(Region);
    case 3:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), Regions: S.optional(__S(46, __c11, 2)) }),
      ).annotate({ identifier: "ListRegionsResponse" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccountName: SensitiveString, AccountId: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/putAccountName" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutAccountNameRequest" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: SensitiveString,
          Title: SensitiveString,
          EmailAddress: SensitiveString,
          PhoneNumber: SensitiveString,
          AlternateContactType: S.String,
          AccountId: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/putAlternateContact" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutAlternateContactRequest" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ContactInformation: __S(20, __c5, 0), AccountId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/putContactInformation" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutContactInformationRequest" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MpaApprovalTeamArn: S.String,
          ProtectedActionsVersion: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          RequesterComment: S.optional(SensitiveString),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/putMpaConfiguration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutMpaConfigurationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CurrentTeamSessionArn: S.optional(S.String),
          NewTeamSessionArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "PutMpaConfigurationResponse" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccountId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/sendPhoneNumberVerification" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "SendPhoneNumberVerificationRequest" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Status: S.optional(S.String) })).annotate({
        identifier: "SendPhoneNumberVerificationResponse",
      });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccountId: S.optional(S.String), PrimaryEmail: SensitiveString }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/startPrimaryEmailUpdate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartPrimaryEmailUpdateRequest" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccountId: S.optional(S.String), Otp: SensitiveString }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/verifyPhoneNumber" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "VerifyPhoneNumberRequest" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ name: S.String, message: SensitiveString })).annotate({
        identifier: "ValidationExceptionField",
      });
    case 1:
      return S.Array(__S(80, __c20, 0));
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AccountId: S.optional(S.String),
          PrimaryEmail: SensitiveString,
          Otp: SensitiveString,
          RequesterComment: S.optional(SensitiveString),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/acceptPrimaryEmailUpdate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AcceptPrimaryEmailUpdateRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Status: S.optional(S.String), MpaSessionArn: S.optional(S.String) }),
      ).annotate({ identifier: "AcceptPrimaryEmailUpdateResponse" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RegionName: S.optional(S.String), RegionOptStatus: S.optional(S.String) }),
      ).annotate({ identifier: "GetRegionOptStatusResponse" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AlternateContactType: S.String, AccountId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/deleteAlternateContact" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAlternateContactRequest" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({
        identifier: "DeleteAlternateContactResponse",
      });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          RequesterComment: S.optional(SensitiveString),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/deleteMpaConfiguration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteMpaConfigurationRequest" });
    case 1:
      return S.suspend(() => S.Struct({ MpaSessionArn: S.optional(S.String) })).annotate({
        identifier: "DeleteMpaConfigurationResponse",
      });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
