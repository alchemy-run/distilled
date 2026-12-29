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
const svc = /*@__PURE__*/ T.AwsApiService({ sdkId: "ACM PCA", serviceShapeName: "ACMPrivateCA" });
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "acm-pca" });
const ver = /*@__PURE__*/ T.ServiceVersion("2017-08-22");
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
              `https://acm-pca-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            if (_.getAttr(PartitionResult, "name") === "aws-us-gov") {
              return e(`https://acm-pca.${Region}.amazonaws.com`);
            }
            return e(`https://acm-pca-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(
              `https://acm-pca.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://acm-pca.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://acm-pca.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "ACMPCA",
  service: "ACMPCA",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class CertificateMismatchException
  extends /*@__PURE__*/ S.TaggedError<CertificateMismatchException>()(
    "CertificateMismatchException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class ConcurrentModificationException
  extends /*@__PURE__*/ S.TaggedError<ConcurrentModificationException>()(
    "ConcurrentModificationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()("ConflictException", {
    message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
    resourceId: S.String,
  }) {}
export class InvalidArgsException
  extends /*@__PURE__*/ S.TaggedError<InvalidArgsException>()("InvalidArgsException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InvalidArnException
  extends /*@__PURE__*/ S.TaggedError<InvalidArnException>()("InvalidArnException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InvalidNextTokenException
  extends /*@__PURE__*/ S.TaggedError<InvalidNextTokenException>()("InvalidNextTokenException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InvalidPolicyException
  extends /*@__PURE__*/ S.TaggedError<InvalidPolicyException>()("InvalidPolicyException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InvalidRequestException
  extends /*@__PURE__*/ S.TaggedError<InvalidRequestException>()("InvalidRequestException", {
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
  }).pipe(C.withThrottlingError, C.withRetryableError) {}
export class LockoutPreventedException
  extends /*@__PURE__*/ S.TaggedError<LockoutPreventedException>()("LockoutPreventedException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class MalformedCertificateException
  extends /*@__PURE__*/ S.TaggedError<MalformedCertificateException>()(
    "MalformedCertificateException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class MalformedCSRException
  extends /*@__PURE__*/ S.TaggedError<MalformedCSRException>()("MalformedCSRException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class PermissionAlreadyExistsException
  extends /*@__PURE__*/ S.TaggedError<PermissionAlreadyExistsException>()(
    "PermissionAlreadyExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ).pipe(C.withAlreadyExistsError) {}
export class RequestAlreadyProcessedException
  extends /*@__PURE__*/ S.TaggedError<RequestAlreadyProcessedException>()(
    "RequestAlreadyProcessedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class RequestFailedException
  extends /*@__PURE__*/ S.TaggedError<RequestFailedException>()("RequestFailedException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class RequestInProgressException
  extends /*@__PURE__*/ S.TaggedError<RequestInProgressException>()("RequestInProgressException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class ResourceInUseException
  extends /*@__PURE__*/ S.TaggedError<ResourceInUseException>()("ResourceInUseException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()("ResourceNotFoundException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class TooManyTagsException
  extends /*@__PURE__*/ S.TaggedError<TooManyTagsException>()("TooManyTagsException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export type Arn = string;
export type AwsRegion = string;
export type TagKey = string;
export type TagValue = string;
export interface Tag {
  Key: string;
  Value?: string | undefined;
}
export type TagList = Tag[];
export type ClientToken = string;
export interface BatchCreateCertificateAuthorityReplicaRequestEntry {
  ReplicaRegion: string;
  Tags?: Tag[] | undefined;
  IdempotencyToken: string;
}
export type BatchCreateCertificateAuthorityReplicaRequestEntryList =
  BatchCreateCertificateAuthorityReplicaRequestEntry[];
export interface BatchCreateCertificateAuthorityReplicaRequest {
  CertificateAuthorityArn: string;
  Replicas: BatchCreateCertificateAuthorityReplicaRequestEntry[];
}
export type CertificateAuthorityStatus =
  | "CREATING"
  | "PENDING_CERTIFICATE"
  | "ACTIVE"
  | "DELETED"
  | "DISABLED"
  | "EXPIRED"
  | "FAILED"
  | (string & {});
export type FailureReason = "REQUEST_TIMED_OUT" | "UNSUPPORTED_ALGORITHM" | "OTHER" | (string & {});
export interface Replica {
  Arn?: string | undefined;
  Region?: string | undefined;
  Status?: CertificateAuthorityStatus | undefined;
  FailureReason?: FailureReason | undefined;
}
export type Replicas = Replica[];
export type ReplicaFailureReason =
  | "REQUEST_TIMED_OUT"
  | "LIMIT_EXCEEDED"
  | "INVALID_TAG"
  | "CONFLICT"
  | "REQUEST_IN_PROGRESS"
  | "OTHER"
  | (string & {});
export interface FailedReplica {
  Region: string;
  FailureReason: ReplicaFailureReason;
  Message: string;
}
export type FailedReplicas = FailedReplica[];
export interface BatchCreateCertificateAuthorityReplicaResponse {
  Successful?: Replica[] | undefined;
  Failed?: FailedReplica[] | undefined;
}
export type KeyAlgorithm =
  | "RSA_2048"
  | "RSA_3072"
  | "RSA_4096"
  | "EC_prime256v1"
  | "EC_secp384r1"
  | "EC_secp521r1"
  | "ML_DSA_44"
  | "ML_DSA_65"
  | "ML_DSA_87"
  | "SM2"
  | (string & {});
export type SigningAlgorithm =
  | "SHA256WITHECDSA"
  | "SHA384WITHECDSA"
  | "SHA512WITHECDSA"
  | "SHA256WITHRSA"
  | "SHA384WITHRSA"
  | "SHA512WITHRSA"
  | "SHA256WITHRSA_PSS"
  | "SHA384WITHRSA_PSS"
  | "SHA512WITHRSA_PSS"
  | "SM3WITHSM2"
  | "ML_DSA_44"
  | "ML_DSA_65"
  | "ML_DSA_87"
  | (string & {});
export type CountryCodeString = string;
export type String64 = string;
export type ASN1PrintableString64 = string;
export type String128 = string;
export type String40 = string;
export type String16 = string;
export type String5 = string;
export type String3 = string;
export type CustomObjectIdentifier = string;
export type String1To256 = string;
export interface CustomAttribute {
  ObjectIdentifier: string;
  Value: string;
}
export type CustomAttributeList = CustomAttribute[];
export interface ASN1Subject {
  Country?: string | undefined;
  Organization?: string | undefined;
  OrganizationalUnit?: string | undefined;
  DistinguishedNameQualifier?: string | undefined;
  State?: string | undefined;
  CommonName?: string | undefined;
  SerialNumber?: string | undefined;
  Locality?: string | undefined;
  Title?: string | undefined;
  Surname?: string | undefined;
  GivenName?: string | undefined;
  Initials?: string | undefined;
  Pseudonym?: string | undefined;
  GenerationQualifier?: string | undefined;
  CustomAttributes?: CustomAttribute[] | undefined;
}
export interface KeyUsage {
  DigitalSignature?: boolean | undefined;
  NonRepudiation?: boolean | undefined;
  KeyEncipherment?: boolean | undefined;
  DataEncipherment?: boolean | undefined;
  KeyAgreement?: boolean | undefined;
  KeyCertSign?: boolean | undefined;
  CRLSign?: boolean | undefined;
  EncipherOnly?: boolean | undefined;
  DecipherOnly?: boolean | undefined;
}
export type AccessMethodType =
  | "CA_REPOSITORY"
  | "RESOURCE_PKI_MANIFEST"
  | "RESOURCE_PKI_NOTIFY"
  | (string & {});
export interface AccessMethod {
  CustomObjectIdentifier?: string | undefined;
  AccessMethodType?: AccessMethodType | undefined;
}
export type String256 = string;
export interface OtherName {
  TypeId: string;
  Value: string;
}
export type String253 = string;
export interface EdiPartyName {
  PartyName: string;
  NameAssigner?: string | undefined;
}
export type String39 = string;
export interface GeneralName {
  OtherName?: OtherName | undefined;
  Rfc822Name?: string | undefined;
  DnsName?: string | undefined;
  DirectoryName?: ASN1Subject | undefined;
  EdiPartyName?: EdiPartyName | undefined;
  UniformResourceIdentifier?: string | undefined;
  IpAddress?: string | undefined;
  RegisteredId?: string | undefined;
}
export interface AccessDescription {
  AccessMethod: AccessMethod;
  AccessLocation: GeneralName;
}
export type AccessDescriptionList = AccessDescription[];
export interface CsrExtensions {
  KeyUsage?: KeyUsage | undefined;
  SubjectInformationAccess?: AccessDescription[] | undefined;
}
export interface CertificateAuthorityConfiguration {
  KeyAlgorithm: KeyAlgorithm;
  SigningAlgorithm: SigningAlgorithm;
  Subject: ASN1Subject;
  CsrExtensions?: CsrExtensions | undefined;
}
export type Integer1To5000 = number;
export type CnameString = string;
export type S3BucketName3To255 = string;
export type S3ObjectAcl = "PUBLIC_READ" | "BUCKET_OWNER_FULL_CONTROL" | (string & {});
export interface CrlDistributionPointExtensionConfiguration {
  OmitExtension: boolean;
}
export type CrlType = "COMPLETE" | "PARTITIONED" | (string & {});
export type CrlPathString = string;
export interface CrlConfiguration {
  Enabled: boolean;
  ExpirationInDays?: number | undefined;
  CustomCname?: string | undefined;
  S3BucketName?: string | undefined;
  S3ObjectAcl?: S3ObjectAcl | undefined;
  CrlDistributionPointExtensionConfiguration?:
    | CrlDistributionPointExtensionConfiguration
    | undefined;
  CrlType?: CrlType | undefined;
  CustomPath?: string | undefined;
}
export interface OcspConfiguration {
  Enabled: boolean;
  OcspCustomCname?: string | undefined;
}
export interface RevocationConfiguration {
  CrlConfiguration?: CrlConfiguration | undefined;
  OcspConfiguration?: OcspConfiguration | undefined;
}
export type CertificateAuthorityType = "ROOT" | "SUBORDINATE" | (string & {});
export type IdempotencyToken = string;
export type KeyStorageSecurityStandard =
  | "FIPS_140_2_LEVEL_2_OR_HIGHER"
  | "FIPS_140_2_LEVEL_3_OR_HIGHER"
  | "CCPC_LEVEL_1_OR_HIGHER"
  | (string & {});
export type CertificateAuthorityUsageMode =
  | "GENERAL_PURPOSE"
  | "SHORT_LIVED_CERTIFICATE"
  | "SERVICE_AFFILIATED"
  | (string & {});
export type ServiceAffiliationCode = string;
export interface ServiceAffiliation {
  ServiceAffiliationCode: string;
}
export interface CreateCertificateAuthorityRequest {
  CertificateAuthorityConfiguration: CertificateAuthorityConfiguration;
  RevocationConfiguration?: RevocationConfiguration | undefined;
  CertificateAuthorityType: CertificateAuthorityType;
  IdempotencyToken?: string | undefined;
  KeyStorageSecurityStandard?: KeyStorageSecurityStandard | undefined;
  Tags?: Tag[] | undefined;
  UsageMode?: CertificateAuthorityUsageMode | undefined;
  ServiceAffiliation?: ServiceAffiliation | undefined;
}
export interface CreateCertificateAuthorityResponse {
  CertificateAuthorityArn?: string | undefined;
}
export type AssociatedResourceArn = string;
export interface CreateCertificateAuthorityAssociationRequest {
  CertificateAuthorityArn: string;
  AssociatedResourceArn: string;
}
export interface CreateCertificateAuthorityAssociationResponse {}
export type S3BucketName = string;
export type AuditReportResponseFormat = "JSON" | "CSV" | (string & {});
export interface CreateCertificateAuthorityAuditReportRequest {
  CertificateAuthorityArn: string;
  S3BucketName: string;
  AuditReportResponseFormat: AuditReportResponseFormat;
}
export type AuditReportId = string;
export type S3Key = string;
export interface CreateCertificateAuthorityAuditReportResponse {
  AuditReportId?: string | undefined;
  S3Key?: string | undefined;
}
export interface CreateCertificateAuthorityReplicaRequest {
  CertificateAuthorityArn: string;
  ReplicaRegion: string;
  Tags?: Tag[] | undefined;
  IdempotencyToken?: string | undefined;
}
export interface CreateCertificateAuthorityReplicaResponse {
  Replica?: Replica | undefined;
}
export type Principal = string;
export type AccountId = string;
export type ActionType =
  | "IssueCertificate"
  | "GetCertificate"
  | "ListPermissions"
  | "CreateCertificateAuthorityAssociation"
  | "DescribeCertificateAuthority"
  | "GetCertificateAuthorityCertificate"
  | "DeleteCertificateAuthorityAssociation"
  | (string & {});
export type ActionList = ActionType[];
export interface CreatePermissionRequest {
  CertificateAuthorityArn: string;
  Principal: string;
  SourceAccount?: string | undefined;
  Actions: ActionType[];
}
export interface CreatePermissionResponse {}
export type PermanentDeletionTimeInDays = number;
export interface DeleteCertificateAuthorityRequest {
  CertificateAuthorityArn: string;
  PermanentDeletionTimeInDays?: number | undefined;
}
export interface DeleteCertificateAuthorityResponse {}
export interface DeleteCertificateAuthorityAssociationRequest {
  CertificateAuthorityArn: string;
  AssociatedResourceArn: string;
}
export interface DeleteCertificateAuthorityAssociationResponse {}
export interface DeletePermissionRequest {
  CertificateAuthorityArn: string;
  Principal: string;
  SourceAccount?: string | undefined;
}
export interface DeletePermissionResponse {}
export interface DeletePolicyRequest {
  ResourceArn: string;
}
export interface DeletePolicyResponse {}
export interface DescribeCertificateAuthorityRequest {
  CertificateAuthorityArn: string;
}
export type MultiRegionType = "PRIMARY" | "REPLICA" | (string & {});
export interface MultiRegionConfiguration {
  MultiRegionType?: MultiRegionType | undefined;
}
export interface CertificateAuthority {
  Arn?: string | undefined;
  OwnerAccount?: string | undefined;
  CreatedAt?: Date | undefined;
  LastStateChangeAt?: Date | undefined;
  Type?: CertificateAuthorityType | undefined;
  Serial?: string | undefined;
  Status?: CertificateAuthorityStatus | undefined;
  NotBefore?: Date | undefined;
  NotAfter?: Date | undefined;
  FailureReason?: FailureReason | undefined;
  CertificateAuthorityConfiguration?: CertificateAuthorityConfiguration | undefined;
  RevocationConfiguration?: RevocationConfiguration | undefined;
  RestorableUntil?: Date | undefined;
  KeyStorageSecurityStandard?: KeyStorageSecurityStandard | undefined;
  UsageMode?: CertificateAuthorityUsageMode | undefined;
  ServiceAffiliation?: ServiceAffiliation | undefined;
  MultiRegionConfiguration?: MultiRegionConfiguration | undefined;
}
export interface DescribeCertificateAuthorityResponse {
  CertificateAuthority?: CertificateAuthority | undefined;
}
export interface DescribeCertificateAuthorityAuditReportRequest {
  CertificateAuthorityArn: string;
  AuditReportId: string;
}
export type AuditReportStatus = "CREATING" | "SUCCESS" | "FAILED" | (string & {});
export interface DescribeCertificateAuthorityAuditReportResponse {
  AuditReportStatus?: AuditReportStatus | undefined;
  S3BucketName?: string | undefined;
  S3Key?: string | undefined;
  CreatedAt?: Date | undefined;
}
export interface GetCertificateRequest {
  CertificateAuthorityArn: string;
  CertificateArn: string;
}
export type CertificateBody = string;
export type CertificateChain = string;
export interface GetCertificateResponse {
  Certificate?: string | undefined;
  CertificateChain?: string | undefined;
}
export interface GetCertificateAuthorityCertificateRequest {
  CertificateAuthorityArn: string;
}
export interface GetCertificateAuthorityCertificateResponse {
  Certificate?: string | undefined;
  CertificateChain?: string | undefined;
}
export interface GetCertificateAuthorityCsrRequest {
  CertificateAuthorityArn: string;
}
export type CsrBody = string;
export interface GetCertificateAuthorityCsrResponse {
  Csr?: string | undefined;
}
export interface GetPolicyRequest {
  ResourceArn: string;
}
export type AWSPolicy = string;
export interface GetPolicyResponse {
  Policy?: string | undefined;
}
export type CertificateBodyBlob = Uint8Array;
export type CertificateChainBlob = Uint8Array;
export interface ImportCertificateAuthorityCertificateRequest {
  CertificateAuthorityArn: string;
  Certificate: Uint8Array;
  CertificateChain?: Uint8Array | undefined;
}
export interface ImportCertificateAuthorityCertificateResponse {}
export type PolicyQualifierId = "CPS" | (string & {});
export interface Qualifier {
  CpsUri: string;
}
export interface PolicyQualifierInfo {
  PolicyQualifierId: PolicyQualifierId;
  Qualifier: Qualifier;
}
export type PolicyQualifierInfoList = PolicyQualifierInfo[];
export interface PolicyInformation {
  CertPolicyId: string;
  PolicyQualifiers?: PolicyQualifierInfo[] | undefined;
}
export type CertificatePolicyList = PolicyInformation[];
export type ExtendedKeyUsageType =
  | "SERVER_AUTH"
  | "CLIENT_AUTH"
  | "CODE_SIGNING"
  | "EMAIL_PROTECTION"
  | "TIME_STAMPING"
  | "OCSP_SIGNING"
  | "SMART_CARD_LOGIN"
  | "DOCUMENT_SIGNING"
  | "CERTIFICATE_TRANSPARENCY"
  | (string & {});
export interface ExtendedKeyUsage {
  ExtendedKeyUsageType?: ExtendedKeyUsageType | undefined;
  ExtendedKeyUsageObjectIdentifier?: string | undefined;
}
export type ExtendedKeyUsageList = ExtendedKeyUsage[];
export type GeneralNameList = GeneralName[];
export type Base64String1To4096 = string;
export interface CustomExtension {
  ObjectIdentifier: string;
  Value: string;
  Critical?: boolean | undefined;
}
export type CustomExtensionList = CustomExtension[];
export interface Extensions {
  CertificatePolicies?: PolicyInformation[] | undefined;
  ExtendedKeyUsage?: ExtendedKeyUsage[] | undefined;
  KeyUsage?: KeyUsage | undefined;
  SubjectAlternativeNames?: GeneralName[] | undefined;
  CustomExtensions?: CustomExtension[] | undefined;
}
export interface ApiPassthrough {
  Extensions?: Extensions | undefined;
  Subject?: ASN1Subject | undefined;
}
export type CsrBlob = Uint8Array;
export type PositiveLong = number;
export type ValidityPeriodType =
  | "END_DATE"
  | "ABSOLUTE"
  | "DAYS"
  | "MONTHS"
  | "YEARS"
  | (string & {});
export interface Validity {
  Value: number;
  Type: ValidityPeriodType;
}
export type IssueCertificateReturnValue = "ARN" | "CERTIFICATE" | (string & {});
export interface IssueCertificateRequest {
  ApiPassthrough?: ApiPassthrough | undefined;
  CertificateAuthorityArn: string;
  Csr: Uint8Array;
  SigningAlgorithm: SigningAlgorithm;
  TemplateArn?: string | undefined;
  Validity: Validity;
  ValidityNotBefore?: Validity | undefined;
  IdempotencyToken?: string | undefined;
  ReturnValues?: IssueCertificateReturnValue | undefined;
}
export interface IssueCertificateResponse {
  CertificateArn?: string | undefined;
  Certificate?: string | undefined;
  CertificateChain?: string | undefined;
}
export type MaxResults = number;
export type NextToken = string;
export type ResourceOwner = "SELF" | "OTHER_ACCOUNTS" | (string & {});
export interface ListCertificateAuthoritiesRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  ResourceOwner?: ResourceOwner | undefined;
}
export type CertificateAuthorities = CertificateAuthority[];
export interface ListCertificateAuthoritiesResponse {
  NextToken?: string | undefined;
  CertificateAuthorities?: CertificateAuthority[] | undefined;
}
export interface ListCertificateAuthorityAssociationsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  CertificateAuthorityArn: string;
}
export interface Association {
  CertificateAuthorityArn?: string | undefined;
  AssociatedResourceArn?: string | undefined;
  CreatedAt?: Date | undefined;
}
export type AssociationList = Association[];
export interface ListCertificateAuthorityAssociationsResponse {
  NextToken?: string | undefined;
  Associations?: Association[] | undefined;
  ServiceAffiliation?: ServiceAffiliation | undefined;
}
export interface ListCertificateAuthorityReplicasRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  CertificateAuthorityArn: string;
}
export interface ListCertificateAuthorityReplicasResponse {
  NextToken?: string | undefined;
  Replicas?: Replica[] | undefined;
}
export interface ListPermissionsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  CertificateAuthorityArn: string;
}
export interface Permission {
  CertificateAuthorityArn?: string | undefined;
  CreatedAt?: Date | undefined;
  Principal?: string | undefined;
  SourceAccount?: string | undefined;
  Actions?: ActionType[] | undefined;
  Policy?: string | undefined;
}
export type PermissionList = Permission[];
export interface ListPermissionsResponse {
  NextToken?: string | undefined;
  Permissions?: Permission[] | undefined;
}
export interface ListTagsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  CertificateAuthorityArn: string;
}
export interface ListTagsResponse {
  NextToken?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface PutPolicyRequest {
  ResourceArn: string;
  Policy: string;
}
export interface PutPolicyResponse {}
export interface RestoreCertificateAuthorityRequest {
  CertificateAuthorityArn: string;
}
export interface RestoreCertificateAuthorityResponse {}
export type RevocationReason =
  | "UNSPECIFIED"
  | "KEY_COMPROMISE"
  | "CERTIFICATE_AUTHORITY_COMPROMISE"
  | "AFFILIATION_CHANGED"
  | "SUPERSEDED"
  | "CESSATION_OF_OPERATION"
  | "PRIVILEGE_WITHDRAWN"
  | "A_A_COMPROMISE"
  | (string & {});
export interface RevokeCertificateRequest {
  CertificateAuthorityArn: string;
  CertificateSerial: string;
  RevocationReason: RevocationReason;
}
export interface RevokeCertificateResponse {}
export interface TagCertificateAuthorityRequest {
  CertificateAuthorityArn: string;
  Tags: Tag[];
}
export interface TagCertificateAuthorityResponse {}
export interface UntagCertificateAuthorityRequest {
  CertificateAuthorityArn: string;
  Tags: Tag[];
}
export interface UntagCertificateAuthorityResponse {}
export interface UpdateCertificateAuthorityRequest {
  CertificateAuthorityArn: string;
  RevocationConfiguration?: RevocationConfiguration | undefined;
  Status?: CertificateAuthorityStatus | undefined;
}
export interface UpdateCertificateAuthorityResponse {}
export type BatchCreateCertificateAuthorityReplicaError =
  | InvalidArgsException
  | InvalidArnException
  | InvalidStateException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Creates replicas of an `ACTIVE` multi-Region private certificate authority (CA) in up to 20 Amazon Web Services Regions. Call this operation in the Region of the primary CA. Each replica has the same Amazon Resource Name (ARN) as the primary CA, except for the Region, and counts against the CA quota of its Region.
 *
 * If the request is not valid, for example because the primary CA is not `ACTIVE`, the operation returns an error and creates no replicas.
 *
 * Amazon Web Services Private CA processes each Region independently and lists the results under `Successful` or `Failed`. For more information about failure reasons, see `FailedReplica`.
 *
 * To use this operation, you must have the `acm-pca:CreateCertificateAuthorityReplica` permission on the primary CA, and the `acm-pca:CreateCertificateAuthority` permission in each replica Region. If you tag the replicas, you must also have the `acm-pca:TagCertificateAuthority` permission in each replica Region. Amazon Web Services Private CA checks `acm-pca:CreateCertificateAuthorityReplica` once for each replica. If any replica is denied, the whole request is denied and Amazon Web Services Private CA creates no replicas.
 *
 * Amazon Web Services Private CA creates replicas asynchronously. To check the status of each replica, use the `ListCertificateAuthorityReplicas` operation.
 */
export const batchCreateCertificateAuthorityReplica: API.OperationMethod<
  BatchCreateCertificateAuthorityReplicaRequest & RegionInput,
  BatchCreateCertificateAuthorityReplicaResponse,
  BatchCreateCertificateAuthorityReplicaError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2, __c0, 2) as any as S.Schema<BatchCreateCertificateAuthorityReplicaRequest>,
  output: __S(5, __c0, 5) as any as S.Schema<BatchCreateCertificateAuthorityReplicaResponse>,
  errors: [
    InvalidArgsException,
    InvalidArnException,
    InvalidStateException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchCreateCertificateAuthorityReplica",
  telemetry: TELEMETRY,
  span: "BatchCreateCertificateAuthorityReplica",
}));

export type CreateCertificateAuthorityError =
  | InvalidArgsException
  | InvalidPolicyException
  | InvalidTagException
  | LimitExceededException
  | CommonErrors;
/**
 * Creates a root or subordinate private certificate authority (CA). You must specify the CA configuration, an optional configuration for Online Certificate Status Protocol (OCSP) and/or a certificate revocation list (CRL), the CA type, and an optional idempotency token to avoid accidental creation of multiple CAs. The CA configuration specifies the name of the algorithm and key size to be used to create the CA private key, the type of signing algorithm that the CA uses, and X.500 subject information. The OCSP configuration can optionally specify a custom URL for the OCSP responder. The CRL configuration specifies the CRL expiration period in days (the validity period of the CRL), the Amazon S3 bucket that will contain the CRL, and a CNAME alias for the S3 bucket that is included in certificates issued by the CA. If successful, this action returns the Amazon Resource Name (ARN) of the CA.
 *
 * Both Amazon Web Services Private CA and the IAM principal must have permission to write to the S3 bucket that you specify. If the IAM principal making the call does not have permission to write to the bucket, then an exception is thrown. For more information, see Access policies for CRLs in Amazon S3.
 *
 * Amazon Web Services Private CA assets that are stored in Amazon S3 can be protected with encryption. For more information, see Encrypting Your CRLs.
 */
export const createCertificateAuthority: API.OperationMethod<
  CreateCertificateAuthorityRequest & RegionInput,
  CreateCertificateAuthorityResponse,
  CreateCertificateAuthorityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c4, 0) as any as S.Schema<CreateCertificateAuthorityRequest>,
  output: __S(65, __c4, 1) as any as S.Schema<CreateCertificateAuthorityResponse>,
  errors: [
    InvalidArgsException,
    InvalidPolicyException,
    InvalidTagException,
    LimitExceededException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateCertificateAuthority",
  telemetry: TELEMETRY,
  span: "CreateCertificateAuthority",
}));

export type CreateCertificateAuthorityAssociationError =
  | ConflictException
  | InvalidArgsException
  | InvalidArnException
  | InvalidStateException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Associates an Amazon Web Services resource with a service-affiliated private certificate authority (CA), authorizing the affiliated Amazon Web Services service to use the CA to issue certificates for that resource. The association is identified by the private CA and the Amazon Resource Name (ARN) of the associated resource. This operation is idempotent; associating a resource that is already associated with the private CA succeeds.
 */
export const createCertificateAuthorityAssociation: API.OperationMethod<
  CreateCertificateAuthorityAssociationRequest & RegionInput,
  CreateCertificateAuthorityAssociationResponse,
  CreateCertificateAuthorityAssociationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(144, __c9, 0) as any as S.Schema<CreateCertificateAuthorityAssociationRequest>,
  output: __S(160, __c10, 0) as any as S.Schema<CreateCertificateAuthorityAssociationResponse>,
  errors: [
    ConflictException,
    InvalidArgsException,
    InvalidArnException,
    InvalidStateException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateCertificateAuthorityAssociation",
  telemetry: TELEMETRY,
  span: "CreateCertificateAuthorityAssociation",
}));

export type CreateCertificateAuthorityAuditReportError =
  | InvalidArgsException
  | InvalidArnException
  | InvalidRequestException
  | InvalidStateException
  | RequestFailedException
  | RequestInProgressException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Creates an audit report that lists every time that your CA private key is used to issue a certificate. The IssueCertificate and RevokeCertificate actions use the private key.
 *
 * To save the audit report to your designated Amazon S3 bucket, you must create a bucket policy that grants Amazon Web Services Private CA permission to access and write to it. For an example policy, see Prepare an Amazon S3 bucket for audit reports.
 *
 * Amazon Web Services Private CA assets that are stored in Amazon S3 can be protected with encryption. For more information, see Encrypting Your Audit Reports.
 *
 * You can generate a maximum of one report every 30 minutes.
 */
export const createCertificateAuthorityAuditReport: API.OperationMethod<
  CreateCertificateAuthorityAuditReportRequest & RegionInput,
  CreateCertificateAuthorityAuditReportResponse,
  CreateCertificateAuthorityAuditReportError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(176, __c11, 0) as any as S.Schema<CreateCertificateAuthorityAuditReportRequest>,
  output: __S(177, __c11, 1) as any as S.Schema<CreateCertificateAuthorityAuditReportResponse>,
  errors: [
    InvalidArgsException,
    InvalidArnException,
    InvalidRequestException,
    InvalidStateException,
    RequestFailedException,
    RequestInProgressException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateCertificateAuthorityAuditReport",
  telemetry: TELEMETRY,
  span: "CreateCertificateAuthorityAuditReport",
}));

