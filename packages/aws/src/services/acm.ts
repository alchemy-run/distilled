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
import { SensitiveString, SensitiveBlob } from "../sensitive.ts";
import * as T from "../traits.ts";
// Schema table, filled on first reach (see __S at the end).
const __s: any[] = [];
const svc = /*@__PURE__*/ T.AwsApiService({ sdkId: "ACM", serviceShapeName: "CertificateManager" });
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "acm" });
const ver = /*@__PURE__*/ T.ServiceVersion("2015-12-08");
const proto = /*@__PURE__*/ T.AwsProtocolsAwsJson1_1();
const rules = /*@__PURE__*/ T.EndpointResolver((p, _) => {
  const { Region, Endpoint, UseFIPS = false, UseDualStack = false, ServiceType } = p;
  const e = (u: unknown, p = {}, h = {}): T.EndpointResolverResult => ({
    type: "endpoint" as const,
    endpoint: { url: u as string, properties: p, headers: h },
  });
  const err = (m: unknown): T.EndpointResolverResult => ({
    type: "error" as const,
    message: m as string,
  });
  if (Endpoint != null) {
    return e(`${Endpoint}`);
  }
  {
    const PartitionResult = _.partition(Region);
    if (PartitionResult != null && PartitionResult !== false) {
      if (ServiceType === "ACM-ACME") {
        if (Endpoint != null) {
          return e(`${Endpoint}`);
        }
        if (_.getAttr(PartitionResult, "name") === "aws") {
          if (UseFIPS === true) {
            return err("FIPS endpoints are not available for ACME operations");
          }
          return e(
            `https://acm-acme.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
        if (_.getAttr(PartitionResult, "name") === "aws-us-gov") {
          if (UseFIPS === true) {
            return err("FIPS endpoints are not available for ACME operations");
          }
          return e(
            `https://acm-acme.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
        return err("ACME operations are only available in the aws and aws-us-gov partitions");
      }
      if (ServiceType === "ACM-INVENTORY") {
        if (UseFIPS === true) {
          return e(
            `https://acm-inventory-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
        return e(
          `https://acm-inventory.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
        );
      }
      if (UseFIPS === true && UseDualStack === true) {
        return e(`https://acm-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`);
      }
      if (UseFIPS === true) {
        if (_.getAttr(PartitionResult, "name") === "aws-us-gov") {
          return e(`https://acm.${Region}.amazonaws.com`);
        }
        return e(`https://acm-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
      if (UseDualStack === true) {
        return e(`https://acm.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`);
      }
      return e(`https://acm.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
    }
  }
  return err("Region must be set to resolve an endpoint.");
}, '{"url":"https://acm.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "ACM",
  service: "ACM",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "AccessDenied", httpResponseCode: 403 }),
      /*@__PURE__*/ T.HttpError(403),
    ),
  ).pipe(C.withAuthError) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()("ConflictException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.Retryable(),
  ).pipe(C.withRetryableError) {}
export class InvalidArgsException
  extends /*@__PURE__*/ S.TaggedError<InvalidArgsException>()("InvalidArgsException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InvalidArnException
  extends /*@__PURE__*/ S.TaggedError<InvalidArnException>()("InvalidArnException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InvalidDomainValidationOptionsException
  extends /*@__PURE__*/ S.TaggedError<InvalidDomainValidationOptionsException>()(
    "InvalidDomainValidationOptionsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class InvalidParameterException
  extends /*@__PURE__*/ S.TaggedError<InvalidParameterException>()("InvalidParameterException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InvalidStateException
  extends /*@__PURE__*/ S.TaggedError<InvalidStateException>()("InvalidStateException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InvalidTagException
  extends /*@__PURE__*/ S.TaggedError<InvalidTagException>()("InvalidTagException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class LimitExceededException
  extends /*@__PURE__*/ S.TaggedError<LimitExceededException>()("LimitExceededException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withQuotaError, C.withThrottlingError, C.withRetryableError) {}
export class RequestInProgressException
  extends /*@__PURE__*/ S.TaggedError<RequestInProgressException>()("RequestInProgressException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withConflictError, C.withRetryableError) {}
export class ResourceInUseException
  extends /*@__PURE__*/ S.TaggedError<ResourceInUseException>()("ResourceInUseException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()("ResourceNotFoundException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class TagPolicyException
  extends /*@__PURE__*/ S.TaggedError<TagPolicyException>()("TagPolicyException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    {
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      throttlingReasons: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => __S(1, __c0, 1)).annotate({
          identifier: "ThrottlingReasonList",
        }),
      ),
    },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "Throttling", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withThrottlingError, C.withRetryableError) {}
export class TooManyTagsException
  extends /*@__PURE__*/ S.TaggedError<TooManyTagsException>()("TooManyTagsException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ValidationError", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export type Arn = string;
export type TagKey = string;
export type TagValue = string;
export interface Tag {
  Key: string;
  Value?: string | undefined;
}
export type TagList = Tag[];
export interface AddTagsToCertificateRequest {
  CertificateArn: string;
  Tags: Tag[];
}
export interface AddTagsToCertificateResponse {}
export type AcmeEndpointArn = string;
export type DomainName = string;
export type DomainScopeOption = "ENABLED" | "DISABLED" | (string & {});
export interface DomainScope {
  ExactDomain?: DomainScopeOption | undefined;
  Subdomains?: DomainScopeOption | undefined;
  Wildcards?: DomainScopeOption | undefined;
}
export type HostedZoneId = string;
export interface DnsPrevalidationOptions {
  DomainScope?: DomainScope | undefined;
  HostedZoneId?: string | undefined;
}
export type PrevalidationOptions = { DnsPrevalidation: DnsPrevalidationOptions };
export interface CreateAcmeDomainValidationRequest {
  IdempotencyToken?: string | undefined;
  AcmeEndpointArn: string;
  DomainName: string;
  PrevalidationOptions: PrevalidationOptions;
  Tags?: Tag[] | undefined;
}
export type AcmeDomainValidationArn = string;
export interface CreateAcmeDomainValidationResponse {
  AcmeDomainValidationArn: string;
}
export type AcmeAuthorizationBehavior = "PRE_APPROVED" | (string & {});
export type AcmeContact = "REQUIRED" | "NOT_REQUIRED" | (string & {});
export type PublicKeyAlgorithm = "RSA_2048" | "EC_prime256v1" | "EC_secp384r1" | (string & {});
export type PublicKeyAlgorithmList = PublicKeyAlgorithm[];
export interface PublicCertificateAuthority {
  AllowedKeyAlgorithms?: PublicKeyAlgorithm[] | undefined;
}
export type CertificateAuthority = { PublicCertificateAuthority: PublicCertificateAuthority };
export interface CreateAcmeEndpointRequest {
  IdempotencyToken?: string | undefined;
  AuthorizationBehavior: AcmeAuthorizationBehavior;
  Contact?: AcmeContact | undefined;
  CertificateAuthority: CertificateAuthority;
  Tags?: Tag[] | undefined;
  CertificateTags?: Tag[] | undefined;
}
export interface CreateAcmeEndpointResponse {
  AcmeEndpointArn?: string | undefined;
}
export type RoleArn = string;
export type TimeType = "MINUTES" | "HOURS" | "DAYS" | (string & {});
export interface Expiration {
  Value: number;
  Type: TimeType;
}
export interface CreateAcmeExternalAccountBindingRequest {
  IdempotencyToken?: string | undefined;
  AcmeEndpointArn: string;
  RoleArn: string;
  Expiration?: Expiration | undefined;
  Tags?: Tag[] | undefined;
}
export type AcmeExternalAccountBindingArn = string;
export interface AcmeExternalAccountBinding {
  AcmeExternalAccountBindingArn?: string | undefined;
  AcmeEndpointArn?: string | undefined;
  RoleArn?: string | undefined;
  ExpiresAt?: Date | undefined;
  RevokedAt?: Date | undefined;
  LastUsedAt?: Date | undefined;
  CreatedAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
}
export interface CreateAcmeExternalAccountBindingResponse {
  ExternalAccountBinding?: AcmeExternalAccountBinding | undefined;
}
export interface DeleteAcmeDomainValidationRequest {
  AcmeDomainValidationArn: string;
}
export interface DeleteAcmeDomainValidationResponse {}
export interface DeleteAcmeEndpointRequest {
  AcmeEndpointArn: string;
}
export interface DeleteAcmeEndpointResponse {}
export interface DeleteAcmeExternalAccountBindingRequest {
  AcmeExternalAccountBindingArn: string;
}
export interface DeleteAcmeExternalAccountBindingResponse {}
export interface DeleteCertificateRequest {
  CertificateArn: string;
}
export interface DeleteCertificateResponse {}
export type MemberCertificateArn = string;
export interface DeleteMemberCertificateInput {
  CertificateArn: string;
}
export interface DeleteMemberCertificateOutput {}
export type MemberCertificateAuthorityArn = string;
export interface DeleteMemberCertificateAuthorityInput {
  CertificateAuthorityArn: string;
  PermanentDeletionTimeInDays?: number | undefined;
}
export interface DeleteMemberCertificateAuthorityOutput {}
export interface DescribeAcmeAccountRequest {
  AcmeEndpointArn: string;
  AccountUrl: string;
}
export type AcmeAccountStatus = "VALID" | "DEACTIVATED" | "REVOKED" | (string & {});
export type ContactList = string[];
export interface AcmeAccount {
  AccountUrl?: string | undefined;
  PublicKeyThumbprint?: string | undefined;
  Status?: AcmeAccountStatus | undefined;
  CreatedAt?: Date | undefined;
  AcmeExternalAccountBindingArn?: string | undefined;
  Contacts?: string[] | undefined;
}
export interface DescribeAcmeAccountResponse {
  AcmeAccount?: AcmeAccount | undefined;
}
export interface DescribeAcmeDomainValidationRequest {
  AcmeDomainValidationArn: string;
}
export type PrevalidationType = "DNS_PREVALIDATION" | (string & {});
export type RecordType = "CNAME" | (string & {});
export interface ResourceRecord {
  Name: string;
  Type: RecordType;
  Value: string;
}
export interface DnsPrevalidationDetails {
  DomainScope?: DomainScope | undefined;
  HostedZoneId?: string | undefined;
  ResourceRecord?: ResourceRecord | undefined;
}
export type PrevalidationDetails = { DnsPrevalidation: DnsPrevalidationDetails };
export type AcmeDomainValidationStatus =
  | "VALIDATING"
  | "VALID"
  | "INVALID"
  | "DELETING"
  | (string & {});
export type AcmeDomainValidationFailureReason =
  | "ACCESS_DENIED"
  | "DOMAIN_MISMATCH"
  | "DOMAIN_NOT_ALLOWED"
  | "ENDPOINT_NOT_ACTIVE"
  | "HOSTED_ZONE_NOT_FOUND"
  | "INTERNAL_FAILURE"
  | "INVALID_CHANGE_BATCH"
  | "INVALID_PUBLIC_DOMAIN"
  | "TIMED_OUT"
  | (string & {});
export interface FailureDetails {
  Reason?: AcmeDomainValidationFailureReason | undefined;
  Message?: string | undefined;
}
export interface AcmeDomainValidation {
  AcmeDomainValidationArn?: string | undefined;
  AcmeEndpointArn?: string | undefined;
  DomainName?: string | undefined;
  PrevalidationType?: PrevalidationType | undefined;
  PrevalidationDetails?: PrevalidationDetails | undefined;
  Status?: AcmeDomainValidationStatus | undefined;
  FailureDetails?: FailureDetails | undefined;
  CreatedAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
}
export interface DescribeAcmeDomainValidationResponse {
  AcmeDomainValidation?: AcmeDomainValidation | undefined;
}
export interface DescribeAcmeEndpointRequest {
  AcmeEndpointArn: string;
}
export type AcmeEndpointStatus = "CREATING" | "ACTIVE" | "DELETING" | "FAILED" | (string & {});
export interface AcmeEndpoint {
  AcmeEndpointArn?: string | undefined;
  EndpointUrl?: string | undefined;
  Status?: AcmeEndpointStatus | undefined;
  FailureReason?: string | undefined;
  AuthorizationBehavior?: AcmeAuthorizationBehavior | undefined;
  Contact?: AcmeContact | undefined;
  CertificateAuthority?: CertificateAuthority | undefined;
  CertificateTags?: Tag[] | undefined;
  CreatedAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
}
export interface DescribeAcmeEndpointResponse {
  AcmeEndpoint?: AcmeEndpoint | undefined;
}
export interface DescribeAcmeExternalAccountBindingRequest {
  AcmeExternalAccountBindingArn: string;
}
export interface DescribeAcmeExternalAccountBindingResponse {
  ExternalAccountBinding?: AcmeExternalAccountBinding | undefined;
}
export interface DescribeCertificateRequest {
  CertificateArn: string;
}
export type DomainNameString = string;
export type DomainList = string[];
export type CertificateManagedBy = "CLOUDFRONT" | (string & {});
export type ValidationEmailList = string[];
export type DomainStatus = "PENDING_VALIDATION" | "SUCCESS" | "FAILED" | (string & {});
export interface HttpRedirect {
  RedirectFrom?: string | undefined;
  RedirectTo?: string | undefined;
}
export type ValidationMethod = "EMAIL" | "DNS" | "HTTP" | (string & {});
export interface DomainValidation {
  DomainName: string;
  ValidationEmails?: string[] | undefined;
  ValidationDomain?: string | undefined;
  ValidationStatus?: DomainStatus | undefined;
  ResourceRecord?: ResourceRecord | undefined;
  HttpRedirect?: HttpRedirect | undefined;
  ValidationMethod?: ValidationMethod | undefined;
}
export type DomainValidationList = DomainValidation[];
export type CertificateStatus =
  | "PENDING_VALIDATION"
  | "ISSUED"
  | "INACTIVE"
  | "EXPIRED"
  | "VALIDATION_TIMED_OUT"
  | "REVOKED"
  | "FAILED"
  | (string & {});
export type RevocationReason =
  | "UNSPECIFIED"
  | "KEY_COMPROMISE"
  | "CA_COMPROMISE"
  | "AFFILIATION_CHANGED"
  | "SUPERCEDED"
  | "SUPERSEDED"
  | "CESSATION_OF_OPERATION"
  | "CERTIFICATE_HOLD"
  | "REMOVE_FROM_CRL"
  | "PRIVILEGE_WITHDRAWN"
  | "A_A_COMPROMISE"
  | (string & {});
export type KeyAlgorithm =
  | "RSA_1024"
  | "RSA_2048"
  | "RSA_3072"
  | "RSA_4096"
  | "EC_prime256v1"
  | "EC_secp384r1"
  | "EC_secp521r1"
  | (string & {});
export type InUseList = string[];
export type FailureReason =
  | "NO_AVAILABLE_CONTACTS"
  | "ADDITIONAL_VERIFICATION_REQUIRED"
  | "DOMAIN_NOT_ALLOWED"
  | "INVALID_PUBLIC_DOMAIN"
  | "DOMAIN_VALIDATION_DENIED"
  | "CAA_ERROR"
  | "PCA_LIMIT_EXCEEDED"
  | "PCA_INVALID_ARN"
  | "PCA_INVALID_STATE"
  | "PCA_REQUEST_FAILED"
  | "PCA_NAME_CONSTRAINTS_VALIDATION"
  | "PCA_RESOURCE_NOT_FOUND"
  | "PCA_INVALID_ARGS"
  | "PCA_INVALID_DURATION"
  | "PCA_ACCESS_DENIED"
  | "SLR_NOT_FOUND"
  | "OTHER"
  | (string & {});
export type CertificateType = "IMPORTED" | "AMAZON_ISSUED" | "PRIVATE" | (string & {});
export type RenewalStatus =
  | "PENDING_AUTO_RENEWAL"
  | "PENDING_VALIDATION"
  | "SUCCESS"
  | "FAILED"
  | (string & {});
export interface RenewalSummary {
  RenewalStatus: RenewalStatus;
  DomainValidationOptions: DomainValidation[];
  RenewalStatusReason?: FailureReason | undefined;
  UpdatedAt: Date;
}
export type KeyUsageName =
  | "DIGITAL_SIGNATURE"
  | "NON_REPUDIATION"
  | "KEY_ENCIPHERMENT"
  | "DATA_ENCIPHERMENT"
  | "KEY_AGREEMENT"
  | "CERTIFICATE_SIGNING"
  | "CRL_SIGNING"
  | "ENCIPHER_ONLY"
  | "DECIPHER_ONLY"
  | "ANY"
  | "CUSTOM"
  | (string & {});
export interface KeyUsage {
  Name?: KeyUsageName | undefined;
}
export type KeyUsageList = KeyUsage[];
export type ExtendedKeyUsageName =
  | "TLS_WEB_SERVER_AUTHENTICATION"
  | "TLS_WEB_CLIENT_AUTHENTICATION"
  | "CODE_SIGNING"
  | "EMAIL_PROTECTION"
  | "TIME_STAMPING"
  | "OCSP_SIGNING"
  | "IPSEC_END_SYSTEM"
  | "IPSEC_TUNNEL"
  | "IPSEC_USER"
  | "ANY"
  | "NONE"
  | "CUSTOM"
  | (string & {});
export interface ExtendedKeyUsage {
  Name?: ExtendedKeyUsageName | undefined;
  OID?: string | undefined;
}
export type ExtendedKeyUsageList = ExtendedKeyUsage[];
export type RenewalEligibility = "ELIGIBLE" | "INELIGIBLE" | (string & {});
export type CertificateTransparencyLoggingPreference = "ENABLED" | "DISABLED" | (string & {});
export type CertificateExport = "ENABLED" | "DISABLED" | (string & {});
export interface CertificateOptions {
  CertificateTransparencyLoggingPreference?: CertificateTransparencyLoggingPreference | undefined;
  Export?: CertificateExport | undefined;
  ValidationMethod?: ValidationMethod | undefined;
}
export type UpdateStatus = "PENDING_DOMAIN_VALIDATION" | "SUCCESS" | "FAILED" | (string & {});
export type UpdateType = "DOMAIN_VALIDATION_METHOD" | (string & {});
export interface DomainValidationMethodUpdateSummary {
  From?: ValidationMethod | undefined;
  To?: ValidationMethod | undefined;
}
export interface UpdateSummary {
  Status?: UpdateStatus | undefined;
  Type?: UpdateType | undefined;
  DomainValidationMethodUpdateSummary?: DomainValidationMethodUpdateSummary | undefined;
  RequestedAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
}
export type CertificateKeyPairOrigin = "AWS_MANAGED" | "ACME" | "CUSTOMER_PROVIDED" | (string & {});
export type AcmeAccountId = string;
export type CertificateUsage = "CLIENT_AND_SERVER_AUTH" | "CLIENT_AUTH_ONLY" | (string & {});
export type RootHierarchyType = "N2_AMAZON_MANAGED" | "N2_SFG2_AMAZON_MANAGED" | (string & {});
export interface CertificateDetail {
  CertificateArn?: string | undefined;
  DomainName?: string | undefined;
  SubjectAlternativeNames?: string[] | undefined;
  ManagedBy?: CertificateManagedBy | undefined;
  DomainValidationOptions?: DomainValidation[] | undefined;
  Serial?: string | undefined;
  Subject?: string | undefined;
  Issuer?: string | undefined;
  CreatedAt?: Date | undefined;
  IssuedAt?: Date | undefined;
  ImportedAt?: Date | undefined;
  Status?: CertificateStatus | undefined;
  RevokedAt?: Date | undefined;
  RevocationReason?: RevocationReason | undefined;
  NotBefore?: Date | undefined;
  NotAfter?: Date | undefined;
  KeyAlgorithm?: KeyAlgorithm | undefined;
  SignatureAlgorithm?: string | undefined;
  InUseBy?: string[] | undefined;
  FailureReason?: FailureReason | undefined;
  Type?: CertificateType | undefined;
  RenewalSummary?: RenewalSummary | undefined;
  KeyUsages?: KeyUsage[] | undefined;
  ExtendedKeyUsages?: ExtendedKeyUsage[] | undefined;
  CertificateAuthorityArn?: string | undefined;
  RenewalEligibility?: RenewalEligibility | undefined;
  Options?: CertificateOptions | undefined;
  UpdateSummary?: UpdateSummary | undefined;
  CertificateKeyPairOrigin?: CertificateKeyPairOrigin | undefined;
  AcmeEndpointArn?: string | undefined;
  AcmeAccountId?: string | undefined;
  CertificateUsage?: CertificateUsage | undefined;
  RootHierarchyType?: RootHierarchyType | undefined;
}
export interface DescribeCertificateResponse {
  Certificate?: CertificateDetail | undefined;
}
export type PassphraseBlob = Uint8Array | redacted.Redacted<Uint8Array>;
export interface ExportCertificateRequest {
  CertificateArn: string;
  Passphrase: Uint8Array | redacted.Redacted<Uint8Array>;
}
export type CertificateBody = string;
export type CertificateChain = string;
export type PrivateKey = string | redacted.Redacted<string>;
export interface ExportCertificateResponse {
  Certificate?: string | undefined;
  CertificateChain?: string | undefined;
  PrivateKey?: string | redacted.Redacted<string> | undefined;
}
export interface GetAccountConfigurationRequest {}
export type PositiveInteger = number;
export interface ExpiryEventsConfiguration {
  DaysBeforeExpiry?: number | undefined;
}
export interface GetAccountConfigurationResponse {
  ExpiryEvents?: ExpiryEventsConfiguration | undefined;
}
export interface GetAcmeExternalAccountBindingCredentialsRequest {
  AcmeExternalAccountBindingArn: string;
}
export type MacKey = string | redacted.Redacted<string>;
export interface GetAcmeExternalAccountBindingCredentialsResponse {
  KeyId?: string | undefined;
  MacKey?: string | redacted.Redacted<string> | undefined;
}
export interface GetCertificateRequest {
  CertificateArn: string;
}
export interface GetCertificateResponse {
  Certificate?: string | undefined;
  CertificateChain?: string | undefined;
}
export interface GetInventoryConfigurationInput {}
export type RegionalScopeMode = "ALL_REGIONS" | "INCLUDE" | "EXCLUDE" | (string & {});
export type Region = string;
export type RegionList = string[];
export interface RegionalScope {
  Mode: RegionalScopeMode;
  Regions?: string[] | undefined;
}
export type AccountScopeMode = "ALL_ACCOUNTS" | "INCLUDE" | "EXCLUDE" | (string & {});
export type OrganizationalUnitId = string;
export type OrganizationalUnitIdList = string[];
export type AccountId = string;
export type AccountIdList = string[];
export interface AccountScope {
  Mode: AccountScopeMode;
  OrganizationalUnitIds?: string[] | undefined;
  AccountIds?: string[] | undefined;
}
export type InventoryStatus = "ENABLED" | "DISABLED" | (string & {});
export type ProvisioningStatus =
  | "ENABLING"
  | "ENABLED"
  | "DISABLING"
  | "DISABLED"
  | "FAILED"
  | (string & {});
export type ProvisioningStatusReasonCode =
  | "TRUSTED_ACCESS_DISABLED"
  | "INTERNAL_FAILURE"
  | (string & {});
export interface ProvisioningStatusReason {
  Code: ProvisioningStatusReasonCode;
  Message?: string | undefined;
}
export type LifecycleManagementStatus = "ENABLED" | "DISABLED" | (string & {});
export interface LifecycleManagementConfiguration {
  Status: LifecycleManagementStatus;
  ProvisioningStatus: ProvisioningStatus;
  ProvisioningStatusReason?: ProvisioningStatusReason | undefined;
}
export type InventoryBoolean = boolean;
export type InventoryNotificationChannel = "SNS" | (string & {});
export type InventoryNotificationTopicArn = string;
export type InventoryNotificationFrequency = "ONCE" | "DAILY" | "WEEKLY" | (string & {});
export interface InventoryExpiryNotification {
  Enabled?: boolean | undefined;
  Channel?: InventoryNotificationChannel | undefined;
  TopicArn?: string | undefined;
  LeadTimeDays?: number | undefined;
  Frequency?: InventoryNotificationFrequency | undefined;
}
export type InventoryNotificationDeliveryStatusCode =
  | "PENDING_VERIFICATION"
  | "VERIFIED"
  | "VERIFICATION_FAILED"
  | "DELIVERED"
  | "DELIVERY_FAILED"
  | (string & {});
export interface InventoryNotificationDeliveryStatus {
  Status: InventoryNotificationDeliveryStatusCode;
  UpdatedAt?: Date | undefined;
  Message?: string | undefined;
}
export type InventoryTier = "ESSENTIALS" | "PRO" | (string & {});
export type InventoryTierStatus = "PENDING" | "ACTIVE" | (string & {});
export interface InventoryTierScheduledChange {
  Tier?: InventoryTier | undefined;
  EffectiveAt: Date;
}
export interface InventoryTierConfiguration {
  Tier: InventoryTier;
  Status: InventoryTierStatus;
  ScheduledChange?: InventoryTierScheduledChange | undefined;
}
export interface InventoryConfiguration {
  RegionalScope: RegionalScope;
  AccountScope: AccountScope;
  DataRetentionDays: number;
  Status: InventoryStatus;
  ProvisioningStatus: ProvisioningStatus;
  ProvisioningStatusReason?: ProvisioningStatusReason | undefined;
  HomeRegion: string;
  LifecycleManagement: LifecycleManagementConfiguration;
  ExpiryNotification: InventoryExpiryNotification;
  LastDeliveryStatus?: InventoryNotificationDeliveryStatus | undefined;
  InventoryTierConfiguration?: InventoryTierConfiguration | undefined;
}
export interface GetInventoryConfigurationOutput {
  Configuration: InventoryConfiguration;
}
export interface InventoryExpiryWindowOptions {}
export interface InventoryIssuanceTypeOptions {}
export interface InventoryRegionOptions {}
export interface InventoryInUseOptions {}
export interface InventoryKeyAlgorithmOptions {}
export type InventoryHighestFindingSeverityGroupBy = "CERTIFICATE_TYPE" | (string & {});
export interface InventoryHighestFindingSeverityOptions {
  GroupBy?: InventoryHighestFindingSeverityGroupBy | undefined;
}
export type InventoryAggregateRequest =
  | {
      ExpiryWindow: InventoryExpiryWindowOptions;
      IssuanceType?: undefined;
      Region?: undefined;
      InUse?: undefined;
      KeyAlgorithm?: undefined;
      HighestFindingSeverity?: undefined;
    }
  | {
      ExpiryWindow?: undefined;
      IssuanceType: InventoryIssuanceTypeOptions;
      Region?: undefined;
      InUse?: undefined;
      KeyAlgorithm?: undefined;
      HighestFindingSeverity?: undefined;
    }
  | {
      ExpiryWindow?: undefined;
      IssuanceType?: undefined;
      Region: InventoryRegionOptions;
      InUse?: undefined;
      KeyAlgorithm?: undefined;
      HighestFindingSeverity?: undefined;
    }
  | {
      ExpiryWindow?: undefined;
      IssuanceType?: undefined;
      Region?: undefined;
      InUse: InventoryInUseOptions;
      KeyAlgorithm?: undefined;
      HighestFindingSeverity?: undefined;
    }
  | {
      ExpiryWindow?: undefined;
      IssuanceType?: undefined;
      Region?: undefined;
      InUse?: undefined;
      KeyAlgorithm: InventoryKeyAlgorithmOptions;
      HighestFindingSeverity?: undefined;
    }
  | {
      ExpiryWindow?: undefined;
      IssuanceType?: undefined;
      Region?: undefined;
      InUse?: undefined;
      KeyAlgorithm?: undefined;
      HighestFindingSeverity: InventoryHighestFindingSeverityOptions;
    };
export type InventoryAggregateRequestList = InventoryAggregateRequest[];
export interface GetInventoryInsightsInput {
  RequestedAggregates: InventoryAggregateRequest[];
}
export type InventoryAggregate =
  | "EXPIRY_WINDOW"
  | "ISSUANCE_TYPE"
  | "REGION"
  | "IN_USE"
  | "KEY_ALGORITHM"
  | "HIGHEST_FINDING_SEVERITY"
  | (string & {});
export type InventoryAggregateStatus = "COMPLETE" | "FAILED" | (string & {});
export interface InventoryAggregateGroup {
  Value?: string | undefined;
  Count: number;
  MinDays?: number | undefined;
  MaxDays?: number | undefined;
}
export type InventoryAggregateGroupList = InventoryAggregateGroup[];
export type InventoryCertificateType =
  | "PUBLIC_TLS"
  | "PRIVATE_TLS"
  | "ACME"
  | "IMPORTED"
  | "OTHER"
  | (string & {});
export interface InventoryCertificateTypeGroup {
  CertificateType: InventoryCertificateType;
  CertificateCount: number;
  Groups: InventoryAggregateGroup[];
}
export type InventoryCertificateTypeGroupList = InventoryCertificateTypeGroup[];
export interface InventoryAggregateResult {
  Aggregate: InventoryAggregate;
  Status: InventoryAggregateStatus;
  UpdatedAt?: Date | undefined;
  Groups?: InventoryAggregateGroup[] | undefined;
  OtherCount?: number | undefined;
  CertificateTypeGroups?: InventoryCertificateTypeGroup[] | undefined;
}
export type InventoryAggregateResultList = InventoryAggregateResult[];
export interface GetInventoryInsightsOutput {
  CertificateCount: number;
  UpdatedAt?: Date | undefined;
  Aggregates: InventoryAggregateResult[];
}
export type CertificateBodyBlob = Uint8Array;
export type PrivateKeyBlob = Uint8Array | redacted.Redacted<Uint8Array>;
export type CertificateChainBlob = Uint8Array;
export interface ImportCertificateRequest {
  CertificateArn?: string | undefined;
  Certificate: Uint8Array;
  PrivateKey: Uint8Array | redacted.Redacted<Uint8Array>;
  CertificateChain?: Uint8Array | undefined;
  Tags?: Tag[] | undefined;
}
export interface ImportCertificateResponse {
  CertificateArn?: string | undefined;
}
export interface ListAcmeAccountsRequest {
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  AcmeEndpointArn: string;
}
export interface AcmeAccountSummary {
  AccountUrl?: string | undefined;
  PublicKeyThumbprint?: string | undefined;
  Status?: AcmeAccountStatus | undefined;
  CreatedAt?: Date | undefined;
  AcmeExternalAccountBindingArn?: string | undefined;
  Contacts?: string[] | undefined;
}
export type AcmeAccountList = AcmeAccountSummary[];
export interface ListAcmeAccountsResponse {
  AcmeAccounts?: AcmeAccountSummary[] | undefined;
  NextToken?: string | undefined;
}
export interface ListAcmeDomainValidationsRequest {
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  AcmeEndpointArn: string;
}
export interface AcmeDomainValidationSummary {
  AcmeDomainValidationArn?: string | undefined;
  AcmeEndpointArn?: string | undefined;
  DomainName?: string | undefined;
  PrevalidationType?: PrevalidationType | undefined;
  PrevalidationDetails?: PrevalidationDetails | undefined;
  Status?: AcmeDomainValidationStatus | undefined;
  FailureDetails?: FailureDetails | undefined;
  CreatedAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
}
export type AcmeDomainValidationList = AcmeDomainValidationSummary[];
export interface ListAcmeDomainValidationsResponse {
  AcmeDomainValidations?: AcmeDomainValidationSummary[] | undefined;
  NextToken?: string | undefined;
}
export interface ListAcmeEndpointsRequest {
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export interface AcmeEndpointSummary {
  AcmeEndpointArn?: string | undefined;
  EndpointUrl?: string | undefined;
  Status?: AcmeEndpointStatus | undefined;
  FailureReason?: string | undefined;
  AuthorizationBehavior?: AcmeAuthorizationBehavior | undefined;
  Contact?: AcmeContact | undefined;
  CertificateAuthority?: CertificateAuthority | undefined;
  CertificateTags?: Tag[] | undefined;
  CreatedAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
}
export type AcmeEndpointList = AcmeEndpointSummary[];
export interface ListAcmeEndpointsResponse {
  AcmeEndpoints?: AcmeEndpointSummary[] | undefined;
  NextToken?: string | undefined;
}
export interface ListAcmeExternalAccountBindingsRequest {
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  AcmeEndpointArn: string;
}
export interface AcmeExternalAccountBindingSummary {
  AcmeExternalAccountBindingArn?: string | undefined;
  AcmeEndpointArn?: string | undefined;
  RoleArn?: string | undefined;
  ExpiresAt?: Date | undefined;
  RevokedAt?: Date | undefined;
  LastUsedAt?: Date | undefined;
  CreatedAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
}
export type AcmeExternalAccountBindingList = AcmeExternalAccountBindingSummary[];
export interface ListAcmeExternalAccountBindingsResponse {
  ExternalAccountBindings?: AcmeExternalAccountBindingSummary[] | undefined;
  NextToken?: string | undefined;
}
export type CertificateArn = string;
export type NextToken = string;
export type MaxItems = number;
export interface ListCertificateDomainValidationsRequest {
  CertificateArn: string;
  NextToken?: string | undefined;
  MaxItems?: number | undefined;
}
export interface EmailValidationChallenge {
  ValidationEmails?: string[] | undefined;
  ValidationDomain?: string | undefined;
}
export interface DnsValidationChallenge {
  ResourceRecord?: ResourceRecord | undefined;
}
export type ValidationChallenge =
  | { EmailValidationChallenge: EmailValidationChallenge; DnsValidationChallenge?: undefined }
  | { EmailValidationChallenge?: undefined; DnsValidationChallenge: DnsValidationChallenge };
export interface ValidationConfiguration {
  ValidationMethod?: ValidationMethod | undefined;
  ValidationChallenge?: ValidationChallenge | undefined;
  ValidationStatus?: DomainStatus | undefined;
}
export interface DomainValidationSummary {
  DomainName: string;
  ActiveValidationConfiguration?: ValidationConfiguration | undefined;
  RequestedValidationConfiguration?: ValidationConfiguration | undefined;
}
export type DomainValidationSummaryList = DomainValidationSummary[];
export interface ListCertificateDomainValidationsResponse {
  DomainValidationSummaryList?: DomainValidationSummary[] | undefined;
  NextToken?: string | undefined;
}
export type CertificateStatuses = CertificateStatus[];
export type CertificateKeyPairOrigins = CertificateKeyPairOrigin[];
export type RootHierarchyTypes = RootHierarchyType[];
export type ExtendedKeyUsageFilterList = ExtendedKeyUsageName[];
export type KeyUsageFilterList = KeyUsageName[];
export type KeyAlgorithmList = KeyAlgorithm[];
export interface Filters {
  extendedKeyUsage?: ExtendedKeyUsageName[] | undefined;
  keyUsage?: KeyUsageName[] | undefined;
  keyTypes?: KeyAlgorithm[] | undefined;
  exportOption?: CertificateExport | undefined;
  managedBy?: CertificateManagedBy | undefined;
}
export type SortBy = "CREATED_AT" | (string & {});
export type SortOrder = "ASCENDING" | "DESCENDING" | (string & {});
export interface ListCertificatesRequest {
  CertificateStatuses?: CertificateStatus[] | undefined;
  CertificateKeyPairOrigins?: CertificateKeyPairOrigin[] | undefined;
  RootHierarchyTypes?: RootHierarchyType[] | undefined;
  Includes?: Filters | undefined;
  NextToken?: string | undefined;
  MaxItems?: number | undefined;
  SortBy?: SortBy | undefined;
  SortOrder?: SortOrder | undefined;
}
export type KeyUsageNames = KeyUsageName[];
export type ExtendedKeyUsageNames = ExtendedKeyUsageName[];
export interface CertificateSummary {
  CertificateArn?: string | undefined;
  DomainName?: string | undefined;
  SubjectAlternativeNameSummaries?: string[] | undefined;
  HasAdditionalSubjectAlternativeNames?: boolean | undefined;
  Status?: CertificateStatus | undefined;
  Type?: CertificateType | undefined;
  KeyAlgorithm?: KeyAlgorithm | undefined;
  KeyUsages?: KeyUsageName[] | undefined;
  ExtendedKeyUsages?: ExtendedKeyUsageName[] | undefined;
  ExportOption?: CertificateExport | undefined;
  InUse?: boolean | undefined;
  Exported?: boolean | undefined;
  RenewalEligibility?: RenewalEligibility | undefined;
  NotBefore?: Date | undefined;
  NotAfter?: Date | undefined;
  CreatedAt?: Date | undefined;
  IssuedAt?: Date | undefined;
  ImportedAt?: Date | undefined;
  RevokedAt?: Date | undefined;
  ManagedBy?: CertificateManagedBy | undefined;
  CertificateKeyPairOrigin?: CertificateKeyPairOrigin | undefined;
  CertificateUsage?: CertificateUsage | undefined;
  RootHierarchyType?: RootHierarchyType | undefined;
}
export type CertificateSummaryList = CertificateSummary[];
export interface ListCertificatesResponse {
  NextToken?: string | undefined;
  CertificateSummaryList?: CertificateSummary[] | undefined;
}
export type ContentHashIdentifier = string;
export type FindingSeverity =
  | "CRITICAL"
  | "HIGH"
  | "MEDIUM"
  | "LOW"
  | "INFORMATIONAL"
  | (string & {});
export interface ListInventoryFindingsInput {
  CertificateIdentifier: string;
  Severity?: FindingSeverity | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type FindingId = string;
export type FindingRuleId =
  | "NO_VALID_CERTIFICATE"
  | "ACM_RENEWAL_OVERDUE"
  | "EXPIRING_SOON"
  | "NO_USAGE_EVIDENCE"
  | "EXPIRED_CERTIFICATE_IN_USE"
  | (string & {});
export interface SeriesFindingContext {
  CertificateArn: string;
  AccountId: string;
  Region: string;
}
export type FindingScope = { Series: SeriesFindingContext };
export type FindingReason =
  | "USAGE_NOT_OBSERVABLE"
  | "EXPIRED_NOT_IN_USE"
  | "NOT_IN_USE"
  | (string & {});
export interface InventoryFinding {
  FindingId: string;
  CertificateIdentifier: string;
  RuleId: FindingRuleId;
  Severity: FindingSeverity;
  Scope: FindingScope;
  Reason?: FindingReason | undefined;
  Expected?: string | undefined;
  Actual?: string | undefined;
  Remediation?: string | undefined;
  EvaluatedAt: Date;
}
export type InventoryFindingList = InventoryFinding[];
export type CertificateHealthSeverity =
  | "CRITICAL"
  | "HIGH"
  | "MEDIUM"
  | "LOW"
  | "INFORMATIONAL"
  | "HEALTHY"
  | "NOT_APPLICABLE"
  | "NOT_EVALUATED"
  | (string & {});
export type TotalCountRelation = "EXACT" | "AT_LEAST" | (string & {});
export interface ListInventoryFindingsOutput {
  Findings: InventoryFinding[];
  HighestFindingSeverity: CertificateHealthSeverity;
  NextToken?: string | undefined;
  TotalCount: number;
  TotalCountRelation: TotalCountRelation;
}
export interface ListInventoryRelatedResourcesInput {
  CertificateIdentifier: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type RelatedResourceType =
  | "ACM_CERTIFICATE"
  | "PCA_CERTIFICATE"
  | "PCA_CERTIFICATE_AUTHORITY"
  | (string & {});
export type ResourceArn = string;
export type IssuanceType =
  | "AMAZON_ISSUED"
  | "PRIVATE_CA_ISSUED"
  | "IMPORTED"
  | "EXTERNAL"
  | "PRIVATE_CA_DIRECT"
  | (string & {});
export type InventoryAssociationStatus = "CURRENT" | "REPLACED" | (string & {});
export type InventoryDomainName = string;
export type CertificateSerialNumber = string;
export type AcmCertificateStatus =
  | "PENDING_VALIDATION"
  | "ISSUED"
  | "INACTIVE"
  | "EXPIRED"
  | "VALIDATION_TIMED_OUT"
  | "REVOKED"
  | "FAILED"
  | (string & {});
export type AcmCertificateType = "IMPORTED" | "AMAZON_ISSUED" | "PRIVATE" | (string & {});
export type AcmRenewalEligibility = "ELIGIBLE" | "INELIGIBLE" | (string & {});
export type AcmRenewalStatus =
  | "PENDING_AUTO_RENEWAL"
  | "PENDING_VALIDATION"
  | "SUCCESS"
  | "FAILED"
  | (string & {});
export type AcmFailureReason =
  | "NO_AVAILABLE_CONTACTS"
  | "ADDITIONAL_VERIFICATION_REQUIRED"
  | "DOMAIN_NOT_ALLOWED"
  | "INVALID_PUBLIC_DOMAIN"
  | "DOMAIN_VALIDATION_DENIED"
  | "CAA_ERROR"
  | "PCA_LIMIT_EXCEEDED"
  | "PCA_INVALID_ARN"
  | "PCA_INVALID_STATE"
  | "PCA_REQUEST_FAILED"
  | "PCA_NAME_CONSTRAINTS_VALIDATION"
  | "PCA_RESOURCE_NOT_FOUND"
  | "PCA_INVALID_ARGS"
  | "PCA_INVALID_DURATION"
  | "PCA_ACCESS_DENIED"
  | "SLR_NOT_FOUND"
  | "OTHER"
  | (string & {});
export interface AcmRenewalSummary {
  RenewalStatus: AcmRenewalStatus;
  RenewalStatusReason?: AcmFailureReason | undefined;
  UpdatedAt: Date;
}
export type AcmMetadataCertificateExport = "ENABLED" | "DISABLED" | (string & {});
export type AcmMetadataValidationMethod = "EMAIL" | "DNS" | "HTTP" | (string & {});
export interface AcmMetadataCertificateOptions {
  Export?: AcmMetadataCertificateExport | undefined;
  ValidationMethod?: AcmMetadataValidationMethod | undefined;
}
export type AcmUpdateStatus = "PENDING_DOMAIN_VALIDATION" | "SUCCESS" | "FAILED" | (string & {});
export type AcmUpdateType = "DOMAIN_VALIDATION_METHOD" | (string & {});
export interface AcmUpdateSummary {
  Status?: AcmUpdateStatus | undefined;
  Type?: AcmUpdateType | undefined;
  RequestedAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
}
export type AcmCertificateKeyPairOrigin =
  | "AWS_MANAGED"
  | "ACME"
  | "CUSTOMER_PROVIDED"
  | (string & {});
export type AcmCertificateManagedBy = "CLOUDFRONT" | (string & {});
export type AcmMetadataRevocationReason =
  | "UNSPECIFIED"
  | "KEY_COMPROMISE"
  | "CA_COMPROMISE"
  | "AFFILIATION_CHANGED"
  | "SUPERCEDED"
  | "SUPERSEDED"
  | "CESSATION_OF_OPERATION"
  | "CERTIFICATE_HOLD"
  | "REMOVE_FROM_CRL"
  | "PRIVILEGE_WITHDRAWN"
  | "A_A_COMPROMISE"
  | (string & {});
export type InventoryCertificateAuthorityArn = string;
export type InventoryAcmeEndpointArn = string;
export type InventoryAcmeAccountId = string;
export interface AcmMetadataCertificate {
  UpdatedAt: Date;
  DomainName?: string | undefined;
  Serial?: string | undefined;
  NotAfter?: Date | undefined;
  Status?: AcmCertificateStatus | undefined;
  Type?: AcmCertificateType | undefined;
  InUseByCount?: number | undefined;
  RenewalEligibility?: AcmRenewalEligibility | undefined;
  RenewalSummary?: AcmRenewalSummary | undefined;
  Options?: AcmMetadataCertificateOptions | undefined;
  UpdateSummary?: AcmUpdateSummary | undefined;
  CertificateKeyPairOrigin?: AcmCertificateKeyPairOrigin | undefined;
  ManagedBy?: AcmCertificateManagedBy | undefined;
  CreatedAt?: Date | undefined;
  IssuedAt?: Date | undefined;
  ImportedAt?: Date | undefined;
  RevokedAt?: Date | undefined;
  RevocationReason?: AcmMetadataRevocationReason | undefined;
  CertificateAuthorityArn?: string | undefined;
  AcmeEndpointArn?: string | undefined;
  AcmeAccountId?: string | undefined;
}
export type PrivateCaMetadataCertificateAuthorityStatus =
  | "CREATING"
  | "PENDING_CERTIFICATE"
  | "ACTIVE"
  | "DELETED"
  | "DISABLED"
  | "EXPIRED"
  | "FAILED"
  | (string & {});
export type PrivateCaCertificateAuthorityType = "ROOT" | "SUBORDINATE" | (string & {});
export type PrivateCaCertificateAuthorityUsageMode =
  | "GENERAL_PURPOSE"
  | "SHORT_LIVED_CERTIFICATE"
  | (string & {});
export type PrivateCaKeyStorageSecurityStandard =
  | "FIPS_140_2_LEVEL_2_OR_HIGHER"
  | "FIPS_140_2_LEVEL_3_OR_HIGHER"
  | "CCPC_LEVEL_1_OR_HIGHER"
  | (string & {});
export interface PrivateCaMetadataCertificateAuthority {
  UpdatedAt: Date;
  Status?: PrivateCaMetadataCertificateAuthorityStatus | undefined;
  Type?: PrivateCaCertificateAuthorityType | undefined;
  UsageMode?: PrivateCaCertificateAuthorityUsageMode | undefined;
  KeyStorageSecurityStandard?: PrivateCaKeyStorageSecurityStandard | undefined;
  Serial?: string | undefined;
  NotBefore?: Date | undefined;
  NotAfter?: Date | undefined;
  CreatedAt?: Date | undefined;
  LastStateChangeAt?: Date | undefined;
  RestorableUntil?: Date | undefined;
}
export type InventoryRelatedResourceMetadata =
  | { AcmCertificate: AcmMetadataCertificate; PcaCertificateAuthority?: undefined }
  | { AcmCertificate?: undefined; PcaCertificateAuthority: PrivateCaMetadataCertificateAuthority };
export interface InventoryRelatedResource {
  ResourceType: RelatedResourceType;
  ResourceArn: string;
  IssuanceType?: IssuanceType | undefined;
  AssociationStatus?: InventoryAssociationStatus | undefined;
  Metadata?: InventoryRelatedResourceMetadata | undefined;
}
export type InventoryRelatedResourceList = InventoryRelatedResource[];
export interface ListInventoryRelatedResourcesOutput {
  RelatedResources: InventoryRelatedResource[];
  NextToken?: string | undefined;
  TotalCount: number;
  TotalCountRelation: TotalCountRelation;
}
export interface ListInventoryUsagesInput {
  CertificateIdentifier: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type UsageTargetResourceType = "HOST" | "EKS_POD" | (string & {});
export interface ResourceIdentifier {
  ResourceType: UsageTargetResourceType;
  Value: string;
}
export type UsageTarget =
  | { Arn: string; ResourceIdentifier?: undefined }
  | { Arn?: undefined; ResourceIdentifier: ResourceIdentifier };
export interface AgentDiscoveryDetail {
  Port: number;
  ServerName?: string | undefined;
}
export type InventoryAcmCertificateArn = string;
export interface AgentAutomationDetail {
  CertificateArn: string;
}
export type AgentUsageDetail =
  | { Discovery: AgentDiscoveryDetail; Automation?: undefined }
  | { Discovery?: undefined; Automation: AgentAutomationDetail };
export interface InventoryUsage {
  CertificateIdentifier: string;
  Target: UsageTarget;
  LastObservedAt: Date;
  AccountId?: string | undefined;
  Region?: string | undefined;
  AgentReported?: AgentUsageDetail | undefined;
}
export type InventoryUsageList = InventoryUsage[];
export interface ListInventoryUsagesOutput {
  Usages: InventoryUsage[];
  NextToken?: string | undefined;
  TotalCount: number;
  TotalCountRelation: TotalCountRelation;
}
export interface ListTagsForCertificateRequest {
  CertificateArn: string;
}
export interface ListTagsForCertificateResponse {
  Tags?: Tag[] | undefined;
}
export interface ListTagsForResourceRequest {
  ResourceArn: string;
}
export interface ListTagsForResourceResponse {
  Tags?: Tag[] | undefined;
}
export type IdempotencyToken = string;
export interface PutAccountConfigurationRequest {
  ExpiryEvents?: ExpiryEventsConfiguration | undefined;
  IdempotencyToken: string;
}
export interface PutAccountConfigurationResponse {}
export interface LifecycleManagement {
  Status: LifecycleManagementStatus;
}
export interface PutInventoryConfigurationInput {
  RegionalScope: RegionalScope;
  AccountScope: AccountScope;
  DataRetentionDays?: number | undefined;
  Status: InventoryStatus;
  LifecycleManagement?: LifecycleManagement | undefined;
  ExpiryNotification?: InventoryExpiryNotification | undefined;
  InventoryTier?: InventoryTier | undefined;
}
export interface PutInventoryConfigurationOutput {
  Configuration: InventoryConfiguration;
}
export interface RemoveTagsFromCertificateRequest {
  CertificateArn: string;
  Tags: Tag[];
}
export interface RemoveTagsFromCertificateResponse {}
export interface RenewCertificateRequest {
  CertificateArn: string;
}
export interface RenewCertificateResponse {}
export interface RenewMemberCertificateInput {
  CertificateArn: string;
}
export interface RenewMemberCertificateOutput {}
export interface DomainValidationOption {
  DomainName: string;
  ValidationDomain: string;
}
export type DomainValidationOptionList = DomainValidationOption[];
export type PcaArn = string;
export interface RequestCertificateRequest {
  DomainName: string;
  ValidationMethod?: ValidationMethod | undefined;
  SubjectAlternativeNames?: string[] | undefined;
  IdempotencyToken?: string | undefined;
  DomainValidationOptions?: DomainValidationOption[] | undefined;
  Options?: CertificateOptions | undefined;
  CertificateAuthorityArn?: string | undefined;
  Tags?: Tag[] | undefined;
  KeyAlgorithm?: KeyAlgorithm | undefined;
  ManagedBy?: CertificateManagedBy | undefined;
  CertificateUsage?: CertificateUsage | undefined;
  RootHierarchyType?: RootHierarchyType | undefined;
}
export interface RequestCertificateResponse {
  CertificateArn?: string | undefined;
}
export interface ResendValidationEmailRequest {
  CertificateArn: string;
  Domain: string;
  ValidationDomain: string;
}
export interface ResendValidationEmailResponse {}
export interface RestoreMemberCertificateAuthorityInput {
  CertificateAuthorityArn: string;
}
export interface RestoreMemberCertificateAuthorityOutput {}
export interface RevokeAcmeAccountRequest {
  AcmeEndpointArn: string;
  AccountUrl: string;
}
export interface RevokeAcmeAccountResponse {}
export interface RevokeAcmeExternalAccountBindingRequest {
  AcmeExternalAccountBindingArn: string;
}
export interface RevokeAcmeExternalAccountBindingResponse {}
export interface RevokeCertificateRequest {
  CertificateArn: string;
  RevocationReason: RevocationReason;
}
export interface RevokeCertificateResponse {
  CertificateArn?: string | undefined;
}
export type AcmRevocationReason =
  | "UNSPECIFIED"
  | "KEY_COMPROMISE"
  | "CA_COMPROMISE"
  | "AFFILIATION_CHANGED"
  | "SUPERCEDED"
  | "SUPERSEDED"
  | "CESSATION_OF_OPERATION"
  | "CERTIFICATE_HOLD"
  | "REMOVE_FROM_CRL"
  | "PRIVILEGE_WITHDRAWN"
  | "A_A_COMPROMISE"
  | (string & {});
export interface RevokeMemberCertificateInput {
  CertificateArn: string;
  RevocationReason: AcmRevocationReason;
}
export interface RevokeMemberCertificateOutput {
  CertificateArn?: string | undefined;
}
export type PrivateCaRevocationReason =
  | "UNSPECIFIED"
  | "KEY_COMPROMISE"
  | "CERTIFICATE_AUTHORITY_COMPROMISE"
  | "AFFILIATION_CHANGED"
  | "SUPERSEDED"
  | "CESSATION_OF_OPERATION"
  | "PRIVILEGE_WITHDRAWN"
  | "A_A_COMPROMISE"
  | (string & {});
export interface RevokeMemberIssuedCertificateInput {
  CertificateAuthorityArn: string;
  CertificateSerial: string;
  RevocationReason: PrivateCaRevocationReason;
}
export interface RevokeMemberIssuedCertificateOutput {}
export type CertificateFilterStatementList = CertificateFilterStatement[];
export type FilterString = string;
export type ComparisonOperator = "CONTAINS" | "EQUALS" | (string & {});
export interface CommonNameFilter {
  Value: string;
  ComparisonOperator: ComparisonOperator;
}
export type SubjectFilter = { CommonName: CommonNameFilter };
export interface DnsNameFilter {
  Value: string;
  ComparisonOperator: ComparisonOperator;
}
export type SubjectAlternativeNameFilter = { DnsName: DnsNameFilter };
export type SerialNumber = string;
export interface TimestampRange {
  Start?: Date | undefined;
  End?: Date | undefined;
}
export type X509AttributeFilter =
  | {
      Subject: SubjectFilter;
      SubjectAlternativeName?: undefined;
      ExtendedKeyUsage?: undefined;
      KeyUsage?: undefined;
      KeyAlgorithm?: undefined;
      SerialNumber?: undefined;
      NotAfter?: undefined;
      NotBefore?: undefined;
    }
  | {
      Subject?: undefined;
      SubjectAlternativeName: SubjectAlternativeNameFilter;
      ExtendedKeyUsage?: undefined;
      KeyUsage?: undefined;
      KeyAlgorithm?: undefined;
      SerialNumber?: undefined;
      NotAfter?: undefined;
      NotBefore?: undefined;
    }
  | {
      Subject?: undefined;
      SubjectAlternativeName?: undefined;
      ExtendedKeyUsage: ExtendedKeyUsageName;
      KeyUsage?: undefined;
      KeyAlgorithm?: undefined;
      SerialNumber?: undefined;
      NotAfter?: undefined;
      NotBefore?: undefined;
    }
  | {
      Subject?: undefined;
      SubjectAlternativeName?: undefined;
      ExtendedKeyUsage?: undefined;
      KeyUsage: KeyUsageName;
      KeyAlgorithm?: undefined;
      SerialNumber?: undefined;
      NotAfter?: undefined;
      NotBefore?: undefined;
    }
  | {
      Subject?: undefined;
      SubjectAlternativeName?: undefined;
      ExtendedKeyUsage?: undefined;
      KeyUsage?: undefined;
      KeyAlgorithm: KeyAlgorithm;
      SerialNumber?: undefined;
      NotAfter?: undefined;
      NotBefore?: undefined;
    }
  | {
      Subject?: undefined;
      SubjectAlternativeName?: undefined;
      ExtendedKeyUsage?: undefined;
      KeyUsage?: undefined;
      KeyAlgorithm?: undefined;
      SerialNumber: string;
      NotAfter?: undefined;
      NotBefore?: undefined;
    }
  | {
      Subject?: undefined;
      SubjectAlternativeName?: undefined;
      ExtendedKeyUsage?: undefined;
      KeyUsage?: undefined;
      KeyAlgorithm?: undefined;
      SerialNumber?: undefined;
      NotAfter: TimestampRange;
      NotBefore?: undefined;
    }
  | {
      Subject?: undefined;
      SubjectAlternativeName?: undefined;
      ExtendedKeyUsage?: undefined;
      KeyUsage?: undefined;
      KeyAlgorithm?: undefined;
      SerialNumber?: undefined;
      NotAfter?: undefined;
      NotBefore: TimestampRange;
    };
export type AcmCertificateMetadataFilter =
  | {
      Status: CertificateStatus;
      RenewalStatus?: undefined;
      Type?: undefined;
      InUse?: undefined;
      Exported?: undefined;
      ExportOption?: undefined;
      ManagedBy?: undefined;
      ValidationMethod?: undefined;
      CertificateKeyPairOrigin?: undefined;
      AcmeEndpointArn?: undefined;
      AcmeAccountId?: undefined;
      RootHierarchyType?: undefined;
    }
  | {
      Status?: undefined;
      RenewalStatus: RenewalStatus;
      Type?: undefined;
      InUse?: undefined;
      Exported?: undefined;
      ExportOption?: undefined;
      ManagedBy?: undefined;
      ValidationMethod?: undefined;
      CertificateKeyPairOrigin?: undefined;
      AcmeEndpointArn?: undefined;
      AcmeAccountId?: undefined;
      RootHierarchyType?: undefined;
    }
  | {
      Status?: undefined;
      RenewalStatus?: undefined;
      Type: CertificateType;
      InUse?: undefined;
      Exported?: undefined;
      ExportOption?: undefined;
      ManagedBy?: undefined;
      ValidationMethod?: undefined;
      CertificateKeyPairOrigin?: undefined;
      AcmeEndpointArn?: undefined;
      AcmeAccountId?: undefined;
      RootHierarchyType?: undefined;
    }
  | {
      Status?: undefined;
      RenewalStatus?: undefined;
      Type?: undefined;
      InUse: boolean;
      Exported?: undefined;
      ExportOption?: undefined;
      ManagedBy?: undefined;
      ValidationMethod?: undefined;
      CertificateKeyPairOrigin?: undefined;
      AcmeEndpointArn?: undefined;
      AcmeAccountId?: undefined;
      RootHierarchyType?: undefined;
    }
  | {
      Status?: undefined;
      RenewalStatus?: undefined;
      Type?: undefined;
      InUse?: undefined;
      Exported: boolean;
      ExportOption?: undefined;
      ManagedBy?: undefined;
      ValidationMethod?: undefined;
      CertificateKeyPairOrigin?: undefined;
      AcmeEndpointArn?: undefined;
      AcmeAccountId?: undefined;
      RootHierarchyType?: undefined;
    }
  | {
      Status?: undefined;
      RenewalStatus?: undefined;
      Type?: undefined;
      InUse?: undefined;
      Exported?: undefined;
      ExportOption: CertificateExport;
      ManagedBy?: undefined;
      ValidationMethod?: undefined;
      CertificateKeyPairOrigin?: undefined;
      AcmeEndpointArn?: undefined;
      AcmeAccountId?: undefined;
      RootHierarchyType?: undefined;
    }
  | {
      Status?: undefined;
      RenewalStatus?: undefined;
      Type?: undefined;
      InUse?: undefined;
      Exported?: undefined;
      ExportOption?: undefined;
      ManagedBy: CertificateManagedBy;
      ValidationMethod?: undefined;
      CertificateKeyPairOrigin?: undefined;
      AcmeEndpointArn?: undefined;
      AcmeAccountId?: undefined;
      RootHierarchyType?: undefined;
    }
  | {
      Status?: undefined;
      RenewalStatus?: undefined;
      Type?: undefined;
      InUse?: undefined;
      Exported?: undefined;
      ExportOption?: undefined;
      ManagedBy?: undefined;
      ValidationMethod: ValidationMethod;
      CertificateKeyPairOrigin?: undefined;
      AcmeEndpointArn?: undefined;
      AcmeAccountId?: undefined;
      RootHierarchyType?: undefined;
    }
  | {
      Status?: undefined;
      RenewalStatus?: undefined;
      Type?: undefined;
      InUse?: undefined;
      Exported?: undefined;
      ExportOption?: undefined;
      ManagedBy?: undefined;
      ValidationMethod?: undefined;
      CertificateKeyPairOrigin: CertificateKeyPairOrigin;
      AcmeEndpointArn?: undefined;
      AcmeAccountId?: undefined;
      RootHierarchyType?: undefined;
    }
  | {
      Status?: undefined;
      RenewalStatus?: undefined;
      Type?: undefined;
      InUse?: undefined;
      Exported?: undefined;
      ExportOption?: undefined;
      ManagedBy?: undefined;
      ValidationMethod?: undefined;
      CertificateKeyPairOrigin?: undefined;
      AcmeEndpointArn: string;
      AcmeAccountId?: undefined;
      RootHierarchyType?: undefined;
    }
  | {
      Status?: undefined;
      RenewalStatus?: undefined;
      Type?: undefined;
      InUse?: undefined;
      Exported?: undefined;
      ExportOption?: undefined;
      ManagedBy?: undefined;
      ValidationMethod?: undefined;
      CertificateKeyPairOrigin?: undefined;
      AcmeEndpointArn?: undefined;
      AcmeAccountId: string;
      RootHierarchyType?: undefined;
    }
  | {
      Status?: undefined;
      RenewalStatus?: undefined;
      Type?: undefined;
      InUse?: undefined;
      Exported?: undefined;
      ExportOption?: undefined;
      ManagedBy?: undefined;
      ValidationMethod?: undefined;
      CertificateKeyPairOrigin?: undefined;
      AcmeEndpointArn?: undefined;
      AcmeAccountId?: undefined;
      RootHierarchyType: RootHierarchyType;
    };
export type CertificateFilter =
  | {
      CertificateArn: string;
      X509AttributeFilter?: undefined;
      AcmCertificateMetadataFilter?: undefined;
    }
  | {
      CertificateArn?: undefined;
      X509AttributeFilter: X509AttributeFilter;
      AcmCertificateMetadataFilter?: undefined;
    }
  | {
      CertificateArn?: undefined;
      X509AttributeFilter?: undefined;
      AcmCertificateMetadataFilter: AcmCertificateMetadataFilter;
    };
export type CertificateFilterStatement =
  | { And: CertificateFilterStatement[]; Or?: undefined; Not?: undefined; Filter?: undefined }
  | { And?: undefined; Or: CertificateFilterStatement[]; Not?: undefined; Filter?: undefined }
  | { And?: undefined; Or?: undefined; Not: CertificateFilterStatement; Filter?: undefined }
  | { And?: undefined; Or?: undefined; Not?: undefined; Filter: CertificateFilter };
export type SearchMaxResults = number;
export type SearchCertificatesSortBy =
  | "CREATED_AT"
  | "NOT_AFTER"
  | "STATUS"
  | "RENEWAL_STATUS"
  | "EXPORTED"
  | "IN_USE"
  | "NOT_BEFORE"
  | "KEY_ALGORITHM"
  | "TYPE"
  | "CERTIFICATE_ARN"
  | "COMMON_NAME"
  | "REVOKED_AT"
  | "RENEWAL_ELIGIBILITY"
  | "ISSUED_AT"
  | "MANAGED_BY"
  | "EXPORT_OPTION"
  | "VALIDATION_METHOD"
  | "IMPORTED_AT"
  | "ACME_ENDPOINT_ARN"
  | "ACME_ACCOUNT_ID"
  | "CERTIFICATE_KEY_PAIR_ORIGIN"
  | (string & {});
export type SearchCertificatesSortOrder = "ASCENDING" | "DESCENDING" | (string & {});
export interface SearchCertificatesRequest {
  FilterStatement?: CertificateFilterStatement | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  SortBy?: SearchCertificatesSortBy | undefined;
  SortOrder?: SearchCertificatesSortOrder | undefined;
}
export type DomainComponentList = string[];
export interface CustomAttribute {
  ObjectIdentifier?: string | undefined;
  Value?: string | undefined;
}
export type CustomAttributeList = CustomAttribute[];
export interface DistinguishedName {
  CommonName?: string | undefined;
  DomainComponents?: string[] | undefined;
  Country?: string | undefined;
  CustomAttributes?: CustomAttribute[] | undefined;
  DistinguishedNameQualifier?: string | undefined;
  GenerationQualifier?: string | undefined;
  GivenName?: string | undefined;
  Initials?: string | undefined;
  Locality?: string | undefined;
  Organization?: string | undefined;
  OrganizationalUnit?: string | undefined;
  Pseudonym?: string | undefined;
  SerialNumber?: string | undefined;
  State?: string | undefined;
  Surname?: string | undefined;
  Title?: string | undefined;
}
export interface OtherName {
  ObjectIdentifier?: string | undefined;
  Value?: string | undefined;
}
export type GeneralName =
  | {
      DirectoryName: DistinguishedName;
      DnsName?: undefined;
      IpAddress?: undefined;
      OtherName?: undefined;
      RegisteredId?: undefined;
      Rfc822Name?: undefined;
      UniformResourceIdentifier?: undefined;
    }
  | {
      DirectoryName?: undefined;
      DnsName: string;
      IpAddress?: undefined;
      OtherName?: undefined;
      RegisteredId?: undefined;
      Rfc822Name?: undefined;
      UniformResourceIdentifier?: undefined;
    }
  | {
      DirectoryName?: undefined;
      DnsName?: undefined;
      IpAddress: string;
      OtherName?: undefined;
      RegisteredId?: undefined;
      Rfc822Name?: undefined;
      UniformResourceIdentifier?: undefined;
    }
  | {
      DirectoryName?: undefined;
      DnsName?: undefined;
      IpAddress?: undefined;
      OtherName: OtherName;
      RegisteredId?: undefined;
      Rfc822Name?: undefined;
      UniformResourceIdentifier?: undefined;
    }
  | {
      DirectoryName?: undefined;
      DnsName?: undefined;
      IpAddress?: undefined;
      OtherName?: undefined;
      RegisteredId: string;
      Rfc822Name?: undefined;
      UniformResourceIdentifier?: undefined;
    }
  | {
      DirectoryName?: undefined;
      DnsName?: undefined;
      IpAddress?: undefined;
      OtherName?: undefined;
      RegisteredId?: undefined;
      Rfc822Name: string;
      UniformResourceIdentifier?: undefined;
    }
  | {
      DirectoryName?: undefined;
      DnsName?: undefined;
      IpAddress?: undefined;
      OtherName?: undefined;
      RegisteredId?: undefined;
      Rfc822Name?: undefined;
      UniformResourceIdentifier: string;
    };
export type GeneralNameList = GeneralName[];
export interface X509Attributes {
  Issuer?: DistinguishedName | undefined;
  Subject?: DistinguishedName | undefined;
  SubjectAlternativeNames?: GeneralName[] | undefined;
  ExtendedKeyUsages?: ExtendedKeyUsageName[] | undefined;
  KeyAlgorithm?: KeyAlgorithm | undefined;
  KeyUsages?: KeyUsageName[] | undefined;
  SerialNumber?: string | undefined;
  NotAfter?: Date | undefined;
  NotBefore?: Date | undefined;
}
export interface AcmCertificateMetadata {
  CreatedAt?: Date | undefined;
  Exported?: boolean | undefined;
  ImportedAt?: Date | undefined;
  InUse?: boolean | undefined;
  IssuedAt?: Date | undefined;
  RenewalEligibility?: RenewalEligibility | undefined;
  RevokedAt?: Date | undefined;
  Status?: CertificateStatus | undefined;
  RenewalStatus?: RenewalStatus | undefined;
  Type?: CertificateType | undefined;
  ExportOption?: CertificateExport | undefined;
  ManagedBy?: CertificateManagedBy | undefined;
  ValidationMethod?: ValidationMethod | undefined;
  CertificateKeyPairOrigin?: CertificateKeyPairOrigin | undefined;
  AcmeEndpointArn?: string | undefined;
  AcmeAccountId?: string | undefined;
  CertificateUsage?: CertificateUsage | undefined;
  RootHierarchyType?: RootHierarchyType | undefined;
}
export type CertificateMetadata = { AcmCertificateMetadata: AcmCertificateMetadata };
export interface CertificateSearchResult {
  CertificateArn?: string | undefined;
  X509Attributes?: X509Attributes | undefined;
  CertificateMetadata?: CertificateMetadata | undefined;
}
export type CertificateSearchResultList = CertificateSearchResult[];
export interface SearchCertificatesResponse {
  Results?: CertificateSearchResult[] | undefined;
  NextToken?: string | undefined;
}
export type InventoryFilterStatementList = InventoryFilterStatement[];
export type MaterialType = "X509_CERTIFICATE" | (string & {});
export type InventoryAccountId = string;
export type InventoryRegion = string;
export type InventoryKeyAlgorithm =
  | "RSA_1024"
  | "RSA_2048"
  | "RSA_3072"
  | "RSA_4096"
  | "EC_prime256v1"
  | "EC_secp384r1"
  | "EC_secp521r1"
  | "ED25519"
  | "ED448"
  | "OTHER"
  | (string & {});
export type InventoryUsageStatus = "IN_USE" | "NOT_IN_USE" | (string & {});
export type InventoryIssuerDn = string;
export type DomainMatch = "EQUALS" | "IN_DOMAIN" | "CONTAINS" | (string & {});
export interface DomainPredicate {
  Value: string;
  Match: DomainMatch;
}
export interface InventoryTimeRange {
  After?: Date | undefined;
  Before?: Date | undefined;
}
export type AcmCertificateArnMatch = "CURRENT" | "ANY" | (string & {});
export interface AcmCertificateArnPredicate {
  Value: string;
  Match: AcmCertificateArnMatch;
}
export type PrivateCaCertificateArn = string;
export type PrivateCaCertificateAuthorityRelationship =
  | "ISSUED_BY"
  | "CA_CERTIFICATE"
  | (string & {});
export interface PrivateCaCertificateAuthorityArnPredicate {
  Value: string;
  Relationship: PrivateCaCertificateAuthorityRelationship;
}
export type InventorySignatureAlgorithm = string;
export type InventoryFilterPredicate =
  | {
      Identifier: string;
      MaterialType?: undefined;
      AccountId?: undefined;
      Region?: undefined;
      IssuanceType?: undefined;
      KeyAlgorithm?: undefined;
      UsageStatus?: undefined;
      Issuer?: undefined;
      Domain?: undefined;
      NotAfter?: undefined;
      RelatedResourceType?: undefined;
      HighestFindingSeverity?: undefined;
      AcmCertificateArn?: undefined;
      PcaCertificateArn?: undefined;
      PcaCertificateAuthorityArn?: undefined;
      IssuerWords?: undefined;
      SignatureAlgorithm?: undefined;
    }
  | {
      Identifier?: undefined;
      MaterialType: MaterialType;
      AccountId?: undefined;
      Region?: undefined;
      IssuanceType?: undefined;
      KeyAlgorithm?: undefined;
      UsageStatus?: undefined;
      Issuer?: undefined;
      Domain?: undefined;
      NotAfter?: undefined;
      RelatedResourceType?: undefined;
      HighestFindingSeverity?: undefined;
      AcmCertificateArn?: undefined;
      PcaCertificateArn?: undefined;
      PcaCertificateAuthorityArn?: undefined;
      IssuerWords?: undefined;
      SignatureAlgorithm?: undefined;
    }
  | {
      Identifier?: undefined;
      MaterialType?: undefined;
      AccountId: string;
      Region?: undefined;
      IssuanceType?: undefined;
      KeyAlgorithm?: undefined;
      UsageStatus?: undefined;
      Issuer?: undefined;
      Domain?: undefined;
      NotAfter?: undefined;
      RelatedResourceType?: undefined;
      HighestFindingSeverity?: undefined;
      AcmCertificateArn?: undefined;
      PcaCertificateArn?: undefined;
      PcaCertificateAuthorityArn?: undefined;
      IssuerWords?: undefined;
      SignatureAlgorithm?: undefined;
    }
  | {
      Identifier?: undefined;
      MaterialType?: undefined;
      AccountId?: undefined;
      Region: string;
      IssuanceType?: undefined;
      KeyAlgorithm?: undefined;
      UsageStatus?: undefined;
      Issuer?: undefined;
      Domain?: undefined;
      NotAfter?: undefined;
      RelatedResourceType?: undefined;
      HighestFindingSeverity?: undefined;
      AcmCertificateArn?: undefined;
      PcaCertificateArn?: undefined;
      PcaCertificateAuthorityArn?: undefined;
      IssuerWords?: undefined;
      SignatureAlgorithm?: undefined;
    }
  | {
      Identifier?: undefined;
      MaterialType?: undefined;
      AccountId?: undefined;
      Region?: undefined;
      IssuanceType: IssuanceType;
      KeyAlgorithm?: undefined;
      UsageStatus?: undefined;
      Issuer?: undefined;
      Domain?: undefined;
      NotAfter?: undefined;
      RelatedResourceType?: undefined;
      HighestFindingSeverity?: undefined;
      AcmCertificateArn?: undefined;
      PcaCertificateArn?: undefined;
      PcaCertificateAuthorityArn?: undefined;
      IssuerWords?: undefined;
      SignatureAlgorithm?: undefined;
    }
  | {
      Identifier?: undefined;
      MaterialType?: undefined;
      AccountId?: undefined;
      Region?: undefined;
      IssuanceType?: undefined;
      KeyAlgorithm: InventoryKeyAlgorithm;
      UsageStatus?: undefined;
      Issuer?: undefined;
      Domain?: undefined;
      NotAfter?: undefined;
      RelatedResourceType?: undefined;
      HighestFindingSeverity?: undefined;
      AcmCertificateArn?: undefined;
      PcaCertificateArn?: undefined;
      PcaCertificateAuthorityArn?: undefined;
      IssuerWords?: undefined;
      SignatureAlgorithm?: undefined;
    }
  | {
      Identifier?: undefined;
      MaterialType?: undefined;
      AccountId?: undefined;
      Region?: undefined;
      IssuanceType?: undefined;
      KeyAlgorithm?: undefined;
      UsageStatus: InventoryUsageStatus;
      Issuer?: undefined;
      Domain?: undefined;
      NotAfter?: undefined;
      RelatedResourceType?: undefined;
      HighestFindingSeverity?: undefined;
      AcmCertificateArn?: undefined;
      PcaCertificateArn?: undefined;
      PcaCertificateAuthorityArn?: undefined;
      IssuerWords?: undefined;
      SignatureAlgorithm?: undefined;
    }
  | {
      Identifier?: undefined;
      MaterialType?: undefined;
      AccountId?: undefined;
      Region?: undefined;
      IssuanceType?: undefined;
      KeyAlgorithm?: undefined;
      UsageStatus?: undefined;
      Issuer: string;
      Domain?: undefined;
      NotAfter?: undefined;
      RelatedResourceType?: undefined;
      HighestFindingSeverity?: undefined;
      AcmCertificateArn?: undefined;
      PcaCertificateArn?: undefined;
      PcaCertificateAuthorityArn?: undefined;
      IssuerWords?: undefined;
      SignatureAlgorithm?: undefined;
    }
  | {
      Identifier?: undefined;
      MaterialType?: undefined;
      AccountId?: undefined;
      Region?: undefined;
      IssuanceType?: undefined;
      KeyAlgorithm?: undefined;
      UsageStatus?: undefined;
      Issuer?: undefined;
      Domain: DomainPredicate;
      NotAfter?: undefined;
      RelatedResourceType?: undefined;
      HighestFindingSeverity?: undefined;
      AcmCertificateArn?: undefined;
      PcaCertificateArn?: undefined;
      PcaCertificateAuthorityArn?: undefined;
      IssuerWords?: undefined;
      SignatureAlgorithm?: undefined;
    }
  | {
      Identifier?: undefined;
      MaterialType?: undefined;
      AccountId?: undefined;
      Region?: undefined;
      IssuanceType?: undefined;
      KeyAlgorithm?: undefined;
      UsageStatus?: undefined;
      Issuer?: undefined;
      Domain?: undefined;
      NotAfter: InventoryTimeRange;
      RelatedResourceType?: undefined;
      HighestFindingSeverity?: undefined;
      AcmCertificateArn?: undefined;
      PcaCertificateArn?: undefined;
      PcaCertificateAuthorityArn?: undefined;
      IssuerWords?: undefined;
      SignatureAlgorithm?: undefined;
    }
  | {
      Identifier?: undefined;
      MaterialType?: undefined;
      AccountId?: undefined;
      Region?: undefined;
      IssuanceType?: undefined;
      KeyAlgorithm?: undefined;
      UsageStatus?: undefined;
      Issuer?: undefined;
      Domain?: undefined;
      NotAfter?: undefined;
      RelatedResourceType: RelatedResourceType;
      HighestFindingSeverity?: undefined;
      AcmCertificateArn?: undefined;
      PcaCertificateArn?: undefined;
      PcaCertificateAuthorityArn?: undefined;
      IssuerWords?: undefined;
      SignatureAlgorithm?: undefined;
    }
  | {
      Identifier?: undefined;
      MaterialType?: undefined;
      AccountId?: undefined;
      Region?: undefined;
      IssuanceType?: undefined;
      KeyAlgorithm?: undefined;
      UsageStatus?: undefined;
      Issuer?: undefined;
      Domain?: undefined;
      NotAfter?: undefined;
      RelatedResourceType?: undefined;
      HighestFindingSeverity: CertificateHealthSeverity;
      AcmCertificateArn?: undefined;
      PcaCertificateArn?: undefined;
      PcaCertificateAuthorityArn?: undefined;
      IssuerWords?: undefined;
      SignatureAlgorithm?: undefined;
    }
  | {
      Identifier?: undefined;
      MaterialType?: undefined;
      AccountId?: undefined;
      Region?: undefined;
      IssuanceType?: undefined;
      KeyAlgorithm?: undefined;
      UsageStatus?: undefined;
      Issuer?: undefined;
      Domain?: undefined;
      NotAfter?: undefined;
      RelatedResourceType?: undefined;
      HighestFindingSeverity?: undefined;
      AcmCertificateArn: AcmCertificateArnPredicate;
      PcaCertificateArn?: undefined;
      PcaCertificateAuthorityArn?: undefined;
      IssuerWords?: undefined;
      SignatureAlgorithm?: undefined;
    }
  | {
      Identifier?: undefined;
      MaterialType?: undefined;
      AccountId?: undefined;
      Region?: undefined;
      IssuanceType?: undefined;
      KeyAlgorithm?: undefined;
      UsageStatus?: undefined;
      Issuer?: undefined;
      Domain?: undefined;
      NotAfter?: undefined;
      RelatedResourceType?: undefined;
      HighestFindingSeverity?: undefined;
      AcmCertificateArn?: undefined;
      PcaCertificateArn: string;
      PcaCertificateAuthorityArn?: undefined;
      IssuerWords?: undefined;
      SignatureAlgorithm?: undefined;
    }
  | {
      Identifier?: undefined;
      MaterialType?: undefined;
      AccountId?: undefined;
      Region?: undefined;
      IssuanceType?: undefined;
      KeyAlgorithm?: undefined;
      UsageStatus?: undefined;
      Issuer?: undefined;
      Domain?: undefined;
      NotAfter?: undefined;
      RelatedResourceType?: undefined;
      HighestFindingSeverity?: undefined;
      AcmCertificateArn?: undefined;
      PcaCertificateArn?: undefined;
      PcaCertificateAuthorityArn: PrivateCaCertificateAuthorityArnPredicate;
      IssuerWords?: undefined;
      SignatureAlgorithm?: undefined;
    }
  | {
      Identifier?: undefined;
      MaterialType?: undefined;
      AccountId?: undefined;
      Region?: undefined;
      IssuanceType?: undefined;
      KeyAlgorithm?: undefined;
      UsageStatus?: undefined;
      Issuer?: undefined;
      Domain?: undefined;
      NotAfter?: undefined;
      RelatedResourceType?: undefined;
      HighestFindingSeverity?: undefined;
      AcmCertificateArn?: undefined;
      PcaCertificateArn?: undefined;
      PcaCertificateAuthorityArn?: undefined;
      IssuerWords: string;
      SignatureAlgorithm?: undefined;
    }
  | {
      Identifier?: undefined;
      MaterialType?: undefined;
      AccountId?: undefined;
      Region?: undefined;
      IssuanceType?: undefined;
      KeyAlgorithm?: undefined;
      UsageStatus?: undefined;
      Issuer?: undefined;
      Domain?: undefined;
      NotAfter?: undefined;
      RelatedResourceType?: undefined;
      HighestFindingSeverity?: undefined;
      AcmCertificateArn?: undefined;
      PcaCertificateArn?: undefined;
      PcaCertificateAuthorityArn?: undefined;
      IssuerWords?: undefined;
      SignatureAlgorithm: string;
    };
export type InventoryFilterStatement =
  | { And: InventoryFilterStatement[]; Or?: undefined; Not?: undefined; Filter?: undefined }
  | { And?: undefined; Or: InventoryFilterStatement[]; Not?: undefined; Filter?: undefined }
  | { And?: undefined; Or?: undefined; Not: InventoryFilterStatement; Filter?: undefined }
  | { And?: undefined; Or?: undefined; Not?: undefined; Filter: InventoryFilterPredicate };
export type SortField =
  | "NOT_AFTER"
  | "NOT_BEFORE"
  | "USAGE_COUNT"
  | "SUBJECT"
  | "HIGHEST_FINDING_SEVERITY"
  | (string & {});
export type InventorySortOrder = "ASCENDING" | "DESCENDING" | (string & {});
export interface SearchInventoryInput {
  Filter?: InventoryFilterStatement | undefined;
  SortBy?: SortField | undefined;
  SortOrder?: InventorySortOrder | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ValidityWindow {
  NotBefore: Date;
  NotAfter: Date;
}
export type IdentityIdentifierList = string[];
export interface InventoryCertificateIdentity {
  Subject?: string | undefined;
  Identifiers: string[];
  HasAdditionalIdentifiers?: boolean | undefined;
}
export type FindingCount = number;
export interface FindingCounts {
  Critical: number;
  High: number;
  Medium: number;
  Low: number;
  Informational: number;
}
export type SubjectAlternativeNameList = string[];
export type KeySizeBits = number;
export interface InventoryX509Details {
  Issuer: string;
  SerialNumber: string;
  NotBefore: Date;
  NotAfter: Date;
  SubjectAlternativeNames: string[];
  KeyAlgorithm: InventoryKeyAlgorithm;
  IssuanceType: IssuanceType;
  SignatureAlgorithm?: string | undefined;
  KeySizeBits?: number | undefined;
}
export interface InventoryCertificate {
  Identifier: string;
  MaterialType: MaterialType;
  Validity: ValidityWindow;
  Identity: InventoryCertificateIdentity;
  UsageCount: number;
  FindingCounts?: FindingCounts | undefined;
  X509Details?: InventoryX509Details | undefined;
  HighestFindingSeverity?: CertificateHealthSeverity | undefined;
  RelatedResourceCount?: number | undefined;
}
export type InventoryCertificateList = InventoryCertificate[];
export interface SearchInventoryOutput {
  Certificates: InventoryCertificate[];
  NextToken?: string | undefined;
  TotalCount: number;
  TotalCountRelation: TotalCountRelation;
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
export interface UpdateAcmeDomainValidationRequest {
  AcmeDomainValidationArn: string;
  PrevalidationOptions?: PrevalidationOptions | undefined;
}
export interface UpdateAcmeDomainValidationResponse {}
export interface UpdateAcmeEndpointRequest {
  AcmeEndpointArn: string;
  AuthorizationBehavior?: AcmeAuthorizationBehavior | undefined;
  Contact?: AcmeContact | undefined;
  CertificateAuthority?: CertificateAuthority | undefined;
}
export interface UpdateAcmeEndpointResponse {}
export interface UpdateCertificateOptionsRequest {
  CertificateArn: string;
  Options: CertificateOptions;
}
export interface UpdateCertificateOptionsResponse {}
export type PrivateCaCertificateAuthorityStatus =
  | "CREATING"
  | "PENDING_CERTIFICATE"
  | "ACTIVE"
  | "DELETED"
  | "DISABLED"
  | "EXPIRED"
  | "FAILED"
  | (string & {});
export type PrivateCaBoolean = boolean;
export type PrivateCaS3ObjectAcl = "PUBLIC_READ" | "BUCKET_OWNER_FULL_CONTROL" | (string & {});
export interface PrivateCaCrlDistributionPointExtensionConfiguration {
  OmitExtension: boolean;
}
export type PrivateCaCrlType = "COMPLETE" | "PARTITIONED" | (string & {});
export interface PrivateCaCrlConfiguration {
  Enabled: boolean;
  ExpirationInDays?: number | undefined;
  CustomCname?: string | undefined;
  S3ObjectAcl?: PrivateCaS3ObjectAcl | undefined;
  CrlDistributionPointExtensionConfiguration?:
    | PrivateCaCrlDistributionPointExtensionConfiguration
    | undefined;
  CrlType?: PrivateCaCrlType | undefined;
  CustomPath?: string | undefined;
}
export interface PrivateCaOcspConfiguration {
  Enabled: boolean;
  OcspCustomCname?: string | undefined;
}
export interface PrivateCaRevocationConfiguration {
  CrlConfiguration?: PrivateCaCrlConfiguration | undefined;
  OcspConfiguration?: PrivateCaOcspConfiguration | undefined;
}
export interface UpdateMemberCertificateAuthorityInput {
  CertificateAuthorityArn: string;
  Status?: PrivateCaCertificateAuthorityStatus | undefined;
  RevocationConfiguration?: PrivateCaRevocationConfiguration | undefined;
}
export interface UpdateMemberCertificateAuthorityOutput {}
export type AcmCertificateExport = "ENABLED" | "DISABLED" | (string & {});
export type AcmValidationMethod = "EMAIL" | "DNS" | "HTTP" | (string & {});
export interface AcmCertificateOptions {
  Export?: AcmCertificateExport | undefined;
  ValidationMethod?: AcmValidationMethod | undefined;
}
export interface UpdateMemberCertificateOptionsInput {
  CertificateArn: string;
  Options: AcmCertificateOptions;
}
export interface UpdateMemberCertificateOptionsOutput {}
export type AvailabilityErrorMessage = string;
export type CoralAvailabilityThrottlingReason = string;
export type CoralAvailabilityThrottledResource = string;
export interface ThrottlingReason {
  reason?: string | undefined;
  resource?: string | undefined;
}
export type ThrottlingReasonList = ThrottlingReason[];
export type ValidationExceptionMessage = string;
export type ServiceErrorMessage = string;
export type AddTagsToCertificateError =
  | InvalidArnException
  | InvalidParameterException
  | InvalidTagException
  | ResourceNotFoundException
  | TagPolicyException
  | ThrottlingException
  | TooManyTagsException
  | ValidationException
  | CommonErrors;
/**
 * Adds one or more tags to an ACM certificate. Tags are labels that you can use to identify and organize your Amazon Web Services resources. Each tag consists of a `key` and an optional `value`. You specify the certificate on input by its Amazon Resource Name (ARN). You specify the tag by using a key-value pair.
 *
 * This action applies only to the `certificate` resource type. For all other ACM resource types, use TagResource instead.
 *
 * You can apply a tag to just one certificate if you want to identify a specific characteristic of that certificate, or you can apply the same tag to multiple certificates if you want to filter for a common relationship among those certificates. Similarly, you can apply the same tag to multiple resources if you want to specify a relationship among those resources. For example, you can add the same tag to an ACM certificate and an Elastic Load Balancing load balancer to indicate that they are both used by the same website. For more information, see Tagging ACM certificates.
 *
 * To remove one or more tags, use the RemoveTagsFromCertificate action. To view all of the tags that have been applied to the certificate, use the ListTagsForCertificate action.
 */
export const addTagsToCertificate: API.OperationMethod<
  AddTagsToCertificateRequest & RegionInput,
  AddTagsToCertificateResponse,
  AddTagsToCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c1, 0) as any as S.Schema<AddTagsToCertificateRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<AddTagsToCertificateResponse>,
  errors: [
    InvalidArnException,
    InvalidParameterException,
    InvalidTagException,
    ResourceNotFoundException,
    TagPolicyException,
    ThrottlingException,
    TooManyTagsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddTagsToCertificate",
  telemetry: TELEMETRY,
  span: "AddTagsToCertificate",
}));

export type CreateAcmeDomainValidationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a domain validation for an ACME endpoint. Domain validations authorize the endpoint to issue certificates for specified domain names. You configure prevalidation to prove domain ownership.
 */
export const createAcmeDomainValidation: API.OperationMethod<
  CreateAcmeDomainValidationRequest & RegionInput,
  CreateAcmeDomainValidationResponse,
  CreateAcmeDomainValidationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c4, 0) as any as S.Schema<CreateAcmeDomainValidationRequest>,
  output: __S(129, __c4, 1) as any as S.Schema<CreateAcmeDomainValidationResponse>,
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
  operationName: "CreateAcmeDomainValidation",
  telemetry: TELEMETRY,
  span: "CreateAcmeDomainValidation",
}));

export type CreateAcmeEndpointError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an ACME endpoint, which is a managed ACME server with a unique endpoint URL. After creation, ACME clients can use the endpoint URL to automate certificate issuance using the ACME protocol.
 */
export const createAcmeEndpoint: API.OperationMethod<
  CreateAcmeEndpointRequest & RegionInput,
  CreateAcmeEndpointResponse,
  CreateAcmeEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c7, 0) as any as S.Schema<CreateAcmeEndpointRequest>,
  output: __S(225, __c7, 1) as any as S.Schema<CreateAcmeEndpointResponse>,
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
  operationName: "CreateAcmeEndpoint",
  telemetry: TELEMETRY,
  span: "CreateAcmeEndpoint",
}));

export type CreateAcmeExternalAccountBindingError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an external account binding (EAB) for an ACME endpoint. An EAB provides credentials that authorize an ACME client to register an account with the endpoint. Each EAB is associated with an IAM role that controls what certificate operations the ACME client can perform.
 */
export const createAcmeExternalAccountBinding: API.OperationMethod<
  CreateAcmeExternalAccountBindingRequest & RegionInput,
  CreateAcmeExternalAccountBindingResponse,
  CreateAcmeExternalAccountBindingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(321, __c10, 1) as any as S.Schema<CreateAcmeExternalAccountBindingRequest>,
  output: __S(352, __c11, 0) as any as S.Schema<CreateAcmeExternalAccountBindingResponse>,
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
  operationName: "CreateAcmeExternalAccountBinding",
  telemetry: TELEMETRY,
  span: "CreateAcmeExternalAccountBinding",
}));

export type DeleteAcmeDomainValidationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a domain validation. After deletion, the ACME endpoint can no longer issue certificates for the associated domain.
 */
export const deleteAcmeDomainValidation: API.OperationMethod<
  DeleteAcmeDomainValidationRequest & RegionInput,
  DeleteAcmeDomainValidationResponse,
  DeleteAcmeDomainValidationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c13, 0) as any as S.Schema<DeleteAcmeDomainValidationRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<DeleteAcmeDomainValidationResponse>,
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
  operationName: "DeleteAcmeDomainValidation",
  telemetry: TELEMETRY,
  span: "DeleteAcmeDomainValidation",
}));

export type DeleteAcmeEndpointError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an ACME endpoint. After deletion, the endpoint URL is no longer accessible and ACME clients cannot issue certificates through it. Any existing external account bindings and domain validations associated with the endpoint are also deleted.
 */
export const deleteAcmeEndpoint: API.OperationMethod<
  DeleteAcmeEndpointRequest & RegionInput,
  DeleteAcmeEndpointResponse,
  DeleteAcmeEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c14, 0) as any as S.Schema<DeleteAcmeEndpointRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<DeleteAcmeEndpointResponse>,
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
  operationName: "DeleteAcmeEndpoint",
  telemetry: TELEMETRY,
  span: "DeleteAcmeEndpoint",
}));

export type DeleteAcmeExternalAccountBindingError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an external account binding. Previously fetched credentials for this binding will no longer be usable for account registration. A deleted binding cannot be recovered.
 */
export const deleteAcmeExternalAccountBinding: API.OperationMethod<
  DeleteAcmeExternalAccountBindingRequest & RegionInput,
  DeleteAcmeExternalAccountBindingResponse,
  DeleteAcmeExternalAccountBindingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c15, 0) as any as S.Schema<DeleteAcmeExternalAccountBindingRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<DeleteAcmeExternalAccountBindingResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAcmeExternalAccountBinding",
  telemetry: TELEMETRY,
  span: "DeleteAcmeExternalAccountBinding",
}));

export type DeleteCertificateError =
  | AccessDeniedException
  | ConflictException
  | InvalidArnException
  | ResourceInUseException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a certificate and its associated private key. If this action succeeds, the certificate is not available for use by Amazon Web Services services integrated with ACM. Deleting a certificate is eventually consistent. The may be a short delay before the certificate no longer appears in the list that can be displayed by calling the ListCertificates action or be retrieved by calling the GetCertificate action.
 *
 * You cannot delete an ACM certificate that is being used by another Amazon Web Services service. To delete a certificate that is in use, you must first remove the certificate association using the console or the CLI for the associated service.
 *
 * Deleting a certificate issued by a private certificate authority (CA) has no effect on the CA. You will continue to be charged for the CA until it is deleted. For more information, see Deleting Your Private CA in the *Private Certificate Authority User Guide*.
 *
 * You cannot delete a certificate with a `CertificateKeyPairOrigin` of `ACME`. ACM automatically deletes these certificates 1 year after they expire.
 *
 * Deleting a certificate issued by a private certificate authority (CA) has no effect on the CA. You will continue to be charged for the CA until it is deleted. For more information, see Deleting your private CA in the *Amazon Web Services Private Certificate Authority User Guide*.
 */
export const deleteCertificate: API.OperationMethod<
  DeleteCertificateRequest & RegionInput,
  DeleteCertificateResponse,
  DeleteCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c16, 0) as any as S.Schema<DeleteCertificateRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<DeleteCertificateResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InvalidArnException,
    ResourceInUseException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteCertificate",
  telemetry: TELEMETRY,
  span: "DeleteCertificate",
}));

export type DeleteMemberCertificateError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an AWS Certificate Manager (ACM) certificate in a member account of the caller's organization. ACM applies
 * the rules of its DeleteCertificate operation, including when it cannot delete a certificate. For details, see
 * DeleteCertificate in the AWS Certificate Manager API Reference.
 *
 * The caller must be the organization's management account or its delegated administrator, Certificate actions for
 * organizations must be on, and the call must be made in the organization's home Region. For every check and error,
 * see RenewMemberCertificate.
 */
export const deleteMemberCertificate: API.OperationMethod<
  DeleteMemberCertificateInput & RegionInput,
  DeleteMemberCertificateOutput,
  DeleteMemberCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c17, 0) as any as S.Schema<DeleteMemberCertificateInput>,
  output: __S(96, __c3, 0) as any as S.Schema<DeleteMemberCertificateOutput>,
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
  operationName: "DeleteMemberCertificate",
  telemetry: TELEMETRY,
  span: "DeleteMemberCertificate",
}));

export type DeleteMemberCertificateAuthorityError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a private certificate authority (CA) in a member account of the caller's organization. AWS Private
 * Certificate Authority (AWS Private CA) applies the rules of its DeleteCertificateAuthority operation, including
 * which CA states can be deleted and how long a deleted CA can be restored. For details, see
 * DeleteCertificateAuthority in the AWS Private CA API Reference.
 *
 * The caller must be the organization's management account or its delegated administrator, Certificate actions for
 * organizations must be on, and the call must be made in the organization's home Region. For every check and error,
 * see UpdateMemberCertificateAuthority.
 */
export const deleteMemberCertificateAuthority: API.OperationMethod<
  DeleteMemberCertificateAuthorityInput & RegionInput,
  DeleteMemberCertificateAuthorityOutput,
  DeleteMemberCertificateAuthorityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(576, __c18, 0) as any as S.Schema<DeleteMemberCertificateAuthorityInput>,
  output: __S(96, __c3, 0) as any as S.Schema<DeleteMemberCertificateAuthorityOutput>,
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
  operationName: "DeleteMemberCertificateAuthority",
  telemetry: TELEMETRY,
  span: "DeleteMemberCertificateAuthority",
}));

export type DescribeAcmeAccountError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns detailed metadata about the specified ACME account, including its status, public key thumbprint, and associated external account binding.
 */
export const describeAcmeAccount: API.OperationMethod<
  DescribeAcmeAccountRequest & RegionInput,
  DescribeAcmeAccountResponse,
  DescribeAcmeAccountError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c19, 0) as any as S.Schema<DescribeAcmeAccountRequest>,
  output: __S(609, __c19, 1) as any as S.Schema<DescribeAcmeAccountResponse>,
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
  operationName: "DescribeAcmeAccount",
  telemetry: TELEMETRY,
  span: "DescribeAcmeAccount",
}));

export type DescribeAcmeDomainValidationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns detailed metadata about the specified domain validation, including its status, domain scope, and DNS resource records required for validation.
 */
export const describeAcmeDomainValidation: API.OperationMethod<
  DescribeAcmeDomainValidationRequest & RegionInput,
  DescribeAcmeDomainValidationResponse,
  DescribeAcmeDomainValidationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(704, __c22, 0) as any as S.Schema<DescribeAcmeDomainValidationRequest>,
  output: __S(705, __c22, 1) as any as S.Schema<DescribeAcmeDomainValidationResponse>,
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
  operationName: "DescribeAcmeDomainValidation",
  telemetry: TELEMETRY,
  span: "DescribeAcmeDomainValidation",
}));

export type DescribeAcmeEndpointError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns detailed metadata about the specified ACME endpoint, including its status, URL, authorization behavior, and certificate authority configuration.
 */
export const describeAcmeEndpoint: API.OperationMethod<
  DescribeAcmeEndpointRequest & RegionInput,
  DescribeAcmeEndpointResponse,
  DescribeAcmeEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c25, 0) as any as S.Schema<DescribeAcmeEndpointRequest>,
  output: __S(801, __c25, 1) as any as S.Schema<DescribeAcmeEndpointResponse>,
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
  operationName: "DescribeAcmeEndpoint",
  telemetry: TELEMETRY,
  span: "DescribeAcmeEndpoint",
}));

export type DescribeAcmeExternalAccountBindingError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns detailed metadata about the specified external account binding, including the associated IAM role, expiration time, and usage history.
 */
export const describeAcmeExternalAccountBinding: API.OperationMethod<
  DescribeAcmeExternalAccountBindingRequest & RegionInput,
  DescribeAcmeExternalAccountBindingResponse,
  DescribeAcmeExternalAccountBindingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(864, __c27, 0) as any as S.Schema<DescribeAcmeExternalAccountBindingRequest>,
  output: __S(352, __c11, 0) as any as S.Schema<DescribeAcmeExternalAccountBindingResponse>,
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
  operationName: "DescribeAcmeExternalAccountBinding",
  telemetry: TELEMETRY,
  span: "DescribeAcmeExternalAccountBinding",
}));

export type DescribeCertificateError =
  | InvalidArnException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Returns detailed metadata about the specified ACM certificate.
 *
 * If you have just created a certificate using the `RequestCertificate` action, there is a delay of several seconds before you can retrieve information about it.
 */
export const describeCertificate: API.OperationMethod<
  DescribeCertificateRequest & RegionInput,
  DescribeCertificateResponse,
  DescribeCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(896, __c28, 0) as any as S.Schema<DescribeCertificateRequest>,
  output: __S(908, __c28, 12) as any as S.Schema<DescribeCertificateResponse>,
  errors: [InvalidArnException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeCertificate",
  telemetry: TELEMETRY,
  span: "DescribeCertificate",
}));

export type ExportCertificateError =
  | InvalidArnException
  | RequestInProgressException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Exports a private certificate issued by a private certificate authority (CA) or a public certificate for use anywhere. The exported file contains the certificate, the certificate chain, and the encrypted private key associated with the public key that is embedded in the certificate. For security, you must assign a passphrase for the private key when exporting it.
 *
 * For information about exporting and formatting a certificate using the ACM console or CLI, see Export a private certificate and Export a public certificate.
 *
 * ACM public certificates created prior to June 17, 2025 cannot be exported.
 */
export const exportCertificate: API.OperationMethod<
  ExportCertificateRequest & RegionInput,
  ExportCertificateResponse,
  ExportCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(960, __c30, 0) as any as S.Schema<ExportCertificateRequest>,
  output: __S(961, __c30, 1) as any as S.Schema<ExportCertificateResponse>,
  errors: [
    InvalidArnException,
    RequestInProgressException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ExportCertificate",
  telemetry: TELEMETRY,
  span: "ExportCertificate",
}));

export type GetAccountConfigurationError =
  | AccessDeniedException
  | ThrottlingException
  | CommonErrors;
/**
 * Returns the account configuration options associated with an Amazon Web Services account.
 */
export const getAccountConfiguration: API.OperationMethod<
  GetAccountConfigurationRequest & RegionInput,
  GetAccountConfigurationResponse,
  GetAccountConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(992, __c31, 0) as any as S.Schema<GetAccountConfigurationRequest>,
  output: __S(993, __c31, 1) as any as S.Schema<GetAccountConfigurationResponse>,
  errors: [AccessDeniedException, ThrottlingException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAccountConfiguration",
  telemetry: TELEMETRY,
  span: "GetAccountConfiguration",
}));

export type GetAcmeExternalAccountBindingCredentialsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the key ID and MAC key credentials for an external account binding. These credentials are used by ACME clients during account registration to bind to the endpoint.
 */
export const getAcmeExternalAccountBindingCredentials: API.OperationMethod<
  GetAcmeExternalAccountBindingCredentialsRequest & RegionInput,
  GetAcmeExternalAccountBindingCredentialsResponse,
  GetAcmeExternalAccountBindingCredentialsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1056, __c33, 0) as any as S.Schema<GetAcmeExternalAccountBindingCredentialsRequest>,
  output: __S(1057, __c33, 1) as any as S.Schema<GetAcmeExternalAccountBindingCredentialsResponse>,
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
  operationName: "GetAcmeExternalAccountBindingCredentials",
  telemetry: TELEMETRY,
  span: "GetAcmeExternalAccountBindingCredentials",
}));

export type GetCertificateError =
  | InvalidArnException
  | RequestInProgressException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a certificate and its certificate chain. The certificate may be either a public or private certificate issued using the ACM `RequestCertificate` action, or a certificate imported into ACM using the `ImportCertificate` action. The chain consists of the certificate of the issuing CA and the intermediate certificates of any other subordinate CAs. All of the certificates are base64 encoded. You can use OpenSSL to decode the certificates and inspect individual fields.
 */
export const getCertificate: API.OperationMethod<
  GetCertificateRequest & RegionInput,
  GetCertificateResponse,
  GetCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1088, __c34, 0) as any as S.Schema<GetCertificateRequest>,
  output: __S(1089, __c34, 1) as any as S.Schema<GetCertificateResponse>,
  errors: [
    InvalidArnException,
    RequestInProgressException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCertificate",
  telemetry: TELEMETRY,
  span: "GetCertificate",
}));

export type GetInventoryConfigurationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Returns the organization's configuration for Certificate inventory for organizations. The certificate inventory is
 * the set of certificates observed in the organization's accounts. The configuration says which Regions and accounts
 * are collected, how long data is kept, and whether collection is on. It also shows how far setup has progressed, the
 * organization's AWS Certificate Manager (ACM) plan (Essentials or Pro), and whether Certificate actions for
 * organizations are on. Certificate actions are the operations that act on certificates and certificate
 * authorities in the organization's member accounts.
 *
 * The caller must be the organization's management account or its delegated administrator. If the caller's account is
 * not in an organization, or the caller is neither of these accounts, the operation returns AccessDeniedException. The
 * message names the unmet condition. Before the first PutInventoryConfiguration call, the operation returns
 * ResourceNotFoundException.
 */
export const getInventoryConfiguration: API.OperationMethod<
  GetInventoryConfigurationInput & RegionInput,
  GetInventoryConfigurationOutput,
  GetInventoryConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1120, __c35, 0) as any as S.Schema<GetInventoryConfigurationInput>,
  output: __S(1161, __c36, 9) as any as S.Schema<GetInventoryConfigurationOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetInventoryConfiguration",
  telemetry: TELEMETRY,
  span: "GetInventoryConfiguration",
}));

export type GetInventoryInsightsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns certificate counts from Certificate inventory for organizations, broken down by the requested aggregates. The
 * certificate inventory is the set of certificates observed in the organization's accounts. An aggregate groups the
 * count by one property, such as Region or key algorithm. Every aggregate except EXPIRY_WINDOW is
 * ranked: it lists groups largest first and omits empty groups.
 *
 * The counts are precomputed, so the response and each aggregate result carry their own UpdatedAt, which can be
 * earlier than the request. For a count under any other filter, use SearchInventory, whose TotalCount is computed at
 * query time.
 *
 * Each aggregate is computed on its own, so one aggregate can be FAILED while the others are COMPLETE. Before the
 * first PutInventoryConfiguration call, and while ProvisioningStatus is ENABLING, the counts might not be computed
 * yet. Until they are, CertificateCount is 0 and UpdatedAt is absent. Ranked aggregates are COMPLETE with an empty
 * Groups list. EXPIRY_WINDOW is FAILED until the first daily EXPIRY_WINDOW computation has run. While Status is
 * DISABLED, retained data is served until retention removes it.
 *
 * The caller must be the organization's management account or its delegated administrator. If the caller's account is
 * not in an organization, or the caller is neither of these accounts, the operation returns AccessDeniedException. The
 * message names the unmet condition. GetInventoryInsights does not return ResourceNotFoundException. Before the first
 * PutInventoryConfiguration call, only the management account can call it; a delegated administrator receives
 * AccessDeniedException.
 *
 * A repeated aggregate returns ValidationException. An entry that selects no aggregate, or more than one, also returns
 * ValidationException.
 */
export const getInventoryInsights: API.OperationMethod<
  GetInventoryInsightsInput & RegionInput,
  GetInventoryInsightsOutput,
  GetInventoryInsightsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1187, __c37, 3) as any as S.Schema<GetInventoryInsightsInput>,
  output: __S(1194, __c37, 10) as any as S.Schema<GetInventoryInsightsOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetInventoryInsights",
  telemetry: TELEMETRY,
  span: "GetInventoryInsights",
}));

export type ImportCertificateError =
  | ConflictException
  | InvalidArnException
  | InvalidParameterException
  | InvalidTagException
  | LimitExceededException
  | ResourceNotFoundException
  | TagPolicyException
  | TooManyTagsException
  | ValidationException
  | CommonErrors;
/**
 * Imports a certificate into Certificate Manager (ACM) to use with services that are integrated with ACM. Note that integrated services allow only certificate types and keys they support to be associated with their resources. Further, their support differs depending on whether the certificate is imported into IAM or into ACM. For more information, see the documentation for each service. For more information about importing certificates into ACM, see Importing Certificates in the *Certificate Manager User Guide*.
 *
 * ACM does not provide managed renewal for certificates that you import.
 *
 * Note the following guidelines when importing third party certificates:
 *
 * - You must enter the private key that matches the certificate you are importing.
 *
 * - The private key must be unencrypted. You cannot import a private key that is protected by a password or a passphrase.
 *
 * - The private key must be no larger than 5 KB (5,120 bytes).
 *
 * - The certificate, private key, and certificate chain must be PEM-encoded.
 *
 * - The current time must be between the `Not Before` and `Not After` certificate fields.
 *
 * - The `Issuer` field must not be empty.
 *
 * - The OCSP authority URL, if present, must not exceed 1000 characters.
 *
 * - To import a new certificate, omit the `CertificateArn` argument. Include this argument only when you want to replace a previously imported certificate.
 *
 * - When you import a certificate by using the CLI, you must specify the certificate, the certificate chain, and the private key by their file names preceded by `fileb://`. For example, you can specify a certificate saved in the `C:\temp` folder as `fileb://C:\temp\certificate_to_import.pem`. If you are making an HTTP or HTTPS Query request, include these arguments as BLOBs.
 *
 * - When you import a certificate by using an SDK, you must specify the certificate, the certificate chain, and the private key files in the manner required by the programming language you're using.
 *
 * - The cryptographic algorithm of an imported certificate must match the algorithm of the signing CA. For example, if the signing CA key type is RSA, then the certificate key type must also be RSA.
 *
 * This operation returns the Amazon Resource Name (ARN) of the imported certificate.
 */
export const importCertificate: API.OperationMethod<
  ImportCertificateRequest & RegionInput,
  ImportCertificateResponse,
  ImportCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1216, __c38, 0) as any as S.Schema<ImportCertificateRequest>,
  output: __S(1248, __c39, 0) as any as S.Schema<ImportCertificateResponse>,
  errors: [
    ConflictException,
    InvalidArnException,
    InvalidParameterException,
    InvalidTagException,
    LimitExceededException,
    ResourceNotFoundException,
    TagPolicyException,
    TooManyTagsException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ImportCertificate",
  telemetry: TELEMETRY,
  span: "ImportCertificate",
}));

export type ListAcmeAccountsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of ACME accounts registered with the specified ACME endpoint. ACME accounts are created when clients use external account binding credentials to register.
 */
export const listAcmeAccounts: API.PaginatedOperationMethod<
  ListAcmeAccountsRequest & RegionInput,
  ListAcmeAccountsResponse,
  ListAcmeAccountsError,
  Credentials | HttpClient.HttpClient,
  AcmeAccountSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1280, __c40, 0) as any as S.Schema<ListAcmeAccountsRequest>,
  output: __S(1282, __c40, 2) as any as S.Schema<ListAcmeAccountsResponse>,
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
  operationName: "ListAcmeAccounts",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "AcmeAccounts",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAcmeAccounts",
})) as any;

export type ListAcmeDomainValidationsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of domain validations for the specified ACME endpoint.
 */
export const listAcmeDomainValidations: API.PaginatedOperationMethod<
  ListAcmeDomainValidationsRequest & RegionInput,
  ListAcmeDomainValidationsResponse,
  ListAcmeDomainValidationsError,
  Credentials | HttpClient.HttpClient,
  AcmeDomainValidationSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1312, __c41, 0) as any as S.Schema<ListAcmeDomainValidationsRequest>,
  output: __S(1314, __c41, 2) as any as S.Schema<ListAcmeDomainValidationsResponse>,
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
  operationName: "ListAcmeDomainValidations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "AcmeDomainValidations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAcmeDomainValidations",
})) as any;

