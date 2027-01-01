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
const ns = /*@__PURE__*/ T.XmlNamespace("http://cognito-idp.amazonaws.com/doc/2016-04-18/");
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "Cognito Identity Provider",
  serviceShapeName: "AWSCognitoIdentityProviderService",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "cognito-idp" });
const ver = /*@__PURE__*/ T.ServiceVersion("2016-04-18");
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
            if (Region === "us-east-1") {
              return e("https://cognito-idp-fips.us-east-1.amazonaws.com");
            }
            if (Region === "us-east-2") {
              return e("https://cognito-idp-fips.us-east-2.amazonaws.com");
            }
            if (Region === "us-west-1") {
              return e("https://cognito-idp-fips.us-west-1.amazonaws.com");
            }
            if (Region === "us-west-2") {
              return e("https://cognito-idp-fips.us-west-2.amazonaws.com");
            }
            return e(
              `https://cognito-idp-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(
              `https://cognito-idp-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            );
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            if ("aws" === _.getAttr(PartitionResult, "name")) {
              return e(`https://cognito-idp.${Region}.amazonaws.com`);
            }
            return e(
              `https://cognito-idp.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://cognito-idp.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://cognito-idp.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "CognitoIdentityProvider",
  service: "CognitoIdentityProvider",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class AliasExistsException
  extends /*@__PURE__*/ S.TaggedError<AliasExistsException>()(
    "AliasExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class CachedCIMDURLDoesNotExistException
  extends /*@__PURE__*/ S.TaggedError<CachedCIMDURLDoesNotExistException>()(
    "CachedCIMDURLDoesNotExistException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withNotFoundError) {}
export class CodeDeliveryFailureException
  extends /*@__PURE__*/ S.TaggedError<CodeDeliveryFailureException>()(
    "CodeDeliveryFailureException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class CodeMismatchException
  extends /*@__PURE__*/ S.TaggedError<CodeMismatchException>()(
    "CodeMismatchException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ConcurrentModificationException
  extends /*@__PURE__*/ S.TaggedError<ConcurrentModificationException>()(
    "ConcurrentModificationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class DeviceKeyExistsException
  extends /*@__PURE__*/ S.TaggedError<DeviceKeyExistsException>()(
    "DeviceKeyExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class DuplicateProviderException
  extends /*@__PURE__*/ S.TaggedError<DuplicateProviderException>()(
    "DuplicateProviderException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class EnableSoftwareTokenMFAException
  extends /*@__PURE__*/ S.TaggedError<EnableSoftwareTokenMFAException>()(
    "EnableSoftwareTokenMFAException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ExpiredCodeException
  extends /*@__PURE__*/ S.TaggedError<ExpiredCodeException>()(
    "ExpiredCodeException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class FeatureUnavailableInTierException
  extends /*@__PURE__*/ S.TaggedError<FeatureUnavailableInTierException>()(
    "FeatureUnavailableInTierException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class ForbiddenException
  extends /*@__PURE__*/ S.TaggedError<ForbiddenException>()(
    "ForbiddenException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class GroupExistsException
  extends /*@__PURE__*/ S.TaggedError<GroupExistsException>()(
    "GroupExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class InternalErrorException
  extends /*@__PURE__*/ S.TaggedError<InternalErrorException>()("InternalErrorException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withServerError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()("InternalServerException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InvalidEmailRoleAccessPolicyException
  extends /*@__PURE__*/ S.TaggedError<InvalidEmailRoleAccessPolicyException>()(
    "InvalidEmailRoleAccessPolicyException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class InvalidLambdaResponseException
  extends /*@__PURE__*/ S.TaggedError<InvalidLambdaResponseException>()(
    "InvalidLambdaResponseException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class InvalidOAuthFlowException
  extends /*@__PURE__*/ S.TaggedError<InvalidOAuthFlowException>()(
    "InvalidOAuthFlowException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class InvalidParameterException
  extends /*@__PURE__*/ S.TaggedError<InvalidParameterException>()(
    "InvalidParameterException",
    {
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      reasonCode: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class InvalidPasswordException
  extends /*@__PURE__*/ S.TaggedError<InvalidPasswordException>()(
    "InvalidPasswordException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class InvalidSmsRoleAccessPolicyException
  extends /*@__PURE__*/ S.TaggedError<InvalidSmsRoleAccessPolicyException>()(
    "InvalidSmsRoleAccessPolicyException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class InvalidSmsRoleTrustRelationshipException
  extends /*@__PURE__*/ S.TaggedError<InvalidSmsRoleTrustRelationshipException>()(
    "InvalidSmsRoleTrustRelationshipException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class InvalidUserPoolConfigurationException
  extends /*@__PURE__*/ S.TaggedError<InvalidUserPoolConfigurationException>()(
    "InvalidUserPoolConfigurationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class LimitExceededException
  extends /*@__PURE__*/ S.TaggedError<LimitExceededException>()(
    "LimitExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError, C.withThrottlingError, C.withRetryableError) {}
export class ManagedLoginBrandingExistsException
  extends /*@__PURE__*/ S.TaggedError<ManagedLoginBrandingExistsException>()(
    "ManagedLoginBrandingExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class MFAMethodNotFoundException
  extends /*@__PURE__*/ S.TaggedError<MFAMethodNotFoundException>()(
    "MFAMethodNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class NotAuthorizedException
  extends /*@__PURE__*/ S.TaggedError<NotAuthorizedException>()(
    "NotAuthorizedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class OperationNotEnabledException
  extends /*@__PURE__*/ S.TaggedError<OperationNotEnabledException>()(
    "OperationNotEnabledException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class PasswordHistoryPolicyViolationException
  extends /*@__PURE__*/ S.TaggedError<PasswordHistoryPolicyViolationException>()(
    "PasswordHistoryPolicyViolationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class PasswordResetRequiredException
  extends /*@__PURE__*/ S.TaggedError<PasswordResetRequiredException>()(
    "PasswordResetRequiredException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class PreconditionNotMetException
  extends /*@__PURE__*/ S.TaggedError<PreconditionNotMetException>()(
    "PreconditionNotMetException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class RefreshTokenReuseException
  extends /*@__PURE__*/ S.TaggedError<RefreshTokenReuseException>()(
    "RefreshTokenReuseException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withNotFoundError) {}
export class ScopeDoesNotExistException
  extends /*@__PURE__*/ S.TaggedError<ScopeDoesNotExistException>()(
    "ScopeDoesNotExistException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class SoftwareTokenMFANotFoundException
  extends /*@__PURE__*/ S.TaggedError<SoftwareTokenMFANotFoundException>()(
    "SoftwareTokenMFANotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class TermsExistsException
  extends /*@__PURE__*/ S.TaggedError<TermsExistsException>()(
    "TermsExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class TierChangeNotAllowedException
  extends /*@__PURE__*/ S.TaggedError<TierChangeNotAllowedException>()(
    "TierChangeNotAllowedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class TooManyFailedAttemptsException
  extends /*@__PURE__*/ S.TaggedError<TooManyFailedAttemptsException>()(
    "TooManyFailedAttemptsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class TooManyRequestsException
  extends /*@__PURE__*/ S.TaggedError<TooManyRequestsException>()(
    "TooManyRequestsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(429),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class UnauthorizedException
  extends /*@__PURE__*/ S.TaggedError<UnauthorizedException>()(
    "UnauthorizedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(401),
  ).pipe(C.withAuthError) {}
export class UnexpectedLambdaException
  extends /*@__PURE__*/ S.TaggedError<UnexpectedLambdaException>()(
    "UnexpectedLambdaException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class UnsupportedIdentityProviderException
  extends /*@__PURE__*/ S.TaggedError<UnsupportedIdentityProviderException>()(
    "UnsupportedIdentityProviderException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class UnsupportedOperationException
  extends /*@__PURE__*/ S.TaggedError<UnsupportedOperationException>()(
    "UnsupportedOperationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class UnsupportedTokenTypeException
  extends /*@__PURE__*/ S.TaggedError<UnsupportedTokenTypeException>()(
    "UnsupportedTokenTypeException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class UnsupportedUserStateException
  extends /*@__PURE__*/ S.TaggedError<UnsupportedUserStateException>()(
    "UnsupportedUserStateException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class UserImportInProgressException
  extends /*@__PURE__*/ S.TaggedError<UserImportInProgressException>()(
    "UserImportInProgressException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class UserLambdaValidationException
  extends /*@__PURE__*/ S.TaggedError<UserLambdaValidationException>()(
    "UserLambdaValidationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class UsernameExistsException
  extends /*@__PURE__*/ S.TaggedError<UsernameExistsException>()(
    "UsernameExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class UserNotConfirmedException
  extends /*@__PURE__*/ S.TaggedError<UserNotConfirmedException>()(
    "UserNotConfirmedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class UserNotFoundException
  extends /*@__PURE__*/ S.TaggedError<UserNotFoundException>()(
    "UserNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withNotFoundError) {}
export class UserPoolAddOnNotEnabledException
  extends /*@__PURE__*/ S.TaggedError<UserPoolAddOnNotEnabledException>()(
    "UserPoolAddOnNotEnabledException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class UserPoolTaggingException
  extends /*@__PURE__*/ S.TaggedError<UserPoolTaggingException>()(
    "UserPoolTaggingException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class WebAuthnChallengeNotFoundException
  extends /*@__PURE__*/ S.TaggedError<WebAuthnChallengeNotFoundException>()(
    "WebAuthnChallengeNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class WebAuthnClientMismatchException
  extends /*@__PURE__*/ S.TaggedError<WebAuthnClientMismatchException>()(
    "WebAuthnClientMismatchException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class WebAuthnConfigurationMissingException
  extends /*@__PURE__*/ S.TaggedError<WebAuthnConfigurationMissingException>()(
    "WebAuthnConfigurationMissingException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class WebAuthnCredentialNotSupportedException
  extends /*@__PURE__*/ S.TaggedError<WebAuthnCredentialNotSupportedException>()(
    "WebAuthnCredentialNotSupportedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class WebAuthnNotEnabledException
  extends /*@__PURE__*/ S.TaggedError<WebAuthnNotEnabledException>()(
    "WebAuthnNotEnabledException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class WebAuthnOriginNotAllowedException
  extends /*@__PURE__*/ S.TaggedError<WebAuthnOriginNotAllowedException>()(
    "WebAuthnOriginNotAllowedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class WebAuthnRelyingPartyMismatchException
  extends /*@__PURE__*/ S.TaggedError<WebAuthnRelyingPartyMismatchException>()(
    "WebAuthnRelyingPartyMismatchException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type UserPoolIdType = string;
export type CustomAttributeNameType = string;
export type AttributeDataType = "String" | "Number" | "DateTime" | "Boolean" | (string & {});
export type StringType = string;
export interface NumberAttributeConstraintsType {
  MinValue?: string | undefined;
  MaxValue?: string | undefined;
}
export interface StringAttributeConstraintsType {
  MinLength?: string | undefined;
  MaxLength?: string | undefined;
}
export interface SchemaAttributeType {
  Name?: string | undefined;
  AttributeDataType?: AttributeDataType | undefined;
  DeveloperOnlyAttribute?: boolean | undefined;
  Mutable?: boolean | undefined;
  Required?: boolean | undefined;
  NumberAttributeConstraints?: NumberAttributeConstraintsType | undefined;
  StringAttributeConstraints?: StringAttributeConstraintsType | undefined;
}
export type CustomAttributesListType = SchemaAttributeType[];
export interface AddCustomAttributesRequest {
  UserPoolId: string;
  CustomAttributes: SchemaAttributeType[];
}
export interface AddCustomAttributesResponse {}
export type ClientIdType = redacted.Redacted<string>;
export type ClientSecretType = redacted.Redacted<string>;
export interface AddUserPoolClientSecretRequest {
  UserPoolId: string;
  ClientId: redacted.Redacted<string>;
  ClientSecret?: redacted.Redacted<string> | undefined;
}
export type ClientSecretIdType = string;
export interface ClientSecretDescriptorType {
  ClientSecretId?: string | undefined;
  ClientSecretValue?: redacted.Redacted<string> | undefined;
  ClientSecretCreateDate?: Date | undefined;
}
export interface AddUserPoolClientSecretResponse {
  ClientSecretDescriptor?: ClientSecretDescriptorType | undefined;
}
export type UsernameType = redacted.Redacted<string>;
export type GroupNameType = string;
export interface AdminAddUserToGroupRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
  GroupName: string;
}
export interface AdminAddUserToGroupResponse {}
export type ClientMetadataType = { [key: string]: string | undefined };
export interface AdminConfirmSignUpRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
  ClientMetadata?: { [key: string]: string | undefined } | undefined;
}
export interface AdminConfirmSignUpResponse {}
export type AttributeNameType = string;
export type AttributeValueType = redacted.Redacted<string>;
export interface AttributeType {
  Name: string;
  Value?: redacted.Redacted<string> | undefined;
}
export type AttributeListType = AttributeType[];
export type PasswordType = redacted.Redacted<string>;
export type ForceAliasCreation = boolean;
export type MessageActionType = "RESEND" | "SUPPRESS" | (string & {});
export type DeliveryMediumType = "SMS" | "EMAIL" | (string & {});
export type DeliveryMediumListType = DeliveryMediumType[];
export interface AdminCreateUserRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
  UserAttributes?: AttributeType[] | undefined;
  ValidationData?: AttributeType[] | undefined;
  TemporaryPassword?: redacted.Redacted<string> | undefined;
  ForceAliasCreation?: boolean | undefined;
  MessageAction?: MessageActionType | undefined;
  DesiredDeliveryMediums?: DeliveryMediumType[] | undefined;
  ClientMetadata?: { [key: string]: string | undefined } | undefined;
}
export type UserStatusType =
  | "UNCONFIRMED"
  | "CONFIRMED"
  | "ARCHIVED"
  | "COMPROMISED"
  | "UNKNOWN"
  | "RESET_REQUIRED"
  | "FORCE_CHANGE_PASSWORD"
  | "EXTERNAL_PROVIDER"
  | (string & {});
export interface MFAOptionType {
  DeliveryMedium?: DeliveryMediumType | undefined;
  AttributeName?: string | undefined;
}
export type MFAOptionListType = MFAOptionType[];
export interface UserType {
  Username?: redacted.Redacted<string> | undefined;
  Attributes?: AttributeType[] | undefined;
  UserCreateDate?: Date | undefined;
  UserLastModifiedDate?: Date | undefined;
  Enabled?: boolean | undefined;
  UserStatus?: UserStatusType | undefined;
  MFAOptions?: MFAOptionType[] | undefined;
}
export interface AdminCreateUserResponse {
  User?: UserType | undefined;
}
export interface AdminDeleteSoftwareTokenRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
}
export interface AdminDeleteSoftwareTokenResponse {}
export interface AdminDeleteUserRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
}
export interface AdminDeleteUserResponse {}
export type AttributeNameListType = string[];
export interface AdminDeleteUserAttributesRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
  UserAttributeNames: string[];
}
export interface AdminDeleteUserAttributesResponse {}
export type ProviderNameType = string;
export interface ProviderUserIdentifierType {
  ProviderName?: string | undefined;
  ProviderAttributeName?: string | undefined;
  ProviderAttributeValue?: string | undefined;
}
export interface AdminDisableProviderForUserRequest {
  UserPoolId: string;
  User: ProviderUserIdentifierType;
}
export interface AdminDisableProviderForUserResponse {}
export interface AdminDisableUserRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
}
export interface AdminDisableUserResponse {}
export interface AdminEnableUserRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
}
export interface AdminEnableUserResponse {}
export type DeviceKeyType = string;
export interface AdminForgetDeviceRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
  DeviceKey: string;
}
export interface AdminForgetDeviceResponse {}
export interface AdminGetDeviceRequest {
  DeviceKey: string;
  UserPoolId: string;
  Username: redacted.Redacted<string>;
}
export interface DeviceType {
  DeviceKey?: string | undefined;
  DeviceAttributes?: AttributeType[] | undefined;
  DeviceCreateDate?: Date | undefined;
  DeviceLastModifiedDate?: Date | undefined;
  DeviceLastAuthenticatedDate?: Date | undefined;
}
export interface AdminGetDeviceResponse {
  Device: DeviceType;
}
export interface AdminGetUserRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
}
export type UserMFASettingListType = string[];
export interface AdminGetUserResponse {
  Username: redacted.Redacted<string>;
  UserAttributes?: AttributeType[] | undefined;
  UserCreateDate?: Date | undefined;
  UserLastModifiedDate?: Date | undefined;
  Enabled?: boolean | undefined;
  UserStatus?: UserStatusType | undefined;
  MFAOptions?: MFAOptionType[] | undefined;
  PreferredMfaSetting?: string | undefined;
  UserMFASettingList?: string[] | undefined;
}
export interface AdminGetUserAuthFactorsRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
}
export type AuthFactorType =
  | "PASSWORD"
  | "EMAIL_OTP"
  | "SMS_OTP"
  | "WEB_AUTHN"
  | "SOFTWARE_TOKEN"
  | (string & {});
export type ConfiguredUserAuthFactorsListType = AuthFactorType[];
export interface AdminGetUserAuthFactorsResponse {
  Username: redacted.Redacted<string>;
  PreferredMfaSetting?: string | undefined;
  UserMFASettingList?: string[] | undefined;
  ConfiguredUserAuthFactors?: AuthFactorType[] | undefined;
}
export type AuthFlowType =
  | "USER_SRP_AUTH"
  | "REFRESH_TOKEN_AUTH"
  | "REFRESH_TOKEN"
  | "CUSTOM_AUTH"
  | "ADMIN_NO_SRP_AUTH"
  | "USER_PASSWORD_AUTH"
  | "ADMIN_USER_PASSWORD_AUTH"
  | "USER_AUTH"
  | (string & {});
export type AuthParametersType = { [key: string]: redacted.Redacted<string> | undefined };
export interface AnalyticsMetadataType {
  AnalyticsEndpointId?: string | undefined;
}
export interface HttpHeader {
  headerName?: string | undefined;
  headerValue?: string | undefined;
}
export type HttpHeaderList = HttpHeader[];
export interface ContextDataType {
  IpAddress: string;
  ServerName: string;
  ServerPath: string;
  HttpHeaders: HttpHeader[];
  EncodedData?: string | undefined;
}
export type SessionType = redacted.Redacted<string>;
export interface AdminInitiateAuthRequest {
  UserPoolId: string;
  ClientId: redacted.Redacted<string>;
  AuthFlow: AuthFlowType;
  AuthParameters?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  ClientMetadata?: { [key: string]: string | undefined } | undefined;
  AnalyticsMetadata?: AnalyticsMetadataType | undefined;
  ContextData?: ContextDataType | undefined;
  Session?: redacted.Redacted<string> | undefined;
}
export type ChallengeNameType =
  | "SMS_MFA"
  | "EMAIL_OTP"
  | "SOFTWARE_TOKEN_MFA"
  | "SELECT_MFA_TYPE"
  | "MFA_SETUP"
  | "PASSWORD_VERIFIER"
  | "CUSTOM_CHALLENGE"
  | "SELECT_CHALLENGE"
  | "DEVICE_SRP_AUTH"
  | "DEVICE_PASSWORD_VERIFIER"
  | "ADMIN_NO_SRP_AUTH"
  | "NEW_PASSWORD_REQUIRED"
  | "SMS_OTP"
  | "PASSWORD"
  | "WEB_AUTHN"
  | "PASSWORD_SRP"
  | (string & {});
export type ChallengeParametersType = { [key: string]: string | undefined };
export type TokenModelType = redacted.Redacted<string>;
export type IntegerType = number;
export interface NewDeviceMetadataType {
  DeviceKey?: string | undefined;
  DeviceGroupKey?: string | undefined;
}
export interface AuthenticationResultType {
  AccessToken?: redacted.Redacted<string> | undefined;
  ExpiresIn?: number | undefined;
  TokenType?: string | undefined;
  RefreshToken?: redacted.Redacted<string> | undefined;
  IdToken?: redacted.Redacted<string> | undefined;
  NewDeviceMetadata?: NewDeviceMetadataType | undefined;
}
export type AvailableChallengeListType = ChallengeNameType[];
export interface AdminInitiateAuthResponse {
  ChallengeName?: ChallengeNameType | undefined;
  Session?: redacted.Redacted<string> | undefined;
  ChallengeParameters?: { [key: string]: string | undefined } | undefined;
  AuthenticationResult?: AuthenticationResultType | undefined;
  AvailableChallenges?: ChallengeNameType[] | undefined;
}
export interface AdminLinkProviderForUserRequest {
  UserPoolId: string;
  DestinationUser: ProviderUserIdentifierType;
  SourceUser: ProviderUserIdentifierType;
}
export interface AdminLinkProviderForUserResponse {}
export type QueryLimitType = number;
export type SearchPaginationTokenType = string;
export interface AdminListDevicesRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
  Limit?: number | undefined;
  PaginationToken?: string | undefined;
}
export type DeviceListType = DeviceType[];
export interface AdminListDevicesResponse {
  Devices?: DeviceType[] | undefined;
  PaginationToken?: string | undefined;
}
export type PaginationKey = string;
export interface AdminListGroupsForUserRequest {
  Username: redacted.Redacted<string>;
  UserPoolId: string;
  Limit?: number | undefined;
  NextToken?: string | undefined;
}
export type DescriptionType = string;
export type ArnType = string;
export type PrecedenceType = number;
export interface GroupType {
  GroupName?: string | undefined;
  UserPoolId?: string | undefined;
  Description?: string | undefined;
  RoleArn?: string | undefined;
  Precedence?: number | undefined;
  LastModifiedDate?: Date | undefined;
  CreationDate?: Date | undefined;
}
export type GroupListType = GroupType[];
export interface AdminListGroupsForUserResponse {
  Groups?: GroupType[] | undefined;
  NextToken?: string | undefined;
}
export interface AdminListUserAuthEventsRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type EventType =
  | "SignIn"
  | "SignUp"
  | "ForgotPassword"
  | "PasswordChange"
  | "ResendCode"
  | (string & {});
export type EventResponseType = "Pass" | "Fail" | "InProgress" | (string & {});
export type RiskDecisionType = "NoRisk" | "AccountTakeover" | "Block" | (string & {});
export type RiskLevelType = "Low" | "Medium" | "High" | (string & {});
export type WrappedBooleanType = boolean;
export interface EventRiskType {
  RiskDecision?: RiskDecisionType | undefined;
  RiskLevel?: RiskLevelType | undefined;
  CompromisedCredentialsDetected?: boolean | undefined;
}
export type ChallengeName = "Password" | "Mfa" | (string & {});
export type ChallengeResponse = "Success" | "Failure" | (string & {});
export interface ChallengeResponseType {
  ChallengeName?: ChallengeName | undefined;
  ChallengeResponse?: ChallengeResponse | undefined;
}
export type ChallengeResponseListType = ChallengeResponseType[];
export interface EventContextDataType {
  IpAddress?: string | undefined;
  DeviceName?: string | undefined;
  Timezone?: string | undefined;
  City?: string | undefined;
  Country?: string | undefined;
}
export type FeedbackValueType = "Valid" | "Invalid" | (string & {});
export interface EventFeedbackType {
  FeedbackValue: FeedbackValueType;
  Provider: string;
  FeedbackDate?: Date | undefined;
}
export interface AuthEventType {
  EventId?: string | undefined;
  EventType?: EventType | undefined;
  CreationDate?: Date | undefined;
  EventResponse?: EventResponseType | undefined;
  EventRisk?: EventRiskType | undefined;
  ChallengeResponses?: ChallengeResponseType[] | undefined;
  EventContextData?: EventContextDataType | undefined;
  EventFeedback?: EventFeedbackType | undefined;
}
export type AuthEventsType = AuthEventType[];
export interface AdminListUserAuthEventsResponse {
  AuthEvents?: AuthEventType[] | undefined;
  NextToken?: string | undefined;
}
export interface AdminListUserSessionsRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
  NextToken?: string | undefined;
}
export type SessionIdType = string;
export type SessionTypeType = "TOKEN" | "SSO" | (string & {});
export type SessionDeviceType = string;
export type SessionIpAddressType = redacted.Redacted<string>;
export type SessionLocationCityType = string;
export type SessionLocationCountryType = string;
export interface SessionLocationType {
  City?: string | undefined;
  Country?: string | undefined;
}
export interface SessionDescriptionType {
  SessionId?: string | undefined;
  SessionType?: SessionTypeType | undefined;
  ClientId?: redacted.Redacted<string> | undefined;
  CreateDate?: Date | undefined;
  LastActiveDate?: Date | undefined;
  DeviceType?: string | undefined;
  LastIPAddress?: redacted.Redacted<string> | undefined;
  LastLocation?: SessionLocationType | undefined;
  OriginSessionId?: string | undefined;
  IsCurrentSession?: boolean | undefined;
}
export type SessionsListType = SessionDescriptionType[];
export interface AdminListUserSessionsResponse {
  Sessions?: SessionDescriptionType[] | undefined;
  NextToken?: string | undefined;
}
export interface AdminRemoveUserFromGroupRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
  GroupName: string;
}
export interface AdminRemoveUserFromGroupResponse {}
export type AdminResetUserPasswordMessageActionType = "SEND" | "SUPPRESS" | (string & {});
export interface AdminResetUserPasswordRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
  ClientMetadata?: { [key: string]: string | undefined } | undefined;
  MessageAction?: AdminResetUserPasswordMessageActionType | undefined;
}
export interface AdminResetUserPasswordResponse {}
export type ChallengeResponsesType = { [key: string]: redacted.Redacted<string> | undefined };
export interface AdminRespondToAuthChallengeRequest {
  UserPoolId: string;
  ClientId: redacted.Redacted<string>;
  ChallengeName: ChallengeNameType;
  ChallengeResponses?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  Session?: redacted.Redacted<string> | undefined;
  AnalyticsMetadata?: AnalyticsMetadataType | undefined;
  ContextData?: ContextDataType | undefined;
  ClientMetadata?: { [key: string]: string | undefined } | undefined;
}
export interface AdminRespondToAuthChallengeResponse {
  ChallengeName?: ChallengeNameType | undefined;
  Session?: redacted.Redacted<string> | undefined;
  ChallengeParameters?: { [key: string]: string | undefined } | undefined;
  AuthenticationResult?: AuthenticationResultType | undefined;
  AvailableChallenges?: ChallengeNameType[] | undefined;
}
export type RevokeAssociatedSessionsType = "NONE" | "LINKED" | (string & {});
export interface AdminRevokeUserSessionRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
  SessionId: string;
  RevokeAssociatedSessions?: RevokeAssociatedSessionsType | undefined;
}
export interface AdminRevokeUserSessionResponse {}
export interface SMSMfaSettingsType {
  Enabled?: boolean | undefined;
  PreferredMfa?: boolean | undefined;
}
export interface SoftwareTokenMfaSettingsType {
  Enabled?: boolean | undefined;
  PreferredMfa?: boolean | undefined;
}
export interface EmailMfaSettingsType {
  Enabled?: boolean | undefined;
  PreferredMfa?: boolean | undefined;
}
export interface WebAuthnMfaSettingsType {
  Enabled?: boolean | undefined;
}
export interface AdminSetUserMFAPreferenceRequest {
  SMSMfaSettings?: SMSMfaSettingsType | undefined;
  SoftwareTokenMfaSettings?: SoftwareTokenMfaSettingsType | undefined;
  EmailMfaSettings?: EmailMfaSettingsType | undefined;
  WebAuthnMfaSettings?: WebAuthnMfaSettingsType | undefined;
  Username: redacted.Redacted<string>;
  UserPoolId: string;
}
export interface AdminSetUserMFAPreferenceResponse {}
export interface AdminSetUserPasswordRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
  Password: redacted.Redacted<string>;
  Permanent?: boolean | undefined;
}
export interface AdminSetUserPasswordResponse {}
export interface AdminSetUserSettingsRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
  MFAOptions: MFAOptionType[];
}
export interface AdminSetUserSettingsResponse {}
export type EventIdType = string;
export interface AdminUpdateAuthEventFeedbackRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
  EventId: string;
  FeedbackValue: FeedbackValueType;
}
export interface AdminUpdateAuthEventFeedbackResponse {}
export type DeviceRememberedStatusType = "remembered" | "not_remembered" | (string & {});
export interface AdminUpdateDeviceStatusRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
  DeviceKey: string;
  DeviceRememberedStatus?: DeviceRememberedStatusType | undefined;
}
export interface AdminUpdateDeviceStatusResponse {}
export interface AdminUpdateUserAttributesRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
  UserAttributes: AttributeType[];
  ClientMetadata?: { [key: string]: string | undefined } | undefined;
}
export interface AdminUpdateUserAttributesResponse {}
export interface AdminUserGlobalSignOutRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
}
export interface AdminUserGlobalSignOutResponse {}
export type ManagedLoginBrandingIdType = string;
export interface AssociateManagedLoginBrandingRequest {
  UserPoolId: string;
  ManagedLoginBrandingId: string;
  ClientId: redacted.Redacted<string>;
}
export interface ManagedLoginBrandingAssociationType {
  UserPoolId: string;
  ManagedLoginBrandingId: string;
  ClientId: redacted.Redacted<string>;
  CreationDate: Date;
}
export interface AssociateManagedLoginBrandingResponse {
  ManagedLoginBrandingAssociation: ManagedLoginBrandingAssociationType;
}
export interface AssociateSoftwareTokenRequest {
  AccessToken?: redacted.Redacted<string> | undefined;
  Session?: redacted.Redacted<string> | undefined;
}
export type SecretCodeType = redacted.Redacted<string>;
export interface AssociateSoftwareTokenResponse {
  SecretCode?: redacted.Redacted<string> | undefined;
  Session?: redacted.Redacted<string> | undefined;
}
export type TermsIdType = string;
export interface AssociateTermsRequest {
  UserPoolId: string;
  TermsId: string;
  ClientId: redacted.Redacted<string>;
}
export interface TermsAssociationType {
  UserPoolId: string;
  TermsId: string;
  ClientId: redacted.Redacted<string>;
  CreationDate: Date;
}
export interface AssociateTermsResponse {
  TermsAssociation: TermsAssociationType;
}
export type RestoreIdType = string;
export interface CancelPointInTimeRecoveryRequest {
  UserPoolId: string;
  RestoreId: string;
}
export type RestoreStatusType =
  | "PREVIEW_GENERATING"
  | "PREVIEW_GENERATED"
  | "PREVIEW_CANCELLED"
  | "PREVIEW_GENERATION_FAILED"
  | "PREVIEW_EXPIRED"
  | "RESTORING"
  | "RESTORE_COMPLETED"
  | "TEMPORARY_INTERNAL_ERROR_SEE_SUPPORT_CASE"
  | "AWS_ABORTED"
  | (string & {});
export type LongType = number;
export interface RestorePreviewType {
  Entity?: string | undefined;
  CreateCount?: number | undefined;
  UpdateCount?: number | undefined;
  DeleteCount?: number | undefined;
}
export type RestorePreviewListType = RestorePreviewType[];
export interface RestorationType {
  RestoreId?: string | undefined;
  RestoreStatus?: RestoreStatusType | undefined;
  RestoreTimestamp?: Date | undefined;
  TriggerTimestamp?: Date | undefined;
  RestorePreview?: RestorePreviewType[] | undefined;
}
export interface CancelPointInTimeRecoveryResponse {
  Restoration?: RestorationType | undefined;
}
export interface ChangePasswordRequest {
  PreviousPassword?: redacted.Redacted<string> | undefined;
  ProposedPassword: redacted.Redacted<string>;
  AccessToken: redacted.Redacted<string>;
}
export interface ChangePasswordResponse {}
export type Document = unknown;
export interface CompleteWebAuthnRegistrationRequest {
  AccessToken: redacted.Redacted<string>;
  Credential: any;
}
export interface CompleteWebAuthnRegistrationResponse {}
export interface DeviceSecretVerifierConfigType {
  PasswordVerifier?: redacted.Redacted<string> | undefined;
  Salt?: string | undefined;
}
export type DeviceNameType = string;
export interface ConfirmDeviceRequest {
  AccessToken: redacted.Redacted<string>;
  DeviceKey: string;
  DeviceSecretVerifierConfig?: DeviceSecretVerifierConfigType | undefined;
  DeviceName?: string | undefined;
}
export interface ConfirmDeviceResponse {
  UserConfirmationNecessary?: boolean | undefined;
}
export type SecretHashType = redacted.Redacted<string>;
export type ConfirmationCodeType = string;
export interface UserContextDataType {
  IpAddress?: redacted.Redacted<string> | undefined;
  EncodedData?: redacted.Redacted<string> | undefined;
}
export interface ConfirmForgotPasswordRequest {
  ClientId: redacted.Redacted<string>;
  SecretHash?: redacted.Redacted<string> | undefined;
  Username: redacted.Redacted<string>;
  ConfirmationCode: redacted.Redacted<string>;
  Password: redacted.Redacted<string>;
  AnalyticsMetadata?: AnalyticsMetadataType | undefined;
  UserContextData?: UserContextDataType | undefined;
  ClientMetadata?: { [key: string]: string | undefined } | undefined;
}
export interface ConfirmForgotPasswordResponse {}
export interface ConfirmSignUpRequest {
  ClientId: redacted.Redacted<string>;
  SecretHash?: redacted.Redacted<string> | undefined;
  Username: redacted.Redacted<string>;
  ConfirmationCode: redacted.Redacted<string>;
  ForceAliasCreation?: boolean | undefined;
  AnalyticsMetadata?: AnalyticsMetadataType | undefined;
  UserContextData?: UserContextDataType | undefined;
  ClientMetadata?: { [key: string]: string | undefined } | undefined;
  Session?: redacted.Redacted<string> | undefined;
}
export interface ConfirmSignUpResponse {
  Session?: redacted.Redacted<string> | undefined;
}
export type CIMDPolicyNameType = string;
export type CacheDurationType = number;
export type URLPatternType = string;
export type URLPatternListType = string[];
export interface CreateCIMDPolicyRequest {
  UserPoolId: string;
  ClientId: redacted.Redacted<string>;
  PolicyName: string;
  CacheDuration?: number | undefined;
  URLPatterns: string[];
}
export type CIMDPolicyIdType = string;
export interface CIMDPolicyType {
  UserPoolId: string;
  CIMDPolicyId: string;
  ClientId?: redacted.Redacted<string> | undefined;
  PolicyName: string;
  CacheDuration?: number | undefined;
  URLPatterns?: string[] | undefined;
  CreationDate?: Date | undefined;
  LastModifiedDate?: Date | undefined;
}
export interface CreateCIMDPolicyResponse {
  CIMDPolicy: CIMDPolicyType;
}
export interface CreateGroupRequest {
  GroupName: string;
  UserPoolId: string;
  Description?: string | undefined;
  RoleArn?: string | undefined;
  Precedence?: number | undefined;
}
export interface CreateGroupResponse {
  Group?: GroupType | undefined;
}
export type ProviderNameTypeV2 = string;
export type IdentityProviderTypeType =
  | "SAML"
  | "Facebook"
  | "Google"
  | "LoginWithAmazon"
  | "SignInWithApple"
  | "OIDC"
  | (string & {});
export type ProviderDetailsType = { [key: string]: string | undefined };
export type AttributeMappingKeyType = string;
export type AttributeMappingType = { [key: string]: string | undefined };
export type IdpIdentifierType = string;
export type IdpIdentifiersListType = string[];
export type AcrMappingKeyType = string;
export type AcrValueType = string;
export type AcrMappingType = { [key: string]: string | undefined };
export interface CreateIdentityProviderRequest {
  UserPoolId: string;
  ProviderName: string;
  ProviderType: IdentityProviderTypeType;
  ProviderDetails: { [key: string]: string | undefined };
  AttributeMapping?: { [key: string]: string | undefined } | undefined;
  IdpIdentifiers?: string[] | undefined;
  AcrMapping?: { [key: string]: string | undefined } | undefined;
}
export interface IdentityProviderType {
  UserPoolId?: string | undefined;
  ProviderName?: string | undefined;
  ProviderType?: IdentityProviderTypeType | undefined;
  ProviderDetails?: { [key: string]: string | undefined } | undefined;
  AttributeMapping?: { [key: string]: string | undefined } | undefined;
  IdpIdentifiers?: string[] | undefined;
  AcrMapping?: { [key: string]: string | undefined } | undefined;
  LastModifiedDate?: Date | undefined;
  CreationDate?: Date | undefined;
}
export interface CreateIdentityProviderResponse {
  IdentityProvider: IdentityProviderType;
}
export type OptionalClientIdType = string;
export type ManagedLoginBrandingNameType = string;
export type AssetCategoryType =
  | "FAVICON_ICO"
  | "FAVICON_SVG"
  | "EMAIL_GRAPHIC"
  | "SMS_GRAPHIC"
  | "AUTH_APP_GRAPHIC"
  | "PASSWORD_GRAPHIC"
  | "PASSKEY_GRAPHIC"
  | "PAGE_HEADER_LOGO"
  | "PAGE_HEADER_BACKGROUND"
  | "PAGE_FOOTER_LOGO"
  | "PAGE_FOOTER_BACKGROUND"
  | "PAGE_BACKGROUND"
  | "FORM_BACKGROUND"
  | "FORM_LOGO"
  | "IDP_BUTTON_ICON"
  | (string & {});
export type ColorSchemeModeType = "LIGHT" | "DARK" | "DYNAMIC" | (string & {});
export type AssetExtensionType = "ICO" | "JPEG" | "PNG" | "SVG" | "WEBP" | (string & {});
export type AssetBytesType = Uint8Array;
export type ResourceIdType = string;
export interface AssetType {
  Category: AssetCategoryType;
  ColorMode: ColorSchemeModeType;
  Extension: AssetExtensionType;
  Bytes?: Uint8Array | undefined;
  ResourceId?: string | undefined;
}
export type AssetListType = AssetType[];
export interface CreateManagedLoginBrandingRequest {
  UserPoolId: string;
  ClientId?: string | undefined;
  ManagedLoginBrandingName?: string | undefined;
  UseCognitoProvidedValues?: boolean | undefined;
  Settings?: any | undefined;
  Assets?: AssetType[] | undefined;
}
export interface ManagedLoginBrandingType {
  ManagedLoginBrandingId?: string | undefined;
  ManagedLoginBrandingName?: string | undefined;
  UserPoolId?: string | undefined;
  UseCognitoProvidedValues?: boolean | undefined;
  Settings?: any | undefined;
  Assets?: AssetType[] | undefined;
  CreationDate?: Date | undefined;
  LastModifiedDate?: Date | undefined;
}
export interface CreateManagedLoginBrandingResponse {
  ManagedLoginBranding?: ManagedLoginBrandingType | undefined;
}
export type ResourceServerIdentifierType = string;
export type ResourceServerNameType = string;
export type ResourceServerScopeNameType = string;
export type ResourceServerScopeDescriptionType = string;
export interface ResourceServerScopeType {
  ScopeName: string;
  ScopeDescription: string;
}
export type ResourceServerScopeListType = ResourceServerScopeType[];
export interface CreateResourceServerRequest {
  UserPoolId: string;
  Identifier: string;
  Name: string;
  Scopes?: ResourceServerScopeType[] | undefined;
}
export type ResourceServerManagedByType = "COGNITO" | (string & {});
export interface ResourceServerType {
  UserPoolId?: string | undefined;
  Identifier?: string | undefined;
  Name?: string | undefined;
  Scopes?: ResourceServerScopeType[] | undefined;
  ManagedBy?: ResourceServerManagedByType | undefined;
}
export interface CreateResourceServerResponse {
  ResourceServer: ResourceServerType;
}
export type TermsNameType = string;
export type TermsSourceType = "LINK" | (string & {});
export type TermsEnforcementType = "NONE" | (string & {});
export type LanguageIdType = string;
export type LinkUrlType = string;
export type LinksType = { [key: string]: string | undefined };
export interface CreateTermsRequest {
  UserPoolId: string;
  ClientId?: string | undefined;
  TermsName: string;
  TermsSource: TermsSourceType;
  Enforcement: TermsEnforcementType;
  Links?: { [key: string]: string | undefined } | undefined;
}
export interface TermsType {
  TermsId: string;
  UserPoolId: string;
  ClientId?: string | undefined;
  TermsName: string;
  TermsSource: TermsSourceType;
  Enforcement: TermsEnforcementType;
  Links: { [key: string]: string | undefined };
  CreationDate: Date;
  LastModifiedDate: Date;
}
export interface CreateTermsResponse {
  Terms?: TermsType | undefined;
}
export type UserImportJobNameType = string;
export type PasswordHashingAlgorithmType =
  | "BCRYPT"
  | "SCRYPT"
  | "ARGON2ID"
  | "PBKDF2_SHA256"
  | (string & {});
export interface CreateUserImportJobRequest {
  JobName: string;
  UserPoolId: string;
  CloudWatchLogsRoleArn: string;
  PasswordHashingAlgorithm?: PasswordHashingAlgorithmType | undefined;
}
export type UserImportJobIdType = string;
export type PreSignedUrlType = string;
export type UserImportJobStatusType =
  | "Created"
  | "Pending"
  | "InProgress"
  | "Stopping"
  | "Expired"
  | "Stopped"
  | "Failed"
  | "Succeeded"
  | (string & {});
export type CompletionMessageType = string;
export interface UserImportJobType {
  JobName?: string | undefined;
  JobId?: string | undefined;
  UserPoolId?: string | undefined;
  PreSignedUrl?: string | undefined;
  CreationDate?: Date | undefined;
  StartDate?: Date | undefined;
  CompletionDate?: Date | undefined;
  Status?: UserImportJobStatusType | undefined;
  CloudWatchLogsRoleArn?: string | undefined;
  ImportedUsers?: number | undefined;
  SkippedUsers?: number | undefined;
  FailedUsers?: number | undefined;
  CompletionMessage?: string | undefined;
  PasswordHashingAlgorithm?: PasswordHashingAlgorithmType | undefined;
}
export interface CreateUserImportJobResponse {
  UserImportJob?: UserImportJobType | undefined;
}
export type UserPoolNameType = string;
export type PasswordPolicyMinLengthType = number;
export type PasswordHistorySizeType = number;
export type TemporaryPasswordValidityDaysType = number;
export interface PasswordPolicyType {
  MinimumLength?: number | undefined;
  RequireUppercase?: boolean | undefined;
  RequireLowercase?: boolean | undefined;
  RequireNumbers?: boolean | undefined;
  RequireSymbols?: boolean | undefined;
  PasswordHistorySize?: number | undefined;
  TemporaryPasswordValidityDays?: number | undefined;
}
export type AllowedFirstAuthFactorsListType = AuthFactorType[];
export interface SignInPolicyType {
  AllowedFirstAuthFactors?: AuthFactorType[] | undefined;
}
export interface UserPoolPolicyType {
  PasswordPolicy?: PasswordPolicyType | undefined;
  SignInPolicy?: SignInPolicyType | undefined;
}
export type DeletionProtectionType = "ACTIVE" | "INACTIVE" | (string & {});
export type PreTokenGenerationLambdaVersionType = "V1_0" | "V2_0" | "V3_0" | (string & {});
export interface PreTokenGenerationVersionConfigType {
  LambdaVersion: PreTokenGenerationLambdaVersionType;
  LambdaArn: string;
}
export type CustomSMSSenderLambdaVersionType = "V1_0" | (string & {});
export interface CustomSMSLambdaVersionConfigType {
  LambdaVersion: CustomSMSSenderLambdaVersionType;
  LambdaArn: string;
}
export type CustomEmailSenderLambdaVersionType = "V1_0" | (string & {});
export interface CustomEmailLambdaVersionConfigType {
  LambdaVersion: CustomEmailSenderLambdaVersionType;
  LambdaArn: string;
}
export type InboundFederationLambdaVersionType = "V1_0" | (string & {});
export interface InboundFederationLambdaType {
  LambdaVersion: InboundFederationLambdaVersionType;
  LambdaArn: string;
}
export interface LambdaConfigType {
  PreSignUp?: string | undefined;
  CustomMessage?: string | undefined;
  PostConfirmation?: string | undefined;
  PreAuthentication?: string | undefined;
  PostAuthentication?: string | undefined;
  DefineAuthChallenge?: string | undefined;
  CreateAuthChallenge?: string | undefined;
  VerifyAuthChallengeResponse?: string | undefined;
  PreTokenGeneration?: string | undefined;
  UserMigration?: string | undefined;
  PreTokenGenerationConfig?: PreTokenGenerationVersionConfigType | undefined;
  CustomSMSSender?: CustomSMSLambdaVersionConfigType | undefined;
  CustomEmailSender?: CustomEmailLambdaVersionConfigType | undefined;
  KMSKeyID?: string | undefined;
  InboundFederation?: InboundFederationLambdaType | undefined;
}
export type VerifiedAttributeType = "phone_number" | "email" | (string & {});
export type VerifiedAttributesListType = VerifiedAttributeType[];
export type AliasAttributeType = "phone_number" | "email" | "preferred_username" | (string & {});
export type AliasAttributesListType = AliasAttributeType[];
export type UsernameAttributeType = "phone_number" | "email" | (string & {});
export type UsernameAttributesListType = UsernameAttributeType[];
export type SmsVerificationMessageType = string;
export type EmailVerificationMessageType = string;
export type EmailVerificationSubjectType = string;
export type EmailVerificationMessageByLinkType = string;
export type EmailVerificationSubjectByLinkType = string;
export type DefaultEmailOptionType = "CONFIRM_WITH_LINK" | "CONFIRM_WITH_CODE" | (string & {});
export interface VerificationMessageTemplateType {
  SmsMessage?: string | undefined;
  EmailMessage?: string | undefined;
  EmailSubject?: string | undefined;
  EmailMessageByLink?: string | undefined;
  EmailSubjectByLink?: string | undefined;
  DefaultEmailOption?: DefaultEmailOptionType | undefined;
}
export type UserPoolMfaType = "OFF" | "ON" | "OPTIONAL" | (string & {});
export type AttributesRequireVerificationBeforeUpdateType = VerifiedAttributeType[];
export interface UserAttributeUpdateSettingsType {
  AttributesRequireVerificationBeforeUpdate?: VerifiedAttributeType[] | undefined;
}
export interface DeviceConfigurationType {
  ChallengeRequiredOnNewDevice?: boolean | undefined;
  DeviceOnlyRememberedOnUserPrompt?: boolean | undefined;
}
export type EmailAddressType = string;
export type EmailSendingAccountType = "COGNITO_DEFAULT" | "DEVELOPER" | (string & {});
export type SESConfigurationSet = string;
export interface EmailConfigurationType {
  SourceArn?: string | undefined;
  ReplyToEmailAddress?: string | undefined;
  EmailSendingAccount?: EmailSendingAccountType | undefined;
  From?: string | undefined;
  ConfigurationSet?: string | undefined;
}
export type OptionalArnType = string;
export type RegionCodeType = string;
export interface EumsSmsConfigurationType {
  CallerArn: string;
  ExternalId?: string | undefined;
  OriginationIdentity?: string | undefined;
  ConfigurationSetName?: string | undefined;
  InEntityId?: string | undefined;
  InTemplateId?: string | undefined;
  Region?: string | undefined;
}
export interface SmsConfigurationType {
  SnsCallerArn?: string | undefined;
  ExternalId?: string | undefined;
  SnsRegion?: string | undefined;
  EumsSms?: EumsSmsConfigurationType | undefined;
}
export type TagKeysType = string;
export type TagValueType = string;
export type UserPoolTagsType = { [key: string]: string | undefined };
export type AdminCreateUserUnusedAccountValidityDaysType = number;
export type SmsInviteMessageType = string;
export type EmailInviteMessageType = string;
export interface MessageTemplateType {
  SMSMessage?: string | undefined;
  EmailMessage?: string | undefined;
  EmailSubject?: string | undefined;
}
export interface AdminCreateUserConfigType {
  AllowAdminCreateUserOnly?: boolean | undefined;
  UnusedAccountValidityDays?: number | undefined;
  InviteMessageTemplate?: MessageTemplateType | undefined;
}
export type SchemaAttributesListType = SchemaAttributeType[];
export type AdvancedSecurityModeType = "OFF" | "AUDIT" | "ENFORCED" | (string & {});
export type AdvancedSecurityEnabledModeType = "AUDIT" | "ENFORCED" | (string & {});
export interface AdvancedSecurityAdditionalFlowsType {
  CustomAuthMode?: AdvancedSecurityEnabledModeType | undefined;
}
export interface UserPoolAddOnsType {
  AdvancedSecurityMode: AdvancedSecurityModeType;
  AdvancedSecurityAdditionalFlows?: AdvancedSecurityAdditionalFlowsType | undefined;
}
export type StatusType = "Enabled" | "Disabled" | (string & {});
export type OAuthFlowType = "code" | "implicit" | "client_credentials" | (string & {});
export type OAuthFlowsType = OAuthFlowType[];
export type ScopeType = string;
export type ScopeListType = string[];
export interface DcrConfigurationType {
  EnableStatus?: StatusType | undefined;
  OpenDcrEnabled?: boolean | undefined;
  AuthenticatedGrantTypes?: OAuthFlowType[] | undefined;
  OpenDcrGrantTypes?: OAuthFlowType[] | undefined;
  AllowedScopes?: string[] | undefined;
}
export interface UsernameConfigurationType {
  CaseSensitive: boolean;
}
export type PriorityType = number;
export type RecoveryOptionNameType =
  | "verified_email"
  | "verified_phone_number"
  | "admin_only"
  | (string & {});
export interface RecoveryOptionType {
  Priority: number;
  Name: RecoveryOptionNameType;
}
export type RecoveryMechanismsType = RecoveryOptionType[];
export interface AccountRecoverySettingType {
  RecoveryMechanisms?: RecoveryOptionType[] | undefined;
}
export type UserPoolTierType = "LITE" | "ESSENTIALS" | "PLUS" | (string & {});
export type EncryptionKeyType = "AWS_OWNED_KEY" | "CUSTOMER_MANAGED_KEY" | (string & {});
export type EncryptionKeyArnType = string;
export interface KeyConfigurationType {
  KeyType?: EncryptionKeyType | undefined;
  KmsKeyArn?: string | undefined;
}
export type IssuerType = "ORIGINAL" | "UPDATED" | (string & {});
export interface IssuerConfigurationType {
  Type?: IssuerType | undefined;
}
export type AcrLevelKeyType = string;
export interface AcrLevelConfigType {
  AcrValue: string;
}
export type AcrConfigurationType = { [key: string]: AcrLevelConfigType | undefined };
export interface CreateUserPoolRequest {
  PoolName: string;
  Policies?: UserPoolPolicyType | undefined;
  DeletionProtection?: DeletionProtectionType | undefined;
  LambdaConfig?: LambdaConfigType | undefined;
  AutoVerifiedAttributes?: VerifiedAttributeType[] | undefined;
  AliasAttributes?: AliasAttributeType[] | undefined;
  UsernameAttributes?: UsernameAttributeType[] | undefined;
  SmsVerificationMessage?: string | undefined;
  EmailVerificationMessage?: string | undefined;
  EmailVerificationSubject?: string | undefined;
  VerificationMessageTemplate?: VerificationMessageTemplateType | undefined;
  SmsAuthenticationMessage?: string | undefined;
  MfaConfiguration?: UserPoolMfaType | undefined;
  UserAttributeUpdateSettings?: UserAttributeUpdateSettingsType | undefined;
  DeviceConfiguration?: DeviceConfigurationType | undefined;
  EmailConfiguration?: EmailConfigurationType | undefined;
  SmsConfiguration?: SmsConfigurationType | undefined;
  UserPoolTags?: { [key: string]: string | undefined } | undefined;
  AdminCreateUserConfig?: AdminCreateUserConfigType | undefined;
  Schema?: SchemaAttributeType[] | undefined;
  UserPoolAddOns?: UserPoolAddOnsType | undefined;
  DcrConfiguration?: DcrConfigurationType | undefined;
  UsernameConfiguration?: UsernameConfigurationType | undefined;
  AccountRecoverySetting?: AccountRecoverySettingType | undefined;
  UserPoolTier?: UserPoolTierType | undefined;
  KeyConfiguration?: KeyConfigurationType | undefined;
  IssuerConfiguration?: IssuerConfigurationType | undefined;
  AcrConfiguration?: { [key: string]: AcrLevelConfigType | undefined } | undefined;
}
export type DomainType = string;
export interface UserPoolType {
  Id?: string | undefined;
  Name?: string | undefined;
  Policies?: UserPoolPolicyType | undefined;
  DeletionProtection?: DeletionProtectionType | undefined;
  LambdaConfig?: LambdaConfigType | undefined;
  Status?: StatusType | undefined;
  LastModifiedDate?: Date | undefined;
  CreationDate?: Date | undefined;
  SchemaAttributes?: SchemaAttributeType[] | undefined;
  AutoVerifiedAttributes?: VerifiedAttributeType[] | undefined;
  AliasAttributes?: AliasAttributeType[] | undefined;
  UsernameAttributes?: UsernameAttributeType[] | undefined;
  SmsVerificationMessage?: string | undefined;
  EmailVerificationMessage?: string | undefined;
  EmailVerificationSubject?: string | undefined;
  VerificationMessageTemplate?: VerificationMessageTemplateType | undefined;
  SmsAuthenticationMessage?: string | undefined;
  UserAttributeUpdateSettings?: UserAttributeUpdateSettingsType | undefined;
  MfaConfiguration?: UserPoolMfaType | undefined;
  DeviceConfiguration?: DeviceConfigurationType | undefined;
  EstimatedNumberOfUsers?: number | undefined;
  EmailConfiguration?: EmailConfigurationType | undefined;
  SmsConfiguration?: SmsConfigurationType | undefined;
  UserPoolTags?: { [key: string]: string | undefined } | undefined;
  SmsConfigurationFailure?: string | undefined;
  EmailConfigurationFailure?: string | undefined;
  Domain?: string | undefined;
  CustomDomain?: string | undefined;
  AdminCreateUserConfig?: AdminCreateUserConfigType | undefined;
  UserPoolAddOns?: UserPoolAddOnsType | undefined;
  DcrConfiguration?: DcrConfigurationType | undefined;
  UsernameConfiguration?: UsernameConfigurationType | undefined;
  Arn?: string | undefined;
  AccountRecoverySetting?: AccountRecoverySettingType | undefined;
  UserPoolTier?: UserPoolTierType | undefined;
  KeyConfiguration?: KeyConfigurationType | undefined;
  IssuerConfiguration?: IssuerConfigurationType | undefined;
  AcrConfiguration?: { [key: string]: AcrLevelConfigType | undefined } | undefined;
}
export interface CreateUserPoolResponse {
  UserPool?: UserPoolType | undefined;
}
export type ClientNameType = string;
export type GenerateSecret = boolean;
export type RefreshTokenValidityType = number;
export type AccessTokenValidityType = number;
export type IdTokenValidityType = number;
export type TimeUnitsType = "seconds" | "minutes" | "hours" | "days" | (string & {});
export interface TokenValidityUnitsType {
  AccessToken?: TimeUnitsType | undefined;
  IdToken?: TimeUnitsType | undefined;
  RefreshToken?: TimeUnitsType | undefined;
}
export type ClientPermissionType = string;
export type ClientPermissionListType = string[];
export type ExplicitAuthFlowsType =
  | "ADMIN_NO_SRP_AUTH"
  | "CUSTOM_AUTH_FLOW_ONLY"
  | "USER_PASSWORD_AUTH"
  | "ALLOW_ADMIN_USER_PASSWORD_AUTH"
  | "ALLOW_CUSTOM_AUTH"
  | "ALLOW_USER_PASSWORD_AUTH"
  | "ALLOW_USER_SRP_AUTH"
  | "ALLOW_REFRESH_TOKEN_AUTH"
  | "ALLOW_USER_AUTH"
  | "ALLOW_TOKEN_EXCHANGE_DELEGATION"
  | "ALLOW_TOKEN_EXCHANGE_IMPERSONATION"
  | (string & {});
export type ExplicitAuthFlowsListType = ExplicitAuthFlowsType[];
export type SupportedIdentityProvidersListType = string[];
export type RedirectUrlType = string;
export type CallbackURLsListType = string[];
export type LogoutURLsListType = string[];
export type HexStringType = string;
export interface AnalyticsConfigurationType {
  ApplicationId?: string | undefined;
  ApplicationArn?: string | undefined;
  RoleArn?: string | undefined;
  ExternalId?: string | undefined;
  UserDataShared?: boolean | undefined;
}
export type PreventUserExistenceErrorTypes = "LEGACY" | "ENABLED" | (string & {});
export type AuthSessionValidityType = number;
export type FeatureType = "ENABLED" | "DISABLED" | (string & {});
export type RetryGracePeriodSecondsType = number;
export interface RefreshTokenRotationType {
  Feature: FeatureType;
  RetryGracePeriodSeconds?: number | undefined;
}
export interface CreateUserPoolClientRequest {
  UserPoolId: string;
  ClientName: string;
  GenerateSecret?: boolean | undefined;
  ClientSecret?: redacted.Redacted<string> | undefined;
  RefreshTokenValidity?: number | undefined;
  AccessTokenValidity?: number | undefined;
  IdTokenValidity?: number | undefined;
  TokenValidityUnits?: TokenValidityUnitsType | undefined;
  ReadAttributes?: string[] | undefined;
  WriteAttributes?: string[] | undefined;
  ExplicitAuthFlows?: ExplicitAuthFlowsType[] | undefined;
  SupportedIdentityProviders?: string[] | undefined;
  CallbackURLs?: string[] | undefined;
  LogoutURLs?: string[] | undefined;
  DefaultRedirectURI?: string | undefined;
  AllowedOAuthFlows?: OAuthFlowType[] | undefined;
  AllowedOAuthScopes?: string[] | undefined;
  AllowedOAuthFlowsUserPoolClient?: boolean | undefined;
  AnalyticsConfiguration?: AnalyticsConfigurationType | undefined;
  PreventUserExistenceErrors?: PreventUserExistenceErrorTypes | undefined;
  EnableTokenRevocation?: boolean | undefined;
  EnablePropagateAdditionalUserContextData?: boolean | undefined;
  AuthSessionValidity?: number | undefined;
  RefreshTokenRotation?: RefreshTokenRotationType | undefined;
  PublishSecretsInAWSSecretsManager?: boolean | undefined;
}
export type ClientSecretArnType = string;
export type ClientTypeType = "REGULAR" | "DCR" | (string & {});
export interface UserPoolClientType {
  UserPoolId?: string | undefined;
  ClientName?: string | undefined;
  ClientId?: redacted.Redacted<string> | undefined;
  ClientSecret?: redacted.Redacted<string> | undefined;
  ClientSecretArn?: string | undefined;
  LastModifiedDate?: Date | undefined;
  CreationDate?: Date | undefined;
  RefreshTokenValidity?: number | undefined;
  AccessTokenValidity?: number | undefined;
  IdTokenValidity?: number | undefined;
  TokenValidityUnits?: TokenValidityUnitsType | undefined;
  ReadAttributes?: string[] | undefined;
  WriteAttributes?: string[] | undefined;
  ExplicitAuthFlows?: ExplicitAuthFlowsType[] | undefined;
  SupportedIdentityProviders?: string[] | undefined;
  CallbackURLs?: string[] | undefined;
  LogoutURLs?: string[] | undefined;
  DefaultRedirectURI?: string | undefined;
  AllowedOAuthFlows?: OAuthFlowType[] | undefined;
  AllowedOAuthScopes?: string[] | undefined;
  AllowedOAuthFlowsUserPoolClient?: boolean | undefined;
  AnalyticsConfiguration?: AnalyticsConfigurationType | undefined;
  PreventUserExistenceErrors?: PreventUserExistenceErrorTypes | undefined;
  EnableTokenRevocation?: boolean | undefined;
  EnablePropagateAdditionalUserContextData?: boolean | undefined;
  AuthSessionValidity?: number | undefined;
  RefreshTokenRotation?: RefreshTokenRotationType | undefined;
  ClientType?: ClientTypeType | undefined;
}
export interface CreateUserPoolClientResponse {
  UserPoolClient?: UserPoolClientType | undefined;
}
export type WrappedIntegerType = number;
export type SecurityPolicyType = "TLS_V1" | "TLS_V1_2_2021" | "TLS_V1_3_2025" | (string & {});
export interface CustomDomainConfigType {
  CertificateArn: string;
  SecurityPolicy?: SecurityPolicyType | undefined;
}
export type RegionNameType = string;
export type HealthCheckIdType = string;
export interface FailoverType {
  SecondaryRegion: string;
  PrimaryRoute53HealthCheckId: string;
}
export interface RoutingType {
  Failover?: FailoverType | undefined;
}
export interface CreateUserPoolDomainRequest {
  Domain: string;
  UserPoolId: string;
  ManagedLoginVersion?: number | undefined;
  CustomDomainConfig?: CustomDomainConfigType | undefined;
  Routing?: RoutingType | undefined;
}
export interface CreateUserPoolDomainResponse {
  ManagedLoginVersion?: number | undefined;
  CloudFrontDomain?: string | undefined;
  Routing?: RoutingType | undefined;
}
export interface CreateUserPoolReplicaRequest {
  UserPoolId: string;
  RegionName: string;
  UserPoolTags?: { [key: string]: string | undefined } | undefined;
}
export type ReplicaStatusType = "CREATING" | "ACTIVE" | "INACTIVE" | "DELETING" | (string & {});
export type ReplicaRoleType = "PRIMARY" | "SECONDARY" | (string & {});
export interface UserPoolReplicaType {
  RegionName?: string | undefined;
  Status?: ReplicaStatusType | undefined;
  Role?: ReplicaRoleType | undefined;
  UserPoolArn?: string | undefined;
}
export interface CreateUserPoolReplicaResponse {
  UserPoolReplica?: UserPoolReplicaType | undefined;
}
export interface DeleteCIMDPolicyRequest {
  UserPoolId: string;
  CIMDPolicyId: string;
}
export interface DeleteCIMDPolicyResponse {}
export interface DeleteGroupRequest {
  GroupName: string;
  UserPoolId: string;
}
export interface DeleteGroupResponse {}
export interface DeleteIdentityProviderRequest {
  UserPoolId: string;
  ProviderName: string;
}
export interface DeleteIdentityProviderResponse {}
export interface DeleteManagedLoginBrandingRequest {
  ManagedLoginBrandingId: string;
  UserPoolId: string;
}
export interface DeleteManagedLoginBrandingResponse {}
export interface DeleteResourceServerRequest {
  UserPoolId: string;
  Identifier: string;
}
export interface DeleteResourceServerResponse {}
export interface DeleteTermsRequest {
  TermsId: string;
  UserPoolId: string;
}
export interface DeleteTermsResponse {}
export interface DeleteUserRequest {
  AccessToken: redacted.Redacted<string>;
}
export interface DeleteUserResponse {}
export interface DeleteUserAttributesRequest {
  UserAttributeNames: string[];
  AccessToken: redacted.Redacted<string>;
}
export interface DeleteUserAttributesResponse {}
export interface DeleteUserPoolRequest {
  UserPoolId: string;
}
export interface DeleteUserPoolResponse {}
export interface DeleteUserPoolClientRequest {
  UserPoolId: string;
  ClientId: redacted.Redacted<string>;
}
export interface DeleteUserPoolClientResponse {}
export interface DeleteUserPoolClientSecretRequest {
  UserPoolId: string;
  ClientId: redacted.Redacted<string>;
  ClientSecretId: string;
}
export interface DeleteUserPoolClientSecretResponse {}
export interface DeleteUserPoolDomainRequest {
  Domain: string;
  UserPoolId: string;
}
export interface DeleteUserPoolDomainResponse {}
export interface DeleteUserPoolReplicaRequest {
  UserPoolId: string;
  RegionName: string;
}
export interface DeleteUserPoolReplicaResponse {
  UserPoolReplica?: UserPoolReplicaType | undefined;
}
export interface DeleteWebAuthnCredentialRequest {
  AccessToken: redacted.Redacted<string>;
  CredentialId: string;
}
export interface DeleteWebAuthnCredentialResponse {}
export interface DescribeCIMDPolicyRequest {
  UserPoolId: string;
  CIMDPolicyId: string;
}
export interface DescribeCIMDPolicyResponse {
  CIMDPolicy: CIMDPolicyType;
}
export interface DescribeIdentityProviderRequest {
  UserPoolId: string;
  ProviderName: string;
}
export interface DescribeIdentityProviderResponse {
  IdentityProvider: IdentityProviderType;
}
export interface DescribeManagedLoginBrandingRequest {
  UserPoolId: string;
  ManagedLoginBrandingId: string;
  ReturnMergedResources?: boolean | undefined;
}
export interface DescribeManagedLoginBrandingResponse {
  ManagedLoginBranding?: ManagedLoginBrandingType | undefined;
}
export interface DescribeManagedLoginBrandingByClientRequest {
  UserPoolId: string;
  ClientId: redacted.Redacted<string>;
  ReturnMergedResources?: boolean | undefined;
}
export interface DescribeManagedLoginBrandingByClientResponse {
  ManagedLoginBranding?: ManagedLoginBrandingType | undefined;
}
export interface DescribePointInTimeRecoveryRequest {
  UserPoolId: string;
  RestoreId: string;
}
export interface DescribePointInTimeRecoveryResponse {
  Restoration?: RestorationType | undefined;
}
export interface DescribeResourceServerRequest {
  UserPoolId: string;
  Identifier: string;
}
export interface DescribeResourceServerResponse {
  ResourceServer: ResourceServerType;
}
export interface DescribeRiskConfigurationRequest {
  UserPoolId: string;
  ClientId?: redacted.Redacted<string> | undefined;
}
export type EventFilterType = "SIGN_IN" | "PASSWORD_CHANGE" | "SIGN_UP" | (string & {});
export type EventFiltersType = EventFilterType[];
export type CompromisedCredentialsEventActionType = "BLOCK" | "NO_ACTION" | (string & {});
export interface CompromisedCredentialsActionsType {
  EventAction: CompromisedCredentialsEventActionType;
}
export interface CompromisedCredentialsRiskConfigurationType {
  EventFilter?: EventFilterType[] | undefined;
  Actions: CompromisedCredentialsActionsType;
}
export type EmailNotificationSubjectType = string;
export type EmailNotificationBodyType = string;
export interface NotifyEmailType {
  Subject: string;
  HtmlBody?: string | undefined;
  TextBody?: string | undefined;
}
export interface NotifyConfigurationType {
  From?: string | undefined;
  ReplyTo?: string | undefined;
  SourceArn: string;
  BlockEmail?: NotifyEmailType | undefined;
  NoActionEmail?: NotifyEmailType | undefined;
  MfaEmail?: NotifyEmailType | undefined;
}
export type AccountTakeoverActionNotifyType = boolean;
export type AccountTakeoverEventActionType =
  | "BLOCK"
  | "MFA_IF_CONFIGURED"
  | "MFA_REQUIRED"
  | "NO_ACTION"
  | (string & {});
export interface AccountTakeoverActionType {
  Notify: boolean;
  EventAction: AccountTakeoverEventActionType;
}
export interface AccountTakeoverActionsType {
  LowAction?: AccountTakeoverActionType | undefined;
  MediumAction?: AccountTakeoverActionType | undefined;
  HighAction?: AccountTakeoverActionType | undefined;
}
export interface AccountTakeoverRiskConfigurationType {
  NotifyConfiguration?: NotifyConfigurationType | undefined;
  Actions: AccountTakeoverActionsType;
}
export type BlockedIPRangeListType = string[];
export type SkippedIPRangeListType = string[];
export interface RiskExceptionConfigurationType {
  BlockedIPRangeList?: string[] | undefined;
  SkippedIPRangeList?: string[] | undefined;
}
export interface RiskConfigurationType {
  UserPoolId?: string | undefined;
  ClientId?: redacted.Redacted<string> | undefined;
  CompromisedCredentialsRiskConfiguration?: CompromisedCredentialsRiskConfigurationType | undefined;
  AccountTakeoverRiskConfiguration?: AccountTakeoverRiskConfigurationType | undefined;
  RiskExceptionConfiguration?: RiskExceptionConfigurationType | undefined;
  LastModifiedDate?: Date | undefined;
}
export interface DescribeRiskConfigurationResponse {
  RiskConfiguration: RiskConfigurationType;
}
export interface DescribeTermsRequest {
  TermsId: string;
  UserPoolId: string;
}
export interface DescribeTermsResponse {
  Terms?: TermsType | undefined;
}
export interface DescribeTermsByClientRequest {
  ClientId: redacted.Redacted<string>;
  UserPoolId: string;
  TermsName: string;
}
export interface DescribeTermsByClientResponse {
  Terms?: TermsType | undefined;
}
export interface DescribeUserImportJobRequest {
  UserPoolId: string;
  JobId: string;
}
export interface DescribeUserImportJobResponse {
  UserImportJob?: UserImportJobType | undefined;
}
export interface DescribeUserPoolRequest {
  UserPoolId: string;
}
export interface DescribeUserPoolResponse {
  UserPool?: UserPoolType | undefined;
}
export interface DescribeUserPoolClientRequest {
  UserPoolId: string;
  ClientId: redacted.Redacted<string>;
}
export interface DescribeUserPoolClientResponse {
  UserPoolClient?: UserPoolClientType | undefined;
}
export interface DescribeUserPoolDomainRequest {
  Domain: string;
}
export type AWSAccountIdType = string;
export type S3BucketType = string;
export type DomainVersionType = string;
export type DomainStatusType =
  | "CREATING"
  | "DELETING"
  | "UPDATING"
  | "ACTIVE"
  | "FAILED"
  | (string & {});
export interface DomainDescriptionType {
  UserPoolId?: string | undefined;
  AWSAccountId?: string | undefined;
  Domain?: string | undefined;
  S3Bucket?: string | undefined;
  CloudFrontDistribution?: string | undefined;
  Version?: string | undefined;
  Status?: DomainStatusType | undefined;
  CustomDomainConfig?: CustomDomainConfigType | undefined;
  ManagedLoginVersion?: number | undefined;
  Routing?: RoutingType | undefined;
}
export interface DescribeUserPoolDomainResponse {
  DomainDescription?: DomainDescriptionType | undefined;
}
export interface DisassociateManagedLoginBrandingRequest {
  UserPoolId: string;
  ManagedLoginBrandingId: string;
  ClientId: redacted.Redacted<string>;
}
export interface DisassociateManagedLoginBrandingResponse {}
export interface DisassociateTermsRequest {
  UserPoolId: string;
  TermsId: string;
  ClientId: redacted.Redacted<string>;
}
export interface DisassociateTermsResponse {}
export interface ForgetDeviceRequest {
  AccessToken?: redacted.Redacted<string> | undefined;
  DeviceKey: string;
}
export interface ForgetDeviceResponse {}
export interface ForgotPasswordRequest {
  ClientId: redacted.Redacted<string>;
  SecretHash?: redacted.Redacted<string> | undefined;
  UserContextData?: UserContextDataType | undefined;
  Username: redacted.Redacted<string>;
  AnalyticsMetadata?: AnalyticsMetadataType | undefined;
  ClientMetadata?: { [key: string]: string | undefined } | undefined;
}
export interface CodeDeliveryDetailsType {
  Destination?: string | undefined;
  DeliveryMedium?: DeliveryMediumType | undefined;
  AttributeName?: string | undefined;
}
export interface ForgotPasswordResponse {
  CodeDeliveryDetails?: CodeDeliveryDetailsType | undefined;
}
export interface GetClientTokenRequest {
  ClientId: redacted.Redacted<string>;
  Secret: redacted.Redacted<string>;
  Scopes?: string[] | undefined;
  ClientMetadata?: { [key: string]: string | undefined } | undefined;
}
export interface ClientAuthenticationResultType {
  AccessToken?: redacted.Redacted<string> | undefined;
  ExpiresIn?: number | undefined;
  TokenType?: string | undefined;
}
export interface GetClientTokenResponse {
  ClientAuthenticationResult?: ClientAuthenticationResultType | undefined;
}
export interface GetCSVHeaderRequest {
  UserPoolId: string;
}
export type ListOfStringTypes = string[];
export interface GetCSVHeaderResponse {
  UserPoolId?: string | undefined;
  CSVHeader?: string[] | undefined;
}
export type GetDerivedTokenTokenModelType = redacted.Redacted<string>;
export type TokenTypeIdentifierType = "ACCESS_TOKEN" | "ID_TOKEN" | "SAML2" | (string & {});
export type AudienceType = string;
export type AudienceListType = string[];
export type ResourceListType = string[];
export type IssuedTokenTypeIdentifierType = "ACCESS_TOKEN" | "ID_TOKEN" | (string & {});
export interface GetDerivedTokenRequest {
  ClientId: redacted.Redacted<string>;
  ClientSecret?: redacted.Redacted<string> | undefined;
  SubjectToken: redacted.Redacted<string>;
  SubjectTokenType: TokenTypeIdentifierType;
  SubjectTokenProviderName?: string | undefined;
  ActorToken?: redacted.Redacted<string> | undefined;
  ActorTokenType?: TokenTypeIdentifierType | undefined;
  ActorTokenProviderName?: string | undefined;
  Scopes?: string[] | undefined;
  Audiences?: string[] | undefined;
  Resources?: string[] | undefined;
  RequestedTokenType?: IssuedTokenTypeIdentifierType | undefined;
}
export type OAuthTokenTypeType = "Bearer" | "N_A" | (string & {});
export interface GetDerivedTokenResponse {
  IssuedToken: redacted.Redacted<string>;
  IssuedTokenType: IssuedTokenTypeIdentifierType;
  TokenType: OAuthTokenTypeType;
  ExpiresIn?: number | undefined;
  Scopes?: string[] | undefined;
}
export interface GetDeviceRequest {
  DeviceKey: string;
  AccessToken?: redacted.Redacted<string> | undefined;
}
export interface GetDeviceResponse {
  Device: DeviceType;
}
export interface GetGroupRequest {
  GroupName: string;
  UserPoolId: string;
}
export interface GetGroupResponse {
  Group?: GroupType | undefined;
}
export interface GetIdentityProviderByIdentifierRequest {
  UserPoolId: string;
  IdpIdentifier: string;
}
export interface GetIdentityProviderByIdentifierResponse {
  IdentityProvider: IdentityProviderType;
}
export interface GetLogDeliveryConfigurationRequest {
  UserPoolId: string;
}
export type LogLevel = "ERROR" | "INFO" | (string & {});
export type EventSourceName = "userNotification" | "userAuthEvents" | (string & {});
export interface CloudWatchLogsConfigurationType {
  LogGroupArn?: string | undefined;
}
export type S3ArnType = string;
export interface S3ConfigurationType {
  BucketArn?: string | undefined;
}
export interface FirehoseConfigurationType {
  StreamArn?: string | undefined;
}
export interface LogConfigurationType {
  LogLevel: LogLevel;
  EventSource: EventSourceName;
  CloudWatchLogsConfiguration?: CloudWatchLogsConfigurationType | undefined;
  S3Configuration?: S3ConfigurationType | undefined;
  FirehoseConfiguration?: FirehoseConfigurationType | undefined;
}
export type LogConfigurationListType = LogConfigurationType[];
export interface LogDeliveryConfigurationType {
  UserPoolId: string;
  LogConfigurations: LogConfigurationType[];
}
export interface GetLogDeliveryConfigurationResponse {
  LogDeliveryConfiguration?: LogDeliveryConfigurationType | undefined;
}
export type LimitClass = "API_CATEGORY" | (string & {});
export type StringToStringMapType = { [key: string]: string | undefined };
export interface LimitDefinitionType {
  LimitClass: LimitClass;
  Attributes: { [key: string]: string | undefined };
}
export interface GetProvisionedLimitRequest {
  LimitDefinition: LimitDefinitionType;
}
export interface LimitType {
  LimitDefinition: LimitDefinitionType;
  ProvisionedLimitValue: number;
  FreeLimitValue: number;
}
export interface GetProvisionedLimitResponse {
  Limit: LimitType;
}
export interface GetSigningCertificateRequest {
  UserPoolId: string;
}
export interface GetSigningCertificateResponse {
  Certificate?: string | undefined;
}
export interface GetTokensFromRefreshTokenRequest {
  RefreshToken: redacted.Redacted<string>;
  ClientId: redacted.Redacted<string>;
  ClientSecret?: redacted.Redacted<string> | undefined;
  DeviceKey?: string | undefined;
  ClientMetadata?: { [key: string]: string | undefined } | undefined;
}
export interface GetTokensFromRefreshTokenResponse {
  AuthenticationResult?: AuthenticationResultType | undefined;
}
export interface GetUICustomizationRequest {
  UserPoolId: string;
  ClientId?: redacted.Redacted<string> | undefined;
}
export type ImageUrlType = string;
export type CSSType = string;
export type CSSVersionType = string;
export interface UICustomizationType {
  UserPoolId?: string | undefined;
  ClientId?: redacted.Redacted<string> | undefined;
  ImageUrl?: string | undefined;
  CSS?: string | undefined;
  CSSVersion?: string | undefined;
  LastModifiedDate?: Date | undefined;
  CreationDate?: Date | undefined;
}
export interface GetUICustomizationResponse {
  UICustomization: UICustomizationType;
}
export interface GetUserRequest {
  AccessToken: redacted.Redacted<string>;
}
export interface GetUserResponse {
  Username: redacted.Redacted<string>;
  UserAttributes: AttributeType[];
  MFAOptions?: MFAOptionType[] | undefined;
  PreferredMfaSetting?: string | undefined;
  UserMFASettingList?: string[] | undefined;
}
export interface GetUserAttributeVerificationCodeRequest {
  AccessToken: redacted.Redacted<string>;
  AttributeName: string;
  ClientMetadata?: { [key: string]: string | undefined } | undefined;
}
export interface GetUserAttributeVerificationCodeResponse {
  CodeDeliveryDetails?: CodeDeliveryDetailsType | undefined;
}
export interface GetUserAuthFactorsRequest {
  AccessToken: redacted.Redacted<string>;
}
export interface GetUserAuthFactorsResponse {
  Username: redacted.Redacted<string>;
  PreferredMfaSetting?: string | undefined;
  UserMFASettingList?: string[] | undefined;
  ConfiguredUserAuthFactors?: AuthFactorType[] | undefined;
}
export interface GetUserPoolClientSessionConfigurationRequest {
  UserPoolId: string;
  ClientId: redacted.Redacted<string>;
}
export type SSOSessionMaxValidityMinutesType = number;
export interface ClientSSOSessionConfigType {
  MaxValidityMinutes: number;
}
export interface GetUserPoolClientSessionConfigurationResponse {
  UserPoolId?: string | undefined;
  ClientId?: redacted.Redacted<string> | undefined;
  SSOSession?: ClientSSOSessionConfigType | undefined;
}
export interface GetUserPoolMfaConfigRequest {
  UserPoolId: string;
}
export interface SmsMfaConfigType {
  SmsAuthenticationMessage?: string | undefined;
  SmsConfiguration?: SmsConfigurationType | undefined;
}
export interface SoftwareTokenMfaConfigType {
  Enabled?: boolean | undefined;
}
export type EmailMfaMessageType = string;
export type EmailMfaSubjectType = string;
export interface EmailMfaConfigType {
  Message?: string | undefined;
  Subject?: string | undefined;
}
export type RelyingPartyIdType = string;
export type UserVerificationType = "required" | "preferred" | (string & {});
export type WebAuthnFactorConfigurationType =
  | "SINGLE_FACTOR"
  | "MULTI_FACTOR_WITH_USER_VERIFICATION"
  | (string & {});
export interface WebAuthnConfigurationType {
  RelyingPartyId?: string | undefined;
  UserVerification?: UserVerificationType | undefined;
  FactorConfiguration?: WebAuthnFactorConfigurationType | undefined;
}
export interface GetUserPoolMfaConfigResponse {
  SmsMfaConfiguration?: SmsMfaConfigType | undefined;
  SoftwareTokenMfaConfiguration?: SoftwareTokenMfaConfigType | undefined;
  EmailMfaConfiguration?: EmailMfaConfigType | undefined;
  MfaConfiguration?: UserPoolMfaType | undefined;
  WebAuthnConfiguration?: WebAuthnConfigurationType | undefined;
}
export interface GetUserPoolSessionConfigurationRequest {
  UserPoolId: string;
}
export type UserSessionTrackingType = "ENABLED" | "DISABLED" | (string & {});
export type MaxSessionsPerUserType = number;
export interface UserPoolTokenSessionConfigType {
  MaxPerUser: number;
}
export interface GetUserPoolSessionConfigurationResponse {
  UserPoolId?: string | undefined;
  UserSessionTracking?: UserSessionTrackingType | undefined;
  TokenSession?: UserPoolTokenSessionConfigType | undefined;
}
export interface GlobalSignOutRequest {
  AccessToken: redacted.Redacted<string>;
}
export interface GlobalSignOutResponse {}
export interface InitiateAuthRequest {
  AuthFlow: AuthFlowType;
  AuthParameters?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  ClientMetadata?: { [key: string]: string | undefined } | undefined;
  ClientId: redacted.Redacted<string>;
  AnalyticsMetadata?: AnalyticsMetadataType | undefined;
  UserContextData?: UserContextDataType | undefined;
  Session?: redacted.Redacted<string> | undefined;
}
export interface InitiateAuthResponse {
  ChallengeName?: ChallengeNameType | undefined;
  Session?: redacted.Redacted<string> | undefined;
  ChallengeParameters?: { [key: string]: string | undefined } | undefined;
  AuthenticationResult?: AuthenticationResultType | undefined;
  AvailableChallenges?: ChallengeNameType[] | undefined;
}
export interface InitiatePointInTimeRecoveryRequest {
  UserPoolId: string;
  RestoreTimestamp: Date;
}
export interface InitiatePointInTimeRecoveryResponse {
  Restoration?: RestorationType | undefined;
}
export type PaginationKeyType = string;
export type PoolQueryLimitType = number;
export interface ListCIMDPoliciesRequest {
  UserPoolId: string;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export interface CIMDPolicySummaryType {
  CIMDPolicyId: string;
  ClientId?: redacted.Redacted<string> | undefined;
  PolicyName: string;
  CacheDuration?: number | undefined;
  CreationDate?: Date | undefined;
  LastModifiedDate?: Date | undefined;
}
export type CIMDPolicySummaryListType = CIMDPolicySummaryType[];
export interface ListCIMDPoliciesResponse {
  NextToken?: string | undefined;
  CIMDPolicies: CIMDPolicySummaryType[];
}
export interface ListClientMetadataURLsRequest {
  UserPoolId: string;
  CIMDPolicyId: string;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export type MetadataURLType = string;
export interface ClientMetadataURLType {
  URL: string;
  CachedDate?: Date | undefined;
  ExpirationDate?: Date | undefined;
}
export type ClientMetadataURLListType = ClientMetadataURLType[];
export interface ListClientMetadataURLsResponse {
  NextToken?: string | undefined;
  ClientMetadataURLs: ClientMetadataURLType[];
}
export interface ListDevicesRequest {
  AccessToken: redacted.Redacted<string>;
  Limit?: number | undefined;
  PaginationToken?: string | undefined;
}
export interface ListDevicesResponse {
  Devices?: DeviceType[] | undefined;
  PaginationToken?: string | undefined;
}
export interface ListGroupsRequest {
  UserPoolId: string;
  Limit?: number | undefined;
  NextToken?: string | undefined;
}
export interface ListGroupsResponse {
  Groups?: GroupType[] | undefined;
  NextToken?: string | undefined;
}
export type ListProvidersLimitType = number;
export interface ListIdentityProvidersRequest {
  UserPoolId: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ProviderDescription {
  ProviderName?: string | undefined;
  ProviderType?: IdentityProviderTypeType | undefined;
  LastModifiedDate?: Date | undefined;
  CreationDate?: Date | undefined;
}
export type ProvidersListType = ProviderDescription[];
export interface ListIdentityProvidersResponse {
  Providers: ProviderDescription[];
  NextToken?: string | undefined;
}
export type ListMaxResultsType = number;
export interface ListManagedLoginBrandingAssociationsRequest {
  UserPoolId: string;
  ManagedLoginBrandingId: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type ManagedLoginBrandingAssociationListType = ManagedLoginBrandingAssociationType[];
export interface ListManagedLoginBrandingAssociationsResponse {
  ManagedLoginBrandingAssociations: ManagedLoginBrandingAssociationType[];
  NextToken?: string | undefined;
}
export interface ListManagedLoginBrandingsRequest {
  UserPoolId: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ManagedLoginBrandingsDescriptionType {
  ManagedLoginBrandingId?: string | undefined;
  ManagedLoginBrandingName?: string | undefined;
  UserPoolId?: string | undefined;
  UseCognitoProvidedValues?: boolean | undefined;
  CreationDate?: Date | undefined;
  LastModifiedDate?: Date | undefined;
}
export type ManagedLoginBrandingsDescriptionListType = ManagedLoginBrandingsDescriptionType[];
export interface ListManagedLoginBrandingsResponse {
  ManagedLoginBrandings: ManagedLoginBrandingsDescriptionType[];
  NextToken?: string | undefined;
}
export interface ListPointInTimeRecoveriesRequest {
  UserPoolId: string;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export interface RestorationDescriptionType {
  RestoreId?: string | undefined;
  RestoreStatus?: RestoreStatusType | undefined;
  RestoreTimestamp?: Date | undefined;
}
export type RestorationListType = RestorationDescriptionType[];
export interface ListPointInTimeRecoveriesResponse {
  Restorations?: RestorationDescriptionType[] | undefined;
  NextToken?: string | undefined;
}
export type ListResourceServersLimitType = number;
export interface ListResourceServersRequest {
  UserPoolId: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type ResourceServersListType = ResourceServerType[];
export interface ListResourceServersResponse {
  ResourceServers: ResourceServerType[];
  NextToken?: string | undefined;
}
export interface ListTagsForResourceRequest {
  ResourceArn: string;
}
export interface ListTagsForResourceResponse {
  Tags?: { [key: string]: string | undefined } | undefined;
}
export type ListTermsRequestMaxResultsInteger = number;
export interface ListTermsRequest {
  UserPoolId: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface TermsDescriptionType {
  TermsId: string;
  TermsName: string;
  Enforcement: TermsEnforcementType;
  CreationDate: Date;
  LastModifiedDate: Date;
}
export type TermsDescriptionListType = TermsDescriptionType[];
export interface ListTermsResponse {
  Terms: TermsDescriptionType[];
  NextToken?: string | undefined;
}
export interface ListTermsAssociationsRequest {
  UserPoolId: string;
  TermsId: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type TermsAssociationListType = TermsAssociationType[];
export interface ListTermsAssociationsResponse {
  TermsAssociations: TermsAssociationType[];
  NextToken?: string | undefined;
}
export interface ListUserImportJobsRequest {
  UserPoolId: string;
  MaxResults: number;
  PaginationToken?: string | undefined;
}
export type UserImportJobsListType = UserImportJobType[];
export interface ListUserImportJobsResponse {
  UserImportJobs?: UserImportJobType[] | undefined;
  PaginationToken?: string | undefined;
}
export type QueryLimit = number;
export interface ListUserPoolClientsRequest {
  UserPoolId: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  ClientType?: ClientTypeType | undefined;
}
export interface UserPoolClientDescription {
  ClientId?: redacted.Redacted<string> | undefined;
  UserPoolId?: string | undefined;
  ClientName?: string | undefined;
}
export type UserPoolClientListType = UserPoolClientDescription[];
export interface ListUserPoolClientsResponse {
  UserPoolClients?: UserPoolClientDescription[] | undefined;
  NextToken?: string | undefined;
}
export interface ListUserPoolClientSecretsRequest {
  UserPoolId: string;
  ClientId: redacted.Redacted<string>;
  NextToken?: string | undefined;
}
export type ClientSecretDescriptorListType = ClientSecretDescriptorType[];
export interface ListUserPoolClientSecretsResponse {
  ClientSecrets?: ClientSecretDescriptorType[] | undefined;
  NextToken?: string | undefined;
}
export interface ListUserPoolReplicasRequest {
  UserPoolId: string;
  NextToken?: string | undefined;
}
export type UserPoolReplicaListType = UserPoolReplicaType[];
export interface ListUserPoolReplicasResponse {
  UserPoolReplicas?: UserPoolReplicaType[] | undefined;
  NextToken?: string | undefined;
}
export interface ListUserPoolsRequest {
  NextToken?: string | undefined;
  MaxResults: number;
}
export type ReplicaRegionsType = string[];
export interface UserPoolDescriptionType {
  Id?: string | undefined;
  Name?: string | undefined;
  LambdaConfig?: LambdaConfigType | undefined;
  Status?: StatusType | undefined;
  LastModifiedDate?: Date | undefined;
  CreationDate?: Date | undefined;
  ReplicaRegions?: string[] | undefined;
}
export type UserPoolListType = UserPoolDescriptionType[];
export interface ListUserPoolsResponse {
  UserPools?: UserPoolDescriptionType[] | undefined;
  NextToken?: string | undefined;
}
export type SearchedAttributeNamesListType = string[];
export type UserFilterType = string;
export interface ListUsersRequest {
  UserPoolId: string;
  AttributesToGet?: string[] | undefined;
  Limit?: number | undefined;
  PaginationToken?: string | undefined;
  Filter?: string | undefined;
}
export type UsersListType = UserType[];
export interface ListUsersResponse {
  Users?: UserType[] | undefined;
  PaginationToken?: string | undefined;
}
export interface ListUserSessionsRequest {
  AccessToken: redacted.Redacted<string>;
  NextToken?: string | undefined;
}
export interface ListUserSessionsResponse {
  Sessions?: SessionDescriptionType[] | undefined;
  NextToken?: string | undefined;
}
export interface ListUsersInGroupRequest {
  UserPoolId: string;
  GroupName: string;
  Limit?: number | undefined;
  NextToken?: string | undefined;
}
export interface ListUsersInGroupResponse {
  Users?: UserType[] | undefined;
  NextToken?: string | undefined;
}
export type WebAuthnCredentialsQueryLimitType = number;
export interface ListWebAuthnCredentialsRequest {
  AccessToken: redacted.Redacted<string>;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export type WebAuthnAuthenticatorAttachmentType = string;
export type WebAuthnAuthenticatorTransportType = string;
export type WebAuthnAuthenticatorTransportsList = string[];
export interface WebAuthnCredentialDescription {
  CredentialId: string;
  FriendlyCredentialName: string;
  RelyingPartyId: string;
  AuthenticatorAttachment?: string | undefined;
  AuthenticatorTransports: string[];
  CreatedAt: Date;
}
export type WebAuthnCredentialDescriptionListType = WebAuthnCredentialDescription[];
export interface ListWebAuthnCredentialsResponse {
  Credentials: WebAuthnCredentialDescription[];
  NextToken?: string | undefined;
}
export interface ResendConfirmationCodeRequest {
  ClientId: redacted.Redacted<string>;
  SecretHash?: redacted.Redacted<string> | undefined;
  UserContextData?: UserContextDataType | undefined;
  Username: redacted.Redacted<string>;
  AnalyticsMetadata?: AnalyticsMetadataType | undefined;
  ClientMetadata?: { [key: string]: string | undefined } | undefined;
}
export interface ResendConfirmationCodeResponse {
  CodeDeliveryDetails?: CodeDeliveryDetailsType | undefined;
}
export interface RespondToAuthChallengeRequest {
  ClientId: redacted.Redacted<string>;
  ChallengeName: ChallengeNameType;
  Session?: redacted.Redacted<string> | undefined;
  ChallengeResponses?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  AnalyticsMetadata?: AnalyticsMetadataType | undefined;
  UserContextData?: UserContextDataType | undefined;
  ClientMetadata?: { [key: string]: string | undefined } | undefined;
}
export interface RespondToAuthChallengeResponse {
  ChallengeName?: ChallengeNameType | undefined;
  Session?: redacted.Redacted<string> | undefined;
  ChallengeParameters?: { [key: string]: string | undefined } | undefined;
  AuthenticationResult?: AuthenticationResultType | undefined;
  AvailableChallenges?: ChallengeNameType[] | undefined;
}
export interface RevokeTokenRequest {
  Token: redacted.Redacted<string>;
  ClientId: redacted.Redacted<string>;
  ClientSecret?: redacted.Redacted<string> | undefined;
  RevokeAssociatedSessions?: RevokeAssociatedSessionsType | undefined;
}
export interface RevokeTokenResponse {}
export interface RevokeUserSessionRequest {
  AccessToken: redacted.Redacted<string>;
  SessionId: string;
  RevokeAssociatedSessions?: RevokeAssociatedSessionsType | undefined;
}
export interface RevokeUserSessionResponse {}
export interface SetLogDeliveryConfigurationRequest {
  UserPoolId: string;
  LogConfigurations: LogConfigurationType[];
}
export interface SetLogDeliveryConfigurationResponse {
  LogDeliveryConfiguration?: LogDeliveryConfigurationType | undefined;
}
export interface SetRiskConfigurationRequest {
  UserPoolId: string;
  ClientId?: redacted.Redacted<string> | undefined;
  CompromisedCredentialsRiskConfiguration?: CompromisedCredentialsRiskConfigurationType | undefined;
  AccountTakeoverRiskConfiguration?: AccountTakeoverRiskConfigurationType | undefined;
  RiskExceptionConfiguration?: RiskExceptionConfigurationType | undefined;
}
export interface SetRiskConfigurationResponse {
  RiskConfiguration: RiskConfigurationType;
}
export type ImageFileType = Uint8Array;
export interface SetUICustomizationRequest {
  UserPoolId: string;
  ClientId?: redacted.Redacted<string> | undefined;
  CSS?: string | undefined;
  ImageFile?: Uint8Array | undefined;
}
export interface SetUICustomizationResponse {
  UICustomization: UICustomizationType;
}
export interface SetUserMFAPreferenceRequest {
  SMSMfaSettings?: SMSMfaSettingsType | undefined;
  SoftwareTokenMfaSettings?: SoftwareTokenMfaSettingsType | undefined;
  EmailMfaSettings?: EmailMfaSettingsType | undefined;
  WebAuthnMfaSettings?: WebAuthnMfaSettingsType | undefined;
  AccessToken: redacted.Redacted<string>;
}
export interface SetUserMFAPreferenceResponse {}
export interface SetUserPoolClientSessionConfigurationRequest {
  UserPoolId: string;
  ClientId: redacted.Redacted<string>;
  SSOSession: ClientSSOSessionConfigType;
}
export interface SetUserPoolClientSessionConfigurationResponse {
  UserPoolId?: string | undefined;
  ClientId?: redacted.Redacted<string> | undefined;
  SSOSession?: ClientSSOSessionConfigType | undefined;
}
export interface SetUserPoolMfaConfigRequest {
  UserPoolId: string;
  SmsMfaConfiguration?: SmsMfaConfigType | undefined;
  SoftwareTokenMfaConfiguration?: SoftwareTokenMfaConfigType | undefined;
  EmailMfaConfiguration?: EmailMfaConfigType | undefined;
  MfaConfiguration?: UserPoolMfaType | undefined;
  WebAuthnConfiguration?: WebAuthnConfigurationType | undefined;
}
export interface SetUserPoolMfaConfigResponse {
  SmsMfaConfiguration?: SmsMfaConfigType | undefined;
  SoftwareTokenMfaConfiguration?: SoftwareTokenMfaConfigType | undefined;
  EmailMfaConfiguration?: EmailMfaConfigType | undefined;
  MfaConfiguration?: UserPoolMfaType | undefined;
  WebAuthnConfiguration?: WebAuthnConfigurationType | undefined;
}
export interface SetUserPoolSessionConfigurationRequest {
  UserPoolId: string;
  UserSessionTracking: UserSessionTrackingType;
  TokenSession: UserPoolTokenSessionConfigType;
}
export interface SetUserPoolSessionConfigurationResponse {
  UserPoolId?: string | undefined;
  UserSessionTracking?: UserSessionTrackingType | undefined;
  TokenSession?: UserPoolTokenSessionConfigType | undefined;
}
export interface SetUserSettingsRequest {
  AccessToken: redacted.Redacted<string>;
  MFAOptions: MFAOptionType[];
}
export interface SetUserSettingsResponse {}
export interface SignUpRequest {
  ClientId: redacted.Redacted<string>;
  SecretHash?: redacted.Redacted<string> | undefined;
  Username: redacted.Redacted<string>;
  Password?: redacted.Redacted<string> | undefined;
  UserAttributes?: AttributeType[] | undefined;
  ValidationData?: AttributeType[] | undefined;
  AnalyticsMetadata?: AnalyticsMetadataType | undefined;
  UserContextData?: UserContextDataType | undefined;
  ClientMetadata?: { [key: string]: string | undefined } | undefined;
}
export interface SignUpResponse {
  UserConfirmed: boolean;
  CodeDeliveryDetails?: CodeDeliveryDetailsType | undefined;
  UserSub: string;
  Session?: redacted.Redacted<string> | undefined;
}
export interface StartPointInTimeRecoveryRequest {
  UserPoolId: string;
  RestoreId: string;
}
export interface StartPointInTimeRecoveryResponse {
  Restoration?: RestorationType | undefined;
}
export interface StartUserImportJobRequest {
  UserPoolId: string;
  JobId: string;
}
export interface StartUserImportJobResponse {
  UserImportJob?: UserImportJobType | undefined;
}
export interface StartWebAuthnRegistrationRequest {
  AccessToken: redacted.Redacted<string>;
}
export interface StartWebAuthnRegistrationResponse {
  CredentialCreationOptions: any;
}
export interface StopUserImportJobRequest {
  UserPoolId: string;
  JobId: string;
}
export interface StopUserImportJobResponse {
  UserImportJob?: UserImportJobType | undefined;
}
export interface TagResourceRequest {
  ResourceArn: string;
  Tags: { [key: string]: string | undefined };
}
export interface TagResourceResponse {}
export type UserPoolTagsListType = string[];
export interface UntagResourceRequest {
  ResourceArn: string;
  TagKeys: string[];
}
export interface UntagResourceResponse {}
export interface UpdateAuthEventFeedbackRequest {
  UserPoolId: string;
  Username: redacted.Redacted<string>;
  EventId: string;
  FeedbackToken: redacted.Redacted<string>;
  FeedbackValue: FeedbackValueType;
}
export interface UpdateAuthEventFeedbackResponse {}
export interface UpdateCIMDPolicyRequest {
  UserPoolId: string;
  CIMDPolicyId: string;
  ClientId: redacted.Redacted<string>;
  PolicyName?: string | undefined;
  CacheDuration?: number | undefined;
  URLPatterns: string[];
}
export interface UpdateCIMDPolicyResponse {
  CIMDPolicy: CIMDPolicyType;
}
export type CIMDCacheActionType = "REFRESH" | "INVALIDATE" | (string & {});
export interface UpdateClientMetadataURLStateRequest {
  UserPoolId: string;
  CIMDPolicyId: string;
  URL: string;
  Action: CIMDCacheActionType;
}
export interface UpdateClientMetadataURLStateResponse {}
export interface UpdateDeviceStatusRequest {
  AccessToken: redacted.Redacted<string>;
  DeviceKey: string;
  DeviceRememberedStatus?: DeviceRememberedStatusType | undefined;
}
export interface UpdateDeviceStatusResponse {}
export interface UpdateGroupRequest {
  GroupName: string;
  UserPoolId: string;
  Description?: string | undefined;
  RoleArn?: string | undefined;
  Precedence?: number | undefined;
}
export interface UpdateGroupResponse {
  Group?: GroupType | undefined;
}
export interface UpdateIdentityProviderRequest {
  UserPoolId: string;
  ProviderName: string;
  ProviderDetails?: { [key: string]: string | undefined } | undefined;
  AttributeMapping?: { [key: string]: string | undefined } | undefined;
  IdpIdentifiers?: string[] | undefined;
  AcrMapping?: { [key: string]: string | undefined } | undefined;
}
export interface UpdateIdentityProviderResponse {
  IdentityProvider: IdentityProviderType;
}
export interface UpdateManagedLoginBrandingRequest {
  UserPoolId?: string | undefined;
  ManagedLoginBrandingId?: string | undefined;
  ManagedLoginBrandingName?: string | undefined;
  UseCognitoProvidedValues?: boolean | undefined;
  Settings?: any | undefined;
  Assets?: AssetType[] | undefined;
}
export interface UpdateManagedLoginBrandingResponse {
  ManagedLoginBranding?: ManagedLoginBrandingType | undefined;
}
export interface UpdateProvisionedLimitRequest {
  LimitDefinition: LimitDefinitionType;
  RequestedLimitValue: number;
}
export interface UpdateProvisionedLimitResponse {
  Limit: LimitType;
}
export interface UpdateResourceServerRequest {
  UserPoolId: string;
  Identifier: string;
  Name: string;
  Scopes?: ResourceServerScopeType[] | undefined;
}
export interface UpdateResourceServerResponse {
  ResourceServer: ResourceServerType;
}
export interface UpdateTermsRequest {
  TermsId: string;
  UserPoolId: string;
  TermsName?: string | undefined;
  TermsSource?: TermsSourceType | undefined;
  Enforcement?: TermsEnforcementType | undefined;
  Links?: { [key: string]: string | undefined } | undefined;
}
export interface UpdateTermsResponse {
  Terms?: TermsType | undefined;
}
export interface UpdateUserAttributesRequest {
  UserAttributes: AttributeType[];
  AccessToken: redacted.Redacted<string>;
  ClientMetadata?: { [key: string]: string | undefined } | undefined;
}
export type CodeDeliveryDetailsListType = CodeDeliveryDetailsType[];
export interface UpdateUserAttributesResponse {
  CodeDeliveryDetailsList?: CodeDeliveryDetailsType[] | undefined;
}
export interface UpdateUserPoolRequest {
  UserPoolId: string;
  Policies?: UserPoolPolicyType | undefined;
  DeletionProtection?: DeletionProtectionType | undefined;
  LambdaConfig?: LambdaConfigType | undefined;
  AutoVerifiedAttributes?: VerifiedAttributeType[] | undefined;
  SmsVerificationMessage?: string | undefined;
  EmailVerificationMessage?: string | undefined;
  EmailVerificationSubject?: string | undefined;
  VerificationMessageTemplate?: VerificationMessageTemplateType | undefined;
  SmsAuthenticationMessage?: string | undefined;
  UserAttributeUpdateSettings?: UserAttributeUpdateSettingsType | undefined;
  MfaConfiguration?: UserPoolMfaType | undefined;
  DeviceConfiguration?: DeviceConfigurationType | undefined;
  EmailConfiguration?: EmailConfigurationType | undefined;
  SmsConfiguration?: SmsConfigurationType | undefined;
  UserPoolTags?: { [key: string]: string | undefined } | undefined;
  AdminCreateUserConfig?: AdminCreateUserConfigType | undefined;
  UserPoolAddOns?: UserPoolAddOnsType | undefined;
  DcrConfiguration?: DcrConfigurationType | undefined;
  AccountRecoverySetting?: AccountRecoverySettingType | undefined;
  PoolName?: string | undefined;
  UserPoolTier?: UserPoolTierType | undefined;
  KeyConfiguration?: KeyConfigurationType | undefined;
  IssuerConfiguration?: IssuerConfigurationType | undefined;
  AcrConfiguration?: { [key: string]: AcrLevelConfigType | undefined } | undefined;
}
export interface UpdateUserPoolResponse {}
export interface UpdateUserPoolClientRequest {
  UserPoolId: string;
  ClientId: redacted.Redacted<string>;
  ClientName?: string | undefined;
  RefreshTokenValidity?: number | undefined;
  AccessTokenValidity?: number | undefined;
  IdTokenValidity?: number | undefined;
  TokenValidityUnits?: TokenValidityUnitsType | undefined;
  ReadAttributes?: string[] | undefined;
  WriteAttributes?: string[] | undefined;
  ExplicitAuthFlows?: ExplicitAuthFlowsType[] | undefined;
  SupportedIdentityProviders?: string[] | undefined;
  CallbackURLs?: string[] | undefined;
  LogoutURLs?: string[] | undefined;
  DefaultRedirectURI?: string | undefined;
  AllowedOAuthFlows?: OAuthFlowType[] | undefined;
  AllowedOAuthScopes?: string[] | undefined;
  AllowedOAuthFlowsUserPoolClient?: boolean | undefined;
  AnalyticsConfiguration?: AnalyticsConfigurationType | undefined;
  PreventUserExistenceErrors?: PreventUserExistenceErrorTypes | undefined;
  EnableTokenRevocation?: boolean | undefined;
  EnablePropagateAdditionalUserContextData?: boolean | undefined;
  AuthSessionValidity?: number | undefined;
  RefreshTokenRotation?: RefreshTokenRotationType | undefined;
  PublishSecretsInAWSSecretsManager?: boolean | undefined;
}
export interface UpdateUserPoolClientResponse {
  UserPoolClient?: UserPoolClientType | undefined;
}
export interface UpdateUserPoolDomainRequest {
  Domain: string;
  UserPoolId: string;
  ManagedLoginVersion?: number | undefined;
  CustomDomainConfig?: CustomDomainConfigType | undefined;
  Routing?: RoutingType | undefined;
}
export interface UpdateUserPoolDomainResponse {
  ManagedLoginVersion?: number | undefined;
  CloudFrontDomain?: string | undefined;
  Routing?: RoutingType | undefined;
}
export type UpdateReplicaStatusType = "ACTIVE" | "INACTIVE" | (string & {});
export interface UpdateUserPoolReplicaRequest {
  UserPoolId: string;
  RegionName: string;
  Status: UpdateReplicaStatusType;
}
export interface UpdateUserPoolReplicaResponse {
  UserPoolReplica?: UserPoolReplicaType | undefined;
}
export type SoftwareTokenMFAUserCodeType = redacted.Redacted<string>;
export interface VerifySoftwareTokenRequest {
  AccessToken?: redacted.Redacted<string> | undefined;
  Session?: redacted.Redacted<string> | undefined;
  UserCode: redacted.Redacted<string>;
  FriendlyDeviceName?: string | undefined;
}
export type VerifySoftwareTokenResponseType = "SUCCESS" | "ERROR" | (string & {});
export interface VerifySoftwareTokenResponse {
  Status?: VerifySoftwareTokenResponseType | undefined;
  Session?: redacted.Redacted<string> | undefined;
}
export interface VerifyUserAttributeRequest {
  AccessToken: redacted.Redacted<string>;
  AttributeName: string;
  Code: string;
}
export interface VerifyUserAttributeResponse {}
export type MessageType = string;
export type InvalidParameterExceptionReasonCodeType = string;
export type AddCustomAttributesError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserImportInProgressException
  | CommonErrors;
/**
 * Adds additional user attributes to the user pool schema. Custom attributes can be
 * mutable or immutable and have a `custom:` or `dev:` prefix. For
 * more information, see Custom attributes.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const addCustomAttributes: API.OperationMethod<
  AddCustomAttributesRequest & RegionInput,
  AddCustomAttributesResponse,
  AddCustomAttributesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4736, __c148, 0) as any as S.Schema<AddCustomAttributesRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AddCustomAttributesResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserImportInProgressException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddCustomAttributes",
  telemetry: TELEMETRY,
  span: "AddCustomAttributes",
}));

export type AddUserPoolClientSecretError =
  | AccessDeniedException
  | InternalServerException
  | InvalidParameterException
  | LimitExceededException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Creates a new client secret for an existing confidential user pool app client. Supports up to 2 active secrets per app client for zero-downtime credential rotation workflows.
 *
 * `DescribeUserPoolClient` and `UpdateUserPoolClient` don't
 * return secrets that you add with this operation.
 */
export const addUserPoolClientSecret: API.OperationMethod<
  AddUserPoolClientSecretRequest & RegionInput,
  AddUserPoolClientSecretResponse,
  AddUserPoolClientSecretError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4832, __c151, 0) as any as S.Schema<AddUserPoolClientSecretRequest>,
  output: __S(4833, __c151, 1) as any as S.Schema<AddUserPoolClientSecretResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    InvalidParameterException,
    LimitExceededException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddUserPoolClientSecret",
  telemetry: TELEMETRY,
  span: "AddUserPoolClientSecret",
}));

export type AdminAddUserToGroupError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | CommonErrors;
/**
 * Adds a user to a group. A user who is in a group can present a preferred-role claim to
 * an identity pool, and populates a `cognito:groups` claim to their access and
 * identity tokens.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminAddUserToGroup: API.OperationMethod<
  AdminAddUserToGroupRequest & RegionInput,
  AdminAddUserToGroupResponse,
  AdminAddUserToGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4896, __c153, 0) as any as S.Schema<AdminAddUserToGroupRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminAddUserToGroupResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminAddUserToGroup",
  telemetry: TELEMETRY,
  span: "AdminAddUserToGroup",
}));

export type AdminConfirmSignUpError =
  | InternalErrorException
  | InvalidLambdaResponseException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyFailedAttemptsException
  | TooManyRequestsException
  | UnexpectedLambdaException
  | UserLambdaValidationException
  | UserNotFoundException
  | CommonErrors;
/**
 * Confirms user sign-up as an administrator.
 *
 * This request sets a user account active in a user pool that requires confirmation of new user accounts before they can sign in. You can
 * configure your user pool to not send confirmation codes to new users and instead confirm
 * them with this API operation on the back end.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 *
 * To configure your user pool to require administrative confirmation of users, set
 * `AllowAdminCreateUserOnly` to `true` in a
 * `CreateUserPool` or `UpdateUserPool` request.
 */
export const adminConfirmSignUp: API.OperationMethod<
  AdminConfirmSignUpRequest & RegionInput,
  AdminConfirmSignUpResponse,
  AdminConfirmSignUpError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4928, __c154, 0) as any as S.Schema<AdminConfirmSignUpRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminConfirmSignUpResponse>,
  errors: [
    InternalErrorException,
    InvalidLambdaResponseException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyFailedAttemptsException,
    TooManyRequestsException,
    UnexpectedLambdaException,
    UserLambdaValidationException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminConfirmSignUp",
  telemetry: TELEMETRY,
  span: "AdminConfirmSignUp",
}));

export type AdminCreateUserError =
  | CodeDeliveryFailureException
  | InternalErrorException
  | InvalidLambdaResponseException
  | InvalidParameterException
  | InvalidPasswordException
  | InvalidSmsRoleAccessPolicyException
  | InvalidSmsRoleTrustRelationshipException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PreconditionNotMetException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UnexpectedLambdaException
  | UnsupportedUserStateException
  | UserLambdaValidationException
  | UsernameExistsException
  | UserNotFoundException
  | CommonErrors;
/**
 * Creates a new user in the specified user pool.
 *
 * If `MessageAction` isn't set, the default is to send a welcome message via
 * email or phone (SMS).
 *
 * This message is based on a template that you configured in your call to create or
 * update a user pool. This template includes your custom sign-up instructions and
 * placeholders for user name and temporary password.
 *
 * Alternatively, you can call `AdminCreateUser` with `SUPPRESS`
 * for the `MessageAction` parameter, and Amazon Cognito won't send any email.
 *
 * In either case, if the user has a password, they will be in the
 * `FORCE_CHANGE_PASSWORD` state until they sign in and set their password.
 * Your invitation message template must have the `{####}` password placeholder
 * if your users have passwords. If your template doesn't have this placeholder, Amazon Cognito
 * doesn't deliver the invitation message. In this case, you must update your message
 * template and resend the password with a new `AdminCreateUser` request with a
 * `MessageAction` value of `RESEND`.
 *
 * This action might generate an SMS text message. Starting June 1, 2021, US telecom carriers
 * require you to register an origination phone number before you can send SMS messages
 * to US phone numbers. If you use SMS text messages in Amazon Cognito, you must register a
 * phone number with Amazon Pinpoint.
 * Amazon Cognito uses the registered number automatically. Otherwise, Amazon Cognito users who must
 * receive SMS messages might not be able to sign up, activate their accounts, or sign
 * in.
 *
 * If you have never used SMS text messages with Amazon Cognito or any other Amazon Web Services service,
 * Amazon Simple Notification Service might place your account in the SMS sandbox. In
 * sandbox
 * mode
 * , you can send messages only to verified phone
 * numbers. After you test your app while in the sandbox environment, you can move out
 * of the sandbox and into production. For more information, see SMS message settings for Amazon Cognito user pools in the Amazon Cognito
 * Developer Guide.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminCreateUser: API.OperationMethod<
  AdminCreateUserRequest & RegionInput,
  AdminCreateUserResponse,
  AdminCreateUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4992, __c156, 0) as any as S.Schema<AdminCreateUserRequest>,
  output: __S(4993, __c156, 1) as any as S.Schema<AdminCreateUserResponse>,
  errors: [
    CodeDeliveryFailureException,
    InternalErrorException,
    InvalidLambdaResponseException,
    InvalidParameterException,
    InvalidPasswordException,
    InvalidSmsRoleAccessPolicyException,
    InvalidSmsRoleTrustRelationshipException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PreconditionNotMetException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UnexpectedLambdaException,
    UnsupportedUserStateException,
    UserLambdaValidationException,
    UsernameExistsException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminCreateUser",
  telemetry: TELEMETRY,
  span: "AdminCreateUser",
}));

export type AdminDeleteSoftwareTokenError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Deletes a user's registered time-based one-time password (TOTP) multi-factor
 * authentication (MFA) factor, also known as a software token. After this operation, the
 * user can no longer sign in with TOTP MFA, and can register a new TOTP factor with
 * `AssociateSoftwareToken`. Use this operation when a user loses access to
 * their TOTP-generating device, for example, a lost or reset phone, and needs to register
 * a new one.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminDeleteSoftwareToken: API.OperationMethod<
  AdminDeleteSoftwareTokenRequest & RegionInput,
  AdminDeleteSoftwareTokenResponse,
  AdminDeleteSoftwareTokenError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5152, __c161, 0) as any as S.Schema<AdminDeleteSoftwareTokenRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminDeleteSoftwareTokenResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminDeleteSoftwareToken",
  telemetry: TELEMETRY,
  span: "AdminDeleteSoftwareToken",
}));

export type AdminDeleteUserError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | CommonErrors;
/**
 * Deletes a user profile in your user pool.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminDeleteUser: API.OperationMethod<
  AdminDeleteUserRequest & RegionInput,
  AdminDeleteUserResponse,
  AdminDeleteUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5184, __c162, 0) as any as S.Schema<AdminDeleteUserRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminDeleteUserResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminDeleteUser",
  telemetry: TELEMETRY,
  span: "AdminDeleteUser",
}));

export type AdminDeleteUserAttributesError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | CommonErrors;
/**
 * Deletes attribute values from a user. This operation doesn't affect tokens for
 * existing user sessions. The next ID token that the user receives will no longer have the
 * deleted attributes.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminDeleteUserAttributes: API.OperationMethod<
  AdminDeleteUserAttributesRequest & RegionInput,
  AdminDeleteUserAttributesResponse,
  AdminDeleteUserAttributesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5216, __c163, 0) as any as S.Schema<AdminDeleteUserAttributesRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminDeleteUserAttributesResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminDeleteUserAttributes",
  telemetry: TELEMETRY,
  span: "AdminDeleteUserAttributes",
}));

export type AdminDisableProviderForUserError =
  | AliasExistsException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | CommonErrors;
/**
 * Prevents the user from signing in with the specified external (SAML or social)
 * identity provider (IdP). If the user that you want to deactivate is a Amazon Cognito user pools
 * native username + password user, they can't use their password to sign in. If the user
 * to deactivate is a linked external IdP user, any link between that user and an existing
 * user is removed. When the external user signs in again, and the user is no longer
 * attached to the previously linked `DestinationUser`, the user must create a
 * new user account.
 *
 * The value of `ProviderName` must match the name of a user pool IdP.
 *
 * To deactivate a local user, set `ProviderName` to `Cognito` and
 * the `ProviderAttributeName` to `Cognito_Subject`. The
 * `ProviderAttributeValue` must be user's local username.
 *
 * The `ProviderAttributeName` must always be `Cognito_Subject` for
 * social IdPs. The `ProviderAttributeValue` must always be the exact subject
 * that was used when the user was originally linked as a source user.
 *
 * For de-linking a SAML identity, there are two scenarios. If the linked identity has
 * not yet been used to sign in, the `ProviderAttributeName` and
 * `ProviderAttributeValue` must be the same values that were used for the
 * `SourceUser` when the identities were originally linked using
 * AdminLinkProviderForUser call. This is also true if the linking was done with
 * `ProviderAttributeName` set to `Cognito_Subject`. If the user
 * has already signed in, the `ProviderAttributeName` must be
 * `Cognito_Subject` and `ProviderAttributeValue` must be the
 * `NameID` from their SAML assertion.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminDisableProviderForUser: API.OperationMethod<
  AdminDisableProviderForUserRequest & RegionInput,
  AdminDisableProviderForUserResponse,
  AdminDisableProviderForUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5280, __c165, 0) as any as S.Schema<AdminDisableProviderForUserRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminDisableProviderForUserResponse>,
  errors: [
    AliasExistsException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminDisableProviderForUser",
  telemetry: TELEMETRY,
  span: "AdminDisableProviderForUser",
}));

export type AdminDisableUserError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | CommonErrors;
/**
 * Deactivates a user profile and revokes all access tokens for the user. A deactivated
 * user can't sign in, but still appears in the responses to `ListUsers`
 * API requests.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminDisableUser: API.OperationMethod<
  AdminDisableUserRequest & RegionInput,
  AdminDisableUserResponse,
  AdminDisableUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5344, __c167, 0) as any as S.Schema<AdminDisableUserRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminDisableUserResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminDisableUser",
  telemetry: TELEMETRY,
  span: "AdminDisableUser",
}));

export type AdminEnableUserError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | CommonErrors;
/**
 * Activates sign-in for a user profile that previously had sign-in access
 * disabled.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminEnableUser: API.OperationMethod<
  AdminEnableUserRequest & RegionInput,
  AdminEnableUserResponse,
  AdminEnableUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5376, __c168, 0) as any as S.Schema<AdminEnableUserRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminEnableUserResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminEnableUser",
  telemetry: TELEMETRY,
  span: "AdminEnableUser",
}));

export type AdminForgetDeviceError =
  | InternalErrorException
  | InvalidParameterException
  | InvalidUserPoolConfigurationException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | CommonErrors;
/**
 * Forgets, or deletes, a remembered device from a user's profile. After you forget
 * the device, the user can no longer complete device authentication with that device and
 * when applicable, must submit MFA codes again. For more information, see Working with devices.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminForgetDevice: API.OperationMethod<
  AdminForgetDeviceRequest & RegionInput,
  AdminForgetDeviceResponse,
  AdminForgetDeviceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5408, __c169, 0) as any as S.Schema<AdminForgetDeviceRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminForgetDeviceResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    InvalidUserPoolConfigurationException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminForgetDevice",
  telemetry: TELEMETRY,
  span: "AdminForgetDevice",
}));

export type AdminGetDeviceError =
  | InternalErrorException
  | InvalidParameterException
  | InvalidUserPoolConfigurationException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given the device key, returns details for a user's device. For more information,
 * see Working with devices.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminGetDevice: API.OperationMethod<
  AdminGetDeviceRequest & RegionInput,
  AdminGetDeviceResponse,
  AdminGetDeviceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5440, __c170, 0) as any as S.Schema<AdminGetDeviceRequest>,
  output: __S(5472, __c171, 0) as any as S.Schema<AdminGetDeviceResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    InvalidUserPoolConfigurationException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminGetDevice",
  telemetry: TELEMETRY,
  span: "AdminGetDevice",
}));

export type AdminGetUserError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | CommonErrors;
/**
 * Given a username, returns details about a user profile in a user pool. You can specify
 * alias attributes in the `Username` request parameter.
 *
 * This operation contributes to your monthly active user (MAU) count for the purpose of
 * billing.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminGetUser: API.OperationMethod<
  AdminGetUserRequest & RegionInput,
  AdminGetUserResponse,
  AdminGetUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5536, __c173, 0) as any as S.Schema<AdminGetUserRequest>,
  output: __S(5537, __c173, 1) as any as S.Schema<AdminGetUserResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminGetUser",
  telemetry: TELEMETRY,
  span: "AdminGetUser",
}));

export type AdminGetUserAuthFactorsError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | CommonErrors;
/**
 * Lists the authentication options for a user in a user pool. Returns the
 * following:
 *
 * - The user's multi-factor authentication (MFA) preferences.
 *
 * - The user's options for choice-based authentication with the
 * `USER_AUTH` flow.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminGetUserAuthFactors: API.OperationMethod<
  AdminGetUserAuthFactorsRequest & RegionInput,
  AdminGetUserAuthFactorsResponse,
  AdminGetUserAuthFactorsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5568, __c174, 0) as any as S.Schema<AdminGetUserAuthFactorsRequest>,
  output: __S(5600, __c175, 0) as any as S.Schema<AdminGetUserAuthFactorsResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminGetUserAuthFactors",
  telemetry: TELEMETRY,
  span: "AdminGetUserAuthFactors",
}));

export type AdminInitiateAuthError =
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidEmailRoleAccessPolicyException
  | InvalidLambdaResponseException
  | InvalidParameterException
  | InvalidSmsRoleAccessPolicyException
  | InvalidSmsRoleTrustRelationshipException
  | InvalidUserPoolConfigurationException
  | MFAMethodNotFoundException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UnexpectedLambdaException
  | UnsupportedOperationException
  | UserLambdaValidationException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Starts sign-in for applications with a server-side component, for example a
 * traditional web application. This operation specifies the authentication flow that
 * you'd like to begin. The authentication flow that you specify must be supported in
 * your app client configuration. For more information about authentication flows, see
 * Authentication flows.
 *
 * This action might generate an SMS text message. Starting June 1, 2021, US telecom carriers
 * require you to register an origination phone number before you can send SMS messages
 * to US phone numbers. If you use SMS text messages in Amazon Cognito, you must register a
 * phone number with Amazon Pinpoint.
 * Amazon Cognito uses the registered number automatically. Otherwise, Amazon Cognito users who must
 * receive SMS messages might not be able to sign up, activate their accounts, or sign
 * in.
 *
 * If you have never used SMS text messages with Amazon Cognito or any other Amazon Web Services service,
 * Amazon Simple Notification Service might place your account in the SMS sandbox. In
 * sandbox
 * mode
 * , you can send messages only to verified phone
 * numbers. After you test your app while in the sandbox environment, you can move out
 * of the sandbox and into production. For more information, see SMS message settings for Amazon Cognito user pools in the Amazon Cognito
 * Developer Guide.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminInitiateAuth: API.OperationMethod<
  AdminInitiateAuthRequest & RegionInput,
  AdminInitiateAuthResponse,
  AdminInitiateAuthError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5632, __c176, 0) as any as S.Schema<AdminInitiateAuthRequest>,
  output: __S(5729, __c179, 1) as any as S.Schema<AdminInitiateAuthResponse>,
  errors: [
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidEmailRoleAccessPolicyException,
    InvalidLambdaResponseException,
    InvalidParameterException,
    InvalidSmsRoleAccessPolicyException,
    InvalidSmsRoleTrustRelationshipException,
    InvalidUserPoolConfigurationException,
    MFAMethodNotFoundException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UnexpectedLambdaException,
    UnsupportedOperationException,
    UserLambdaValidationException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminInitiateAuth",
  telemetry: TELEMETRY,
  span: "AdminInitiateAuth",
}));

export type AdminLinkProviderForUserError =
  | AliasExistsException
  | InternalErrorException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | CommonErrors;
/**
 * Links an existing user account in a user pool, or `DestinationUser`, to an
 * identity from an external IdP, or `SourceUser`, based on a specified
 * attribute name and value from the external IdP.
 *
 * This operation connects a local user profile with a user identity who hasn't yet
 * signed in from their third-party IdP. When the user signs in with their IdP, they get
 * access-control configuration from the local user profile. Linked local users can also
 * sign in with SDK-based API operations like `InitiateAuth` after they sign in
 * at least once through their IdP. For more information, see Linking federated users.
 *
 * The maximum number of federated identities linked to a user is five.
 *
 * Because this API allows a user with an external federated identity to sign in as a
 * local user, it is critical that it only be used with external IdPs and linked
 * attributes that you trust.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminLinkProviderForUser: API.OperationMethod<
  AdminLinkProviderForUserRequest & RegionInput,
  AdminLinkProviderForUserResponse,
  AdminLinkProviderForUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5792, __c181, 0) as any as S.Schema<AdminLinkProviderForUserRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminLinkProviderForUserResponse>,
  errors: [
    AliasExistsException,
    InternalErrorException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminLinkProviderForUser",
  telemetry: TELEMETRY,
  span: "AdminLinkProviderForUser",
}));

export type AdminListDevicesError =
  | InternalErrorException
  | InvalidParameterException
  | InvalidUserPoolConfigurationException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Lists a user's registered devices. Remembered devices are used in authentication
 * services where you offer a "Remember me" option for users who you want to permit to sign
 * in without MFA from a trusted device. Users can bypass MFA while your application
 * performs device SRP authentication on the back end. For more information, see Working with devices.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminListDevices: API.OperationMethod<
  AdminListDevicesRequest & RegionInput,
  AdminListDevicesResponse,
  AdminListDevicesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5824, __c182, 0) as any as S.Schema<AdminListDevicesRequest>,
  output: __S(5857, __c183, 1) as any as S.Schema<AdminListDevicesResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    InvalidUserPoolConfigurationException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminListDevices",
  telemetry: TELEMETRY,
  span: "AdminListDevices",
}));

export type AdminListGroupsForUserError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | CommonErrors;
/**
 * Lists the groups that a user belongs to. User pool groups are identifiers that you can
 * reference from the contents of ID and access tokens, and set preferred IAM roles for
 * identity-pool authentication. For more information, see Adding groups to a user pool.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminListGroupsForUser: API.PaginatedOperationMethod<
  AdminListGroupsForUserRequest & RegionInput,
  AdminListGroupsForUserResponse,
  AdminListGroupsForUserError,
  Credentials | HttpClient.HttpClient,
  GroupType
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5888, __c184, 0) as any as S.Schema<AdminListGroupsForUserRequest>,
  output: __S(5953, __c186, 1) as any as S.Schema<AdminListGroupsForUserResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminListGroupsForUser",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Groups",
    pageSize: "Limit",
  } as const,
  telemetry: TELEMETRY,
  span: "AdminListGroupsForUser",
})) as any;

export type AdminListUserAuthEventsError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | UserPoolAddOnNotEnabledException
  | CommonErrors;
/**
 * Requests a history of user activity and any risks detected as part of Amazon Cognito threat
 * protection. For more information, see Viewing user event history.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminListUserAuthEvents: API.PaginatedOperationMethod<
  AdminListUserAuthEventsRequest & RegionInput,
  AdminListUserAuthEventsResponse,
  AdminListUserAuthEventsError,
  Credentials | HttpClient.HttpClient,
  AuthEventType
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5984, __c187, 0) as any as S.Schema<AdminListUserAuthEventsRequest>,
  output: __S(5992, __c187, 8) as any as S.Schema<AdminListUserAuthEventsResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
    UserPoolAddOnNotEnabledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminListUserAuthEvents",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "AuthEvents",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "AdminListUserAuthEvents",
})) as any;

export type AdminListUserSessionsError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | CommonErrors;
/**
 * Lists the active sessions for a specified user as an administrator. The response
 * includes both token sessions and SSO sessions. Only active sessions are returned;
 * revoked and expired sessions aren't included. Amazon Cognito returns all of a user's sessions in
 * a single page of up to 125 sessions. The results are eventually consistent, and new
 * sessions are typically included within a few seconds.
 */
export const adminListUserSessions: API.OperationMethod<
  AdminListUserSessionsRequest & RegionInput,
  AdminListUserSessionsResponse,
  AdminListUserSessionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6016, __c188, 0) as any as S.Schema<AdminListUserSessionsRequest>,
  output: __S(6051, __c189, 3) as any as S.Schema<AdminListUserSessionsResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminListUserSessions",
  telemetry: TELEMETRY,
  span: "AdminListUserSessions",
}));

export type AdminRemoveUserFromGroupError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | CommonErrors;
/**
 * Given a username and a group name, removes them from the group. User pool groups are
 * identifiers that you can reference from the contents of ID and access tokens, and set
 * preferred IAM roles for identity-pool authentication. For more information, see Adding groups to a user pool.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminRemoveUserFromGroup: API.OperationMethod<
  AdminRemoveUserFromGroupRequest & RegionInput,
  AdminRemoveUserFromGroupResponse,
  AdminRemoveUserFromGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6080, __c190, 0) as any as S.Schema<AdminRemoveUserFromGroupRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminRemoveUserFromGroupResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminRemoveUserFromGroup",
  telemetry: TELEMETRY,
  span: "AdminRemoveUserFromGroup",
}));

export type AdminResetUserPasswordError =
  | InternalErrorException
  | InvalidEmailRoleAccessPolicyException
  | InvalidLambdaResponseException
  | InvalidParameterException
  | InvalidSmsRoleAccessPolicyException
  | InvalidSmsRoleTrustRelationshipException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UnexpectedLambdaException
  | UserLambdaValidationException
  | UserNotFoundException
  | CommonErrors;
/**
 * Begins the password reset process. Sets the requested user's account into a
 * `RESET_REQUIRED` status, and sends them a password-reset code. Your user
 * pool also sends the user a notification with a reset code and the information that their
 * password has been reset. At sign-in, your application or the managed login session
 * receives a challenge to complete the reset by confirming the code and setting a new
 * password.
 *
 * To use this API operation, your user pool must have self-service account recovery
 * configured.
 *
 * This action might generate an SMS text message. Starting June 1, 2021, US telecom carriers
 * require you to register an origination phone number before you can send SMS messages
 * to US phone numbers. If you use SMS text messages in Amazon Cognito, you must register a
 * phone number with Amazon Pinpoint.
 * Amazon Cognito uses the registered number automatically. Otherwise, Amazon Cognito users who must
 * receive SMS messages might not be able to sign up, activate their accounts, or sign
 * in.
 *
 * If you have never used SMS text messages with Amazon Cognito or any other Amazon Web Services service,
 * Amazon Simple Notification Service might place your account in the SMS sandbox. In
 * sandbox
 * mode
 * , you can send messages only to verified phone
 * numbers. After you test your app while in the sandbox environment, you can move out
 * of the sandbox and into production. For more information, see SMS message settings for Amazon Cognito user pools in the Amazon Cognito
 * Developer Guide.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminResetUserPassword: API.OperationMethod<
  AdminResetUserPasswordRequest & RegionInput,
  AdminResetUserPasswordResponse,
  AdminResetUserPasswordError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6112, __c191, 0) as any as S.Schema<AdminResetUserPasswordRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminResetUserPasswordResponse>,
  errors: [
    InternalErrorException,
    InvalidEmailRoleAccessPolicyException,
    InvalidLambdaResponseException,
    InvalidParameterException,
    InvalidSmsRoleAccessPolicyException,
    InvalidSmsRoleTrustRelationshipException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UnexpectedLambdaException,
    UserLambdaValidationException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminResetUserPassword",
  telemetry: TELEMETRY,
  span: "AdminResetUserPassword",
}));

export type AdminRespondToAuthChallengeError =
  | AliasExistsException
  | CodeMismatchException
  | ExpiredCodeException
  | InternalErrorException
  | InvalidEmailRoleAccessPolicyException
  | InvalidLambdaResponseException
  | InvalidParameterException
  | InvalidPasswordException
  | InvalidSmsRoleAccessPolicyException
  | InvalidSmsRoleTrustRelationshipException
  | InvalidUserPoolConfigurationException
  | MFAMethodNotFoundException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordHistoryPolicyViolationException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | SoftwareTokenMFANotFoundException
  | TooManyRequestsException
  | UnexpectedLambdaException
  | UserLambdaValidationException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Some API operations in a user pool generate a challenge, like a prompt for an MFA
 * code, for device authentication that bypasses MFA, or for a custom authentication
 * challenge. An `AdminRespondToAuthChallenge` API request provides the answer
 * to that challenge, like a code or a secure remote password (SRP). The parameters of a
 * response to an authentication challenge vary with the type of challenge.
 *
 * For more information about custom authentication challenges, see Custom
 * authentication challenge Lambda triggers.
 *
 * This action might generate an SMS text message. Starting June 1, 2021, US telecom carriers
 * require you to register an origination phone number before you can send SMS messages
 * to US phone numbers. If you use SMS text messages in Amazon Cognito, you must register a
 * phone number with Amazon Pinpoint.
 * Amazon Cognito uses the registered number automatically. Otherwise, Amazon Cognito users who must
 * receive SMS messages might not be able to sign up, activate their accounts, or sign
 * in.
 *
 * If you have never used SMS text messages with Amazon Cognito or any other Amazon Web Services service,
 * Amazon Simple Notification Service might place your account in the SMS sandbox. In
 * sandbox
 * mode
 * , you can send messages only to verified phone
 * numbers. After you test your app while in the sandbox environment, you can move out
 * of the sandbox and into production. For more information, see SMS message settings for Amazon Cognito user pools in the Amazon Cognito
 * Developer Guide.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminRespondToAuthChallenge: API.OperationMethod<
  AdminRespondToAuthChallengeRequest & RegionInput,
  AdminRespondToAuthChallengeResponse,
  AdminRespondToAuthChallengeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6144, __c192, 0) as any as S.Schema<AdminRespondToAuthChallengeRequest>,
  output: __S(5729, __c179, 1) as any as S.Schema<AdminRespondToAuthChallengeResponse>,
  errors: [
    AliasExistsException,
    CodeMismatchException,
    ExpiredCodeException,
    InternalErrorException,
    InvalidEmailRoleAccessPolicyException,
    InvalidLambdaResponseException,
    InvalidParameterException,
    InvalidPasswordException,
    InvalidSmsRoleAccessPolicyException,
    InvalidSmsRoleTrustRelationshipException,
    InvalidUserPoolConfigurationException,
    MFAMethodNotFoundException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordHistoryPolicyViolationException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    SoftwareTokenMFANotFoundException,
    TooManyRequestsException,
    UnexpectedLambdaException,
    UserLambdaValidationException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminRespondToAuthChallenge",
  telemetry: TELEMETRY,
  span: "AdminRespondToAuthChallenge",
}));

export type AdminRevokeUserSessionError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | CommonErrors;
/**
 * Revokes a specific user session as an administrator. Amazon Cognito revokes all refresh and
 * access tokens that are associated with the session and deletes the session record. You
 * can revoke either a token session or an SSO session, and you can optionally cascade the
 * revocation to linked sessions.
 */
export const adminRevokeUserSession: API.OperationMethod<
  AdminRevokeUserSessionRequest & RegionInput,
  AdminRevokeUserSessionResponse,
  AdminRevokeUserSessionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6176, __c193, 0) as any as S.Schema<AdminRevokeUserSessionRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminRevokeUserSessionResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminRevokeUserSession",
  telemetry: TELEMETRY,
  span: "AdminRevokeUserSession",
}));

export type AdminSetUserMFAPreferenceError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Sets the user's multi-factor authentication (MFA) preference, including which MFA
 * options are activated, and if any are preferred. Only one factor can be set as
 * preferred. The preferred MFA factor will be used to authenticate a user if multiple
 * factors are activated. If multiple options are activated and no preference is set, a
 * challenge to choose an MFA option will be returned during sign-in.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminSetUserMFAPreference: API.OperationMethod<
  AdminSetUserMFAPreferenceRequest & RegionInput,
  AdminSetUserMFAPreferenceResponse,
  AdminSetUserMFAPreferenceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6208, __c194, 0) as any as S.Schema<AdminSetUserMFAPreferenceRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminSetUserMFAPreferenceResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminSetUserMFAPreference",
  telemetry: TELEMETRY,
  span: "AdminSetUserMFAPreference",
}));

export type AdminSetUserPasswordError =
  | InternalErrorException
  | InvalidParameterException
  | InvalidPasswordException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordHistoryPolicyViolationException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | CommonErrors;
/**
 * Sets the specified user's password in a user pool. This operation administratively
 * sets a temporary or permanent password for a user. With this operation, you can bypass
 * self-service password changes and permit immediate sign-in with the password that you
 * set. To do this, set `Permanent` to `true`.
 *
 * You can also set a new temporary password in this request, send it to a user, and
 * require them to choose a new password on their next sign-in. To do this, set
 * `Permanent` to `false`.
 *
 * If the password is temporary, the user's `Status` becomes
 * `FORCE_CHANGE_PASSWORD`. When the user next tries to sign in, the
 * `InitiateAuth` or `AdminInitiateAuth` response includes the
 * `NEW_PASSWORD_REQUIRED` challenge. If the user doesn't sign in
 * before the temporary password expires, they can no longer sign in and you must repeat
 * this operation to set a temporary or permanent password for them.
 *
 * After the user sets a new password, or if you set a permanent password, their status
 * becomes `Confirmed`.
 *
 * `AdminSetUserPassword` can set a password for the user profile that Amazon Cognito
 * creates for third-party federated users. When you set a password, the federated user's
 * status changes from `EXTERNAL_PROVIDER` to `CONFIRMED`. A user in
 * this state can sign in as a federated user, and initiate authentication flows in the API
 * like a linked native user. They can also modify their password and attributes in
 * token-authenticated API requests like `ChangePassword` and
 * `UpdateUserAttributes`. As a best security practice and to keep users in
 * sync with your external IdP, don't set passwords on federated user profiles. To set up a
 * federated user for native sign-in with a linked native user, refer to Linking federated users to an existing user
 * profile.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminSetUserPassword: API.OperationMethod<
  AdminSetUserPasswordRequest & RegionInput,
  AdminSetUserPasswordResponse,
  AdminSetUserPasswordError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6304, __c197, 0) as any as S.Schema<AdminSetUserPasswordRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminSetUserPasswordResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    InvalidPasswordException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordHistoryPolicyViolationException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminSetUserPassword",
  telemetry: TELEMETRY,
  span: "AdminSetUserPassword",
}));

export type AdminSetUserSettingsError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | UserNotFoundException
  | CommonErrors;
/**
 * *This action is no longer supported.* You can use it to configure
 * only SMS MFA. You can't use it to configure time-based one-time password (TOTP) software
 * token MFA.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminSetUserSettings: API.OperationMethod<
  AdminSetUserSettingsRequest & RegionInput,
  AdminSetUserSettingsResponse,
  AdminSetUserSettingsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6336, __c198, 0) as any as S.Schema<AdminSetUserSettingsRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminSetUserSettingsResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminSetUserSettings",
  telemetry: TELEMETRY,
  span: "AdminSetUserSettings",
}));

export type AdminUpdateAuthEventFeedbackError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | UserPoolAddOnNotEnabledException
  | CommonErrors;
/**
 * Provides the feedback for an authentication event generated by threat protection
 * features. Your response indicates that you think that the event either was from a valid
 * user or was an unwanted authentication attempt. This feedback improves the risk
 * evaluation decision for the user pool as part of Amazon Cognito threat protection.
 * To activate this setting, your user pool must be on the
 * Plus tier.
 *
 * To train the threat-protection model to recognize trusted and untrusted sign-in
 * characteristics, configure threat protection in audit-only mode and provide a mechanism
 * for users or administrators to submit feedback. Your feedback can tell Amazon Cognito that a risk
 * rating was assigned at a level you don't agree with.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminUpdateAuthEventFeedback: API.OperationMethod<
  AdminUpdateAuthEventFeedbackRequest & RegionInput,
  AdminUpdateAuthEventFeedbackResponse,
  AdminUpdateAuthEventFeedbackError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6368, __c199, 0) as any as S.Schema<AdminUpdateAuthEventFeedbackRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminUpdateAuthEventFeedbackResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
    UserPoolAddOnNotEnabledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminUpdateAuthEventFeedback",
  telemetry: TELEMETRY,
  span: "AdminUpdateAuthEventFeedback",
}));

export type AdminUpdateDeviceStatusError =
  | InternalErrorException
  | InvalidParameterException
  | InvalidUserPoolConfigurationException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | CommonErrors;
/**
 * Updates the status of a user's device so that it is marked as remembered or not
 * remembered for the purpose of device authentication. Device authentication is a
 * "remember me" mechanism that silently completes sign-in from trusted devices with a
 * device key instead of a user-provided MFA code. This operation changes the status of a
 * device without deleting it, so you can enable it again later. For more information about
 * device authentication, see Working with devices.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminUpdateDeviceStatus: API.OperationMethod<
  AdminUpdateDeviceStatusRequest & RegionInput,
  AdminUpdateDeviceStatusResponse,
  AdminUpdateDeviceStatusError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6400, __c200, 0) as any as S.Schema<AdminUpdateDeviceStatusRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminUpdateDeviceStatusResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    InvalidUserPoolConfigurationException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminUpdateDeviceStatus",
  telemetry: TELEMETRY,
  span: "AdminUpdateDeviceStatus",
}));

export type AdminUpdateUserAttributesError =
  | AliasExistsException
  | InternalErrorException
  | InvalidEmailRoleAccessPolicyException
  | InvalidLambdaResponseException
  | InvalidParameterException
  | InvalidSmsRoleAccessPolicyException
  | InvalidSmsRoleTrustRelationshipException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UnexpectedLambdaException
  | UserLambdaValidationException
  | UserNotFoundException
  | CommonErrors;
/**
 * Updates the specified user's attributes. To delete an attribute from your user,
 * submit the attribute in your API request with a blank value.
 *
 * For custom attributes, you must add a `custom:` prefix to the attribute
 * name, for example `custom:department`.
 *
 * This operation can set a user's email address or phone number as verified and
 * permit immediate sign-in in user pools that require verification of these attributes. To
 * do this, set the `email_verified` or `phone_number_verified`
 * attribute to `true`.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 *
 * This action might generate an SMS text message. Starting June 1, 2021, US telecom carriers
 * require you to register an origination phone number before you can send SMS messages
 * to US phone numbers. If you use SMS text messages in Amazon Cognito, you must register a
 * phone number with Amazon Pinpoint.
 * Amazon Cognito uses the registered number automatically. Otherwise, Amazon Cognito users who must
 * receive SMS messages might not be able to sign up, activate their accounts, or sign
 * in.
 *
 * If you have never used SMS text messages with Amazon Cognito or any other Amazon Web Services service,
 * Amazon Simple Notification Service might place your account in the SMS sandbox. In
 * sandbox
 * mode
 * , you can send messages only to verified phone
 * numbers. After you test your app while in the sandbox environment, you can move out
 * of the sandbox and into production. For more information, see SMS message settings for Amazon Cognito user pools in the Amazon Cognito
 * Developer Guide.
 */
export const adminUpdateUserAttributes: API.OperationMethod<
  AdminUpdateUserAttributesRequest & RegionInput,
  AdminUpdateUserAttributesResponse,
  AdminUpdateUserAttributesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6432, __c201, 0) as any as S.Schema<AdminUpdateUserAttributesRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminUpdateUserAttributesResponse>,
  errors: [
    AliasExistsException,
    InternalErrorException,
    InvalidEmailRoleAccessPolicyException,
    InvalidLambdaResponseException,
    InvalidParameterException,
    InvalidSmsRoleAccessPolicyException,
    InvalidSmsRoleTrustRelationshipException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UnexpectedLambdaException,
    UserLambdaValidationException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminUpdateUserAttributes",
  telemetry: TELEMETRY,
  span: "AdminUpdateUserAttributes",
}));

export type AdminUserGlobalSignOutError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | CommonErrors;
/**
 * Invalidates the identity, access, and refresh tokens that Amazon Cognito issued to a user. Call
 * this operation with your administrative credentials when your user signs out of your
 * app. This results in the following behavior.
 *
 * - Amazon Cognito no longer accepts *token-authorized* user operations
 * that you authorize with a signed-out user's access tokens. For more information,
 * see Using the Amazon Cognito user pools API and user pool
 * endpoints.
 *
 * Amazon Cognito returns an `Access Token has been revoked` error when your
 * app attempts to authorize a user pools API request with a revoked access token
 * that contains the scope `aws.cognito.signin.user.admin`.
 *
 * - Amazon Cognito no longer accepts a signed-out user's ID token in a GetId request to an identity pool with
 * `ServerSideTokenCheck` enabled for its user pool IdP
 * configuration in CognitoIdentityProvider.
 *
 * - Amazon Cognito no longer accepts a signed-out user's refresh tokens in refresh
 * requests.
 *
 * Other requests might be valid until your user's token expires. This operation
 * doesn't clear the managed login session cookie. To clear the session for
 * a user who signed in with managed login or the classic hosted UI, direct their browser
 * session to the logout endpoint.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const adminUserGlobalSignOut: API.OperationMethod<
  AdminUserGlobalSignOutRequest & RegionInput,
  AdminUserGlobalSignOutResponse,
  AdminUserGlobalSignOutError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6464, __c202, 0) as any as S.Schema<AdminUserGlobalSignOutRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<AdminUserGlobalSignOutResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AdminUserGlobalSignOut",
  telemetry: TELEMETRY,
  span: "AdminUserGlobalSignOut",
}));

export type AssociateManagedLoginBrandingError =
  | ConcurrentModificationException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Assigns an Amazon Cognito managed login branding style to an app client. The app client then
 * displays that style in managed login. You can assign one style to multiple app clients
 * and reuse a single style across your user pool.
 *
 * When the app client currently displays another style, this operation moves it to the
 * requested style in one step, so that managed login is never without a style. The style
 * that the app client left remains in your user pool, even when it has no other app
 * clients. You can assign it to app clients again, or delete it.
 *
 * When the app client already displays the requested style, this operation changes
 * nothing and returns the existing assignment.
 *
 * You can assign a style to a maximum of 100 app clients. For more information about
 * quotas, see Quotas in Amazon Cognito.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const associateManagedLoginBranding: API.OperationMethod<
  AssociateManagedLoginBrandingRequest & RegionInput,
  AssociateManagedLoginBrandingResponse,
  AssociateManagedLoginBrandingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6496, __c203, 0) as any as S.Schema<AssociateManagedLoginBrandingRequest>,
  output: __S(6497, __c203, 1) as any as S.Schema<AssociateManagedLoginBrandingResponse>,
  errors: [
    ConcurrentModificationException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateManagedLoginBranding",
  telemetry: TELEMETRY,
  span: "AssociateManagedLoginBranding",
}));

export type AssociateSoftwareTokenError =
  | ConcurrentModificationException
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | SoftwareTokenMFANotFoundException
  | CommonErrors;
/**
 * Begins setup of time-based one-time password (TOTP) multi-factor authentication (MFA)
 * for a user, with a unique private key that Amazon Cognito generates and returns in the API
 * response. You can authorize an `AssociateSoftwareToken` request with either
 * the user's access token, or a session string from a challenge response that you received
 * from Amazon Cognito.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 */
export const associateSoftwareToken: API.OperationMethod<
  AssociateSoftwareTokenRequest & RegionInput,
  AssociateSoftwareTokenResponse,
  AssociateSoftwareTokenError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6560, __c205, 0) as any as S.Schema<AssociateSoftwareTokenRequest>,
  output: __S(6561, __c205, 1) as any as S.Schema<AssociateSoftwareTokenResponse>,
  errors: [
    ConcurrentModificationException,
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    SoftwareTokenMFANotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateSoftwareToken",
  telemetry: TELEMETRY,
  span: "AssociateSoftwareToken",
}));

export type AssociateTermsError =
  | ConcurrentModificationException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Assigns a set of Amazon Cognito terms documents to an app client. The app client then displays
 * links to those documents in the sign-up page of managed login. You can assign one set of
 * terms documents to multiple app clients and reuse a single set across your user
 * pool.
 *
 * An app client displays one set of terms documents for each `TermsName`, for
 * example one `terms-of-use` document and one `privacy-policy`
 * document. When the app client is already assigned another set with the same
 * `TermsName`, this operation moves it to the requested set in one step.
 * The set that the app client left remains in your user pool, even when it has no other
 * app clients. You can assign it to app clients again, or delete it.
 *
 * When the `TermsName` differs, the app client keeps its existing assignment
 * and gains an additional one.
 *
 * When the app client is already assigned the requested terms documents, this operation
 * changes nothing and returns the existing assignment.
 *
 * You can assign a set of terms documents to a maximum of 100 app clients. For more
 * information about quotas, see Quotas in Amazon Cognito.
 *
 * For more information, see Terms documents.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const associateTerms: API.OperationMethod<
  AssociateTermsRequest & RegionInput,
  AssociateTermsResponse,
  AssociateTermsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6592, __c206, 0) as any as S.Schema<AssociateTermsRequest>,
  output: __S(6593, __c206, 1) as any as S.Schema<AssociateTermsResponse>,
  errors: [
    ConcurrentModificationException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateTerms",
  telemetry: TELEMETRY,
  span: "AssociateTerms",
}));

export type CancelPointInTimeRecoveryError =
  | ConcurrentModificationException
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Cancels a point-in-time recovery of a user pool before Amazon Cognito applies any changes.
 * You can cancel a recovery when its status is `PREVIEW_GENERATING` or
 * `PREVIEW_GENERATED`. When you cancel a recovery, Amazon Cognito discards the
 * recovery preview, resumes write operations in the user pool, and sets the status of
 * the recovery to `PREVIEW_CANCELLED`. Your user pool data doesn't
 * change.
 *
 * You can't cancel a recovery after you start it with a request.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const cancelPointInTimeRecovery: API.OperationMethod<
  CancelPointInTimeRecoveryRequest & RegionInput,
  CancelPointInTimeRecoveryResponse,
  CancelPointInTimeRecoveryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6656, __c208, 0) as any as S.Schema<CancelPointInTimeRecoveryRequest>,
  output: __S(6691, __c209, 3) as any as S.Schema<CancelPointInTimeRecoveryResponse>,
  errors: [
    ConcurrentModificationException,
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelPointInTimeRecovery",
  telemetry: TELEMETRY,
  span: "CancelPointInTimeRecovery",
}));

export type ChangePasswordError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | InvalidPasswordException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordHistoryPolicyViolationException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Changes the password for the currently signed-in user.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const changePassword: API.OperationMethod<
  ChangePasswordRequest & RegionInput,
  ChangePasswordResponse,
  ChangePasswordError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6720, __c210, 0) as any as S.Schema<ChangePasswordRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<ChangePasswordResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    InvalidPasswordException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordHistoryPolicyViolationException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ChangePassword",
  telemetry: TELEMETRY,
  span: "ChangePassword",
}));

export type CompleteWebAuthnRegistrationError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | TooManyRequestsException
  | WebAuthnChallengeNotFoundException
  | WebAuthnClientMismatchException
  | WebAuthnCredentialNotSupportedException
  | WebAuthnNotEnabledException
  | WebAuthnOriginNotAllowedException
  | WebAuthnRelyingPartyMismatchException
  | CommonErrors;
/**
 * Completes registration of a passkey authenticator for the currently signed-in
 * user.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 */
export const completeWebAuthnRegistration: API.OperationMethod<
  CompleteWebAuthnRegistrationRequest & RegionInput,
  CompleteWebAuthnRegistrationResponse,
  CompleteWebAuthnRegistrationError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6752, __c211, 0) as any as S.Schema<CompleteWebAuthnRegistrationRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<CompleteWebAuthnRegistrationResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    TooManyRequestsException,
    WebAuthnChallengeNotFoundException,
    WebAuthnClientMismatchException,
    WebAuthnCredentialNotSupportedException,
    WebAuthnNotEnabledException,
    WebAuthnOriginNotAllowedException,
    WebAuthnRelyingPartyMismatchException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CompleteWebAuthnRegistration",
  telemetry: TELEMETRY,
  span: "CompleteWebAuthnRegistration",
}));

export type ConfirmDeviceError =
  | DeviceKeyExistsException
  | ForbiddenException
  | InternalErrorException
  | InvalidLambdaResponseException
  | InvalidParameterException
  | InvalidPasswordException
  | InvalidUserPoolConfigurationException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UsernameExistsException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Confirms a device that a user wants to remember. A remembered device is a "Remember me
 * on this device" option for user pools that perform authentication with the device key of
 * a trusted device in the back end, instead of a user-provided MFA code. For more
 * information about device authentication, see Working with user devices in your user pool.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const confirmDevice: API.OperationMethod<
  ConfirmDeviceRequest & RegionInput,
  ConfirmDeviceResponse,
  ConfirmDeviceError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6785, __c212, 1) as any as S.Schema<ConfirmDeviceRequest>,
  output: __S(6786, __c212, 2) as any as S.Schema<ConfirmDeviceResponse>,
  errors: [
    DeviceKeyExistsException,
    ForbiddenException,
    InternalErrorException,
    InvalidLambdaResponseException,
    InvalidParameterException,
    InvalidPasswordException,
    InvalidUserPoolConfigurationException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UsernameExistsException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ConfirmDevice",
  telemetry: TELEMETRY,
  span: "ConfirmDevice",
}));

export type ConfirmForgotPasswordError =
  | CodeMismatchException
  | ExpiredCodeException
  | ForbiddenException
  | InternalErrorException
  | InvalidLambdaResponseException
  | InvalidParameterException
  | InvalidPasswordException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordHistoryPolicyViolationException
  | ResourceNotFoundException
  | TooManyFailedAttemptsException
  | TooManyRequestsException
  | UnexpectedLambdaException
  | UserLambdaValidationException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * This public API operation accepts a confirmation code that Amazon Cognito sent to a user and
 * accepts a new password for that user.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const confirmForgotPassword: API.OperationMethod<
  ConfirmForgotPasswordRequest & RegionInput,
  ConfirmForgotPasswordResponse,
  ConfirmForgotPasswordError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6816, __c213, 0) as any as S.Schema<ConfirmForgotPasswordRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<ConfirmForgotPasswordResponse>,
  errors: [
    CodeMismatchException,
    ExpiredCodeException,
    ForbiddenException,
    InternalErrorException,
    InvalidLambdaResponseException,
    InvalidParameterException,
    InvalidPasswordException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordHistoryPolicyViolationException,
    ResourceNotFoundException,
    TooManyFailedAttemptsException,
    TooManyRequestsException,
    UnexpectedLambdaException,
    UserLambdaValidationException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ConfirmForgotPassword",
  telemetry: TELEMETRY,
  span: "ConfirmForgotPassword",
}));

export type ConfirmSignUpError =
  | AliasExistsException
  | CodeMismatchException
  | ExpiredCodeException
  | ForbiddenException
  | InternalErrorException
  | InvalidLambdaResponseException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyFailedAttemptsException
  | TooManyRequestsException
  | UnexpectedLambdaException
  | UserLambdaValidationException
  | UserNotFoundException
  | CommonErrors;
/**
 * Confirms the account of a new user. This public API operation submits a code that
 * Amazon Cognito sent to your user when they signed up in your user pool. After your user enters
 * their code, they confirm ownership of the email address or phone number that they
 * provided, and their user account becomes active. Depending on your user pool
 * configuration, your users will receive their confirmation code in an email or SMS
 * message.
 *
 * Local users who signed up in your user pool are the only type of user who can confirm
 * sign-up with a code. Users who federate through an external identity provider (IdP) have
 * already been confirmed by their IdP.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const confirmSignUp: API.OperationMethod<
  ConfirmSignUpRequest & RegionInput,
  ConfirmSignUpResponse,
  ConfirmSignUpError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<ConfirmSignUpRequest>,
  output: __S(1, __c0, 1) as any as S.Schema<ConfirmSignUpResponse>,
  errors: [
    AliasExistsException,
    CodeMismatchException,
    ExpiredCodeException,
    ForbiddenException,
    InternalErrorException,
    InvalidLambdaResponseException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyFailedAttemptsException,
    TooManyRequestsException,
    UnexpectedLambdaException,
    UserLambdaValidationException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ConfirmSignUp",
  telemetry: TELEMETRY,
  span: "ConfirmSignUp",
}));

export type CreateCIMDPolicyError =
  | ConcurrentModificationException
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Creates a Client ID Metadata Document (CIMD) policy for an app client. With a CIMD
 * policy, OAuth clients can identify themselves to your user pool with an HTTPS URL as
 * their client ID. Amazon Cognito retrieves the client metadata document from that URL and
 * accepts the client only when the URL matches one of the URL patterns in the
 * policy.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const createCIMDPolicy: API.OperationMethod<
  CreateCIMDPolicyRequest & RegionInput,
  CreateCIMDPolicyResponse,
  CreateCIMDPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c1, 0) as any as S.Schema<CreateCIMDPolicyRequest>,
  output: __S(65, __c2, 1) as any as S.Schema<CreateCIMDPolicyResponse>,
  errors: [
    ConcurrentModificationException,
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateCIMDPolicy",
  telemetry: TELEMETRY,
  span: "CreateCIMDPolicy",
}));

export type CreateGroupError =
  | GroupExistsException
  | InternalErrorException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Creates a new group in the specified user pool. For more information about user pool
 * groups, see Adding groups to a user pool.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const createGroup: API.OperationMethod<
  CreateGroupRequest & RegionInput,
  CreateGroupResponse,
  CreateGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c3, 0) as any as S.Schema<CreateGroupRequest>,
  output: __S(128, __c4, 0) as any as S.Schema<CreateGroupResponse>,
  errors: [
    GroupExistsException,
    InternalErrorException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateGroup",
  telemetry: TELEMETRY,
  span: "CreateGroup",
}));

export type CreateIdentityProviderError =
  | DuplicateProviderException
  | InternalErrorException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Adds a configuration and trust relationship between a third-party identity provider
 * (IdP) and a user pool. Amazon Cognito accepts sign-in with third-party identity providers through
 * managed login and OIDC relying-party libraries. For more information, see Third-party IdP sign-in.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const createIdentityProvider: API.OperationMethod<
  CreateIdentityProviderRequest & RegionInput,
  CreateIdentityProviderResponse,
  CreateIdentityProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c5, 0) as any as S.Schema<CreateIdentityProviderRequest>,
  output: __S(193, __c6, 1) as any as S.Schema<CreateIdentityProviderResponse>,
  errors: [
    DuplicateProviderException,
    InternalErrorException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateIdentityProvider",
  telemetry: TELEMETRY,
  span: "CreateIdentityProvider",
}));

export type CreateManagedLoginBrandingError =
  | ConcurrentModificationException
  | InternalErrorException
  | InvalidParameterException
  | LimitExceededException
  | ManagedLoginBrandingExistsException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Creates a new set of branding settings for a user pool style in Amazon Cognito. This operation
 * programmatically creates a new style in the branding editor.
 *
 * To assign the new style to an app client immediately, provide a
 * `ClientId`. To create a style that you want to assign to app clients
 * later, omit `ClientId` and then assign the style with .
 *
 * Provides values for UI customization in a `Settings` JSON object and image
 * files in an `Assets` array. To send the JSON object `Document`
 * type parameter in `Settings`, you might need to update to the most recent
 * version of your Amazon Web Services SDK. To create a new style with default settings, set
 * `UseCognitoProvidedValues` to `true` and don't provide
 * values for any other options.
 *
 * This operation has a 2-megabyte request-size limit and include the CSS settings and
 * image assets for your app client. Your branding settings might exceed 2MB in size. Amazon Cognito
 * doesn't require that you pass all parameters in one request and preserves existing
 * style settings that you don't specify. If your request is larger than 2MB, separate it
 * into multiple requests, each with a size smaller than the limit.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const createManagedLoginBranding: API.OperationMethod<
  CreateManagedLoginBrandingRequest & RegionInput,
  CreateManagedLoginBrandingResponse,
  CreateManagedLoginBrandingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c7, 0) as any as S.Schema<CreateManagedLoginBrandingRequest>,
  output: __S(259, __c8, 3) as any as S.Schema<CreateManagedLoginBrandingResponse>,
  errors: [
    ConcurrentModificationException,
    InternalErrorException,
    InvalidParameterException,
    LimitExceededException,
    ManagedLoginBrandingExistsException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateManagedLoginBranding",
  telemetry: TELEMETRY,
  span: "CreateManagedLoginBranding",
}));

export type CreateResourceServerError =
  | InternalErrorException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Creates a new OAuth2.0 resource server and defines custom scopes within it. Resource
 * servers are associated with custom scopes and machine-to-machine (M2M) authorization.
 * For more information, see Access control with resource servers.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const createResourceServer: API.OperationMethod<
  CreateResourceServerRequest & RegionInput,
  CreateResourceServerResponse,
  CreateResourceServerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(288, __c9, 0) as any as S.Schema<CreateResourceServerRequest>,
  output: __S(352, __c11, 0) as any as S.Schema<CreateResourceServerResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateResourceServer",
  telemetry: TELEMETRY,
  span: "CreateResourceServer",
}));

export type CreateTermsError =
  | ConcurrentModificationException
  | InternalErrorException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TermsExistsException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Creates terms documents in an Amazon Cognito user pool. When Terms and conditions and Privacy
 * policy documents are configured, an app client that is assigned them displays links to
 * them in the sign-up page of managed login for the app client.
 *
 * To assign the new terms documents to an app client immediately, provide a
 * `ClientId`. To create terms documents that you want to assign to app
 * clients later, omit `ClientId` and then assign them with .
 *
 * You can provide URLs for terms documents in the languages that are supported by managed login localization. Amazon Cognito directs users to the terms documents for
 * their current language, with fallback to `default` if no document exists for
 * the language.
 *
 * Each request accepts one type of terms document and a map of language-to-link for that
 * document type. You must provide both types of terms documents in at least one language
 * before Amazon Cognito displays your terms documents. Supply each type in separate
 * requests.
 *
 * For more information, see Terms documents.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const createTerms: API.OperationMethod<
  CreateTermsRequest & RegionInput,
  CreateTermsResponse,
  CreateTermsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(384, __c12, 0) as any as S.Schema<CreateTermsRequest>,
  output: __S(417, __c13, 1) as any as S.Schema<CreateTermsResponse>,
  errors: [
    ConcurrentModificationException,
    InternalErrorException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TermsExistsException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateTerms",
  telemetry: TELEMETRY,
  span: "CreateTerms",
}));

export type CreateUserImportJobError =
  | InternalErrorException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PreconditionNotMetException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Creates a user import job. You can import users into user pools from a comma-separated
 * values (CSV) file without adding Amazon Cognito MAU costs to your Amazon Web Services bill.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const createUserImportJob: API.OperationMethod<
  CreateUserImportJobRequest & RegionInput,
  CreateUserImportJobResponse,
  CreateUserImportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c14, 0) as any as S.Schema<CreateUserImportJobRequest>,
  output: __S(512, __c16, 0) as any as S.Schema<CreateUserImportJobResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PreconditionNotMetException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateUserImportJob",
  telemetry: TELEMETRY,
  span: "CreateUserImportJob",
}));

export type CreateUserPoolError =
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidEmailRoleAccessPolicyException
  | InvalidParameterException
  | InvalidSmsRoleAccessPolicyException
  | InvalidSmsRoleTrustRelationshipException
  | LimitExceededException
  | NotAuthorizedException
  | TierChangeNotAllowedException
  | TooManyRequestsException
  | UserPoolTaggingException
  | CommonErrors;
/**
 * Creates a new Amazon Cognito user pool. This operation sets basic and advanced configuration
 * options.
 *
 * If you don't provide a value for an attribute, Amazon Cognito sets it to its default value.
 *
 * This action might generate an SMS text message. Starting June 1, 2021, US telecom carriers
 * require you to register an origination phone number before you can send SMS messages
 * to US phone numbers. If you use SMS text messages in Amazon Cognito, you must register a
 * phone number with Amazon Pinpoint.
 * Amazon Cognito uses the registered number automatically. Otherwise, Amazon Cognito users who must
 * receive SMS messages might not be able to sign up, activate their accounts, or sign
 * in.
 *
 * If you have never used SMS text messages with Amazon Cognito or any other Amazon Web Services service,
 * Amazon Simple Notification Service might place your account in the SMS sandbox. In
 * sandbox
 * mode
 * , you can send messages only to verified phone
 * numbers. After you test your app while in the sandbox environment, you can move out
 * of the sandbox and into production. For more information, see SMS message settings for Amazon Cognito user pools in the Amazon Cognito
 * Developer Guide.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const createUserPool: API.OperationMethod<
  CreateUserPoolRequest & RegionInput,
  CreateUserPoolResponse,
  CreateUserPoolError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c17, 0) as any as S.Schema<CreateUserPoolRequest>,
  output: __S(578, __c18, 2) as any as S.Schema<CreateUserPoolResponse>,
  errors: [
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidEmailRoleAccessPolicyException,
    InvalidParameterException,
    InvalidSmsRoleAccessPolicyException,
    InvalidSmsRoleTrustRelationshipException,
    LimitExceededException,
    NotAuthorizedException,
    TierChangeNotAllowedException,
    TooManyRequestsException,
    UserPoolTaggingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateUserPool",
  telemetry: TELEMETRY,
  span: "CreateUserPool",
}));

export type CreateUserPoolClientError =
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidOAuthFlowException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | ScopeDoesNotExistException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Creates an app client in a user pool. This operation sets basic and advanced
 * configuration options.
 *
 * Unlike app clients created in the console, Amazon Cognito doesn't automatically assign a
 * branding style to app clients that you configure with this API operation. Managed login and classic hosted UI pages aren't
 * available for your client until after you apply a branding style.
 *
 * If you don't provide a value for an attribute, Amazon Cognito sets it to its default value.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const createUserPoolClient: API.OperationMethod<
  CreateUserPoolClientRequest & RegionInput,
  CreateUserPoolClientResponse,
  CreateUserPoolClientError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(704, __c22, 0) as any as S.Schema<CreateUserPoolClientRequest>,
  output: __S(740, __c23, 4) as any as S.Schema<CreateUserPoolClientResponse>,
  errors: [
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidOAuthFlowException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    ScopeDoesNotExistException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateUserPoolClient",
  telemetry: TELEMETRY,
  span: "CreateUserPoolClient",
}));

export type CreateUserPoolDomainError =
  | ConcurrentModificationException
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * A user pool domain hosts managed login, an authorization server and web server for
 * authentication in your application. This operation creates a new user pool prefix domain
 * or custom domain and sets the managed login branding version. Set the branding version
 * to `1` for hosted UI (classic) or `2` for managed login. When you
 * choose a custom domain, you must provide an SSL certificate in the US East (N. Virginia)
 * Amazon Web Services Region in your request.
 *
 * Your prefix domain might take up to one minute to take effect. Your custom domain is
 * online within five minutes, but it can take up to one hour to distribute your SSL
 * certificate.
 *
 * For more information about adding a custom domain to your user pool, see Configuring a user pool domain.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const createUserPoolDomain: API.OperationMethod<
  CreateUserPoolDomainRequest & RegionInput,
  CreateUserPoolDomainResponse,
  CreateUserPoolDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(768, __c24, 0) as any as S.Schema<CreateUserPoolDomainRequest>,
  output: __S(832, __c26, 0) as any as S.Schema<CreateUserPoolDomainResponse>,
  errors: [
    ConcurrentModificationException,
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateUserPoolDomain",
  telemetry: TELEMETRY,
  span: "CreateUserPoolDomain",
}));

export type CreateUserPoolReplicaError =
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserPoolTaggingException
  | CommonErrors;
/**
 * Creates a replica of an existing user pool in a specified Amazon Web Services Region. The replica
 * enables multi-region replication for high availability and disaster recovery. To create
 * a replica, you must have permissions to create user pools in the target Region.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const createUserPoolReplica: API.OperationMethod<
  CreateUserPoolReplicaRequest & RegionInput,
  CreateUserPoolReplicaResponse,
  CreateUserPoolReplicaError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(864, __c27, 0) as any as S.Schema<CreateUserPoolReplicaRequest>,
  output: __S(928, __c29, 0) as any as S.Schema<CreateUserPoolReplicaResponse>,
  errors: [
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserPoolTaggingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateUserPoolReplica",
  telemetry: TELEMETRY,
  span: "CreateUserPoolReplica",
}));

export type DeleteCIMDPolicyError =
  | ConcurrentModificationException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Deletes a Client ID Metadata Document (CIMD) policy.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const deleteCIMDPolicy: API.OperationMethod<
  DeleteCIMDPolicyRequest & RegionInput,
  DeleteCIMDPolicyResponse,
  DeleteCIMDPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(960, __c30, 0) as any as S.Schema<DeleteCIMDPolicyRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<DeleteCIMDPolicyResponse>,
  errors: [
    ConcurrentModificationException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteCIMDPolicy",
  telemetry: TELEMETRY,
  span: "DeleteCIMDPolicy",
}));

export type DeleteGroupError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Deletes a group from the specified user pool. When you delete a group, that group no
 * longer contributes to users' `cognito:preferred_group` or
 * `cognito:groups` claims, and no longer influence access-control decision
 * that are based on group membership. For more information about user pool groups, see
 * Adding groups to a user pool.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const deleteGroup: API.OperationMethod<
  DeleteGroupRequest & RegionInput,
  DeleteGroupResponse,
  DeleteGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(992, __c31, 0) as any as S.Schema<DeleteGroupRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<DeleteGroupResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteGroup",
  telemetry: TELEMETRY,
  span: "DeleteGroup",
}));

export type DeleteIdentityProviderError =
  | ConcurrentModificationException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UnsupportedIdentityProviderException
  | CommonErrors;
/**
 * Deletes a user pool identity provider (IdP). After you delete an IdP, users can no
 * longer sign in to your user pool through that IdP. For more information about user pool
 * IdPs, see Third-party IdP sign-in.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const deleteIdentityProvider: API.OperationMethod<
  DeleteIdentityProviderRequest & RegionInput,
  DeleteIdentityProviderResponse,
  DeleteIdentityProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1024, __c32, 0) as any as S.Schema<DeleteIdentityProviderRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<DeleteIdentityProviderResponse>,
  errors: [
    ConcurrentModificationException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UnsupportedIdentityProviderException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteIdentityProvider",
  telemetry: TELEMETRY,
  span: "DeleteIdentityProvider",
}));

export type DeleteManagedLoginBrandingError =
  | ConcurrentModificationException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Deletes a managed login branding style. When you delete a style, you delete the
 * branding association for an app client. When an app client doesn't have a style
 * assigned, your managed login pages for that app client are nonfunctional until you
 * create a new style or switch the domain branding version.
 *
 * You can't delete a style that more than one app client displays. Remove the
 * additional assignments with
 * before you delete the style.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const deleteManagedLoginBranding: API.OperationMethod<
  DeleteManagedLoginBrandingRequest & RegionInput,
  DeleteManagedLoginBrandingResponse,
  DeleteManagedLoginBrandingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1056, __c33, 0) as any as S.Schema<DeleteManagedLoginBrandingRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<DeleteManagedLoginBrandingResponse>,
  errors: [
    ConcurrentModificationException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteManagedLoginBranding",
  telemetry: TELEMETRY,
  span: "DeleteManagedLoginBranding",
}));

export type DeleteResourceServerError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Deletes a resource server. After you delete a resource server, users can no longer
 * generate access tokens with scopes that are associate with that resource server.
 *
 * Resource servers are associated with custom scopes and machine-to-machine (M2M)
 * authorization. For more information, see Access control with resource servers.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const deleteResourceServer: API.OperationMethod<
  DeleteResourceServerRequest & RegionInput,
  DeleteResourceServerResponse,
  DeleteResourceServerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1088, __c34, 0) as any as S.Schema<DeleteResourceServerRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<DeleteResourceServerResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteResourceServer",
  telemetry: TELEMETRY,
  span: "DeleteResourceServer",
}));

export type DeleteTermsError =
  | ConcurrentModificationException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Deletes the terms documents with the requested ID from your app client.
 *
 * You can't delete terms documents that more than one app client displays.
 * Remove the additional assignments with before
 * you delete the documents.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const deleteTerms: API.OperationMethod<
  DeleteTermsRequest & RegionInput,
  DeleteTermsResponse,
  DeleteTermsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1120, __c35, 0) as any as S.Schema<DeleteTermsRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<DeleteTermsResponse>,
  errors: [
    ConcurrentModificationException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteTerms",
  telemetry: TELEMETRY,
  span: "DeleteTerms",
}));

export type DeleteUserError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Deletes the profile of the currently signed-in user. A deleted user profile can no
 * longer be used to sign in and can't be restored.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const deleteUser: API.OperationMethod<
  DeleteUserRequest & RegionInput,
  DeleteUserResponse,
  DeleteUserError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1152, __c36, 0) as any as S.Schema<DeleteUserRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<DeleteUserResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteUser",
  telemetry: TELEMETRY,
  span: "DeleteUser",
}));

export type DeleteUserAttributesError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Deletes attributes from the currently signed-in user. For example, your application
 * can submit a request to this operation when a user wants to remove their
 * `birthdate` attribute value.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const deleteUserAttributes: API.OperationMethod<
  DeleteUserAttributesRequest & RegionInput,
  DeleteUserAttributesResponse,
  DeleteUserAttributesError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1184, __c37, 0) as any as S.Schema<DeleteUserAttributesRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<DeleteUserAttributesResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteUserAttributes",
  telemetry: TELEMETRY,
  span: "DeleteUserAttributes",
}));

export type DeleteUserPoolError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserImportInProgressException
  | CommonErrors;
/**
 * Deletes a user pool. After you delete a user pool, users can no longer sign in to any
 * associated applications.
 *
 * When you delete a user pool, it's no longer visible or operational in your Amazon Web Services account. Amazon Cognito retains deleted user pools in an inactive state for 14
 * days, then begins a cleanup process that fully removes them from Amazon Web Services systems. In case
 * of accidental deletion, contact Amazon Web Services Support within 14 days for restoration
 * assistance.
 *
 * Amazon Cognito begins full deletion of all resources from deleted user pools after 14 days. In
 * the case of large user pools, the cleanup process might take significant additional time
 * before all user data is permanently deleted.
 */
export const deleteUserPool: API.OperationMethod<
  DeleteUserPoolRequest & RegionInput,
  DeleteUserPoolResponse,
  DeleteUserPoolError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1216, __c38, 0) as any as S.Schema<DeleteUserPoolRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<DeleteUserPoolResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserImportInProgressException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteUserPool",
  telemetry: TELEMETRY,
  span: "DeleteUserPool",
}));

export type DeleteUserPoolClientError =
  | ConcurrentModificationException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Deletes a user pool app client. After you delete an app client, users can no longer
 * sign in to the associated application.
 *
 * Deleting an app client doesn't delete the managed login branding style or the
 * terms documents that the app client displayed. Those resources remain in your user
 * pool, and you can assign them to other app clients or delete them.
 */
export const deleteUserPoolClient: API.OperationMethod<
  DeleteUserPoolClientRequest & RegionInput,
  DeleteUserPoolClientResponse,
  DeleteUserPoolClientError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1248, __c39, 0) as any as S.Schema<DeleteUserPoolClientRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<DeleteUserPoolClientResponse>,
  errors: [
    ConcurrentModificationException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteUserPoolClient",
  telemetry: TELEMETRY,
  span: "DeleteUserPoolClient",
}));

export type DeleteUserPoolClientSecretError =
  | InternalServerException
  | InvalidParameterException
  | LimitExceededException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Deletes a specific client secret from a user pool app client. You cannot delete the last remaining secret for an app client.
 *
 * When you delete the secret that the app client had when you created it,
 * `DescribeUserPoolClient` and `UpdateUserPoolClient` no longer
 * return `ClientSecret` for the app client.
 */
export const deleteUserPoolClientSecret: API.OperationMethod<
  DeleteUserPoolClientSecretRequest & RegionInput,
  DeleteUserPoolClientSecretResponse,
  DeleteUserPoolClientSecretError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1280, __c40, 0) as any as S.Schema<DeleteUserPoolClientSecretRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<DeleteUserPoolClientSecretResponse>,
  errors: [
    InternalServerException,
    InvalidParameterException,
    LimitExceededException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteUserPoolClientSecret",
  telemetry: TELEMETRY,
  span: "DeleteUserPoolClientSecret",
}));

export type DeleteUserPoolDomainError =
  | ConcurrentModificationException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Given a user pool ID and domain identifier, deletes a user pool domain. After you
 * delete a user pool domain, your managed login pages and authorization server are no
 * longer available.
 */
export const deleteUserPoolDomain: API.OperationMethod<
  DeleteUserPoolDomainRequest & RegionInput,
  DeleteUserPoolDomainResponse,
  DeleteUserPoolDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1312, __c41, 0) as any as S.Schema<DeleteUserPoolDomainRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<DeleteUserPoolDomainResponse>,
  errors: [
    ConcurrentModificationException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteUserPoolDomain",
  telemetry: TELEMETRY,
  span: "DeleteUserPoolDomain",
}));

export type DeleteUserPoolReplicaError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Deletes a secondary replica user pool. You can only delete replicas that are in the
 * INACTIVE status. This operation must be called from the primary Region.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const deleteUserPoolReplica: API.OperationMethod<
  DeleteUserPoolReplicaRequest & RegionInput,
  DeleteUserPoolReplicaResponse,
  DeleteUserPoolReplicaError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1344, __c42, 0) as any as S.Schema<DeleteUserPoolReplicaRequest>,
  output: __S(928, __c29, 0) as any as S.Schema<DeleteUserPoolReplicaResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteUserPoolReplica",
  telemetry: TELEMETRY,
  span: "DeleteUserPoolReplica",
}));

export type DeleteWebAuthnCredentialError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Deletes a registered passkey, or WebAuthn, authenticator for the currently signed-in
 * user.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const deleteWebAuthnCredential: API.OperationMethod<
  DeleteWebAuthnCredentialRequest & RegionInput,
  DeleteWebAuthnCredentialResponse,
  DeleteWebAuthnCredentialError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1376, __c43, 0) as any as S.Schema<DeleteWebAuthnCredentialRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<DeleteWebAuthnCredentialResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteWebAuthnCredential",
  telemetry: TELEMETRY,
  span: "DeleteWebAuthnCredential",
}));

export type DescribeCIMDPolicyError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Returns the configuration of a Client ID Metadata Document (CIMD) policy.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const describeCIMDPolicy: API.OperationMethod<
  DescribeCIMDPolicyRequest & RegionInput,
  DescribeCIMDPolicyResponse,
  DescribeCIMDPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1408, __c44, 0) as any as S.Schema<DescribeCIMDPolicyRequest>,
  output: __S(65, __c2, 1) as any as S.Schema<DescribeCIMDPolicyResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeCIMDPolicy",
  telemetry: TELEMETRY,
  span: "DescribeCIMDPolicy",
}));

export type DescribeIdentityProviderError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given a user pool ID and identity provider (IdP) name, returns details about the
 * IdP.
 */
export const describeIdentityProvider: API.OperationMethod<
  DescribeIdentityProviderRequest & RegionInput,
  DescribeIdentityProviderResponse,
  DescribeIdentityProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1440, __c45, 0) as any as S.Schema<DescribeIdentityProviderRequest>,
  output: __S(193, __c6, 1) as any as S.Schema<DescribeIdentityProviderResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeIdentityProvider",
  telemetry: TELEMETRY,
  span: "DescribeIdentityProvider",
}));

export type DescribeManagedLoginBrandingError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given the ID of a managed login branding style, returns detailed information about the
 * style.
 */
export const describeManagedLoginBranding: API.OperationMethod<
  DescribeManagedLoginBrandingRequest & RegionInput,
  DescribeManagedLoginBrandingResponse,
  DescribeManagedLoginBrandingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1472, __c46, 0) as any as S.Schema<DescribeManagedLoginBrandingRequest>,
  output: __S(259, __c8, 3) as any as S.Schema<DescribeManagedLoginBrandingResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeManagedLoginBranding",
  telemetry: TELEMETRY,
  span: "DescribeManagedLoginBranding",
}));

export type DescribeManagedLoginBrandingByClientError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given the ID of a user pool app client, returns detailed information about the style
 * assigned to the app client.
 */
export const describeManagedLoginBrandingByClient: API.OperationMethod<
  DescribeManagedLoginBrandingByClientRequest & RegionInput,
  DescribeManagedLoginBrandingByClientResponse,
  DescribeManagedLoginBrandingByClientError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1504, __c47, 0) as any as S.Schema<DescribeManagedLoginBrandingByClientRequest>,
  output: __S(259, __c8, 3) as any as S.Schema<DescribeManagedLoginBrandingByClientResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeManagedLoginBrandingByClient",
  telemetry: TELEMETRY,
  span: "DescribeManagedLoginBrandingByClient",
}));

export type DescribePointInTimeRecoveryError =
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Returns details about a point-in-time recovery of a user pool, including its status
 * and the point in time that it restores the user pool to. After Amazon Cognito generates the
 * recovery preview, the response also includes the number of entities that the recovery
 * creates, updates, and deletes. Review the preview before you apply the recovery with a
 * request or discard it with a request.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const describePointInTimeRecovery: API.OperationMethod<
  DescribePointInTimeRecoveryRequest & RegionInput,
  DescribePointInTimeRecoveryResponse,
  DescribePointInTimeRecoveryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1536, __c48, 0) as any as S.Schema<DescribePointInTimeRecoveryRequest>,
  output: __S(6691, __c209, 3) as any as S.Schema<DescribePointInTimeRecoveryResponse>,
  errors: [
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribePointInTimeRecovery",
  telemetry: TELEMETRY,
  span: "DescribePointInTimeRecovery",
}));

export type DescribeResourceServerError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Describes a resource server. For more information about resource servers, see Access control with resource servers.
 */
export const describeResourceServer: API.OperationMethod<
  DescribeResourceServerRequest & RegionInput,
  DescribeResourceServerResponse,
  DescribeResourceServerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1568, __c49, 0) as any as S.Schema<DescribeResourceServerRequest>,
  output: __S(352, __c11, 0) as any as S.Schema<DescribeResourceServerResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeResourceServer",
  telemetry: TELEMETRY,
  span: "DescribeResourceServer",
}));

export type DescribeRiskConfigurationError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserPoolAddOnNotEnabledException
  | CommonErrors;
/**
 * Given an app client or user pool ID where threat protection is configured, describes
 * the risk configuration. This operation returns details about adaptive authentication,
 * compromised credentials, and IP-address allow- and denylists. For more information about
 * threat protection, see Threat protection.
 */
export const describeRiskConfiguration: API.OperationMethod<
  DescribeRiskConfigurationRequest & RegionInput,
  DescribeRiskConfigurationResponse,
  DescribeRiskConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1600, __c50, 0) as any as S.Schema<DescribeRiskConfigurationRequest>,
  output: __S(1641, __c51, 9) as any as S.Schema<DescribeRiskConfigurationResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserPoolAddOnNotEnabledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeRiskConfiguration",
  telemetry: TELEMETRY,
  span: "DescribeRiskConfiguration",
}));

export type DescribeTermsError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Returns details for the requested terms documents ID. For more information, see Terms documents.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const describeTerms: API.OperationMethod<
  DescribeTermsRequest & RegionInput,
  DescribeTermsResponse,
  DescribeTermsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1664, __c52, 0) as any as S.Schema<DescribeTermsRequest>,
  output: __S(417, __c13, 1) as any as S.Schema<DescribeTermsResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeTerms",
  telemetry: TELEMETRY,
  span: "DescribeTerms",
}));

export type DescribeTermsByClientError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Returns details for the terms documents that are associated with an app client,
 * identified by the app client ID, user pool ID, and terms name. For
 * more information, see Terms documents.
 *
 * To call `DescribeTermsByClient`, you must have the
 * `cognito-idp:DescribeTermsByClient` Identity and Access Management (IAM) permission. An IAM
 * policy that denies `cognito-idp:DescribeTerms` also denies requests to
 * `DescribeTermsByClient`.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const describeTermsByClient: API.OperationMethod<
  DescribeTermsByClientRequest & RegionInput,
  DescribeTermsByClientResponse,
  DescribeTermsByClientError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1696, __c53, 0) as any as S.Schema<DescribeTermsByClientRequest>,
  output: __S(417, __c13, 1) as any as S.Schema<DescribeTermsByClientResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeTermsByClient",
  telemetry: TELEMETRY,
  span: "DescribeTermsByClient",
}));

export type DescribeUserImportJobError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Describes a user import job. For more information about user CSV import, see Importing users from a CSV file.
 */
export const describeUserImportJob: API.OperationMethod<
  DescribeUserImportJobRequest & RegionInput,
  DescribeUserImportJobResponse,
  DescribeUserImportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1728, __c54, 0) as any as S.Schema<DescribeUserImportJobRequest>,
  output: __S(512, __c16, 0) as any as S.Schema<DescribeUserImportJobResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeUserImportJob",
  telemetry: TELEMETRY,
  span: "DescribeUserImportJob",
}));

export type DescribeUserPoolError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserPoolTaggingException
  | CommonErrors;
/**
 * Given a user pool ID, returns configuration information. This operation is useful when
 * you want to inspect an existing user pool and programmatically replicate the
 * configuration to another user pool.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const describeUserPool: API.OperationMethod<
  DescribeUserPoolRequest & RegionInput,
  DescribeUserPoolResponse,
  DescribeUserPoolError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1760, __c55, 0) as any as S.Schema<DescribeUserPoolRequest>,
  output: __S(578, __c18, 2) as any as S.Schema<DescribeUserPoolResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserPoolTaggingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeUserPool",
  telemetry: TELEMETRY,
  span: "DescribeUserPool",
}));

export type DescribeUserPoolClientError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given an app client ID, returns configuration information. This operation is useful
 * when you want to inspect an existing app client and programmatically replicate the
 * configuration to another app client. For more information about app clients, see App clients.
 *
 * The response includes `ClientSecret` only when Amazon Cognito generated the app
 * client's original secret and you haven't deleted it. The response doesn't
 * include custom secrets that you provided, or secrets that you added with
 * `AddUserPoolClientSecret`. After you delete the original secret with
 * `DeleteUserPoolClientSecret`, the response doesn't include
 * `ClientSecret`. To get the IDs and creation dates of all of an app
 * client's secrets without their values, use
 * `ListUserPoolClientSecrets`.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const describeUserPoolClient: API.OperationMethod<
  DescribeUserPoolClientRequest & RegionInput,
  DescribeUserPoolClientResponse,
  DescribeUserPoolClientError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1792, __c56, 0) as any as S.Schema<DescribeUserPoolClientRequest>,
  output: __S(740, __c23, 4) as any as S.Schema<DescribeUserPoolClientResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeUserPoolClient",
  telemetry: TELEMETRY,
  span: "DescribeUserPoolClient",
}));

export type DescribeUserPoolDomainError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Given a user pool domain name, returns information about the domain
 * configuration.
 *
 * This operation doesn't return results when you query a prefix domain in a
 * secondary Region. Prefix domains are Region-specific and can only be described in
 * the Region where they were created. To describe a prefix domain for a replica user
 * pool, make the request to the primary Region's endpoint.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const describeUserPoolDomain: API.OperationMethod<
  DescribeUserPoolDomainRequest & RegionInput,
  DescribeUserPoolDomainResponse,
  DescribeUserPoolDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1824, __c57, 0) as any as S.Schema<DescribeUserPoolDomainRequest>,
  output: __S(1826, __c57, 2) as any as S.Schema<DescribeUserPoolDomainResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeUserPoolDomain",
  telemetry: TELEMETRY,
  span: "DescribeUserPoolDomain",
}));

export type DisassociateManagedLoginBrandingError =
  | ConcurrentModificationException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Removes the assignment of a managed login branding style from an app client. The app
 * client then displays the default Amazon Cognito style in managed login.
 *
 * The branding style remains in your user pool, even when the requested app client was
 * its last one. You can assign it to app clients again, or delete it with .
 *
 * When the requested app client doesn't display the requested style, this operation
 * changes nothing and succeeds. When the requested style doesn't exist, this operation
 * returns a `ResourceNotFoundException` error.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const disassociateManagedLoginBranding: API.OperationMethod<
  DisassociateManagedLoginBrandingRequest & RegionInput,
  DisassociateManagedLoginBrandingResponse,
  DisassociateManagedLoginBrandingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1856, __c58, 0) as any as S.Schema<DisassociateManagedLoginBrandingRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<DisassociateManagedLoginBrandingResponse>,
  errors: [
    ConcurrentModificationException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateManagedLoginBranding",
  telemetry: TELEMETRY,
  span: "DisassociateManagedLoginBranding",
}));

export type DisassociateTermsError =
  | ConcurrentModificationException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Removes the assignment of a set of terms documents from an app client. The sign-up
 * page of managed login for the app client stops displaying links to those
 * documents.
 *
 * The terms documents remain in your user pool, even when the requested app client was
 * their last one. You can assign them to app clients again, or delete them with .
 *
 * When the requested app client isn't assigned the requested terms documents, this
 * operation changes nothing and succeeds. When the requested terms documents don't exist,
 * this operation returns a `ResourceNotFoundException` error.
 *
 * For more information, see Terms documents.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const disassociateTerms: API.OperationMethod<
  DisassociateTermsRequest & RegionInput,
  DisassociateTermsResponse,
  DisassociateTermsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1888, __c59, 0) as any as S.Schema<DisassociateTermsRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<DisassociateTermsResponse>,
  errors: [
    ConcurrentModificationException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateTerms",
  telemetry: TELEMETRY,
  span: "DisassociateTerms",
}));

export type ForgetDeviceError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | InvalidUserPoolConfigurationException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Given a device key, deletes a remembered device as the currently signed-in user. For
 * more information about device authentication, see Working with user devices in your user pool.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const forgetDevice: API.OperationMethod<
  ForgetDeviceRequest & RegionInput,
  ForgetDeviceResponse,
  ForgetDeviceError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1920, __c60, 0) as any as S.Schema<ForgetDeviceRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<ForgetDeviceResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    InvalidUserPoolConfigurationException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ForgetDevice",
  telemetry: TELEMETRY,
  span: "ForgetDevice",
}));

export type ForgotPasswordError =
  | CodeDeliveryFailureException
  | ForbiddenException
  | InternalErrorException
  | InvalidEmailRoleAccessPolicyException
  | InvalidLambdaResponseException
  | InvalidParameterException
  | InvalidSmsRoleAccessPolicyException
  | InvalidSmsRoleTrustRelationshipException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UnexpectedLambdaException
  | UserLambdaValidationException
  | UserNotFoundException
  | CommonErrors;
/**
 * Sends a password-reset confirmation code to the email address or phone number of the
 * requested username. The message delivery method is determined by the user's
 * available attributes and the `AccountRecoverySetting` configuration of the
 * user pool.
 *
 * For the `Username` parameter, you can use the username or an email, phone,
 * or preferred username alias.
 *
 * If neither a verified phone number nor a verified email exists, Amazon Cognito responds with an
 * `InvalidParameterException` error . If your app client has a client
 * secret and you don't provide a `SECRET_HASH` parameter, this API returns
 * `NotAuthorizedException`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 *
 * This action might generate an SMS text message. Starting June 1, 2021, US telecom carriers
 * require you to register an origination phone number before you can send SMS messages
 * to US phone numbers. If you use SMS text messages in Amazon Cognito, you must register a
 * phone number with Amazon Pinpoint.
 * Amazon Cognito uses the registered number automatically. Otherwise, Amazon Cognito users who must
 * receive SMS messages might not be able to sign up, activate their accounts, or sign
 * in.
 *
 * If you have never used SMS text messages with Amazon Cognito or any other Amazon Web Services service,
 * Amazon Simple Notification Service might place your account in the SMS sandbox. In
 * sandbox
 * mode
 * , you can send messages only to verified phone
 * numbers. After you test your app while in the sandbox environment, you can move out
 * of the sandbox and into production. For more information, see SMS message settings for Amazon Cognito user pools in the Amazon Cognito
 * Developer Guide.
 */
export const forgotPassword: API.OperationMethod<
  ForgotPasswordRequest & RegionInput,
  ForgotPasswordResponse,
  ForgotPasswordError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1952, __c61, 0) as any as S.Schema<ForgotPasswordRequest>,
  output: __S(1984, __c62, 0) as any as S.Schema<ForgotPasswordResponse>,
  errors: [
    CodeDeliveryFailureException,
    ForbiddenException,
    InternalErrorException,
    InvalidEmailRoleAccessPolicyException,
    InvalidLambdaResponseException,
    InvalidParameterException,
    InvalidSmsRoleAccessPolicyException,
    InvalidSmsRoleTrustRelationshipException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UnexpectedLambdaException,
    UserLambdaValidationException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ForgotPassword",
  telemetry: TELEMETRY,
  span: "ForgotPassword",
}));

export type GetClientTokenError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Issues an access token for machine-to-machine (M2M) authorization. Your app client
 * provides its client ID and secret, and receives an access token that authorizes requests
 * to your resource servers.
 *
 * To use this operation, you must configure the app client with a client secret and
 * enable the `ALLOW_CLIENT_TOKEN_AUTH` authentication flow. The
 * `ALLOW_CLIENT_TOKEN_AUTH` flow is mutually exclusive with user authentication
 * flows. It must be the only authentication flow that you configure for the app client. For
 * more information, see Scopes, M2M, and resource servers.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const getClientToken: API.OperationMethod<
  GetClientTokenRequest & RegionInput,
  GetClientTokenResponse,
  GetClientTokenError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2048, __c64, 0) as any as S.Schema<GetClientTokenRequest>,
  output: __S(2050, __c64, 2) as any as S.Schema<GetClientTokenResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetClientToken",
  telemetry: TELEMETRY,
  span: "GetClientToken",
}));

export type GetCSVHeaderError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given a user pool ID, generates a comma-separated value (CSV) list populated with
 * available user attributes in the user pool. This list is the header for the CSV file
 * that determines the users in a user import job. Save the content of
 * `CSVHeader` in the response as a `.csv` file and populate it
 * with the usernames and attributes of users that you want to import. For more information
 * about CSV user import, see Importing users from a CSV file.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const getCSVHeader: API.OperationMethod<
  GetCSVHeaderRequest & RegionInput,
  GetCSVHeaderResponse,
  GetCSVHeaderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2080, __c65, 0) as any as S.Schema<GetCSVHeaderRequest>,
  output: __S(2081, __c65, 1) as any as S.Schema<GetCSVHeaderResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCSVHeader",
  telemetry: TELEMETRY,
  span: "GetCSVHeader",
}));

export type GetDerivedTokenError =
  | ForbiddenException
  | InternalErrorException
  | InvalidLambdaResponseException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UnexpectedLambdaException
  | UserLambdaValidationException
  | UserNotFoundException
  | CommonErrors;
/**
 * Exchanges an existing token for a new token that is scoped and audience-bound for a
 * specific downstream service, following the OAuth 2.0 Token Exchange grant type. For
 * more information about the OAuth 2.0 Token Exchange grant type, see
 * RFC 8693 - OAuth 2.0 Token
 * Exchange on the IETF website. Present a `SubjectToken`, the
 * credential that you already hold, to receive a new token appropriate for calling a
 * specific resource server or audience.
 *
 * If you also present an `ActorToken` that identifies an intermediary
 * service, the issued token carries an `act` claim that identifies the
 * intermediary, and downstream services can distinguish a user acting directly from an
 * intermediary acting on the user's behalf. If you don't present an
 * `ActorToken`, the issued token appears as if the user acted
 * directly.
 *
 * To use this operation, you must have IAM credentials, or you must present the
 * requesting app client's `ClientId` and, if the client has a secret,
 * `ClientSecret`, in the request.
 *
 * The requesting app client must have `ALLOW_TOKEN_EXCHANGE_IMPERSONATION`
 * or `ALLOW_TOKEN_EXCHANGE_DELEGATION` in its `ExplicitAuthFlows`
 * (depending on whether you include an `ActorToken`), or the request
 * fails.
 */
export const getDerivedToken: API.OperationMethod<
  GetDerivedTokenRequest & RegionInput,
  GetDerivedTokenResponse,
  GetDerivedTokenError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2112, __c66, 0) as any as S.Schema<GetDerivedTokenRequest>,
  output: __S(2113, __c66, 1) as any as S.Schema<GetDerivedTokenResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidLambdaResponseException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UnexpectedLambdaException,
    UserLambdaValidationException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDerivedToken",
  telemetry: TELEMETRY,
  span: "GetDerivedToken",
}));

export type GetDeviceError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | InvalidUserPoolConfigurationException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Given a device key, returns information about a remembered device for the current
 * user. For more information about device authentication, see Working with user devices in your user pool.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const getDevice: API.OperationMethod<
  GetDeviceRequest & RegionInput,
  GetDeviceResponse,
  GetDeviceError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2144, __c67, 0) as any as S.Schema<GetDeviceRequest>,
  output: __S(5472, __c171, 0) as any as S.Schema<GetDeviceResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    InvalidUserPoolConfigurationException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDevice",
  telemetry: TELEMETRY,
  span: "GetDevice",
}));

export type GetGroupError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given a user pool ID and a group name, returns information about the user
 * group.
 *
 * For more information about user pool groups, see Adding groups to a user pool.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const getGroup: API.OperationMethod<
  GetGroupRequest & RegionInput,
  GetGroupResponse,
  GetGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2176, __c68, 0) as any as S.Schema<GetGroupRequest>,
  output: __S(128, __c4, 0) as any as S.Schema<GetGroupResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetGroup",
  telemetry: TELEMETRY,
  span: "GetGroup",
}));

export type GetIdentityProviderByIdentifierError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given the identifier of an identity provider (IdP), for example
 * `examplecorp`, returns information about the user pool configuration for
 * that IdP. For more information about IdPs, see Third-party IdP sign-in.
 */
export const getIdentityProviderByIdentifier: API.OperationMethod<
  GetIdentityProviderByIdentifierRequest & RegionInput,
  GetIdentityProviderByIdentifierResponse,
  GetIdentityProviderByIdentifierError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2208, __c69, 0) as any as S.Schema<GetIdentityProviderByIdentifierRequest>,
  output: __S(193, __c6, 1) as any as S.Schema<GetIdentityProviderByIdentifierResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetIdentityProviderByIdentifier",
  telemetry: TELEMETRY,
  span: "GetIdentityProviderByIdentifier",
}));

export type GetLogDeliveryConfigurationError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given a user pool ID, returns the logging configuration. User pools can export
 * message-delivery error and threat-protection activity logs to external Amazon Web Services services. For more information, see Exporting user pool logs.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const getLogDeliveryConfiguration: API.OperationMethod<
  GetLogDeliveryConfigurationRequest & RegionInput,
  GetLogDeliveryConfigurationResponse,
  GetLogDeliveryConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2240, __c70, 0) as any as S.Schema<GetLogDeliveryConfigurationRequest>,
  output: __S(2278, __c71, 6) as any as S.Schema<GetLogDeliveryConfigurationResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetLogDeliveryConfiguration",
  telemetry: TELEMETRY,
  span: "GetLogDeliveryConfiguration",
}));

export type GetProvisionedLimitError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Returns the current provisioned limit for a specific API category.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const getProvisionedLimit: API.OperationMethod<
  GetProvisionedLimitRequest & RegionInput,
  GetProvisionedLimitResponse,
  GetProvisionedLimitError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2304, __c72, 0) as any as S.Schema<GetProvisionedLimitRequest>,
  output: __S(2338, __c73, 2) as any as S.Schema<GetProvisionedLimitResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetProvisionedLimit",
  telemetry: TELEMETRY,
  span: "GetProvisionedLimit",
}));

export type GetSigningCertificateError =
  | InternalErrorException
  | InvalidParameterException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Given a user pool ID, returns the signing certificate for SAML 2.0 federation.
 *
 * Issued certificates are valid for 10 years from the date of issue. Amazon Cognito issues and
 * assigns a new signing certificate annually. This renewal process returns a new value in
 * the response to `GetSigningCertificate`, but doesn't invalidate the original
 * certificate.
 *
 * For more information, see Signing SAML requests.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const getSigningCertificate: API.OperationMethod<
  GetSigningCertificateRequest & RegionInput,
  GetSigningCertificateResponse,
  GetSigningCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2368, __c74, 0) as any as S.Schema<GetSigningCertificateRequest>,
  output: __S(2369, __c74, 1) as any as S.Schema<GetSigningCertificateResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    OperationNotEnabledException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSigningCertificate",
  telemetry: TELEMETRY,
  span: "GetSigningCertificate",
}));

export type GetTokensFromRefreshTokenError =
  | ForbiddenException
  | InternalErrorException
  | InvalidLambdaResponseException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | RefreshTokenReuseException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UnexpectedLambdaException
  | UserLambdaValidationException
  | UserNotFoundException
  | CommonErrors;
/**
 * Given a refresh token, issues new ID, access, and optionally refresh tokens for the
 * user who owns the submitted token. This operation issues a new refresh token and
 * invalidates the original refresh token after an optional grace period when refresh token
 * rotation is enabled. If refresh token rotation is disabled, issues new ID and access
 * tokens only.
 */
export const getTokensFromRefreshToken: API.OperationMethod<
  GetTokensFromRefreshTokenRequest & RegionInput,
  GetTokensFromRefreshTokenResponse,
  GetTokensFromRefreshTokenError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2400, __c75, 0) as any as S.Schema<GetTokensFromRefreshTokenRequest>,
  output: __S(2401, __c75, 1) as any as S.Schema<GetTokensFromRefreshTokenResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidLambdaResponseException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    RefreshTokenReuseException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UnexpectedLambdaException,
    UserLambdaValidationException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTokensFromRefreshToken",
  telemetry: TELEMETRY,
  span: "GetTokensFromRefreshToken",
}));

export type GetUICustomizationError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given a user pool ID or app client, returns information about classic hosted UI
 * branding that you applied, if any. Returns user-pool level branding information if no
 * app client branding is applied, or if you don't specify an app client ID. Returns
 * an empty object if you haven't applied hosted UI branding to either the client or
 * the user pool. For more information, see Hosted UI (classic) branding.
 */
export const getUICustomization: API.OperationMethod<
  GetUICustomizationRequest & RegionInput,
  GetUICustomizationResponse,
  GetUICustomizationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2432, __c76, 0) as any as S.Schema<GetUICustomizationRequest>,
  output: __S(2465, __c77, 1) as any as S.Schema<GetUICustomizationResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetUICustomization",
  telemetry: TELEMETRY,
  span: "GetUICustomization",
}));

export type GetUserError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Gets user attributes and and MFA settings for the currently signed-in user.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const getUser: API.OperationMethod<
  GetUserRequest & RegionInput,
  GetUserResponse,
  GetUserError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2496, __c78, 0) as any as S.Schema<GetUserRequest>,
  output: __S(2497, __c78, 1) as any as S.Schema<GetUserResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetUser",
  telemetry: TELEMETRY,
  span: "GetUser",
}));

export type GetUserAttributeVerificationCodeError =
  | CodeDeliveryFailureException
  | ForbiddenException
  | InternalErrorException
  | InvalidEmailRoleAccessPolicyException
  | InvalidLambdaResponseException
  | InvalidParameterException
  | InvalidSmsRoleAccessPolicyException
  | InvalidSmsRoleTrustRelationshipException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UnexpectedLambdaException
  | UserLambdaValidationException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Given an attribute name, sends a user attribute verification code for the specified
 * attribute name to the currently signed-in user.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 *
 * This action might generate an SMS text message. Starting June 1, 2021, US telecom carriers
 * require you to register an origination phone number before you can send SMS messages
 * to US phone numbers. If you use SMS text messages in Amazon Cognito, you must register a
 * phone number with Amazon Pinpoint.
 * Amazon Cognito uses the registered number automatically. Otherwise, Amazon Cognito users who must
 * receive SMS messages might not be able to sign up, activate their accounts, or sign
 * in.
 *
 * If you have never used SMS text messages with Amazon Cognito or any other Amazon Web Services service,
 * Amazon Simple Notification Service might place your account in the SMS sandbox. In
 * sandbox
 * mode
 * , you can send messages only to verified phone
 * numbers. After you test your app while in the sandbox environment, you can move out
 * of the sandbox and into production. For more information, see SMS message settings for Amazon Cognito user pools in the Amazon Cognito
 * Developer Guide.
 */
export const getUserAttributeVerificationCode: API.OperationMethod<
  GetUserAttributeVerificationCodeRequest & RegionInput,
  GetUserAttributeVerificationCodeResponse,
  GetUserAttributeVerificationCodeError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2528, __c79, 0) as any as S.Schema<GetUserAttributeVerificationCodeRequest>,
  output: __S(1984, __c62, 0) as any as S.Schema<GetUserAttributeVerificationCodeResponse>,
  errors: [
    CodeDeliveryFailureException,
    ForbiddenException,
    InternalErrorException,
    InvalidEmailRoleAccessPolicyException,
    InvalidLambdaResponseException,
    InvalidParameterException,
    InvalidSmsRoleAccessPolicyException,
    InvalidSmsRoleTrustRelationshipException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UnexpectedLambdaException,
    UserLambdaValidationException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetUserAttributeVerificationCode",
  telemetry: TELEMETRY,
  span: "GetUserAttributeVerificationCode",
}));

export type GetUserAuthFactorsError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Lists the authentication options for the currently signed-in user. Returns the
 * following:
 *
 * - The user's multi-factor authentication (MFA) preferences.
 *
 * - The user's options for choice-based authentication with the
 * `USER_AUTH` flow.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const getUserAuthFactors: API.OperationMethod<
  GetUserAuthFactorsRequest & RegionInput,
  GetUserAuthFactorsResponse,
  GetUserAuthFactorsError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2560, __c80, 0) as any as S.Schema<GetUserAuthFactorsRequest>,
  output: __S(5600, __c175, 0) as any as S.Schema<GetUserAuthFactorsResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetUserAuthFactors",
  telemetry: TELEMETRY,
  span: "GetUserAuthFactors",
}));

export type GetUserPoolClientSessionConfigurationError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Retrieves the session configuration for a user pool app client. If you have never
 * called `SetUserPoolClientSessionConfiguration` for the app client, this
 * operation returns the default SSO session maximum validity of `60`
 * minutes.
 */
export const getUserPoolClientSessionConfiguration: API.OperationMethod<
  GetUserPoolClientSessionConfigurationRequest & RegionInput,
  GetUserPoolClientSessionConfigurationResponse,
  GetUserPoolClientSessionConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2592, __c81, 0) as any as S.Schema<GetUserPoolClientSessionConfigurationRequest>,
  output: __S(2625, __c82, 1) as any as S.Schema<GetUserPoolClientSessionConfigurationResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetUserPoolClientSessionConfiguration",
  telemetry: TELEMETRY,
  span: "GetUserPoolClientSessionConfiguration",
}));

export type GetUserPoolMfaConfigError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given a user pool ID, returns configuration for sign-in with WebAuthn authenticators
 * and for multi-factor authentication (MFA). This operation describes the
 * following:
 *
 * - The WebAuthn relying party (RP) ID and user-verification settings.
 *
 * - The required, optional, or disabled state of MFA for all user pool
 * users.
 *
 * - The message templates for email and SMS MFA.
 *
 * - The enabled or disabled state of time-based one-time password (TOTP)
 * MFA.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const getUserPoolMfaConfig: API.OperationMethod<
  GetUserPoolMfaConfigRequest & RegionInput,
  GetUserPoolMfaConfigResponse,
  GetUserPoolMfaConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2656, __c83, 0) as any as S.Schema<GetUserPoolMfaConfigRequest>,
  output: __S(2691, __c84, 3) as any as S.Schema<GetUserPoolMfaConfigResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetUserPoolMfaConfig",
  telemetry: TELEMETRY,
  span: "GetUserPoolMfaConfig",
}));

export type GetUserPoolSessionConfigurationError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Retrieves the session tracking configuration for a user pool, including whether session
 * tracking is enabled and the pool-wide maximum number of active token sessions for
 * each user. If you have never called `SetUserPoolSessionConfiguration` for the
 * user pool, this operation returns the default values: `UserSessionTracking` as
 * `DISABLED` and a `MaxPerUser` value of `20`.
 */
export const getUserPoolSessionConfiguration: API.OperationMethod<
  GetUserPoolSessionConfigurationRequest & RegionInput,
  GetUserPoolSessionConfigurationResponse,
  GetUserPoolSessionConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2720, __c85, 0) as any as S.Schema<GetUserPoolSessionConfigurationRequest>,
  output: __S(2753, __c86, 1) as any as S.Schema<GetUserPoolSessionConfigurationResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetUserPoolSessionConfiguration",
  telemetry: TELEMETRY,
  span: "GetUserPoolSessionConfiguration",
}));

export type GlobalSignOutError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotConfirmedException
  | CommonErrors;
/**
 * Invalidates the identity, access, and refresh tokens that Amazon Cognito issued to a user. Call
 * this operation when your user signs out of your app. This results in the following
 * behavior.
 *
 * - Amazon Cognito no longer accepts *token-authorized* user operations
 * that you authorize with a signed-out user's access tokens. For more information,
 * see Using the Amazon Cognito user pools API and user pool
 * endpoints.
 *
 * Amazon Cognito returns an `Access Token has been revoked` error when your
 * app attempts to authorize a user pools API request with a revoked access token
 * that contains the scope `aws.cognito.signin.user.admin`.
 *
 * - Amazon Cognito no longer accepts a signed-out user's ID token in a GetId request to an identity pool with
 * `ServerSideTokenCheck` enabled for its user pool IdP
 * configuration in CognitoIdentityProvider.
 *
 * - Amazon Cognito no longer accepts a signed-out user's refresh tokens in refresh
 * requests.
 *
 * Other requests might be valid until your user's token expires. This operation
 * doesn't clear the managed login session cookie. To clear the session for
 * a user who signed in with managed login or the classic hosted UI, direct their browser
 * session to the logout endpoint.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const globalSignOut: API.OperationMethod<
  GlobalSignOutRequest & RegionInput,
  GlobalSignOutResponse,
  GlobalSignOutError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2784, __c87, 0) as any as S.Schema<GlobalSignOutRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<GlobalSignOutResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotConfirmedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GlobalSignOut",
  telemetry: TELEMETRY,
  span: "GlobalSignOut",
}));

export type InitiateAuthError =
  | FeatureUnavailableInTierException
  | ForbiddenException
  | InternalErrorException
  | InvalidEmailRoleAccessPolicyException
  | InvalidLambdaResponseException
  | InvalidParameterException
  | InvalidSmsRoleAccessPolicyException
  | InvalidSmsRoleTrustRelationshipException
  | InvalidUserPoolConfigurationException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UnexpectedLambdaException
  | UnsupportedOperationException
  | UserLambdaValidationException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Declares an authentication flow and initiates sign-in for a user in the Amazon Cognito user
 * directory. Amazon Cognito might respond with an additional challenge or an
 * `AuthenticationResult` that contains the outcome of a successful
 * authentication. You can't sign in a user with a federated IdP with
 * `InitiateAuth`. For more information, see Authentication.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 *
 * This action might generate an SMS text message. Starting June 1, 2021, US telecom carriers
 * require you to register an origination phone number before you can send SMS messages
 * to US phone numbers. If you use SMS text messages in Amazon Cognito, you must register a
 * phone number with Amazon Pinpoint.
 * Amazon Cognito uses the registered number automatically. Otherwise, Amazon Cognito users who must
 * receive SMS messages might not be able to sign up, activate their accounts, or sign
 * in.
 *
 * If you have never used SMS text messages with Amazon Cognito or any other Amazon Web Services service,
 * Amazon Simple Notification Service might place your account in the SMS sandbox. In
 * sandbox
 * mode
 * , you can send messages only to verified phone
 * numbers. After you test your app while in the sandbox environment, you can move out
 * of the sandbox and into production. For more information, see SMS message settings for Amazon Cognito user pools in the Amazon Cognito
 * Developer Guide.
 */
export const initiateAuth: API.OperationMethod<
  InitiateAuthRequest & RegionInput,
  InitiateAuthResponse,
  InitiateAuthError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2816, __c88, 0) as any as S.Schema<InitiateAuthRequest>,
  output: __S(5729, __c179, 1) as any as S.Schema<InitiateAuthResponse>,
  errors: [
    FeatureUnavailableInTierException,
    ForbiddenException,
    InternalErrorException,
    InvalidEmailRoleAccessPolicyException,
    InvalidLambdaResponseException,
    InvalidParameterException,
    InvalidSmsRoleAccessPolicyException,
    InvalidSmsRoleTrustRelationshipException,
    InvalidUserPoolConfigurationException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UnexpectedLambdaException,
    UnsupportedOperationException,
    UserLambdaValidationException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "InitiateAuth",
  telemetry: TELEMETRY,
  span: "InitiateAuth",
}));

export type InitiatePointInTimeRecoveryError =
  | ConcurrentModificationException
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Initiates a point-in-time recovery of a user pool to a time in the past that you
 * specify. This operation is the first step of a recovery and doesn't change your
 * user pool data. Amazon Cognito pauses write operations in the user pool and
 * generates a recovery preview, which might not be available immediately. The preview shows the number of entities that the recovery creates, updates,
 * and deletes. To check the status of the recovery and review the preview, make a request. When the status is
 * `PREVIEW_GENERATED`, apply the recovery with a request or discard it with a request. The time that it takes to
 * generate the recovery preview doesn't depend on the size of your user
 * pool.
 *
 * Point-in-time recovery is a disaster recovery feature. Use it to recover from
 * accidental or unauthorized changes that affect your user data, for example the
 * deletion or corruption of many users. Don't use point-in-time recovery to
 * remove users that were created recently or to revert changes to individual users.
 * To delete or update individual users, use operations like and .
 *
 * While a recovery is in progress, Amazon Cognito blocks operations that write to the user pool,
 * for example user sign-up, user creation, and attribute updates. Sign-in and read
 * operations continue to work, with the following exceptions:
 *
 * - Users who must set a new password, set up MFA, or respond to a TOTP MFA
 * challenge can't complete sign-in. Sign-in with the
 * `NEW_PASSWORD_REQUIRED`, `MFA_SETUP`, and
 * `SOFTWARE_TOKEN_MFA` challenges fails until the recovery
 * ends.
 *
 * - Federated users can sign in only if they have previously signed in to the user
 * pool and their attributes from the external identity provider haven't
 * changed.
 *
 * - You can't create or start user import jobs. Start your import jobs
 * after the recovery ends.
 *
 * If you don't start or cancel the recovery within 24 hours after you initiate it,
 * the recovery preview expires. Amazon Cognito then resumes write operations and doesn't
 * change your user pool data. The 24-hour period includes the time that
 * Amazon Cognito takes to generate the recovery preview.
 *
 * A point-in-time recovery restores user data, including user profiles and attributes,
 * group memberships, passwords, MFA settings, and passkeys. It doesn't restore user
 * pool configuration, for example app clients, the attribute schema, encryption
 * settings, or multi-Region replication settings. Users who changed their password after
 * the recovery point keep their current password.
 *
 * The following requirements and limits apply to point-in-time recovery:
 *
 * - Your user pool must be on the Essentials or Plus feature plan. With the Essentials feature
 * plan, you can recover your user pool to a point in time up to 1 day in the
 * past. With the Plus feature plan, you can recover up to 14 days in the past.
 * Your user pool must have been on the required feature plan at the recovery
 * point. For example, to recover to a point in time 14 days ago, your user pool
 * must have been on the Plus feature plan for the past 14 days.
 *
 * - The recovery point must be at least 15 minutes in the past and can't be
 * earlier than the creation time of the user pool.
 *
 * - A user pool can have only one active recovery at a time.
 *
 * - An Amazon Web Services account can have up to five active recoveries at a time
 * across all of its user pools. An organization in Amazon Web Services Organizations can have up
 * to ten active recoveries at a time across all of its accounts.
 *
 * - You can complete one recovery of a user pool in a 24-hour period.
 *
 * - You can create up to three recovery previews of a user pool, ten recovery
 * previews in an Amazon Web Services account, and 15 recovery previews in an
 * organization in Amazon Web Services Organizations in a 24-hour period. You can create up to
 * ten recovery previews of a user pool in a 30-day period.
 *
 * - You can't initiate a recovery while a user import job is in progress in
 * your user pool. Wait for the import job to complete, or stop it with a request, and then initiate the
 * recovery.
 *
 * - In a user pool with multi-Region replication, you can initiate a recovery only
 * in the primary Amazon Web Services Region, and only after replication is complete.
 *
 * - If your user pool uses a customer managed key in KMS for encryption, the key
 * must remain enabled and accessible to Amazon Cognito for the duration of the
 * recovery.
 *
 * - Some user pools don't support point-in-time recovery, for example some
 * older user pools and user pools that contain user data with characters or
 * formats that point-in-time recovery doesn't support. If your user pool
 * doesn't support it, Amazon Cognito returns an error when you initiate a
 * recovery. To get help with this limitation, contact Amazon Web Services Support.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const initiatePointInTimeRecovery: API.OperationMethod<
  InitiatePointInTimeRecoveryRequest & RegionInput,
  InitiatePointInTimeRecoveryResponse,
  InitiatePointInTimeRecoveryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2848, __c89, 0) as any as S.Schema<InitiatePointInTimeRecoveryRequest>,
  output: __S(6691, __c209, 3) as any as S.Schema<InitiatePointInTimeRecoveryResponse>,
  errors: [
    ConcurrentModificationException,
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "InitiatePointInTimeRecovery",
  telemetry: TELEMETRY,
  span: "InitiatePointInTimeRecovery",
}));

export type ListCIMDPoliciesError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Lists the Client ID Metadata Document (CIMD) policies in a user pool.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const listCIMDPolicies: API.PaginatedOperationMethod<
  ListCIMDPoliciesRequest & RegionInput,
  ListCIMDPoliciesResponse,
  ListCIMDPoliciesError,
  Credentials | HttpClient.HttpClient,
  CIMDPolicySummaryType
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2880, __c90, 0) as any as S.Schema<ListCIMDPoliciesRequest>,
  output: __S(2883, __c90, 3) as any as S.Schema<ListCIMDPoliciesResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCIMDPolicies",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "CIMDPolicies",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCIMDPolicies",
})) as any;

export type ListClientMetadataURLsError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Lists the client ID metadata document URLs that Amazon Cognito has received for a
 * Client ID Metadata Document (CIMD) policy, with the cache state of each URL.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const listClientMetadataURLs: API.PaginatedOperationMethod<
  ListClientMetadataURLsRequest & RegionInput,
  ListClientMetadataURLsResponse,
  ListClientMetadataURLsError,
  Credentials | HttpClient.HttpClient,
  ClientMetadataURLType
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2912, __c91, 0) as any as S.Schema<ListClientMetadataURLsRequest>,
  output: __S(2915, __c91, 3) as any as S.Schema<ListClientMetadataURLsResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListClientMetadataURLs",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ClientMetadataURLs",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListClientMetadataURLs",
})) as any;

export type ListDevicesError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | InvalidUserPoolConfigurationException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Lists the devices that Amazon Cognito has registered to the currently signed-in user. For more
 * information about device authentication, see Working with user devices in your user pool.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const listDevices: API.OperationMethod<
  ListDevicesRequest & RegionInput,
  ListDevicesResponse,
  ListDevicesError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2944, __c92, 0) as any as S.Schema<ListDevicesRequest>,
  output: __S(5857, __c183, 1) as any as S.Schema<ListDevicesResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    InvalidUserPoolConfigurationException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDevices",
  telemetry: TELEMETRY,
  span: "ListDevices",
}));

export type ListGroupsError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given a user pool ID, returns user pool groups and their details.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const listGroups: API.PaginatedOperationMethod<
  ListGroupsRequest & RegionInput,
  ListGroupsResponse,
  ListGroupsError,
  Credentials | HttpClient.HttpClient,
  GroupType
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2976, __c93, 0) as any as S.Schema<ListGroupsRequest>,
  output: __S(5953, __c186, 1) as any as S.Schema<ListGroupsResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListGroups",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Groups",
    pageSize: "Limit",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGroups",
})) as any;

export type ListIdentityProvidersError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given a user pool ID, returns information about configured identity providers (IdPs).
 * For more information about IdPs, see Third-party IdP sign-in.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const listIdentityProviders: API.PaginatedOperationMethod<
  ListIdentityProvidersRequest & RegionInput,
  ListIdentityProvidersResponse,
  ListIdentityProvidersError,
  Credentials | HttpClient.HttpClient,
  ProviderDescription
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3008, __c94, 0) as any as S.Schema<ListIdentityProvidersRequest>,
  output: __S(3011, __c94, 3) as any as S.Schema<ListIdentityProvidersResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListIdentityProviders",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Providers",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListIdentityProviders",
})) as any;

export type ListManagedLoginBrandingAssociationsError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Returns the app clients that display a managed login branding style. Results are
 * paginated. To retrieve additional results, present the pagination token from the
 * response in a new request with the same parameters.
 *
 * A pagination token is bound to the user pool and the branding style that you requested
 * it with. To list the app clients of another style, start a new request without a
 * pagination token.
 *
 * When the requested style doesn't exist in the requested user pool, this operation
 * returns a `ResourceNotFoundException` error.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const listManagedLoginBrandingAssociations: API.OperationMethod<
  ListManagedLoginBrandingAssociationsRequest & RegionInput,
  ListManagedLoginBrandingAssociationsResponse,
  ListManagedLoginBrandingAssociationsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3040, __c95, 0) as any as S.Schema<ListManagedLoginBrandingAssociationsRequest>,
  output: __S(3042, __c95, 2) as any as S.Schema<ListManagedLoginBrandingAssociationsResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListManagedLoginBrandingAssociations",
  telemetry: TELEMETRY,
  span: "ListManagedLoginBrandingAssociations",
}));

export type ListManagedLoginBrandingsError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Returns the managed login branding styles in a user pool, with a summary of each.
 * Results are paginated. To retrieve additional results, present the pagination token from
 * the response in a new request with the same parameters.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const listManagedLoginBrandings: API.OperationMethod<
  ListManagedLoginBrandingsRequest & RegionInput,
  ListManagedLoginBrandingsResponse,
  ListManagedLoginBrandingsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3072, __c96, 0) as any as S.Schema<ListManagedLoginBrandingsRequest>,
  output: __S(3075, __c96, 3) as any as S.Schema<ListManagedLoginBrandingsResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListManagedLoginBrandings",
  telemetry: TELEMETRY,
  span: "ListManagedLoginBrandings",
}));

export type ListPointInTimeRecoveriesError =
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Lists the point-in-time recoveries of a user pool, including the active recovery
 * and past recoveries. The response lists the most recent recoveries first and doesn't
 * include recovery previews. To get the recovery preview of a recovery, make a request.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const listPointInTimeRecoveries: API.OperationMethod<
  ListPointInTimeRecoveriesRequest & RegionInput,
  ListPointInTimeRecoveriesResponse,
  ListPointInTimeRecoveriesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3104, __c97, 0) as any as S.Schema<ListPointInTimeRecoveriesRequest>,
  output: __S(3107, __c97, 3) as any as S.Schema<ListPointInTimeRecoveriesResponse>,
  errors: [
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPointInTimeRecoveries",
  telemetry: TELEMETRY,
  span: "ListPointInTimeRecoveries",
}));

export type ListResourceServersError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given a user pool ID, returns all resource servers and their details. For more
 * information about resource servers, see Access control with resource servers.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const listResourceServers: API.PaginatedOperationMethod<
  ListResourceServersRequest & RegionInput,
  ListResourceServersResponse,
  ListResourceServersError,
  Credentials | HttpClient.HttpClient,
  ResourceServerType
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3136, __c98, 0) as any as S.Schema<ListResourceServersRequest>,
  output: __S(3138, __c98, 2) as any as S.Schema<ListResourceServersResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResourceServers",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ResourceServers",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResourceServers",
})) as any;

export type ListTagsForResourceError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Lists the tags that are assigned to an Amazon Cognito user pool. For more information, see
 * Tagging
 * resources.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3168, __c99, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(3169, __c99, 1) as any as S.Schema<ListTagsForResourceResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type ListTermsError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Returns details about all terms documents for the requested user pool.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const listTerms: API.OperationMethod<
  ListTermsRequest & RegionInput,
  ListTermsResponse,
  ListTermsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3200, __c100, 0) as any as S.Schema<ListTermsRequest>,
  output: __S(3203, __c100, 3) as any as S.Schema<ListTermsResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTerms",
  telemetry: TELEMETRY,
  span: "ListTerms",
}));

export type ListTermsAssociationsError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Returns the app clients that display a set of terms documents. Results are paginated.
 * To retrieve additional results, present the pagination token from the response in a new
 * request with the same parameters.
 *
 * A pagination token is bound to the user pool and the terms documents that you requested
 * it with. To list the app clients of another set of terms documents, start a new request
 * without a pagination token.
 *
 * When the requested terms documents don't exist in the requested user pool, this
 * operation returns a `ResourceNotFoundException` error.
 *
 * For more information, see Terms documents.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const listTermsAssociations: API.OperationMethod<
  ListTermsAssociationsRequest & RegionInput,
  ListTermsAssociationsResponse,
  ListTermsAssociationsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3232, __c101, 0) as any as S.Schema<ListTermsAssociationsRequest>,
  output: __S(3234, __c101, 2) as any as S.Schema<ListTermsAssociationsResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTermsAssociations",
  telemetry: TELEMETRY,
  span: "ListTermsAssociations",
}));

export type ListUserImportJobsError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given a user pool ID, returns user import jobs and their details. Import jobs are
 * retained in user pool configuration so that you can stage, stop, start, review, and
 * delete them. For more information about user import, see Importing users from a CSV file.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const listUserImportJobs: API.OperationMethod<
  ListUserImportJobsRequest & RegionInput,
  ListUserImportJobsResponse,
  ListUserImportJobsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3264, __c102, 0) as any as S.Schema<ListUserImportJobsRequest>,
  output: __S(3266, __c102, 2) as any as S.Schema<ListUserImportJobsResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListUserImportJobs",
  telemetry: TELEMETRY,
  span: "ListUserImportJobs",
}));

export type ListUserPoolClientsError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given a user pool ID, lists app clients. App clients are sets of rules for the access
 * that you want a user pool to grant to one application. For more information, see App clients.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const listUserPoolClients: API.PaginatedOperationMethod<
  ListUserPoolClientsRequest & RegionInput,
  ListUserPoolClientsResponse,
  ListUserPoolClientsError,
  Credentials | HttpClient.HttpClient,
  UserPoolClientDescription
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3296, __c103, 0) as any as S.Schema<ListUserPoolClientsRequest>,
  output: __S(3299, __c103, 3) as any as S.Schema<ListUserPoolClientsResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListUserPoolClients",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "UserPoolClients",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListUserPoolClients",
})) as any;

export type ListUserPoolClientSecretsError =
  | InternalServerException
  | InvalidParameterException
  | LimitExceededException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Lists all client secrets associated with a user pool app client. Returns metadata about the secrets. The response does not include pagination tokens as there are only 2 secrets at any given time and we return both with every ListUserPoolClientSecrets call. For security reasons, the response never reveals the actual secret value in ClientSecretValue.
 */
export const listUserPoolClientSecrets: API.OperationMethod<
  ListUserPoolClientSecretsRequest & RegionInput,
  ListUserPoolClientSecretsResponse,
  ListUserPoolClientSecretsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3328, __c104, 0) as any as S.Schema<ListUserPoolClientSecretsRequest>,
  output: __S(3330, __c104, 2) as any as S.Schema<ListUserPoolClientSecretsResponse>,
  errors: [
    InternalServerException,
    InvalidParameterException,
    LimitExceededException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListUserPoolClientSecrets",
  telemetry: TELEMETRY,
  span: "ListUserPoolClientSecrets",
}));

export type ListUserPoolReplicasError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Lists all replicas for a user pool, including both primary and secondary replicas. We
 * recommend using pagination to ensure that the operation returns quickly and
 * successfully.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const listUserPoolReplicas: API.OperationMethod<
  ListUserPoolReplicasRequest & RegionInput,
  ListUserPoolReplicasResponse,
  ListUserPoolReplicasError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3360, __c105, 0) as any as S.Schema<ListUserPoolReplicasRequest>,
  output: __S(3362, __c105, 2) as any as S.Schema<ListUserPoolReplicasResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListUserPoolReplicas",
  telemetry: TELEMETRY,
  span: "ListUserPoolReplicas",
}));

export type ListUserPoolsError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Lists user pools and their details in the current Amazon Web Services account.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const listUserPools: API.PaginatedOperationMethod<
  ListUserPoolsRequest & RegionInput,
  ListUserPoolsResponse,
  ListUserPoolsError,
  Credentials | HttpClient.HttpClient,
  UserPoolDescriptionType
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3392, __c106, 0) as any as S.Schema<ListUserPoolsRequest>,
  output: __S(3395, __c106, 3) as any as S.Schema<ListUserPoolsResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListUserPools",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "UserPools",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListUserPools",
})) as any;

export type ListUsersError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given a user pool ID, returns a list of users and their basic details in a user
 * pool.
 *
 * This operation is eventually consistent. You might experience a delay before results
 * are up-to-date. To validate the existence or configuration of an individual user, use
 * `AdminGetUser`.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const listUsers: API.PaginatedOperationMethod<
  ListUsersRequest & RegionInput,
  ListUsersResponse,
  ListUsersError,
  Credentials | HttpClient.HttpClient,
  UserType
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3424, __c107, 0) as any as S.Schema<ListUsersRequest>,
  output: __S(3425, __c107, 1) as any as S.Schema<ListUsersResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListUsers",
  pagination: {
    inputToken: "PaginationToken",
    outputToken: "PaginationToken",
    items: "Users",
    pageSize: "Limit",
  } as const,
  telemetry: TELEMETRY,
  span: "ListUsers",
})) as any;

export type ListUserSessionsError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Lists the active sessions for the currently signed-in user. Amazon Cognito authorizes this
 * operation with the user's access token and returns all of the user's active sessions
 * across every app client in the user pool, including both token sessions and SSO
 * sessions. The `IsCurrentSession` field identifies the session that the
 * calling access token belongs to. The results are eventually consistent, and new
 * sessions are typically included within a few seconds.
 */
export const listUserSessions: API.OperationMethod<
  ListUserSessionsRequest & RegionInput,
  ListUserSessionsResponse,
  ListUserSessionsError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3488, __c109, 0) as any as S.Schema<ListUserSessionsRequest>,
  output: __S(6051, __c189, 3) as any as S.Schema<ListUserSessionsResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListUserSessions",
  telemetry: TELEMETRY,
  span: "ListUserSessions",
}));

export type ListUsersInGroupError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given a user pool ID and a group name, returns a list of users in the group. For more
 * information about user pool groups, see Adding groups to a user pool.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const listUsersInGroup: API.PaginatedOperationMethod<
  ListUsersInGroupRequest & RegionInput,
  ListUsersInGroupResponse,
  ListUsersInGroupError,
  Credentials | HttpClient.HttpClient,
  UserType
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3520, __c110, 0) as any as S.Schema<ListUsersInGroupRequest>,
  output: __S(3521, __c110, 1) as any as S.Schema<ListUsersInGroupResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListUsersInGroup",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Users",
    pageSize: "Limit",
  } as const,
  telemetry: TELEMETRY,
  span: "ListUsersInGroup",
})) as any;

export type ListWebAuthnCredentialsError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Generates a list of the currently signed-in user's registered passkey, or
 * WebAuthn, credentials.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const listWebAuthnCredentials: API.OperationMethod<
  ListWebAuthnCredentialsRequest & RegionInput,
  ListWebAuthnCredentialsResponse,
  ListWebAuthnCredentialsError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3552, __c111, 0) as any as S.Schema<ListWebAuthnCredentialsRequest>,
  output: __S(3555, __c111, 3) as any as S.Schema<ListWebAuthnCredentialsResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListWebAuthnCredentials",
  telemetry: TELEMETRY,
  span: "ListWebAuthnCredentials",
}));

export type ResendConfirmationCodeError =
  | CodeDeliveryFailureException
  | ForbiddenException
  | InternalErrorException
  | InvalidEmailRoleAccessPolicyException
  | InvalidLambdaResponseException
  | InvalidParameterException
  | InvalidSmsRoleAccessPolicyException
  | InvalidSmsRoleTrustRelationshipException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UnexpectedLambdaException
  | UserLambdaValidationException
  | UserNotFoundException
  | CommonErrors;
/**
 * Resends the code that confirms a new account for a user who has signed up in your user
 * pool. Amazon Cognito sends confirmation codes to the user attribute in the
 * `AutoVerifiedAttributes` property of your user pool. When you prompt new
 * users for the confirmation code, include a "Resend code" option that generates a call to
 * this API operation.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 *
 * This action might generate an SMS text message. Starting June 1, 2021, US telecom carriers
 * require you to register an origination phone number before you can send SMS messages
 * to US phone numbers. If you use SMS text messages in Amazon Cognito, you must register a
 * phone number with Amazon Pinpoint.
 * Amazon Cognito uses the registered number automatically. Otherwise, Amazon Cognito users who must
 * receive SMS messages might not be able to sign up, activate their accounts, or sign
 * in.
 *
 * If you have never used SMS text messages with Amazon Cognito or any other Amazon Web Services service,
 * Amazon Simple Notification Service might place your account in the SMS sandbox. In
 * sandbox
 * mode
 * , you can send messages only to verified phone
 * numbers. After you test your app while in the sandbox environment, you can move out
 * of the sandbox and into production. For more information, see SMS message settings for Amazon Cognito user pools in the Amazon Cognito
 * Developer Guide.
 */
export const resendConfirmationCode: API.OperationMethod<
  ResendConfirmationCodeRequest & RegionInput,
  ResendConfirmationCodeResponse,
  ResendConfirmationCodeError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3584, __c112, 0) as any as S.Schema<ResendConfirmationCodeRequest>,
  output: __S(1984, __c62, 0) as any as S.Schema<ResendConfirmationCodeResponse>,
  errors: [
    CodeDeliveryFailureException,
    ForbiddenException,
    InternalErrorException,
    InvalidEmailRoleAccessPolicyException,
    InvalidLambdaResponseException,
    InvalidParameterException,
    InvalidSmsRoleAccessPolicyException,
    InvalidSmsRoleTrustRelationshipException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UnexpectedLambdaException,
    UserLambdaValidationException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ResendConfirmationCode",
  telemetry: TELEMETRY,
  span: "ResendConfirmationCode",
}));

export type RespondToAuthChallengeError =
  | AliasExistsException
  | CodeMismatchException
  | ExpiredCodeException
  | ForbiddenException
  | InternalErrorException
  | InvalidEmailRoleAccessPolicyException
  | InvalidLambdaResponseException
  | InvalidParameterException
  | InvalidPasswordException
  | InvalidSmsRoleAccessPolicyException
  | InvalidSmsRoleTrustRelationshipException
  | InvalidUserPoolConfigurationException
  | MFAMethodNotFoundException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordHistoryPolicyViolationException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | SoftwareTokenMFANotFoundException
  | TooManyRequestsException
  | UnexpectedLambdaException
  | UserLambdaValidationException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Some API operations in a user pool generate a challenge, like a prompt for an MFA
 * code, for device authentication that bypasses MFA, or for a custom authentication
 * challenge. A `RespondToAuthChallenge` API request provides the answer to that
 * challenge, like a code or a secure remote password (SRP). The parameters of a response
 * to an authentication challenge vary with the type of challenge.
 *
 * For more information about custom authentication challenges, see Custom
 * authentication challenge Lambda triggers.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 *
 * This action might generate an SMS text message. Starting June 1, 2021, US telecom carriers
 * require you to register an origination phone number before you can send SMS messages
 * to US phone numbers. If you use SMS text messages in Amazon Cognito, you must register a
 * phone number with Amazon Pinpoint.
 * Amazon Cognito uses the registered number automatically. Otherwise, Amazon Cognito users who must
 * receive SMS messages might not be able to sign up, activate their accounts, or sign
 * in.
 *
 * If you have never used SMS text messages with Amazon Cognito or any other Amazon Web Services service,
 * Amazon Simple Notification Service might place your account in the SMS sandbox. In
 * sandbox
 * mode
 * , you can send messages only to verified phone
 * numbers. After you test your app while in the sandbox environment, you can move out
 * of the sandbox and into production. For more information, see SMS message settings for Amazon Cognito user pools in the Amazon Cognito
 * Developer Guide.
 */
export const respondToAuthChallenge: API.OperationMethod<
  RespondToAuthChallengeRequest & RegionInput,
  RespondToAuthChallengeResponse,
  RespondToAuthChallengeError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3616, __c113, 0) as any as S.Schema<RespondToAuthChallengeRequest>,
  output: __S(5729, __c179, 1) as any as S.Schema<RespondToAuthChallengeResponse>,
  errors: [
    AliasExistsException,
    CodeMismatchException,
    ExpiredCodeException,
    ForbiddenException,
    InternalErrorException,
    InvalidEmailRoleAccessPolicyException,
    InvalidLambdaResponseException,
    InvalidParameterException,
    InvalidPasswordException,
    InvalidSmsRoleAccessPolicyException,
    InvalidSmsRoleTrustRelationshipException,
    InvalidUserPoolConfigurationException,
    MFAMethodNotFoundException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordHistoryPolicyViolationException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    SoftwareTokenMFANotFoundException,
    TooManyRequestsException,
    UnexpectedLambdaException,
    UserLambdaValidationException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RespondToAuthChallenge",
  telemetry: TELEMETRY,
  span: "RespondToAuthChallenge",
}));

export type RevokeTokenError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | OperationNotEnabledException
  | TooManyRequestsException
  | UnauthorizedException
  | UnsupportedOperationException
  | UnsupportedTokenTypeException
  | CommonErrors;
/**
 * Revokes all of the access tokens generated by, and at the same time as, the specified
 * refresh token. After a token is revoked, you can't use the revoked token to access Amazon Cognito
 * user APIs, or to authorize access to your resource server.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const revokeToken: API.OperationMethod<
  RevokeTokenRequest & RegionInput,
  RevokeTokenResponse,
  RevokeTokenError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3648, __c114, 0) as any as S.Schema<RevokeTokenRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<RevokeTokenResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    OperationNotEnabledException,
    TooManyRequestsException,
    UnauthorizedException,
    UnsupportedOperationException,
    UnsupportedTokenTypeException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RevokeToken",
  telemetry: TELEMETRY,
  span: "RevokeToken",
}));

export type RevokeUserSessionError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Revokes a specific session for the currently signed-in user. Amazon Cognito authorizes this
 * operation with the user's access token, revokes all refresh and access tokens that are
 * associated with the session, and deletes the session record. You can't revoke the
 * session that the calling access token belongs to.
 */
export const revokeUserSession: API.OperationMethod<
  RevokeUserSessionRequest & RegionInput,
  RevokeUserSessionResponse,
  RevokeUserSessionError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3680, __c115, 0) as any as S.Schema<RevokeUserSessionRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<RevokeUserSessionResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RevokeUserSession",
  telemetry: TELEMETRY,
  span: "RevokeUserSession",
}));

export type SetLogDeliveryConfigurationError =
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Sets up or modifies the logging configuration of a user pool. User pools can export
 * user notification logs and, when threat protection is active, user-activity logs. For
 * more information, see Exporting user
 * pool logs.
 */
export const setLogDeliveryConfiguration: API.OperationMethod<
  SetLogDeliveryConfigurationRequest & RegionInput,
  SetLogDeliveryConfigurationResponse,
  SetLogDeliveryConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3712, __c116, 0) as any as S.Schema<SetLogDeliveryConfigurationRequest>,
  output: __S(2278, __c71, 6) as any as S.Schema<SetLogDeliveryConfigurationResponse>,
  errors: [
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetLogDeliveryConfiguration",
  telemetry: TELEMETRY,
  span: "SetLogDeliveryConfiguration",
}));

export type SetRiskConfigurationError =
  | CodeDeliveryFailureException
  | InternalErrorException
  | InvalidEmailRoleAccessPolicyException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserPoolAddOnNotEnabledException
  | CommonErrors;
/**
 * Configures threat protection for a user pool or app client. Sets configuration for the
 * following.
 *
 * - Responses to risks with adaptive authentication
 *
 * - Responses to vulnerable passwords with compromised-credentials
 * detection
 *
 * - Notifications to users who have had risky activity detected
 *
 * - IP-address denylist and allowlist
 *
 * To set the risk configuration for the user pool to defaults, send this request with
 * only the `UserPoolId` parameter. To reset the threat protection settings of
 * an app client to be inherited from the user pool, send `UserPoolId` and
 * `ClientId` parameters only. To change threat protection to audit-only or
 * off, update the value of `UserPoolAddOns` in an `UpdateUserPool`
 * request. To activate this setting, your user pool must be on the
 * Plus tier.
 *
 * In secondary regions for user pools with multi-region replication, only the
 * `SourceARN` and `From` attributes of
 * `NotifyConfiguration` can be modified to configure region-specific SES
 * integration. All other risk configuration settings must match the existing values to
 * maintain consistency across replicas.
 */
export const setRiskConfiguration: API.OperationMethod<
  SetRiskConfigurationRequest & RegionInput,
  SetRiskConfigurationResponse,
  SetRiskConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3744, __c117, 0) as any as S.Schema<SetRiskConfigurationRequest>,
  output: __S(1641, __c51, 9) as any as S.Schema<SetRiskConfigurationResponse>,
  errors: [
    CodeDeliveryFailureException,
    InternalErrorException,
    InvalidEmailRoleAccessPolicyException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserPoolAddOnNotEnabledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetRiskConfiguration",
  telemetry: TELEMETRY,
  span: "SetRiskConfiguration",
}));

export type SetUICustomizationError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Configures UI branding settings for domains with the hosted UI (classic) branding
 * version. Your user pool must have a domain. Configure a domain with .
 *
 * Set the default configuration for all clients with a `ClientId` of
 * `ALL`. When the `ClientId` value is an app client ID, the
 * settings you pass in this request apply to that app client and override the default
 * `ALL` configuration.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const setUICustomization: API.OperationMethod<
  SetUICustomizationRequest & RegionInput,
  SetUICustomizationResponse,
  SetUICustomizationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3776, __c118, 0) as any as S.Schema<SetUICustomizationRequest>,
  output: __S(2465, __c77, 1) as any as S.Schema<SetUICustomizationResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetUICustomization",
  telemetry: TELEMETRY,
  span: "SetUICustomization",
}));

export type SetUserMFAPreferenceError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Set the user's multi-factor authentication (MFA) method preference, including which
 * MFA factors are activated and if any are preferred. Only one factor can be set as
 * preferred. The preferred MFA factor will be used to authenticate a user if multiple
 * factors are activated. If multiple options are activated and no preference is set, a
 * challenge to choose an MFA option will be returned during sign-in. If an MFA type is
 * activated for a user, the user will be prompted for MFA during all sign-in attempts
 * unless device tracking is turned on and the device has been trusted. If you want MFA to
 * be applied selectively based on the assessed risk level of sign-in attempts, deactivate
 * MFA for users and turn on Adaptive Authentication for the user pool.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const setUserMFAPreference: API.OperationMethod<
  SetUserMFAPreferenceRequest & RegionInput,
  SetUserMFAPreferenceResponse,
  SetUserMFAPreferenceError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3808, __c119, 0) as any as S.Schema<SetUserMFAPreferenceRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<SetUserMFAPreferenceResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetUserMFAPreference",
  telemetry: TELEMETRY,
  span: "SetUserMFAPreference",
}));

export type SetUserPoolClientSessionConfigurationError =
  | ConcurrentModificationException
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Sets the session configuration for a user pool app client. The configurable
 * client-level setting is the maximum validity period for silent reuse of an SSO session.
 * This operation performs a full replacement of the client-level session configuration;
 * every request parameter is required, and session tracking must be enabled for the user
 * pool. The user pool must be in the Essentials or Plus tier. Otherwise, this operation
 * returns a `FeatureUnavailableInTierException`.
 */
export const setUserPoolClientSessionConfiguration: API.OperationMethod<
  SetUserPoolClientSessionConfigurationRequest & RegionInput,
  SetUserPoolClientSessionConfigurationResponse,
  SetUserPoolClientSessionConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3840, __c120, 0) as any as S.Schema<SetUserPoolClientSessionConfigurationRequest>,
  output: __S(2625, __c82, 1) as any as S.Schema<SetUserPoolClientSessionConfigurationResponse>,
  errors: [
    ConcurrentModificationException,
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetUserPoolClientSessionConfiguration",
  telemetry: TELEMETRY,
  span: "SetUserPoolClientSessionConfiguration",
}));

export type SetUserPoolMfaConfigError =
  | ConcurrentModificationException
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidParameterException
  | InvalidSmsRoleAccessPolicyException
  | InvalidSmsRoleTrustRelationshipException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Sets user pool multi-factor authentication (MFA) and passkey configuration. For more
 * information about user pool MFA, see Adding MFA. For more information about WebAuthn passkeys see Authentication flows.
 *
 * This action might generate an SMS text message. Starting June 1, 2021, US telecom carriers
 * require you to register an origination phone number before you can send SMS messages
 * to US phone numbers. If you use SMS text messages in Amazon Cognito, you must register a
 * phone number with Amazon Pinpoint.
 * Amazon Cognito uses the registered number automatically. Otherwise, Amazon Cognito users who must
 * receive SMS messages might not be able to sign up, activate their accounts, or sign
 * in.
 *
 * If you have never used SMS text messages with Amazon Cognito or any other Amazon Web Services service,
 * Amazon Simple Notification Service might place your account in the SMS sandbox. In
 * sandbox
 * mode
 * , you can send messages only to verified phone
 * numbers. After you test your app while in the sandbox environment, you can move out
 * of the sandbox and into production. For more information, see SMS message settings for Amazon Cognito user pools in the Amazon Cognito
 * Developer Guide.
 */
export const setUserPoolMfaConfig: API.OperationMethod<
  SetUserPoolMfaConfigRequest & RegionInput,
  SetUserPoolMfaConfigResponse,
  SetUserPoolMfaConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3872, __c121, 0) as any as S.Schema<SetUserPoolMfaConfigRequest>,
  output: __S(2691, __c84, 3) as any as S.Schema<SetUserPoolMfaConfigResponse>,
  errors: [
    ConcurrentModificationException,
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidParameterException,
    InvalidSmsRoleAccessPolicyException,
    InvalidSmsRoleTrustRelationshipException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetUserPoolMfaConfig",
  telemetry: TELEMETRY,
  span: "SetUserPoolMfaConfig",
}));

export type SetUserPoolSessionConfigurationError =
  | ConcurrentModificationException
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Enables or disables session tracking for a user pool, and sets the pool-wide maximum
 * number of active token sessions that each user can have. This operation performs a
 * full replacement of the pool-level session configuration; every request parameter is
 * required. The user pool must be in the Essentials or Plus tier. Otherwise, this
 * operation returns a `FeatureUnavailableInTierException`.
 */
export const setUserPoolSessionConfiguration: API.OperationMethod<
  SetUserPoolSessionConfigurationRequest & RegionInput,
  SetUserPoolSessionConfigurationResponse,
  SetUserPoolSessionConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3904, __c122, 0) as any as S.Schema<SetUserPoolSessionConfigurationRequest>,
  output: __S(2753, __c86, 1) as any as S.Schema<SetUserPoolSessionConfigurationResponse>,
  errors: [
    ConcurrentModificationException,
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetUserPoolSessionConfiguration",
  telemetry: TELEMETRY,
  span: "SetUserPoolSessionConfiguration",
}));

export type SetUserSettingsError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * *This action is no longer supported.* You can use it to configure
 * only SMS MFA. You can't use it to configure time-based one-time password (TOTP) software
 * token or email MFA.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const setUserSettings: API.OperationMethod<
  SetUserSettingsRequest & RegionInput,
  SetUserSettingsResponse,
  SetUserSettingsError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3936, __c123, 0) as any as S.Schema<SetUserSettingsRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<SetUserSettingsResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetUserSettings",
  telemetry: TELEMETRY,
  span: "SetUserSettings",
}));

export type SignUpError =
  | CodeDeliveryFailureException
  | ForbiddenException
  | InternalErrorException
  | InvalidEmailRoleAccessPolicyException
  | InvalidLambdaResponseException
  | InvalidParameterException
  | InvalidPasswordException
  | InvalidSmsRoleAccessPolicyException
  | InvalidSmsRoleTrustRelationshipException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UnexpectedLambdaException
  | UserLambdaValidationException
  | UsernameExistsException
  | CommonErrors;
/**
 * Registers a user with an app client and requests a user name, password, and user
 * attributes in the user pool.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 *
 * This action might generate an SMS text message. Starting June 1, 2021, US telecom carriers
 * require you to register an origination phone number before you can send SMS messages
 * to US phone numbers. If you use SMS text messages in Amazon Cognito, you must register a
 * phone number with Amazon Pinpoint.
 * Amazon Cognito uses the registered number automatically. Otherwise, Amazon Cognito users who must
 * receive SMS messages might not be able to sign up, activate their accounts, or sign
 * in.
 *
 * If you have never used SMS text messages with Amazon Cognito or any other Amazon Web Services service,
 * Amazon Simple Notification Service might place your account in the SMS sandbox. In
 * sandbox
 * mode
 * , you can send messages only to verified phone
 * numbers. After you test your app while in the sandbox environment, you can move out
 * of the sandbox and into production. For more information, see SMS message settings for Amazon Cognito user pools in the Amazon Cognito
 * Developer Guide.
 *
 * You might receive a `LimitExceeded` exception in response to this request
 * if you have exceeded a rate quota for email or SMS messages, and if your user pool
 * automatically verifies email addresses or phone numbers. When you get this exception in
 * the response, the user is successfully created and is in an `UNCONFIRMED`
 * state.
 */
export const signUp: API.OperationMethod<
  SignUpRequest & RegionInput,
  SignUpResponse,
  SignUpError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3968, __c124, 0) as any as S.Schema<SignUpRequest>,
  output: __S(3969, __c124, 1) as any as S.Schema<SignUpResponse>,
  errors: [
    CodeDeliveryFailureException,
    ForbiddenException,
    InternalErrorException,
    InvalidEmailRoleAccessPolicyException,
    InvalidLambdaResponseException,
    InvalidParameterException,
    InvalidPasswordException,
    InvalidSmsRoleAccessPolicyException,
    InvalidSmsRoleTrustRelationshipException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UnexpectedLambdaException,
    UserLambdaValidationException,
    UsernameExistsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SignUp",
  telemetry: TELEMETRY,
  span: "SignUp",
}));

export type StartPointInTimeRecoveryError =
  | ConcurrentModificationException
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Applies a point-in-time recovery to a user pool. Before you start a recovery, review
 * the recovery preview in the response to a request. You can start a recovery when
 * its status is `PREVIEW_GENERATED`.
 *
 * When you start a recovery, Amazon Cognito sets its status to `RESTORING` and
 * restores user data in the user pool to its state at the recovery point. Write
 * operations in the user pool remain paused until the recovery is complete. Sign-in and
 * read operations continue to work. When the status of the recovery changes to
 * `RESTORE_COMPLETED`, Amazon Cognito resumes write operations.
 *
 * You can't cancel a recovery after you start it.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const startPointInTimeRecovery: API.OperationMethod<
  StartPointInTimeRecoveryRequest & RegionInput,
  StartPointInTimeRecoveryResponse,
  StartPointInTimeRecoveryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4000, __c125, 0) as any as S.Schema<StartPointInTimeRecoveryRequest>,
  output: __S(6691, __c209, 3) as any as S.Schema<StartPointInTimeRecoveryResponse>,
  errors: [
    ConcurrentModificationException,
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartPointInTimeRecovery",
  telemetry: TELEMETRY,
  span: "StartPointInTimeRecovery",
}));

export type StartUserImportJobError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PreconditionNotMetException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Instructs your user pool to start importing users from a CSV file that contains their
 * usernames and attributes. For more information about importing users from a CSV file,
 * see Importing users from a CSV file.
 */
export const startUserImportJob: API.OperationMethod<
  StartUserImportJobRequest & RegionInput,
  StartUserImportJobResponse,
  StartUserImportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4032, __c126, 0) as any as S.Schema<StartUserImportJobRequest>,
  output: __S(512, __c16, 0) as any as S.Schema<StartUserImportJobResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PreconditionNotMetException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartUserImportJob",
  telemetry: TELEMETRY,
  span: "StartUserImportJob",
}));

export type StartWebAuthnRegistrationError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | TooManyRequestsException
  | WebAuthnConfigurationMissingException
  | WebAuthnNotEnabledException
  | CommonErrors;
/**
 * Requests credential creation options from your user pool for the currently signed-in
 * user. Returns information about the user pool, the user profile, and authentication
 * requirements. Users must provide this information in their request to enroll your
 * application with their passkey provider.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 */
export const startWebAuthnRegistration: API.OperationMethod<
  StartWebAuthnRegistrationRequest & RegionInput,
  StartWebAuthnRegistrationResponse,
  StartWebAuthnRegistrationError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4064, __c127, 0) as any as S.Schema<StartWebAuthnRegistrationRequest>,
  output: __S(4065, __c127, 1) as any as S.Schema<StartWebAuthnRegistrationResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    TooManyRequestsException,
    WebAuthnConfigurationMissingException,
    WebAuthnNotEnabledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartWebAuthnRegistration",
  telemetry: TELEMETRY,
  span: "StartWebAuthnRegistration",
}));

export type StopUserImportJobError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PreconditionNotMetException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Instructs your user pool to stop a running job that's importing users from a CSV
 * file that contains their usernames and attributes. For more information about importing
 * users from a CSV file, see Importing users from a CSV file.
 */
export const stopUserImportJob: API.OperationMethod<
  StopUserImportJobRequest & RegionInput,
  StopUserImportJobResponse,
  StopUserImportJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4096, __c128, 0) as any as S.Schema<StopUserImportJobRequest>,
  output: __S(512, __c16, 0) as any as S.Schema<StopUserImportJobResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PreconditionNotMetException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopUserImportJob",
  telemetry: TELEMETRY,
  span: "StopUserImportJob",
}));

export type TagResourceError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Assigns a set of tags to an Amazon Cognito user pool. A tag is a label that you can use to
 * categorize and manage user pools in different ways, such as by purpose, owner,
 * environment, or other criteria.
 *
 * Each tag consists of a key and value, both of which you define. A key is a general
 * category for more specific values. For example, if you have two versions of a user pool,
 * one for testing and another for production, you might assign an `Environment`
 * tag key to both user pools. The value of this key might be `Test` for one
 * user pool, and `Production` for the other.
 *
 * Tags are useful for cost tracking and access control. You can activate your tags so
 * that they appear on the Billing and Cost Management console, where you can track the
 * costs associated with your user pools. In an Identity and Access Management policy, you can constrain
 * permissions for user pools based on specific tags or tag values.
 *
 * You can use this action up to 5 times per second, per account. A user pool can have as
 * many as 50 tags.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4128, __c129, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<TagResourceResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagResource",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type UntagResourceError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given tag IDs that you previously assigned to a user pool, removes them.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4160, __c130, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<UntagResourceResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateAuthEventFeedbackError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotFoundException
  | UserPoolAddOnNotEnabledException
  | CommonErrors;
/**
 * Provides the feedback for an authentication event generated by threat protection
 * features. The user's response indicates that you think that the event either was from a
 * valid user or was an unwanted authentication attempt. This feedback improves the risk
 * evaluation decision for the user pool as part of Amazon Cognito threat protection.
 * To activate this setting, your user pool must be on the
 * Plus tier.
 *
 * This operation requires a `FeedbackToken` that Amazon Cognito generates and adds to
 * notification emails when users have potentially suspicious authentication events. Users
 * invoke this operation when they select the link that corresponds to
 * `{one-click-link-valid}` or `{one-click-link-invalid}` in your
 * notification template. Because `FeedbackToken` is a required parameter, you
 * can't make requests to `UpdateAuthEventFeedback` without the contents of
 * the notification email message.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const updateAuthEventFeedback: API.OperationMethod<
  UpdateAuthEventFeedbackRequest & RegionInput,
  UpdateAuthEventFeedbackResponse,
  UpdateAuthEventFeedbackError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4192, __c131, 0) as any as S.Schema<UpdateAuthEventFeedbackRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<UpdateAuthEventFeedbackResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotFoundException,
    UserPoolAddOnNotEnabledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAuthEventFeedback",
  telemetry: TELEMETRY,
  span: "UpdateAuthEventFeedback",
}));

export type UpdateCIMDPolicyError =
  | ConcurrentModificationException
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Updates the configuration of a Client ID Metadata Document (CIMD) policy.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const updateCIMDPolicy: API.OperationMethod<
  UpdateCIMDPolicyRequest & RegionInput,
  UpdateCIMDPolicyResponse,
  UpdateCIMDPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4224, __c132, 0) as any as S.Schema<UpdateCIMDPolicyRequest>,
  output: __S(65, __c2, 1) as any as S.Schema<UpdateCIMDPolicyResponse>,
  errors: [
    ConcurrentModificationException,
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateCIMDPolicy",
  telemetry: TELEMETRY,
  span: "UpdateCIMDPolicy",
}));

export type UpdateClientMetadataURLStateError =
  | CachedCIMDURLDoesNotExistException
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Changes the cache state of a client metadata document URL for a Client ID Metadata
 * Document (CIMD) policy. Refresh a URL to make Amazon Cognito retrieve the client
 * metadata document again, or invalidate it to remove the cached document.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const updateClientMetadataURLState: API.OperationMethod<
  UpdateClientMetadataURLStateRequest & RegionInput,
  UpdateClientMetadataURLStateResponse,
  UpdateClientMetadataURLStateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4256, __c133, 0) as any as S.Schema<UpdateClientMetadataURLStateRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<UpdateClientMetadataURLStateResponse>,
  errors: [
    CachedCIMDURLDoesNotExistException,
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateClientMetadataURLState",
  telemetry: TELEMETRY,
  span: "UpdateClientMetadataURLState",
}));

export type UpdateDeviceStatusError =
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | InvalidUserPoolConfigurationException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Updates the status of a the currently signed-in user's device so that it is
 * marked as remembered or not remembered for the purpose of device authentication. Device
 * authentication is a "remember me" mechanism that silently completes sign-in from trusted
 * devices with a device key instead of a user-provided MFA code. This operation changes
 * the status of a device without deleting it, so you can enable it again later. For more
 * information about device authentication, see Working with devices.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const updateDeviceStatus: API.OperationMethod<
  UpdateDeviceStatusRequest & RegionInput,
  UpdateDeviceStatusResponse,
  UpdateDeviceStatusError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4288, __c134, 0) as any as S.Schema<UpdateDeviceStatusRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<UpdateDeviceStatusResponse>,
  errors: [
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    InvalidUserPoolConfigurationException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateDeviceStatus",
  telemetry: TELEMETRY,
  span: "UpdateDeviceStatus",
}));

export type UpdateGroupError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given the name of a user pool group, updates any of the properties for precedence,
 * IAM role, or description. For more information about user pool groups, see Adding groups to a user pool.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const updateGroup: API.OperationMethod<
  UpdateGroupRequest & RegionInput,
  UpdateGroupResponse,
  UpdateGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4320, __c135, 0) as any as S.Schema<UpdateGroupRequest>,
  output: __S(128, __c4, 0) as any as S.Schema<UpdateGroupResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateGroup",
  telemetry: TELEMETRY,
  span: "UpdateGroup",
}));

export type UpdateIdentityProviderError =
  | ConcurrentModificationException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UnsupportedIdentityProviderException
  | CommonErrors;
/**
 * Modifies the configuration and trust relationship between a third-party identity
 * provider (IdP) and a user pool. Amazon Cognito accepts sign-in with third-party identity
 * providers through managed login and OIDC relying-party libraries. For more information,
 * see Third-party IdP sign-in.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const updateIdentityProvider: API.OperationMethod<
  UpdateIdentityProviderRequest & RegionInput,
  UpdateIdentityProviderResponse,
  UpdateIdentityProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4352, __c136, 0) as any as S.Schema<UpdateIdentityProviderRequest>,
  output: __S(193, __c6, 1) as any as S.Schema<UpdateIdentityProviderResponse>,
  errors: [
    ConcurrentModificationException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UnsupportedIdentityProviderException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateIdentityProvider",
  telemetry: TELEMETRY,
  span: "UpdateIdentityProvider",
}));

export type UpdateManagedLoginBrandingError =
  | ConcurrentModificationException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Configures the branding settings for a user pool style. This operation is the
 * programmatic option for the configuration of a style in the branding editor.
 *
 * Provides values for UI customization in a `Settings` JSON object and image
 * files in an `Assets` array.
 *
 * This operation has a 2-megabyte request-size limit and include the CSS settings and
 * image assets for your app client. Your branding settings might exceed 2MB in size. Amazon Cognito
 * doesn't require that you pass all parameters in one request and preserves existing
 * style settings that you don't specify. If your request is larger than 2MB, separate it
 * into multiple requests, each with a size smaller than the limit.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const updateManagedLoginBranding: API.OperationMethod<
  UpdateManagedLoginBrandingRequest & RegionInput,
  UpdateManagedLoginBrandingResponse,
  UpdateManagedLoginBrandingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4384, __c137, 0) as any as S.Schema<UpdateManagedLoginBrandingRequest>,
  output: __S(259, __c8, 3) as any as S.Schema<UpdateManagedLoginBrandingResponse>,
  errors: [
    ConcurrentModificationException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateManagedLoginBranding",
  telemetry: TELEMETRY,
  span: "UpdateManagedLoginBranding",
}));

export type UpdateProvisionedLimitError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Sets the provisioned limit for a specific API category. The value must be between the
 * default limit and your account-level maximum limit in Service Quotas.
 *
 * If you use managed login user pools, submit an Amazon Web Services Support case and receive Amazon Cognito
 * approval before you adjust the `UserAuthentication` or
 * `UserFederation` categories. Without approval, adjustments succeed but
 * don't apply to managed login.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const updateProvisionedLimit: API.OperationMethod<
  UpdateProvisionedLimitRequest & RegionInput,
  UpdateProvisionedLimitResponse,
  UpdateProvisionedLimitError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4416, __c138, 0) as any as S.Schema<UpdateProvisionedLimitRequest>,
  output: __S(2338, __c73, 2) as any as S.Schema<UpdateProvisionedLimitResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateProvisionedLimit",
  telemetry: TELEMETRY,
  span: "UpdateProvisionedLimit",
}));

export type UpdateResourceServerError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Updates the name and scopes of a resource server. All other fields are read-only. For
 * more information about resource servers, see Access control with resource servers.
 *
 * If you don't provide a value for an attribute, it is set to the default
 * value.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const updateResourceServer: API.OperationMethod<
  UpdateResourceServerRequest & RegionInput,
  UpdateResourceServerResponse,
  UpdateResourceServerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4448, __c139, 0) as any as S.Schema<UpdateResourceServerRequest>,
  output: __S(352, __c11, 0) as any as S.Schema<UpdateResourceServerResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateResourceServer",
  telemetry: TELEMETRY,
  span: "UpdateResourceServer",
}));

export type UpdateTermsError =
  | ConcurrentModificationException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TermsExistsException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Modifies existing terms documents for the requested app client. When Terms and
 * conditions and Privacy policy documents are configured, the app client displays links to
 * them in the sign-up page of managed login for the app client.
 *
 * You can provide URLs for terms documents in the languages that are supported by managed login localization. Amazon Cognito directs users to the terms documents for
 * their current language, with fallback to `default` if no document exists for
 * the language.
 *
 * Each request accepts one type of terms document and a map of language-to-link for that
 * document type. You must provide both types of terms documents in at least one language
 * before Amazon Cognito displays your terms documents. Supply each type in separate
 * requests.
 *
 * For more information, see Terms documents.
 *
 * You can't rename terms documents that more than one app client displays. To
 * give an app client terms documents with a different name, assign it another set of
 * documents with . To change where the current
 * documents point, update `Links`.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const updateTerms: API.OperationMethod<
  UpdateTermsRequest & RegionInput,
  UpdateTermsResponse,
  UpdateTermsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4480, __c140, 0) as any as S.Schema<UpdateTermsRequest>,
  output: __S(417, __c13, 1) as any as S.Schema<UpdateTermsResponse>,
  errors: [
    ConcurrentModificationException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TermsExistsException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateTerms",
  telemetry: TELEMETRY,
  span: "UpdateTerms",
}));

export type UpdateUserAttributesError =
  | AliasExistsException
  | CodeDeliveryFailureException
  | CodeMismatchException
  | ExpiredCodeException
  | ForbiddenException
  | InternalErrorException
  | InvalidEmailRoleAccessPolicyException
  | InvalidLambdaResponseException
  | InvalidParameterException
  | InvalidSmsRoleAccessPolicyException
  | InvalidSmsRoleTrustRelationshipException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UnexpectedLambdaException
  | UserLambdaValidationException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Updates the currently signed-in user's attributes. To delete an attribute from
 * the user, submit the attribute in your API request with a blank value.
 *
 * For custom attributes, you must add a `custom:` prefix to the attribute
 * name, for example `custom:department`.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 *
 * This action might generate an SMS text message. Starting June 1, 2021, US telecom carriers
 * require you to register an origination phone number before you can send SMS messages
 * to US phone numbers. If you use SMS text messages in Amazon Cognito, you must register a
 * phone number with Amazon Pinpoint.
 * Amazon Cognito uses the registered number automatically. Otherwise, Amazon Cognito users who must
 * receive SMS messages might not be able to sign up, activate their accounts, or sign
 * in.
 *
 * If you have never used SMS text messages with Amazon Cognito or any other Amazon Web Services service,
 * Amazon Simple Notification Service might place your account in the SMS sandbox. In
 * sandbox
 * mode
 * , you can send messages only to verified phone
 * numbers. After you test your app while in the sandbox environment, you can move out
 * of the sandbox and into production. For more information, see SMS message settings for Amazon Cognito user pools in the Amazon Cognito
 * Developer Guide.
 */
export const updateUserAttributes: API.OperationMethod<
  UpdateUserAttributesRequest & RegionInput,
  UpdateUserAttributesResponse,
  UpdateUserAttributesError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4512, __c141, 0) as any as S.Schema<UpdateUserAttributesRequest>,
  output: __S(4514, __c141, 2) as any as S.Schema<UpdateUserAttributesResponse>,
  errors: [
    AliasExistsException,
    CodeDeliveryFailureException,
    CodeMismatchException,
    ExpiredCodeException,
    ForbiddenException,
    InternalErrorException,
    InvalidEmailRoleAccessPolicyException,
    InvalidLambdaResponseException,
    InvalidParameterException,
    InvalidSmsRoleAccessPolicyException,
    InvalidSmsRoleTrustRelationshipException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UnexpectedLambdaException,
    UserLambdaValidationException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateUserAttributes",
  telemetry: TELEMETRY,
  span: "UpdateUserAttributes",
}));

export type UpdateUserPoolError =
  | ConcurrentModificationException
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidEmailRoleAccessPolicyException
  | InvalidParameterException
  | InvalidSmsRoleAccessPolicyException
  | InvalidSmsRoleTrustRelationshipException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TierChangeNotAllowedException
  | TooManyRequestsException
  | UserImportInProgressException
  | UserPoolTaggingException
  | CommonErrors;
/**
 * Updates the configuration of a user pool. To avoid setting parameters to Amazon Cognito
 * defaults, construct this API request to pass the existing configuration of your user
 * pool, modified to include the changes that you want to make.
 *
 * If you don't provide a value for an attribute, Amazon Cognito sets it to its default value.
 *
 * In secondary regions for user pools with multi-region replication, regional
 * configurations for email, SMS, Lambda functions, and tags can be updated. Both global
 * and regional settings must be provided as inputs, with global settings required to match
 * existing values to maintain consistency across replicas.
 *
 * This action might generate an SMS text message. Starting June 1, 2021, US telecom carriers
 * require you to register an origination phone number before you can send SMS messages
 * to US phone numbers. If you use SMS text messages in Amazon Cognito, you must register a
 * phone number with Amazon Pinpoint.
 * Amazon Cognito uses the registered number automatically. Otherwise, Amazon Cognito users who must
 * receive SMS messages might not be able to sign up, activate their accounts, or sign
 * in.
 *
 * If you have never used SMS text messages with Amazon Cognito or any other Amazon Web Services service,
 * Amazon Simple Notification Service might place your account in the SMS sandbox. In
 * sandbox
 * mode
 * , you can send messages only to verified phone
 * numbers. After you test your app while in the sandbox environment, you can move out
 * of the sandbox and into production. For more information, see SMS message settings for Amazon Cognito user pools in the Amazon Cognito
 * Developer Guide.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const updateUserPool: API.OperationMethod<
  UpdateUserPoolRequest & RegionInput,
  UpdateUserPoolResponse,
  UpdateUserPoolError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4544, __c142, 0) as any as S.Schema<UpdateUserPoolRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<UpdateUserPoolResponse>,
  errors: [
    ConcurrentModificationException,
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidEmailRoleAccessPolicyException,
    InvalidParameterException,
    InvalidSmsRoleAccessPolicyException,
    InvalidSmsRoleTrustRelationshipException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TierChangeNotAllowedException,
    TooManyRequestsException,
    UserImportInProgressException,
    UserPoolTaggingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateUserPool",
  telemetry: TELEMETRY,
  span: "UpdateUserPool",
}));

export type UpdateUserPoolClientError =
  | ConcurrentModificationException
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidOAuthFlowException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | ScopeDoesNotExistException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Given a user pool app client ID, updates the configuration. To avoid setting
 * parameters to Amazon Cognito defaults, construct this API request to pass the existing
 * configuration of your app client, modified to include the changes that you want to
 * make.
 *
 * If you don't provide a value for an attribute, Amazon Cognito sets it to its default value.
 *
 * Unlike app clients created in the console, Amazon Cognito doesn't automatically assign a
 * branding style to app clients that you configure with this API operation. Managed login and classic hosted UI pages aren't
 * available for your client until after you apply a branding style.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const updateUserPoolClient: API.OperationMethod<
  UpdateUserPoolClientRequest & RegionInput,
  UpdateUserPoolClientResponse,
  UpdateUserPoolClientError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4576, __c143, 0) as any as S.Schema<UpdateUserPoolClientRequest>,
  output: __S(740, __c23, 4) as any as S.Schema<UpdateUserPoolClientResponse>,
  errors: [
    ConcurrentModificationException,
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidOAuthFlowException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    ScopeDoesNotExistException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateUserPoolClient",
  telemetry: TELEMETRY,
  span: "UpdateUserPoolClient",
}));

export type UpdateUserPoolDomainError =
  | ConcurrentModificationException
  | FeatureUnavailableInTierException
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * A user pool domain hosts managed login, an authorization server and web server for
 * authentication in your application. This operation updates the branding version for user
 * pool domains between `1` for hosted UI (classic) and `2` for
 * managed login. It also updates the SSL certificate for user pool custom domains.
 *
 * Changes to the domain branding version take up to one minute to take effect for a
 * prefix domain and up to five minutes for a custom domain.
 *
 * This operation doesn't change the name of your user pool domain. To change your
 * domain, delete it with `DeleteUserPoolDomain` and create a new domain with
 * `CreateUserPoolDomain`.
 *
 * You can pass the ARN of a new Certificate Manager certificate in this request. Typically, ACM
 * certificates automatically renew and you user pool can continue to use the same ARN. But
 * if you generate a new certificate for your custom domain name, replace the original
 * configuration with the new ARN in this request.
 *
 * ACM certificates for custom domains must be in the US East (N. Virginia)
 * Amazon Web Services Region. After you submit your request, Amazon Cognito requires up to 1 hour to distribute
 * your new certificate to your custom domain.
 *
 * For more information about adding a custom domain to your user pool, see Configuring a user pool domain.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const updateUserPoolDomain: API.OperationMethod<
  UpdateUserPoolDomainRequest & RegionInput,
  UpdateUserPoolDomainResponse,
  UpdateUserPoolDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4608, __c144, 0) as any as S.Schema<UpdateUserPoolDomainRequest>,
  output: __S(832, __c26, 0) as any as S.Schema<UpdateUserPoolDomainResponse>,
  errors: [
    ConcurrentModificationException,
    FeatureUnavailableInTierException,
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateUserPoolDomain",
  telemetry: TELEMETRY,
  span: "UpdateUserPoolDomain",
}));

export type UpdateUserPoolReplicaError =
  | InternalErrorException
  | InvalidParameterException
  | NotAuthorizedException
  | OperationNotEnabledException
  | ResourceNotFoundException
  | TooManyRequestsException
  | CommonErrors;
/**
 * Updates replica-specific settings for a user pool replica. You can modify the status
 * to activate or deactivate the replica. This request can be made in both primary and secondary
 * regions of the user pool.
 *
 * Amazon Cognito evaluates Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you must use IAM credentials to authorize requests, and you must
 * grant yourself the corresponding IAM permission in a policy.
 *
 * **Learn more**
 *
 * - Signing Amazon Web Services API Requests
 *
 * - Using the Amazon Cognito user pools API and user pool endpoints
 */
export const updateUserPoolReplica: API.OperationMethod<
  UpdateUserPoolReplicaRequest & RegionInput,
  UpdateUserPoolReplicaResponse,
  UpdateUserPoolReplicaError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4640, __c145, 0) as any as S.Schema<UpdateUserPoolReplicaRequest>,
  output: __S(928, __c29, 0) as any as S.Schema<UpdateUserPoolReplicaResponse>,
  errors: [
    InternalErrorException,
    InvalidParameterException,
    NotAuthorizedException,
    OperationNotEnabledException,
    ResourceNotFoundException,
    TooManyRequestsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateUserPoolReplica",
  telemetry: TELEMETRY,
  span: "UpdateUserPoolReplica",
}));

export type VerifySoftwareTokenError =
  | CodeMismatchException
  | EnableSoftwareTokenMFAException
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | InvalidUserPoolConfigurationException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | SoftwareTokenMFANotFoundException
  | TooManyRequestsException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Registers the current user's time-based one-time password (TOTP) authenticator
 * with a code generated in their authenticator app from a private key that's supplied
 * by your user pool. Marks the user's software token MFA status as "verified" if
 * successful. The request takes an access token or a session string, but not both.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const verifySoftwareToken: API.OperationMethod<
  VerifySoftwareTokenRequest & RegionInput,
  VerifySoftwareTokenResponse,
  VerifySoftwareTokenError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4672, __c146, 0) as any as S.Schema<VerifySoftwareTokenRequest>,
  output: __S(4673, __c146, 1) as any as S.Schema<VerifySoftwareTokenResponse>,
  errors: [
    CodeMismatchException,
    EnableSoftwareTokenMFAException,
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    InvalidUserPoolConfigurationException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    SoftwareTokenMFANotFoundException,
    TooManyRequestsException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "VerifySoftwareToken",
  telemetry: TELEMETRY,
  span: "VerifySoftwareToken",
}));

export type VerifyUserAttributeError =
  | AliasExistsException
  | CodeMismatchException
  | ExpiredCodeException
  | ForbiddenException
  | InternalErrorException
  | InvalidParameterException
  | LimitExceededException
  | NotAuthorizedException
  | OperationNotEnabledException
  | PasswordResetRequiredException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UserNotConfirmedException
  | UserNotFoundException
  | CommonErrors;
/**
 * Submits a verification code for a signed-in user who has added or changed a value of
 * an auto-verified attribute. When successful, the user's attribute becomes verified
 * and the attribute `email_verified` or `phone_number_verified`
 * becomes `true`.
 *
 * If your user pool requires verification before Amazon Cognito updates the attribute value,
 * this operation updates the affected attribute to its pending value.
 *
 * Authorize this action with a signed-in user's access token. It must include the scope `aws.cognito.signin.user.admin`.
 *
 * Amazon Cognito doesn't evaluate Identity and Access Management (IAM) policies in requests for this API operation. For
 * this operation, you can't use IAM credentials to authorize requests, and you can't
 * grant IAM permissions in policies. For more information about authorization models in
 * Amazon Cognito, see Using the Amazon Cognito user pools API and user pool endpoints.
 */
export const verifyUserAttribute: API.OperationMethod<
  VerifyUserAttributeRequest & RegionInput,
  VerifyUserAttributeResponse,
  VerifyUserAttributeError,
  HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4704, __c147, 0) as any as S.Schema<VerifyUserAttributeRequest>,
  output: __S(4800, __c150, 0) as any as S.Schema<VerifyUserAttributeResponse>,
  errors: [
    AliasExistsException,
    CodeMismatchException,
    ExpiredCodeException,
    ForbiddenException,
    InternalErrorException,
    InvalidParameterException,
    LimitExceededException,
    NotAuthorizedException,
    OperationNotEnabledException,
    PasswordResetRequiredException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UserNotConfirmedException,
    UserNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "VerifyUserAttribute",
  telemetry: TELEMETRY,
  span: "VerifyUserAttribute",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientId: SensitiveString,
          SecretHash: S.optional(SensitiveString),
          Username: SensitiveString,
          ConfirmationCode: SensitiveString,
          ForceAliasCreation: S.optional(S.Boolean),
          AnalyticsMetadata: S.optional(__S(5760, __c180, 0)),
          UserContextData: S.optional(__S(6848, __c214, 0)),
          ClientMetadata: S.optional(__S(4960, __c155, 0)),
          Session: S.optional(SensitiveString),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "ConfirmSignUpRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Session: S.optional(SensitiveString) }).pipe(ns)).annotate({
        identifier: "ConfirmSignUpResponse",
      });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ClientId: SensitiveString,
          PolicyName: S.String,
          CacheDuration: S.optional(S.Number),
          URLPatterns: __S(5248, __c164, 0),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateCIMDPolicyRequest" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          CIMDPolicyId: S.String,
          ClientId: S.optional(SensitiveString),
          PolicyName: S.String,
          CacheDuration: S.optional(S.Number),
          URLPatterns: S.optional(__S(5248, __c164, 0)),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastModifiedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "CIMDPolicyType" });
    case 1:
      return S.suspend(() => S.Struct({ CIMDPolicy: __S(64, __c2, 0) }).pipe(ns)).annotate({
        identifier: "CreateCIMDPolicyResponse",
      });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GroupName: S.String,
          UserPoolId: S.String,
          Description: S.optional(S.String),
          RoleArn: S.optional(S.String),
          Precedence: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateGroupRequest" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Group: S.optional(__S(5920, __c185, 0)) }).pipe(ns),
      ).annotate({ identifier: "CreateGroupResponse" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ProviderName: S.String,
          ProviderType: S.String,
          ProviderDetails: __S(4960, __c155, 0),
          AttributeMapping: S.optional(__S(4960, __c155, 0)),
          IdpIdentifiers: S.optional(__S(5248, __c164, 0)),
          AcrMapping: S.optional(__S(4960, __c155, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateIdentityProviderRequest" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.optional(S.String),
          ProviderName: S.optional(S.String),
          ProviderType: S.optional(S.String),
          ProviderDetails: S.optional(__S(4960, __c155, 0)),
          AttributeMapping: S.optional(__S(4960, __c155, 0)),
          IdpIdentifiers: S.optional(__S(5248, __c164, 0)),
          AcrMapping: S.optional(__S(4960, __c155, 0)),
          LastModifiedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "IdentityProviderType" });
    case 1:
      return S.suspend(() => S.Struct({ IdentityProvider: __S(192, __c6, 0) }).pipe(ns)).annotate({
        identifier: "CreateIdentityProviderResponse",
      });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ClientId: S.optional(S.String),
          ManagedLoginBrandingName: S.optional(S.String),
          UseCognitoProvidedValues: S.optional(S.Boolean),
          Settings: S.optional(S.Any),
          Assets: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateManagedLoginBrandingRequest" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Category: S.String,
          ColorMode: S.String,
          Extension: S.String,
          Bytes: S.optional(T.Blob),
          ResourceId: S.optional(S.String),
        }),
      ).annotate({ identifier: "AssetType" });
    case 1:
      return S.Array(__S(256, __c8, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          ManagedLoginBrandingId: S.optional(S.String),
          ManagedLoginBrandingName: S.optional(S.String),
          UserPoolId: S.optional(S.String),
          UseCognitoProvidedValues: S.optional(S.Boolean),
          Settings: S.optional(S.Any),
          Assets: S.optional(__S(257, __c8, 1)),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastModifiedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ManagedLoginBrandingType" });
    case 3:
      return S.suspend(() =>
        S.Struct({ ManagedLoginBranding: S.optional(__S(258, __c8, 2)) }).pipe(ns),
      ).annotate({ identifier: "CreateManagedLoginBrandingResponse" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          Identifier: S.String,
          Name: S.String,
          Scopes: S.optional(__S(321, __c10, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateResourceServerRequest" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ScopeName: S.String, ScopeDescription: S.String }),
      ).annotate({ identifier: "ResourceServerScopeType" });
    case 1:
      return S.Array(__S(320, __c10, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.optional(S.String),
          Identifier: S.optional(S.String),
          Name: S.optional(S.String),
          Scopes: S.optional(__S(321, __c10, 1)),
          ManagedBy: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResourceServerType" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ ResourceServer: __S(322, __c10, 2) }).pipe(ns)).annotate({
        identifier: "CreateResourceServerResponse",
      });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ClientId: S.optional(S.String),
          TermsName: S.String,
          TermsSource: S.String,
          Enforcement: S.String,
          Links: S.optional(__S(4960, __c155, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateTermsRequest" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TermsId: S.String,
          UserPoolId: S.String,
          ClientId: S.optional(S.String),
          TermsName: S.String,
          TermsSource: S.String,
          Enforcement: S.String,
          Links: __S(4960, __c155, 0),
          CreationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          LastModifiedDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "TermsType" });
    case 1:
      return S.suspend(() => S.Struct({ Terms: S.optional(__S(416, __c13, 0)) }).pipe(ns)).annotate(
        { identifier: "CreateTermsResponse" },
      );
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          JobName: S.String,
          UserPoolId: S.String,
          CloudWatchLogsRoleArn: S.String,
          PasswordHashingAlgorithm: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateUserImportJobRequest" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          JobName: S.optional(S.String),
          JobId: S.optional(S.String),
          UserPoolId: S.optional(S.String),
          PreSignedUrl: S.optional(S.String),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          StartDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CompletionDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Status: S.optional(S.String),
          CloudWatchLogsRoleArn: S.optional(S.String),
          ImportedUsers: S.optional(S.Number),
          SkippedUsers: S.optional(S.Number),
          FailedUsers: S.optional(S.Number),
          CompletionMessage: S.optional(S.String),
          PasswordHashingAlgorithm: S.optional(S.String),
        }),
      ).annotate({ identifier: "UserImportJobType" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserImportJob: S.optional(__S(480, __c15, 0)) }).pipe(ns),
      ).annotate({ identifier: "CreateUserImportJobResponse" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PoolName: S.String,
          Policies: S.optional(__S(674, __c21, 2)),
          DeletionProtection: S.optional(S.String),
          LambdaConfig: S.optional(__S(641, __c20, 1)),
          AutoVerifiedAttributes: S.optional(__S(5120, __c160, 0)),
          AliasAttributes: S.optional(__S(5120, __c160, 0)),
          UsernameAttributes: S.optional(__S(5120, __c160, 0)),
          SmsVerificationMessage: S.optional(S.String),
          EmailVerificationMessage: S.optional(S.String),
          EmailVerificationSubject: S.optional(S.String),
          VerificationMessageTemplate: S.optional(__S(675, __c21, 3)),
          SmsAuthenticationMessage: S.optional(S.String),
          MfaConfiguration: S.optional(S.String),
          UserAttributeUpdateSettings: S.optional(__S(676, __c21, 4)),
          DeviceConfiguration: S.optional(__S(677, __c21, 5)),
          EmailConfiguration: S.optional(__S(678, __c21, 6)),
          SmsConfiguration: S.optional(__S(609, __c19, 1)),
          UserPoolTags: S.optional(__S(4960, __c155, 0)),
          AdminCreateUserConfig: S.optional(__S(680, __c21, 8)),
          Schema: S.optional(__S(4771, __c149, 3)),
          UserPoolAddOns: S.optional(__S(682, __c21, 10)),
          DcrConfiguration: S.optional(__S(683, __c21, 11)),
          UsernameConfiguration: S.optional(__S(576, __c18, 0)),
          AccountRecoverySetting: S.optional(__S(686, __c21, 14)),
          UserPoolTier: S.optional(S.String),
          KeyConfiguration: S.optional(__S(687, __c21, 15)),
          IssuerConfiguration: S.optional(__S(688, __c21, 16)),
          AcrConfiguration: S.optional(__S(690, __c21, 18)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateUserPoolRequest" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ CaseSensitive: S.Boolean })).annotate({
        identifier: "UsernameConfigurationType",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Id: S.optional(S.String),
          Name: S.optional(S.String),
          Policies: S.optional(__S(674, __c21, 2)),
          DeletionProtection: S.optional(S.String),
          LambdaConfig: S.optional(__S(641, __c20, 1)),
          Status: S.optional(S.String),
          LastModifiedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          SchemaAttributes: S.optional(__S(4771, __c149, 3)),
          AutoVerifiedAttributes: S.optional(__S(5120, __c160, 0)),
          AliasAttributes: S.optional(__S(5120, __c160, 0)),
          UsernameAttributes: S.optional(__S(5120, __c160, 0)),
          SmsVerificationMessage: S.optional(S.String),
          EmailVerificationMessage: S.optional(S.String),
          EmailVerificationSubject: S.optional(S.String),
          VerificationMessageTemplate: S.optional(__S(675, __c21, 3)),
          SmsAuthenticationMessage: S.optional(S.String),
          UserAttributeUpdateSettings: S.optional(__S(676, __c21, 4)),
          MfaConfiguration: S.optional(S.String),
          DeviceConfiguration: S.optional(__S(677, __c21, 5)),
          EstimatedNumberOfUsers: S.optional(S.Number),
          EmailConfiguration: S.optional(__S(678, __c21, 6)),
          SmsConfiguration: S.optional(__S(609, __c19, 1)),
          UserPoolTags: S.optional(__S(4960, __c155, 0)),
          SmsConfigurationFailure: S.optional(S.String),
          EmailConfigurationFailure: S.optional(S.String),
          Domain: S.optional(S.String),
          CustomDomain: S.optional(S.String),
          AdminCreateUserConfig: S.optional(__S(680, __c21, 8)),
          UserPoolAddOns: S.optional(__S(682, __c21, 10)),
          DcrConfiguration: S.optional(__S(683, __c21, 11)),
          UsernameConfiguration: S.optional(__S(576, __c18, 0)),
          Arn: S.optional(S.String),
          AccountRecoverySetting: S.optional(__S(686, __c21, 14)),
          UserPoolTier: S.optional(S.String),
          KeyConfiguration: S.optional(__S(687, __c21, 15)),
          IssuerConfiguration: S.optional(__S(688, __c21, 16)),
          AcrConfiguration: S.optional(__S(690, __c21, 18)),
        }),
      ).annotate({ identifier: "UserPoolType" });
    case 2:
      return S.suspend(() =>
        S.Struct({ UserPool: S.optional(__S(577, __c18, 1)) }).pipe(ns),
      ).annotate({ identifier: "CreateUserPoolResponse" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CallerArn: S.String,
          ExternalId: S.optional(S.String),
          OriginationIdentity: S.optional(S.String),
          ConfigurationSetName: S.optional(S.String),
          InEntityId: S.optional(S.String),
          InTemplateId: S.optional(S.String),
          Region: S.optional(S.String),
        }),
      ).annotate({ identifier: "EumsSmsConfigurationType" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SnsCallerArn: S.optional(S.String),
          ExternalId: S.optional(S.String),
          SnsRegion: S.optional(S.String),
          EumsSms: S.optional(__S(608, __c19, 0)),
        }),
      ).annotate({ identifier: "SmsConfigurationType" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ LambdaVersion: S.String, LambdaArn: S.String })).annotate({
        identifier: "PreTokenGenerationVersionConfigType",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PreSignUp: S.optional(S.String),
          CustomMessage: S.optional(S.String),
          PostConfirmation: S.optional(S.String),
          PreAuthentication: S.optional(S.String),
          PostAuthentication: S.optional(S.String),
          DefineAuthChallenge: S.optional(S.String),
          CreateAuthChallenge: S.optional(S.String),
          VerifyAuthChallengeResponse: S.optional(S.String),
          PreTokenGeneration: S.optional(S.String),
          UserMigration: S.optional(S.String),
          PreTokenGenerationConfig: S.optional(__S(640, __c20, 0)),
          CustomSMSSender: S.optional(__S(640, __c20, 0)),
          CustomEmailSender: S.optional(__S(640, __c20, 0)),
          KMSKeyID: S.optional(S.String),
          InboundFederation: S.optional(__S(640, __c20, 0)),
        }),
      ).annotate({ identifier: "LambdaConfigType" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MinimumLength: S.optional(S.Number),
          RequireUppercase: S.optional(S.Boolean),
          RequireLowercase: S.optional(S.Boolean),
          RequireNumbers: S.optional(S.Boolean),
          RequireSymbols: S.optional(S.Boolean),
          PasswordHistorySize: S.optional(S.Number),
          TemporaryPasswordValidityDays: S.optional(S.Number),
        }),
      ).annotate({ identifier: "PasswordPolicyType" });
    case 1:
      return S.suspend(() =>
        S.Struct({ AllowedFirstAuthFactors: S.optional(__S(5120, __c160, 0)) }),
      ).annotate({ identifier: "SignInPolicyType" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          PasswordPolicy: S.optional(__S(672, __c21, 0)),
          SignInPolicy: S.optional(__S(673, __c21, 1)),
        }),
      ).annotate({ identifier: "UserPoolPolicyType" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          SmsMessage: S.optional(S.String),
          EmailMessage: S.optional(S.String),
          EmailSubject: S.optional(S.String),
          EmailMessageByLink: S.optional(S.String),
          EmailSubjectByLink: S.optional(S.String),
          DefaultEmailOption: S.optional(S.String),
        }),
      ).annotate({ identifier: "VerificationMessageTemplateType" });
    case 4:
      return S.suspend(() =>
        S.Struct({ AttributesRequireVerificationBeforeUpdate: S.optional(__S(5120, __c160, 0)) }),
      ).annotate({ identifier: "UserAttributeUpdateSettingsType" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          ChallengeRequiredOnNewDevice: S.optional(S.Boolean),
          DeviceOnlyRememberedOnUserPrompt: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "DeviceConfigurationType" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          SourceArn: S.optional(S.String),
          ReplyToEmailAddress: S.optional(S.String),
          EmailSendingAccount: S.optional(S.String),
          From: S.optional(S.String),
          ConfigurationSet: S.optional(S.String),
        }),
      ).annotate({ identifier: "EmailConfigurationType" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          SMSMessage: S.optional(S.String),
          EmailMessage: S.optional(S.String),
          EmailSubject: S.optional(S.String),
        }),
      ).annotate({ identifier: "MessageTemplateType" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          AllowAdminCreateUserOnly: S.optional(S.Boolean),
          UnusedAccountValidityDays: S.optional(S.Number),
          InviteMessageTemplate: S.optional(__S(679, __c21, 7)),
        }),
      ).annotate({ identifier: "AdminCreateUserConfigType" });
    case 9:
      return S.suspend(() => S.Struct({ CustomAuthMode: S.optional(S.String) })).annotate({
        identifier: "AdvancedSecurityAdditionalFlowsType",
      });
    case 10:
      return S.suspend(() =>
        S.Struct({
          AdvancedSecurityMode: S.String,
          AdvancedSecurityAdditionalFlows: S.optional(__S(681, __c21, 9)),
        }),
      ).annotate({ identifier: "UserPoolAddOnsType" });
    case 11:
      return S.suspend(() =>
        S.Struct({
          EnableStatus: S.optional(S.String),
          OpenDcrEnabled: S.optional(S.Boolean),
          AuthenticatedGrantTypes: S.optional(__S(5120, __c160, 0)),
          OpenDcrGrantTypes: S.optional(__S(5120, __c160, 0)),
          AllowedScopes: S.optional(__S(5248, __c164, 0)),
        }),
      ).annotate({ identifier: "DcrConfigurationType" });
    case 12:
      return S.suspend(() => S.Struct({ Priority: S.Number, Name: S.String })).annotate({
        identifier: "RecoveryOptionType",
      });
    case 13:
      return S.Array(__S(684, __c21, 12));
    case 14:
      return S.suspend(() =>
        S.Struct({ RecoveryMechanisms: S.optional(__S(685, __c21, 13)) }),
      ).annotate({ identifier: "AccountRecoverySettingType" });
    case 15:
      return S.suspend(() =>
        S.Struct({ KeyType: S.optional(S.String), KmsKeyArn: S.optional(S.String) }),
      ).annotate({ identifier: "KeyConfigurationType" });
    case 16:
      return S.suspend(() => S.Struct({ Type: S.optional(S.String) })).annotate({
        identifier: "IssuerConfigurationType",
      });
    case 17:
      return S.suspend(() => S.Struct({ AcrValue: S.String })).annotate({
        identifier: "AcrLevelConfigType",
      });
    case 18:
      return S.Record(S.String, /*@__PURE__*/ __S(689, __c21, 17).pipe(S.optional));
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ClientName: S.String,
          GenerateSecret: S.optional(S.Boolean),
          ClientSecret: S.optional(SensitiveString),
          RefreshTokenValidity: S.optional(S.Number),
          AccessTokenValidity: S.optional(S.Number),
          IdTokenValidity: S.optional(S.Number),
          TokenValidityUnits: S.optional(__S(736, __c23, 0)),
          ReadAttributes: S.optional(__S(5248, __c164, 0)),
          WriteAttributes: S.optional(__S(5248, __c164, 0)),
          ExplicitAuthFlows: S.optional(__S(5120, __c160, 0)),
          SupportedIdentityProviders: S.optional(__S(5248, __c164, 0)),
          CallbackURLs: S.optional(__S(5248, __c164, 0)),
          LogoutURLs: S.optional(__S(5248, __c164, 0)),
          DefaultRedirectURI: S.optional(S.String),
          AllowedOAuthFlows: S.optional(__S(5120, __c160, 0)),
          AllowedOAuthScopes: S.optional(__S(5248, __c164, 0)),
          AllowedOAuthFlowsUserPoolClient: S.optional(S.Boolean),
          AnalyticsConfiguration: S.optional(__S(737, __c23, 1)),
          PreventUserExistenceErrors: S.optional(S.String),
          EnableTokenRevocation: S.optional(S.Boolean),
          EnablePropagateAdditionalUserContextData: S.optional(S.Boolean),
          AuthSessionValidity: S.optional(S.Number),
          RefreshTokenRotation: S.optional(__S(738, __c23, 2)),
          PublishSecretsInAWSSecretsManager: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateUserPoolClientRequest" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AccessToken: S.optional(S.String),
          IdToken: S.optional(S.String),
          RefreshToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "TokenValidityUnitsType" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ApplicationId: S.optional(S.String),
          ApplicationArn: S.optional(S.String),
          RoleArn: S.optional(S.String),
          ExternalId: S.optional(S.String),
          UserDataShared: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "AnalyticsConfigurationType" });
    case 2:
      return S.suspend(() =>
        S.Struct({ Feature: S.String, RetryGracePeriodSeconds: S.optional(S.Number) }),
      ).annotate({ identifier: "RefreshTokenRotationType" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.optional(S.String),
          ClientName: S.optional(S.String),
          ClientId: S.optional(SensitiveString),
          ClientSecret: S.optional(SensitiveString),
          ClientSecretArn: S.optional(S.String),
          LastModifiedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          RefreshTokenValidity: S.optional(S.Number),
          AccessTokenValidity: S.optional(S.Number),
          IdTokenValidity: S.optional(S.Number),
          TokenValidityUnits: S.optional(__S(736, __c23, 0)),
          ReadAttributes: S.optional(__S(5248, __c164, 0)),
          WriteAttributes: S.optional(__S(5248, __c164, 0)),
          ExplicitAuthFlows: S.optional(__S(5120, __c160, 0)),
          SupportedIdentityProviders: S.optional(__S(5248, __c164, 0)),
          CallbackURLs: S.optional(__S(5248, __c164, 0)),
          LogoutURLs: S.optional(__S(5248, __c164, 0)),
          DefaultRedirectURI: S.optional(S.String),
          AllowedOAuthFlows: S.optional(__S(5120, __c160, 0)),
          AllowedOAuthScopes: S.optional(__S(5248, __c164, 0)),
          AllowedOAuthFlowsUserPoolClient: S.optional(S.Boolean),
          AnalyticsConfiguration: S.optional(__S(737, __c23, 1)),
          PreventUserExistenceErrors: S.optional(S.String),
          EnableTokenRevocation: S.optional(S.Boolean),
          EnablePropagateAdditionalUserContextData: S.optional(S.Boolean),
          AuthSessionValidity: S.optional(S.Number),
          RefreshTokenRotation: S.optional(__S(738, __c23, 2)),
          ClientType: S.optional(S.String),
        }),
      ).annotate({ identifier: "UserPoolClientType" });
    case 4:
      return S.suspend(() =>
        S.Struct({ UserPoolClient: S.optional(__S(739, __c23, 3)) }).pipe(ns),
      ).annotate({ identifier: "CreateUserPoolClientResponse" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Domain: S.String,
          UserPoolId: S.String,
          ManagedLoginVersion: S.optional(S.Number),
          CustomDomainConfig: S.optional(__S(800, __c25, 0)),
          Routing: S.optional(__S(802, __c25, 2)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateUserPoolDomainRequest" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateArn: S.String, SecurityPolicy: S.optional(S.String) }),
      ).annotate({ identifier: "CustomDomainConfigType" });
    case 1:
      return S.suspend(() =>
        S.Struct({ SecondaryRegion: S.String, PrimaryRoute53HealthCheckId: S.String }),
      ).annotate({ identifier: "FailoverType" });
    case 2:
      return S.suspend(() => S.Struct({ Failover: S.optional(__S(801, __c25, 1)) })).annotate({
        identifier: "RoutingType",
      });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ManagedLoginVersion: S.optional(S.Number),
          CloudFrontDomain: S.optional(S.String),
          Routing: S.optional(__S(802, __c25, 2)),
        }).pipe(ns),
      ).annotate({ identifier: "CreateUserPoolDomainResponse" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          RegionName: S.String,
          UserPoolTags: S.optional(__S(4960, __c155, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateUserPoolReplicaRequest" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RegionName: S.optional(S.String),
          Status: S.optional(S.String),
          Role: S.optional(S.String),
          UserPoolArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "UserPoolReplicaType" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolReplica: S.optional(__S(896, __c28, 0)) }).pipe(ns),
      ).annotate({ identifier: "CreateUserPoolReplicaResponse" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, CIMDPolicyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteCIMDPolicyRequest" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GroupName: S.String, UserPoolId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteGroupRequest" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, ProviderName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteIdentityProviderRequest" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ManagedLoginBrandingId: S.String, UserPoolId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteManagedLoginBrandingRequest" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, Identifier: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteResourceServerRequest" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TermsId: S.String, UserPoolId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteTermsRequest" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccessToken: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "DeleteUserRequest" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserAttributeNames: __S(5248, __c164, 0), AccessToken: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "DeleteUserAttributesRequest" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteUserPoolRequest" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, ClientId: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteUserPoolClientRequest" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ClientId: SensitiveString,
          ClientSecretId: S.String,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteUserPoolClientSecretRequest" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Domain: S.String, UserPoolId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteUserPoolDomainRequest" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, RegionName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteUserPoolReplicaRequest" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccessToken: SensitiveString, CredentialId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "DeleteWebAuthnCredentialRequest" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, CIMDPolicyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeCIMDPolicyRequest" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, ProviderName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeIdentityProviderRequest" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ManagedLoginBrandingId: S.String,
          ReturnMergedResources: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeManagedLoginBrandingRequest" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ClientId: SensitiveString,
          ReturnMergedResources: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeManagedLoginBrandingByClientRequest" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, RestoreId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribePointInTimeRecoveryRequest" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, Identifier: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeResourceServerRequest" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, ClientId: S.optional(SensitiveString) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeRiskConfigurationRequest" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ EventAction: S.String })).annotate({
        identifier: "CompromisedCredentialsActionsType",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({ EventFilter: S.optional(__S(5120, __c160, 0)), Actions: __S(1632, __c51, 0) }),
      ).annotate({ identifier: "CompromisedCredentialsRiskConfigurationType" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          Subject: S.String,
          HtmlBody: S.optional(S.String),
          TextBody: S.optional(S.String),
        }),
      ).annotate({ identifier: "NotifyEmailType" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          From: S.optional(S.String),
          ReplyTo: S.optional(S.String),
          SourceArn: S.String,
          BlockEmail: S.optional(__S(1634, __c51, 2)),
          NoActionEmail: S.optional(__S(1634, __c51, 2)),
          MfaEmail: S.optional(__S(1634, __c51, 2)),
        }),
      ).annotate({ identifier: "NotifyConfigurationType" });
    case 4:
      return S.suspend(() => S.Struct({ Notify: S.Boolean, EventAction: S.String })).annotate({
        identifier: "AccountTakeoverActionType",
      });
    case 5:
      return S.suspend(() =>
        S.Struct({
          LowAction: S.optional(__S(1636, __c51, 4)),
          MediumAction: S.optional(__S(1636, __c51, 4)),
          HighAction: S.optional(__S(1636, __c51, 4)),
        }),
      ).annotate({ identifier: "AccountTakeoverActionsType" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          NotifyConfiguration: S.optional(__S(1635, __c51, 3)),
          Actions: __S(1637, __c51, 5),
        }),
      ).annotate({ identifier: "AccountTakeoverRiskConfigurationType" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          BlockedIPRangeList: S.optional(__S(5248, __c164, 0)),
          SkippedIPRangeList: S.optional(__S(5248, __c164, 0)),
        }),
      ).annotate({ identifier: "RiskExceptionConfigurationType" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.optional(S.String),
          ClientId: S.optional(SensitiveString),
          CompromisedCredentialsRiskConfiguration: S.optional(__S(1633, __c51, 1)),
          AccountTakeoverRiskConfiguration: S.optional(__S(1638, __c51, 6)),
          RiskExceptionConfiguration: S.optional(__S(1639, __c51, 7)),
          LastModifiedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "RiskConfigurationType" });
    case 9:
      return S.suspend(() =>
        S.Struct({ RiskConfiguration: __S(1640, __c51, 8) }).pipe(ns),
      ).annotate({ identifier: "DescribeRiskConfigurationResponse" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TermsId: S.String, UserPoolId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeTermsRequest" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ClientId: SensitiveString, UserPoolId: S.String, TermsName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeTermsByClientRequest" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, JobId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeUserImportJobRequest" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeUserPoolRequest" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, ClientId: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeUserPoolClientRequest" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Domain: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeUserPoolDomainRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.optional(S.String),
          AWSAccountId: S.optional(S.String),
          Domain: S.optional(S.String),
          S3Bucket: S.optional(S.String),
          CloudFrontDistribution: S.optional(S.String),
          Version: S.optional(S.String),
          Status: S.optional(S.String),
          CustomDomainConfig: S.optional(__S(800, __c25, 0)),
          ManagedLoginVersion: S.optional(S.Number),
          Routing: S.optional(__S(802, __c25, 2)),
        }),
      ).annotate({ identifier: "DomainDescriptionType" });
    case 2:
      return S.suspend(() =>
        S.Struct({ DomainDescription: S.optional(__S(1825, __c57, 1)) }).pipe(ns),
      ).annotate({ identifier: "DescribeUserPoolDomainResponse" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ManagedLoginBrandingId: S.String,
          ClientId: SensitiveString,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DisassociateManagedLoginBrandingRequest" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, TermsId: S.String, ClientId: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisassociateTermsRequest" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccessToken: S.optional(SensitiveString), DeviceKey: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "ForgetDeviceRequest" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientId: SensitiveString,
          SecretHash: S.optional(SensitiveString),
          UserContextData: S.optional(__S(6848, __c214, 0)),
          Username: SensitiveString,
          AnalyticsMetadata: S.optional(__S(5760, __c180, 0)),
          ClientMetadata: S.optional(__S(4960, __c155, 0)),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "ForgotPasswordRequest" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CodeDeliveryDetails: S.optional(__S(2016, __c63, 0)) }).pipe(ns),
      ).annotate({ identifier: "ForgotPasswordResponse" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Destination: S.optional(S.String),
          DeliveryMedium: S.optional(S.String),
          AttributeName: S.optional(S.String),
        }),
      ).annotate({ identifier: "CodeDeliveryDetailsType" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientId: SensitiveString,
          Secret: SensitiveString,
          Scopes: S.optional(__S(5248, __c164, 0)),
          ClientMetadata: S.optional(__S(4960, __c155, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetClientTokenRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AccessToken: S.optional(SensitiveString),
          ExpiresIn: S.optional(S.Number),
          TokenType: S.optional(S.String),
        }),
      ).annotate({ identifier: "ClientAuthenticationResultType" });
    case 2:
      return S.suspend(() =>
        S.Struct({ ClientAuthenticationResult: S.optional(__S(2049, __c64, 1)) }).pipe(ns),
      ).annotate({ identifier: "GetClientTokenResponse" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetCSVHeaderRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.optional(S.String),
          CSVHeader: S.optional(__S(5248, __c164, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "GetCSVHeaderResponse" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientId: SensitiveString,
          ClientSecret: S.optional(SensitiveString),
          SubjectToken: SensitiveString,
          SubjectTokenType: S.String,
          SubjectTokenProviderName: S.optional(S.String),
          ActorToken: S.optional(SensitiveString),
          ActorTokenType: S.optional(S.String),
          ActorTokenProviderName: S.optional(S.String),
          Scopes: S.optional(__S(5248, __c164, 0)),
          Audiences: S.optional(__S(5248, __c164, 0)),
          Resources: S.optional(__S(5248, __c164, 0)),
          RequestedTokenType: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetDerivedTokenRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          IssuedToken: SensitiveString,
          IssuedTokenType: S.String,
          TokenType: S.String,
          ExpiresIn: S.optional(S.Number),
          Scopes: S.optional(__S(5248, __c164, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "GetDerivedTokenResponse" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DeviceKey: S.String, AccessToken: S.optional(SensitiveString) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "GetDeviceRequest" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GroupName: S.String, UserPoolId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetGroupRequest" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, IdpIdentifier: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetIdentityProviderByIdentifierRequest" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetLogDeliveryConfigurationRequest" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ LogGroupArn: S.optional(S.String) })).annotate({
        identifier: "CloudWatchLogsConfigurationType",
      });
    case 1:
      return S.suspend(() => S.Struct({ BucketArn: S.optional(S.String) })).annotate({
        identifier: "S3ConfigurationType",
      });
    case 2:
      return S.suspend(() => S.Struct({ StreamArn: S.optional(S.String) })).annotate({
        identifier: "FirehoseConfigurationType",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({
          LogLevel: S.String,
          EventSource: S.String,
          CloudWatchLogsConfiguration: S.optional(__S(2272, __c71, 0)),
          S3Configuration: S.optional(__S(2273, __c71, 1)),
          FirehoseConfiguration: S.optional(__S(2274, __c71, 2)),
        }),
      ).annotate({ identifier: "LogConfigurationType" });
    case 4:
      return S.Array(__S(2275, __c71, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, LogConfigurations: __S(2276, __c71, 4) }),
      ).annotate({ identifier: "LogDeliveryConfigurationType" });
    case 6:
      return S.suspend(() =>
        S.Struct({ LogDeliveryConfiguration: S.optional(__S(2277, __c71, 5)) }).pipe(ns),
      ).annotate({ identifier: "GetLogDeliveryConfigurationResponse" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ LimitDefinition: __S(2336, __c73, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetProvisionedLimitRequest" });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ LimitClass: S.String, Attributes: __S(4960, __c155, 0) }),
      ).annotate({ identifier: "LimitDefinitionType" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          LimitDefinition: __S(2336, __c73, 0),
          ProvisionedLimitValue: S.Number,
          FreeLimitValue: S.Number,
        }),
      ).annotate({ identifier: "LimitType" });
    case 2:
      return S.suspend(() => S.Struct({ Limit: __S(2337, __c73, 1) }).pipe(ns)).annotate({
        identifier: "GetProvisionedLimitResponse",
      });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetSigningCertificateRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Certificate: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "GetSigningCertificateResponse",
      });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RefreshToken: SensitiveString,
          ClientId: SensitiveString,
          ClientSecret: S.optional(SensitiveString),
          DeviceKey: S.optional(S.String),
          ClientMetadata: S.optional(__S(4960, __c155, 0)),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "GetTokensFromRefreshTokenRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ AuthenticationResult: S.optional(__S(5697, __c178, 1)) }).pipe(ns),
      ).annotate({ identifier: "GetTokensFromRefreshTokenResponse" });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, ClientId: S.optional(SensitiveString) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetUICustomizationRequest" });
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.optional(S.String),
          ClientId: S.optional(SensitiveString),
          ImageUrl: S.optional(S.String),
          CSS: S.optional(S.String),
          CSSVersion: S.optional(S.String),
          LastModifiedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "UICustomizationType" });
    case 1:
      return S.suspend(() => S.Struct({ UICustomization: __S(2464, __c77, 0) }).pipe(ns)).annotate({
        identifier: "GetUICustomizationResponse",
      });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccessToken: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "GetUserRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Username: SensitiveString,
          UserAttributes: __S(5057, __c158, 1),
          MFAOptions: S.optional(__S(5089, __c159, 1)),
          PreferredMfaSetting: S.optional(S.String),
          UserMFASettingList: S.optional(__S(5248, __c164, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "GetUserResponse" });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AccessToken: SensitiveString,
          AttributeName: S.String,
          ClientMetadata: S.optional(__S(4960, __c155, 0)),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "GetUserAttributeVerificationCodeRequest" });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccessToken: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "GetUserAuthFactorsRequest" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, ClientId: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetUserPoolClientSessionConfigurationRequest" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ MaxValidityMinutes: S.Number })).annotate({
        identifier: "ClientSSOSessionConfigType",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.optional(S.String),
          ClientId: S.optional(SensitiveString),
          SSOSession: S.optional(__S(2624, __c82, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "GetUserPoolClientSessionConfigurationResponse" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetUserPoolMfaConfigRequest" });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SmsAuthenticationMessage: S.optional(S.String),
          SmsConfiguration: S.optional(__S(609, __c19, 1)),
        }),
      ).annotate({ identifier: "SmsMfaConfigType" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Message: S.optional(S.String), Subject: S.optional(S.String) }),
      ).annotate({ identifier: "EmailMfaConfigType" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          RelyingPartyId: S.optional(S.String),
          UserVerification: S.optional(S.String),
          FactorConfiguration: S.optional(S.String),
        }),
      ).annotate({ identifier: "WebAuthnConfigurationType" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          SmsMfaConfiguration: S.optional(__S(2688, __c84, 0)),
          SoftwareTokenMfaConfiguration: S.optional(__S(6240, __c195, 0)),
          EmailMfaConfiguration: S.optional(__S(2689, __c84, 1)),
          MfaConfiguration: S.optional(S.String),
          WebAuthnConfiguration: S.optional(__S(2690, __c84, 2)),
        }).pipe(ns),
      ).annotate({ identifier: "GetUserPoolMfaConfigResponse" });
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetUserPoolSessionConfigurationRequest" });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ MaxPerUser: S.Number })).annotate({
        identifier: "UserPoolTokenSessionConfigType",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.optional(S.String),
          UserSessionTracking: S.optional(S.String),
          TokenSession: S.optional(__S(2752, __c86, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "GetUserPoolSessionConfigurationResponse" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccessToken: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "GlobalSignOutRequest" });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AuthFlow: S.String,
          AuthParameters: S.optional(__S(5728, __c179, 0)),
          ClientMetadata: S.optional(__S(4960, __c155, 0)),
          ClientId: SensitiveString,
          AnalyticsMetadata: S.optional(__S(5760, __c180, 0)),
          UserContextData: S.optional(__S(6848, __c214, 0)),
          Session: S.optional(SensitiveString),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "InitiateAuthRequest" });
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          RestoreTimestamp: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "InitiatePointInTimeRecoveryRequest" });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListCIMDPoliciesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CIMDPolicyId: S.String,
          ClientId: S.optional(SensitiveString),
          PolicyName: S.String,
          CacheDuration: S.optional(S.Number),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastModifiedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "CIMDPolicySummaryType" });
    case 2:
      return S.Array(__S(2881, __c90, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), CIMDPolicies: __S(2882, __c90, 2) }).pipe(ns),
      ).annotate({ identifier: "ListCIMDPoliciesResponse" });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          CIMDPolicyId: S.String,
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListClientMetadataURLsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          URL: S.String,
          CachedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ExpirationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ClientMetadataURLType" });
    case 2:
      return S.Array(__S(2913, __c91, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), ClientMetadataURLs: __S(2914, __c91, 2) }).pipe(
          ns,
        ),
      ).annotate({ identifier: "ListClientMetadataURLsResponse" });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AccessToken: SensitiveString,
          Limit: S.optional(S.Number),
          PaginationToken: S.optional(S.String),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "ListDevicesRequest" });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          Limit: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListGroupsRequest" });
  }
}
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListIdentityProvidersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ProviderName: S.optional(S.String),
          ProviderType: S.optional(S.String),
          LastModifiedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ProviderDescription" });
    case 2:
      return S.Array(__S(3009, __c94, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Providers: __S(3010, __c94, 2), NextToken: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "ListIdentityProvidersResponse" });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ManagedLoginBrandingId: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListManagedLoginBrandingAssociationsRequest" });
    case 1:
      return S.Array(__S(6528, __c204, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          ManagedLoginBrandingAssociations: __S(3041, __c95, 1),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListManagedLoginBrandingAssociationsResponse" });
  }
}
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListManagedLoginBrandingsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ManagedLoginBrandingId: S.optional(S.String),
          ManagedLoginBrandingName: S.optional(S.String),
          UserPoolId: S.optional(S.String),
          UseCognitoProvidedValues: S.optional(S.Boolean),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastModifiedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ManagedLoginBrandingsDescriptionType" });
    case 2:
      return S.Array(__S(3073, __c96, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          ManagedLoginBrandings: __S(3074, __c96, 2),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListManagedLoginBrandingsResponse" });
  }
}
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListPointInTimeRecoveriesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          RestoreId: S.optional(S.String),
          RestoreStatus: S.optional(S.String),
          RestoreTimestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "RestorationDescriptionType" });
    case 2:
      return S.Array(__S(3105, __c97, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Restorations: S.optional(__S(3106, __c97, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListPointInTimeRecoveriesResponse" });
  }
}
function __c98(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListResourceServersRequest" });
    case 1:
      return S.Array(__S(322, __c10, 2));
    case 2:
      return S.suspend(() =>
        S.Struct({ ResourceServers: __S(3137, __c98, 1), NextToken: S.optional(S.String) }).pipe(
          ns,
        ),
      ).annotate({ identifier: "ListResourceServersResponse" });
  }
}
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListTagsForResourceRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Tags: S.optional(__S(4960, __c155, 0)) }).pipe(ns),
      ).annotate({ identifier: "ListTagsForResourceResponse" });
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListTermsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          TermsId: S.String,
          TermsName: S.String,
          Enforcement: S.String,
          CreationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          LastModifiedDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "TermsDescriptionType" });
    case 2:
      return S.Array(__S(3201, __c100, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Terms: __S(3202, __c100, 2), NextToken: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "ListTermsResponse" });
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          TermsId: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListTermsAssociationsRequest" });
    case 1:
      return S.Array(__S(6624, __c207, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ TermsAssociations: __S(3233, __c101, 1), NextToken: S.optional(S.String) }).pipe(
          ns,
        ),
      ).annotate({ identifier: "ListTermsAssociationsResponse" });
  }
}
function __c102(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          MaxResults: S.Number,
          PaginationToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListUserImportJobsRequest" });
    case 1:
      return S.Array(__S(480, __c15, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          UserImportJobs: S.optional(__S(3265, __c102, 1)),
          PaginationToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListUserImportJobsResponse" });
  }
}
function __c103(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          ClientType: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListUserPoolClientsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ClientId: S.optional(SensitiveString),
          UserPoolId: S.optional(S.String),
          ClientName: S.optional(S.String),
        }),
      ).annotate({ identifier: "UserPoolClientDescription" });
    case 2:
      return S.Array(__S(3297, __c103, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          UserPoolClients: S.optional(__S(3298, __c103, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListUserPoolClientsResponse" });
  }
}
function __c104(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ClientId: SensitiveString,
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListUserPoolClientSecretsRequest" });
    case 1:
      return S.Array(__S(4864, __c152, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          ClientSecrets: S.optional(__S(3329, __c104, 1)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListUserPoolClientSecretsResponse" });
  }
}
function __c105(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, NextToken: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListUserPoolReplicasRequest" });
    case 1:
      return S.Array(__S(896, __c28, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          UserPoolReplicas: S.optional(__S(3361, __c105, 1)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListUserPoolReplicasResponse" });
  }
}
function __c106(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), MaxResults: S.Number }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListUserPoolsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Id: S.optional(S.String),
          Name: S.optional(S.String),
          LambdaConfig: S.optional(__S(641, __c20, 1)),
          Status: S.optional(S.String),
          LastModifiedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ReplicaRegions: S.optional(__S(5248, __c164, 0)),
        }),
      ).annotate({ identifier: "UserPoolDescriptionType" });
    case 2:
      return S.Array(__S(3393, __c106, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          UserPools: S.optional(__S(3394, __c106, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListUserPoolsResponse" });
  }
}
function __c107(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          AttributesToGet: S.optional(__S(5248, __c164, 0)),
          Limit: S.optional(S.Number),
          PaginationToken: S.optional(S.String),
          Filter: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListUsersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Users: S.optional(__S(3456, __c108, 0)),
          PaginationToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListUsersResponse" });
  }
}
function __c108(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(5024, __c157, 0));
  }
}
function __c109(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccessToken: SensitiveString, NextToken: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "ListUserSessionsRequest" });
  }
}
function __c110(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          GroupName: S.String,
          Limit: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListUsersInGroupRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Users: S.optional(__S(3456, __c108, 0)), NextToken: S.optional(S.String) }).pipe(
          ns,
        ),
      ).annotate({ identifier: "ListUsersInGroupResponse" });
  }
}
function __c111(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AccessToken: SensitiveString,
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "ListWebAuthnCredentialsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CredentialId: S.String,
          FriendlyCredentialName: S.String,
          RelyingPartyId: S.String,
          AuthenticatorAttachment: S.optional(S.String),
          AuthenticatorTransports: __S(5248, __c164, 0),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "WebAuthnCredentialDescription" });
    case 2:
      return S.Array(__S(3553, __c111, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Credentials: __S(3554, __c111, 2), NextToken: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "ListWebAuthnCredentialsResponse" });
  }
}
function __c112(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientId: SensitiveString,
          SecretHash: S.optional(SensitiveString),
          UserContextData: S.optional(__S(6848, __c214, 0)),
          Username: SensitiveString,
          AnalyticsMetadata: S.optional(__S(5760, __c180, 0)),
          ClientMetadata: S.optional(__S(4960, __c155, 0)),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "ResendConfirmationCodeRequest" });
  }
}
function __c113(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientId: SensitiveString,
          ChallengeName: S.String,
          Session: S.optional(SensitiveString),
          ChallengeResponses: S.optional(__S(5728, __c179, 0)),
          AnalyticsMetadata: S.optional(__S(5760, __c180, 0)),
          UserContextData: S.optional(__S(6848, __c214, 0)),
          ClientMetadata: S.optional(__S(4960, __c155, 0)),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "RespondToAuthChallengeRequest" });
  }
}
function __c114(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Token: SensitiveString,
          ClientId: SensitiveString,
          ClientSecret: S.optional(SensitiveString),
          RevokeAssociatedSessions: S.optional(S.String),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "RevokeTokenRequest" });
  }
}
function __c115(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AccessToken: SensitiveString,
          SessionId: S.String,
          RevokeAssociatedSessions: S.optional(S.String),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "RevokeUserSessionRequest" });
  }
}
function __c116(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, LogConfigurations: __S(2276, __c71, 4) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "SetLogDeliveryConfigurationRequest" });
  }
}
function __c117(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ClientId: S.optional(SensitiveString),
          CompromisedCredentialsRiskConfiguration: S.optional(__S(1633, __c51, 1)),
          AccountTakeoverRiskConfiguration: S.optional(__S(1638, __c51, 6)),
          RiskExceptionConfiguration: S.optional(__S(1639, __c51, 7)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SetRiskConfigurationRequest" });
  }
}
function __c118(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ClientId: S.optional(SensitiveString),
          CSS: S.optional(S.String),
          ImageFile: S.optional(T.Blob),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SetUICustomizationRequest" });
  }
}
function __c119(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SMSMfaSettings: S.optional(__S(6272, __c196, 0)),
          SoftwareTokenMfaSettings: S.optional(__S(6272, __c196, 0)),
          EmailMfaSettings: S.optional(__S(6272, __c196, 0)),
          WebAuthnMfaSettings: S.optional(__S(6240, __c195, 0)),
          AccessToken: SensitiveString,
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "SetUserMFAPreferenceRequest" });
  }
}
function __c120(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ClientId: SensitiveString,
          SSOSession: __S(2624, __c82, 0),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SetUserPoolClientSessionConfigurationRequest" });
  }
}
function __c121(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          SmsMfaConfiguration: S.optional(__S(2688, __c84, 0)),
          SoftwareTokenMfaConfiguration: S.optional(__S(6240, __c195, 0)),
          EmailMfaConfiguration: S.optional(__S(2689, __c84, 1)),
          MfaConfiguration: S.optional(S.String),
          WebAuthnConfiguration: S.optional(__S(2690, __c84, 2)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SetUserPoolMfaConfigRequest" });
  }
}
function __c122(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          UserSessionTracking: S.String,
          TokenSession: __S(2752, __c86, 0),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SetUserPoolSessionConfigurationRequest" });
  }
}
function __c123(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccessToken: SensitiveString, MFAOptions: __S(5089, __c159, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "SetUserSettingsRequest" });
  }
}
function __c124(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientId: SensitiveString,
          SecretHash: S.optional(SensitiveString),
          Username: SensitiveString,
          Password: S.optional(SensitiveString),
          UserAttributes: S.optional(__S(5057, __c158, 1)),
          ValidationData: S.optional(__S(5057, __c158, 1)),
          AnalyticsMetadata: S.optional(__S(5760, __c180, 0)),
          UserContextData: S.optional(__S(6848, __c214, 0)),
          ClientMetadata: S.optional(__S(4960, __c155, 0)),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "SignUpRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          UserConfirmed: S.Boolean,
          CodeDeliveryDetails: S.optional(__S(2016, __c63, 0)),
          UserSub: S.String,
          Session: S.optional(SensitiveString),
        }).pipe(ns),
      ).annotate({ identifier: "SignUpResponse" });
  }
}
function __c125(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, RestoreId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StartPointInTimeRecoveryRequest" });
  }
}
function __c126(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, JobId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StartUserImportJobRequest" });
  }
}
function __c127(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccessToken: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "StartWebAuthnRegistrationRequest" });
    case 1:
      return S.suspend(() => S.Struct({ CredentialCreationOptions: S.Any }).pipe(ns)).annotate({
        identifier: "StartWebAuthnRegistrationResponse",
      });
  }
}
function __c128(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, JobId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StopUserImportJobRequest" });
  }
}
function __c129(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String, Tags: __S(4960, __c155, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagResourceRequest" });
  }
}
function __c130(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String, TagKeys: __S(5248, __c164, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagResourceRequest" });
  }
}
function __c131(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          Username: SensitiveString,
          EventId: S.String,
          FeedbackToken: SensitiveString,
          FeedbackValue: S.String,
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "UpdateAuthEventFeedbackRequest" });
  }
}
function __c132(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          CIMDPolicyId: S.String,
          ClientId: SensitiveString,
          PolicyName: S.optional(S.String),
          CacheDuration: S.optional(S.Number),
          URLPatterns: __S(5248, __c164, 0),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateCIMDPolicyRequest" });
  }
}
function __c133(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          CIMDPolicyId: S.String,
          URL: S.String,
          Action: S.String,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateClientMetadataURLStateRequest" });
  }
}
function __c134(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AccessToken: SensitiveString,
          DeviceKey: S.String,
          DeviceRememberedStatus: S.optional(S.String),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "UpdateDeviceStatusRequest" });
  }
}
function __c135(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GroupName: S.String,
          UserPoolId: S.String,
          Description: S.optional(S.String),
          RoleArn: S.optional(S.String),
          Precedence: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateGroupRequest" });
  }
}
function __c136(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ProviderName: S.String,
          ProviderDetails: S.optional(__S(4960, __c155, 0)),
          AttributeMapping: S.optional(__S(4960, __c155, 0)),
          IdpIdentifiers: S.optional(__S(5248, __c164, 0)),
          AcrMapping: S.optional(__S(4960, __c155, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateIdentityProviderRequest" });
  }
}
function __c137(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.optional(S.String),
          ManagedLoginBrandingId: S.optional(S.String),
          ManagedLoginBrandingName: S.optional(S.String),
          UseCognitoProvidedValues: S.optional(S.Boolean),
          Settings: S.optional(S.Any),
          Assets: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateManagedLoginBrandingRequest" });
  }
}
function __c138(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ LimitDefinition: __S(2336, __c73, 0), RequestedLimitValue: S.Number }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateProvisionedLimitRequest" });
  }
}
function __c139(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          Identifier: S.String,
          Name: S.String,
          Scopes: S.optional(__S(321, __c10, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateResourceServerRequest" });
  }
}
function __c140(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TermsId: S.String,
          UserPoolId: S.String,
          TermsName: S.optional(S.String),
          TermsSource: S.optional(S.String),
          Enforcement: S.optional(S.String),
          Links: S.optional(__S(4960, __c155, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateTermsRequest" });
  }
}
function __c141(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserAttributes: __S(5057, __c158, 1),
          AccessToken: SensitiveString,
          ClientMetadata: S.optional(__S(4960, __c155, 0)),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "UpdateUserAttributesRequest" });
    case 1:
      return S.Array(__S(2016, __c63, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ CodeDeliveryDetailsList: S.optional(__S(4513, __c141, 1)) }).pipe(ns),
      ).annotate({ identifier: "UpdateUserAttributesResponse" });
  }
}
function __c142(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          Policies: S.optional(__S(674, __c21, 2)),
          DeletionProtection: S.optional(S.String),
          LambdaConfig: S.optional(__S(641, __c20, 1)),
          AutoVerifiedAttributes: S.optional(__S(5120, __c160, 0)),
          SmsVerificationMessage: S.optional(S.String),
          EmailVerificationMessage: S.optional(S.String),
          EmailVerificationSubject: S.optional(S.String),
          VerificationMessageTemplate: S.optional(__S(675, __c21, 3)),
          SmsAuthenticationMessage: S.optional(S.String),
          UserAttributeUpdateSettings: S.optional(__S(676, __c21, 4)),
          MfaConfiguration: S.optional(S.String),
          DeviceConfiguration: S.optional(__S(677, __c21, 5)),
          EmailConfiguration: S.optional(__S(678, __c21, 6)),
          SmsConfiguration: S.optional(__S(609, __c19, 1)),
          UserPoolTags: S.optional(__S(4960, __c155, 0)),
          AdminCreateUserConfig: S.optional(__S(680, __c21, 8)),
          UserPoolAddOns: S.optional(__S(682, __c21, 10)),
          DcrConfiguration: S.optional(__S(683, __c21, 11)),
          AccountRecoverySetting: S.optional(__S(686, __c21, 14)),
          PoolName: S.optional(S.String),
          UserPoolTier: S.optional(S.String),
          KeyConfiguration: S.optional(__S(687, __c21, 15)),
          IssuerConfiguration: S.optional(__S(688, __c21, 16)),
          AcrConfiguration: S.optional(__S(690, __c21, 18)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateUserPoolRequest" });
  }
}
function __c143(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ClientId: SensitiveString,
          ClientName: S.optional(S.String),
          RefreshTokenValidity: S.optional(S.Number),
          AccessTokenValidity: S.optional(S.Number),
          IdTokenValidity: S.optional(S.Number),
          TokenValidityUnits: S.optional(__S(736, __c23, 0)),
          ReadAttributes: S.optional(__S(5248, __c164, 0)),
          WriteAttributes: S.optional(__S(5248, __c164, 0)),
          ExplicitAuthFlows: S.optional(__S(5120, __c160, 0)),
          SupportedIdentityProviders: S.optional(__S(5248, __c164, 0)),
          CallbackURLs: S.optional(__S(5248, __c164, 0)),
          LogoutURLs: S.optional(__S(5248, __c164, 0)),
          DefaultRedirectURI: S.optional(S.String),
          AllowedOAuthFlows: S.optional(__S(5120, __c160, 0)),
          AllowedOAuthScopes: S.optional(__S(5248, __c164, 0)),
          AllowedOAuthFlowsUserPoolClient: S.optional(S.Boolean),
          AnalyticsConfiguration: S.optional(__S(737, __c23, 1)),
          PreventUserExistenceErrors: S.optional(S.String),
          EnableTokenRevocation: S.optional(S.Boolean),
          EnablePropagateAdditionalUserContextData: S.optional(S.Boolean),
          AuthSessionValidity: S.optional(S.Number),
          RefreshTokenRotation: S.optional(__S(738, __c23, 2)),
          PublishSecretsInAWSSecretsManager: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateUserPoolClientRequest" });
  }
}
function __c144(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Domain: S.String,
          UserPoolId: S.String,
          ManagedLoginVersion: S.optional(S.Number),
          CustomDomainConfig: S.optional(__S(800, __c25, 0)),
          Routing: S.optional(__S(802, __c25, 2)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateUserPoolDomainRequest" });
  }
}
function __c145(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, RegionName: S.String, Status: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateUserPoolReplicaRequest" });
  }
}
function __c146(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AccessToken: S.optional(SensitiveString),
          Session: S.optional(SensitiveString),
          UserCode: SensitiveString,
          FriendlyDeviceName: S.optional(S.String),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "VerifySoftwareTokenRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Status: S.optional(S.String), Session: S.optional(SensitiveString) }).pipe(ns),
      ).annotate({ identifier: "VerifySoftwareTokenResponse" });
  }
}
function __c147(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccessToken: SensitiveString, AttributeName: S.String, Code: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "VerifyUserAttributeRequest" });
  }
}
function __c148(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, CustomAttributes: __S(4771, __c149, 3) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AddCustomAttributesRequest" });
  }
}
function __c149(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ MinValue: S.optional(S.String), MaxValue: S.optional(S.String) }),
      ).annotate({ identifier: "NumberAttributeConstraintsType" });
    case 1:
      return S.suspend(() =>
        S.Struct({ MinLength: S.optional(S.String), MaxLength: S.optional(S.String) }),
      ).annotate({ identifier: "StringAttributeConstraintsType" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          AttributeDataType: S.optional(S.String),
          DeveloperOnlyAttribute: S.optional(S.Boolean),
          Mutable: S.optional(S.Boolean),
          Required: S.optional(S.Boolean),
          NumberAttributeConstraints: S.optional(__S(4768, __c149, 0)),
          StringAttributeConstraints: S.optional(__S(4769, __c149, 1)),
        }),
      ).annotate({ identifier: "SchemaAttributeType" });
    case 3:
      return S.Array(__S(4770, __c149, 2));
  }
}
function __c150(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "AddCustomAttributesResponse",
      });
  }
}
function __c151(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ClientId: SensitiveString,
          ClientSecret: S.optional(SensitiveString),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AddUserPoolClientSecretRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ClientSecretDescriptor: S.optional(__S(4864, __c152, 0)) }).pipe(ns),
      ).annotate({ identifier: "AddUserPoolClientSecretResponse" });
  }
}
function __c152(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientSecretId: S.optional(S.String),
          ClientSecretValue: S.optional(SensitiveString),
          ClientSecretCreateDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ClientSecretDescriptorType" });
  }
}
function __c153(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, Username: SensitiveString, GroupName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AdminAddUserToGroupRequest" });
  }
}
function __c154(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          Username: SensitiveString,
          ClientMetadata: S.optional(__S(4960, __c155, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AdminConfirmSignUpRequest" });
  }
}
function __c155(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c156(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          Username: SensitiveString,
          UserAttributes: S.optional(__S(5057, __c158, 1)),
          ValidationData: S.optional(__S(5057, __c158, 1)),
          TemporaryPassword: S.optional(SensitiveString),
          ForceAliasCreation: S.optional(S.Boolean),
          MessageAction: S.optional(S.String),
          DesiredDeliveryMediums: S.optional(__S(5120, __c160, 0)),
          ClientMetadata: S.optional(__S(4960, __c155, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AdminCreateUserRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ User: S.optional(__S(5024, __c157, 0)) }).pipe(ns),
      ).annotate({ identifier: "AdminCreateUserResponse" });
  }
}
function __c157(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Username: S.optional(SensitiveString),
          Attributes: S.optional(__S(5057, __c158, 1)),
          UserCreateDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UserLastModifiedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Enabled: S.optional(S.Boolean),
          UserStatus: S.optional(S.String),
          MFAOptions: S.optional(__S(5089, __c159, 1)),
        }),
      ).annotate({ identifier: "UserType" });
  }
}
function __c158(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.String, Value: S.optional(SensitiveString) }),
      ).annotate({ identifier: "AttributeType" });
    case 1:
      return S.Array(__S(5056, __c158, 0));
  }
}
function __c159(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DeliveryMedium: S.optional(S.String), AttributeName: S.optional(S.String) }),
      ).annotate({ identifier: "MFAOptionType" });
    case 1:
      return S.Array(__S(5088, __c159, 0));
  }
}
function __c160(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c161(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, Username: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AdminDeleteSoftwareTokenRequest" });
  }
}
function __c162(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, Username: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AdminDeleteUserRequest" });
  }
}
function __c163(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          Username: SensitiveString,
          UserAttributeNames: __S(5248, __c164, 0),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AdminDeleteUserAttributesRequest" });
  }
}
function __c164(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c165(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, User: __S(5312, __c166, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AdminDisableProviderForUserRequest" });
  }
}
function __c166(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ProviderName: S.optional(S.String),
          ProviderAttributeName: S.optional(S.String),
          ProviderAttributeValue: S.optional(S.String),
        }),
      ).annotate({ identifier: "ProviderUserIdentifierType" });
  }
}
function __c167(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, Username: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AdminDisableUserRequest" });
  }
}
function __c168(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, Username: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AdminEnableUserRequest" });
  }
}
function __c169(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, Username: SensitiveString, DeviceKey: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AdminForgetDeviceRequest" });
  }
}
function __c170(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DeviceKey: S.String, UserPoolId: S.String, Username: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AdminGetDeviceRequest" });
  }
}
function __c171(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Device: __S(5504, __c172, 0) }).pipe(ns)).annotate({
        identifier: "AdminGetDeviceResponse",
      });
  }
}
function __c172(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DeviceKey: S.optional(S.String),
          DeviceAttributes: S.optional(__S(5057, __c158, 1)),
          DeviceCreateDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          DeviceLastModifiedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          DeviceLastAuthenticatedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "DeviceType" });
  }
}
function __c173(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, Username: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AdminGetUserRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Username: SensitiveString,
          UserAttributes: S.optional(__S(5057, __c158, 1)),
          UserCreateDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UserLastModifiedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Enabled: S.optional(S.Boolean),
          UserStatus: S.optional(S.String),
          MFAOptions: S.optional(__S(5089, __c159, 1)),
          PreferredMfaSetting: S.optional(S.String),
          UserMFASettingList: S.optional(__S(5248, __c164, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "AdminGetUserResponse" });
  }
}
function __c174(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, Username: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AdminGetUserAuthFactorsRequest" });
  }
}
function __c175(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Username: SensitiveString,
          PreferredMfaSetting: S.optional(S.String),
          UserMFASettingList: S.optional(__S(5248, __c164, 0)),
          ConfiguredUserAuthFactors: S.optional(__S(5120, __c160, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "AdminGetUserAuthFactorsResponse" });
  }
}
function __c176(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ClientId: SensitiveString,
          AuthFlow: S.String,
          AuthParameters: S.optional(__S(5728, __c179, 0)),
          ClientMetadata: S.optional(__S(4960, __c155, 0)),
          AnalyticsMetadata: S.optional(__S(5760, __c180, 0)),
          ContextData: S.optional(__S(5666, __c177, 2)),
          Session: S.optional(SensitiveString),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AdminInitiateAuthRequest" });
  }
}
function __c177(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ headerName: S.optional(S.String), headerValue: S.optional(S.String) }),
      ).annotate({ identifier: "HttpHeader" });
    case 1:
      return S.Array(__S(5664, __c177, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          IpAddress: S.String,
          ServerName: S.String,
          ServerPath: S.String,
          HttpHeaders: __S(5665, __c177, 1),
          EncodedData: S.optional(S.String),
        }),
      ).annotate({ identifier: "ContextDataType" });
  }
}
function __c178(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DeviceKey: S.optional(S.String), DeviceGroupKey: S.optional(S.String) }),
      ).annotate({ identifier: "NewDeviceMetadataType" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AccessToken: S.optional(SensitiveString),
          ExpiresIn: S.optional(S.Number),
          TokenType: S.optional(S.String),
          RefreshToken: S.optional(SensitiveString),
          IdToken: S.optional(SensitiveString),
          NewDeviceMetadata: S.optional(__S(5696, __c178, 0)),
        }),
      ).annotate({ identifier: "AuthenticationResultType" });
  }
}
function __c179(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ SensitiveString.pipe(S.optional));
    case 1:
      return S.suspend(() =>
        S.Struct({
          ChallengeName: S.optional(S.String),
          Session: S.optional(SensitiveString),
          ChallengeParameters: S.optional(__S(4960, __c155, 0)),
          AuthenticationResult: S.optional(__S(5697, __c178, 1)),
          AvailableChallenges: S.optional(__S(5120, __c160, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "AdminInitiateAuthResponse" });
  }
}
function __c180(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ AnalyticsEndpointId: S.optional(S.String) })).annotate({
        identifier: "AnalyticsMetadataType",
      });
  }
}
function __c181(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          DestinationUser: __S(5312, __c166, 0),
          SourceUser: __S(5312, __c166, 0),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AdminLinkProviderForUserRequest" });
  }
}
function __c182(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          Username: SensitiveString,
          Limit: S.optional(S.Number),
          PaginationToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AdminListDevicesRequest" });
  }
}
function __c183(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(5504, __c172, 0));
    case 1:
      return S.suspend(() =>
        S.Struct({
          Devices: S.optional(__S(5856, __c183, 0)),
          PaginationToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "AdminListDevicesResponse" });
  }
}
function __c184(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Username: SensitiveString,
          UserPoolId: S.String,
          Limit: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AdminListGroupsForUserRequest" });
  }
}
function __c185(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GroupName: S.optional(S.String),
          UserPoolId: S.optional(S.String),
          Description: S.optional(S.String),
          RoleArn: S.optional(S.String),
          Precedence: S.optional(S.Number),
          LastModifiedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GroupType" });
  }
}
function __c186(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(5920, __c185, 0));
    case 1:
      return S.suspend(() =>
        S.Struct({
          Groups: S.optional(__S(5952, __c186, 0)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "AdminListGroupsForUserResponse" });
  }
}
function __c187(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          Username: SensitiveString,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AdminListUserAuthEventsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          RiskDecision: S.optional(S.String),
          RiskLevel: S.optional(S.String),
          CompromisedCredentialsDetected: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "EventRiskType" });
    case 2:
      return S.suspend(() =>
        S.Struct({ ChallengeName: S.optional(S.String), ChallengeResponse: S.optional(S.String) }),
      ).annotate({ identifier: "ChallengeResponseType" });
    case 3:
      return S.Array(__S(5986, __c187, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          IpAddress: S.optional(S.String),
          DeviceName: S.optional(S.String),
          Timezone: S.optional(S.String),
          City: S.optional(S.String),
          Country: S.optional(S.String),
        }),
      ).annotate({ identifier: "EventContextDataType" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          FeedbackValue: S.String,
          Provider: S.String,
          FeedbackDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "EventFeedbackType" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          EventId: S.optional(S.String),
          EventType: S.optional(S.String),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          EventResponse: S.optional(S.String),
          EventRisk: S.optional(__S(5985, __c187, 1)),
          ChallengeResponses: S.optional(__S(5987, __c187, 3)),
          EventContextData: S.optional(__S(5988, __c187, 4)),
          EventFeedback: S.optional(__S(5989, __c187, 5)),
        }),
      ).annotate({ identifier: "AuthEventType" });
    case 7:
      return S.Array(__S(5990, __c187, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          AuthEvents: S.optional(__S(5991, __c187, 7)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "AdminListUserAuthEventsResponse" });
  }
}
function __c188(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          Username: SensitiveString,
          NextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AdminListUserSessionsRequest" });
  }
}
function __c189(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ City: S.optional(S.String), Country: S.optional(S.String) }),
      ).annotate({ identifier: "SessionLocationType" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SessionId: S.optional(S.String),
          SessionType: S.optional(S.String),
          ClientId: S.optional(SensitiveString),
          CreateDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastActiveDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          DeviceType: S.optional(S.String),
          LastIPAddress: S.optional(SensitiveString),
          LastLocation: S.optional(__S(6048, __c189, 0)),
          OriginSessionId: S.optional(S.String),
          IsCurrentSession: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "SessionDescriptionType" });
    case 2:
      return S.Array(__S(6049, __c189, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Sessions: S.optional(__S(6050, __c189, 2)),
          NextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "AdminListUserSessionsResponse" });
  }
}
function __c190(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, Username: SensitiveString, GroupName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AdminRemoveUserFromGroupRequest" });
  }
}
function __c191(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          Username: SensitiveString,
          ClientMetadata: S.optional(__S(4960, __c155, 0)),
          MessageAction: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AdminResetUserPasswordRequest" });
  }
}
function __c192(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ClientId: SensitiveString,
          ChallengeName: S.String,
          ChallengeResponses: S.optional(__S(5728, __c179, 0)),
          Session: S.optional(SensitiveString),
          AnalyticsMetadata: S.optional(__S(5760, __c180, 0)),
          ContextData: S.optional(__S(5666, __c177, 2)),
          ClientMetadata: S.optional(__S(4960, __c155, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AdminRespondToAuthChallengeRequest" });
  }
}
function __c193(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          Username: SensitiveString,
          SessionId: S.String,
          RevokeAssociatedSessions: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AdminRevokeUserSessionRequest" });
  }
}
function __c194(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SMSMfaSettings: S.optional(__S(6272, __c196, 0)),
          SoftwareTokenMfaSettings: S.optional(__S(6272, __c196, 0)),
          EmailMfaSettings: S.optional(__S(6272, __c196, 0)),
          WebAuthnMfaSettings: S.optional(__S(6240, __c195, 0)),
          Username: SensitiveString,
          UserPoolId: S.String,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AdminSetUserMFAPreferenceRequest" });
  }
}
function __c195(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Enabled: S.optional(S.Boolean) })).annotate({
        identifier: "WebAuthnMfaSettingsType",
      });
  }
}
function __c196(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Enabled: S.optional(S.Boolean), PreferredMfa: S.optional(S.Boolean) }),
      ).annotate({ identifier: "SMSMfaSettingsType" });
  }
}
function __c197(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          Username: SensitiveString,
          Password: SensitiveString,
          Permanent: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AdminSetUserPasswordRequest" });
  }
}
function __c198(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          Username: SensitiveString,
          MFAOptions: __S(5089, __c159, 1),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AdminSetUserSettingsRequest" });
  }
}
function __c199(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          Username: SensitiveString,
          EventId: S.String,
          FeedbackValue: S.String,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AdminUpdateAuthEventFeedbackRequest" });
  }
}
function __c200(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          Username: SensitiveString,
          DeviceKey: S.String,
          DeviceRememberedStatus: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AdminUpdateDeviceStatusRequest" });
  }
}
function __c201(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          Username: SensitiveString,
          UserAttributes: __S(5057, __c158, 1),
          ClientMetadata: S.optional(__S(4960, __c155, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AdminUpdateUserAttributesRequest" });
  }
}
function __c202(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, Username: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AdminUserGlobalSignOutRequest" });
  }
}
function __c203(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ManagedLoginBrandingId: S.String,
          ClientId: SensitiveString,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AssociateManagedLoginBrandingRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ManagedLoginBrandingAssociation: __S(6528, __c204, 0) }).pipe(ns),
      ).annotate({ identifier: "AssociateManagedLoginBrandingResponse" });
  }
}
function __c204(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          ManagedLoginBrandingId: S.String,
          ClientId: SensitiveString,
          CreationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "ManagedLoginBrandingAssociationType" });
  }
}
function __c205(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AccessToken: S.optional(SensitiveString),
          Session: S.optional(SensitiveString),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "AssociateSoftwareTokenRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SecretCode: S.optional(SensitiveString),
          Session: S.optional(SensitiveString),
        }).pipe(ns),
      ).annotate({ identifier: "AssociateSoftwareTokenResponse" });
  }
}
function __c206(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, TermsId: S.String, ClientId: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AssociateTermsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ TermsAssociation: __S(6624, __c207, 0) }).pipe(ns),
      ).annotate({ identifier: "AssociateTermsResponse" });
  }
}
function __c207(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserPoolId: S.String,
          TermsId: S.String,
          ClientId: SensitiveString,
          CreationDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "TermsAssociationType" });
  }
}
function __c208(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserPoolId: S.String, RestoreId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CancelPointInTimeRecoveryRequest" });
  }
}
function __c209(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Entity: S.optional(S.String),
          CreateCount: S.optional(S.Number),
          UpdateCount: S.optional(S.Number),
          DeleteCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "RestorePreviewType" });
    case 1:
      return S.Array(__S(6688, __c209, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          RestoreId: S.optional(S.String),
          RestoreStatus: S.optional(S.String),
          RestoreTimestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          TriggerTimestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          RestorePreview: S.optional(__S(6689, __c209, 1)),
        }),
      ).annotate({ identifier: "RestorationType" });
    case 3:
      return S.suspend(() =>
        S.Struct({ Restoration: S.optional(__S(6690, __c209, 2)) }).pipe(ns),
      ).annotate({ identifier: "CancelPointInTimeRecoveryResponse" });
  }
}
function __c210(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PreviousPassword: S.optional(SensitiveString),
          ProposedPassword: SensitiveString,
          AccessToken: SensitiveString,
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "ChangePasswordRequest" });
  }
}
function __c211(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccessToken: SensitiveString, Credential: S.Any }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "CompleteWebAuthnRegistrationRequest" });
  }
}
function __c212(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PasswordVerifier: S.optional(SensitiveString), Salt: S.optional(S.String) }),
      ).annotate({ identifier: "DeviceSecretVerifierConfigType" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AccessToken: SensitiveString,
          DeviceKey: S.String,
          DeviceSecretVerifierConfig: S.optional(__S(6784, __c212, 0)),
          DeviceName: S.optional(S.String),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "ConfirmDeviceRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({ UserConfirmationNecessary: S.optional(S.Boolean) }).pipe(ns),
      ).annotate({ identifier: "ConfirmDeviceResponse" });
  }
}
function __c213(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ClientId: SensitiveString,
          SecretHash: S.optional(SensitiveString),
          Username: SensitiveString,
          ConfirmationCode: SensitiveString,
          Password: SensitiveString,
          AnalyticsMetadata: S.optional(__S(5760, __c180, 0)),
          UserContextData: S.optional(__S(6848, __c214, 0)),
          ClientMetadata: S.optional(__S(4960, __c155, 0)),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "ConfirmForgotPasswordRequest" });
  }
}
function __c214(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          IpAddress: S.optional(SensitiveString),
          EncodedData: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "UserContextDataType" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