export type CreateCertificateAuthorityReplicaError =
  | ConflictException
  | InvalidArgsException
  | InvalidArnException
  | InvalidStateException
  | InvalidTagException
  | LimitExceededException
  | RequestInProgressException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Creates a replica of an `ACTIVE` multi-Region private certificate authority (CA) in the Amazon Web Services Region that you specify. Call this operation in the Region of the primary CA. The replica has the same Amazon Resource Name (ARN) as the primary CA, except for the Region, and counts against the CA quota of its Region. If the Region already has a replica, the operation returns a `ConflictException`.
 *
 * Amazon Web Services Private CA creates the replica in its Region with your credentials. To use this operation, you must also have the `acm-pca:CreateCertificateAuthority` permission in the replica Region, and the `acm-pca:TagCertificateAuthority` permission there if you tag the replica.
 *
 * Amazon Web Services Private CA creates replicas asynchronously. To check the status of the replica, use the `ListCertificateAuthorityReplicas` operation.
 */
export const createCertificateAuthorityReplica: API.OperationMethod<
  CreateCertificateAuthorityReplicaRequest & RegionInput,
  CreateCertificateAuthorityReplicaResponse,
  CreateCertificateAuthorityReplicaError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c12, 0) as any as S.Schema<CreateCertificateAuthorityReplicaRequest>,
  output: __S(193, __c12, 1) as any as S.Schema<CreateCertificateAuthorityReplicaResponse>,
  errors: [
    ConflictException,
    InvalidArgsException,
    InvalidArnException,
    InvalidStateException,
    InvalidTagException,
    LimitExceededException,
    RequestInProgressException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateCertificateAuthorityReplica",
  telemetry: TELEMETRY,
  span: "CreateCertificateAuthorityReplica",
}));