export type ListAcmeEndpointsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of ACME endpoints in your account. Use this operation to view all configured ACME endpoints and their current status.
 */
export const listAcmeEndpoints: API.PaginatedOperationMethod<
  ListAcmeEndpointsRequest & RegionInput,
  ListAcmeEndpointsResponse,
  ListAcmeEndpointsError,
  Credentials | HttpClient.HttpClient,
  AcmeEndpointSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1344, __c42, 0) as any as S.Schema<ListAcmeEndpointsRequest>,
  output: __S(1346, __c42, 2) as any as S.Schema<ListAcmeEndpointsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAcmeEndpoints",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "AcmeEndpoints",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAcmeEndpoints",
})) as any;

export type ListAcmeExternalAccountBindingsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of external account bindings for the specified ACME endpoint.
 */
export const listAcmeExternalAccountBindings: API.PaginatedOperationMethod<
  ListAcmeExternalAccountBindingsRequest & RegionInput,
  ListAcmeExternalAccountBindingsResponse,
  ListAcmeExternalAccountBindingsError,
  Credentials | HttpClient.HttpClient,
  AcmeExternalAccountBindingSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1376, __c43, 0) as any as S.Schema<ListAcmeExternalAccountBindingsRequest>,
  output: __S(1378, __c43, 2) as any as S.Schema<ListAcmeExternalAccountBindingsResponse>,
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
  operationName: "ListAcmeExternalAccountBindings",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ExternalAccountBindings",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAcmeExternalAccountBindings",
})) as any;

