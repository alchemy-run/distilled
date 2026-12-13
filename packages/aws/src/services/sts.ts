import * as API from "@distilled.cloud/core/api";
import * as S from "@distilled.cloud/core/schema-lite";
import * as __L from "@distilled.cloud/core/schema-lite";
import * as TxXray from "@distilled.cloud/core/telemetry-xray";
import type * as HttpClient from "effect/http/HttpClient";
import type * as redacted from "effect/Redacted";
import * as C from "../category.ts";
import type { Credentials as Creds } from "../credentials.ts";
import type { CommonErrors } from "../errors.ts";
import { AwsServiceErrors } from "../errors.ts";
import { AwsProtocol } from "../protocol.ts";
import type { RegionInput } from "../region.ts";
import { Retry } from "../retry.ts";
import { SensitiveString } from "../sensitive.ts";
import * as T from "../traits.ts";
// Schema table, filled on first reach (see __S at the end).
const __s: any[] = [];
const ns = /*@__PURE__*/ T.XmlNamespace("https://sts.amazonaws.com/doc/2011-06-15/");
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "STS",
  serviceShapeName: "AWSSecurityTokenServiceV20110615",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "sts" });
const ver = /*@__PURE__*/ T.ServiceVersion("2011-06-15");
const proto = /*@__PURE__*/ T.AwsProtocolsAwsQuery();
const rules = /*@__PURE__*/ T.EndpointResolver(
  (p, _) => {
    const {
      Region,
      UseDualStack = false,
      UseFIPS = false,
      Endpoint,
      UseGlobalEndpoint = false,
    } = p;
    const e = (u: unknown, p = {}, h = {}): T.EndpointResolverResult => ({
      type: "endpoint" as const,
      endpoint: { url: u as string, properties: p, headers: h },
    });
    const err = (m: unknown): T.EndpointResolverResult => ({
      type: "error" as const,
      message: m as string,
    });
    const _p0 = () => ({
      authSchemes: [{ name: "sigv4", signingName: "sts", signingRegion: "us-east-1" }],
    });
    {
      const PartitionResult = _.partition(Region);
      if (
        UseGlobalEndpoint === true &&
        !(Endpoint != null) &&
        Region != null &&
        PartitionResult != null &&
        PartitionResult !== false &&
        UseFIPS === false &&
        UseDualStack === false
      ) {
        if (Region === "ap-northeast-1") {
          return e("https://sts.amazonaws.com", _p0(), {});
        }
        if (Region === "ap-south-1") {
          return e("https://sts.amazonaws.com", _p0(), {});
        }
        if (Region === "ap-southeast-1") {
          return e("https://sts.amazonaws.com", _p0(), {});
        }
        if (Region === "ap-southeast-2") {
          return e("https://sts.amazonaws.com", _p0(), {});
        }
        if (Region === "aws-global") {
          return e("https://sts.amazonaws.com", _p0(), {});
        }
        if (Region === "ca-central-1") {
          return e("https://sts.amazonaws.com", _p0(), {});
        }
        if (Region === "eu-central-1") {
          return e("https://sts.amazonaws.com", _p0(), {});
        }
        if (Region === "eu-north-1") {
          return e("https://sts.amazonaws.com", _p0(), {});
        }
        if (Region === "eu-west-1") {
          return e("https://sts.amazonaws.com", _p0(), {});
        }
        if (Region === "eu-west-2") {
          return e("https://sts.amazonaws.com", _p0(), {});
        }
        if (Region === "eu-west-3") {
          return e("https://sts.amazonaws.com", _p0(), {});
        }
        if (Region === "sa-east-1") {
          return e("https://sts.amazonaws.com", _p0(), {});
        }
        if (Region === "us-east-1") {
          return e("https://sts.amazonaws.com", _p0(), {});
        }
        if (Region === "us-east-2") {
          return e("https://sts.amazonaws.com", _p0(), {});
        }
        if (Region === "us-west-1") {
          return e("https://sts.amazonaws.com", _p0(), {});
        }
        if (Region === "us-west-2") {
          return e("https://sts.amazonaws.com", _p0(), {});
        }
        return e(
          `https://sts.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
          { authSchemes: [{ name: "sigv4", signingName: "sts", signingRegion: `${Region}` }] },
          {},
        );
      }
    }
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
                `https://sts-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
              );
            }
            return err(
              "FIPS and DualStack are enabled, but this partition does not support one or both",
            );
          }
          if (UseFIPS === true) {
            if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
              if (_.getAttr(PartitionResult, "name") === "aws-us-gov") {
                return e(`https://sts.${Region}.amazonaws.com`);
              }
              return e(`https://sts-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
            }
            return err("FIPS is enabled but this partition does not support FIPS");
          }
          if (UseDualStack === true) {
            if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
              return e(`https://sts.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`);
            }
            return err("DualStack is enabled but this partition does not support DualStack");
          }
          if (Region === "aws-global") {
            return e("https://sts.amazonaws.com", _p0(), {});
          }
          return e(`https://sts.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://sts.{R}.{D}","properties":{},"headers":{}}',
  ["aws-global"],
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
  prefix: "STS",
  service: "STS",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class ExpiredTokenException
  extends /*@__PURE__*/ S.TaggedError<ExpiredTokenException>()(
    "ExpiredTokenException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ExpiredTokenException", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class ExpiredTradeInTokenException
  extends /*@__PURE__*/ S.TaggedError<ExpiredTradeInTokenException>()(
    "ExpiredTradeInTokenException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "ExpiredTradeInTokenException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class IDPCommunicationErrorException
  extends /*@__PURE__*/ S.TaggedError<IDPCommunicationErrorException>()(
    "IDPCommunicationErrorException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "IDPCommunicationError", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class IDPRejectedClaimException
  extends /*@__PURE__*/ S.TaggedError<IDPRejectedClaimException>()(
    "IDPRejectedClaimException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "IDPRejectedClaim", httpResponseCode: 403 }),
      /*@__PURE__*/ T.HttpError(403),
    ),
  ).pipe(C.withAuthError) {}
export class InsufficientSessionLifetimeException
  extends /*@__PURE__*/ S.TaggedError<InsufficientSessionLifetimeException>()(
    "InsufficientSessionLifetimeException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InsufficientSessionLifetime", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidAttestationDocumentException
  extends /*@__PURE__*/ S.TaggedError<InvalidAttestationDocumentException>()(
    "InvalidAttestationDocumentException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.XmlName("Message")).pipe(
        /*@__PURE__*/ T.ErrorMessage(),
      ),
      reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({
        identifier: "InvalidAttestationDocumentReason",
      }),
    },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidAttestationDocument", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidAuthorizationMessageException
  extends /*@__PURE__*/ S.TaggedError<InvalidAuthorizationMessageException>()(
    "InvalidAuthorizationMessageException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidAuthorizationMessageException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidContextAssertionException
  extends /*@__PURE__*/ S.TaggedError<InvalidContextAssertionException>()(
    "InvalidContextAssertionException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidContextAssertion", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidIdentityTokenException
  extends /*@__PURE__*/ S.TaggedError<InvalidIdentityTokenException>()(
    "InvalidIdentityTokenException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidIdentityToken", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidSubjectCredentialsException
  extends /*@__PURE__*/ S.TaggedError<InvalidSubjectCredentialsException>()(
    "InvalidSubjectCredentialsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidSubjectCredentials", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidWorkloadIdentityConfigurationException
  extends /*@__PURE__*/ S.TaggedError<InvalidWorkloadIdentityConfigurationException>()(
    "InvalidWorkloadIdentityConfigurationException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.XmlName("Message")).pipe(
        /*@__PURE__*/ T.ErrorMessage(),
      ),
      reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({
        identifier: "InvalidWorkloadIdentityConfigurationReason",
      }),
    },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidWorkloadIdentityConfiguration",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class JWTPayloadSizeExceededException
  extends /*@__PURE__*/ S.TaggedError<JWTPayloadSizeExceededException>()(
    "JWTPayloadSizeExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "JWTPayloadSizeExceededException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class MalformedCertificateSigningRequestException
  extends /*@__PURE__*/ S.TaggedError<MalformedCertificateSigningRequestException>()(
    "MalformedCertificateSigningRequestException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "MalformedCertificateSigningRequestException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class MalformedPolicyDocumentException
  extends /*@__PURE__*/ S.TaggedError<MalformedPolicyDocumentException>()(
    "MalformedPolicyDocumentException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "MalformedPolicyDocument", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class OutboundWebIdentityFederationDisabledException
  extends /*@__PURE__*/ S.TaggedError<OutboundWebIdentityFederationDisabledException>()(
    "OutboundWebIdentityFederationDisabledException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "OutboundWebIdentityFederationDisabledException",
        httpResponseCode: 403,
      }),
      /*@__PURE__*/ T.HttpError(403),
    ),
  ).pipe(C.withAuthError) {}
export class PackedPolicyTooLargeException
  extends /*@__PURE__*/ S.TaggedError<PackedPolicyTooLargeException>()(
    "PackedPolicyTooLargeException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "PackedPolicyTooLarge", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class RegionalSignerUnavailableException
  extends /*@__PURE__*/ S.TaggedError<RegionalSignerUnavailableException>()(
    "RegionalSignerUnavailableException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "RegionalSignerUnavailableException",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class RegionDisabledException
  extends /*@__PURE__*/ S.TaggedError<RegionDisabledException>()(
    "RegionDisabledException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "RegionDisabledException", httpResponseCode: 403 }),
      /*@__PURE__*/ T.HttpError(403),
    ),
  ).pipe(C.withAuthError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    {
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      ResourceId: /*@__PURE__*/ S.optional(S.String),
      ResourceType: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ResourceNotFoundException", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class SessionDurationEscalationException
  extends /*@__PURE__*/ S.TaggedError<SessionDurationEscalationException>()(
    "SessionDurationEscalationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "SessionDurationEscalationException",
        httpResponseCode: 403,
      }),
      /*@__PURE__*/ T.HttpError(403),
    ),
  ).pipe(C.withAuthError) {}
export class SignerNotConfiguredException
  extends /*@__PURE__*/ S.TaggedError<SignerNotConfiguredException>()(
    "SignerNotConfiguredException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "SignerNotConfiguredException",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export type ArnType = string;
export type RoleSessionNameType = string;
export interface PolicyDescriptorType {
  arn?: string | undefined;
}
export type PolicyDescriptorListType = PolicyDescriptorType[];
export type UnrestrictedSessionPolicyDocumentType = string;
export type RoleDurationSecondsType = number;
export type TagKeyType = string;
export type TagValueType = string;
export interface Tag {
  Key: string;
  Value: string;
}
export type TagListType = Tag[];
export type TagKeyListType = string[];
export type ExternalIdType = string;
export type SerialNumberType = string;
export type TokenCodeType = string;
export type SourceIdentityType = string;
export type ContextAssertionType = string;
export interface ProvidedContext {
  ProviderArn?: string | undefined;
  ContextAssertion?: string | undefined;
}
export type ProvidedContextsListType = ProvidedContext[];
export type MinimumSessionTokenSizeType = number;
export interface AssumeRoleRequest {
  RoleArn: string;
  RoleSessionName: string;
  PolicyArns?: PolicyDescriptorType[] | undefined;
  Policy?: string | undefined;
  DurationSeconds?: number | undefined;
  Tags?: Tag[] | undefined;
  TransitiveTagKeys?: string[] | undefined;
  ExternalId?: string | undefined;
  SerialNumber?: string | undefined;
  TokenCode?: string | undefined;
  SourceIdentity?: string | undefined;
  ProvidedContexts?: ProvidedContext[] | undefined;
  MinimumSessionTokenSize?: number | undefined;
}
export type AccessKeyIdType = string;
export type AccessKeySecretType = string | redacted.Redacted<string>;
export type TokenType = string;
export interface Credentials {
  AccessKeyId: string;
  SecretAccessKey: string | redacted.Redacted<string>;
  SessionToken: string | redacted.Redacted<string>;
  Expiration: Date;
}
export type AssumedRoleIdType = string;
export interface AssumedRoleUser {
  AssumedRoleId: string;
  Arn: string;
}
export type NonNegativeIntegerType = number;
export type SessionTokenUtilizationType = number;
export type SessionTokenSizeType = number;
export interface AssumeRoleResponse {
  Credentials?: Credentials | undefined;
  AssumedRoleUser?: AssumedRoleUser | undefined;
  PackedPolicySize?: number | undefined;
  SourceIdentity?: string | undefined;
  SessionTokenUtilization?: number | undefined;
  SessionTokenSize?: number | undefined;
}
export type SAMLAssertionType = string | redacted.Redacted<string>;
export type SessionPolicyDocumentType = string;
export interface AssumeRoleWithSAMLRequest {
  RoleArn: string;
  PrincipalArn: string;
  SAMLAssertion: string | redacted.Redacted<string>;
  PolicyArns?: PolicyDescriptorType[] | undefined;
  Policy?: string | undefined;
  DurationSeconds?: number | undefined;
  MinimumSessionTokenSize?: number | undefined;
}
export type Subject = string;
export type SubjectType = string;
export type Issuer = string;
export type Audience = string;
export type NameQualifier = string;
export type OriginIdentitySubjectType = string | redacted.Redacted<string>;
export type OriginIdentitySubjectTypeType = string | redacted.Redacted<string>;
export type OriginIdentityIssuerType = string | redacted.Redacted<string>;
export interface OriginIdentity {
  Subject?: string | redacted.Redacted<string> | undefined;
  SubjectType?: string | redacted.Redacted<string> | undefined;
  Issuer?: string | redacted.Redacted<string> | undefined;
  FederatedProviderArn?: string | undefined;
}
export type TransactionContextKeyType = string;
export type TransactionContextValueType = string | redacted.Redacted<string>;
export type TransactionContextIdentityProviderMapType = {
  [key: string]: string | redacted.Redacted<string> | undefined;
};
export interface TransactionContext {
  IdentityProvider?: { [key: string]: string | redacted.Redacted<string> | undefined } | undefined;
}
export interface TrustedIdentityPropagationContext {
  OriginIdentity?: OriginIdentity | undefined;
  TransactionContext?: TransactionContext | undefined;
}
export interface AssumeRoleWithSAMLResponse {
  Credentials?: Credentials | undefined;
  AssumedRoleUser?: AssumedRoleUser | undefined;
  PackedPolicySize?: number | undefined;
  Subject?: string | undefined;
  SubjectType?: string | undefined;
  Issuer?: string | undefined;
  Audience?: string | undefined;
  NameQualifier?: string | undefined;
  SourceIdentity?: string | undefined;
  SessionTokenUtilization?: number | undefined;
  SessionTokenSize?: number | undefined;
  TrustedIdentityPropagationContext?: TrustedIdentityPropagationContext | undefined;
}
export type ClientTokenType = string | redacted.Redacted<string>;
export type UrlType = string;
export interface AssumeRoleWithWebIdentityRequest {
  RoleArn: string;
  RoleSessionName?: string | undefined;
  WebIdentityToken: string | redacted.Redacted<string>;
  ProviderId?: string | undefined;
  PolicyArns?: PolicyDescriptorType[] | undefined;
  Policy?: string | undefined;
  DurationSeconds?: number | undefined;
  MinimumSessionTokenSize?: number | undefined;
}
export type WebIdentitySubjectType = string;
export interface AssumeRoleWithWebIdentityResponse {
  Credentials?: Credentials | undefined;
  SubjectFromWebIdentityToken?: string | undefined;
  AssumedRoleUser?: AssumedRoleUser | undefined;
  PackedPolicySize?: number | undefined;
  Provider?: string | undefined;
  Audience?: string | undefined;
  SourceIdentity?: string | undefined;
  SessionTokenUtilization?: number | undefined;
  SessionTokenSize?: number | undefined;
  TrustedIdentityPropagationContext?: TrustedIdentityPropagationContext | undefined;
}
export type TargetPrincipalType = string;
export type RootDurationSecondsType = number;
export interface AssumeRootRequest {
  TargetPrincipal: string;
  TaskPolicyArn: PolicyDescriptorType;
  DurationSeconds?: number | undefined;
  MinimumSessionTokenSize?: number | undefined;
}
export interface AssumeRootResponse {
  Credentials?: Credentials | undefined;
  SourceIdentity?: string | undefined;
  SessionTokenUtilization?: number | undefined;
  SessionTokenSize?: number | undefined;
}
export type EncodedMessageType = string;
export interface DecodeAuthorizationMessageRequest {
  EncodedMessage: string;
}
export type DecodedMessageType = string;
export interface DecodeAuthorizationMessageResponse {
  DecodedMessage?: string | undefined;
}
export interface GetAccessKeyInfoRequest {
  AccessKeyId: string;
}
export type AccountType = string;
export interface GetAccessKeyInfoResponse {
  Account?: string | undefined;
}
export interface GetCallerIdentityRequest {}
export type UserIdType = string;
export interface GetCallerIdentityResponse {
  UserId?: string | undefined;
  Account?: string | undefined;
  Arn?: string | undefined;
}
export type CertificateSigningRequestType = string;
export type WorkloadIdentityCertificateMaxDurationSecondsType = number;
export interface GetCertificateRequest {
  CertificateSigningRequest: string;
  MaxDurationSeconds?: number | undefined;
}
export type CertificateBodyType = string;
export type WorkloadIdentitySubjectType = string;
export interface GetCertificateResponse {
  Certificate?: string | undefined;
  CertificateChain?: string | undefined;
  NotBefore?: Date | undefined;
  NotAfter?: Date | undefined;
  Subject?: string | undefined;
}
export type TradeInTokenType = string | redacted.Redacted<string>;
export interface GetDelegatedAccessTokenRequest {
  TradeInToken: string | redacted.Redacted<string>;
}
export interface GetDelegatedAccessTokenResponse {
  Credentials?: Credentials | undefined;
  PackedPolicySize?: number | undefined;
  AssumedPrincipal?: string | undefined;
}
export type UserNameType = string;
export type DurationSecondsType = number;
export interface GetFederationTokenRequest {
  Name: string;
  Policy?: string | undefined;
  PolicyArns?: PolicyDescriptorType[] | undefined;
  DurationSeconds?: number | undefined;
  Tags?: Tag[] | undefined;
  MinimumSessionTokenSize?: number | undefined;
}
export type FederatedIdType = string;
export interface FederatedUser {
  FederatedUserId: string;
  Arn: string;
}
export interface GetFederationTokenResponse {
  Credentials?: Credentials | undefined;
  FederatedUser?: FederatedUser | undefined;
  PackedPolicySize?: number | undefined;
  SessionTokenUtilization?: number | undefined;
  SessionTokenSize?: number | undefined;
}
export type ScopedCredentialDurationSecondsType = number;
export type ScopedSessionDescriptionType = string;
export interface GetScopedCredentialsRequest {
  Policy?: string | undefined;
  DurationSeconds?: number | undefined;
  MinimumSessionTokenSize?: number | undefined;
  ScopedSessionDescription?: string | undefined;
}
export type ScopedSessionIdType = string;
export interface ScopedSession {
  ScopedSessionId: string;
  Arn: string;
}
export type ScopedPoliciesCountType = number;
export interface GetScopedCredentialsResponse {
  Credentials?: Credentials | undefined;
  SessionInfo?: ScopedSession | undefined;
  SessionTokenUtilization?: number | undefined;
  SessionTokenSize?: number | undefined;
  ScopedPoliciesCount?: number | undefined;
  SourceIdentity?: string | undefined;
}
export interface GetSessionTokenRequest {
  DurationSeconds?: number | undefined;
  SerialNumber?: string | undefined;
  TokenCode?: string | undefined;
  MinimumSessionTokenSize?: number | undefined;
}
export interface GetSessionTokenResponse {
  Credentials?: Credentials | undefined;
  SessionTokenUtilization?: number | undefined;
  SessionTokenSize?: number | undefined;
}
export interface GetTrustBundlesRequest {
  ProviderArn: string;
}
export type TrustDomainType = string;
export type TrustBundleDocumentType = string;
export interface TrustBundleEntry {
  TrustDomain: string;
  Bundle: string;
}
export type TrustBundleListType = TrustBundleEntry[];
export interface GetTrustBundlesResponse {
  TrustBundles?: TrustBundleEntry[] | undefined;
}
export type WebIdentityTokenAudienceStringType = string;
export type WebIdentityTokenAudienceListType = string[];
export type WebIdentityTokenDurationSecondsType = number;
export type JwtAlgorithmType = string;
export type WebIdentityTokenScopeType = string;
export type WebIdentityTokenSubjectModeType = "AWSIdentity" | "OriginIdentity" | (string & {});
export type WebIdentityTokenTypeType = "AWSIdentity" | "JWT_SVID" | (string & {});
export interface GetWebIdentityTokenRequest {
  Audience: string[];
  DurationSeconds?: number | undefined;
  SigningAlgorithm: string;
  Scope?: string | undefined;
  SubjectMode?: WebIdentityTokenSubjectModeType | undefined;
  Tags?: Tag[] | undefined;
  TokenType?: WebIdentityTokenTypeType | undefined;
}
export type WebIdentityTokenType = string | redacted.Redacted<string>;
export interface GetWebIdentityTokenResponse {
  WebIdentityToken?: string | redacted.Redacted<string> | undefined;
  Expiration?: Date | undefined;
}
export type WorkloadIdentityTemplateArnType = string;
export type AttestationDocumentType = string;
export type WorkloadIdentityContextDurationSecondsType = number;
export type WorkloadIdentitySessionDurationSecondsType = number;
export interface IssueWorkloadIdentityContextRequest {
  WorkloadIdentityTemplateArn?: string | undefined;
  AttestationDocument: string;
  TargetRoleArn?: string | undefined;
  DurationSeconds?: number | undefined;
  SessionDurationSeconds?: number | undefined;
}
export type AssertionAudienceType = string;
export interface IssueWorkloadIdentityContextResponse {
  ProvidedContext: ProvidedContext;
  Subject: string;
  Audience?: string | undefined;
  Expiration?: Date | undefined;
  SessionExpiration?: Date | undefined;
}
export type ExpiredIdentityTokenMessage = string;
export type InvalidContextAssertionMessage = string;
export type MalformedPolicyDocumentMessage = string;
export type PackedPolicyTooLargeMessage = string;
export type RegionDisabledMessage = string;
export type IdpRejectedClaimMessage = string;
export type InvalidIdentityTokenMessage = string;
export type IdpCommunicationErrorMessage = string;
export type InvalidAuthorizationMessage = string;
export type MalformedCertificateSigningRequestMessage = string;
export type RegionalSignerUnavailableMessage = string;
export type SignerNotConfiguredMessage = string;
export type ExpiredTradeInTokenExceptionMessage = string;
export type InsufficientSessionLifetimeMessage = string;
export type InvalidSubjectCredentialsMessage = string;
export type ResourceNotFoundMessage = string;
export type ResourceIdType = string;
export type ResourceTypeType = string;
export type JWTPayloadSizeExceededException2 = string;
export type OutboundWebIdentityFederationDisabledException2 = string;
export type SessionDurationEscalationException2 = string;
export type InvalidAttestationDocumentMessage = string;
export type InvalidAttestationDocumentReason =
  | "providerNotFound"
  | "cannotParse"
  | "duplicateKey"
  | "invalidKey"
  | "invalidValue"
  | "tooLarge"
  | "unexpectedAttestation"
  | "unresolvedTemplateVariable"
  | (string & {});
export type InvalidWorkloadIdentityConfigurationMessage = string;
export type InvalidWorkloadIdentityConfigurationReason =
  | "unrenderableTemplate"
  | "identifierTooLarge"
  | "caseOnlyDuplicateTagKeys"
  | "unsupportedTagKeyCharacters"
  | (string & {});
export type AssumeRoleError =
  | ExpiredTokenException
  | InvalidContextAssertionException
  | MalformedPolicyDocumentException
  | PackedPolicyTooLargeException
  | RegionDisabledException
  | CommonErrors;
/**
 * Returns a set of temporary security credentials that you can use to access Amazon Web Services
 * resources. These temporary credentials consist of an access key ID, a secret access key,
 * and a security token. Typically, you use `AssumeRole` within your account or for
 * cross-account access. For a comparison of `AssumeRole` with other API operations
 * that produce temporary credentials, see Requesting Temporary Security
 * Credentials and Compare STS
 * credentials in the *IAM User Guide*.
 *
 * **Permissions**
 *
 * The temporary security credentials created by `AssumeRole` can be used to
 * make API calls to any Amazon Web Services service with the following exception: You cannot call the
 * Amazon Web Services STS `GetFederationToken` or `GetSessionToken` API
 * operations.
 *
 * (Optional) You can pass inline or managed session policies to this operation. You can
 * pass a single JSON policy document to use as an inline session policy. You can also specify
 * up to 10 managed policy Amazon Resource Names (ARNs) to use as managed session policies.
 * The plaintext that you use for both inline and managed session policies can't exceed 2,048
 * characters. Passing policies to this operation returns new
 * temporary credentials. The resulting session's permissions are the intersection of the
 * role's identity-based policy and the session policies. You can use the role's temporary
 * credentials in subsequent Amazon Web Services API calls to access resources in the account that owns
 * the role. You cannot use session policies to grant more permissions than those allowed
 * by the identity-based policy of the role that is being assumed. For more information, see
 * Session
 * Policies in the *IAM User Guide*.
 *
 * When you create a role, you create two policies: a role trust policy that specifies
 * *who* can assume the role, and a permissions policy that specifies
 * *what* can be done with the role. You specify the trusted principal
 * that is allowed to assume the role in the role trust policy.
 *
 * To assume a role from a different account, your Amazon Web Services account must be trusted by the
 * role. The trust relationship is defined in the role's trust policy when the role is
 * created. That trust policy states which accounts are allowed to delegate that access to
 * users in the account.
 *
 * A user who wants to access a role in a different account must also have permissions that
 * are delegated from the account administrator. The administrator must attach a policy that
 * allows the user to call `AssumeRole` for the ARN of the role in the other
 * account.
 *
 * To allow a user to assume a role in the same account, you can do either of the
 * following:
 *
 * - Attach a policy to the user that allows the user to call `AssumeRole`
 * (as long as the role's trust policy trusts the account).
 *
 * - Add the user as a principal directly in the role's trust policy.
 *
 * You can do either because the role's trust policy acts as an IAM resource-based
 * policy. When a resource-based policy grants access to a principal in the same account, no
 * additional identity-based policy is required. For more information about trust policies and
 * resource-based policies, see IAM Policies in the
 * *IAM User Guide*.
 *
 * **Tags**
 *
 * (Optional) You can pass tag key-value pairs to your session. These tags are called
 * session tags. For more information about session tags, see Passing Session Tags in STS in the
 * *IAM User Guide*.
 *
 * An administrator must grant you the permissions necessary to pass session tags. The
 * administrator can also create granular permissions to allow you to pass only specific
 * session tags. For more information, see Tutorial: Using Tags
 * for Attribute-Based Access Control in the
 * *IAM User Guide*.
 *
 * You can set the session tags as transitive. Transitive tags persist during role
 * chaining. For more information, see Chaining Roles
 * with Session Tags in the *IAM User Guide*.
 *
 * **Using MFA with AssumeRole**
 *
 * (Optional) You can include multi-factor authentication (MFA) information when you call
 * `AssumeRole`. This is useful for cross-account scenarios to ensure that the
 * user that assumes the role has been authenticated with an Amazon Web Services MFA device. In that
 * scenario, the trust policy of the role being assumed includes a condition that tests for
 * MFA authentication. If the caller does not include valid MFA information, the request to
 * assume the role is denied. The condition in a trust policy that tests for MFA
 * authentication might look like the following example.
 *
 * `"Condition": {"Bool": {"aws:MultiFactorAuthPresent": true}}`
 *
 * For more information, see Configuring MFA-Protected API Access
 * in the *IAM User Guide* guide.
 *
 * To use MFA with `AssumeRole`, you pass values for the
 * `SerialNumber` and `TokenCode` parameters. The
 * `SerialNumber` value identifies the user's hardware or virtual MFA device.
 * The `TokenCode` is the time-based one-time password (TOTP) that the MFA device
 * produces.
 */
export const assumeRole: API.OperationMethod<
  AssumeRoleRequest & RegionInput,
  AssumeRoleResponse,
  AssumeRoleError,
  Creds | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2, __c0, 2) as any as S.Schema<AssumeRoleRequest>,
  output: __S(3, __c0, 3) as any as S.Schema<AssumeRoleResponse>,
  errors: [
    ExpiredTokenException,
    InvalidContextAssertionException,
    MalformedPolicyDocumentException,
    PackedPolicyTooLargeException,
    RegionDisabledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssumeRole",
  telemetry: TELEMETRY,
  span: "AssumeRole",
}));

export type AssumeRoleWithSAMLError =
  | ExpiredTokenException
  | IDPRejectedClaimException
  | InvalidIdentityTokenException
  | MalformedPolicyDocumentException
  | PackedPolicyTooLargeException
  | RegionDisabledException
  | CommonErrors;
/**
 * Returns a set of temporary security credentials for users who have been authenticated
 * via a SAML authentication response. This operation provides a mechanism for tying an
 * enterprise identity store or directory to role-based Amazon Web Services access without user-specific
 * credentials or configuration. For a comparison of `AssumeRoleWithSAML` with the
 * other API operations that produce temporary credentials, see Requesting Temporary Security
 * Credentials and Compare STS
 * credentials in the *IAM User Guide*.
 *
 * The temporary security credentials returned by this operation consist of an access key
 * ID, a secret access key, and a security token. Applications can use these temporary
 * security credentials to sign calls to Amazon Web Services services.
 *
 * AssumeRoleWithSAML will not work on IAM Identity Center managed roles. These roles' names start
 * with `AWSReservedSSO_`.
 *
 * **Session Duration**
 *
 * By default, the temporary security credentials created by
 * `AssumeRoleWithSAML` last for one hour. However, you can use the optional
 * `DurationSeconds` parameter to specify the duration of your session. Your
 * role session lasts for the duration that you specify, or until the time specified in the
 * SAML authentication response's `SessionNotOnOrAfter` value, whichever is
 * shorter. You can provide a `DurationSeconds` value from 900 seconds (15 minutes)
 * up to the maximum session duration setting for the role. This setting can have a value from
 * 1 hour to 12 hours. To learn how to view the maximum value for your role, see View the
 * Maximum Session Duration Setting for a Role in the
 * *IAM User Guide*. The maximum session duration limit applies when
 * you use the `AssumeRole*` API operations or the `assume-role*` CLI
 * commands. However the limit does not apply when you use those operations to create a
 * console URL. For more information, see Using IAM Roles in the
 * *IAM User Guide*.
 *
 * Role chaining limits your CLI or Amazon Web Services API role
 * session to a maximum of one hour. When you use the `AssumeRole` API operation
 * to assume a role, you can specify the duration of your role session with the
 * `DurationSeconds` parameter. You can specify a parameter value of up to
 * 43200 seconds (12 hours), depending on the maximum session duration setting for your
 * role. However, if you assume a role using role chaining and provide a
 * `DurationSeconds` parameter value greater than one hour, the operation
 * fails.
 *
 * **Permissions**
 *
 * The temporary security credentials created by `AssumeRoleWithSAML` can be
 * used to make API calls to any Amazon Web Services service with the following exception: you cannot call
 * the STS `GetFederationToken` or `GetSessionToken` API
 * operations.
 *
 * (Optional) You can pass inline or managed session policies to
 * this operation. You can pass a single JSON policy document to use as an inline session
 * policy. You can also specify up to 10 managed policy Amazon Resource Names (ARNs) to use as
 * managed session policies. The plaintext that you use for both inline and managed session
 * policies can't exceed 2,048 characters. Passing policies to this operation returns new
 * temporary credentials. The resulting session's permissions are the intersection of the
 * role's identity-based policy and the session policies. You can use the role's temporary
 * credentials in subsequent Amazon Web Services API calls to access resources in the account that owns
 * the role. You cannot use session policies to grant more permissions than those allowed
 * by the identity-based policy of the role that is being assumed. For more information, see
 * Session
 * Policies in the *IAM User Guide*.
 *
 * Calling `AssumeRoleWithSAML` does not require the use of Amazon Web Services security
 * credentials. The identity of the caller is validated by using keys in the metadata document
 * that is uploaded for the SAML provider entity for your identity provider.
 *
 * Calling `AssumeRoleWithSAML` can result in an entry in your CloudTrail logs.
 * The entry includes the value in the `NameID` element of the SAML assertion.
 * We recommend that you use a `NameIDType` that is not associated with any
 * personally identifiable information (PII). For example, you could instead use the
 * persistent identifier
 * (`urn:oasis:names:tc:SAML:2.0:nameid-format:persistent`).
 *
 * **Tags**
 *
 * (Optional) You can configure your IdP to pass attributes into your SAML assertion as
 * session tags. Each session tag consists of a key name and an associated value. For more
 * information about session tags, see Passing Session Tags in STS in the
 * *IAM User Guide*.
 *
 * You can pass up to 50 session tags. The plaintext session tag keys can't exceed 128
 * characters and the values can't exceed 256 characters. For these and additional limits, see
 * IAM
 * and STS Character Limits in the *IAM User Guide*.
 *
 * You can pass a session tag with the same key as a tag that is attached to the role. When
 * you do, session tags override the role's tags with the same key.
 *
 * An administrator must grant you the permissions necessary to pass session tags. The
 * administrator can also create granular permissions to allow you to pass only specific
 * session tags. For more information, see Tutorial: Using Tags
 * for Attribute-Based Access Control in the
 * *IAM User Guide*.
 *
 * You can set the session tags as transitive. Transitive tags persist during role
 * chaining. For more information, see Chaining Roles
 * with Session Tags in the *IAM User Guide*.
 *
 * **SAML Configuration**
 *
 * Before your application can call `AssumeRoleWithSAML`, you must configure
 * your SAML identity provider (IdP) to issue the claims required by Amazon Web Services. Additionally, you
 * must use Identity and Access Management (IAM) to create a SAML provider entity in your Amazon Web Services account that
 * represents your identity provider. You must also create an IAM role that specifies this
 * SAML provider in its trust policy.
 *
 * For more information, see the following resources:
 *
 * - About
 * SAML 2.0-based Federation in the *IAM User Guide*.
 *
 * - Creating SAML Identity Providers in the
 * *IAM User Guide*.
 *
 * - Configuring
 * a Relying Party and Claims in the *IAM User Guide*.
 *
 * - Creating a Role for SAML 2.0 Federation in the
 * *IAM User Guide*.
 */
export const assumeRoleWithSAML: API.OperationMethod<
  AssumeRoleWithSAMLRequest & RegionInput,
  AssumeRoleWithSAMLResponse,
  AssumeRoleWithSAMLError,
  Creds | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(28, __c7, 0) as any as S.Schema<AssumeRoleWithSAMLRequest>,
  output: __S(29, __c7, 1) as any as S.Schema<AssumeRoleWithSAMLResponse>,
  errors: [
    ExpiredTokenException,
    IDPRejectedClaimException,
    InvalidIdentityTokenException,
    MalformedPolicyDocumentException,
    PackedPolicyTooLargeException,
    RegionDisabledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssumeRoleWithSAML",
  telemetry: TELEMETRY,
  span: "AssumeRoleWithSAML",
}));

export type AssumeRoleWithWebIdentityError =
  | ExpiredTokenException
  | IDPCommunicationErrorException
  | IDPRejectedClaimException
  | InvalidIdentityTokenException
  | MalformedPolicyDocumentException
  | PackedPolicyTooLargeException
  | RegionDisabledException
  | CommonErrors;
/**
 * Returns a set of temporary security credentials for users who have been authenticated in
 * a mobile or web application with a web identity provider. Example providers include the
 * OAuth 2.0 providers Login with Amazon and Facebook, or any OpenID Connect-compatible
 * identity provider such as Google or Amazon Cognito federated identities.
 *
 * For mobile applications, we recommend that you use Amazon Cognito. You can use Amazon Cognito with the
 * Amazon Web Services SDK for iOS Developer Guide and the Amazon Web Services SDK for Android Developer Guide to uniquely
 * identify a user. You can also supply the user with a consistent identity throughout the
 * lifetime of an application.
 *
 * To learn more about Amazon Cognito, see Amazon Cognito identity
 * pools in *Amazon Cognito Developer Guide*.
 *
 * Calling `AssumeRoleWithWebIdentity` does not require the use of Amazon Web Services
 * security credentials. Therefore, you can distribute an application (for example, on mobile
 * devices) that requests temporary security credentials without including long-term Amazon Web Services
 * credentials in the application. You also don't need to deploy server-based proxy services
 * that use long-term Amazon Web Services credentials. Instead, the identity of the caller is validated by
 * using a token from the web identity provider. For a comparison of
 * `AssumeRoleWithWebIdentity` with the other API operations that produce
 * temporary credentials, see Requesting Temporary Security
 * Credentials and Compare STS
 * credentials in the *IAM User Guide*.
 *
 * The temporary security credentials returned by this API consist of an access key ID, a
 * secret access key, and a security token. Applications can use these temporary security
 * credentials to sign calls to Amazon Web Services service API operations.
 *
 * **Session Duration**
 *
 * By default, the temporary security credentials created by
 * `AssumeRoleWithWebIdentity` last for one hour. However, you can use the
 * optional `DurationSeconds` parameter to specify the duration of your session.
 * You can provide a value from 900 seconds (15 minutes) up to the maximum session duration
 * setting for the role. This setting can have a value from 1 hour to 12 hours. To learn how
 * to view the maximum value for your role, see Update the maximum session duration for a role in the
 * *IAM User Guide*. The maximum session duration limit applies when
 * you use the `AssumeRole*` API operations or the `assume-role*` CLI
 * commands. However the limit does not apply when you use those operations to create a
 * console URL. For more information, see Using IAM Roles in the
 * *IAM User Guide*.
 *
 * **Permissions**
 *
 * The temporary security credentials created by `AssumeRoleWithWebIdentity` can
 * be used to make API calls to any Amazon Web Services service with the following exception: you cannot
 * call the STS `GetFederationToken` or `GetSessionToken` API
 * operations.
 *
 * (Optional) You can pass inline or managed session policies to
 * this operation. You can pass a single JSON policy document to use as an inline session
 * policy. You can also specify up to 10 managed policy Amazon Resource Names (ARNs) to use as
 * managed session policies. The plaintext that you use for both inline and managed session
 * policies can't exceed 2,048 characters. Passing policies to this operation returns new
 * temporary credentials. The resulting session's permissions are the intersection of the
 * role's identity-based policy and the session policies. You can use the role's temporary
 * credentials in subsequent Amazon Web Services API calls to access resources in the account that owns
 * the role. You cannot use session policies to grant more permissions than those allowed
 * by the identity-based policy of the role that is being assumed. For more information, see
 * Session
 * Policies in the *IAM User Guide*.
 *
 * **Tags**
 *
 * (Optional) You can configure your IdP to pass attributes into your web identity token as
 * session tags. Each session tag consists of a key name and an associated value. For more
 * information about session tags, see Passing
 * session tags using AssumeRoleWithWebIdentity in the
 * *IAM User Guide*.
 *
 * You can pass up to 50 session tags. The plaintext session tag keys can't exceed 128
 * characters and the values can't exceed 256 characters. For these and additional limits, see
 * IAM
 * and STS Character Limits in the *IAM User Guide*.
 *
 * You can pass a session tag with the same key as a tag that is attached to the role. When
 * you do, the session tag overrides the role tag with the same key.
 *
 * An administrator must grant you the permissions necessary to pass session tags. The
 * administrator can also create granular permissions to allow you to pass only specific
 * session tags. For more information, see Tutorial: Using Tags
 * for Attribute-Based Access Control in the
 * *IAM User Guide*.
 *
 * You can set the session tags as transitive. Transitive tags persist during role
 * chaining. For more information, see Chaining Roles
 * with Session Tags in the *IAM User Guide*.
 *
 * **Identities**
 *
 * Before your application can call `AssumeRoleWithWebIdentity`, you must have
 * an identity token from a supported identity provider and create a role that the application
 * can assume. The role that your application assumes must trust the identity provider that is
 * associated with the identity token. In other words, the identity provider must be specified
 * in the role's trust policy.
 *
 * Calling `AssumeRoleWithWebIdentity` can result in an entry in your
 * CloudTrail logs. The entry includes the Subject of
 * the provided web identity token. We recommend that you avoid using any personally
 * identifiable information (PII) in this field. For example, you could instead use a GUID
 * or a pairwise identifier, as suggested
 * in the OIDC specification.
 *
 * For more information about how to use OIDC federation and the
 * `AssumeRoleWithWebIdentity` API, see the following resources:
 *
 * - Using Web Identity Federation API Operations for Mobile Apps and Federation Through a Web-based Identity Provider.
 *
 * - Amazon Web Services SDK for iOS Developer Guide and Amazon Web Services SDK for Android Developer Guide. These toolkits
 * contain sample apps that show how to invoke the identity providers. The toolkits then
 * show how to use the information from these providers to get and use temporary
 * security credentials.
 */
export const assumeRoleWithWebIdentity: API.OperationMethod<
  AssumeRoleWithWebIdentityRequest & RegionInput,
  AssumeRoleWithWebIdentityResponse,
  AssumeRoleWithWebIdentityError,
  Creds | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(36, __c9, 0) as any as S.Schema<AssumeRoleWithWebIdentityRequest>,
  output: __S(37, __c9, 1) as any as S.Schema<AssumeRoleWithWebIdentityResponse>,
  errors: [
    ExpiredTokenException,
    IDPCommunicationErrorException,
    IDPRejectedClaimException,
    InvalidIdentityTokenException,
    MalformedPolicyDocumentException,
    PackedPolicyTooLargeException,
    RegionDisabledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssumeRoleWithWebIdentity",
  telemetry: TELEMETRY,
  span: "AssumeRoleWithWebIdentity",
}));

export type AssumeRootError = ExpiredTokenException | RegionDisabledException | CommonErrors;
/**
 * Returns a set of short term credentials you can use to perform privileged tasks on a
 * member account in your organization. You must use credentials from an Organizations management
 * account or a delegated administrator account for IAM to call `AssumeRoot`. You
 * cannot use root user credentials to make this call.
 *
 * Before you can launch a privileged session, you must have centralized root access in
 * your organization. For steps to enable this feature, see Centralize root access for
 * member accounts in the *IAM User Guide*.
 *
 * The STS global endpoint is not supported for AssumeRoot. You must send this request
 * to a Regional STS endpoint. For more information, see Endpoints.
 *
 * You can track AssumeRoot in CloudTrail logs to determine what actions were performed in a
 * session. For more information, see Track privileged tasks
 * in CloudTrail in the *IAM User Guide*.
 *
 * When granting access to privileged tasks you should only grant the necessary permissions
 * required to perform that task. For more information, see Security best practices in
 * IAM. In addition, you can use service control
 * policies (SCPs) to manage and limit permissions in your organization. See General examples in the Organizations User
 * Guide for more information on SCPs.
 */
export const assumeRoot: API.OperationMethod<
  AssumeRootRequest & RegionInput,
  AssumeRootResponse,
  AssumeRootError,
  Creds | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(40, __c10, 0) as any as S.Schema<AssumeRootRequest>,
  output: __S(41, __c10, 1) as any as S.Schema<AssumeRootResponse>,
  errors: [ExpiredTokenException, RegionDisabledException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssumeRoot",
  telemetry: TELEMETRY,
  span: "AssumeRoot",
}));

export type DecodeAuthorizationMessageError = InvalidAuthorizationMessageException | CommonErrors;
/**
 * Decodes additional information about the authorization status of a request from an
 * encoded message returned in response to an Amazon Web Services request.
 *
 * For example, if a user is not authorized to perform an operation that he or she has
 * requested, the request returns a `Client.UnauthorizedOperation` response (an
 * HTTP 403 response). Some Amazon Web Services operations additionally return an encoded message that can
 * provide details about this authorization failure.
 *
 * Only certain Amazon Web Services operations return an encoded authorization message. The
 * documentation for an individual operation indicates whether that operation returns an
 * encoded message in addition to returning an HTTP code.
 *
 * The message is encoded because the details of the authorization status can contain
 * privileged information that the user who requested the operation should not see. To decode
 * an authorization status message, a user must be granted permissions through an IAM policy to
 * request the `DecodeAuthorizationMessage`
 * (`sts:DecodeAuthorizationMessage`) action.
 *
 * The decoded message includes the following type of information:
 *
 * - Whether the request was denied due to an explicit deny or due to the absence of an
 * explicit allow. For more information, see Determining Whether a Request is Allowed or Denied in the
 * *IAM User Guide*.
 *
 * - The principal who made the request.
 *
 * - The requested action.
 *
 * - The requested resource.
 *
 * - The values of condition keys in the context of the user's request.
 */
export const decodeAuthorizationMessage: API.OperationMethod<
  DecodeAuthorizationMessageRequest & RegionInput,
  DecodeAuthorizationMessageResponse,
  DecodeAuthorizationMessageError,
  Creds | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(44, __c11, 0) as any as S.Schema<DecodeAuthorizationMessageRequest>,
  output: __S(45, __c11, 1) as any as S.Schema<DecodeAuthorizationMessageResponse>,
  errors: [InvalidAuthorizationMessageException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DecodeAuthorizationMessage",
  telemetry: TELEMETRY,
  span: "DecodeAuthorizationMessage",
}));

export type GetAccessKeyInfoError = CommonErrors;
/**
 * Returns the account identifier for the specified access key ID.
 *
 * Access keys consist of two parts: an access key ID (for example,
 * `AKIAIOSFODNN7EXAMPLE`) and a secret access key (for example,
 * `wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY`). For more information about
 * access keys, see Managing Access Keys for IAM
 * Users in the *IAM User Guide*.
 *
 * When you pass an access key ID to this operation, it returns the ID of the Amazon Web Services account
 * to which the keys belong. Access key IDs beginning with `AKIA` are long-term
 * credentials for an IAM user or the Amazon Web Services account root user. Access key IDs
 * beginning with `ASIA` are temporary credentials that are created using STS
 * operations. If the account in the response belongs to you, you can sign in as the root user and review your root user access keys. Then, you can pull a credentials
 * report to learn which IAM user owns the keys. To learn who
 * requested the temporary credentials for an `ASIA` access key, view the STS
 * events in your CloudTrail logs in the *IAM User Guide*.
 *
 * This operation does not indicate the state of the access key. The key might be active,
 * inactive, or deleted. Active keys might not have permissions to perform an operation.
 * Providing a deleted access key might return an error that the key doesn't exist.
 */
export const getAccessKeyInfo: API.OperationMethod<
  GetAccessKeyInfoRequest & RegionInput,
  GetAccessKeyInfoResponse,
  GetAccessKeyInfoError,
  Creds | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(48, __c12, 0) as any as S.Schema<GetAccessKeyInfoRequest>,
  output: __S(49, __c12, 1) as any as S.Schema<GetAccessKeyInfoResponse>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAccessKeyInfo",
  telemetry: TELEMETRY,
  span: "GetAccessKeyInfo",
}));

export type GetCallerIdentityError = CommonErrors;
/**
 * Returns details about the IAM user or role whose credentials are used to
 * call the operation.
 *
 * No permissions are required to perform this operation. If an administrator attaches a
 * policy to your identity that explicitly denies access to the
 * `sts:GetCallerIdentity` action, you can still perform this operation.
 * Permissions are not required because the same information is returned when access is
 * denied. To view an example response, see I Am Not Authorized to Perform: iam:DeleteVirtualMFADevice in the
 * *IAM User Guide*.
 */
export const getCallerIdentity: API.OperationMethod<
  GetCallerIdentityRequest & RegionInput,
  GetCallerIdentityResponse,
  GetCallerIdentityError,
  Creds | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(52, __c13, 0) as any as S.Schema<GetCallerIdentityRequest>,
  output: __S(53, __c13, 1) as any as S.Schema<GetCallerIdentityResponse>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCallerIdentity",
  telemetry: TELEMETRY,
  span: "GetCallerIdentity",
}));

export type GetCertificateError =
  | MalformedCertificateSigningRequestException
  | RegionalSignerUnavailableException
  | SignerNotConfiguredException
  | CommonErrors;
/**
 * Returns an X.509 SPIFFE Verifiable Identity Document (X509-SVID) for the workload identity
 * of the calling session. Your workload can use the certificate to prove its identity to peers,
 * for example in mutual TLS (mTLS). The X.509 signer of the workload identity provider that issued
 * the workload identity of the session signs the certificate in the Amazon Web Services Region that you send
 * the request to.
 *
 * You can call `GetCertificate` only with temporary credentials for a role session
 * that has a workload identity, and the workload identity provider must use the SPIFFE naming
 * scheme. You can't call it with long-term IAM user credentials or with federated user
 * credentials from GetFederationToken. Amazon Web Services STS denies the request if the
 * calling session doesn't have a workload identity. Amazon Web Services STS also denies the request if the
 * workload identity template or provider of the session no longer exists.
 *
 * Amazon Web Services STS takes the identity in the certificate from the calling session, not from the
 * request. Amazon Web Services STS uses only the public key from the certificate signing request (CSR) that
 * you provide. The certificate chain in the response can include the root certificate authority
 * (CA) certificate, so don't use it as a source of trust anchors. To verify certificates that
 * Amazon Web Services STS issues, get trust anchors only from GetTrustBundles.
 *
 * To call `GetCertificate`, you must have permission for the
 * `sts:GetCertificate` action. Because Amazon Web Services STS issues the certificate on your behalf,
 * you must also have permission for the `acm-pca:IssueCertificate` and
 * `acm-pca:GetCertificate` actions on the certificate authority (CA) that the signer
 * of the workload identity provider uses.
 *
 * Amazon Web Services STS returns some errors from Amazon Web Services Private CA to you. If Amazon Web Services Private CA denies the
 * request, the request fails with an access denied error. Check your permissions on the CA. If
 * the account that owns the CA has exceeded its Amazon Web Services Private CA quota for issuing certificates,
 * the request fails with a throttling error. Check the quotas for Amazon Web Services Private CA in that
 * account.
 *
 * The `GetCertificate` API is not available on the STS global endpoint. Send
 * requests to an STS endpoint in an Amazon Web Services Region.
 */
export const getCertificate: API.OperationMethod<
  GetCertificateRequest & RegionInput,
  GetCertificateResponse,
  GetCertificateError,
  Creds | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(56, __c14, 0) as any as S.Schema<GetCertificateRequest>,
  output: __S(57, __c14, 1) as any as S.Schema<GetCertificateResponse>,
  errors: [
    MalformedCertificateSigningRequestException,
    RegionalSignerUnavailableException,
    SignerNotConfiguredException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCertificate",
  telemetry: TELEMETRY,
  span: "GetCertificate",
}));

export type GetDelegatedAccessTokenError =
  | ExpiredTradeInTokenException
  | PackedPolicyTooLargeException
  | RegionDisabledException
  | CommonErrors;
/**
 * Exchanges a trade-in token for temporary Amazon Web Services credentials with the permissions
 * associated with the assumed principal. This operation allows you to obtain credentials for
 * a specific principal based on a trade-in token, enabling delegation of access to Amazon Web Services
 * resources.
 */
export const getDelegatedAccessToken: API.OperationMethod<
  GetDelegatedAccessTokenRequest & RegionInput,
  GetDelegatedAccessTokenResponse,
  GetDelegatedAccessTokenError,
  Creds | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(60, __c15, 0) as any as S.Schema<GetDelegatedAccessTokenRequest>,
  output: __S(61, __c15, 1) as any as S.Schema<GetDelegatedAccessTokenResponse>,
  errors: [ExpiredTradeInTokenException, PackedPolicyTooLargeException, RegionDisabledException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDelegatedAccessToken",
  telemetry: TELEMETRY,
  span: "GetDelegatedAccessToken",
}));

export type GetFederationTokenError =
  | MalformedPolicyDocumentException
  | PackedPolicyTooLargeException
  | RegionDisabledException
  | CommonErrors;
/**
 * Returns a set of temporary security credentials (consisting of an access key ID, a
 * secret access key, and a security token) for a user. A typical use is in a proxy
 * application that gets temporary security credentials on behalf of distributed applications
 * inside a corporate network.
 *
 * You must call the `GetFederationToken` operation using the long-term security
 * credentials of an IAM user. As a result, this call is appropriate in
 * contexts where those credentials can be safeguarded, usually in a server-based application.
 * For a comparison of `GetFederationToken` with the other API operations that
 * produce temporary credentials, see Requesting Temporary Security
 * Credentials and Compare STS
 * credentials in the *IAM User Guide*.
 *
 * Although it is possible to call `GetFederationToken` using the security
 * credentials of an Amazon Web Services account root user rather than an IAM user that you
 * create for the purpose of a proxy application, we do not recommend it. For more
 * information, see Safeguard your root user credentials and don't use them for everyday tasks in the
 * *IAM User Guide*.
 *
 * You can create a mobile-based or browser-based app that can authenticate users using
 * a web identity provider like Login with Amazon, Facebook, Google, or an OpenID
 * Connect-compatible identity provider. In this case, we recommend that you use Amazon Cognito or
 * `AssumeRoleWithWebIdentity`. For more information, see Federation Through a Web-based Identity Provider in the
 * *IAM User Guide*.
 *
 * **Session duration**
 *
 * The temporary credentials are valid for the specified duration, from 900 seconds (15
 * minutes) up to a maximum of 129,600 seconds (36 hours). The default session duration is
 * 43,200 seconds (12 hours). Temporary credentials obtained by using the root user
 * credentials have a maximum duration of 3,600 seconds (1 hour).
 *
 * **Permissions**
 *
 * You can use the temporary credentials created by `GetFederationToken` in any
 * Amazon Web Services service with the following exceptions:
 *
 * - You cannot call any IAM operations using the CLI or the Amazon Web Services API. This
 * limitation does not apply to console sessions.
 *
 * - You cannot call any STS operations except `GetCallerIdentity`,
 * `GetScopedCredentials`, or `GetDelegatedAccessToken`.
 *
 * You can use temporary credentials for single sign-on (SSO) to the console.
 *
 * You must pass an inline or managed session policy to
 * this operation. You can pass a single JSON policy document to use as an inline session
 * policy. You can also specify up to 10 managed policy Amazon Resource Names (ARNs) to use as
 * managed session policies. The plaintext that you use for both inline and managed session
 * policies can't exceed 2,048 characters.
 *
 * Though the session policy parameters are optional, if you do not pass a policy, then the
 * resulting federated user session has no permissions. When you pass session policies, the
 * session permissions are the intersection of the IAM user policies and the
 * session policies that you pass. This gives you a way to further restrict the permissions
 * for a federated user. You cannot use session policies to grant more permissions than those
 * that are defined in the permissions policy of the IAM user. For more
 * information, see Session Policies in
 * the *IAM User Guide*. For information about using
 * `GetFederationToken` to create temporary security credentials, see GetFederationToken--Federation Through a Custom Identity Broker.
 *
 * You can use the credentials to access a resource that has a resource-based policy. If
 * that policy specifically references the federated user session in the
 * `Principal` element of the policy, the session has the permissions allowed by
 * the policy. These permissions are granted in addition to the permissions granted by the
 * session policies.
 *
 * **Tags**
 *
 * (Optional) You can pass tag key-value pairs to your session. These are called session
 * tags. For more information about session tags, see Passing Session Tags in STS in the
 * *IAM User Guide*.
 *
 * You can create a mobile-based or browser-based app that can authenticate users using
 * a web identity provider like Login with Amazon, Facebook, Google, or an OpenID
 * Connect-compatible identity provider. In this case, we recommend that you use Amazon Cognito or
 * `AssumeRoleWithWebIdentity`. For more information, see Federation Through a Web-based Identity Provider in the
 * *IAM User Guide*.
 *
 * An administrator must grant you the permissions necessary to pass session tags. The
 * administrator can also create granular permissions to allow you to pass only specific
 * session tags. For more information, see Tutorial: Using Tags
 * for Attribute-Based Access Control in the
 * *IAM User Guide*.
 *
 * Tag key-value pairs are not case sensitive, but case is preserved. This means that you
 * cannot have separate `Department` and `department` tag keys. Assume
 * that the user that you are federating has the
 * `Department`=`Marketing` tag and you pass the
 * `department`=`engineering` session tag. `Department`
 * and `department` are not saved as separate tags, and the session tag passed in
 * the request takes precedence over the user tag.
 */
export const getFederationToken: API.OperationMethod<
  GetFederationTokenRequest & RegionInput,
  GetFederationTokenResponse,
  GetFederationTokenError,
  Creds | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c16, 0) as any as S.Schema<GetFederationTokenRequest>,
  output: __S(66, __c16, 2) as any as S.Schema<GetFederationTokenResponse>,
  errors: [
    MalformedPolicyDocumentException,
    PackedPolicyTooLargeException,
    RegionDisabledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetFederationToken",
  telemetry: TELEMETRY,
  span: "GetFederationToken",
}));

export type GetScopedCredentialsError =
  | InsufficientSessionLifetimeException
  | InvalidSubjectCredentialsException
  | MalformedPolicyDocumentException
  | PackedPolicyTooLargeException
  | CommonErrors;
/**
 * Returns a set of temporary security credentials that are scoped down from the caller's
 * existing temporary security credentials. `GetScopedCredentials` preserves the
 * caller's identity while narrowing the permissions and optionally shortening the session
 * lifetime.
 *
 * For a comparison of `GetScopedCredentials` with the other API operations that
 * produce temporary security credentials, see Requesting Temporary Security
 * Credentials and Compare STS
 * credentials in the IAM User Guide.
 *
 * **Credential requirements**
 *
 * You can only call `GetScopedCredentials` with temporary security credentials,
 * for example, credentials from an assumed role or a federated session. You cannot call it
 * with IAM user credentials or root credentials. If you want to scope down IAM user
 * credentials, first call `GetSessionToken` to get temporary security credentials,
 * and then call `GetScopedCredentials` with those credentials.
 *
 * The `GetScopedCredentials` API is not available on the STS Global
 * endpoint.
 */
export const getScopedCredentials: API.OperationMethod<
  GetScopedCredentialsRequest & RegionInput,
  GetScopedCredentialsResponse,
  GetScopedCredentialsError,
  Creds | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(68, __c17, 0) as any as S.Schema<GetScopedCredentialsRequest>,
  output: __S(70, __c17, 2) as any as S.Schema<GetScopedCredentialsResponse>,
  errors: [
    InsufficientSessionLifetimeException,
    InvalidSubjectCredentialsException,
    MalformedPolicyDocumentException,
    PackedPolicyTooLargeException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetScopedCredentials",
  telemetry: TELEMETRY,
  span: "GetScopedCredentials",
}));

export type GetSessionTokenError = RegionDisabledException | CommonErrors;
/**
 * Returns a set of temporary credentials for an Amazon Web Services account or IAM user.
 * The credentials consist of an access key ID, a secret access key, and a security token.
 * Typically, you use `GetSessionToken` if you want to use MFA to protect
 * programmatic calls to specific Amazon Web Services API operations like Amazon EC2
 * `StopInstances`.
 *
 * MFA-enabled IAM users must call `GetSessionToken` and submit
 * an MFA code that is associated with their MFA device. Using the temporary security
 * credentials that the call returns, IAM users can then make programmatic
 * calls to API operations that require MFA authentication. An incorrect MFA code causes the
 * API to return an access denied error. For a comparison of `GetSessionToken` with
 * the other API operations that produce temporary credentials, see Requesting
 * Temporary Security Credentials and Compare STS
 * credentials in the *IAM User Guide*.
 *
 * No permissions are required for users to perform this operation. The purpose of the
 * `sts:GetSessionToken` operation is to authenticate the user using MFA. You
 * cannot use policies to control authentication operations. For more information, see
 * Permissions for GetSessionToken in the
 * *IAM User Guide*.
 *
 * **Session Duration**
 *
 * The `GetSessionToken` operation must be called by using the long-term Amazon Web Services
 * security credentials of an IAM user. Credentials that are created by IAM users are valid for the duration that you specify. This duration can range
 * from 900 seconds (15 minutes) up to a maximum of 129,600 seconds (36 hours), with a default
 * of 43,200 seconds (12 hours). Credentials based on account credentials can range from 900
 * seconds (15 minutes) up to 3,600 seconds (1 hour), with a default of 1 hour.
 *
 * **Permissions**
 *
 * The temporary security credentials created by `GetSessionToken` can be used
 * to make API calls to any Amazon Web Services service with the following exceptions:
 *
 * - You cannot call any IAM API operations unless MFA authentication information is
 * included in the request.
 *
 * - You cannot call any STS API *except*
 * `AssumeRole`, `GetCallerIdentity`,
 * `GetScopedCredentials`, `GetWebIdentityToken`, or
 * `GetDelegatedAccessToken`.
 *
 * The credentials that `GetSessionToken` returns are based on permissions
 * associated with the IAM user whose credentials were used to call the
 * operation. The temporary credentials have the same permissions as the IAM user.
 *
 * Although it is possible to call `GetSessionToken` using the security
 * credentials of an Amazon Web Services account root user rather than an IAM user, we do
 * not recommend it. If `GetSessionToken` is called using root user
 * credentials, the temporary credentials have root user permissions. For more
 * information, see Safeguard your root user credentials and don't use them for everyday tasks in the
 * *IAM User Guide*
 *
 * For more information about using `GetSessionToken` to create temporary
 * credentials, see Temporary
 * Credentials for Users in Untrusted Environments in the
 * *IAM User Guide*.
 */
export const getSessionToken: API.OperationMethod<
  GetSessionTokenRequest & RegionInput,
  GetSessionTokenResponse,
  GetSessionTokenError,
  Creds | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(72, __c18, 0) as any as S.Schema<GetSessionTokenRequest>,
  output: __S(73, __c18, 1) as any as S.Schema<GetSessionTokenResponse>,
  errors: [RegionDisabledException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSessionToken",
  telemetry: TELEMETRY,
  span: "GetSessionToken",
}));

export type GetTrustBundlesError = ResourceNotFoundException | CommonErrors;
/**
 * Returns the trust bundles for a workload identity provider. Relying parties use a trust
 * bundle to verify the X509-SVIDs and JWT-SVIDs of the workloads of that provider. For more
 * information, see GetCertificate and
 * GetWebIdentityToken.
 *
 * A trust bundle contains the public keys that the provider currently publishes. Amazon Web Services STS
 * publishes the key of a new signer before the signer starts signing. After a signer stops
 * signing, Amazon Web Services STS continues to publish its key for at least as long as any certificate or
 * token that it signed is valid. Get the trust bundle again at the interval in its
 * `spiffe_refresh_hint` value, and trust every key that it contains. If the provider
 * has no signers, the trust bundle contains no keys.
 *
 * You can get the trust bundles for a provider that your account owns. For a provider that
 * an organization owns, you can get its trust bundles from any account in that organization.
 * If you specify a provider that doesn't exist or that is outside that scope, the request fails
 * with `ResourceNotFoundException`.
 *
 * You can call `GetTrustBundles` with long-term or temporary credentials. You
 * must have permission for the `sts:GetTrustBundles` action. The action doesn't
 * support resource-level permissions.
 *
 * The `GetTrustBundles` API is not available on the STS global endpoint.
 * Send requests to an STS endpoint in an Amazon Web Services Region.
 */
export const getTrustBundles: API.OperationMethod<
  GetTrustBundlesRequest & RegionInput,
  GetTrustBundlesResponse,
  GetTrustBundlesError,
  Creds | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(76, __c19, 0) as any as S.Schema<GetTrustBundlesRequest>,
  output: __S(79, __c19, 3) as any as S.Schema<GetTrustBundlesResponse>,
  errors: [ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTrustBundles",
  telemetry: TELEMETRY,
  span: "GetTrustBundles",
}));

export type GetWebIdentityTokenError =
  | JWTPayloadSizeExceededException
  | OutboundWebIdentityFederationDisabledException
  | RegionalSignerUnavailableException
  | SessionDurationEscalationException
  | SignerNotConfiguredException
  | CommonErrors;
/**
 * Returns a signed JSON Web Token (JWT) that represents the calling Amazon Web Services identity or, if you set
 * `SubjectMode` to `OriginIdentity`, the human user or workload on whose behalf the
 * calling session acts. The returned JWT can be used to authenticate with external services that support OIDC discovery.
 * The token is signed by Amazon Web Services STS and can be publicly verified using the verification keys published at the issuer's JWKS endpoint.
 *
 * For a token of type `AWSIdentity` (the default), the `sub` (subject) claim contains the
 * identity that `SubjectMode` selects. Whichever
 * subject mode you use, the `principal_id` claim under the `https://sts.amazonaws.com/`
 * namespace contains the ARN of the principal that requested the token, when that principal has an ARN. For a
 * role session, this is the ARN of the role.
 *
 * If you set `TokenType` to `JWT_SVID`, Amazon Web Services STS instead returns a JWT SPIFFE Verifiable Identity Document (JWT-SVID) for the workload identity of the calling session. You can request a
 * JWT-SVID only with temporary credentials for a role session that has a workload identity, and the workload
 * identity provider must use the SPIFFE naming scheme. Amazon Web Services STS sets the
 * `sub` claim to the SPIFFE ID of the workload and the `iss` claim from the workload
 * identity provider, and signs the token with the JWT signer of the provider.
 *
 * A JWT-SVID contains only the
 * `sub`, `aud`, `iss`, `iat`, `exp`, and
 * `jti` claims. You must specify exactly one audience for a JWT-SVID, and you can't specify
 * `Tags`.
 *
 * The `iss` claim of a JWT-SVID identifies a public issuer endpoint that publishes OpenID
 * Connect (OIDC) discovery metadata and a JSON Web Key Set (JWKS) for the provider. Services that verify
 * the token (relying parties) can verify a JWT-SVID through standard OIDC discovery from the `iss` value, in the same way as a
 * token of type `AWSIdentity`. They can also verify it with the trust bundle that
 * GetTrustBundles returns.
 *
 * `TokenType` is mutually exclusive with `SubjectMode` and `Scope`. If you
 * specify `TokenType`, with either value, you can't also specify `SubjectMode` or
 * `Scope`.
 *
 * The `GetWebIdentityToken` API is not available on the STS Global endpoint.
 */
export const getWebIdentityToken: API.OperationMethod<
  GetWebIdentityTokenRequest & RegionInput,
  GetWebIdentityTokenResponse,
  GetWebIdentityTokenError,
  Creds | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(81, __c20, 1) as any as S.Schema<GetWebIdentityTokenRequest>,
  output: __S(82, __c20, 2) as any as S.Schema<GetWebIdentityTokenResponse>,
  errors: [
    JWTPayloadSizeExceededException,
    OutboundWebIdentityFederationDisabledException,
    RegionalSignerUnavailableException,
    SessionDurationEscalationException,
    SignerNotConfiguredException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetWebIdentityToken",
  telemetry: TELEMETRY,
  span: "GetWebIdentityToken",
}));

export type IssueWorkloadIdentityContextError =
  | InvalidAttestationDocumentException
  | InvalidWorkloadIdentityConfigurationException
  | CommonErrors;
/**
 * Issues a workload identity context for a workload that an Amazon Web Services service runs for you.
 * The service passes the context to AssumeRole in
 * `ProvidedContexts` to get temporary security credentials for the workload. The
 * resulting role session has the workload identity. If the workload identity provider uses the
 * SPIFFE naming scheme, your workload can then call GetCertificate, or
 * GetWebIdentityToken with a `TokenType` of
 * `JWT_SVID`.
 *
 * Amazon Web Services services that run workloads call this operation with their own service
 * credentials. You don't call it yourself. The service describes the workload in an
 * attestation document, and names a workload identity template in
 * `WorkloadIdentityTemplateArn`. Amazon Web Services STS builds the identity of the workload
 * from the template and the attested values.
 *
 * The service must also name the account and the resource that it acts for, which
 * Amazon Web Services STS makes available as the `aws:SourceAccount` and
 * `aws:SourceArn` condition keys. For a template that an account owns, the
 * source account must be that account. For one that an organization owns, the source account
 * must be a member of that organization.
 *
 * Amazon Web Services STS issues the context only if the template has an attestation policy, and that
 * policy allows the calling service to issue it for the attested values. The attestation
 * policy sees each attested value as a condition key whose name begins with
 * `aws:WorkloadAttestation/aws/`. If the policy doesn't allow the request, or the
 * template doesn't exist, the request fails with `AccessDenied`.
 *
 * A context can be redeemed only by the service that requested it, with the same source
 * account and source ARN, only for the role in `TargetRoleArn`, and only until
 * `Expiration`. The role session that `AssumeRole` returns ends no later
 * than `SessionExpiration`. The trust policy of the role must allow the
 * `sts:AssumeRole` action for the calling service.
 *
 * The `IssueWorkloadIdentityContext` API is not available on the STS global
 * endpoint or in every partition. Send requests to an STS endpoint in an Amazon Web Services Region
 * where the API is available.
 */
export const issueWorkloadIdentityContext: API.OperationMethod<
  IssueWorkloadIdentityContextRequest & RegionInput,
  IssueWorkloadIdentityContextResponse,
  IssueWorkloadIdentityContextError,
  Creds | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(84, __c21, 0) as any as S.Schema<IssueWorkloadIdentityContextRequest>,
  output: __S(85, __c21, 1) as any as S.Schema<IssueWorkloadIdentityContextResponse>,
  errors: [InvalidAttestationDocumentException, InvalidWorkloadIdentityConfigurationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "IssueWorkloadIdentityContext",
  telemetry: TELEMETRY,
  span: "IssueWorkloadIdentityContext",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.Array(__S(24, __c6, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          RoleArn: S.String,
          RoleSessionName: S.String,
          PolicyArns: S.optional(__S(16, __c4, 0)),
          Policy: S.optional(S.String),
          DurationSeconds: S.optional(S.Number),
          Tags: S.optional(__S(21, __c5, 1)),
          TransitiveTagKeys: S.optional(__S(0, __c0, 0)),
          ExternalId: S.optional(S.String),
          SerialNumber: S.optional(S.String),
          TokenCode: S.optional(S.String),
          SourceIdentity: S.optional(S.String),
          ProvidedContexts: S.optional(__S(1, __c0, 1)),
          MinimumSessionTokenSize: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AssumeRoleRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          Credentials: S.optional(__S(8, __c2, 0)),
          AssumedRoleUser: S.optional(__S(4, __c1, 0)),
          PackedPolicySize: S.optional(S.Number),
          SourceIdentity: S.optional(S.String),
          SessionTokenUtilization: S.optional(S.Number),
          SessionTokenSize: S.optional(S.Number),
        }).pipe(ns),
      ).annotate({ identifier: "AssumeRoleResponse" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ AssumedRoleId: S.String, Arn: S.String })).annotate({
        identifier: "AssumedRoleUser",
      });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AccessKeyId: S.String,
          SecretAccessKey: SensitiveString,
          SessionToken: SensitiveString,
          Expiration: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "Credentials" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ arn: S.optional(S.String) })).annotate({
        identifier: "PolicyDescriptorType",
      });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(12, __c3, 0));
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Key: S.String, Value: S.String })).annotate({
        identifier: "Tag",
      });
    case 1:
      return S.Array(__S(20, __c5, 0));
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ProviderArn: S.optional(S.String), ContextAssertion: S.optional(S.String) }),
      ).annotate({ identifier: "ProvidedContext" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RoleArn: S.String,
          PrincipalArn: S.String,
          SAMLAssertion: SensitiveString,
          PolicyArns: S.optional(__S(16, __c4, 0)),
          Policy: S.optional(S.String),
          DurationSeconds: S.optional(S.Number),
          MinimumSessionTokenSize: S.optional(S.Number),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "AssumeRoleWithSAMLRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Credentials: S.optional(__S(8, __c2, 0)),
          AssumedRoleUser: S.optional(__S(4, __c1, 0)),
          PackedPolicySize: S.optional(S.Number),
          Subject: S.optional(S.String),
          SubjectType: S.optional(S.String),
          Issuer: S.optional(S.String),
          Audience: S.optional(S.String),
          NameQualifier: S.optional(S.String),
          SourceIdentity: S.optional(S.String),
          SessionTokenUtilization: S.optional(S.Number),
          SessionTokenSize: S.optional(S.Number),
          TrustedIdentityPropagationContext: S.optional(__S(35, __c8, 3)),
        }).pipe(ns),
      ).annotate({ identifier: "AssumeRoleWithSAMLResponse" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Subject: S.optional(SensitiveString),
          SubjectType: S.optional(SensitiveString),
          Issuer: S.optional(SensitiveString),
          FederatedProviderArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "OriginIdentity" });
    case 1:
      return S.Record(S.String, /*@__PURE__*/ SensitiveString.pipe(S.optional));
    case 2:
      return S.suspend(() => S.Struct({ IdentityProvider: S.optional(__S(33, __c8, 1)) })).annotate(
        { identifier: "TransactionContext" },
      );
    case 3:
      return S.suspend(() =>
        S.Struct({
          OriginIdentity: S.optional(__S(32, __c8, 0)),
          TransactionContext: S.optional(__S(34, __c8, 2)),
        }),
      ).annotate({ identifier: "TrustedIdentityPropagationContext" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RoleArn: S.String,
          RoleSessionName: S.optional(S.String),
          WebIdentityToken: SensitiveString,
          ProviderId: S.optional(S.String),
          PolicyArns: S.optional(__S(16, __c4, 0)),
          Policy: S.optional(S.String),
          DurationSeconds: S.optional(S.Number),
          MinimumSessionTokenSize: S.optional(S.Number),
        }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.NoAuth()),
        ),
      ).annotate({ identifier: "AssumeRoleWithWebIdentityRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Credentials: S.optional(__S(8, __c2, 0)),
          SubjectFromWebIdentityToken: S.optional(S.String),
          AssumedRoleUser: S.optional(__S(4, __c1, 0)),
          PackedPolicySize: S.optional(S.Number),
          Provider: S.optional(S.String),
          Audience: S.optional(S.String),
          SourceIdentity: S.optional(S.String),
          SessionTokenUtilization: S.optional(S.Number),
          SessionTokenSize: S.optional(S.Number),
          TrustedIdentityPropagationContext: S.optional(__S(35, __c8, 3)),
        }).pipe(ns),
      ).annotate({ identifier: "AssumeRoleWithWebIdentityResponse" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TargetPrincipal: S.String,
          TaskPolicyArn: __S(12, __c3, 0),
          DurationSeconds: S.optional(S.Number),
          MinimumSessionTokenSize: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AssumeRootRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Credentials: S.optional(__S(8, __c2, 0)),
          SourceIdentity: S.optional(S.String),
          SessionTokenUtilization: S.optional(S.Number),
          SessionTokenSize: S.optional(S.Number),
        }).pipe(ns),
      ).annotate({ identifier: "AssumeRootResponse" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ EncodedMessage: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DecodeAuthorizationMessageRequest" });
    case 1:
      return S.suspend(() => S.Struct({ DecodedMessage: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "DecodeAuthorizationMessageResponse",
      });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccessKeyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAccessKeyInfoRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Account: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "GetAccessKeyInfoResponse",
      });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetCallerIdentityRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          UserId: S.optional(S.String),
          Account: S.optional(S.String),
          Arn: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetCallerIdentityResponse" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateSigningRequest: S.String,
          MaxDurationSeconds: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetCertificateRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Certificate: S.optional(S.String),
          CertificateChain: S.optional(S.String),
          NotBefore: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          NotAfter: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Subject: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetCertificateResponse" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TradeInToken: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetDelegatedAccessTokenRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Credentials: S.optional(__S(8, __c2, 0)),
          PackedPolicySize: S.optional(S.Number),
          AssumedPrincipal: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetDelegatedAccessTokenResponse" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Policy: S.optional(S.String),
          PolicyArns: S.optional(__S(16, __c4, 0)),
          DurationSeconds: S.optional(S.Number),
          Tags: S.optional(__S(21, __c5, 1)),
          MinimumSessionTokenSize: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetFederationTokenRequest" });
    case 1:
      return S.suspend(() => S.Struct({ FederatedUserId: S.String, Arn: S.String })).annotate({
        identifier: "FederatedUser",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          Credentials: S.optional(__S(8, __c2, 0)),
          FederatedUser: S.optional(__S(65, __c16, 1)),
          PackedPolicySize: S.optional(S.Number),
          SessionTokenUtilization: S.optional(S.Number),
          SessionTokenSize: S.optional(S.Number),
        }).pipe(ns),
      ).annotate({ identifier: "GetFederationTokenResponse" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Policy: S.optional(S.String),
          DurationSeconds: S.optional(S.Number),
          MinimumSessionTokenSize: S.optional(S.Number),
          ScopedSessionDescription: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetScopedCredentialsRequest" });
    case 1:
      return S.suspend(() => S.Struct({ ScopedSessionId: S.String, Arn: S.String })).annotate({
        identifier: "ScopedSession",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          Credentials: S.optional(__S(8, __c2, 0)),
          SessionInfo: S.optional(__S(69, __c17, 1)),
          SessionTokenUtilization: S.optional(S.Number),
          SessionTokenSize: S.optional(S.Number),
          ScopedPoliciesCount: S.optional(S.Number),
          SourceIdentity: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetScopedCredentialsResponse" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DurationSeconds: S.optional(S.Number),
          SerialNumber: S.optional(S.String),
          TokenCode: S.optional(S.String),
          MinimumSessionTokenSize: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetSessionTokenRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Credentials: S.optional(__S(8, __c2, 0)),
          SessionTokenUtilization: S.optional(S.Number),
          SessionTokenSize: S.optional(S.Number),
        }).pipe(ns),
      ).annotate({ identifier: "GetSessionTokenResponse" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ProviderArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetTrustBundlesRequest" });
    case 1:
      return S.suspend(() => S.Struct({ TrustDomain: S.String, Bundle: S.String })).annotate({
        identifier: "TrustBundleEntry",
      });
    case 2:
      return S.Array(__S(77, __c19, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ TrustBundles: S.optional(__S(78, __c19, 2)) }).pipe(ns),
      ).annotate({ identifier: "GetTrustBundlesResponse" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          Audience: __S(80, __c20, 0),
          DurationSeconds: S.optional(S.Number),
          SigningAlgorithm: S.String,
          Scope: S.optional(S.String),
          SubjectMode: S.optional(S.String),
          Tags: S.optional(__S(21, __c5, 1)),
          TokenType: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetWebIdentityTokenRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          WebIdentityToken: S.optional(SensitiveString),
          Expiration: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }).pipe(ns),
      ).annotate({ identifier: "GetWebIdentityTokenResponse" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          WorkloadIdentityTemplateArn: S.optional(S.String),
          AttestationDocument: S.String,
          TargetRoleArn: S.optional(S.String),
          DurationSeconds: S.optional(S.Number),
          SessionDurationSeconds: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "IssueWorkloadIdentityContextRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ProvidedContext: __S(24, __c6, 0),
          Subject: S.String,
          Audience: S.optional(S.String),
          Expiration: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          SessionExpiration: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }).pipe(ns),
      ).annotate({ identifier: "IssueWorkloadIdentityContextResponse" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