export type CreatePermissionError =
  | InvalidArnException
  | InvalidRequestException
  | InvalidStateException
  | LimitExceededException
  | PermissionAlreadyExistsException
  | RequestFailedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Grants one or more permissions on a private CA to the Certificate Manager (ACM) service principal (`acm.amazonaws.com`). These permissions allow ACM to issue and renew ACM certificates that reside in the same Amazon Web Services account as the CA.
 *
 * You can list current permissions with the ListPermissions action and revoke them with the DeletePermission action.
 * **About Permissions**
 *
 * - If the private CA and the certificates it issues reside in the same account, you can use `CreatePermission` to grant permissions for ACM to carry out automatic certificate renewals.
 *
 * - For automatic certificate renewal to succeed, the ACM service principal needs permissions to create, retrieve, and list certificates.
 *
 * - If the private CA and the ACM certificates reside in different accounts, then permissions cannot be used to enable automatic renewals. Instead, the ACM certificate owner must set up a resource-based policy to enable cross-account issuance and renewals. For more information, see Using a Resource Based Policy with Amazon Web Services Private CA.
 */
export const createPermission: API.OperationMethod<
  CreatePermissionRequest & RegionInput,
  CreatePermissionResponse,
  CreatePermissionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(208, __c13, 0) as any as S.Schema<CreatePermissionRequest>,
  output: __S(160, __c10, 0) as any as S.Schema<CreatePermissionResponse>,
  errors: [
    InvalidArnException,
    InvalidRequestException,
    InvalidStateException,
    LimitExceededException,
    PermissionAlreadyExistsException,
    RequestFailedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreatePermission",
  telemetry: TELEMETRY,
  span: "CreatePermission",
}));