export type ListCertificateDomainValidationsError =
  | AccessDeniedException
  | InvalidArgsException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Returns per-domain validation summaries for an ACM certificate. Each summary includes the domain name, the active validation configuration, and the requested validation configuration when a validation method migration is in progress. You can use the results to monitor the progress of an email-to-DNS validation migration and to retrieve the CNAME records required for DNS validation.
 */
export const listCertificateDomainValidations: API.PaginatedOperationMethod<
  ListCertificateDomainValidationsRequest & RegionInput,
  ListCertificateDomainValidationsResponse,
  ListCertificateDomainValidationsError,
  Credentials | HttpClient.HttpClient,
  DomainValidationSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1408, __c44, 0) as any as S.Schema<ListCertificateDomainValidationsRequest>,
  output: __S(1415, __c44, 7) as any as S.Schema<ListCertificateDomainValidationsResponse>,
  errors: [
    AccessDeniedException,
    InvalidArgsException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCertificateDomainValidations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "DomainValidationSummaryList",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCertificateDomainValidations",
})) as any;

export type ListCertificatesError = InvalidArgsException | ValidationException | CommonErrors;
/**
 * Retrieves a list of certificate ARNs and domain names. You can request that only certificates that match a specific status be listed. You can also filter by specific attributes of the certificate. Default filtering returns only `RSA_2048` certificates. For more information, see Filters.
 *
 * By default, this action does not return certificates with a `CertificateKeyPairOrigin` of `ACME`. To include ACME certificates, specify `ACME` in the `CertificateKeyPairOrigins` filter.
 *
 * By default, this action does not return certificates with a `RootHierarchyType` of `N2_AMAZON_MANAGED` or `N2_SFG2_AMAZON_MANAGED`. To list only Amazon N2 certificates, specify one or both of these values in the `RootHierarchyTypes` filter.
 */