export type DeleteCertificateAuthorityError =
  | ConcurrentModificationException
  | InvalidArnException
  | InvalidStateException
  | ResourceInUseException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Deletes a private certificate authority (CA). You must provide the Amazon Resource Name (ARN) of the private CA that you want to delete. You can find the ARN by calling the ListCertificateAuthorities action.
 *
 * Deleting a CA will invalidate other CAs and certificates below it in your CA hierarchy.
 *
 * Before you can delete a CA that you have created and activated, you must disable it. To do this, call the UpdateCertificateAuthority action and set the **CertificateAuthorityStatus** parameter to `DISABLED`.
 *
 * Additionally, you can delete a CA if you are waiting for it to be created (that is, the status of the CA is `CREATING`). You can also delete it if the CA has been created but you haven't yet imported the signed certificate into Amazon Web Services Private CA (that is, the status of the CA is `PENDING_CERTIFICATE`).
 *
 * When you successfully call DeleteCertificateAuthority, the CA's status changes to `DELETED`. However, the CA won't be permanently deleted until the restoration period has passed. By default, if you do not set the `PermanentDeletionTimeInDays` parameter, the CA remains restorable for 30 days. You can set the parameter from 7 to 30 days. The DescribeCertificateAuthority action returns the time remaining in the restoration window of a private CA in the `DELETED` state. To restore an eligible CA, call the RestoreCertificateAuthority action.
 *
 * A private CA can be deleted if it is in the `PENDING_CERTIFICATE`, `CREATING`, `EXPIRED`, `DISABLED`, or `FAILED` state. To delete a CA in the `ACTIVE` state, you must first disable it, or else the delete request results in an exception. If you are deleting a private CA in the `PENDING_CERTIFICATE` or `DISABLED` state, you can set the length of its restoration period to 7-30 days. The default is 30. During this time, the status is set to `DELETED` and the CA can be restored. A private CA deleted in the `CREATING` or `FAILED` state has no assigned restoration period and cannot be restored.
 */
export const deleteCertificateAuthority: API.OperationMethod<
  DeleteCertificateAuthorityRequest & RegionInput,
  DeleteCertificateAuthorityResponse,
  DeleteCertificateAuthorityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(240, __c15, 0) as any as S.Schema<DeleteCertificateAuthorityRequest>,
  output: __S(160, __c10, 0) as any as S.Schema<DeleteCertificateAuthorityResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidArnException,
    InvalidStateException,
    ResourceInUseException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteCertificateAuthority",
  telemetry: TELEMETRY,
  span: "DeleteCertificateAuthority",
}));

export type DeleteCertificateAuthorityAssociationError =
  | InvalidArnException
  | InvalidStateException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Removes the association between an Amazon Web Services resource and a service-affiliated private certificate authority (CA). After the association is removed, the affiliated Amazon Web Services service can no longer use the CA to issue certificates for that resource. This operation is idempotent; removing an association that does not exist succeeds.
 */
export const deleteCertificateAuthorityAssociation: API.OperationMethod<
  DeleteCertificateAuthorityAssociationRequest & RegionInput,
  DeleteCertificateAuthorityAssociationResponse,
  DeleteCertificateAuthorityAssociationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(256, __c16, 0) as any as S.Schema<DeleteCertificateAuthorityAssociationRequest>,
  output: __S(160, __c10, 0) as any as S.Schema<DeleteCertificateAuthorityAssociationResponse>,
  errors: [InvalidArnException, InvalidStateException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteCertificateAuthorityAssociation",
  telemetry: TELEMETRY,
  span: "DeleteCertificateAuthorityAssociation",
}));

export type DeletePermissionError =
  | InvalidArnException
  | InvalidStateException
  | RequestFailedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Revokes permissions on a private CA granted to the Certificate Manager (ACM) service principal (acm.amazonaws.com).
 *
 * These permissions allow ACM to issue and renew ACM certificates that reside in the same Amazon Web Services account as the CA. If you revoke these permissions, ACM will no longer renew the affected certificates automatically.
 *
 * Permissions can be granted with the CreatePermission action and listed with the ListPermissions action.
 * **About Permissions**
 *
 * - If the private CA and the certificates it issues reside in the same account, you can use `CreatePermission` to grant permissions for ACM to carry out automatic certificate renewals.
 *
 * - For automatic certificate renewal to succeed, the ACM service principal needs permissions to create, retrieve, and list certificates.
 *
 * - If the private CA and the ACM certificates reside in different accounts, then permissions cannot be used to enable automatic renewals. Instead, the ACM certificate owner must set up a resource-based policy to enable cross-account issuance and renewals. For more information, see Using a Resource Based Policy with Amazon Web Services Private CA.
 */
export const deletePermission: API.OperationMethod<
  DeletePermissionRequest & RegionInput,
  DeletePermissionResponse,
  DeletePermissionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(272, __c17, 0) as any as S.Schema<DeletePermissionRequest>,
  output: __S(160, __c10, 0) as any as S.Schema<DeletePermissionResponse>,
  errors: [
    InvalidArnException,
    InvalidStateException,
    RequestFailedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeletePermission",
  telemetry: TELEMETRY,
  span: "DeletePermission",
}));

export type DeletePolicyError =
  | ConcurrentModificationException
  | InvalidArnException
  | InvalidRequestException
  | InvalidStateException
  | LockoutPreventedException
  | RequestFailedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Deletes the resource-based policy attached to a private CA. Deletion will remove any access that the policy has granted. If there is no policy attached to the private CA, this action will return successful.
 *
 * If you delete a policy that was applied through Amazon Web Services Resource Access Manager (RAM), the CA will be removed from all shares in which it was included.
 *
 * The Certificate Manager Service Linked Role that the policy supports is not affected when you delete the policy.
 *
 * The current policy can be shown with GetPolicy and updated with PutPolicy.
 * **About Policies**
 *
 * - A policy grants access on a private CA to an Amazon Web Services customer account, to Amazon Web Services Organizations, or to an Amazon Web Services Organizations unit. Policies are under the control of a CA administrator. For more information, see Using a Resource Based Policy with Amazon Web Services Private CA.
 *
 * - A policy permits a user of Certificate Manager (ACM) to issue ACM certificates signed by a CA in another account.
 *
 * - For ACM to manage automatic renewal of these certificates, the ACM user must configure a Service Linked Role (SLR). The SLR allows the ACM service to assume the identity of the user, subject to confirmation against the Amazon Web Services Private CA policy. For more information, see Using a Service Linked Role with ACM.
 *
 * - Updates made in Amazon Web Services Resource Manager (RAM) are reflected in policies. For more information, see Attach a Policy for Cross-Account Access.
 */
export const deletePolicy: API.OperationMethod<
  DeletePolicyRequest & RegionInput,
  DeletePolicyResponse,
  DeletePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(288, __c18, 0) as any as S.Schema<DeletePolicyRequest>,
  output: __S(160, __c10, 0) as any as S.Schema<DeletePolicyResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidArnException,
    InvalidRequestException,
    InvalidStateException,
    LockoutPreventedException,
    RequestFailedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeletePolicy",
  telemetry: TELEMETRY,
  span: "DeletePolicy",
}));

export type DescribeCertificateAuthorityError =
  | InvalidArnException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Lists information about your private certificate authority (CA) or one that has been shared with you. You specify the private CA on input by its ARN (Amazon Resource Name). The output contains the status of your CA. This can be any of the following:
 *
 * - `CREATING` - Amazon Web Services Private CA is creating your private certificate authority.
 *
 * - `PENDING_CERTIFICATE` - The certificate is pending. You must use your Amazon Web Services Private CA-hosted or on-premises root or subordinate CA to sign your private CA CSR and then import it into Amazon Web Services Private CA.
 *
 * - `ACTIVE` - Your private CA is active.
 *
 * - `DISABLED` - Your private CA has been disabled.
 *
 * - `EXPIRED` - Your private CA certificate has expired.
 *
 * - `FAILED` - Your private CA has failed. Your CA can fail because of problems such a network outage or back-end Amazon Web Services failure or other errors. A failed CA can never return to the pending state. You must create a new CA.
 *
 * - `DELETED` - Your private CA is within the restoration period, after which it is permanently deleted. The length of time remaining in the CA's restoration period is also included in this action's output.
 */
export const describeCertificateAuthority: API.OperationMethod<
  DescribeCertificateAuthorityRequest & RegionInput,
  DescribeCertificateAuthorityResponse,
  DescribeCertificateAuthorityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(304, __c19, 0) as any as S.Schema<DescribeCertificateAuthorityRequest>,
  output: __S(305, __c19, 1) as any as S.Schema<DescribeCertificateAuthorityResponse>,
  errors: [InvalidArnException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeCertificateAuthority",
  telemetry: TELEMETRY,
  span: "DescribeCertificateAuthority",
}));

export type DescribeCertificateAuthorityAuditReportError =
  | InvalidArgsException
  | InvalidArnException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Lists information about a specific audit report created by calling the CreateCertificateAuthorityAuditReport action. Audit information is created every time the certificate authority (CA) private key is used. The private key is used when you call the IssueCertificate action or the RevokeCertificate action.
 */
export const describeCertificateAuthorityAuditReport: API.OperationMethod<
  DescribeCertificateAuthorityAuditReportRequest & RegionInput,
  DescribeCertificateAuthorityAuditReportResponse,
  DescribeCertificateAuthorityAuditReportError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(336, __c21, 0) as any as S.Schema<DescribeCertificateAuthorityAuditReportRequest>,
  output: __S(337, __c21, 1) as any as S.Schema<DescribeCertificateAuthorityAuditReportResponse>,
  errors: [InvalidArgsException, InvalidArnException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeCertificateAuthorityAuditReport",
  telemetry: TELEMETRY,
  span: "DescribeCertificateAuthorityAuditReport",
}));

export type GetCertificateError =
  | InvalidArnException
  | InvalidStateException
  | RequestFailedException
  | RequestInProgressException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Retrieves a certificate from your private CA or one that has been shared with you. The ARN of the certificate is returned when you call the IssueCertificate action. You must specify both the ARN of your private CA and the ARN of the issued certificate when calling the **GetCertificate** action. You can retrieve the certificate if it is in the **ISSUED**, **EXPIRED**, or **REVOKED** state. You can call the CreateCertificateAuthorityAuditReport action to create a report that contains information about all of the certificates issued and revoked by your private CA.
 */
export const getCertificate: API.OperationMethod<
  GetCertificateRequest & RegionInput,
  GetCertificateResponse,
  GetCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c22, 0) as any as S.Schema<GetCertificateRequest>,
  output: __S(368, __c23, 0) as any as S.Schema<GetCertificateResponse>,
  errors: [
    InvalidArnException,
    InvalidStateException,
    RequestFailedException,
    RequestInProgressException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCertificate",
  telemetry: TELEMETRY,
  span: "GetCertificate",
}));

export type GetCertificateAuthorityCertificateError =
  | InvalidArnException
  | InvalidStateException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Retrieves the certificate and certificate chain for your private certificate authority (CA) or one that has been shared with you. Both the certificate and the chain are base64 PEM-encoded. The chain does not include the CA certificate. Each certificate in the chain signs the one before it.
 */
export const getCertificateAuthorityCertificate: API.OperationMethod<
  GetCertificateAuthorityCertificateRequest & RegionInput,
  GetCertificateAuthorityCertificateResponse,
  GetCertificateAuthorityCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(384, __c24, 0) as any as S.Schema<GetCertificateAuthorityCertificateRequest>,
  output: __S(368, __c23, 0) as any as S.Schema<GetCertificateAuthorityCertificateResponse>,
  errors: [InvalidArnException, InvalidStateException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCertificateAuthorityCertificate",
  telemetry: TELEMETRY,
  span: "GetCertificateAuthorityCertificate",
}));

export type GetCertificateAuthorityCsrError =
  | InvalidArnException
  | InvalidStateException
  | RequestFailedException
  | RequestInProgressException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Retrieves the certificate signing request (CSR) for your private certificate authority (CA). The CSR is created when you call the CreateCertificateAuthority action. Sign the CSR with your Amazon Web Services Private CA-hosted or on-premises root or subordinate CA. Then import the signed certificate back into Amazon Web Services Private CA by calling the ImportCertificateAuthorityCertificate action. The CSR is returned as a base64 PEM-encoded string.
 */
export const getCertificateAuthorityCsr: API.OperationMethod<
  GetCertificateAuthorityCsrRequest & RegionInput,
  GetCertificateAuthorityCsrResponse,
  GetCertificateAuthorityCsrError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(400, __c25, 0) as any as S.Schema<GetCertificateAuthorityCsrRequest>,
  output: __S(401, __c25, 1) as any as S.Schema<GetCertificateAuthorityCsrResponse>,
  errors: [
    InvalidArnException,
    InvalidStateException,
    RequestFailedException,
    RequestInProgressException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCertificateAuthorityCsr",
  telemetry: TELEMETRY,
  span: "GetCertificateAuthorityCsr",
}));

export type GetPolicyError =
  | InvalidArnException
  | InvalidStateException
  | RequestFailedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Retrieves the resource-based policy attached to a private CA. If either the private CA resource or the policy cannot be found, this action returns a `ResourceNotFoundException`.
 *
 * The policy can be attached or updated with PutPolicy and removed with DeletePolicy.
 * **About Policies**
 *
 * - A policy grants access on a private CA to an Amazon Web Services customer account, to Amazon Web Services Organizations, or to an Amazon Web Services Organizations unit. Policies are under the control of a CA administrator. For more information, see Using a Resource Based Policy with Amazon Web Services Private CA.
 *
 * - A policy permits a user of Certificate Manager (ACM) to issue ACM certificates signed by a CA in another account.
 *
 * - For ACM to manage automatic renewal of these certificates, the ACM user must configure a Service Linked Role (SLR). The SLR allows the ACM service to assume the identity of the user, subject to confirmation against the Amazon Web Services Private CA policy. For more information, see Using a Service Linked Role with ACM.
 *
 * - Updates made in Amazon Web Services Resource Manager (RAM) are reflected in policies. For more information, see Attach a Policy for Cross-Account Access.
 */
export const getPolicy: API.OperationMethod<
  GetPolicyRequest & RegionInput,
  GetPolicyResponse,
  GetPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c26, 0) as any as S.Schema<GetPolicyRequest>,
  output: __S(417, __c26, 1) as any as S.Schema<GetPolicyResponse>,
  errors: [
    InvalidArnException,
    InvalidStateException,
    RequestFailedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPolicy",
  telemetry: TELEMETRY,
  span: "GetPolicy",
}));

export type ImportCertificateAuthorityCertificateError =
  | CertificateMismatchException
  | ConcurrentModificationException
  | InvalidArnException
  | InvalidRequestException
  | InvalidStateException
  | MalformedCertificateException
  | RequestFailedException
  | RequestInProgressException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Imports a signed private CA certificate into Amazon Web Services Private CA. This action is used when you are using a chain of trust whose root is located outside Amazon Web Services Private CA. Before you can call this action, the following preparations must in place:
 *
 * - In Amazon Web Services Private CA, call the CreateCertificateAuthority action to create the private CA that you plan to back with the imported certificate.
 *
 * - Call the GetCertificateAuthorityCsr action to generate a certificate signing request (CSR).
 *
 * - Sign the CSR using a root or intermediate CA hosted by either an on-premises PKI hierarchy or by a commercial CA.
 *
 * - Create a certificate chain and copy the signed certificate and the certificate chain to your working directory.
 *
 * Amazon Web Services Private CA supports three scenarios for installing a CA certificate:
 *
 * - Installing a certificate for a root CA hosted by Amazon Web Services Private CA.
 *
 * - Installing a subordinate CA certificate whose parent authority is hosted by Amazon Web Services Private CA.
 *
 * - Installing a subordinate CA certificate whose parent authority is externally hosted.
 *
 * The following additional requirements apply when you import a CA certificate.
 *
 * - Only a self-signed certificate can be imported as a root CA.
 *
 * - A self-signed certificate cannot be imported as a subordinate CA.
 *
 * - Your certificate chain must not include the private CA certificate that you are importing.
 *
 * - Your root CA must be the last certificate in your chain. The subordinate certificate, if any, that your root CA signed must be next to last. The subordinate certificate signed by the preceding subordinate CA must come next, and so on until your chain is built.
 *
 * - The chain must be PEM-encoded.
 *
 * - The maximum allowed size of a certificate is 32 KB.
 *
 * - The maximum allowed size of a certificate chain is 2 MB.
 *
 * *Enforcement of Critical Constraints*
 *
 * Amazon Web Services Private CA allows the following extensions to be marked critical in the imported CA certificate or chain.
 *
 * - Authority key identifier
 *
 * - Basic constraints (*must* be marked critical)
 *
 * - Certificate policies
 *
 * - Extended key usage
 *
 * - Inhibit anyPolicy
 *
 * - Issuer alternative name
 *
 * - Key usage
 *
 * - Name constraints
 *
 * - Policy mappings
 *
 * - Subject alternative name
 *
 * - Subject directory attributes
 *
 * - Subject key identifier
 *
 * - Subject information access
 *
 * Amazon Web Services Private CA rejects the following extensions when they are marked critical in an imported CA certificate or chain.
 *
 * - Authority information access
 *
 * - CRL distribution points
 *
 * - Freshest CRL
 *
 * - Policy constraints
 *
 * Amazon Web Services Private Certificate Authority will also reject any other extension marked as critical not contained on the preceding list of allowed extensions.
 */
export const importCertificateAuthorityCertificate: API.OperationMethod<
  ImportCertificateAuthorityCertificateRequest & RegionInput,
  ImportCertificateAuthorityCertificateResponse,
  ImportCertificateAuthorityCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(432, __c27, 0) as any as S.Schema<ImportCertificateAuthorityCertificateRequest>,
  output: __S(160, __c10, 0) as any as S.Schema<ImportCertificateAuthorityCertificateResponse>,
  errors: [
    CertificateMismatchException,
    ConcurrentModificationException,
    InvalidArnException,
    InvalidRequestException,
    InvalidStateException,
    MalformedCertificateException,
    RequestFailedException,
    RequestInProgressException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ImportCertificateAuthorityCertificate",
  telemetry: TELEMETRY,
  span: "ImportCertificateAuthorityCertificate",
}));