export const listCertificates: API.PaginatedOperationMethod<
  ListCertificatesRequest & RegionInput,
  ListCertificatesResponse,
  ListCertificatesError,
  Credentials | HttpClient.HttpClient,
  CertificateSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1441, __c45, 1) as any as S.Schema<ListCertificatesRequest>,
  output: __S(1444, __c45, 4) as any as S.Schema<ListCertificatesResponse>,
  errors: [InvalidArgsException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCertificates",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "CertificateSummaryList",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCertificates",
})) as any;

export type ListInventoryFindingsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the open findings for one certificate. Returns one page of findings and the total number of findings.
 *
 * A finding says that a certificate series has a problem you can fix, and how severe it is. A series is the set of
 * certificates that one AWS Certificate Manager (ACM) certificate holds across renewals and reimports. A certificate's
 * findings are the open findings of every series in which it is a current certificate. A rule that passes or does not apply produces no
 * finding, so a certificate with no problems returns an empty list.
 *
 * Findings are sorted by severity, highest first, and then by RuleId in alphabetical order. Ties are broken in a fixed
 * order that is unique to each finding, so paging returns every finding at least once. A finding can change while you
 * page, for example when its severity rises. Then it is returned again, with its new values, at the top of a later
 * page. Its FindingId does not change, so you can replace the copy you already have.
 *
 * To read the next page, repeat the request with the NextToken from the previous response. Keep the same
 * CertificateIdentifier and Severity. A NextToken from a request with a different CertificateIdentifier or Severity
 * returns ValidationException.
 *
 * Every response also reports the certificate's HighestFindingSeverity. It is NOT_EVALUATED until the certificate's
 * findings have been evaluated.
 *
 * The caller must be the organization's management account or its delegated administrator. If the caller's account is
 * not in an organization, or the caller is neither of these accounts, the operation returns AccessDeniedException. The
 * message names the unmet condition.
 *
 * The operation returns ResourceNotFoundException in two cases, each with its own message:
 * - The inventory is not configured: no PutInventoryConfiguration call has run.
 * - The inventory has no certificate with the identifier.
 *
 * Do not match on the message to tell the cases apart. GetInventoryConfiguration says whether the inventory is
 * configured.
 *
 * Before the first PutInventoryConfiguration call, only the management account can call it; a delegated administrator
 * receives AccessDeniedException.
 */
export const listInventoryFindings: API.PaginatedOperationMethod<
  ListInventoryFindingsInput & RegionInput,
  ListInventoryFindingsOutput,
  ListInventoryFindingsError,
  Credentials | HttpClient.HttpClient,
  InventoryFinding
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1472, __c46, 0) as any as S.Schema<ListInventoryFindingsInput>,
  output: __S(1477, __c46, 5) as any as S.Schema<ListInventoryFindingsOutput>,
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
  operationName: "ListInventoryFindings",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Findings",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListInventoryFindings",
})) as any;

export type ListInventoryRelatedResourcesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the resources that one certificate maps to: AWS Certificate Manager certificates, AWS Private Certificate
 * Authority (AWS Private CA) certificates, and AWS Private CA certificate authorities. Returns one page of related
 * resources and the total number of related resources.
 *
 * Related resources are sorted by ResourceArn, in ascending order. To read the next page, repeat the request with the
 * NextToken from the previous response and the same CertificateIdentifier. A NextToken from a request for a different
 * certificate returns ValidationException.
 *
 * The caller must be the organization's management account or its delegated administrator. If the caller's account is
 * not in an organization, or the caller is neither of these accounts, the operation returns AccessDeniedException. The
 * message names the unmet condition.
 *
 * The operation returns ResourceNotFoundException before the first PutInventoryConfiguration call. Until then, only
 * the management account can call it; a delegated administrator receives AccessDeniedException. It also returns
 * ResourceNotFoundException when the inventory has no certificate with the identifier.
 */
export const listInventoryRelatedResources: API.PaginatedOperationMethod<
  ListInventoryRelatedResourcesInput & RegionInput,
  ListInventoryRelatedResourcesOutput,
  ListInventoryRelatedResourcesError,
  Credentials | HttpClient.HttpClient,
  InventoryRelatedResource
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1504, __c47, 0) as any as S.Schema<ListInventoryRelatedResourcesInput>,
  output: __S(1512, __c47, 8) as any as S.Schema<ListInventoryRelatedResourcesOutput>,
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
  operationName: "ListInventoryRelatedResources",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "RelatedResources",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListInventoryRelatedResources",
})) as any;

export type ListInventoryUsagesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the places where one certificate was observed in use, such as load balancers and Amazon CloudFront
 * distributions. Returns one page of usages and the total number of usages.
 *
 * Usages are sorted by target, in ascending order. To read the next page, repeat the request with the NextToken from
 * the previous response and the same CertificateIdentifier. A NextToken from a request for a different certificate
 * returns ValidationException.
 *
 * The caller must be the organization's management account or its delegated administrator. If the caller's account is
 * not in an organization, or the caller is neither of these accounts, the operation returns AccessDeniedException. The
 * message names the unmet condition.
 *
 * The operation returns ResourceNotFoundException before the first PutInventoryConfiguration call. Until then, only
 * the management account can call it; a delegated administrator receives AccessDeniedException. It also returns
 * ResourceNotFoundException when the inventory has no certificate with the identifier.
 */
export const listInventoryUsages: API.PaginatedOperationMethod<
  ListInventoryUsagesInput & RegionInput,
  ListInventoryUsagesOutput,
  ListInventoryUsagesError,
  Credentials | HttpClient.HttpClient,
  InventoryUsage
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1568, __c49, 0) as any as S.Schema<ListInventoryUsagesInput>,
  output: __S(1576, __c49, 8) as any as S.Schema<ListInventoryUsagesOutput>,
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
  operationName: "ListInventoryUsages",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Usages",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListInventoryUsages",
})) as any;

export type ListTagsForCertificateError =
  | InvalidArnException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists the tags that have been applied to the ACM certificate. Use the certificate's Amazon Resource Name (ARN) to specify the certificate. To add a tag to an ACM certificate, use the AddTagsToCertificate action. To delete a tag, use the RemoveTagsFromCertificate action.
 *
 * This action applies only to the `certificate` resource type. For all other ACM resource types, use ListTagsForResource instead.
 */
export const listTagsForCertificate: API.OperationMethod<
  ListTagsForCertificateRequest & RegionInput,
  ListTagsForCertificateResponse,
  ListTagsForCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1600, __c50, 0) as any as S.Schema<ListTagsForCertificateRequest>,
  output: __S(1632, __c51, 0) as any as S.Schema<ListTagsForCertificateResponse>,
  errors: [InvalidArnException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForCertificate",
  telemetry: TELEMETRY,
  span: "ListTagsForCertificate",
}));