export type IssueCertificateError =
  | ConflictException
  | InvalidArgsException
  | InvalidArnException
  | InvalidStateException
  | LimitExceededException
  | MalformedCSRException
  | RequestFailedException
  | RequestInProgressException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Uses your private certificate authority (CA), or one that has been shared with you, to issue a client certificate. This action returns the Amazon Resource Name (ARN) of the certificate. You can retrieve the certificate by calling the GetCertificate action and specifying the ARN.
 *
 * You cannot use the ACM **ListCertificateAuthorities** action to retrieve the ARNs of the certificates that you issue by using Amazon Web Services Private CA.
 */
export const issueCertificate: API.OperationMethod<
  IssueCertificateRequest & RegionInput,
  IssueCertificateResponse,
  IssueCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(461, __c28, 13) as any as S.Schema<IssueCertificateRequest>,
  output: __S(462, __c28, 14) as any as S.Schema<IssueCertificateResponse>,
  errors: [
    ConflictException,
    InvalidArgsException,
    InvalidArnException,
    InvalidStateException,
    LimitExceededException,
    MalformedCSRException,
    RequestFailedException,
    RequestInProgressException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "IssueCertificate",
  telemetry: TELEMETRY,
  span: "IssueCertificate",
}));

export type ListCertificateAuthoritiesError = InvalidNextTokenException | CommonErrors;
/**
 * Lists the private certificate authorities that you created by using the CreateCertificateAuthority action.
 */
export const listCertificateAuthorities: API.PaginatedOperationMethod<
  ListCertificateAuthoritiesRequest & RegionInput,
  ListCertificateAuthoritiesResponse,
  ListCertificateAuthoritiesError,
  Credentials | HttpClient.HttpClient,
  CertificateAuthority
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(464, __c29, 0) as any as S.Schema<ListCertificateAuthoritiesRequest>,
  output: __S(466, __c29, 2) as any as S.Schema<ListCertificateAuthoritiesResponse>,
  errors: [InvalidNextTokenException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCertificateAuthorities",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "CertificateAuthorities",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCertificateAuthorities",
})) as any;

export type ListCertificateAuthorityAssociationsError =
  | InvalidArnException
  | InvalidNextTokenException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Lists the resource associations for a service-affiliated private certificate authority (CA). Each entry pairs the private CA with an associated Amazon Web Services resource. The results can be paginated.
 */
export const listCertificateAuthorityAssociations: API.PaginatedOperationMethod<
  ListCertificateAuthorityAssociationsRequest & RegionInput,
  ListCertificateAuthorityAssociationsResponse,
  ListCertificateAuthorityAssociationsError,
  Credentials | HttpClient.HttpClient,
  Association
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(480, __c30, 0) as any as S.Schema<ListCertificateAuthorityAssociationsRequest>,
  output: __S(483, __c30, 3) as any as S.Schema<ListCertificateAuthorityAssociationsResponse>,
  errors: [InvalidArnException, InvalidNextTokenException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCertificateAuthorityAssociations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Associations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCertificateAuthorityAssociations",
})) as any;

export type ListCertificateAuthorityReplicasError =
  | InvalidArgsException
  | InvalidArnException
  | InvalidNextTokenException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Lists the replicas of a multi-Region private certificate authority (CA). Call this operation in the Region of the primary CA, and specify the ARN of the primary CA. The response does not include deleted replicas. We recommend using pagination to ensure that the operation returns quickly and successfully. To retrieve additional replicas, use the `NextToken` value from the response in a subsequent request.
 */
export const listCertificateAuthorityReplicas: API.PaginatedOperationMethod<
  ListCertificateAuthorityReplicasRequest & RegionInput,
  ListCertificateAuthorityReplicasResponse,
  ListCertificateAuthorityReplicasError,
  Credentials | HttpClient.HttpClient,
  Replica
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(496, __c31, 0) as any as S.Schema<ListCertificateAuthorityReplicasRequest>,
  output: __S(497, __c31, 1) as any as S.Schema<ListCertificateAuthorityReplicasResponse>,
  errors: [
    InvalidArgsException,
    InvalidArnException,
    InvalidNextTokenException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCertificateAuthorityReplicas",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Replicas",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCertificateAuthorityReplicas",
})) as any;

export type ListPermissionsError =
  | InvalidArnException
  | InvalidNextTokenException
  | InvalidStateException
  | RequestFailedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * List all permissions on a private CA, if any, granted to the Certificate Manager (ACM) service principal (acm.amazonaws.com).
 *
 * These permissions allow ACM to issue and renew ACM certificates that reside in the same Amazon Web Services account as the CA.
 *
 * Permissions can be granted with the CreatePermission action and revoked with the DeletePermission action.
 * **About Permissions**
 *
 * - If the private CA and the certificates it issues reside in the same account, you can use `CreatePermission` to grant permissions for ACM to carry out automatic certificate renewals.
 *
 * - For automatic certificate renewal to succeed, the ACM service principal needs permissions to create, retrieve, and list certificates.
 *
 * - If the private CA and the ACM certificates reside in different accounts, then permissions cannot be used to enable automatic renewals. Instead, the ACM certificate owner must set up a resource-based policy to enable cross-account issuance and renewals. For more information, see Using a Resource Based Policy with Amazon Web Services Private CA.
 */
export const listPermissions: API.PaginatedOperationMethod<
  ListPermissionsRequest & RegionInput,
  ListPermissionsResponse,
  ListPermissionsError,
  Credentials | HttpClient.HttpClient,
  Permission
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(512, __c32, 0) as any as S.Schema<ListPermissionsRequest>,
  output: __S(515, __c32, 3) as any as S.Schema<ListPermissionsResponse>,
  errors: [
    InvalidArnException,
    InvalidNextTokenException,
    InvalidStateException,
    RequestFailedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPermissions",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Permissions",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPermissions",
})) as any;

export type ListTagsError =
  | InvalidArnException
  | InvalidStateException
  | RequestFailedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Lists the tags, if any, that are associated with your private CA or one that has been shared with you. Tags are labels that you can use to identify and organize your CAs. Each tag consists of a key and an optional value. Call the TagCertificateAuthority action to add one or more tags to your CA. Call the UntagCertificateAuthority action to remove tags.
 */
export const listTags: API.PaginatedOperationMethod<
  ListTagsRequest & RegionInput,
  ListTagsResponse,
  ListTagsError,
  Credentials | HttpClient.HttpClient,
  Tag
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(528, __c33, 0) as any as S.Schema<ListTagsRequest>,
  output: __S(529, __c33, 1) as any as S.Schema<ListTagsResponse>,
  errors: [
    InvalidArnException,
    InvalidStateException,
    RequestFailedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTags",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Tags",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTags",
})) as any;

export type PutPolicyError =
  | ConcurrentModificationException
  | InvalidArnException
  | InvalidPolicyException
  | InvalidRequestException
  | InvalidStateException
  | LockoutPreventedException
  | RequestFailedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Attaches a resource-based policy to a private CA.
 *
 * A policy can also be applied by sharing a private CA through Amazon Web Services Resource Access Manager (RAM). For more information, see Attach a Policy for Cross-Account Access.
 *
 * The policy can be displayed with GetPolicy and removed with DeletePolicy.
 * **About Policies**
 *
 * - A policy grants access on a private CA to an Amazon Web Services customer account, to Amazon Web Services Organizations, or to an Amazon Web Services Organizations unit. Policies are under the control of a CA administrator. For more information, see Using a Resource Based Policy with Amazon Web Services Private CA.
 *
 * - A policy permits a user of Certificate Manager (ACM) to issue ACM certificates signed by a CA in another account.
 *
 * - For ACM to manage automatic renewal of these certificates, the ACM user must configure a Service Linked Role (SLR). The SLR allows the ACM service to assume the identity of the user, subject to confirmation against the Amazon Web Services Private CA policy. For more information, see Using a Service Linked Role with ACM.
 *
 * - Updates made in Amazon Web Services Resource Manager (RAM) are reflected in policies. For more information, see Attach a Policy for Cross-Account Access.
 */
export const putPolicy: API.OperationMethod<
  PutPolicyRequest & RegionInput,
  PutPolicyResponse,
  PutPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c34, 0) as any as S.Schema<PutPolicyRequest>,
  output: __S(160, __c10, 0) as any as S.Schema<PutPolicyResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidArnException,
    InvalidPolicyException,
    InvalidRequestException,
    InvalidStateException,
    LockoutPreventedException,
    RequestFailedException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutPolicy",
  telemetry: TELEMETRY,
  span: "PutPolicy",
}));

export type RestoreCertificateAuthorityError =
  | InvalidArnException
  | InvalidStateException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Restores a certificate authority (CA) that is in the `DELETED` state. You can restore a CA during the period that you defined in the **PermanentDeletionTimeInDays** parameter of the DeleteCertificateAuthority action. Currently, you can specify 7 to 30 days. If you did not specify a **PermanentDeletionTimeInDays** value, by default you can restore the CA at any time in a 30 day period. You can check the time remaining in the restoration period of a private CA in the `DELETED` state by calling the DescribeCertificateAuthority or ListCertificateAuthorities actions. The status of a restored CA is set to its pre-deletion status when the **RestoreCertificateAuthority** action returns. To change its status to `ACTIVE`, call the UpdateCertificateAuthority action. If the private CA was in the `PENDING_CERTIFICATE` state at deletion, you must use the ImportCertificateAuthorityCertificate action to import a certificate authority into the private CA before it can be activated. You cannot restore a CA after the restoration period has ended.
 */
export const restoreCertificateAuthority: API.OperationMethod<
  RestoreCertificateAuthorityRequest & RegionInput,
  RestoreCertificateAuthorityResponse,
  RestoreCertificateAuthorityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(560, __c35, 0) as any as S.Schema<RestoreCertificateAuthorityRequest>,
  output: __S(160, __c10, 0) as any as S.Schema<RestoreCertificateAuthorityResponse>,
  errors: [InvalidArnException, InvalidStateException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RestoreCertificateAuthority",
  telemetry: TELEMETRY,
  span: "RestoreCertificateAuthority",
}));

export type RevokeCertificateError =
  | ConcurrentModificationException
  | InvalidArnException
  | InvalidRequestException
  | InvalidStateException
  | LimitExceededException
  | RequestAlreadyProcessedException
  | RequestFailedException
  | RequestInProgressException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Revokes a certificate that was issued inside Amazon Web Services Private CA. If you enable a certificate revocation list (CRL) when you create or update your private CA, information about the revoked certificates will be included in the CRL. Amazon Web Services Private CA writes the CRL to an S3 bucket that you specify. A CRL is typically updated approximately 30 minutes after a certificate is revoked. If for any reason the CRL update fails, Amazon Web Services Private CA attempts makes further attempts every 15 minutes. With Amazon CloudWatch, you can create alarms for the metrics `CRLGenerated` and `MisconfiguredCRLBucket`. For more information, see Supported CloudWatch Metrics.
 *
 * Both Amazon Web Services Private CA and the IAM principal must have permission to write to the S3 bucket that you specify. If the IAM principal making the call does not have permission to write to the bucket, then an exception is thrown. For more information, see Access policies for CRLs in Amazon S3.
 *
 * Amazon Web Services Private CA also writes revocation information to the audit report. For more information, see CreateCertificateAuthorityAuditReport.
 *
 * You cannot revoke a root CA self-signed certificate.
 */
export const revokeCertificate: API.OperationMethod<
  RevokeCertificateRequest & RegionInput,
  RevokeCertificateResponse,
  RevokeCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(576, __c36, 0) as any as S.Schema<RevokeCertificateRequest>,
  output: __S(160, __c10, 0) as any as S.Schema<RevokeCertificateResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidArnException,
    InvalidRequestException,
    InvalidStateException,
    LimitExceededException,
    RequestAlreadyProcessedException,
    RequestFailedException,
    RequestInProgressException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RevokeCertificate",
  telemetry: TELEMETRY,
  span: "RevokeCertificate",
}));

export type TagCertificateAuthorityError =
  | InvalidArnException
  | InvalidStateException
  | InvalidTagException
  | ResourceNotFoundException
  | TooManyTagsException
  | CommonErrors;
/**
 * Adds one or more tags to your private CA. Tags are labels that you can use to identify and organize your Amazon Web Services resources. Each tag consists of a key and an optional value. You specify the private CA on input by its Amazon Resource Name (ARN). You specify the tag by using a key-value pair. You can apply a tag to just one private CA if you want to identify a specific characteristic of that CA, or you can apply the same tag to multiple private CAs if you want to filter for a common relationship among those CAs. To remove one or more tags, use the UntagCertificateAuthority action. Call the ListTags action to see what tags are associated with your CA.
 *
 * To attach tags to a private CA during the creation procedure, a CA administrator must first associate an inline IAM policy with the `CreateCertificateAuthority` action and explicitly allow tagging. For more information, see Attaching tags to a CA at the time of creation.
 */
export const tagCertificateAuthority: API.OperationMethod<
  TagCertificateAuthorityRequest & RegionInput,
  TagCertificateAuthorityResponse,
  TagCertificateAuthorityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(592, __c37, 0) as any as S.Schema<TagCertificateAuthorityRequest>,
  output: __S(160, __c10, 0) as any as S.Schema<TagCertificateAuthorityResponse>,
  errors: [
    InvalidArnException,
    InvalidStateException,
    InvalidTagException,
    ResourceNotFoundException,
    TooManyTagsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagCertificateAuthority",
  telemetry: TELEMETRY,
  span: "TagCertificateAuthority",
}));

export type UntagCertificateAuthorityError =
  | InvalidArnException
  | InvalidStateException
  | InvalidTagException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Remove one or more tags from your private CA. A tag consists of a key-value pair. If you do not specify the value portion of the tag when calling this action, the tag will be removed regardless of value. If you specify a value, the tag is removed only if it is associated with the specified value. To add tags to a private CA, use the TagCertificateAuthority. Call the ListTags action to see what tags are associated with your CA.
 */
export const untagCertificateAuthority: API.OperationMethod<
  UntagCertificateAuthorityRequest & RegionInput,
  UntagCertificateAuthorityResponse,
  UntagCertificateAuthorityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c38, 0) as any as S.Schema<UntagCertificateAuthorityRequest>,
  output: __S(160, __c10, 0) as any as S.Schema<UntagCertificateAuthorityResponse>,
  errors: [
    InvalidArnException,
    InvalidStateException,
    InvalidTagException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagCertificateAuthority",
  telemetry: TELEMETRY,
  span: "UntagCertificateAuthority",
}));

export type UpdateCertificateAuthorityError =
  | ConcurrentModificationException
  | InvalidArgsException
  | InvalidArnException
  | InvalidPolicyException
  | InvalidStateException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Updates the status or configuration of a private certificate authority (CA). Your private CA must be in the `ACTIVE` or `DISABLED` state before you can update it. You can disable a private CA that is in the `ACTIVE` state or make a CA that is in the `DISABLED` state active again.
 *
 * Both Amazon Web Services Private CA and the IAM principal must have permission to write to the S3 bucket that you specify. If the IAM principal making the call does not have permission to write to the bucket, then an exception is thrown. For more information, see Access policies for CRLs in Amazon S3.
 */