export type ListTagsForResourceError =
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists the tags associated with an ACM resource.
 *
 * Use this action for all ACM resource types except the `certificate` resource type. For certificate resources, use ListTagsForCertificate instead.
 *
 * To add one or more tags, use the TagResource action. To remove one or more tags, use the UntagResource action.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1664, __c52, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(1632, __c51, 0) as any as S.Schema<ListTagsForResourceResponse>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type PutAccountConfigurationError =
  | AccessDeniedException
  | ConflictException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Adds or modifies account-level configurations in ACM.
 *
 * The supported configuration option is `DaysBeforeExpiry`. This option specifies the number of days prior to certificate expiration when ACM starts generating `EventBridge` events. ACM sends one event per day per certificate until the certificate expires. By default, accounts receive events starting 45 days before certificate expiration.
 */
export const putAccountConfiguration: API.OperationMethod<
  PutAccountConfigurationRequest & RegionInput,
  PutAccountConfigurationResponse,
  PutAccountConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1696, __c53, 0) as any as S.Schema<PutAccountConfigurationRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<PutAccountConfigurationResponse>,
  errors: [AccessDeniedException, ConflictException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutAccountConfiguration",
  telemetry: TELEMETRY,
  span: "PutAccountConfiguration",
}));

export type PutInventoryConfigurationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Sets the organization's configuration for Certificate inventory for organizations, and returns it. The certificate
 * inventory is the set of certificates observed in the organization's accounts.
 *
 * The first call with Status ENABLED creates the configuration. The Region of that call becomes the home Region, and
 * later calls must be made there. Setup in the organization's accounts continues after the call returns. To follow it,
 * read ProvisioningStatus with GetInventoryConfiguration.
 *
 * The caller must be the organization's management account or its delegated administrator in AWS Organizations.
 * Otherwise, the operation returns AccessDeniedException. The first call starts the organization's AWS Certificate
 * Manager (ACM) plan (Essentials or Pro), so only the management account can make it. A delegated administrator can
 * make later calls as soon as it is registered.
 *
 * The call does not require that AWS Organizations trusted access is on, that all features are enabled in the
 * organization, or that a delegated administrator is registered. Setup requires them. If a requirement is not met,
 * GetInventoryConfiguration shows ProvisioningStatus FAILED, with a reason code and a message.
 *
 * The operation returns ConflictException for these calls:
 * - A first call with Status DISABLED.
 * - A call from a Region other than the home Region.
 * - A call while a previous change is still being set up, unless it repeats the stored configuration.
 *
 * DataRetentionDays is not kept when you omit it. A call without it sets retention to 90 days, even if a different
 * value is stored.
 *
 * LifecycleManagement turns Certificate actions for organizations on or off. Certificate actions are the operations
 * that act on certificates and certificate authorities in the organization's member accounts. Omit LifecycleManagement
 * to keep the stored value. The first call can turn certificate actions on, and no registered delegated administrator
 * is needed. Status DISABLED also turns certificate actions off. Turning them on while Status is DISABLED returns
 * ValidationException. To follow setup in the member accounts, read LifecycleManagement.ProvisioningStatus with
 * GetInventoryConfiguration.
 *
 * ExpiryNotification sets certificate expiry notifications. Omit it to keep the stored setting, or set Enabled to
 * false to turn notifications off. With Enabled true, Channel and TopicArn are required. The topic must be a standard
 * (non-FIFO) Amazon SNS topic in the management account and the home Region. It must also be in the partition of the
 * endpoint you call. Otherwise, the operation returns ValidationException. Each save with Enabled true verifies the
 * topic again after the call returns. To follow it, read LastDeliveryStatus with GetInventoryConfiguration.
 *
 * A call that repeats the stored configuration returns it, even while a previous change is still being set up. To
 * retry a failed setup, repeat the call with Status ENABLED after ProvisioningStatus is FAILED. With
 * ExpiryNotification Enabled true, a repeated call also verifies the topic again.
 *
 * InventoryTier names the organization's ACM plan: Essentials or Pro. It is optional. Omit it to keep the current
 * plan. While the organization has no plan, such as on the first call, a call with Status ENABLED must name one.
 * Otherwise, it returns ValidationException. With Status ENABLED, the named plan is the plan to subscribe to. The
 * first plan and a higher plan take effect immediately. A lower plan takes effect at the end of the billing period.
 *
 * With Status DISABLED, InventoryTier is ignored. Certificate actions turn off immediately. The plan ends at the end
 * of the billing period, and collection stays on until then. Repeating the DISABLED call before then does not change
 * the plan again. If the organization has no plan, a DISABLED call turns collection off immediately.
 *
 * Until the plan ends, a Status ENABLED call that omits InventoryTier leaves the end in place. To read the scheduled
 * end, use InventoryTierConfiguration.ScheduledChange in GetInventoryConfiguration. A call that names the ending plan
 * returns ConflictException. A call that names the other plan replaces the scheduled end with that plan. A scheduled
 * downgrade cannot be taken back either. While one is scheduled, a call that names the plan in effect returns
 * ConflictException.
 *
 * Only the management account can start, change, or end the plan. A delegated administrator call that would do so
 * returns AccessDeniedException. A delegated administrator call succeeds when it omits InventoryTier or names the plan
 * last requested. While the plan is scheduled to end, there is no requested plan, so a delegated administrator call
 * that names any plan returns AccessDeniedException. The response does not include the plan. Read
 * InventoryTierConfiguration with GetInventoryConfiguration, which can take a few seconds to show a change.
 */
export const putInventoryConfiguration: API.OperationMethod<
  PutInventoryConfigurationInput & RegionInput,
  PutInventoryConfigurationOutput,
  PutInventoryConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1729, __c54, 1) as any as S.Schema<PutInventoryConfigurationInput>,
  output: __S(1161, __c36, 9) as any as S.Schema<PutInventoryConfigurationOutput>,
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
  operationName: "PutInventoryConfiguration",
  telemetry: TELEMETRY,
  span: "PutInventoryConfiguration",
}));

export type RemoveTagsFromCertificateError =
  | InvalidArnException
  | InvalidParameterException
  | InvalidTagException
  | ResourceNotFoundException
  | TagPolicyException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Remove one or more tags from an ACM certificate. A tag consists of a key-value pair. If you do not specify the value portion of the tag when calling this function, the tag will be removed regardless of value. If you specify a value, the tag is removed only if it is associated with the specified value.
 *
 * This action applies only to the `certificate` resource type. For all other ACM resource types, use UntagResource instead.
 *
 * To add tags to a certificate, use the AddTagsToCertificate action. To view all of the tags that have been applied to a specific ACM certificate, use the ListTagsForCertificate action.
 */
export const removeTagsFromCertificate: API.OperationMethod<
  RemoveTagsFromCertificateRequest & RegionInput,
  RemoveTagsFromCertificateResponse,
  RemoveTagsFromCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1760, __c55, 0) as any as S.Schema<RemoveTagsFromCertificateRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<RemoveTagsFromCertificateResponse>,
  errors: [
    InvalidArnException,
    InvalidParameterException,
    InvalidTagException,
    ResourceNotFoundException,
    TagPolicyException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveTagsFromCertificate",
  telemetry: TELEMETRY,
  span: "RemoveTagsFromCertificate",
}));

export type RenewCertificateError =
  | InvalidArnException
  | RequestInProgressException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Renews an eligible ACM certificate. In order to renew your Amazon Web Services Private CA certificates with ACM, you must first grant the ACM service principal permission to do so. For more information, see Testing Managed Renewal in the ACM User Guide.
 */
export const renewCertificate: API.OperationMethod<
  RenewCertificateRequest & RegionInput,
  RenewCertificateResponse,
  RenewCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1792, __c56, 0) as any as S.Schema<RenewCertificateRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<RenewCertificateResponse>,
  errors: [
    InvalidArnException,
    RequestInProgressException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RenewCertificate",
  telemetry: TELEMETRY,
  span: "RenewCertificate",
}));

export type RenewMemberCertificateError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Renews an AWS Certificate Manager (ACM) certificate in a member account of the caller's organization. ACM applies
 * the rules of its RenewCertificate operation, including which certificates it can renew. For details, see
 * RenewCertificate in the AWS Certificate Manager API Reference.
 *
 * The caller must be the organization's management account or its delegated administrator. The operation acts in the
 * member account and Region that the certificate ARN names. It returns AccessDeniedException in these cases, and,
 * except where noted, the message names the unmet condition:
 * - The caller's account is not in an organization, or the organization is not active in AWS Certificate Manager.
 * - The caller is neither the management account nor the delegated administrator.
 * - The certificate is in the caller's own account. Call the ACM operation in that account instead.
 * - The organization has no certificate inventory configuration.
 * - Certificate actions for organizations are turned off. Certificate actions are the operations that act on
 * certificates and certificate authorities in member accounts. Turn them on with LifecycleManagement in
 * PutInventoryConfiguration.
 * - The certificate's Region is outside the RegionalScope of the configuration.
 * - The certificate's account is not an active member of the organization, or is outside the AccountScope of the
 * configuration.
 * - The Regions enabled for the certificate's account are not recorded yet.
 * - AWS Certificate Manager is not authorized to act in the certificate's account, because the account is not in the
 * organization or access setup there has not finished.
 *
 * If member operations are not available in the Region you call, the operation returns AccessDeniedException with the
 * message Unauthorized, before any of the checks above. An ARN that is malformed, does not name an ACM certificate, is
 * in another partition, or names an unknown Region also returns AccessDeniedException with the message Unauthorized. A
 * call outside the organization's home Region returns ResourceNotFoundException, and the message names the home
 * Region. A certificate ARN whose Region is not enabled for its account, or where ACM is not available, returns
 * ValidationException. A certificate ARN that is too long for the operation to act on, even within the length limit of
 * CertificateArn, also returns ValidationException.
 *
 * Errors that ACM returns in the member account are returned as these errors:
 * - ResourceNotFoundException: ACM did not find the certificate.
 * - ConflictException: ACM reports a conflict, such as a certificate state that does not allow the change.
 * - ValidationException: ACM rejects the request, or reports that a quota is reached.
 * - ThrottlingException: ACM throttles the call.
 *
 * Any other error returns InternalServerException.
 */
export const renewMemberCertificate: API.OperationMethod<
  RenewMemberCertificateInput & RegionInput,
  RenewMemberCertificateOutput,
  RenewMemberCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1824, __c57, 0) as any as S.Schema<RenewMemberCertificateInput>,
  output: __S(96, __c3, 0) as any as S.Schema<RenewMemberCertificateOutput>,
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
  operationName: "RenewMemberCertificate",
  telemetry: TELEMETRY,
  span: "RenewMemberCertificate",
}));

export type RequestCertificateError =
  | InvalidArnException
  | InvalidDomainValidationOptionsException
  | InvalidParameterException
  | InvalidTagException
  | LimitExceededException
  | TagPolicyException
  | TooManyTagsException
  | CommonErrors;
/**
 * Requests an ACM certificate for use with other Amazon Web Services services. To request an ACM certificate, you must specify a fully qualified domain name (FQDN) in the `DomainName` parameter. You can also specify additional FQDNs in the `SubjectAlternativeNames` parameter.
 *
 * If you are requesting a private certificate, domain validation is not required. If you are requesting a public certificate, each domain name that you specify must be validated to verify that you own or control the domain. You can use DNS validation or email validation. We recommend that you use DNS validation.
 *
 * ACM behavior differs from the RFC 6125 specification of the certificate validation process. ACM first checks for a Subject Alternative Name, and, if it finds one, ignores the common name (CN).
 *
 * After successful completion of the `RequestCertificate` action, there is a delay of several seconds before you can retrieve information about the new certificate.
 */
export const requestCertificate: API.OperationMethod<
  RequestCertificateRequest & RegionInput,
  RequestCertificateResponse,
  RequestCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1858, __c58, 2) as any as S.Schema<RequestCertificateRequest>,
  output: __S(1248, __c39, 0) as any as S.Schema<RequestCertificateResponse>,
  errors: [
    InvalidArnException,
    InvalidDomainValidationOptionsException,
    InvalidParameterException,
    InvalidTagException,
    LimitExceededException,
    TagPolicyException,
    TooManyTagsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RequestCertificate",
  telemetry: TELEMETRY,
  span: "RequestCertificate",
}));

export type ResendValidationEmailError =
  | InvalidArnException
  | InvalidDomainValidationOptionsException
  | InvalidStateException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Resends the email that requests domain ownership validation. The domain owner or an authorized representative must approve the ACM certificate before it can be issued. The certificate can be approved by clicking a link in the mail to navigate to the Amazon certificate approval website and then clicking **I Approve**. However, the validation email can be blocked by spam filters. Therefore, if you do not receive the original mail, you can request that the mail be resent within 72 hours of requesting the ACM certificate. If more than 72 hours have elapsed since your original request or since your last attempt to resend validation mail, you must request a new certificate. For more information about setting up your contact email addresses, see Configure Email for your Domain.
 */
export const resendValidationEmail: API.OperationMethod<
  ResendValidationEmailRequest & RegionInput,
  ResendValidationEmailResponse,
  ResendValidationEmailError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1888, __c59, 0) as any as S.Schema<ResendValidationEmailRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<ResendValidationEmailResponse>,
  errors: [
    InvalidArnException,
    InvalidDomainValidationOptionsException,
    InvalidStateException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ResendValidationEmail",
  telemetry: TELEMETRY,
  span: "ResendValidationEmail",
}));

export type RestoreMemberCertificateAuthorityError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Restores a deleted private certificate authority (CA) in a member account of the caller's organization. AWS Private
 * Certificate Authority (AWS Private CA) applies the rules of its RestoreCertificateAuthority operation, including
 * which CAs can be restored and until when. For details, see RestoreCertificateAuthority in the AWS Private CA API
 * Reference.
 *
 * The caller must be the organization's management account or its delegated administrator, Certificate actions for
 * organizations must be on, and the call must be made in the organization's home Region. For every check and error,
 * see UpdateMemberCertificateAuthority.
 */
export const restoreMemberCertificateAuthority: API.OperationMethod<
  RestoreMemberCertificateAuthorityInput & RegionInput,
  RestoreMemberCertificateAuthorityOutput,
  RestoreMemberCertificateAuthorityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1920, __c60, 0) as any as S.Schema<RestoreMemberCertificateAuthorityInput>,
  output: __S(96, __c3, 0) as any as S.Schema<RestoreMemberCertificateAuthorityOutput>,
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
  operationName: "RestoreMemberCertificateAuthority",
  telemetry: TELEMETRY,
  span: "RestoreMemberCertificateAuthority",
}));

export type RevokeAcmeAccountError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Revokes an ACME account, preventing it from requesting or revoking certificates. This operation is irreversible.
 */
export const revokeAcmeAccount: API.OperationMethod<
  RevokeAcmeAccountRequest & RegionInput,
  RevokeAcmeAccountResponse,
  RevokeAcmeAccountError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1952, __c61, 0) as any as S.Schema<RevokeAcmeAccountRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<RevokeAcmeAccountResponse>,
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
  operationName: "RevokeAcmeAccount",
  telemetry: TELEMETRY,
  span: "RevokeAcmeAccount",
}));

export type RevokeAcmeExternalAccountBindingError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Revokes an external account binding, preventing new ACME accounts from being registered using this binding. Existing ACME accounts that were previously registered using the binding are not affected and must be revoked separately.
 */
export const revokeAcmeExternalAccountBinding: API.OperationMethod<
  RevokeAcmeExternalAccountBindingRequest & RegionInput,
  RevokeAcmeExternalAccountBindingResponse,
  RevokeAcmeExternalAccountBindingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1984, __c62, 0) as any as S.Schema<RevokeAcmeExternalAccountBindingRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<RevokeAcmeExternalAccountBindingResponse>,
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
  operationName: "RevokeAcmeExternalAccountBinding",
  telemetry: TELEMETRY,
  span: "RevokeAcmeExternalAccountBinding",
}));

export type RevokeCertificateError =
  | AccessDeniedException
  | ConflictException
  | InvalidArnException
  | ResourceInUseException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Revokes a public ACM certificate. You can only revoke certificates that have been previously exported.
 *
 * Once a certificate is revoked, you cannot reuse the certificate. Revoking a certificate is permanent.
 */
export const revokeCertificate: API.OperationMethod<
  RevokeCertificateRequest & RegionInput,
  RevokeCertificateResponse,
  RevokeCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2016, __c63, 0) as any as S.Schema<RevokeCertificateRequest>,
  output: __S(1248, __c39, 0) as any as S.Schema<RevokeCertificateResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InvalidArnException,
    ResourceInUseException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RevokeCertificate",
  telemetry: TELEMETRY,
  span: "RevokeCertificate",
}));

export type RevokeMemberCertificateError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Revokes an AWS Certificate Manager (ACM) certificate in a member account of the caller's organization, and returns
 * the ARN of the revoked certificate. ACM applies the rules of its RevokeCertificate operation, including which
 * certificates it can revoke. For details, see RevokeCertificate in the AWS Certificate Manager API Reference.
 *
 * The caller must be the organization's management account or its delegated administrator, Certificate actions for
 * organizations must be on, and the call must be made in the organization's home Region. For every check and error,
 * see RenewMemberCertificate.
 */
export const revokeMemberCertificate: API.OperationMethod<
  RevokeMemberCertificateInput & RegionInput,
  RevokeMemberCertificateOutput,
  RevokeMemberCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2048, __c64, 0) as any as S.Schema<RevokeMemberCertificateInput>,
  output: __S(1248, __c39, 0) as any as S.Schema<RevokeMemberCertificateOutput>,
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
  operationName: "RevokeMemberCertificate",
  telemetry: TELEMETRY,
  span: "RevokeMemberCertificate",
}));

export type RevokeMemberIssuedCertificateError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Revokes a certificate that a private certificate authority (CA) in a member account of the caller's organization
 * issued. AWS Private Certificate Authority (AWS Private CA) applies the rules of its RevokeCertificate operation,
 * including which certificates it can revoke. For details, see RevokeCertificate in the AWS Private CA API Reference.
 *
 * The caller must be the organization's management account or its delegated administrator, Certificate actions for
 * organizations must be on, and the call must be made in the organization's home Region. For every check and error,
 * see UpdateMemberCertificateAuthority.
 */
export const revokeMemberIssuedCertificate: API.OperationMethod<
  RevokeMemberIssuedCertificateInput & RegionInput,
  RevokeMemberIssuedCertificateOutput,
  RevokeMemberIssuedCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2080, __c65, 0) as any as S.Schema<RevokeMemberIssuedCertificateInput>,
  output: __S(96, __c3, 0) as any as S.Schema<RevokeMemberIssuedCertificateOutput>,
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
  operationName: "RevokeMemberIssuedCertificate",
  telemetry: TELEMETRY,
  span: "RevokeMemberIssuedCertificate",
}));

export type SearchCertificatesError =
  | AccessDeniedException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of certificates matching search criteria. You can filter certificates by X.509 attributes and ACM specific properties like certificate status, type and renewal eligibility. This operation provides more flexible filtering than ListCertificates by supporting complex filter statements.
 */
export const searchCertificates: API.PaginatedOperationMethod<
  SearchCertificatesRequest & RegionInput,
  SearchCertificatesResponse,
  SearchCertificatesError,
  Credentials | HttpClient.HttpClient,
  CertificateSearchResult
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2121, __c66, 9) as any as S.Schema<SearchCertificatesRequest>,
  output: __S(2132, __c66, 20) as any as S.Schema<SearchCertificatesResponse>,
  errors: [AccessDeniedException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SearchCertificates",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Results",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "SearchCertificates",
})) as any;

export type SearchInventoryError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Searches Certificate inventory for organizations and returns one page of certificates, with the number that match.
 * The certificate inventory is the set of certificates observed in the organization's accounts.
 *
 * Filter combines typed predicates with And, Or, and Not. Omit it to search every certificate. These limits apply:
 * - An And or Or list holds 1 to 15 statements.
 * - Statements nest at most 3 levels deep. Filter itself is level 1, and each statement inside an And, Or, or Not is
 * one level deeper. For example, an And of Not statements that each hold a predicate is 3 levels deep.
 * - A filter holds at most 20 predicates in total.
 *
 * Results are sorted by NotAfter, latest first, unless SortBy and SortOrder say otherwise. To read the next page,
 * repeat the request with the NextToken from the previous response. Keep the same Filter, SortBy, and SortOrder. A
 * NextToken from a search with a different Filter, SortBy, or SortOrder returns ValidationException.
 *
 * The caller must be the organization's management account or its delegated administrator. If the caller's account is
 * not in an organization, or the caller is neither of these accounts, the operation returns AccessDeniedException. The
 * message names the unmet condition. Before the first PutInventoryConfiguration call, the operation returns
 * ResourceNotFoundException. Until then, only the management account can call it; a delegated administrator receives
 * AccessDeniedException.
 */
export const searchInventory: API.PaginatedOperationMethod<
  SearchInventoryInput & RegionInput,
  SearchInventoryOutput,
  SearchInventoryError,
  Credentials | HttpClient.HttpClient,
  InventoryCertificate
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2150, __c67, 6) as any as S.Schema<SearchInventoryInput>,
  output: __S(2157, __c67, 13) as any as S.Schema<SearchInventoryOutput>,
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
  operationName: "SearchInventory",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Certificates",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "SearchInventory",
})) as any;

export type TagResourceError =
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | CommonErrors;
/**
 * Adds one or more tags to an ACM resource. Tags are labels that you can use to identify and organize your Amazon Web Services resources. Each tag consists of a `key` and an optional `value`.
 *
 * Use this action for all ACM resource types except the `certificate` resource type. For certificate resources, use AddTagsToCertificate instead.
 *
 * To remove one or more tags, use the UntagResource action. To view all of the tags that have been applied to a resource, use the ListTagsForResource action.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2176, __c68, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<TagResourceResponse>,
  errors: [ResourceNotFoundException, ServiceQuotaExceededException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagResource",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type UntagResourceError = ResourceNotFoundException | ValidationException | CommonErrors;
/**
 * Removes one or more tags from an ACM resource.
 *
 * Use this action for all ACM resource types except the `certificate` resource type. For certificate resources, use RemoveTagsFromCertificate instead.
 *
 * To add one or more tags, use the TagResource action. To view all of the tags that have been applied to a resource, use the ListTagsForResource action.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2208, __c69, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<UntagResourceResponse>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateAcmeDomainValidationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the prevalidation configuration of an existing domain validation.
 */
export const updateAcmeDomainValidation: API.OperationMethod<
  UpdateAcmeDomainValidationRequest & RegionInput,
  UpdateAcmeDomainValidationResponse,
  UpdateAcmeDomainValidationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2240, __c70, 0) as any as S.Schema<UpdateAcmeDomainValidationRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<UpdateAcmeDomainValidationResponse>,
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
  operationName: "UpdateAcmeDomainValidation",
  telemetry: TELEMETRY,
  span: "UpdateAcmeDomainValidation",
}));

export type UpdateAcmeEndpointError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the configuration of an existing ACME endpoint. You can change the authorization behavior, contact requirement, or certificate authority settings.
 */
export const updateAcmeEndpoint: API.OperationMethod<
  UpdateAcmeEndpointRequest & RegionInput,
  UpdateAcmeEndpointResponse,
  UpdateAcmeEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2272, __c71, 0) as any as S.Schema<UpdateAcmeEndpointRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<UpdateAcmeEndpointResponse>,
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
  operationName: "UpdateAcmeEndpoint",
  telemetry: TELEMETRY,
  span: "UpdateAcmeEndpoint",
}));

export type UpdateCertificateOptionsError =
  | ConflictException
  | InvalidArnException
  | InvalidStateException
  | LimitExceededException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates certificate options. You can use this operation to change the domain validation method or specify whether to export your certificate. For more information, see Migrate from email to DNS validation and Certificate Manager Exportable Managed Certificates.
 */