export const updateCertificateAuthority: API.OperationMethod<
  UpdateCertificateAuthorityRequest & RegionInput,
  UpdateCertificateAuthorityResponse,
  UpdateCertificateAuthorityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(624, __c39, 0) as any as S.Schema<UpdateCertificateAuthorityRequest>,
  output: __S(160, __c10, 0) as any as S.Schema<UpdateCertificateAuthorityResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidArgsException,
    InvalidArnException,
    InvalidPolicyException,
    InvalidStateException,
    ResourceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateCertificateAuthority",
  telemetry: TELEMETRY,
  span: "UpdateCertificateAuthority",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ReplicaRegion: S.String,
          Tags: S.optional(__S(17, __c1, 1)),
          IdempotencyToken: S.String,
        }),
      ).annotate({ identifier: "BatchCreateCertificateAuthorityReplicaRequestEntry" });
    case 1:
      return S.Array(__S(0, __c0, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ CertificateAuthorityArn: S.String, Replicas: __S(1, __c0, 1) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "BatchCreateCertificateAuthorityReplicaRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({ Region: S.String, FailureReason: S.String, Message: S.String }),
      ).annotate({ identifier: "FailedReplica" });
    case 4:
      return S.Array(__S(3, __c0, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ Successful: S.optional(__S(48, __c3, 0)), Failed: S.optional(__S(4, __c0, 4)) }),
      ).annotate({ identifier: "BatchCreateCertificateAuthorityReplicaResponse" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Key: S.String, Value: S.optional(S.String) })).annotate({
        identifier: "Tag",
      });
    case 1:
      return S.Array(__S(16, __c1, 0));
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Arn: S.optional(S.String),
          Region: S.optional(S.String),
          Status: S.optional(S.String),
          FailureReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "Replica" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(32, __c2, 0));
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateAuthorityConfiguration: __S(100, __c6, 4),
          RevocationConfiguration: S.optional(__S(131, __c8, 3)),
          CertificateAuthorityType: S.String,
          IdempotencyToken: S.optional(S.String),
          KeyStorageSecurityStandard: S.optional(S.String),
          Tags: S.optional(__S(17, __c1, 1)),
          UsageMode: S.optional(S.String),
          ServiceAffiliation: S.optional(__S(112, __c7, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateCertificateAuthorityRequest" });
    case 1:
      return S.suspend(() => S.Struct({ CertificateAuthorityArn: S.optional(S.String) })).annotate({
        identifier: "CreateCertificateAuthorityResponse",
      });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ ObjectIdentifier: S.String, Value: S.String })).annotate({
        identifier: "CustomAttribute",
      });
    case 1:
      return S.Array(__S(80, __c5, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Country: S.optional(S.String),
          Organization: S.optional(S.String),
          OrganizationalUnit: S.optional(S.String),
          DistinguishedNameQualifier: S.optional(S.String),
          State: S.optional(S.String),
          CommonName: S.optional(S.String),
          SerialNumber: S.optional(S.String),
          Locality: S.optional(S.String),
          Title: S.optional(S.String),
          Surname: S.optional(S.String),
          GivenName: S.optional(S.String),
          Initials: S.optional(S.String),
          Pseudonym: S.optional(S.String),
          GenerationQualifier: S.optional(S.String),
          CustomAttributes: S.optional(__S(81, __c5, 1)),
        }),
      ).annotate({ identifier: "ASN1Subject" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          DigitalSignature: S.optional(S.Boolean),
          NonRepudiation: S.optional(S.Boolean),
          KeyEncipherment: S.optional(S.Boolean),
          DataEncipherment: S.optional(S.Boolean),
          KeyAgreement: S.optional(S.Boolean),
          KeyCertSign: S.optional(S.Boolean),
          CRLSign: S.optional(S.Boolean),
          EncipherOnly: S.optional(S.Boolean),
          DecipherOnly: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "KeyUsage" });
    case 4:
      return S.suspend(() => S.Struct({ TypeId: S.String, Value: S.String })).annotate({
        identifier: "OtherName",
      });
    case 5:
      return S.suspend(() =>
        S.Struct({ PartyName: S.String, NameAssigner: S.optional(S.String) }),
      ).annotate({ identifier: "EdiPartyName" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          OtherName: S.optional(__S(84, __c5, 4)),
          Rfc822Name: S.optional(S.String),
          DnsName: S.optional(S.String),
          DirectoryName: S.optional(__S(82, __c5, 2)),
          EdiPartyName: S.optional(__S(85, __c5, 5)),
          UniformResourceIdentifier: S.optional(S.String),
          IpAddress: S.optional(S.String),
          RegisteredId: S.optional(S.String),
        }),
      ).annotate({ identifier: "GeneralName" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CustomObjectIdentifier: S.optional(S.String),
          AccessMethodType: S.optional(S.String),
        }),
      ).annotate({ identifier: "AccessMethod" });
    case 1:
      return S.suspend(() =>
        S.Struct({ AccessMethod: __S(96, __c6, 0), AccessLocation: __S(86, __c5, 6) }),
      ).annotate({ identifier: "AccessDescription" });
    case 2:
      return S.Array(__S(97, __c6, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          KeyUsage: S.optional(__S(83, __c5, 3)),
          SubjectInformationAccess: S.optional(__S(98, __c6, 2)),
        }),
      ).annotate({ identifier: "CsrExtensions" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          KeyAlgorithm: S.String,
          SigningAlgorithm: S.String,
          Subject: __S(82, __c5, 2),
          CsrExtensions: S.optional(__S(99, __c6, 3)),
        }),
      ).annotate({ identifier: "CertificateAuthorityConfiguration" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ ServiceAffiliationCode: S.String })).annotate({
        identifier: "ServiceAffiliation",
      });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ OmitExtension: S.Boolean })).annotate({
        identifier: "CrlDistributionPointExtensionConfiguration",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Enabled: S.Boolean,
          ExpirationInDays: S.optional(S.Number),
          CustomCname: S.optional(S.String),
          S3BucketName: S.optional(S.String),
          S3ObjectAcl: S.optional(S.String),
          CrlDistributionPointExtensionConfiguration: S.optional(__S(128, __c8, 0)),
          CrlType: S.optional(S.String),
          CustomPath: S.optional(S.String),
        }),
      ).annotate({ identifier: "CrlConfiguration" });
    case 2:
      return S.suspend(() =>
        S.Struct({ Enabled: S.Boolean, OcspCustomCname: S.optional(S.String) }),
      ).annotate({ identifier: "OcspConfiguration" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          CrlConfiguration: S.optional(__S(129, __c8, 1)),
          OcspConfiguration: S.optional(__S(130, __c8, 2)),
        }),
      ).annotate({ identifier: "RevocationConfiguration" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateAuthorityArn: S.String, AssociatedResourceArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateCertificateAuthorityAssociationRequest" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({
        identifier: "CreateCertificateAuthorityAssociationResponse",
      });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateAuthorityArn: S.String,
          S3BucketName: S.String,
          AuditReportResponseFormat: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateCertificateAuthorityAuditReportRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ AuditReportId: S.optional(S.String), S3Key: S.optional(S.String) }),
      ).annotate({ identifier: "CreateCertificateAuthorityAuditReportResponse" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateAuthorityArn: S.String,
          ReplicaRegion: S.String,
          Tags: S.optional(__S(17, __c1, 1)),
          IdempotencyToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateCertificateAuthorityReplicaRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Replica: S.optional(__S(32, __c2, 0)) })).annotate({
        identifier: "CreateCertificateAuthorityReplicaResponse",
      });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateAuthorityArn: S.String,
          Principal: S.String,
          SourceAccount: S.optional(S.String),
          Actions: __S(224, __c14, 0),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreatePermissionRequest" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateAuthorityArn: S.String,
          PermanentDeletionTimeInDays: S.optional(S.Number),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteCertificateAuthorityRequest" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateAuthorityArn: S.String, AssociatedResourceArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteCertificateAuthorityAssociationRequest" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateAuthorityArn: S.String,
          Principal: S.String,
          SourceAccount: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeletePermissionRequest" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeletePolicyRequest" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateAuthorityArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeCertificateAuthorityRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ CertificateAuthority: S.optional(__S(321, __c20, 1)) }),
      ).annotate({ identifier: "DescribeCertificateAuthorityResponse" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ MultiRegionType: S.optional(S.String) })).annotate({
        identifier: "MultiRegionConfiguration",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Arn: S.optional(S.String),
          OwnerAccount: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastStateChangeAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Type: S.optional(S.String),
          Serial: S.optional(S.String),
          Status: S.optional(S.String),
          NotBefore: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          NotAfter: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          FailureReason: S.optional(S.String),
          CertificateAuthorityConfiguration: S.optional(__S(100, __c6, 4)),
          RevocationConfiguration: S.optional(__S(131, __c8, 3)),
          RestorableUntil: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          KeyStorageSecurityStandard: S.optional(S.String),
          UsageMode: S.optional(S.String),
          ServiceAffiliation: S.optional(__S(112, __c7, 0)),
          MultiRegionConfiguration: S.optional(__S(320, __c20, 0)),
        }),
      ).annotate({ identifier: "CertificateAuthority" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateAuthorityArn: S.String, AuditReportId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeCertificateAuthorityAuditReportRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AuditReportStatus: S.optional(S.String),
          S3BucketName: S.optional(S.String),
          S3Key: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "DescribeCertificateAuthorityAuditReportResponse" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateAuthorityArn: S.String, CertificateArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetCertificateRequest" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Certificate: S.optional(S.String), CertificateChain: S.optional(S.String) }),
      ).annotate({ identifier: "GetCertificateResponse" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateAuthorityArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetCertificateAuthorityCertificateRequest" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateAuthorityArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetCertificateAuthorityCsrRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Csr: S.optional(S.String) })).annotate({
        identifier: "GetCertificateAuthorityCsrResponse",
      });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetPolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Policy: S.optional(S.String) })).annotate({
        identifier: "GetPolicyResponse",
      });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateAuthorityArn: S.String,
          Certificate: T.Blob,
          CertificateChain: S.optional(T.Blob),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ImportCertificateAuthorityCertificateRequest" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ CpsUri: S.String })).annotate({ identifier: "Qualifier" });
    case 1:
      return S.suspend(() =>
        S.Struct({ PolicyQualifierId: S.String, Qualifier: __S(448, __c28, 0) }),
      ).annotate({ identifier: "PolicyQualifierInfo" });
    case 2:
      return S.Array(__S(449, __c28, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ CertPolicyId: S.String, PolicyQualifiers: S.optional(__S(450, __c28, 2)) }),
      ).annotate({ identifier: "PolicyInformation" });
    case 4:
      return S.Array(__S(451, __c28, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          ExtendedKeyUsageType: S.optional(S.String),
          ExtendedKeyUsageObjectIdentifier: S.optional(S.String),
        }),
      ).annotate({ identifier: "ExtendedKeyUsage" });
    case 6:
      return S.Array(__S(453, __c28, 5));
    case 7:
      return S.Array(__S(86, __c5, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({ ObjectIdentifier: S.String, Value: S.String, Critical: S.optional(S.Boolean) }),
      ).annotate({ identifier: "CustomExtension" });
    case 9:
      return S.Array(__S(456, __c28, 8));
    case 10:
      return S.suspend(() =>
        S.Struct({
          CertificatePolicies: S.optional(__S(452, __c28, 4)),
          ExtendedKeyUsage: S.optional(__S(454, __c28, 6)),
          KeyUsage: S.optional(__S(83, __c5, 3)),
          SubjectAlternativeNames: S.optional(__S(455, __c28, 7)),
          CustomExtensions: S.optional(__S(457, __c28, 9)),
        }),
      ).annotate({ identifier: "Extensions" });
    case 11:
      return S.suspend(() =>
        S.Struct({
          Extensions: S.optional(__S(458, __c28, 10)),
          Subject: S.optional(__S(82, __c5, 2)),
        }),
      ).annotate({ identifier: "ApiPassthrough" });
    case 12:
      return S.suspend(() => S.Struct({ Value: S.Number, Type: S.String })).annotate({
        identifier: "Validity",
      });
    case 13:
      return S.suspend(() =>
        S.Struct({
          ApiPassthrough: S.optional(__S(459, __c28, 11)),
          CertificateAuthorityArn: S.String,
          Csr: T.Blob,
          SigningAlgorithm: S.String,
          TemplateArn: S.optional(S.String),
          Validity: __S(460, __c28, 12),
          ValidityNotBefore: S.optional(__S(460, __c28, 12)),
          IdempotencyToken: S.optional(S.String),
          ReturnValues: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "IssueCertificateRequest" });
    case 14:
      return S.suspend(() =>
        S.Struct({
          CertificateArn: S.optional(S.String),
          Certificate: S.optional(S.String),
          CertificateChain: S.optional(S.String),
        }),
      ).annotate({ identifier: "IssueCertificateResponse" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          ResourceOwner: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListCertificateAuthoritiesRequest" });
    case 1:
      return S.Array(__S(321, __c20, 1));
    case 2:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          CertificateAuthorities: S.optional(__S(465, __c29, 1)),
        }),
      ).annotate({ identifier: "ListCertificateAuthoritiesResponse" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          CertificateAuthorityArn: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListCertificateAuthorityAssociationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CertificateAuthorityArn: S.optional(S.String),
          AssociatedResourceArn: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "Association" });
    case 2:
      return S.Array(__S(481, __c30, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          Associations: S.optional(__S(482, __c30, 2)),
          ServiceAffiliation: S.optional(__S(112, __c7, 0)),
        }),
      ).annotate({ identifier: "ListCertificateAuthorityAssociationsResponse" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          CertificateAuthorityArn: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListCertificateAuthorityReplicasRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), Replicas: S.optional(__S(48, __c3, 0)) }),
      ).annotate({ identifier: "ListCertificateAuthorityReplicasResponse" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          CertificateAuthorityArn: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListPermissionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CertificateAuthorityArn: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Principal: S.optional(S.String),
          SourceAccount: S.optional(S.String),
          Actions: S.optional(__S(224, __c14, 0)),
          Policy: S.optional(S.String),
        }),
      ).annotate({ identifier: "Permission" });
    case 2:
      return S.Array(__S(513, __c32, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), Permissions: S.optional(__S(514, __c32, 2)) }),
      ).annotate({ identifier: "ListPermissionsResponse" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          CertificateAuthorityArn: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), Tags: S.optional(__S(17, __c1, 1)) }),
      ).annotate({ identifier: "ListTagsResponse" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String, Policy: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutPolicyRequest" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateAuthorityArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "RestoreCertificateAuthorityRequest" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateAuthorityArn: S.String,
          CertificateSerial: S.String,
          RevocationReason: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RevokeCertificateRequest" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateAuthorityArn: S.String, Tags: __S(17, __c1, 1) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagCertificateAuthorityRequest" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateAuthorityArn: S.String, Tags: __S(17, __c1, 1) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagCertificateAuthorityRequest" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateAuthorityArn: S.String,
          RevocationConfiguration: S.optional(__S(131, __c8, 3)),
          Status: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateCertificateAuthorityRequest" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