export const updateCertificateOptions: API.OperationMethod<
  UpdateCertificateOptionsRequest & RegionInput,
  UpdateCertificateOptionsResponse,
  UpdateCertificateOptionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2304, __c72, 0) as any as S.Schema<UpdateCertificateOptionsRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<UpdateCertificateOptionsResponse>,
  errors: [
    ConflictException,
    InvalidArnException,
    InvalidStateException,
    LimitExceededException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateCertificateOptions",
  telemetry: TELEMETRY,
  span: "UpdateCertificateOptions",
}));

export type UpdateMemberCertificateAuthorityError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the status or the revocation configuration of a private certificate authority (CA) in a member account of
 * the caller's organization. AWS Private Certificate Authority (AWS Private CA) applies the rules of its
 * UpdateCertificateAuthority operation, including which status changes and revocation settings it accepts. For
 * details, see UpdateCertificateAuthority in the AWS Private CA API Reference.
 *
 * A parameter you omit is not sent to AWS Private CA, so that setting is unchanged. AWS Private CA writes CRLs to the
 * Amazon S3 bucket named by S3BucketName in its own CrlConfiguration, which you set with AWS Private CA in the member
 * account.
 *
 * The caller must be the organization's management account or its delegated administrator. The operation acts in the
 * member account and Region that the certificate authority ARN names. It returns AccessDeniedException in these cases,
 * and, except where noted, the message names the unmet condition:
 * - The caller's account is not in an organization, or the organization is not active in AWS Certificate Manager.
 * - The caller is neither the management account nor the delegated administrator.
 * - The certificate authority is in the caller's own account. Call the AWS Private CA operation in that account
 * instead.
 * - The organization has no certificate inventory configuration.
 * - Certificate actions for organizations are turned off. Certificate actions are the operations that act on
 * certificates and certificate authorities in member accounts. Turn them on with LifecycleManagement in
 * PutInventoryConfiguration.
 * - The certificate authority's Region is outside the RegionalScope of the configuration.
 * - The certificate authority's account is not an active member of the organization, or is outside the AccountScope of
 * the configuration.
 * - The Regions enabled for the certificate authority's account are not recorded yet.
 * - AWS Certificate Manager is not authorized to act in the certificate authority's account, because the account is
 * not in the organization or access setup there has not finished.
 *
 * If member operations are not available in the Region you call, the operation returns AccessDeniedException with the
 * message Unauthorized, before any of the checks above. An ARN that is malformed, does not name an AWS Private CA
 * certificate authority, is in another partition, or names an unknown Region also returns AccessDeniedException with
 * the message Unauthorized. A call outside the organization's home Region returns ResourceNotFoundException, and the
 * message names the home Region. A certificate authority ARN whose Region is not enabled for its account, or where AWS
 * Private CA is not available, returns ValidationException. A certificate authority ARN that is too long for the
 * operation to act on, even within the length limit of CertificateAuthorityArn, also returns ValidationException.
 *
 * Errors that AWS Private CA returns in the member account are returned as these errors:
 * - ResourceNotFoundException: AWS Private CA did not find the certificate authority.
 * - ConflictException: AWS Private CA reports a conflict, such as a certificate authority state that does not allow
 * the change.
 * - ValidationException: AWS Private CA rejects the request, or reports that a quota is reached.
 * - ThrottlingException: AWS Private CA throttles the call.
 *
 * Any other error returns InternalServerException.
 */
export const updateMemberCertificateAuthority: API.OperationMethod<
  UpdateMemberCertificateAuthorityInput & RegionInput,
  UpdateMemberCertificateAuthorityOutput,
  UpdateMemberCertificateAuthorityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2340, __c73, 4) as any as S.Schema<UpdateMemberCertificateAuthorityInput>,
  output: __S(96, __c3, 0) as any as S.Schema<UpdateMemberCertificateAuthorityOutput>,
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
  operationName: "UpdateMemberCertificateAuthority",
  telemetry: TELEMETRY,
  span: "UpdateMemberCertificateAuthority",
}));

export type UpdateMemberCertificateOptionsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the options of an AWS Certificate Manager (ACM) certificate in a member account of the caller's
 * organization. ACM applies the rules of its UpdateCertificateOptions operation, including which options can change
 * after a certificate is created. For details, see UpdateCertificateOptions in the AWS Certificate Manager API
 * Reference.
 *
 * An option you omit is not sent to ACM, so it is unchanged. A request that sets neither Export nor ValidationMethod
 * returns ValidationException.
 *
 * The caller must be the organization's management account or its delegated administrator, Certificate actions for
 * organizations must be on, and the call must be made in the organization's home Region. For every check and error,
 * see RenewMemberCertificate.
 */
export const updateMemberCertificateOptions: API.OperationMethod<
  UpdateMemberCertificateOptionsInput & RegionInput,
  UpdateMemberCertificateOptionsOutput,
  UpdateMemberCertificateOptionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2368, __c74, 0) as any as S.Schema<UpdateMemberCertificateOptionsInput>,
  output: __S(96, __c3, 0) as any as S.Schema<UpdateMemberCertificateOptionsOutput>,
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
  operationName: "UpdateMemberCertificateOptions",
  telemetry: TELEMETRY,
  span: "UpdateMemberCertificateOptions",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ reason: S.optional(S.String), resource: S.optional(S.String) }),
      ).annotate({ identifier: "ThrottlingReason" });
    case 1:
      return S.Array(__S(0, __c0, 0));
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateArn: S.String, Tags: __S(65, __c2, 1) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "AddTagsToCertificateRequest" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Key: S.String, Value: S.optional(S.String) })).annotate({
        identifier: "Tag",
      });
    case 1:
      return S.Array(__S(64, __c2, 0));
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "AddTagsToCertificateResponse" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          IdempotencyToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          AcmeEndpointArn: S.String,
          DomainName: S.String,
          PrevalidationOptions: __S(193, __c6, 1),
          Tags: S.optional(__S(65, __c2, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "CreateAcmeDomainValidationRequest" });
    case 1:
      return S.suspend(() => S.Struct({ AcmeDomainValidationArn: S.String })).annotate({
        identifier: "CreateAcmeDomainValidationResponse",
      });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ExactDomain: S.optional(S.String),
          Subdomains: S.optional(S.String),
          Wildcards: S.optional(S.String),
        }),
      ).annotate({ identifier: "DomainScope" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainScope: S.optional(__S(160, __c5, 0)),
          HostedZoneId: S.optional(S.String),
        }),
      ).annotate({ identifier: "DnsPrevalidationOptions" });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ DnsPrevalidation: __S(192, __c6, 0) })]);
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          IdempotencyToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          AuthorizationBehavior: S.String,
          Contact: S.optional(S.String),
          CertificateAuthority: __S(289, __c9, 1),
          Tags: S.optional(__S(65, __c2, 1)),
          CertificateTags: S.optional(__S(65, __c2, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "CreateAcmeEndpointRequest" });
    case 1:
      return S.suspend(() => S.Struct({ AcmeEndpointArn: S.optional(S.String) })).annotate({
        identifier: "CreateAcmeEndpointResponse",
      });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AllowedKeyAlgorithms: S.optional(__S(256, __c8, 0)) }),
      ).annotate({ identifier: "PublicCertificateAuthority" });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ PublicCertificateAuthority: __S(288, __c9, 0) })]);
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Value: S.Number, Type: S.String })).annotate({
        identifier: "Expiration",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          IdempotencyToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          AcmeEndpointArn: S.String,
          RoleArn: S.String,
          Expiration: S.optional(__S(320, __c10, 0)),
          Tags: S.optional(__S(65, __c2, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "CreateAcmeExternalAccountBindingRequest" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ExternalAccountBinding: S.optional(__S(384, __c12, 0)) }),
      ).annotate({ identifier: "CreateAcmeExternalAccountBindingResponse" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AcmeExternalAccountBindingArn: S.optional(S.String),
          AcmeEndpointArn: S.optional(S.String),
          RoleArn: S.optional(S.String),
          ExpiresAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          RevokedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastUsedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "AcmeExternalAccountBinding" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AcmeDomainValidationArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "DeleteAcmeDomainValidationRequest" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AcmeEndpointArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "DeleteAcmeEndpointRequest" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AcmeExternalAccountBindingArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "DeleteAcmeExternalAccountBindingRequest" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "DeleteCertificateRequest" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-INVENTORY" } }),
          ),
        ),
      ).annotate({ identifier: "DeleteMemberCertificateInput" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateAuthorityArn: S.String,
          PermanentDeletionTimeInDays: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-INVENTORY" } }),
          ),
        ),
      ).annotate({ identifier: "DeleteMemberCertificateAuthorityInput" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AcmeEndpointArn: S.String, AccountUrl: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "DescribeAcmeAccountRequest" });
    case 1:
      return S.suspend(() => S.Struct({ AcmeAccount: S.optional(__S(672, __c21, 0)) })).annotate({
        identifier: "DescribeAcmeAccountResponse",
      });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AccountUrl: S.optional(S.String),
          PublicKeyThumbprint: S.optional(S.String),
          Status: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          AcmeExternalAccountBindingArn: S.optional(S.String),
          Contacts: S.optional(__S(640, __c20, 0)),
        }),
      ).annotate({ identifier: "AcmeAccount" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AcmeDomainValidationArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "DescribeAcmeDomainValidationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ AcmeDomainValidation: S.optional(__S(771, __c24, 3)) }),
      ).annotate({ identifier: "DescribeAcmeDomainValidationResponse" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.String, Type: S.String, Value: S.String }),
      ).annotate({ identifier: "ResourceRecord" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainScope: S.optional(__S(160, __c5, 0)),
          HostedZoneId: S.optional(S.String),
          ResourceRecord: S.optional(__S(736, __c23, 0)),
        }),
      ).annotate({ identifier: "DnsPrevalidationDetails" });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ DnsPrevalidation: __S(768, __c24, 0) })]);
    case 2:
      return S.suspend(() =>
        S.Struct({ Reason: S.optional(S.String), Message: S.optional(S.String) }),
      ).annotate({ identifier: "FailureDetails" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          AcmeDomainValidationArn: S.optional(S.String),
          AcmeEndpointArn: S.optional(S.String),
          DomainName: S.optional(S.String),
          PrevalidationType: S.optional(S.String),
          PrevalidationDetails: S.optional(__S(769, __c24, 1)),
          Status: S.optional(S.String),
          FailureDetails: S.optional(__S(770, __c24, 2)),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "AcmeDomainValidation" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AcmeEndpointArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "DescribeAcmeEndpointRequest" });
    case 1:
      return S.suspend(() => S.Struct({ AcmeEndpoint: S.optional(__S(832, __c26, 0)) })).annotate({
        identifier: "DescribeAcmeEndpointResponse",
      });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AcmeEndpointArn: S.optional(S.String),
          EndpointUrl: S.optional(S.String),
          Status: S.optional(S.String),
          FailureReason: S.optional(S.String),
          AuthorizationBehavior: S.optional(S.String),
          Contact: S.optional(S.String),
          CertificateAuthority: S.optional(__S(289, __c9, 1)),
          CertificateTags: S.optional(__S(65, __c2, 1)),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "AcmeEndpoint" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AcmeExternalAccountBindingArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "DescribeAcmeExternalAccountBindingRequest" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "DescribeCertificateRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ RedirectFrom: S.optional(S.String), RedirectTo: S.optional(S.String) }),
      ).annotate({ identifier: "HttpRedirect" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String,
          ValidationEmails: S.optional(__S(640, __c20, 0)),
          ValidationDomain: S.optional(S.String),
          ValidationStatus: S.optional(S.String),
          ResourceRecord: S.optional(__S(736, __c23, 0)),
          HttpRedirect: S.optional(__S(897, __c28, 1)),
          ValidationMethod: S.optional(S.String),
        }),
      ).annotate({ identifier: "DomainValidation" });
    case 3:
      return S.Array(__S(898, __c28, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          RenewalStatus: S.String,
          DomainValidationOptions: __S(899, __c28, 3),
          RenewalStatusReason: S.optional(S.String),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "RenewalSummary" });
    case 5:
      return S.suspend(() => S.Struct({ Name: S.optional(S.String) })).annotate({
        identifier: "KeyUsage",
      });
    case 6:
      return S.Array(__S(901, __c28, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), OID: S.optional(S.String) }),
      ).annotate({ identifier: "ExtendedKeyUsage" });
    case 8:
      return S.Array(__S(903, __c28, 7));
    case 9:
      return S.suspend(() =>
        S.Struct({ From: S.optional(S.String), To: S.optional(S.String) }),
      ).annotate({ identifier: "DomainValidationMethodUpdateSummary" });
    case 10:
      return S.suspend(() =>
        S.Struct({
          Status: S.optional(S.String),
          Type: S.optional(S.String),
          DomainValidationMethodUpdateSummary: S.optional(__S(905, __c28, 9)),
          RequestedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "UpdateSummary" });
    case 11:
      return S.suspend(() =>
        S.Struct({
          CertificateArn: S.optional(S.String),
          DomainName: S.optional(S.String),
          SubjectAlternativeNames: S.optional(__S(640, __c20, 0)),
          ManagedBy: S.optional(S.String),
          DomainValidationOptions: S.optional(__S(899, __c28, 3)),
          Serial: S.optional(S.String),
          Subject: S.optional(S.String),
          Issuer: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          IssuedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ImportedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Status: S.optional(S.String),
          RevokedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          RevocationReason: S.optional(S.String),
          NotBefore: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          NotAfter: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          KeyAlgorithm: S.optional(S.String),
          SignatureAlgorithm: S.optional(S.String),
          InUseBy: S.optional(__S(640, __c20, 0)),
          FailureReason: S.optional(S.String),
          Type: S.optional(S.String),
          RenewalSummary: S.optional(__S(900, __c28, 4)),
          KeyUsages: S.optional(__S(902, __c28, 6)),
          ExtendedKeyUsages: S.optional(__S(904, __c28, 8)),
          CertificateAuthorityArn: S.optional(S.String),
          RenewalEligibility: S.optional(S.String),
          Options: S.optional(__S(928, __c29, 0)),
          UpdateSummary: S.optional(__S(906, __c28, 10)),
          CertificateKeyPairOrigin: S.optional(S.String),
          AcmeEndpointArn: S.optional(S.String),
          AcmeAccountId: S.optional(S.String),
          CertificateUsage: S.optional(S.String),
          RootHierarchyType: S.optional(S.String),
        }),
      ).annotate({ identifier: "CertificateDetail" });
    case 12:
      return S.suspend(() => S.Struct({ Certificate: S.optional(__S(907, __c28, 11)) })).annotate({
        identifier: "DescribeCertificateResponse",
      });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateTransparencyLoggingPreference: S.optional(S.String),
          Export: S.optional(S.String),
          ValidationMethod: S.optional(S.String),
        }),
      ).annotate({ identifier: "CertificateOptions" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateArn: S.String, Passphrase: SensitiveBlob }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "ExportCertificateRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Certificate: S.optional(S.String),
          CertificateChain: S.optional(S.String),
          PrivateKey: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "ExportCertificateResponse" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "GetAccountConfigurationRequest" });
    case 1:
      return S.suspend(() => S.Struct({ ExpiryEvents: S.optional(__S(1024, __c32, 0)) })).annotate({
        identifier: "GetAccountConfigurationResponse",
      });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ DaysBeforeExpiry: S.optional(S.Number) })).annotate({
        identifier: "ExpiryEventsConfiguration",
      });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AcmeExternalAccountBindingArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "GetAcmeExternalAccountBindingCredentialsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ KeyId: S.optional(S.String), MacKey: S.optional(SensitiveString) }),
      ).annotate({ identifier: "GetAcmeExternalAccountBindingCredentialsResponse" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "GetCertificateRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Certificate: S.optional(S.String), CertificateChain: S.optional(S.String) }),
      ).annotate({ identifier: "GetCertificateResponse" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-INVENTORY" } }),
          ),
        ),
      ).annotate({ identifier: "GetInventoryConfigurationInput" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Mode: S.String, Regions: S.optional(__S(640, __c20, 0)) }),
      ).annotate({ identifier: "RegionalScope" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Mode: S.String,
          OrganizationalUnitIds: S.optional(__S(640, __c20, 0)),
          AccountIds: S.optional(__S(640, __c20, 0)),
        }),
      ).annotate({ identifier: "AccountScope" });
    case 2:
      return S.suspend(() => S.Struct({ Code: S.String, Message: S.optional(S.String) })).annotate({
        identifier: "ProvisioningStatusReason",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({
          Status: S.String,
          ProvisioningStatus: S.String,
          ProvisioningStatusReason: S.optional(__S(1154, __c36, 2)),
        }),
      ).annotate({ identifier: "LifecycleManagementConfiguration" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          Enabled: S.optional(S.Boolean),
          Channel: S.optional(S.String),
          TopicArn: S.optional(S.String),
          LeadTimeDays: S.optional(S.Number),
          Frequency: S.optional(S.String),
        }),
      ).annotate({ identifier: "InventoryExpiryNotification" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          Status: S.String,
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Message: S.optional(S.String),
        }),
      ).annotate({ identifier: "InventoryNotificationDeliveryStatus" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          Tier: S.optional(S.String),
          EffectiveAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "InventoryTierScheduledChange" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          Tier: S.String,
          Status: S.String,
          ScheduledChange: S.optional(__S(1158, __c36, 6)),
        }),
      ).annotate({ identifier: "InventoryTierConfiguration" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          RegionalScope: __S(1152, __c36, 0),
          AccountScope: __S(1153, __c36, 1),
          DataRetentionDays: S.Number,
          Status: S.String,
          ProvisioningStatus: S.String,
          ProvisioningStatusReason: S.optional(__S(1154, __c36, 2)),
          HomeRegion: S.String,
          LifecycleManagement: __S(1155, __c36, 3),
          ExpiryNotification: __S(1156, __c36, 4),
          LastDeliveryStatus: S.optional(__S(1157, __c36, 5)),
          InventoryTierConfiguration: S.optional(__S(1159, __c36, 7)),
        }),
      ).annotate({ identifier: "InventoryConfiguration" });
    case 9:
      return S.suspend(() => S.Struct({ Configuration: __S(1160, __c36, 8) })).annotate({
        identifier: "GetInventoryConfigurationOutput",
      });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ GroupBy: S.optional(S.String) })).annotate({
        identifier: "InventoryHighestFindingSeverityOptions",
      });
    case 1:
      return S.Union([
        /*@__PURE__*/ S.Struct({ ExpiryWindow: __S(96, __c3, 0) }),
        /*@__PURE__*/ S.Struct({ IssuanceType: __S(96, __c3, 0) }),
        /*@__PURE__*/ S.Struct({ Region: __S(96, __c3, 0) }),
        /*@__PURE__*/ S.Struct({ InUse: __S(96, __c3, 0) }),
        /*@__PURE__*/ S.Struct({ KeyAlgorithm: __S(96, __c3, 0) }),
        /*@__PURE__*/ S.Struct({ HighestFindingSeverity: __S(1184, __c37, 0) }),
      ]);
    case 2:
      return S.Array(__S(1185, __c37, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ RequestedAggregates: __S(1186, __c37, 2) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-INVENTORY" } }),
          ),
        ),
      ).annotate({ identifier: "GetInventoryInsightsInput" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          Value: S.optional(S.String),
          Count: S.Number,
          MinDays: S.optional(S.Number),
          MaxDays: S.optional(S.Number),
        }),
      ).annotate({ identifier: "InventoryAggregateGroup" });
    case 5:
      return S.Array(__S(1188, __c37, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          CertificateType: S.String,
          CertificateCount: S.Number,
          Groups: __S(1189, __c37, 5),
        }),
      ).annotate({ identifier: "InventoryCertificateTypeGroup" });
    case 7:
      return S.Array(__S(1190, __c37, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          Aggregate: S.String,
          Status: S.String,
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Groups: S.optional(__S(1189, __c37, 5)),
          OtherCount: S.optional(S.Number),
          CertificateTypeGroups: S.optional(__S(1191, __c37, 7)),
        }),
      ).annotate({ identifier: "InventoryAggregateResult" });
    case 9:
      return S.Array(__S(1192, __c37, 8));
    case 10:
      return S.suspend(() =>
        S.Struct({
          CertificateCount: S.Number,
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Aggregates: __S(1193, __c37, 9),
        }),
      ).annotate({ identifier: "GetInventoryInsightsOutput" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateArn: S.optional(S.String),
          Certificate: T.Blob,
          PrivateKey: SensitiveBlob,
          CertificateChain: S.optional(T.Blob),
          Tags: S.optional(__S(65, __c2, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "ImportCertificateRequest" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ CertificateArn: S.optional(S.String) })).annotate({
        identifier: "ImportCertificateResponse",
      });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          AcmeEndpointArn: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "ListAcmeAccountsRequest" });
    case 1:
      return S.Array(__S(672, __c21, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          AcmeAccounts: S.optional(__S(1281, __c40, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListAcmeAccountsResponse" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          AcmeEndpointArn: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "ListAcmeDomainValidationsRequest" });
    case 1:
      return S.Array(__S(771, __c24, 3));
    case 2:
      return S.suspend(() =>
        S.Struct({
          AcmeDomainValidations: S.optional(__S(1313, __c41, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListAcmeDomainValidationsResponse" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), MaxResults: S.optional(S.Number) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "ListAcmeEndpointsRequest" });
    case 1:
      return S.Array(__S(832, __c26, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          AcmeEndpoints: S.optional(__S(1345, __c42, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListAcmeEndpointsResponse" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          AcmeEndpointArn: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "ListAcmeExternalAccountBindingsRequest" });
    case 1:
      return S.Array(__S(384, __c12, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          ExternalAccountBindings: S.optional(__S(1377, __c43, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListAcmeExternalAccountBindingsResponse" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateArn: S.String,
          NextToken: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "ListCertificateDomainValidationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ValidationEmails: S.optional(__S(640, __c20, 0)),
          ValidationDomain: S.optional(S.String),
        }),
      ).annotate({ identifier: "EmailValidationChallenge" });
    case 2:
      return S.suspend(() => S.Struct({ ResourceRecord: S.optional(__S(736, __c23, 0)) })).annotate(
        { identifier: "DnsValidationChallenge" },
      );
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ EmailValidationChallenge: __S(1409, __c44, 1) }),
        /*@__PURE__*/ S.Struct({ DnsValidationChallenge: __S(1410, __c44, 2) }),
      ]);
    case 4:
      return S.suspend(() =>
        S.Struct({
          ValidationMethod: S.optional(S.String),
          ValidationChallenge: S.optional(__S(1411, __c44, 3)),
          ValidationStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "ValidationConfiguration" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String,
          ActiveValidationConfiguration: S.optional(__S(1412, __c44, 4)),
          RequestedValidationConfiguration: S.optional(__S(1412, __c44, 4)),
        }),
      ).annotate({ identifier: "DomainValidationSummary" });
    case 6:
      return S.Array(__S(1413, __c44, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          DomainValidationSummaryList: S.optional(__S(1414, __c44, 6)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListCertificateDomainValidationsResponse" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          extendedKeyUsage: S.optional(__S(256, __c8, 0)),
          keyUsage: S.optional(__S(256, __c8, 0)),
          keyTypes: S.optional(__S(256, __c8, 0)),
          exportOption: S.optional(S.String),
          managedBy: S.optional(S.String),
        }),
      ).annotate({ identifier: "Filters" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CertificateStatuses: S.optional(__S(256, __c8, 0)),
          CertificateKeyPairOrigins: S.optional(__S(256, __c8, 0)),
          RootHierarchyTypes: S.optional(__S(256, __c8, 0)),
          Includes: S.optional(__S(1440, __c45, 0)),
          NextToken: S.optional(S.String),
          MaxItems: S.optional(S.Number),
          SortBy: S.optional(S.String),
          SortOrder: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "ListCertificatesRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          CertificateArn: S.optional(S.String),
          DomainName: S.optional(S.String),
          SubjectAlternativeNameSummaries: S.optional(__S(640, __c20, 0)),
          HasAdditionalSubjectAlternativeNames: S.optional(S.Boolean),
          Status: S.optional(S.String),
          Type: S.optional(S.String),
          KeyAlgorithm: S.optional(S.String),
          KeyUsages: S.optional(__S(256, __c8, 0)),
          ExtendedKeyUsages: S.optional(__S(256, __c8, 0)),
          ExportOption: S.optional(S.String),
          InUse: S.optional(S.Boolean),
          Exported: S.optional(S.Boolean),
          RenewalEligibility: S.optional(S.String),
          NotBefore: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          NotAfter: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          IssuedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ImportedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          RevokedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ManagedBy: S.optional(S.String),
          CertificateKeyPairOrigin: S.optional(S.String),
          CertificateUsage: S.optional(S.String),
          RootHierarchyType: S.optional(S.String),
        }),
      ).annotate({ identifier: "CertificateSummary" });
    case 3:
      return S.Array(__S(1442, __c45, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          CertificateSummaryList: S.optional(__S(1443, __c45, 3)),
        }),
      ).annotate({ identifier: "ListCertificatesResponse" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateIdentifier: S.String,
          Severity: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-INVENTORY" } }),
          ),
        ),
      ).annotate({ identifier: "ListInventoryFindingsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ CertificateArn: S.String, AccountId: S.String, Region: S.String }),
      ).annotate({ identifier: "SeriesFindingContext" });
    case 2:
      return S.Union([/*@__PURE__*/ S.Struct({ Series: __S(1473, __c46, 1) })]);
    case 3:
      return S.suspend(() =>
        S.Struct({
          FindingId: S.String,
          CertificateIdentifier: S.String,
          RuleId: S.String,
          Severity: S.String,
          Scope: __S(1474, __c46, 2),
          Reason: S.optional(S.String),
          Expected: S.optional(S.String),
          Actual: S.optional(S.String),
          Remediation: S.optional(S.String),
          EvaluatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "InventoryFinding" });
    case 4:
      return S.Array(__S(1475, __c46, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          Findings: __S(1476, __c46, 4),
          HighestFindingSeverity: S.String,
          NextToken: S.optional(S.String),
          TotalCount: S.Number,
          TotalCountRelation: S.String,
        }),
      ).annotate({ identifier: "ListInventoryFindingsOutput" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateIdentifier: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-INVENTORY" } }),
          ),
        ),
      ).annotate({ identifier: "ListInventoryRelatedResourcesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          RenewalStatus: S.String,
          RenewalStatusReason: S.optional(S.String),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "AcmRenewalSummary" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          Status: S.optional(S.String),
          Type: S.optional(S.String),
          RequestedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "AcmUpdateSummary" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          DomainName: S.optional(S.String),
          Serial: S.optional(S.String),
          NotAfter: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Status: S.optional(S.String),
          Type: S.optional(S.String),
          InUseByCount: S.optional(S.Number),
          RenewalEligibility: S.optional(S.String),
          RenewalSummary: S.optional(__S(1505, __c47, 1)),
          Options: S.optional(__S(1536, __c48, 0)),
          UpdateSummary: S.optional(__S(1506, __c47, 2)),
          CertificateKeyPairOrigin: S.optional(S.String),
          ManagedBy: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          IssuedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ImportedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          RevokedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          RevocationReason: S.optional(S.String),
          CertificateAuthorityArn: S.optional(S.String),
          AcmeEndpointArn: S.optional(S.String),
          AcmeAccountId: S.optional(S.String),
        }),
      ).annotate({ identifier: "AcmMetadataCertificate" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          Status: S.optional(S.String),
          Type: S.optional(S.String),
          UsageMode: S.optional(S.String),
          KeyStorageSecurityStandard: S.optional(S.String),
          Serial: S.optional(S.String),
          NotBefore: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          NotAfter: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastStateChangeAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          RestorableUntil: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "PrivateCaMetadataCertificateAuthority" });
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({ AcmCertificate: __S(1507, __c47, 3) }),
        /*@__PURE__*/ S.Struct({ PcaCertificateAuthority: __S(1508, __c47, 4) }),
      ]);
    case 6:
      return S.suspend(() =>
        S.Struct({
          ResourceType: S.String,
          ResourceArn: S.String,
          IssuanceType: S.optional(S.String),
          AssociationStatus: S.optional(S.String),
          Metadata: S.optional(__S(1509, __c47, 5)),
        }),
      ).annotate({ identifier: "InventoryRelatedResource" });
    case 7:
      return S.Array(__S(1510, __c47, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          RelatedResources: __S(1511, __c47, 7),
          NextToken: S.optional(S.String),
          TotalCount: S.Number,
          TotalCountRelation: S.String,
        }),
      ).annotate({ identifier: "ListInventoryRelatedResourcesOutput" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Export: S.optional(S.String), ValidationMethod: S.optional(S.String) }),
      ).annotate({ identifier: "AcmMetadataCertificateOptions" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateIdentifier: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-INVENTORY" } }),
          ),
        ),
      ).annotate({ identifier: "ListInventoryUsagesInput" });
    case 1:
      return S.suspend(() => S.Struct({ ResourceType: S.String, Value: S.String })).annotate({
        identifier: "ResourceIdentifier",
      });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ Arn: S.String }),
        /*@__PURE__*/ S.Struct({ ResourceIdentifier: __S(1569, __c49, 1) }),
      ]);
    case 3:
      return S.suspend(() =>
        S.Struct({ Port: S.Number, ServerName: S.optional(S.String) }),
      ).annotate({ identifier: "AgentDiscoveryDetail" });
    case 4:
      return S.suspend(() => S.Struct({ CertificateArn: S.String })).annotate({
        identifier: "AgentAutomationDetail",
      });
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({ Discovery: __S(1571, __c49, 3) }),
        /*@__PURE__*/ S.Struct({ Automation: __S(1572, __c49, 4) }),
      ]);
    case 6:
      return S.suspend(() =>
        S.Struct({
          CertificateIdentifier: S.String,
          Target: __S(1570, __c49, 2),
          LastObservedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          AccountId: S.optional(S.String),
          Region: S.optional(S.String),
          AgentReported: S.optional(__S(1573, __c49, 5)),
        }),
      ).annotate({ identifier: "InventoryUsage" });
    case 7:
      return S.Array(__S(1574, __c49, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          Usages: __S(1575, __c49, 7),
          NextToken: S.optional(S.String),
          TotalCount: S.Number,
          TotalCountRelation: S.String,
        }),
      ).annotate({ identifier: "ListInventoryUsagesOutput" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "ListTagsForCertificateRequest" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Tags: S.optional(__S(65, __c2, 1)) })).annotate({
        identifier: "ListTagsForCertificateResponse",
      });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "ListTagsForResourceRequest" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ExpiryEvents: S.optional(__S(1024, __c32, 0)),
          IdempotencyToken: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "PutAccountConfigurationRequest" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Status: S.String })).annotate({
        identifier: "LifecycleManagement",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          RegionalScope: __S(1152, __c36, 0),
          AccountScope: __S(1153, __c36, 1),
          DataRetentionDays: S.optional(S.Number),
          Status: S.String,
          LifecycleManagement: S.optional(__S(1728, __c54, 0)),
          ExpiryNotification: S.optional(__S(1156, __c36, 4)),
          InventoryTier: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-INVENTORY" } }),
          ),
        ),
      ).annotate({ identifier: "PutInventoryConfigurationInput" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateArn: S.String, Tags: __S(65, __c2, 1) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "RemoveTagsFromCertificateRequest" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "RenewCertificateRequest" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-INVENTORY" } }),
          ),
        ),
      ).annotate({ identifier: "RenewMemberCertificateInput" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DomainName: S.String, ValidationDomain: S.String }),
      ).annotate({ identifier: "DomainValidationOption" });
    case 1:
      return S.Array(__S(1856, __c58, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String,
          ValidationMethod: S.optional(S.String),
          SubjectAlternativeNames: S.optional(__S(640, __c20, 0)),
          IdempotencyToken: S.optional(S.String),
          DomainValidationOptions: S.optional(__S(1857, __c58, 1)),
          Options: S.optional(__S(928, __c29, 0)),
          CertificateAuthorityArn: S.optional(S.String),
          Tags: S.optional(__S(65, __c2, 1)),
          KeyAlgorithm: S.optional(S.String),
          ManagedBy: S.optional(S.String),
          CertificateUsage: S.optional(S.String),
          RootHierarchyType: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "RequestCertificateRequest" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateArn: S.String, Domain: S.String, ValidationDomain: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "ResendValidationEmailRequest" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateAuthorityArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-INVENTORY" } }),
          ),
        ),
      ).annotate({ identifier: "RestoreMemberCertificateAuthorityInput" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AcmeEndpointArn: S.String, AccountUrl: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "RevokeAcmeAccountRequest" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AcmeExternalAccountBindingArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "RevokeAcmeExternalAccountBindingRequest" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateArn: S.String, RevocationReason: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "RevokeCertificateRequest" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateArn: S.String, RevocationReason: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-INVENTORY" } }),
          ),
        ),
      ).annotate({ identifier: "RevokeMemberCertificateInput" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateAuthorityArn: S.String,
          CertificateSerial: S.String,
          RevocationReason: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-INVENTORY" } }),
          ),
        ),
      ).annotate({ identifier: "RevokeMemberIssuedCertificateInput" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.Array(
        /*@__PURE__*/ S.suspend(() => __S(2120, __c66, 8)).annotate({
          identifier: "CertificateFilterStatement",
        }),
      );
    case 1:
      return S.suspend(() => S.Struct({ Value: S.String, ComparisonOperator: S.String })).annotate({
        identifier: "CommonNameFilter",
      });
    case 2:
      return S.Union([/*@__PURE__*/ S.Struct({ CommonName: __S(2113, __c66, 1) })]);
    case 3:
      return S.Union([/*@__PURE__*/ S.Struct({ DnsName: __S(2113, __c66, 1) })]);
    case 4:
      return S.suspend(() =>
        S.Struct({
          Start: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          End: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "TimestampRange" });
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({ Subject: __S(2114, __c66, 2) }),
        /*@__PURE__*/ S.Struct({ SubjectAlternativeName: __S(2115, __c66, 3) }),
        /*@__PURE__*/ S.Struct({ ExtendedKeyUsage: S.String }),
        /*@__PURE__*/ S.Struct({ KeyUsage: S.String }),
        /*@__PURE__*/ S.Struct({ KeyAlgorithm: S.String }),
        /*@__PURE__*/ S.Struct({ SerialNumber: S.String }),
        /*@__PURE__*/ S.Struct({ NotAfter: __S(2116, __c66, 4) }),
        /*@__PURE__*/ S.Struct({ NotBefore: __S(2116, __c66, 4) }),
      ]);
    case 6:
      return S.Union([
        /*@__PURE__*/ S.Struct({ Status: S.String }),
        /*@__PURE__*/ S.Struct({ RenewalStatus: S.String }),
        /*@__PURE__*/ S.Struct({ Type: S.String }),
        /*@__PURE__*/ S.Struct({ InUse: S.Boolean }),
        /*@__PURE__*/ S.Struct({ Exported: S.Boolean }),
        /*@__PURE__*/ S.Struct({ ExportOption: S.String }),
        /*@__PURE__*/ S.Struct({ ManagedBy: S.String }),
        /*@__PURE__*/ S.Struct({ ValidationMethod: S.String }),
        /*@__PURE__*/ S.Struct({ CertificateKeyPairOrigin: S.String }),
        /*@__PURE__*/ S.Struct({ AcmeEndpointArn: S.String }),
        /*@__PURE__*/ S.Struct({ AcmeAccountId: S.String }),
        /*@__PURE__*/ S.Struct({ RootHierarchyType: S.String }),
      ]);
    case 7:
      return S.Union([
        /*@__PURE__*/ S.Struct({ CertificateArn: S.String }),
        /*@__PURE__*/ S.Struct({ X509AttributeFilter: __S(2117, __c66, 5) }),
        /*@__PURE__*/ S.Struct({ AcmCertificateMetadataFilter: __S(2118, __c66, 6) }),
      ]);
    case 8:
      return S.Union([
        /*@__PURE__*/ S.Struct({
          And: /*@__PURE__*/ S.suspend(() => __S(2112, __c66, 0)).annotate({
            identifier: "CertificateFilterStatementList",
          }),
        }),
        /*@__PURE__*/ S.Struct({
          Or: /*@__PURE__*/ S.suspend(() => __S(2112, __c66, 0)).annotate({
            identifier: "CertificateFilterStatementList",
          }),
        }),
        /*@__PURE__*/ S.Struct({
          Not: /*@__PURE__*/ S.suspend(() => __S(2120, __c66, 8)).annotate({
            identifier: "CertificateFilterStatement",
          }),
        }),
        /*@__PURE__*/ S.Struct({ Filter: __S(2119, __c66, 7) }),
      ]);
    case 9:
      return S.suspend(() =>
        S.Struct({
          FilterStatement: S.optional(__S(2120, __c66, 8)),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          SortBy: S.optional(S.String),
          SortOrder: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "SearchCertificatesRequest" });
    case 10:
      return S.suspend(() =>
        S.Struct({ ObjectIdentifier: S.optional(S.String), Value: S.optional(S.String) }),
      ).annotate({ identifier: "CustomAttribute" });
    case 11:
      return S.Array(__S(2122, __c66, 10));
    case 12:
      return S.suspend(() =>
        S.Struct({
          CommonName: S.optional(S.String),
          DomainComponents: S.optional(__S(640, __c20, 0)),
          Country: S.optional(S.String),
          CustomAttributes: S.optional(__S(2123, __c66, 11)),
          DistinguishedNameQualifier: S.optional(S.String),
          GenerationQualifier: S.optional(S.String),
          GivenName: S.optional(S.String),
          Initials: S.optional(S.String),
          Locality: S.optional(S.String),
          Organization: S.optional(S.String),
          OrganizationalUnit: S.optional(S.String),
          Pseudonym: S.optional(S.String),
          SerialNumber: S.optional(S.String),
          State: S.optional(S.String),
          Surname: S.optional(S.String),
          Title: S.optional(S.String),
        }),
      ).annotate({ identifier: "DistinguishedName" });
    case 13:
      return S.Union([
        /*@__PURE__*/ S.Struct({ DirectoryName: __S(2124, __c66, 12) }),
        /*@__PURE__*/ S.Struct({ DnsName: S.String }),
        /*@__PURE__*/ S.Struct({ IpAddress: S.String }),
        /*@__PURE__*/ S.Struct({ OtherName: __S(2122, __c66, 10) }),
        /*@__PURE__*/ S.Struct({ RegisteredId: S.String }),
        /*@__PURE__*/ S.Struct({ Rfc822Name: S.String }),
        /*@__PURE__*/ S.Struct({ UniformResourceIdentifier: S.String }),
      ]);
    case 14:
      return S.Array(__S(2125, __c66, 13));
    case 15:
      return S.suspend(() =>
        S.Struct({
          Issuer: S.optional(__S(2124, __c66, 12)),
          Subject: S.optional(__S(2124, __c66, 12)),
          SubjectAlternativeNames: S.optional(__S(2126, __c66, 14)),
          ExtendedKeyUsages: S.optional(__S(256, __c8, 0)),
          KeyAlgorithm: S.optional(S.String),
          KeyUsages: S.optional(__S(256, __c8, 0)),
          SerialNumber: S.optional(S.String),
          NotAfter: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          NotBefore: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "X509Attributes" });
    case 16:
      return S.suspend(() =>
        S.Struct({
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Exported: S.optional(S.Boolean),
          ImportedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          InUse: S.optional(S.Boolean),
          IssuedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          RenewalEligibility: S.optional(S.String),
          RevokedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Status: S.optional(S.String),
          RenewalStatus: S.optional(S.String),
          Type: S.optional(S.String),
          ExportOption: S.optional(S.String),
          ManagedBy: S.optional(S.String),
          ValidationMethod: S.optional(S.String),
          CertificateKeyPairOrigin: S.optional(S.String),
          AcmeEndpointArn: S.optional(S.String),
          AcmeAccountId: S.optional(S.String),
          CertificateUsage: S.optional(S.String),
          RootHierarchyType: S.optional(S.String),
        }),
      ).annotate({ identifier: "AcmCertificateMetadata" });
    case 17:
      return S.Union([/*@__PURE__*/ S.Struct({ AcmCertificateMetadata: __S(2128, __c66, 16) })]);
    case 18:
      return S.suspend(() =>
        S.Struct({
          CertificateArn: S.optional(S.String),
          X509Attributes: S.optional(__S(2127, __c66, 15)),
          CertificateMetadata: S.optional(__S(2129, __c66, 17)),
        }),
      ).annotate({ identifier: "CertificateSearchResult" });
    case 19:
      return S.Array(__S(2130, __c66, 18));
    case 20:
      return S.suspend(() =>
        S.Struct({ Results: S.optional(__S(2131, __c66, 19)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "SearchCertificatesResponse" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.Array(
        /*@__PURE__*/ S.suspend(() => __S(2149, __c67, 5)).annotate({
          identifier: "InventoryFilterStatement",
        }),
      );
    case 1:
      return S.suspend(() => S.Struct({ Value: S.String, Match: S.String })).annotate({
        identifier: "DomainPredicate",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          After: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Before: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "InventoryTimeRange" });
    case 3:
      return S.suspend(() => S.Struct({ Value: S.String, Relationship: S.String })).annotate({
        identifier: "PrivateCaCertificateAuthorityArnPredicate",
      });
    case 4:
      return S.Union([
        /*@__PURE__*/ S.Struct({ Identifier: S.String }),
        /*@__PURE__*/ S.Struct({ MaterialType: S.String }),
        /*@__PURE__*/ S.Struct({ AccountId: S.String }),
        /*@__PURE__*/ S.Struct({ Region: S.String }),
        /*@__PURE__*/ S.Struct({ IssuanceType: S.String }),
        /*@__PURE__*/ S.Struct({ KeyAlgorithm: S.String }),
        /*@__PURE__*/ S.Struct({ UsageStatus: S.String }),
        /*@__PURE__*/ S.Struct({ Issuer: S.String }),
        /*@__PURE__*/ S.Struct({ Domain: __S(2145, __c67, 1) }),
        /*@__PURE__*/ S.Struct({ NotAfter: __S(2146, __c67, 2) }),
        /*@__PURE__*/ S.Struct({ RelatedResourceType: S.String }),
        /*@__PURE__*/ S.Struct({ HighestFindingSeverity: S.String }),
        /*@__PURE__*/ S.Struct({ AcmCertificateArn: __S(2145, __c67, 1) }),
        /*@__PURE__*/ S.Struct({ PcaCertificateArn: S.String }),
        /*@__PURE__*/ S.Struct({ PcaCertificateAuthorityArn: __S(2147, __c67, 3) }),
        /*@__PURE__*/ S.Struct({ IssuerWords: S.String }),
        /*@__PURE__*/ S.Struct({ SignatureAlgorithm: S.String }),
      ]);
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({
          And: /*@__PURE__*/ S.suspend(() => __S(2144, __c67, 0)).annotate({
            identifier: "InventoryFilterStatementList",
          }),
        }),
        /*@__PURE__*/ S.Struct({
          Or: /*@__PURE__*/ S.suspend(() => __S(2144, __c67, 0)).annotate({
            identifier: "InventoryFilterStatementList",
          }),
        }),
        /*@__PURE__*/ S.Struct({
          Not: /*@__PURE__*/ S.suspend(() => __S(2149, __c67, 5)).annotate({
            identifier: "InventoryFilterStatement",
          }),
        }),
        /*@__PURE__*/ S.Struct({ Filter: __S(2148, __c67, 4) }),
      ]);
    case 6:
      return S.suspend(() =>
        S.Struct({
          Filter: S.optional(__S(2149, __c67, 5)),
          SortBy: S.optional(S.String),
          SortOrder: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-INVENTORY" } }),
          ),
        ),
      ).annotate({ identifier: "SearchInventoryInput" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          NotBefore: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          NotAfter: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "ValidityWindow" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          Subject: S.optional(S.String),
          Identifiers: __S(640, __c20, 0),
          HasAdditionalIdentifiers: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "InventoryCertificateIdentity" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          Critical: S.Number,
          High: S.Number,
          Medium: S.Number,
          Low: S.Number,
          Informational: S.Number,
        }),
      ).annotate({ identifier: "FindingCounts" });
    case 10:
      return S.suspend(() =>
        S.Struct({
          Issuer: S.String,
          SerialNumber: S.String,
          NotBefore: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          NotAfter: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          SubjectAlternativeNames: __S(640, __c20, 0),
          KeyAlgorithm: S.String,
          IssuanceType: S.String,
          SignatureAlgorithm: S.optional(S.String),
          KeySizeBits: S.optional(S.Number),
        }),
      ).annotate({ identifier: "InventoryX509Details" });
    case 11:
      return S.suspend(() =>
        S.Struct({
          Identifier: S.String,
          MaterialType: S.String,
          Validity: __S(2151, __c67, 7),
          Identity: __S(2152, __c67, 8),
          UsageCount: S.Number,
          FindingCounts: S.optional(__S(2153, __c67, 9)),
          X509Details: S.optional(__S(2154, __c67, 10)),
          HighestFindingSeverity: S.optional(S.String),
          RelatedResourceCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "InventoryCertificate" });
    case 12:
      return S.Array(__S(2155, __c67, 11));
    case 13:
      return S.suspend(() =>
        S.Struct({
          Certificates: __S(2156, __c67, 12),
          NextToken: S.optional(S.String),
          TotalCount: S.Number,
          TotalCountRelation: S.String,
        }),
      ).annotate({ identifier: "SearchInventoryOutput" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String, Tags: __S(65, __c2, 1) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "TagResourceRequest" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String, TagKeys: __S(640, __c20, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "UntagResourceRequest" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AcmeDomainValidationArn: S.String,
          PrevalidationOptions: S.optional(__S(193, __c6, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "UpdateAcmeDomainValidationRequest" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AcmeEndpointArn: S.String,
          AuthorizationBehavior: S.optional(S.String),
          Contact: S.optional(S.String),
          CertificateAuthority: S.optional(__S(289, __c9, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-ACME" } }),
          ),
        ),
      ).annotate({ identifier: "UpdateAcmeEndpointRequest" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateArn: S.String, Options: __S(928, __c29, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM" } }),
          ),
        ),
      ).annotate({ identifier: "UpdateCertificateOptionsRequest" });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ OmitExtension: S.Boolean })).annotate({
        identifier: "PrivateCaCrlDistributionPointExtensionConfiguration",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Enabled: S.Boolean,
          ExpirationInDays: S.optional(S.Number),
          CustomCname: S.optional(S.String),
          S3ObjectAcl: S.optional(S.String),
          CrlDistributionPointExtensionConfiguration: S.optional(__S(2336, __c73, 0)),
          CrlType: S.optional(S.String),
          CustomPath: S.optional(S.String),
        }),
      ).annotate({ identifier: "PrivateCaCrlConfiguration" });
    case 2:
      return S.suspend(() =>
        S.Struct({ Enabled: S.Boolean, OcspCustomCname: S.optional(S.String) }),
      ).annotate({ identifier: "PrivateCaOcspConfiguration" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          CrlConfiguration: S.optional(__S(2337, __c73, 1)),
          OcspConfiguration: S.optional(__S(2338, __c73, 2)),
        }),
      ).annotate({ identifier: "PrivateCaRevocationConfiguration" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          CertificateAuthorityArn: S.String,
          Status: S.optional(S.String),
          RevocationConfiguration: S.optional(__S(2339, __c73, 3)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-INVENTORY" } }),
          ),
        ),
      ).annotate({ identifier: "UpdateMemberCertificateAuthorityInput" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateArn: S.String, Options: __S(1536, __c48, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.StaticContextParams({ ServiceType: { value: "ACM-INVENTORY" } }),
          ),
        ),
      ).annotate({ identifier: "UpdateMemberCertificateOptionsInput" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
