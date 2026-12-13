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
const ns = /*@__PURE__*/ T.XmlNamespace("https://iam.amazonaws.com/doc/2010-05-08/");
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "IAM",
  serviceShapeName: "AWSIdentityManagementV20100508",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "iam" });
const ver = /*@__PURE__*/ T.ServiceVersion("2010-05-08");
const proto = /*@__PURE__*/ T.AwsProtocolsAwsQuery();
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
    const _p0 = () => ({ authSchemes: [{ name: "sigv4", signingRegion: "us-east-1" }] });
    const _p1 = () => ({ authSchemes: [{ name: "sigv4", signingRegion: "cn-north-1" }] });
    const _p2 = () => ({ authSchemes: [{ name: "sigv4", signingRegion: "us-gov-west-1" }] });
    const _p3 = () => ({ authSchemes: [{ name: "sigv4", signingRegion: "us-iso-east-1" }] });
    const _p4 = () => ({ authSchemes: [{ name: "sigv4", signingRegion: "us-isob-east-1" }] });
    const _p5 = () => ({ authSchemes: [{ name: "sigv4", signingRegion: "eu-isoe-west-1" }] });
    const _p6 = () => ({ authSchemes: [{ name: "sigv4", signingRegion: "us-isof-south-1" }] });
    const _p7 = () => ({ authSchemes: [{ name: "sigv4", signingRegion: "eusc-de-east-1" }] });
    const _p8 = (_0: unknown) => ({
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
          if (
            _.getAttr(PartitionResult, "name") === "aws" &&
            UseFIPS === false &&
            UseDualStack === false
          ) {
            return e("https://iam.amazonaws.com", _p0(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws" &&
            UseFIPS === true &&
            UseDualStack === false
          ) {
            return e("https://iam-fips.amazonaws.com", _p0(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws" &&
            UseFIPS === false &&
            UseDualStack === true
          ) {
            return e("https://iam.global.api.aws", _p0(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws" &&
            UseFIPS === true &&
            UseDualStack === true
          ) {
            return e("https://iam-fips.global.api.aws", _p0(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-cn" &&
            UseFIPS === false &&
            UseDualStack === true
          ) {
            return e("https://iam.global.api.amazonwebservices.com.cn", _p1(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-cn" &&
            UseFIPS === true &&
            UseDualStack === true
          ) {
            return e("https://iam-fips.api.amazonwebservices.com.cn", _p1(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-cn" &&
            UseFIPS === false &&
            UseDualStack === false
          ) {
            return e("https://iam.cn-north-1.amazonaws.com.cn", _p1(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-cn" &&
            UseFIPS === true &&
            UseDualStack === false
          ) {
            return e("https://iam-fips.amazonaws.com.cn", _p1(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-us-gov" &&
            UseFIPS === false &&
            UseDualStack === true
          ) {
            return e("https://iam.us-gov.api.aws", _p2(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-us-gov" &&
            UseFIPS === true &&
            UseDualStack === true
          ) {
            return e("https://iam.us-gov.api.aws", _p2(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-us-gov" &&
            UseFIPS === false &&
            UseDualStack === false
          ) {
            return e("https://iam.us-gov.amazonaws.com", _p2(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-us-gov" &&
            UseFIPS === true &&
            UseDualStack === false
          ) {
            return e("https://iam.us-gov.amazonaws.com", _p2(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-iso" &&
            UseFIPS === false &&
            UseDualStack === false
          ) {
            return e("https://iam.us-iso-east-1.c2s.ic.gov", _p3(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-iso" &&
            UseFIPS === true &&
            UseDualStack === false
          ) {
            return e("https://iam-fips.us-iso-east-1.c2s.ic.gov", _p3(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-iso" &&
            UseFIPS === false &&
            UseDualStack === true
          ) {
            return e("https://iam.api.aws.ic.gov", _p3(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-iso" &&
            UseFIPS === true &&
            UseDualStack === true
          ) {
            return e("https://iam-fips.api.aws.ic.gov", _p3(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-iso-b" &&
            UseFIPS === false &&
            UseDualStack === false
          ) {
            return e("https://iam.us-isob-east-1.sc2s.sgov.gov", _p4(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-iso-b" &&
            UseFIPS === true &&
            UseDualStack === false
          ) {
            return e("https://iam-fips.us-isob-east-1.sc2s.sgov.gov", _p4(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-iso-b" &&
            UseFIPS === false &&
            UseDualStack === true
          ) {
            return e("https://iam.api.aws.scloud", _p4(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-iso-b" &&
            UseFIPS === true &&
            UseDualStack === true
          ) {
            return e("https://iam-fips.api.aws.scloud", _p4(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-iso-e" &&
            UseFIPS === false &&
            UseDualStack === false
          ) {
            return e("https://iam.eu-isoe-west-1.cloud.adc-e.uk", _p5(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-iso-e" &&
            UseFIPS === true &&
            UseDualStack === false
          ) {
            return e("https://iam-fips.cloud.adc-e.uk", _p5(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-iso-e" &&
            UseFIPS === false &&
            UseDualStack === true
          ) {
            return e("https://iam.api.cloud-aws.adc-e.uk", _p5(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-iso-e" &&
            UseFIPS === true &&
            UseDualStack === true
          ) {
            return e("https://iam-fips.api.cloud-aws.adc-e.uk", _p5(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-iso-f" &&
            UseFIPS === false &&
            UseDualStack === false
          ) {
            return e("https://iam.us-isof-south-1.csp.hci.ic.gov", _p6(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-iso-f" &&
            UseFIPS === true &&
            UseDualStack === false
          ) {
            return e("https://iam-fips.csp.hci.ic.gov", _p6(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-iso-f" &&
            UseFIPS === false &&
            UseDualStack === true
          ) {
            return e("https://iam.api.aws.hci.ic.gov", _p6(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-iso-f" &&
            UseFIPS === true &&
            UseDualStack === true
          ) {
            return e("https://iam-fips.api.aws.hci.ic.gov", _p6(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-eusc" &&
            UseFIPS === false &&
            UseDualStack === false
          ) {
            return e("https://iam.eusc-de-east-1.amazonaws.eu", _p7(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-eusc" &&
            UseFIPS === true &&
            UseDualStack === false
          ) {
            return e("https://iam-fips.amazonaws.eu", _p7(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-eusc" &&
            UseFIPS === false &&
            UseDualStack === true
          ) {
            return e("https://iam.global.api.amazonwebservices.eu", _p7(), {});
          }
          if (
            _.getAttr(PartitionResult, "name") === "aws-eusc" &&
            UseFIPS === true &&
            UseDualStack === true
          ) {
            return e("https://iam-fips.api.amazonwebservices.eu", _p7(), {});
          }
          if (UseFIPS === true && UseDualStack === true) {
            if (
              true === _.getAttr(PartitionResult, "supportsFIPS") &&
              true === _.getAttr(PartitionResult, "supportsDualStack")
            ) {
              return e(
                `https://iam-fips.${_.getAttr(PartitionResult, "implicitGlobalRegion")}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
                _p8(PartitionResult),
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
                `https://iam-fips.${_.getAttr(PartitionResult, "implicitGlobalRegion")}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
                _p8(PartitionResult),
                {},
              );
            }
            return err("FIPS is enabled but this partition does not support FIPS");
          }
          if (UseFIPS === false && UseDualStack === true) {
            if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
              return e(
                `https://iam.${_.getAttr(PartitionResult, "implicitGlobalRegion")}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
                _p8(PartitionResult),
                {},
              );
            }
            return err("DualStack is enabled but this partition does not support DualStack");
          }
          return e(
            `https://iam.${_.getAttr(PartitionResult, "implicitGlobalRegion")}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            _p8(PartitionResult),
            {},
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://iam.{D}","properties":{"authSchemes":[{"name":"sigv4","signingRegion":"us-east-1"}]},"headers":{}}',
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
  prefix: "IAM",
  service: "IAM",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class AccountNotManagementOrDelegatedAdministratorException
  extends /*@__PURE__*/ S.TaggedError<AccountNotManagementOrDelegatedAdministratorException>()(
    "AccountNotManagementOrDelegatedAdministratorException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class CallerIsNotManagementAccountException
  extends /*@__PURE__*/ S.TaggedError<CallerIsNotManagementAccountException>()(
    "CallerIsNotManagementAccountException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ConcurrentModificationException
  extends /*@__PURE__*/ S.TaggedError<ConcurrentModificationException>()(
    "ConcurrentModificationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ConcurrentModification", httpResponseCode: 409 }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError, C.withRetryableError) {}
export class CredentialReportExpiredException
  extends /*@__PURE__*/ S.TaggedError<CredentialReportExpiredException>()(
    "CredentialReportExpiredException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ReportExpired", httpResponseCode: 410 }),
      /*@__PURE__*/ T.HttpError(410),
    ),
  ).pipe(C.withBadRequestError) {}
export class CredentialReportNotPresentException
  extends /*@__PURE__*/ S.TaggedError<CredentialReportNotPresentException>()(
    "CredentialReportNotPresentException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ReportNotPresent", httpResponseCode: 410 }),
      /*@__PURE__*/ T.HttpError(410),
    ),
  ).pipe(C.withBadRequestError) {}
export class CredentialReportNotReadyException
  extends /*@__PURE__*/ S.TaggedError<CredentialReportNotReadyException>()(
    "CredentialReportNotReadyException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ReportInProgress", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DeleteConflictException
  extends /*@__PURE__*/ S.TaggedError<DeleteConflictException>()(
    "DeleteConflictException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DeleteConflict", httpResponseCode: 409 }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError) {}
export class DuplicateCertificateException
  extends /*@__PURE__*/ S.TaggedError<DuplicateCertificateException>()(
    "DuplicateCertificateException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DuplicateCertificate", httpResponseCode: 409 }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError) {}
export class DuplicateSSHPublicKeyException
  extends /*@__PURE__*/ S.TaggedError<DuplicateSSHPublicKeyException>()(
    "DuplicateSSHPublicKeyException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DuplicateSSHPublicKey", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class EntityAlreadyExistsException
  extends /*@__PURE__*/ S.TaggedError<EntityAlreadyExistsException>()(
    "EntityAlreadyExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "EntityAlreadyExists", httpResponseCode: 409 }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError, C.withAlreadyExistsError) {}
export class EntityTemporarilyUnmodifiableException
  extends /*@__PURE__*/ S.TaggedError<EntityTemporarilyUnmodifiableException>()(
    "EntityTemporarilyUnmodifiableException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "EntityTemporarilyUnmodifiable",
        httpResponseCode: 409,
      }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError, C.withRetryableError) {}
export class FeatureDisabledException
  extends /*@__PURE__*/ S.TaggedError<FeatureDisabledException>()(
    "FeatureDisabledException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "FeatureDisabled", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class FeatureEnabledException
  extends /*@__PURE__*/ S.TaggedError<FeatureEnabledException>()(
    "FeatureEnabledException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "FeatureEnabled", httpResponseCode: 409 }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError) {}
export class InvalidAuthenticationCodeException
  extends /*@__PURE__*/ S.TaggedError<InvalidAuthenticationCodeException>()(
    "InvalidAuthenticationCodeException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidAuthenticationCode", httpResponseCode: 403 }),
      /*@__PURE__*/ T.HttpError(403),
    ),
  ).pipe(C.withAuthError) {}
export class InvalidCertificateException
  extends /*@__PURE__*/ S.TaggedError<InvalidCertificateException>()(
    "InvalidCertificateException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidCertificate", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidInput
  extends /*@__PURE__*/ S.TaggedError<InvalidInput>()("InvalidInput", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InvalidInputException
  extends /*@__PURE__*/ S.TaggedError<InvalidInputException>()(
    "InvalidInputException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidInput", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidPublicKeyException
  extends /*@__PURE__*/ S.TaggedError<InvalidPublicKeyException>()(
    "InvalidPublicKeyException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidPublicKey", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidUserTypeException
  extends /*@__PURE__*/ S.TaggedError<InvalidUserTypeException>()(
    "InvalidUserTypeException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidUserType", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class KeyPairMismatchException
  extends /*@__PURE__*/ S.TaggedError<KeyPairMismatchException>()(
    "KeyPairMismatchException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "KeyPairMismatch", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class LimitExceededException
  extends /*@__PURE__*/ S.TaggedError<LimitExceededException>()(
    "LimitExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "LimitExceeded", httpResponseCode: 409 }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError, C.withQuotaError) {}
export class MalformedCertificateException
  extends /*@__PURE__*/ S.TaggedError<MalformedCertificateException>()(
    "MalformedCertificateException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "MalformedCertificate", httpResponseCode: 400 }),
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
export class NameConflictException
  extends /*@__PURE__*/ S.TaggedError<NameConflictException>()(
    "NameConflictException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "NameConflict", httpResponseCode: 409 }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError) {}
export class NoSuchEntityException
  extends /*@__PURE__*/ S.TaggedError<NoSuchEntityException>()(
    "NoSuchEntityException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "NoSuchEntity", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError, C.withNotFoundError) {}
export class OpenIdIdpCommunicationErrorException
  extends /*@__PURE__*/ S.TaggedError<OpenIdIdpCommunicationErrorException>()(
    "OpenIdIdpCommunicationErrorException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "OpenIdIdpCommunicationError", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class OrganizationLevelResourcesExistException
  extends /*@__PURE__*/ S.TaggedError<OrganizationLevelResourcesExistException>()(
    "OrganizationLevelResourcesExistException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class OrganizationNotFoundException
  extends /*@__PURE__*/ S.TaggedError<OrganizationNotFoundException>()(
    "OrganizationNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class OrganizationNotInAllFeaturesModeException
  extends /*@__PURE__*/ S.TaggedError<OrganizationNotInAllFeaturesModeException>()(
    "OrganizationNotInAllFeaturesModeException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class PasswordPolicyViolationException
  extends /*@__PURE__*/ S.TaggedError<PasswordPolicyViolationException>()(
    "PasswordPolicyViolationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "PasswordPolicyViolation", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class PolicyEvaluationException
  extends /*@__PURE__*/ S.TaggedError<PolicyEvaluationException>()(
    "PolicyEvaluationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "PolicyEvaluation", httpResponseCode: 500 }),
      /*@__PURE__*/ T.HttpError(500),
    ),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class PolicyNotAttachableException
  extends /*@__PURE__*/ S.TaggedError<PolicyNotAttachableException>()(
    "PolicyNotAttachableException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "PolicyNotAttachable", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class ReportGenerationLimitExceededException
  extends /*@__PURE__*/ S.TaggedError<ReportGenerationLimitExceededException>()(
    "ReportGenerationLimitExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "ReportGenerationLimitExceeded",
        httpResponseCode: 409,
      }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError) {}
export class RequestLimitExceeded
  extends /*@__PURE__*/ S.TaggedError<RequestLimitExceeded>()("RequestLimitExceeded", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withThrottlingError, C.withRetryableError) {}
export class RoleModifiedException
  extends /*@__PURE__*/ S.TaggedError<RoleModifiedException>()(
    "RoleModifiedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "RoleModified", httpResponseCode: 409 }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError) {}
export class RoleTemplateDisabledException
  extends /*@__PURE__*/ S.TaggedError<RoleTemplateDisabledException>()(
    "RoleTemplateDisabledException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "RoleTemplateDisabled", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class ServiceAccessNotEnabledException
  extends /*@__PURE__*/ S.TaggedError<ServiceAccessNotEnabledException>()(
    "ServiceAccessNotEnabledException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ServiceFailureException
  extends /*@__PURE__*/ S.TaggedError<ServiceFailureException>()(
    "ServiceFailureException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ServiceFailure", httpResponseCode: 500 }),
      /*@__PURE__*/ T.HttpError(500),
    ),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ServiceNotSupportedException
  extends /*@__PURE__*/ S.TaggedError<ServiceNotSupportedException>()(
    "ServiceNotSupportedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "NotSupportedService", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class UnmodifiableEntityException
  extends /*@__PURE__*/ S.TaggedError<UnmodifiableEntityException>()(
    "UnmodifiableEntityException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "UnmodifiableEntity", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class UnrecognizedPublicKeyEncodingException
  extends /*@__PURE__*/ S.TaggedError<UnrecognizedPublicKeyEncodingException>()(
    "UnrecognizedPublicKeyEncodingException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "UnrecognizedPublicKeyEncoding",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export type DelegationRequestIdType = string;
export interface AcceptDelegationRequestRequest {
  DelegationRequestId: string;
}
export interface AcceptDelegationRequestResponse {}
export type ArnType = string;
export type IntegerType = number;
export type StringType = string;
export type ReplacementValueListType = string[];
export interface ReplacementValueEntry {
  Values: string[];
}
export type MapStringReplacementValueEntry = { [key: string]: ReplacementValueEntry | undefined };
export interface AcquireRoleRequest {
  TemplateArn: string;
  TemplateMinorVersion?: number | undefined;
  ReplacementValues?: { [key: string]: ReplacementValueEntry | undefined } | undefined;
}
export type PathType = string;
export type RoleNameType = string;
export type IdType = string;
export type PolicyDocumentType = string;
export type RoleDescriptionType = string;
export type RoleMaxSessionDurationType = number;
export type MaxSigninSessionDurationType = number;
export type PermissionsBoundaryAttachmentType = "PermissionsBoundaryPolicy" | (string & {});
export interface AttachedPermissionsBoundary {
  PermissionsBoundaryType?: PermissionsBoundaryAttachmentType | undefined;
  PermissionsBoundaryArn?: string | undefined;
}
export type TagKeyType = string;
export type TagValueType = string;
export interface Tag {
  Key: string;
  Value: string;
}
export type TagListType = Tag[];
export interface RoleLastUsed {
  LastUsedDate?: Date | undefined;
  Region?: string | undefined;
}
export interface SourceRoleTemplate {
  TemplateArn: string;
  TemplateMinorVersion: number;
}
export interface Role {
  Path: string;
  RoleName: string;
  RoleId: string;
  Arn: string;
  CreateDate: Date;
  AssumeRolePolicyDocument?: string | undefined;
  Description?: string | undefined;
  MaxSessionDuration?: number | undefined;
  MaxSigninSessionDuration?: number | undefined;
  PermissionsBoundary?: AttachedPermissionsBoundary | undefined;
  Tags?: Tag[] | undefined;
  RoleLastUsed?: RoleLastUsed | undefined;
  SourceRoleTemplate?: SourceRoleTemplate | undefined;
}
export interface AcquireRoleResponse {
  Role: Role;
}
export type ClientIDType = string;
export interface AddClientIDToOpenIDConnectProviderRequest {
  OpenIDConnectProviderArn: string;
  ClientID: string;
}
export interface AddClientIDToOpenIDConnectProviderResponse {}
export type InstanceProfileNameType = string;
export interface AddRoleToInstanceProfileRequest {
  InstanceProfileName: string;
  RoleName: string;
}
export interface AddRoleToInstanceProfileResponse {}
export type GroupNameType = string;
export type ExistingUserNameType = string;
export interface AddUserToGroupRequest {
  GroupName: string;
  UserName: string;
}
export interface AddUserToGroupResponse {}
export interface AssociateDelegationRequestRequest {
  DelegationRequestId: string;
}
export interface AssociateDelegationRequestResponse {}
export interface AttachGroupPolicyRequest {
  GroupName: string;
  PolicyArn: string;
}
export interface AttachGroupPolicyResponse {}
export interface AttachRolePolicyRequest {
  RoleName: string;
  PolicyArn: string;
}
export interface AttachRolePolicyResponse {}
export type UserNameType = string;
export interface AttachUserPolicyRequest {
  UserName: string;
  PolicyArn: string;
}
export interface AttachUserPolicyResponse {}
export type PasswordType = string | redacted.Redacted<string>;
export interface ChangePasswordRequest {
  OldPassword: string | redacted.Redacted<string>;
  NewPassword: string | redacted.Redacted<string>;
}
export interface ChangePasswordResponse {}
export interface CreateAccessKeyRequest {
  UserName?: string | undefined;
}
export type AccessKeyIdType = string;
export type StatusType = "Active" | "Inactive" | "Expired" | (string & {});
export type AccessKeySecretType = string | redacted.Redacted<string>;
export interface AccessKey {
  UserName: string;
  AccessKeyId: string;
  Status: StatusType;
  SecretAccessKey: string | redacted.Redacted<string>;
  CreateDate?: Date | undefined;
}
export interface CreateAccessKeyResponse {
  AccessKey: AccessKey;
}
export type AccountAliasType = string;
export interface CreateAccountAliasRequest {
  AccountAlias: string;
}
export interface CreateAccountAliasResponse {}
export type AccountIdType = string;
export type DelegationRequestDescriptionType = string;
export type PolicyParameterNameType = string;
export type PolicyParameterValueType = string;
export type PolicyParameterValuesListType = string[];
export type PolicyParameterTypeEnum = "string" | "stringList" | (string & {});
export interface PolicyParameter {
  Name?: string | undefined;
  Values?: string[] | undefined;
  Type?: PolicyParameterTypeEnum | undefined;
}
export type PolicyParameterListType = PolicyParameter[];
export interface DelegationPermission {
  PolicyTemplateArn?: string | undefined;
  Parameters?: PolicyParameter[] | undefined;
}
export type RequestMessageType = string;
export type RequestorWorkflowIdType = string;
export type RedirectUrlType = string;
export type NotificationChannelType = string;
export type SessionDurationType = number;
export interface CreateDelegationRequestRequest {
  OwnerAccountId?: string | undefined;
  Description: string;
  Permissions: DelegationPermission;
  RequestMessage?: string | undefined;
  RequestorWorkflowId: string;
  RedirectUrl?: string | undefined;
  NotificationChannel: string;
  SessionDuration: number;
  OnlySendByOwner?: boolean | undefined;
}
export type ConsoleDeepLinkType = string;
export interface CreateDelegationRequestResponse {
  ConsoleDeepLink?: string | undefined;
  DelegationRequestId?: string | undefined;
}
export interface CreateGroupRequest {
  Path?: string | undefined;
  GroupName: string;
}
export interface Group {
  Path: string;
  GroupName: string;
  GroupId: string;
  Arn: string;
  CreateDate: Date;
}
export interface CreateGroupResponse {
  Group: Group;
}
export interface CreateInstanceProfileRequest {
  InstanceProfileName: string;
  Path?: string | undefined;
  Tags?: Tag[] | undefined;
}
export type RoleListType = Role[];
export interface InstanceProfile {
  Path: string;
  InstanceProfileName: string;
  InstanceProfileId: string;
  Arn: string;
  CreateDate: Date;
  Roles: Role[];
  Tags?: Tag[] | undefined;
}
export interface CreateInstanceProfileResponse {
  InstanceProfile: InstanceProfile;
}
export interface CreateLoginProfileRequest {
  UserName?: string | undefined;
  Password?: string | redacted.Redacted<string> | undefined;
  PasswordResetRequired?: boolean | undefined;
  MaxSigninSessionDuration?: number | undefined;
}
export interface LoginProfile {
  UserName: string;
  CreateDate: Date;
  PasswordResetRequired?: boolean | undefined;
  MaxSigninSessionDuration?: number | undefined;
}
export interface CreateLoginProfileResponse {
  LoginProfile: LoginProfile;
}
export type OpenIDConnectProviderUrlType = string;
export type ClientIDListType = string[];
export type ThumbprintType = string;
export type ThumbprintListType = string[];
export type ContextProviderSourceKeyType = string;
export type ContextProviderTargetKeyType = string;
export interface ContextProviderKeyDefinition {
  SourceKey: string;
  TargetKey?: string | undefined;
}
export type KeyDefinitionListType = ContextProviderKeyDefinition[];
export type SubjectTypeValueType = string;
export interface ContextProvider {
  KeyDefinitionList?: ContextProviderKeyDefinition[] | undefined;
  SubjectSourceKey: string;
  SubjectTypeValue?: string | undefined;
  SubjectTypeSourceKey?: string | undefined;
}
export type IdentityCenterInstanceArnType = string;
export interface CreateOpenIDConnectProviderRequest {
  Url: string;
  ClientIDList?: string[] | undefined;
  ThumbprintList?: string[] | undefined;
  Tags?: Tag[] | undefined;
  ContextProvider?: ContextProvider | undefined;
  IdentityCenterInstanceArn?: string | undefined;
}
export interface CreateOpenIDConnectProviderResponse {
  OpenIDConnectProviderArn?: string | undefined;
  Tags?: Tag[] | undefined;
}
export type PolicyNameType = string;
export type PolicyPathType = string;
export type PolicyDescriptionType = string;
export interface CreatePolicyRequest {
  PolicyName: string;
  Path?: string | undefined;
  PolicyDocument: string;
  Description?: string | undefined;
  Tags?: Tag[] | undefined;
}
export type PolicyVersionIdType = string;
export type AttachmentCountType = number;
export interface Policy {
  PolicyName?: string | undefined;
  PolicyId?: string | undefined;
  Arn?: string | undefined;
  Path?: string | undefined;
  DefaultVersionId?: string | undefined;
  AttachmentCount?: number | undefined;
  PermissionsBoundaryUsageCount?: number | undefined;
  IsAttachable?: boolean | undefined;
  Description?: string | undefined;
  CreateDate?: Date | undefined;
  UpdateDate?: Date | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreatePolicyResponse {
  Policy?: Policy | undefined;
}
export interface CreatePolicyVersionRequest {
  PolicyArn: string;
  PolicyDocument: string;
  SetAsDefault?: boolean | undefined;
}
export interface PolicyVersion {
  Document?: string | undefined;
  VersionId?: string | undefined;
  IsDefaultVersion?: boolean | undefined;
  CreateDate?: Date | undefined;
}
export interface CreatePolicyVersionResponse {
  PolicyVersion?: PolicyVersion | undefined;
}
export interface CreateRoleRequest {
  Path?: string | undefined;
  RoleName: string;
  AssumeRolePolicyDocument: string;
  Description?: string | undefined;
  MaxSessionDuration?: number | undefined;
  MaxSigninSessionDuration?: number | undefined;
  PermissionsBoundary?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateRoleResponse {
  Role: Role;
}
export type SAMLMetadataDocumentType = string;
export type SAMLProviderNameType = string;
export type AssertionEncryptionModeType = "Required" | "Allowed" | (string & {});
export type PrivateKeyType = string | redacted.Redacted<string>;
export interface CreateSAMLProviderRequest {
  SAMLMetadataDocument: string;
  Name: string;
  Tags?: Tag[] | undefined;
  AssertionEncryptionMode?: AssertionEncryptionModeType | undefined;
  AddPrivateKey?: string | redacted.Redacted<string> | undefined;
  ContextProvider?: ContextProvider | undefined;
  IdentityCenterInstanceArn?: string | undefined;
}
export interface CreateSAMLProviderResponse {
  SAMLProviderArn?: string | undefined;
  Tags?: Tag[] | undefined;
}
export type CustomSuffixType = string;
export interface CreateServiceLinkedRoleRequest {
  AWSServiceName: string;
  Description?: string | undefined;
  CustomSuffix?: string | undefined;
}
export interface CreateServiceLinkedRoleResponse {
  Role?: Role | undefined;
}
export type ServiceName = string;
export type CredentialAgeDays = number;
export interface CreateServiceSpecificCredentialRequest {
  UserName: string;
  ServiceName: string;
  CredentialAgeDays?: number | undefined;
}
export type ServiceUserName = string;
export type ServicePassword = string | redacted.Redacted<string>;
export type ServiceCredentialAlias = string;
export type ServiceCredentialSecret = string | redacted.Redacted<string>;
export type ServiceSpecificCredentialId = string;
export interface ServiceSpecificCredential {
  CreateDate: Date;
  ExpirationDate?: Date | undefined;
  ServiceName: string;
  ServiceUserName?: string | undefined;
  ServicePassword?: string | redacted.Redacted<string> | undefined;
  ServiceCredentialAlias?: string | undefined;
  ServiceCredentialSecret?: string | redacted.Redacted<string> | undefined;
  ServiceSpecificCredentialId: string;
  UserName: string;
  Status: StatusType;
}
export interface CreateServiceSpecificCredentialResponse {
  ServiceSpecificCredential?: ServiceSpecificCredential | undefined;
}
export interface CreateUserRequest {
  Path?: string | undefined;
  UserName: string;
  PermissionsBoundary?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface User {
  Path: string;
  UserName: string;
  UserId: string;
  Arn: string;
  CreateDate: Date;
  PasswordLastUsed?: Date | undefined;
  PermissionsBoundary?: AttachedPermissionsBoundary | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateUserResponse {
  User?: User | undefined;
}
export type VirtualMFADeviceName = string;
export interface CreateVirtualMFADeviceRequest {
  Path?: string | undefined;
  VirtualMFADeviceName: string;
  Tags?: Tag[] | undefined;
}
export type SerialNumberType = string;
export type BootstrapDatum = Uint8Array | redacted.Redacted<Uint8Array>;
export interface VirtualMFADevice {
  SerialNumber: string;
  Base32StringSeed?: Uint8Array | redacted.Redacted<Uint8Array> | undefined;
  QRCodePNG?: Uint8Array | redacted.Redacted<Uint8Array> | undefined;
  User?: User | undefined;
  EnableDate?: Date | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateVirtualMFADeviceResponse {
  VirtualMFADevice: VirtualMFADevice;
}
export type WorkloadIdentityProviderNameType = string;
export type WorkloadIdentityProviderDescriptionType = string;
export type WorkloadIdentityProviderSchemeType = "NONE" | "SPIFFE" | (string & {});
export type WorkloadIdentityDomainType = string;
export type WorkloadIdentityProviderScopeType = "ACCOUNT" | "ORGANIZATION" | (string & {});
export interface CreateWorkloadIdentityProviderRequest {
  ProviderName: string;
  Description?: string | undefined;
  Scheme: WorkloadIdentityProviderSchemeType;
  WorkloadIdentityDomain?: string | undefined;
  ResourceScope?: WorkloadIdentityProviderScopeType | undefined;
  Tags?: Tag[] | undefined;
}
export type WorkloadIdentityCertificateAuthorityIdType = string;
export interface WorkloadIdentityPrivateCa {
  CertificateAuthorityId: string;
  AccountId: string;
}
export type WorkloadIdentityOutboundSignerStatusType =
  | "IN_TRANSITION"
  | "ACTIVE"
  | "VALIDATING"
  | "INACTIVE"
  | (string & {});
export interface WorkloadIdentityX509OutboundSignerDetail {
  Configuration?: WorkloadIdentityPrivateCa | undefined;
  Status?: WorkloadIdentityOutboundSignerStatusType | undefined;
  StartSigningTime?: Date | undefined;
  EndSigningTime?: Date | undefined;
  DiscoveryExpirationTime?: Date | undefined;
}
export type WorkloadIdentityX509OutboundSignerListType = WorkloadIdentityX509OutboundSignerDetail[];
export type WorkloadIdentitySignerAlgorithmType = string;
export interface WorkloadIdentityJwtSignerConfiguration {
  KeyAlgorithm: string;
}
export interface WorkloadIdentityJwtOutboundSignerDetail {
  SigningAlgorithm?: string | undefined;
  Configuration?: WorkloadIdentityJwtSignerConfiguration | undefined;
  StartSigningTime?: Date | undefined;
}
export type WorkloadIdentityJwtOutboundSignerListType = WorkloadIdentityJwtOutboundSignerDetail[];
export type WorkloadIdentitySignerUriType = string;
export interface WorkloadIdentityOutboundSigners {
  X509?: WorkloadIdentityX509OutboundSignerDetail[] | undefined;
  Jwt?: WorkloadIdentityJwtOutboundSignerDetail[] | undefined;
  OidcIssuerUri?: string | undefined;
  BundleEndpointUrl?: string | undefined;
}
export interface CreateWorkloadIdentityProviderResponse {
  Arn: string;
  ResourceScope: WorkloadIdentityProviderScopeType;
  ProviderName: string;
  ProviderId: string;
  Description?: string | undefined;
  Scheme: WorkloadIdentityProviderSchemeType;
  WorkloadIdentityDomain?: string | undefined;
  OutboundSigners?: WorkloadIdentityOutboundSigners | undefined;
  Tags?: Tag[] | undefined;
  CreateDate: Date;
}
export type WorkloadIdentityOutboundSignerConfiguration = { X509: WorkloadIdentityPrivateCa };
export type WorkloadIdentitySigningDelayInHoursType = number;
export interface CreateWorkloadIdentityProviderOutboundSignerRequest {
  WorkloadIdentityProviderArn: string;
  OutboundSigner: WorkloadIdentityOutboundSignerConfiguration;
  SigningDelayInHours?: number | undefined;
}
export interface CreateWorkloadIdentityProviderOutboundSignerResponse {}
export type WorkloadIdentityTemplateNameType = string;
export type WorkloadIdentityDescriptionType = string;
export type WorkloadIdentityResourceScopeType = "ACCOUNT" | "ORGANIZATION" | (string & {});
export type WorkloadIdentityPathPrefixType = string;
export type WorkloadIdentityTemplatePathPatternType = string;
export type WorkloadIdentityReplacementValueListType = string[];
export interface WorkloadIdentityReplacementValueEntry {
  Values: string[];
}
export type MapStringWorkloadIdentityReplacementValueEntry = {
  [key: string]: WorkloadIdentityReplacementValueEntry | undefined;
};
export interface WorkloadIdentityTemplateDefinitionType {
  TemplateDefinitionArn: string;
  ReplacementValues?:
    | { [key: string]: WorkloadIdentityReplacementValueEntry | undefined }
    | undefined;
}
export interface CreateWorkloadIdentityTemplateRequest {
  Name?: string | undefined;
  Description?: string | undefined;
  ResourceScope?: WorkloadIdentityResourceScopeType | undefined;
  WorkloadIdentityProviderArn?: string | undefined;
  PathPrefix?: string | undefined;
  PathPattern?: string | undefined;
  AttestationPolicy?: string | undefined;
  Tags?: Tag[] | undefined;
  TemplateDefinition?: WorkloadIdentityTemplateDefinitionType | undefined;
}
export interface CreateWorkloadIdentityTemplateResponse {
  Name: string;
  TemplateId: string;
  Description?: string | undefined;
  ResourceScope: WorkloadIdentityResourceScopeType;
  Arn: string;
  WorkloadIdentityProviderArn: string;
  PathPrefix?: string | undefined;
  PathPattern: string;
  AttestationPolicy?: string | undefined;
  Tags?: Tag[] | undefined;
  CreateDate: Date;
}
export interface DeactivateMFADeviceRequest {
  UserName?: string | undefined;
  SerialNumber: string;
}
export interface DeactivateMFADeviceResponse {}
export interface DeleteAccessKeyRequest {
  UserName?: string | undefined;
  AccessKeyId: string;
}
export interface DeleteAccessKeyResponse {}
export interface DeleteAccountAliasRequest {
  AccountAlias: string;
}
export interface DeleteAccountAliasResponse {}
export interface DeleteAccountPasswordPolicyRequest {}
export interface DeleteAccountPasswordPolicyResponse {}
export interface DeleteGroupRequest {
  GroupName: string;
}
export interface DeleteGroupResponse {}
export interface DeleteGroupPolicyRequest {
  GroupName: string;
  PolicyName: string;
}
export interface DeleteGroupPolicyResponse {}
export interface DeleteInstanceProfileRequest {
  InstanceProfileName: string;
}
export interface DeleteInstanceProfileResponse {}
export interface DeleteLoginProfileRequest {
  UserName?: string | undefined;
}
export interface DeleteLoginProfileResponse {}
export interface DeleteOpenIDConnectProviderRequest {
  OpenIDConnectProviderArn: string;
}
export interface DeleteOpenIDConnectProviderResponse {}
export interface DeletePolicyRequest {
  PolicyArn: string;
}
export interface DeletePolicyResponse {}
export interface DeletePolicyVersionRequest {
  PolicyArn: string;
  VersionId: string;
}
export interface DeletePolicyVersionResponse {}
export interface DeleteRoleRequest {
  RoleName: string;
}
export interface DeleteRoleResponse {}
export interface DeleteRolePermissionsBoundaryRequest {
  RoleName: string;
}
export interface DeleteRolePermissionsBoundaryResponse {}
export interface DeleteRolePolicyRequest {
  RoleName: string;
  PolicyName: string;
}
export interface DeleteRolePolicyResponse {}
export interface DeleteSAMLProviderRequest {
  SAMLProviderArn: string;
}
export interface DeleteSAMLProviderResponse {}
export type ServerCertificateNameType = string;
export interface DeleteServerCertificateRequest {
  ServerCertificateName: string;
}
export interface DeleteServerCertificateResponse {}
export interface DeleteServiceLinkedRoleRequest {
  RoleName: string;
}
export type DeletionTaskIdType = string;
export interface DeleteServiceLinkedRoleResponse {
  DeletionTaskId: string;
}
export interface DeleteServiceSpecificCredentialRequest {
  UserName?: string | undefined;
  ServiceSpecificCredentialId: string;
}
export interface DeleteServiceSpecificCredentialResponse {}
export type CertificateIdType = string;
export interface DeleteSigningCertificateRequest {
  UserName?: string | undefined;
  CertificateId: string;
}
export interface DeleteSigningCertificateResponse {}
export type PublicKeyIdType = string;
export interface DeleteSSHPublicKeyRequest {
  UserName: string;
  SSHPublicKeyId: string;
}
export interface DeleteSSHPublicKeyResponse {}
export interface DeleteUserRequest {
  UserName: string;
}
export interface DeleteUserResponse {}
export interface DeleteUserPermissionsBoundaryRequest {
  UserName: string;
}
export interface DeleteUserPermissionsBoundaryResponse {}
export interface DeleteUserPolicyRequest {
  UserName: string;
  PolicyName: string;
}
export interface DeleteUserPolicyResponse {}
export interface DeleteVirtualMFADeviceRequest {
  SerialNumber: string;
}
export interface DeleteVirtualMFADeviceResponse {}
export interface DeleteWorkloadIdentityProviderRequest {
  WorkloadIdentityProviderArn: string;
}
export interface DeleteWorkloadIdentityProviderResponse {
  DeletionTaskId?: string | undefined;
}
export interface DeleteWorkloadIdentityProviderOutboundSignerRequest {
  WorkloadIdentityProviderArn: string;
  OutboundSigner: WorkloadIdentityOutboundSignerConfiguration;
}
export type WorkloadIdentityOutboundSignerDeletionStatusType = "SUCCEEDED" | (string & {});
export interface DeleteWorkloadIdentityProviderOutboundSignerResponse {
  WorkloadIdentityProviderArn: string;
  OutboundSigner: WorkloadIdentityOutboundSignerConfiguration;
  Status: WorkloadIdentityOutboundSignerDeletionStatusType;
}
export interface DeleteWorkloadIdentityProviderResourcePolicyRequest {
  WorkloadIdentityProviderArn: string;
}
export interface DeleteWorkloadIdentityProviderResourcePolicyResponse {}
export interface DeleteWorkloadIdentityTemplateRequest {
  WorkloadIdentityTemplateArn: string;
}
export type WorkloadIdentityTemplateDeletionStatusType = "SUCCEEDED" | (string & {});
export interface DeleteWorkloadIdentityTemplateResponse {
  WorkloadIdentityTemplateArn: string;
  Status: WorkloadIdentityTemplateDeletionStatusType;
}
export interface DeleteWorkloadIdentityTemplateAttestationPolicyRequest {
  WorkloadIdentityTemplateArn: string;
}
export interface DeleteWorkloadIdentityTemplateAttestationPolicyResponse {}
export interface DetachGroupPolicyRequest {
  GroupName: string;
  PolicyArn: string;
}
export interface DetachGroupPolicyResponse {}
export interface DetachRolePolicyRequest {
  RoleName: string;
  PolicyArn: string;
}
export interface DetachRolePolicyResponse {}
export interface DetachUserPolicyRequest {
  UserName: string;
  PolicyArn: string;
}
export interface DetachUserPolicyResponse {}
export interface DisableOrganizationLevelResourcesRequest {}
export type OrganizationIdType = string;
export type FeatureType =
  | "RootCredentialsManagement"
  | "RootSessions"
  | "OrganizationIamResources"
  | (string & {});
export type FeaturesListType = FeatureType[];
export interface DisableOrganizationLevelResourcesResponse {
  OrganizationId?: string | undefined;
  EnabledFeatures?: FeatureType[] | undefined;
}
export interface DisableOrganizationsRootCredentialsManagementRequest {}
export interface DisableOrganizationsRootCredentialsManagementResponse {
  OrganizationId?: string | undefined;
  EnabledFeatures?: FeatureType[] | undefined;
}
export interface DisableOrganizationsRootSessionsRequest {}
export interface DisableOrganizationsRootSessionsResponse {
  OrganizationId?: string | undefined;
  EnabledFeatures?: FeatureType[] | undefined;
}
export interface DisableOutboundWebIdentityFederationRequest {}
export interface DisableOutboundWebIdentityFederationResponse {}
export type WorkloadIdentityOutboundSignerTypeType = "X509" | "JWT" | (string & {});
export interface DisableWorkloadIdentityProviderOutboundSignerRequest {
  WorkloadIdentityProviderArn: string;
  SignerType: WorkloadIdentityOutboundSignerTypeType;
}
export interface DisableWorkloadIdentityProviderOutboundSignerResponse {}
export type AuthenticationCodeType = string;
export interface EnableMFADeviceRequest {
  UserName: string;
  SerialNumber: string;
  AuthenticationCode1: string;
  AuthenticationCode2: string;
}
export interface EnableMFADeviceResponse {}
export interface EnableOrganizationLevelResourcesRequest {}
export interface EnableOrganizationLevelResourcesResponse {
  OrganizationId?: string | undefined;
  EnabledFeatures?: FeatureType[] | undefined;
}
export interface EnableOrganizationsRootCredentialsManagementRequest {}
export interface EnableOrganizationsRootCredentialsManagementResponse {
  OrganizationId?: string | undefined;
  EnabledFeatures?: FeatureType[] | undefined;
}
export interface EnableOrganizationsRootSessionsRequest {}
export interface EnableOrganizationsRootSessionsResponse {
  OrganizationId?: string | undefined;
  EnabledFeatures?: FeatureType[] | undefined;
}
export interface EnableOutboundWebIdentityFederationRequest {}
export interface EnableOutboundWebIdentityFederationResponse {
  IssuerIdentifier?: string | undefined;
}
export interface EnableWorkloadIdentityProviderOutboundSignerRequest {
  WorkloadIdentityProviderArn: string;
  SignerType: WorkloadIdentityOutboundSignerTypeType;
  SigningDelayInHours?: number | undefined;
}
export interface EnableWorkloadIdentityProviderOutboundSignerResponse {}
export interface GenerateCredentialReportRequest {}
export type ReportStateType = "STARTED" | "INPROGRESS" | "COMPLETE" | (string & {});
export type ReportStateDescriptionType = string;
export interface GenerateCredentialReportResponse {
  State?: ReportStateType | undefined;
  Description?: string | undefined;
}
export type OrganizationsEntityPathType = string;
export type OrganizationsPolicyIdType = string;
export interface GenerateOrganizationsAccessReportRequest {
  EntityPath: string;
  OrganizationsPolicyId?: string | undefined;
}
export type JobIDType = string;
export interface GenerateOrganizationsAccessReportResponse {
  JobId?: string | undefined;
}
export type AccessAdvisorUsageGranularityType = "SERVICE_LEVEL" | "ACTION_LEVEL" | (string & {});
export interface GenerateServiceLastAccessedDetailsRequest {
  Arn: string;
  Granularity?: AccessAdvisorUsageGranularityType | undefined;
}
export interface GenerateServiceLastAccessedDetailsResponse {
  JobId?: string | undefined;
}
export interface GetAccessKeyLastUsedRequest {
  AccessKeyId: string;
}
export interface AccessKeyLastUsed {
  LastUsedDate?: Date | undefined;
  ServiceName: string;
  Region: string;
}
export interface GetAccessKeyLastUsedResponse {
  UserName?: string | undefined;
  AccessKeyLastUsed?: AccessKeyLastUsed | undefined;
}
export type EntityType =
  | "User"
  | "Role"
  | "Group"
  | "LocalManagedPolicy"
  | "AWSManagedPolicy"
  | (string & {});
export type EntityListType = EntityType[];
export type MaxItemsType = number;
export type MarkerType = string;
export interface GetAccountAuthorizationDetailsRequest {
  Filter?: EntityType[] | undefined;
  MaxItems?: number | undefined;
  Marker?: string | undefined;
}
export interface PolicyDetail {
  PolicyName?: string | undefined;
  PolicyDocument?: string | undefined;
}
export type PolicyDetailListType = PolicyDetail[];
export type GroupNameListType = string[];
export interface AttachedPolicy {
  PolicyName?: string | undefined;
  PolicyArn?: string | undefined;
}
export type AttachedPoliciesListType = AttachedPolicy[];
export interface UserDetail {
  Path?: string | undefined;
  UserName?: string | undefined;
  UserId?: string | undefined;
  Arn?: string | undefined;
  CreateDate?: Date | undefined;
  UserPolicyList?: PolicyDetail[] | undefined;
  GroupList?: string[] | undefined;
  AttachedManagedPolicies?: AttachedPolicy[] | undefined;
  PermissionsBoundary?: AttachedPermissionsBoundary | undefined;
  Tags?: Tag[] | undefined;
}
export type UserDetailListType = UserDetail[];
export interface GroupDetail {
  Path?: string | undefined;
  GroupName?: string | undefined;
  GroupId?: string | undefined;
  Arn?: string | undefined;
  CreateDate?: Date | undefined;
  GroupPolicyList?: PolicyDetail[] | undefined;
  AttachedManagedPolicies?: AttachedPolicy[] | undefined;
}
export type GroupDetailListType = GroupDetail[];
export type InstanceProfileListType = InstanceProfile[];
export interface RoleDetail {
  Path?: string | undefined;
  RoleName?: string | undefined;
  RoleId?: string | undefined;
  Arn?: string | undefined;
  CreateDate?: Date | undefined;
  AssumeRolePolicyDocument?: string | undefined;
  InstanceProfileList?: InstanceProfile[] | undefined;
  RolePolicyList?: PolicyDetail[] | undefined;
  AttachedManagedPolicies?: AttachedPolicy[] | undefined;
  PermissionsBoundary?: AttachedPermissionsBoundary | undefined;
  Tags?: Tag[] | undefined;
  RoleLastUsed?: RoleLastUsed | undefined;
}
export type RoleDetailListType = RoleDetail[];
export type PolicyDocumentVersionListType = PolicyVersion[];
export interface ManagedPolicyDetail {
  PolicyName?: string | undefined;
  PolicyId?: string | undefined;
  Arn?: string | undefined;
  Path?: string | undefined;
  DefaultVersionId?: string | undefined;
  AttachmentCount?: number | undefined;
  PermissionsBoundaryUsageCount?: number | undefined;
  IsAttachable?: boolean | undefined;
  Description?: string | undefined;
  CreateDate?: Date | undefined;
  UpdateDate?: Date | undefined;
  PolicyVersionList?: PolicyVersion[] | undefined;
}
export type ManagedPolicyDetailListType = ManagedPolicyDetail[];
export type ResponseMarkerType = string;
export interface GetAccountAuthorizationDetailsResponse {
  UserDetailList?: UserDetail[] | undefined;
  GroupDetailList?: GroupDetail[] | undefined;
  RoleDetailList?: RoleDetail[] | undefined;
  Policies?: ManagedPolicyDetail[] | undefined;
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface GetAccountPasswordPolicyRequest {}
export type MinimumPasswordLengthType = number;
export type MaxPasswordAgeType = number;
export type PasswordReusePreventionType = number;
export type BooleanObjectType = boolean;
export interface PasswordPolicy {
  MinimumPasswordLength?: number | undefined;
  RequireSymbols?: boolean | undefined;
  RequireNumbers?: boolean | undefined;
  RequireUppercaseCharacters?: boolean | undefined;
  RequireLowercaseCharacters?: boolean | undefined;
  AllowUsersToChangePassword?: boolean | undefined;
  ExpirePasswords?: boolean | undefined;
  MaxPasswordAge?: number | undefined;
  PasswordReusePrevention?: number | undefined;
  HardExpiry?: boolean | undefined;
}
export interface GetAccountPasswordPolicyResponse {
  PasswordPolicy: PasswordPolicy;
}
export interface GetAccountPropertiesRequest {}
export type AccountPropertyKeyType = string;
export type AccountPropertyValueType = string;
export type AccountPropertiesMapType = { [key: string]: string | undefined };
export interface GetAccountPropertiesResponse {
  Properties?: { [key: string]: string | undefined } | undefined;
}
export interface GetAccountSummaryRequest {}
export type SummaryKeyType =
  | "Users"
  | "UsersQuota"
  | "Groups"
  | "GroupsQuota"
  | "ServerCertificates"
  | "ServerCertificatesQuota"
  | "UserPolicySizeQuota"
  | "GroupPolicySizeQuota"
  | "GroupsPerUserQuota"
  | "SigningCertificatesPerUserQuota"
  | "AccessKeysPerUserQuota"
  | "MFADevices"
  | "MFADevicesInUse"
  | "AccountMFAEnabled"
  | "AccountAccessKeysPresent"
  | "AccountPasswordPresent"
  | "AccountSigningCertificatesPresent"
  | "AttachedPoliciesPerGroupQuota"
  | "AttachedPoliciesPerRoleQuota"
  | "AttachedPoliciesPerUserQuota"
  | "Policies"
  | "PoliciesQuota"
  | "PolicySizeQuota"
  | "PolicyVersionsInUse"
  | "PolicyVersionsInUseQuota"
  | "VersionsPerPolicyQuota"
  | "GlobalEndpointTokenVersion"
  | "AssumeRolePolicySizeQuota"
  | "InstanceProfiles"
  | "InstanceProfilesQuota"
  | "Providers"
  | "RolePolicySizeQuota"
  | "Roles"
  | "RolesQuota"
  | (string & {});
export type SummaryValueType = number;
export type SummaryMapType = { [key in SummaryKeyType]?: number | undefined };
export interface GetAccountSummaryResponse {
  SummaryMap?: { [key: string]: number | undefined } | undefined;
}
export type SimulationPolicyListType = string[];
export interface GetContextKeysForCustomPolicyRequest {
  PolicyInputList: string[];
}
export type ContextKeyNameType = string;
export type ContextKeyNamesResultListType = string[];
export interface GetContextKeysForPolicyResponse {
  ContextKeyNames?: string[] | undefined;
}
export interface GetContextKeysForPrincipalPolicyRequest {
  PolicySourceArn: string;
  PolicyInputList?: string[] | undefined;
}
export interface GetCredentialReportRequest {}
export type ReportContentType = Uint8Array;
export type ReportFormatType = "text/csv" | (string & {});
export interface GetCredentialReportResponse {
  Content?: Uint8Array | undefined;
  ReportFormat?: ReportFormatType | undefined;
  GeneratedTime?: Date | undefined;
}
export interface GetDelegationRequestRequest {
  DelegationRequestId: string;
  DelegationPermissionCheck?: boolean | undefined;
}
export type PermissionType = string;
export type RolePermissionRestrictionArnListType = string[];
export type OwnerIdType = string;
export type StateType =
  | "UNASSIGNED"
  | "ASSIGNED"
  | "PENDING_APPROVAL"
  | "FINALIZED"
  | "ACCEPTED"
  | "REJECTED"
  | "EXPIRED"
  | (string & {});
export type RequestorNameType = string;
export type NotesType = string;
export interface DelegationRequest {
  DelegationRequestId?: string | undefined;
  OwnerAccountId?: string | undefined;
  Description?: string | undefined;
  RequestMessage?: string | undefined;
  Permissions?: DelegationPermission | undefined;
  PermissionPolicy?: string | undefined;
  RolePermissionRestrictionArns?: string[] | undefined;
  OwnerId?: string | undefined;
  ApproverId?: string | undefined;
  State?: StateType | undefined;
  ExpirationTime?: Date | undefined;
  RequestorId?: string | undefined;
  RequestorName?: string | undefined;
  CreateDate?: Date | undefined;
  SessionDuration?: number | undefined;
  RedirectUrl?: string | undefined;
  Notes?: string | undefined;
  RejectionReason?: string | undefined;
  OnlySendByOwner?: boolean | undefined;
  UpdatedTime?: Date | undefined;
}
export type PermissionCheckStatusType = "COMPLETE" | "IN_PROGRESS" | "FAILED" | (string & {});
export type PermissionCheckResultType = "ALLOWED" | "DENIED" | "UNSURE" | (string & {});
export interface GetDelegationRequestResponse {
  DelegationRequest?: DelegationRequest | undefined;
  PermissionCheckStatus?: PermissionCheckStatusType | undefined;
  PermissionCheckResult?: PermissionCheckResultType | undefined;
}
export interface GetGroupRequest {
  GroupName: string;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export type UserListType = User[];
export interface GetGroupResponse {
  Group: Group;
  Users: User[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface GetGroupPolicyRequest {
  GroupName: string;
  PolicyName: string;
}
export interface GetGroupPolicyResponse {
  GroupName: string;
  PolicyName: string;
  PolicyDocument: string;
}
export type LocaleType = string;
export interface GetHumanReadableSummaryRequest {
  EntityArn: string;
  Locale?: string | undefined;
}
export type SummaryContentType = string;
export type SummaryStateType =
  | "AVAILABLE"
  | "NOT_AVAILABLE"
  | "NOT_SUPPORTED"
  | "FAILED"
  | (string & {});
export interface GetHumanReadableSummaryResponse {
  SummaryContent?: string | undefined;
  Locale?: string | undefined;
  SummaryState?: SummaryStateType | undefined;
}
export interface GetInstanceProfileRequest {
  InstanceProfileName: string;
}
export interface GetInstanceProfileResponse {
  InstanceProfile: InstanceProfile;
}
export interface GetLoginProfileRequest {
  UserName?: string | undefined;
}
export interface GetLoginProfileResponse {
  LoginProfile: LoginProfile;
}
export interface GetMFADeviceRequest {
  SerialNumber: string;
  UserName?: string | undefined;
}
export type CertificationKeyType = string;
export type CertificationValueType = string;
export type CertificationMapType = { [key: string]: string | undefined };
export interface GetMFADeviceResponse {
  UserName?: string | undefined;
  SerialNumber: string;
  EnableDate?: Date | undefined;
  Certifications?: { [key: string]: string | undefined } | undefined;
}
export interface GetOpenIDConnectProviderRequest {
  OpenIDConnectProviderArn: string;
}
export type IdentityStoreArnType = string;
export interface GetOpenIDConnectProviderResponse {
  Url?: string | undefined;
  ClientIDList?: string[] | undefined;
  ThumbprintList?: string[] | undefined;
  CreateDate?: Date | undefined;
  Tags?: Tag[] | undefined;
  ContextProvider?: ContextProvider | undefined;
  IdentityCenterInstanceArn?: string | undefined;
  IdentityStoreArn?: string | undefined;
}
export type SortKeyType =
  | "SERVICE_NAMESPACE_ASCENDING"
  | "SERVICE_NAMESPACE_DESCENDING"
  | "LAST_AUTHENTICATED_TIME_ASCENDING"
  | "LAST_AUTHENTICATED_TIME_DESCENDING"
  | (string & {});
export interface GetOrganizationsAccessReportRequest {
  JobId: string;
  MaxItems?: number | undefined;
  Marker?: string | undefined;
  SortKey?: SortKeyType | undefined;
}
export type JobStatusType = "IN_PROGRESS" | "COMPLETED" | "FAILED" | (string & {});
export type ServiceNameType = string;
export type ServiceNamespaceType = string;
export interface AccessDetail {
  ServiceName: string;
  ServiceNamespace: string;
  Region?: string | undefined;
  EntityPath?: string | undefined;
  LastAuthenticatedTime?: Date | undefined;
  TotalAuthenticatedEntities?: number | undefined;
}
export type AccessDetails = AccessDetail[];
export interface ErrorDetails {
  Message: string;
  Code: string;
}
export interface GetOrganizationsAccessReportResponse {
  JobStatus: JobStatusType;
  JobCreationDate: Date;
  JobCompletionDate?: Date | undefined;
  NumberOfServicesAccessible?: number | undefined;
  NumberOfServicesNotAccessed?: number | undefined;
  AccessDetails?: AccessDetail[] | undefined;
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
  ErrorDetails?: ErrorDetails | undefined;
}
export interface GetOutboundWebIdentityFederationInfoRequest {}
export interface GetOutboundWebIdentityFederationInfoResponse {
  IssuerIdentifier?: string | undefined;
  JwtVendingEnabled?: boolean | undefined;
}
export interface GetPolicyRequest {
  PolicyArn: string;
}
export interface GetPolicyResponse {
  Policy?: Policy | undefined;
}
export interface GetPolicyVersionRequest {
  PolicyArn: string;
  VersionId: string;
}
export interface GetPolicyVersionResponse {
  PolicyVersion?: PolicyVersion | undefined;
}
export interface GetRoleRequest {
  RoleName: string;
}
export interface GetRoleResponse {
  Role: Role;
}
export interface GetRolePolicyRequest {
  RoleName: string;
  PolicyName: string;
}
export interface GetRolePolicyResponse {
  RoleName: string;
  PolicyName: string;
  PolicyDocument: string;
}
export type MinorVersionType = number;
export interface GetRoleTemplateVersionRequest {
  TemplateArn: string;
  MinorVersion?: number | undefined;
}
export type RoleTemplateNameType = string;
export type RoleTemplateDescriptionType = string;
export type ManagedByTypeType = "Service" | (string & {});
export type ManagedByValueType = string;
export type RoleNamePatternType = string;
export type RolePathPatternType = string;
export type RoleDescriptionPatternType = string;
export interface InlinePolicy {
  PolicyName: string;
  PolicyDocument: string;
}
export type InlinePolicyTemplateListType = InlinePolicy[];
export type ManagedPolicyArnListType = string[];
export type ParameterNameType = string;
export type ParameterTypeType =
  | "String"
  | "StringList"
  | "Number"
  | "NumberList"
  | "Arn"
  | "ArnList"
  | (string & {});
export type ParameterSubTypeType = string;
export type ParameterDescriptionType = string;
export type ParameterDefaultValueType = string;
export interface ParameterDefinition {
  Name: string;
  Type: ParameterTypeType;
  SubType?: string | undefined;
  Description?: string | undefined;
  IsRequired?: boolean | undefined;
  DefaultValue?: string | undefined;
  Immutable?: boolean | undefined;
}
export type ParametersDefinitionListType = ParameterDefinition[];
export type TagTemplateKeyType = string;
export type TagTemplateValueType = string;
export interface TagTemplate {
  Key: string;
  Value: string;
}
export type TagTemplateListType = TagTemplate[];
export interface RoleTemplateVersion {
  TemplateArn?: string | undefined;
  TemplateName?: string | undefined;
  TemplateVersionId?: string | undefined;
  Description?: string | undefined;
  MajorVersion?: number | undefined;
  DefaultMinorVersion?: number | undefined;
  ManagedByType?: ManagedByTypeType | undefined;
  ManagedByValue?: string | undefined;
  Enabled?: boolean | undefined;
  MinorVersion?: number | undefined;
  RoleNamePattern?: string | undefined;
  RolePathPattern?: string | undefined;
  RoleDescriptionPattern?: string | undefined;
  AssumeRolePolicyDocumentTemplate?: string | undefined;
  InlinePolicyTemplates?: InlinePolicy[] | undefined;
  ManagedPolicyArns?: string[] | undefined;
  PermissionBoundaryArn?: string | undefined;
  ParametersDefinition?: ParameterDefinition[] | undefined;
  RoleTagsTemplate?: TagTemplate[] | undefined;
  MaxSessionDuration?: number | undefined;
  VersionEnabled?: boolean | undefined;
  CreateTimestamp?: Date | undefined;
  UpdateTimestamp?: Date | undefined;
}
export interface GetRoleTemplateVersionResponse {
  RoleTemplateVersion: RoleTemplateVersion;
}
export interface GetSAMLProviderRequest {
  SAMLProviderArn: string;
}
export type PrivateKeyIdType = string;
export type SAMLIssuerURLType = string;
export type KeyHashListType = string[];
export interface SAMLKeyHashEntry {
  IssuerURL?: string | undefined;
  KeyHashes?: string[] | undefined;
}
export type SAMLKeyHashListType = SAMLKeyHashEntry[];
export interface SAMLPrivateKey {
  KeyId?: string | undefined;
  Timestamp?: Date | undefined;
}
export type PrivateKeyList = SAMLPrivateKey[];
export interface GetSAMLProviderResponse {
  SAMLProviderUUID?: string | undefined;
  SAMLMetadataDocument?: string | undefined;
  ContextProvider?: ContextProvider | undefined;
  SAMLKeyHashes?: SAMLKeyHashEntry[] | undefined;
  CreateDate?: Date | undefined;
  ValidUntil?: Date | undefined;
  Tags?: Tag[] | undefined;
  AssertionEncryptionMode?: AssertionEncryptionModeType | undefined;
  PrivateKeyList?: SAMLPrivateKey[] | undefined;
  IdentityCenterInstanceArn?: string | undefined;
  IdentityStoreArn?: string | undefined;
}
export interface GetServerCertificateRequest {
  ServerCertificateName: string;
}
export interface ServerCertificateMetadata {
  Path: string;
  ServerCertificateName: string;
  ServerCertificateId: string;
  Arn: string;
  UploadDate?: Date | undefined;
  Expiration?: Date | undefined;
}
export type CertificateBodyType = string;
export type CertificateChainType = string;
export interface ServerCertificate {
  ServerCertificateMetadata: ServerCertificateMetadata;
  CertificateBody: string;
  CertificateChain?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface GetServerCertificateResponse {
  ServerCertificate: ServerCertificate;
}
export interface GetServiceLastAccessedDetailsRequest {
  JobId: string;
  MaxItems?: number | undefined;
  Marker?: string | undefined;
}
export interface TrackedActionLastAccessed {
  ActionName?: string | undefined;
  LastAccessedEntity?: string | undefined;
  LastAccessedTime?: Date | undefined;
  LastAccessedRegion?: string | undefined;
}
export type TrackedActionsLastAccessed = TrackedActionLastAccessed[];
export interface ServiceLastAccessed {
  ServiceName: string;
  LastAuthenticated?: Date | undefined;
  ServiceNamespace: string;
  LastAuthenticatedEntity?: string | undefined;
  LastAuthenticatedRegion?: string | undefined;
  TotalAuthenticatedEntities?: number | undefined;
  TrackedActionsLastAccessed?: TrackedActionLastAccessed[] | undefined;
}
export type ServicesLastAccessed = ServiceLastAccessed[];
export interface GetServiceLastAccessedDetailsResponse {
  JobStatus: JobStatusType;
  JobType?: AccessAdvisorUsageGranularityType | undefined;
  JobCreationDate: Date;
  ServicesLastAccessed: ServiceLastAccessed[];
  JobCompletionDate: Date;
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
  Error?: ErrorDetails | undefined;
}
export interface GetServiceLastAccessedDetailsWithEntitiesRequest {
  JobId: string;
  ServiceNamespace: string;
  MaxItems?: number | undefined;
  Marker?: string | undefined;
}
export type PolicyOwnerEntityType = "USER" | "ROLE" | "GROUP" | (string & {});
export interface EntityInfo {
  Arn: string;
  Name: string;
  Type: PolicyOwnerEntityType;
  Id: string;
  Path?: string | undefined;
}
export interface EntityDetails {
  EntityInfo: EntityInfo;
  LastAuthenticated?: Date | undefined;
}
export type EntityDetailsListType = EntityDetails[];
export interface GetServiceLastAccessedDetailsWithEntitiesResponse {
  JobStatus: JobStatusType;
  JobCreationDate: Date;
  JobCompletionDate: Date;
  EntityDetailsList: EntityDetails[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
  Error?: ErrorDetails | undefined;
}
export interface GetServiceLinkedRoleDeletionStatusRequest {
  DeletionTaskId: string;
}
export type DeletionTaskStatusType =
  | "SUCCEEDED"
  | "IN_PROGRESS"
  | "FAILED"
  | "NOT_STARTED"
  | (string & {});
export type ReasonType = string;
export type RegionNameType = string;
export type ArnListType = string[];
export interface RoleUsageType {
  Region?: string | undefined;
  Resources?: string[] | undefined;
}
export type RoleUsageListType = RoleUsageType[];
export interface DeletionTaskFailureReasonType {
  Reason?: string | undefined;
  RoleUsageList?: RoleUsageType[] | undefined;
}
export interface GetServiceLinkedRoleDeletionStatusResponse {
  Status: DeletionTaskStatusType;
  Reason?: DeletionTaskFailureReasonType | undefined;
}
export type EncodingType = "SSH" | "PEM" | (string & {});
export interface GetSSHPublicKeyRequest {
  UserName: string;
  SSHPublicKeyId: string;
  Encoding: EncodingType;
}
export type PublicKeyFingerprintType = string;
export type PublicKeyMaterialType = string;
export interface SSHPublicKey {
  UserName: string;
  SSHPublicKeyId: string;
  Fingerprint: string;
  SSHPublicKeyBody: string;
  Status: StatusType;
  UploadDate?: Date | undefined;
}
export interface GetSSHPublicKeyResponse {
  SSHPublicKey?: SSHPublicKey | undefined;
}
export interface GetUserRequest {
  UserName?: string | undefined;
}
export interface GetUserResponse {
  User: User;
}
export interface GetUserPolicyRequest {
  UserName: string;
  PolicyName: string;
}
export interface GetUserPolicyResponse {
  UserName: string;
  PolicyName: string;
  PolicyDocument: string;
}
export interface GetWorkloadIdentityProviderRequest {
  WorkloadIdentityProviderArn: string;
}
export interface GetWorkloadIdentityProviderResponse {
  Arn: string;
  ResourceScope: WorkloadIdentityProviderScopeType;
  ProviderName: string;
  ProviderId: string;
  Description?: string | undefined;
  Scheme: WorkloadIdentityProviderSchemeType;
  WorkloadIdentityDomain?: string | undefined;
  OutboundSigners?: WorkloadIdentityOutboundSigners | undefined;
  Tags?: Tag[] | undefined;
  CreateDate: Date;
}
export interface GetWorkloadIdentityProviderDeletionStatusRequest {
  DeletionTaskId: string;
}
export interface GetWorkloadIdentityProviderDeletionStatusResponse {
  WorkloadIdentityProviderArn: string;
  Status: DeletionTaskStatusType;
}
export interface GetWorkloadIdentityProviderResourcePolicyRequest {
  WorkloadIdentityProviderArn: string;
}
export interface GetWorkloadIdentityProviderResourcePolicyResponse {
  Arn: string;
  PolicyDocument: string;
}
export interface GetWorkloadIdentityTemplateRequest {
  WorkloadIdentityTemplateArn: string;
}
export interface GetWorkloadIdentityTemplateResponse {
  Name: string;
  TemplateId: string;
  Description?: string | undefined;
  ResourceScope: WorkloadIdentityResourceScopeType;
  Arn: string;
  WorkloadIdentityProviderArn: string;
  PathPrefix?: string | undefined;
  PathPattern: string;
  Tags?: Tag[] | undefined;
  CreateDate: Date;
}
export interface GetWorkloadIdentityTemplateAttestationPolicyRequest {
  WorkloadIdentityTemplateArn: string;
}
export interface GetWorkloadIdentityTemplateAttestationPolicyResponse {
  WorkloadIdentityTemplateArn: string;
  AttestationPolicy: string;
}
export interface ListAccessKeysRequest {
  UserName?: string | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface AccessKeyMetadata {
  UserName?: string | undefined;
  AccessKeyId?: string | undefined;
  Status?: StatusType | undefined;
  CreateDate?: Date | undefined;
}
export type AccessKeyMetadataListType = AccessKeyMetadata[];
export interface ListAccessKeysResponse {
  AccessKeyMetadata: AccessKeyMetadata[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListAccountAliasesRequest {
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export type AccountAliasListType = string[];
export interface ListAccountAliasesResponse {
  AccountAliases: string[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListAttachedGroupPoliciesRequest {
  GroupName: string;
  PathPrefix?: string | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListAttachedGroupPoliciesResponse {
  AttachedPolicies?: AttachedPolicy[] | undefined;
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListAttachedRolePoliciesRequest {
  RoleName: string;
  PathPrefix?: string | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListAttachedRolePoliciesResponse {
  AttachedPolicies?: AttachedPolicy[] | undefined;
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListAttachedUserPoliciesRequest {
  UserName: string;
  PathPrefix?: string | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListAttachedUserPoliciesResponse {
  AttachedPolicies?: AttachedPolicy[] | undefined;
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListDelegationRequestsRequest {
  OwnerId?: string | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export type DelegationRequestsListType = DelegationRequest[];
export interface ListDelegationRequestsResponse {
  DelegationRequests?: DelegationRequest[] | undefined;
  Marker?: string | undefined;
  isTruncated?: boolean | undefined;
}
export type PolicyUsageType = "PermissionsPolicy" | "PermissionsBoundary" | (string & {});
export interface ListEntitiesForPolicyRequest {
  PolicyArn: string;
  EntityFilter?: EntityType | undefined;
  PathPrefix?: string | undefined;
  PolicyUsageFilter?: PolicyUsageType | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface PolicyGroup {
  GroupName?: string | undefined;
  GroupId?: string | undefined;
}
export type PolicyGroupListType = PolicyGroup[];
export interface PolicyUser {
  UserName?: string | undefined;
  UserId?: string | undefined;
}
export type PolicyUserListType = PolicyUser[];
export interface PolicyRole {
  RoleName?: string | undefined;
  RoleId?: string | undefined;
}
export type PolicyRoleListType = PolicyRole[];
export interface ListEntitiesForPolicyResponse {
  PolicyGroups?: PolicyGroup[] | undefined;
  PolicyUsers?: PolicyUser[] | undefined;
  PolicyRoles?: PolicyRole[] | undefined;
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListGroupPoliciesRequest {
  GroupName: string;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export type PolicyNameListType = string[];
export interface ListGroupPoliciesResponse {
  PolicyNames: string[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export type PathPrefixType = string;
export interface ListGroupsRequest {
  PathPrefix?: string | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export type GroupListType = Group[];
export interface ListGroupsResponse {
  Groups: Group[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListGroupsForUserRequest {
  UserName: string;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListGroupsForUserResponse {
  Groups: Group[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListInstanceProfilesRequest {
  PathPrefix?: string | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListInstanceProfilesResponse {
  InstanceProfiles: InstanceProfile[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListInstanceProfilesForRoleRequest {
  RoleName: string;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListInstanceProfilesForRoleResponse {
  InstanceProfiles: InstanceProfile[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListInstanceProfileTagsRequest {
  InstanceProfileName: string;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListInstanceProfileTagsResponse {
  Tags: Tag[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListMFADevicesRequest {
  UserName?: string | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface MFADevice {
  UserName: string;
  SerialNumber: string;
  EnableDate: Date;
}
export type MfaDeviceListType = MFADevice[];
export interface ListMFADevicesResponse {
  MFADevices: MFADevice[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListMFADeviceTagsRequest {
  SerialNumber: string;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListMFADeviceTagsResponse {
  Tags: Tag[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListOpenIDConnectProvidersRequest {}
export interface OpenIDConnectProviderListEntry {
  Arn?: string | undefined;
  IsTrustedIdentityPropagationEnabled?: boolean | undefined;
}
export type OpenIDConnectProviderListType = OpenIDConnectProviderListEntry[];
export interface ListOpenIDConnectProvidersResponse {
  OpenIDConnectProviderList?: OpenIDConnectProviderListEntry[] | undefined;
}
export interface ListOpenIDConnectProviderTagsRequest {
  OpenIDConnectProviderArn: string;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListOpenIDConnectProviderTagsResponse {
  Tags: Tag[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListOrganizationsFeaturesRequest {}
export interface ListOrganizationsFeaturesResponse {
  OrganizationId?: string | undefined;
  EnabledFeatures?: FeatureType[] | undefined;
}
export type PolicyScopeType = "All" | "AWS" | "Local" | (string & {});
export interface ListPoliciesRequest {
  Scope?: PolicyScopeType | undefined;
  OnlyAttached?: boolean | undefined;
  PathPrefix?: string | undefined;
  PolicyUsageFilter?: PolicyUsageType | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export type PolicyListType = Policy[];
export interface ListPoliciesResponse {
  Policies?: Policy[] | undefined;
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export type ServiceNamespaceListType = string[];
export interface ListPoliciesGrantingServiceAccessRequest {
  Marker?: string | undefined;
  Arn: string;
  ServiceNamespaces: string[];
}
export type PolicyType = "INLINE" | "MANAGED" | (string & {});
export type EntityNameType = string;
export interface PolicyGrantingServiceAccess {
  PolicyName: string;
  PolicyType: PolicyType;
  PolicyArn?: string | undefined;
  EntityType?: PolicyOwnerEntityType | undefined;
  EntityName?: string | undefined;
}
export type PolicyGrantingServiceAccessListType = PolicyGrantingServiceAccess[];
export interface ListPoliciesGrantingServiceAccessEntry {
  ServiceNamespace?: string | undefined;
  Policies?: PolicyGrantingServiceAccess[] | undefined;
}
export type ListPolicyGrantingServiceAccessResponseListType =
  ListPoliciesGrantingServiceAccessEntry[];
export interface ListPoliciesGrantingServiceAccessResponse {
  PoliciesGrantingServiceAccess: ListPoliciesGrantingServiceAccessEntry[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListPolicyTagsRequest {
  PolicyArn: string;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListPolicyTagsResponse {
  Tags: Tag[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListPolicyVersionsRequest {
  PolicyArn: string;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListPolicyVersionsResponse {
  Versions?: PolicyVersion[] | undefined;
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListRolePoliciesRequest {
  RoleName: string;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListRolePoliciesResponse {
  PolicyNames: string[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListRolesRequest {
  PathPrefix?: string | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListRolesResponse {
  Roles: Role[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListRoleTagsRequest {
  RoleName: string;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListRoleTagsResponse {
  Tags: Tag[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListSAMLProvidersRequest {}
export interface SAMLProviderListEntry {
  Arn?: string | undefined;
  ValidUntil?: Date | undefined;
  CreateDate?: Date | undefined;
  IsTrustedIdentityPropagationEnabled?: boolean | undefined;
}
export type SAMLProviderListType = SAMLProviderListEntry[];
export interface ListSAMLProvidersResponse {
  SAMLProviderList?: SAMLProviderListEntry[] | undefined;
}
export interface ListSAMLProviderTagsRequest {
  SAMLProviderArn: string;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListSAMLProviderTagsResponse {
  Tags: Tag[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListServerCertificatesRequest {
  PathPrefix?: string | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export type ServerCertificateMetadataListType = ServerCertificateMetadata[];
export interface ListServerCertificatesResponse {
  ServerCertificateMetadataList: ServerCertificateMetadata[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListServerCertificateTagsRequest {
  ServerCertificateName: string;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListServerCertificateTagsResponse {
  Tags: Tag[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export type AllUsers = boolean;
export interface ListServiceSpecificCredentialsRequest {
  UserName?: string | undefined;
  ServiceName?: string | undefined;
  AllUsers?: boolean | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ServiceSpecificCredentialMetadata {
  UserName: string;
  Status: StatusType;
  ServiceUserName?: string | undefined;
  ServiceCredentialAlias?: string | undefined;
  CreateDate: Date;
  ExpirationDate?: Date | undefined;
  ServiceSpecificCredentialId: string;
  ServiceName: string;
}
export type ServiceSpecificCredentialsListType = ServiceSpecificCredentialMetadata[];
export interface ListServiceSpecificCredentialsResponse {
  ServiceSpecificCredentials?: ServiceSpecificCredentialMetadata[] | undefined;
  Marker?: string | undefined;
  IsTruncated?: boolean | undefined;
}
export interface ListSigningCertificatesRequest {
  UserName?: string | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface SigningCertificate {
  UserName: string;
  CertificateId: string;
  CertificateBody: string;
  Status: StatusType;
  UploadDate?: Date | undefined;
}
export type CertificateListType = SigningCertificate[];
export interface ListSigningCertificatesResponse {
  Certificates: SigningCertificate[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListSSHPublicKeysRequest {
  UserName?: string | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface SSHPublicKeyMetadata {
  UserName: string;
  SSHPublicKeyId: string;
  Status: StatusType;
  UploadDate: Date;
}
export type SSHPublicKeyListType = SSHPublicKeyMetadata[];
export interface ListSSHPublicKeysResponse {
  SSHPublicKeys?: SSHPublicKeyMetadata[] | undefined;
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListUserPoliciesRequest {
  UserName: string;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListUserPoliciesResponse {
  PolicyNames: string[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListUsersRequest {
  PathPrefix?: string | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListUsersResponse {
  Users: User[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListUserTagsRequest {
  UserName: string;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListUserTagsResponse {
  Tags: Tag[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export type AssignmentStatusType = "Assigned" | "Unassigned" | "Any" | (string & {});
export interface ListVirtualMFADevicesRequest {
  AssignmentStatus?: AssignmentStatusType | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export type VirtualMFADeviceListType = VirtualMFADevice[];
export interface ListVirtualMFADevicesResponse {
  VirtualMFADevices: VirtualMFADevice[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListWorkloadIdentityProviderOutboundSignersRequest {
  WorkloadIdentityProviderArn: string;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export type WorkloadIdentityOutboundSignerDetailConfiguration =
  | { X509: WorkloadIdentityPrivateCa; Jwt?: undefined }
  | { X509?: undefined; Jwt: WorkloadIdentityJwtSignerConfiguration };
export interface WorkloadIdentityOutboundSignerSummary {
  SignerType: WorkloadIdentityOutboundSignerTypeType;
  Configuration?: WorkloadIdentityOutboundSignerDetailConfiguration | undefined;
  Status?: WorkloadIdentityOutboundSignerStatusType | undefined;
  SigningAlgorithm?: string | undefined;
  StartSigningTime: Date;
  EndSigningTime?: Date | undefined;
  DiscoveryExpirationTime?: Date | undefined;
}
export type WorkloadIdentityOutboundSignerSummaryListType = WorkloadIdentityOutboundSignerSummary[];
export interface ListWorkloadIdentityProviderOutboundSignersResponse {
  OutboundSigners: WorkloadIdentityOutboundSignerSummary[];
  IsTruncated: boolean;
  Marker?: string | undefined;
}
export interface ListWorkloadIdentityProvidersRequest {
  ResourceScope?: WorkloadIdentityProviderScopeType | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface WorkloadIdentityProviderListEntry {
  Arn: string;
  ProviderName: string;
  ProviderId: string;
  ResourceScope: WorkloadIdentityProviderScopeType;
  Scheme: WorkloadIdentityProviderSchemeType;
  Description?: string | undefined;
  WorkloadIdentityDomain?: string | undefined;
  CreateDate: Date;
}
export type WorkloadIdentityProviderListType = WorkloadIdentityProviderListEntry[];
export interface ListWorkloadIdentityProvidersResponse {
  WorkloadIdentityProviders: WorkloadIdentityProviderListEntry[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface ListWorkloadIdentityProviderTagsRequest {
  WorkloadIdentityProviderArn: string;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListWorkloadIdentityProviderTagsResponse {
  Tags: Tag[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export type WorkloadIdentityTemplateFilterType = string;
export interface ListWorkloadIdentityTemplatesRequest {
  WorkloadIdentityProviderArn: string;
  ResourceScope?: WorkloadIdentityResourceScopeType | undefined;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
  Filter?: string | undefined;
}
export interface WorkloadIdentityTemplateSummary {
  Name: string;
  Arn: string;
  WorkloadIdentityProviderArn: string;
  ResourceScope: WorkloadIdentityResourceScopeType;
  Description?: string | undefined;
  PathPrefix?: string | undefined;
  PathPattern: string;
  CreateDate: Date;
}
export type WorkloadIdentityTemplateSummaryListType = WorkloadIdentityTemplateSummary[];
export interface ListWorkloadIdentityTemplatesResponse {
  WorkloadIdentityTemplates: WorkloadIdentityTemplateSummary[];
  IsTruncated: boolean;
  Marker?: string | undefined;
}
export interface ListWorkloadIdentityTemplateTagsRequest {
  WorkloadIdentityTemplateArn: string;
  Marker?: string | undefined;
  MaxItems?: number | undefined;
}
export interface ListWorkloadIdentityTemplateTagsResponse {
  Tags: Tag[];
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export interface PutAccountPropertiesRequest {
  Properties: { [key: string]: string | undefined };
}
export interface PutAccountPropertiesResponse {}
export interface PutGroupPolicyRequest {
  GroupName: string;
  PolicyName: string;
  PolicyDocument: string;
}
export interface PutGroupPolicyResponse {}
export interface PutRolePermissionsBoundaryRequest {
  RoleName: string;
  PermissionsBoundary: string;
}
export interface PutRolePermissionsBoundaryResponse {}
export interface PutRolePolicyRequest {
  RoleName: string;
  PolicyName: string;
  PolicyDocument: string;
}
export interface PutRolePolicyResponse {}
export interface PutUserPermissionsBoundaryRequest {
  UserName: string;
  PermissionsBoundary: string;
}
export interface PutUserPermissionsBoundaryResponse {}
export interface PutUserPolicyRequest {
  UserName: string;
  PolicyName: string;
  PolicyDocument: string;
}
export interface PutUserPolicyResponse {}
export interface PutWorkloadIdentityProviderResourcePolicyRequest {
  WorkloadIdentityProviderArn: string;
  PolicyDocument: string;
}
export interface PutWorkloadIdentityProviderResourcePolicyResponse {}
export interface PutWorkloadIdentityTemplateAttestationPolicyRequest {
  WorkloadIdentityTemplateArn: string;
  AttestationPolicy: string;
}
export interface PutWorkloadIdentityTemplateAttestationPolicyResponse {}
export interface RejectDelegationRequestRequest {
  DelegationRequestId: string;
  Notes?: string | undefined;
}
export interface RejectDelegationRequestResponse {}
export interface RemoveClientIDFromOpenIDConnectProviderRequest {
  OpenIDConnectProviderArn: string;
  ClientID: string;
}
export interface RemoveClientIDFromOpenIDConnectProviderResponse {}
export interface RemoveRoleFromInstanceProfileRequest {
  InstanceProfileName: string;
  RoleName: string;
}
export interface RemoveRoleFromInstanceProfileResponse {}
export interface RemoveUserFromGroupRequest {
  GroupName: string;
  UserName: string;
}
export interface RemoveUserFromGroupResponse {}
export interface ResetServiceSpecificCredentialRequest {
  UserName?: string | undefined;
  ServiceSpecificCredentialId: string;
}
export interface ResetServiceSpecificCredentialResponse {
  ServiceSpecificCredential?: ServiceSpecificCredential | undefined;
}
export interface ResyncMFADeviceRequest {
  UserName: string;
  SerialNumber: string;
  AuthenticationCode1: string;
  AuthenticationCode2: string;
}
export interface ResyncMFADeviceResponse {}
export interface SendDelegationTokenRequest {
  DelegationRequestId: string;
}
export interface SendDelegationTokenResponse {}
export interface SetDefaultPolicyVersionRequest {
  PolicyArn: string;
  VersionId: string;
}
export interface SetDefaultPolicyVersionResponse {}
export type GlobalEndpointTokenVersion = "v1Token" | "v2Token" | (string & {});
export interface SetSecurityTokenServicePreferencesRequest {
  GlobalEndpointTokenVersion: GlobalEndpointTokenVersion;
}
export interface SetSecurityTokenServicePreferencesResponse {}
export interface OrderedOrganizationPolicyType {
  ServiceControlPolicyInputList?: string[] | undefined;
}
export type OrganizationPolicyListType = OrderedOrganizationPolicyType[];
export type ActionNameType = string;
export type ActionNameListType = string[];
export type ResourceNameType = string;
export type ResourceNameListType = string[];
export type ContextKeyValueType = string;
export type ContextKeyValueListType = string[];
export type ContextKeyTypeEnum =
  | "string"
  | "stringList"
  | "numeric"
  | "numericList"
  | "boolean"
  | "booleanList"
  | "ip"
  | "ipList"
  | "binary"
  | "binaryList"
  | "date"
  | "dateList"
  | (string & {});
export interface ContextEntry {
  ContextKeyName?: string | undefined;
  ContextKeyValues?: string[] | undefined;
  ContextKeyType?: ContextKeyTypeEnum | undefined;
}
export type ContextEntryListType = ContextEntry[];
export type ResourceHandlingOptionType = string;
export interface SimulateCustomPolicyRequest {
  PolicyInputList: string[];
  PermissionsBoundaryPolicyInputList?: string[] | undefined;
  OrderedOrganizationPolicyInputList?: OrderedOrganizationPolicyType[] | undefined;
  ActionNames: string[];
  ResourceArns?: string[] | undefined;
  ResourcePolicy?: string | undefined;
  ResourceOwner?: string | undefined;
  CallerArn?: string | undefined;
  ContextEntries?: ContextEntry[] | undefined;
  ResourceHandlingOption?: string | undefined;
  MaxItems?: number | undefined;
  Marker?: string | undefined;
}
export type PolicyEvaluationDecisionType =
  | "allowed"
  | "explicitDeny"
  | "implicitDeny"
  | (string & {});
export type PolicyIdentifierType = string;
export type PolicySourceType =
  | "user"
  | "group"
  | "role"
  | "aws-managed"
  | "user-managed"
  | "resource"
  | "none"
  | (string & {});
export type LineNumber = number;
export type ColumnNumber = number;
export interface Position {
  Line?: number | undefined;
  Column?: number | undefined;
}
export interface Statement {
  SourcePolicyId?: string | undefined;
  SourcePolicyType?: PolicySourceType | undefined;
  StartPosition?: Position | undefined;
  EndPosition?: Position | undefined;
}
export type StatementListType = Statement[];
export interface OrganizationsDecisionDetail {
  AllowedByOrganizations?: boolean | undefined;
}
export interface PermissionsBoundaryDecisionDetail {
  AllowedByPermissionsBoundary?: boolean | undefined;
}
export type EvalDecisionSourceType = string;
export type EvalDecisionDetailsType = { [key: string]: PolicyEvaluationDecisionType | undefined };
export interface ResourceSpecificResult {
  EvalResourceName: string;
  EvalResourceDecision: PolicyEvaluationDecisionType;
  MatchedStatements?: Statement[] | undefined;
  MissingContextValues?: string[] | undefined;
  EvalDecisionDetails?: { [key: string]: PolicyEvaluationDecisionType | undefined } | undefined;
  PermissionsBoundaryDecisionDetail?: PermissionsBoundaryDecisionDetail | undefined;
}
export type ResourceSpecificResultListType = ResourceSpecificResult[];
export interface EvaluationResult {
  EvalActionName: string;
  EvalResourceName?: string | undefined;
  EvalDecision: PolicyEvaluationDecisionType;
  MatchedStatements?: Statement[] | undefined;
  MissingContextValues?: string[] | undefined;
  OrganizationsDecisionDetail?: OrganizationsDecisionDetail | undefined;
  PermissionsBoundaryDecisionDetail?: PermissionsBoundaryDecisionDetail | undefined;
  EvalDecisionDetails?: { [key: string]: PolicyEvaluationDecisionType | undefined } | undefined;
  ResourceSpecificResults?: ResourceSpecificResult[] | undefined;
}
export type EvaluationResultsListType = EvaluationResult[];
export interface SimulatePolicyResponse {
  EvaluationResults?: EvaluationResult[] | undefined;
  IsTruncated?: boolean | undefined;
  Marker?: string | undefined;
}
export type PolicyIdentifierPolicyType =
  | "inline"
  | "aws-managed"
  | "user-managed"
  | "permission-boundary"
  | "scp"
  | "rcp"
  | (string & {});
export type AttachmentType = "user" | "group" | "role" | (string & {});
export type AttachmentName = string;
export interface InlinePolicyIdentifierType {
  PolicyName: string;
  AttachmentType: AttachmentType;
  AttachmentName: string;
}
export type PolicyIdentifier =
  | {
      PolicyType: PolicyIdentifierPolicyType;
      PolicyArn?: undefined;
      InlinePolicyIdentifier?: undefined;
    }
  | { PolicyType?: undefined; PolicyArn: string; InlinePolicyIdentifier?: undefined }
  | {
      PolicyType?: undefined;
      PolicyArn?: undefined;
      InlinePolicyIdentifier: InlinePolicyIdentifierType;
    };
export type PolicyExclusionsListType = PolicyIdentifier[];
export interface SimulatePrincipalPolicyRequest {
  PolicySourceArn: string;
  PolicyInputList?: string[] | undefined;
  PermissionsBoundaryPolicyInputList?: string[] | undefined;
  PolicyExclusionList?: PolicyIdentifier[] | undefined;
  ActionNames: string[];
  ResourceArns?: string[] | undefined;
  ResourcePolicy?: string | undefined;
  ResourceOwner?: string | undefined;
  CallerArn?: string | undefined;
  ContextEntries?: ContextEntry[] | undefined;
  ResourceHandlingOption?: string | undefined;
  MaxItems?: number | undefined;
  Marker?: string | undefined;
}
export interface TagInstanceProfileRequest {
  InstanceProfileName: string;
  Tags: Tag[];
}
export interface TagInstanceProfileResponse {}
export interface TagMFADeviceRequest {
  SerialNumber: string;
  Tags: Tag[];
}
export interface TagMFADeviceResponse {}
export interface TagOpenIDConnectProviderRequest {
  OpenIDConnectProviderArn: string;
  Tags: Tag[];
}
export interface TagOpenIDConnectProviderResponse {}
export interface TagPolicyRequest {
  PolicyArn: string;
  Tags: Tag[];
}
export interface TagPolicyResponse {}
export interface TagRoleRequest {
  RoleName: string;
  Tags: Tag[];
}
export interface TagRoleResponse {}
export interface TagSAMLProviderRequest {
  SAMLProviderArn: string;
  Tags: Tag[];
}
export interface TagSAMLProviderResponse {}
export interface TagServerCertificateRequest {
  ServerCertificateName: string;
  Tags: Tag[];
}
export interface TagServerCertificateResponse {}
export interface TagUserRequest {
  UserName: string;
  Tags: Tag[];
}
export interface TagUserResponse {}
export interface TagWorkloadIdentityProviderRequest {
  WorkloadIdentityProviderArn: string;
  Tags: Tag[];
}
export interface TagWorkloadIdentityProviderResponse {}
export interface TagWorkloadIdentityTemplateRequest {
  WorkloadIdentityTemplateArn: string;
  Tags: Tag[];
}
export interface TagWorkloadIdentityTemplateResponse {}
export type TagKeyListType = string[];
export interface UntagInstanceProfileRequest {
  InstanceProfileName: string;
  TagKeys: string[];
}
export interface UntagInstanceProfileResponse {}
export interface UntagMFADeviceRequest {
  SerialNumber: string;
  TagKeys: string[];
}
export interface UntagMFADeviceResponse {}
export interface UntagOpenIDConnectProviderRequest {
  OpenIDConnectProviderArn: string;
  TagKeys: string[];
}
export interface UntagOpenIDConnectProviderResponse {}
export interface UntagPolicyRequest {
  PolicyArn: string;
  TagKeys: string[];
}
export interface UntagPolicyResponse {}
export interface UntagRoleRequest {
  RoleName: string;
  TagKeys: string[];
}
export interface UntagRoleResponse {}
export interface UntagSAMLProviderRequest {
  SAMLProviderArn: string;
  TagKeys: string[];
}
export interface UntagSAMLProviderResponse {}
export interface UntagServerCertificateRequest {
  ServerCertificateName: string;
  TagKeys: string[];
}
export interface UntagServerCertificateResponse {}
export interface UntagUserRequest {
  UserName: string;
  TagKeys: string[];
}
export interface UntagUserResponse {}
export interface UntagWorkloadIdentityProviderRequest {
  WorkloadIdentityProviderArn: string;
  TagKeys: string[];
}
export interface UntagWorkloadIdentityProviderResponse {}
export interface UntagWorkloadIdentityTemplateRequest {
  WorkloadIdentityTemplateArn: string;
  TagKeys: string[];
}
export interface UntagWorkloadIdentityTemplateResponse {}
export interface UpdateAccessKeyRequest {
  UserName?: string | undefined;
  AccessKeyId: string;
  Status: StatusType;
}
export interface UpdateAccessKeyResponse {}
export interface UpdateAccountPasswordPolicyRequest {
  MinimumPasswordLength?: number | undefined;
  RequireSymbols?: boolean | undefined;
  RequireNumbers?: boolean | undefined;
  RequireUppercaseCharacters?: boolean | undefined;
  RequireLowercaseCharacters?: boolean | undefined;
  AllowUsersToChangePassword?: boolean | undefined;
  MaxPasswordAge?: number | undefined;
  PasswordReusePrevention?: number | undefined;
  HardExpiry?: boolean | undefined;
}
export interface UpdateAccountPasswordPolicyResponse {}
export interface UpdateAssumeRolePolicyRequest {
  RoleName: string;
  PolicyDocument: string;
}
export interface UpdateAssumeRolePolicyResponse {}
export interface UpdateDelegationRequestRequest {
  DelegationRequestId: string;
  Notes?: string | undefined;
}
export interface UpdateDelegationRequestResponse {}
export interface UpdateGroupRequest {
  GroupName: string;
  NewPath?: string | undefined;
  NewGroupName?: string | undefined;
}
export interface UpdateGroupResponse {}
export interface UpdateLoginProfileRequest {
  UserName: string;
  Password?: string | redacted.Redacted<string> | undefined;
  PasswordResetRequired?: boolean | undefined;
  MaxSigninSessionDuration?: number | undefined;
  ResetMaxSigninSessionDuration?: boolean | undefined;
}
export interface UpdateLoginProfileResponse {}
export interface UpdateOpenIDConnectProviderRequest {
  OpenIDConnectProviderArn: string;
  ContextProvider?: ContextProvider | undefined;
  IdentityCenterInstanceArn?: string | undefined;
  RemoveContextProvider?: boolean | undefined;
  RemoveIdentityCenterInstance?: boolean | undefined;
}
export interface UpdateOpenIDConnectProviderResponse {}
export interface UpdateOpenIDConnectProviderThumbprintRequest {
  OpenIDConnectProviderArn: string;
  ThumbprintList: string[];
}
export interface UpdateOpenIDConnectProviderThumbprintResponse {}
export interface UpdateRoleRequest {
  RoleName: string;
  Description?: string | undefined;
  MaxSessionDuration?: number | undefined;
  MaxSigninSessionDuration?: number | undefined;
  ResetMaxSigninSessionDuration?: boolean | undefined;
}
export interface UpdateRoleResponse {}
export interface UpdateRoleDescriptionRequest {
  RoleName: string;
  Description: string;
}
export interface UpdateRoleDescriptionResponse {
  Role?: Role | undefined;
}
export interface UpdateSAMLProviderRequest {
  SAMLMetadataDocument?: string | undefined;
  SAMLProviderArn: string;
  AssertionEncryptionMode?: AssertionEncryptionModeType | undefined;
  AddPrivateKey?: string | redacted.Redacted<string> | undefined;
  RemovePrivateKey?: string | undefined;
  ContextProvider?: ContextProvider | undefined;
  IdentityCenterInstanceArn?: string | undefined;
  RemoveContextProvider?: boolean | undefined;
  RemoveIdentityCenterInstance?: boolean | undefined;
}
export interface UpdateSAMLProviderResponse {
  SAMLProviderArn?: string | undefined;
}
export interface UpdateServerCertificateRequest {
  ServerCertificateName: string;
  NewPath?: string | undefined;
  NewServerCertificateName?: string | undefined;
}
export interface UpdateServerCertificateResponse {}
export interface UpdateServiceSpecificCredentialRequest {
  UserName?: string | undefined;
  ServiceSpecificCredentialId: string;
  Status: StatusType;
}
export interface UpdateServiceSpecificCredentialResponse {}
export interface UpdateSigningCertificateRequest {
  UserName?: string | undefined;
  CertificateId: string;
  Status: StatusType;
}
export interface UpdateSigningCertificateResponse {}
export interface UpdateSSHPublicKeyRequest {
  UserName: string;
  SSHPublicKeyId: string;
  Status: StatusType;
}
export interface UpdateSSHPublicKeyResponse {}
export interface UpdateUserRequest {
  UserName: string;
  NewPath?: string | undefined;
  NewUserName?: string | undefined;
}
export interface UpdateUserResponse {}
export interface UpdateWorkloadIdentityProviderOutboundSignerRequest {
  WorkloadIdentityProviderArn: string;
  OutboundSigner: WorkloadIdentityOutboundSignerConfiguration;
  SigningDelayInHours?: number | undefined;
}
export interface UpdateWorkloadIdentityProviderOutboundSignerResponse {}
export interface UploadServerCertificateRequest {
  Path?: string | undefined;
  ServerCertificateName: string;
  CertificateBody: string;
  PrivateKey: string | redacted.Redacted<string>;
  CertificateChain?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface UploadServerCertificateResponse {
  ServerCertificateMetadata?: ServerCertificateMetadata | undefined;
  Tags?: Tag[] | undefined;
}
export interface UploadSigningCertificateRequest {
  UserName?: string | undefined;
  CertificateBody: string;
}
export interface UploadSigningCertificateResponse {
  Certificate: SigningCertificate;
}
export interface UploadSSHPublicKeyRequest {
  UserName: string;
  SSHPublicKeyBody: string;
}
export interface UploadSSHPublicKeyResponse {
  SSHPublicKey?: SSHPublicKey | undefined;
}
export type ConcurrentModificationMessage = string;
export type NoSuchEntityMessage = string;
export type ServiceFailureExceptionMessage = string;
export type EntityAlreadyExistsMessage = string;
export type InvalidInputMessage = string;
export type LimitExceededMessage = string;
export type MalformedPolicyDocumentMessage = string;
export type NameConflictMessage = string;
export type RoleModifiedMessage = string;
export type RoleTemplateDisabledMessage = string;
export type UnmodifiableEntityMessage = string;
export type PolicyNotAttachableMessage = string;
export type EntityTemporarilyUnmodifiableMessage = string;
export type InvalidUserTypeMessage = string;
export type PasswordPolicyViolationMessage = string;
export type OpenIdIdpCommunicationErrorExceptionMessage = string;
export type ServiceNotSupportedMessage = string;
export type DeleteConflictMessage = string;
export type ExceptionMessage = string;
export type FeatureDisabledMessage = string;
export type InvalidAuthenticationCodeMessage = string;
export type FeatureEnabledMessage = string;
export type ReportGenerationLimitExceededMessage = string;
export type CredentialReportExpiredExceptionMessage = string;
export type CredentialReportNotPresentExceptionMessage = string;
export type CredentialReportNotReadyExceptionMessage = string;
export type UnrecognizedPublicKeyEncodingMessage = string;
export type PolicyEvaluationErrorMessage = string;
export type KeyPairMismatchMessage = string;
export type MalformedCertificateMessage = string;
export type DuplicateCertificateMessage = string;
export type InvalidCertificateMessage = string;
export type DuplicateSSHPublicKeyMessage = string;
export type InvalidPublicKeyMessage = string;
export type AcceptDelegationRequestError =
  | ConcurrentModificationException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Accepts a delegation request, granting the requested temporary access.
 *
 * Once the delegation request is accepted, it is eligible to send the exchange token to the partner.
 * The SendDelegationToken
 * API has to be explicitly called to send the delegation token.
 *
 * At the time of acceptance, IAM records the details and the state of the identity that called this API.
 * This is the identity that gets mapped to the delegated credential.
 *
 * An accepted request may be rejected before the exchange token is sent to the partner.
 */
export const acceptDelegationRequest: API.OperationMethod<
  AcceptDelegationRequestRequest & RegionInput,
  AcceptDelegationRequestResponse,
  AcceptDelegationRequestError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2688, __c168, 0) as any as S.Schema<AcceptDelegationRequestRequest>,
  output: __S(2689, __c168, 1) as any as S.Schema<AcceptDelegationRequestResponse>,
  errors: [ConcurrentModificationException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AcceptDelegationRequest",
  telemetry: TELEMETRY,
  span: "AcceptDelegationRequest",
}));

export type AcquireRoleError =
  | ConcurrentModificationException
  | EntityAlreadyExistsException
  | InvalidInputException
  | LimitExceededException
  | MalformedPolicyDocumentException
  | NameConflictException
  | NoSuchEntityException
  | RoleModifiedException
  | RoleTemplateDisabledException
  | ServiceFailureException
  | CommonErrors;
/**
 * Creates an IAM role from the specified role template. The new role takes its
 * configuration--including its name, path, trust policy, inline and managed policies,
 * permissions boundary, tags, and maximum session duration--from the role
 * template version that you specify. For more information about roles, see IAM roles in the
 * *IAM User Guide*.
 *
 * If the template version defines parameters, use the `ReplacementValues`
 * parameter to supply the values that the service substitutes into the role during
 * creation.
 */
export const acquireRole: API.OperationMethod<
  AcquireRoleRequest & RegionInput,
  AcquireRoleResponse,
  AcquireRoleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2707, __c169, 3) as any as S.Schema<AcquireRoleRequest>,
  output: __S(2708, __c169, 4) as any as S.Schema<AcquireRoleResponse>,
  errors: [
    ConcurrentModificationException,
    EntityAlreadyExistsException,
    InvalidInputException,
    LimitExceededException,
    MalformedPolicyDocumentException,
    NameConflictException,
    NoSuchEntityException,
    RoleModifiedException,
    RoleTemplateDisabledException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AcquireRole",
  telemetry: TELEMETRY,
  span: "AcquireRole",
}));

export type AddClientIDToOpenIDConnectProviderError =
  | ConcurrentModificationException
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Adds a new client ID (also known as audience) to the list of client IDs already
 * registered for the specified IAM OpenID Connect (OIDC) provider resource.
 *
 * This operation is idempotent; it does not fail or return an error if you add an
 * existing client ID to the provider.
 */
export const addClientIDToOpenIDConnectProvider: API.OperationMethod<
  AddClientIDToOpenIDConnectProviderRequest & RegionInput,
  AddClientIDToOpenIDConnectProviderResponse,
  AddClientIDToOpenIDConnectProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2768, __c173, 0) as any as S.Schema<AddClientIDToOpenIDConnectProviderRequest>,
  output: __S(2769, __c173, 1) as any as S.Schema<AddClientIDToOpenIDConnectProviderResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddClientIDToOpenIDConnectProvider",
  telemetry: TELEMETRY,
  span: "AddClientIDToOpenIDConnectProvider",
}));

export type AddRoleToInstanceProfileError =
  | EntityAlreadyExistsException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | UnmodifiableEntityException
  | CommonErrors;
/**
 * Adds the specified IAM role to the specified instance profile. An instance profile
 * can contain only one role, and this quota cannot be increased. You can remove the
 * existing role and then add a different role to an instance profile. You must then wait
 * for the change to appear across all of Amazon Web Services because of eventual
 * consistency. To force the change, you must disassociate the instance profile and then associate the
 * instance profile, or you can stop your instance and then restart it.
 *
 * The caller of this operation must be granted the `PassRole` permission
 * on the IAM role by a permissions policy.
 *
 * When using the iam:AssociatedResourceArn condition in a policy to restrict the PassRole IAM action, special considerations apply if the policy is
 * intended to define access for the `AddRoleToInstanceProfile` action. In
 * this case, you cannot specify a Region or instance ID in the EC2 instance ARN. The
 * ARN value must be `arn:aws:ec2:*:CallerAccountId:instance/*`. Using any
 * other ARN value may lead to unexpected evaluation results.
 *
 * For more information about roles, see IAM roles in the
 * *IAM User Guide*. For more information about instance profiles,
 * see Using
 * instance profiles in the *IAM User Guide*.
 */
export const addRoleToInstanceProfile: API.OperationMethod<
  AddRoleToInstanceProfileRequest & RegionInput,
  AddRoleToInstanceProfileResponse,
  AddRoleToInstanceProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2784, __c174, 0) as any as S.Schema<AddRoleToInstanceProfileRequest>,
  output: __S(2785, __c174, 1) as any as S.Schema<AddRoleToInstanceProfileResponse>,
  errors: [
    EntityAlreadyExistsException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
    UnmodifiableEntityException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddRoleToInstanceProfile",
  telemetry: TELEMETRY,
  span: "AddRoleToInstanceProfile",
}));

export type AddUserToGroupError =
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Adds the specified user to the specified group.
 */
export const addUserToGroup: API.OperationMethod<
  AddUserToGroupRequest & RegionInput,
  AddUserToGroupResponse,
  AddUserToGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2800, __c175, 0) as any as S.Schema<AddUserToGroupRequest>,
  output: __S(2801, __c175, 1) as any as S.Schema<AddUserToGroupResponse>,
  errors: [LimitExceededException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddUserToGroup",
  telemetry: TELEMETRY,
  span: "AddUserToGroup",
}));

export type AssociateDelegationRequestError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Associates a delegation request with the current identity.
 *
 * If the partner that created the delegation request has specified the owner account during creation,
 * only an identity from that owner account can call the `AssociateDelegationRequest` API for
 * the specified delegation request. Once the `AssociateDelegationRequest` API call is successful,
 * the ARN of the current calling identity will be stored as the
 * `ownerId`
 * of the request.
 *
 * If the partner that created the delegation request has not specified the owner account during creation,
 * any caller from any account can call the `AssociateDelegationRequest` API for
 * the delegation request. Once this API call is successful, the ARN of the current calling identity will be stored as the
 * `ownerId`
 * and the Amazon Web Services account ID of the current calling identity will be stored as the
 * `ownerAccount`
 * of the request.
 *
 * For more details, see
 *
 * Managing Permissions for Delegation Requests.
 */
export const associateDelegationRequest: API.OperationMethod<
  AssociateDelegationRequestRequest & RegionInput,
  AssociateDelegationRequestResponse,
  AssociateDelegationRequestError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2816, __c176, 0) as any as S.Schema<AssociateDelegationRequestRequest>,
  output: __S(2817, __c176, 1) as any as S.Schema<AssociateDelegationRequestResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateDelegationRequest",
  telemetry: TELEMETRY,
  span: "AssociateDelegationRequest",
}));

export type AttachGroupPolicyError =
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | PolicyNotAttachableException
  | ServiceFailureException
  | CommonErrors;
/**
 * Attaches the specified managed policy to the specified IAM group.
 *
 * You use this operation to attach a managed policy to a group. To embed an inline
 * policy in a group, use
 * `PutGroupPolicy`
 * .
 *
 * As a best practice, you can validate your IAM policies.
 * To learn more, see Validating IAM policies
 * in the *IAM User Guide*.
 *
 * For more information about policies, see Managed policies and inline
 * policies in the *IAM User Guide*.
 */
export const attachGroupPolicy: API.OperationMethod<
  AttachGroupPolicyRequest & RegionInput,
  AttachGroupPolicyResponse,
  AttachGroupPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2832, __c177, 0) as any as S.Schema<AttachGroupPolicyRequest>,
  output: __S(2833, __c177, 1) as any as S.Schema<AttachGroupPolicyResponse>,
  errors: [
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    PolicyNotAttachableException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AttachGroupPolicy",
  telemetry: TELEMETRY,
  span: "AttachGroupPolicy",
}));

export type AttachRolePolicyError =
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | PolicyNotAttachableException
  | ServiceFailureException
  | UnmodifiableEntityException
  | CommonErrors;
/**
 * Attaches the specified managed policy to the specified IAM role. When you attach a
 * managed policy to a role, the managed policy becomes part of the role's permission
 * (access) policy.
 *
 * You cannot use a managed policy as the role's trust policy. The role's trust
 * policy is created at the same time as the role, using
 * `CreateRole`
 * . You can update a role's trust policy using
 *
 * `UpdateAssumerolePolicy`
 * .
 *
 * Use this operation to attach a *managed* policy to a role. To embed
 * an inline policy in a role, use
 * `PutRolePolicy`
 * . For more information about policies, see Managed
 * policies and inline policies in the
 * *IAM User Guide*.
 *
 * As a best practice, you can validate your IAM policies.
 * To learn more, see Validating IAM policies
 * in the *IAM User Guide*.
 */
export const attachRolePolicy: API.OperationMethod<
  AttachRolePolicyRequest & RegionInput,
  AttachRolePolicyResponse,
  AttachRolePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2848, __c178, 0) as any as S.Schema<AttachRolePolicyRequest>,
  output: __S(2849, __c178, 1) as any as S.Schema<AttachRolePolicyResponse>,
  errors: [
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    PolicyNotAttachableException,
    ServiceFailureException,
    UnmodifiableEntityException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AttachRolePolicy",
  telemetry: TELEMETRY,
  span: "AttachRolePolicy",
}));

export type AttachUserPolicyError =
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | PolicyNotAttachableException
  | ServiceFailureException
  | CommonErrors;
/**
 * Attaches the specified managed policy to the specified user.
 *
 * You use this operation to attach a *managed* policy to a user. To
 * embed an inline policy in a user, use
 * `PutUserPolicy`
 * .
 *
 * As a best practice, you can validate your IAM policies.
 * To learn more, see Validating IAM policies
 * in the *IAM User Guide*.
 *
 * For more information about policies, see Managed policies and inline
 * policies in the *IAM User Guide*.
 */
export const attachUserPolicy: API.OperationMethod<
  AttachUserPolicyRequest & RegionInput,
  AttachUserPolicyResponse,
  AttachUserPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2864, __c179, 0) as any as S.Schema<AttachUserPolicyRequest>,
  output: __S(2865, __c179, 1) as any as S.Schema<AttachUserPolicyResponse>,
  errors: [
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    PolicyNotAttachableException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AttachUserPolicy",
  telemetry: TELEMETRY,
  span: "AttachUserPolicy",
}));

export type ChangePasswordError =
  | EntityTemporarilyUnmodifiableException
  | InvalidUserTypeException
  | LimitExceededException
  | NoSuchEntityException
  | PasswordPolicyViolationException
  | ServiceFailureException
  | CommonErrors;
/**
 * Changes the password of the IAM user who is calling this operation. This operation
 * can be performed using the CLI, the Amazon Web Services API, or the My
 * Security Credentials page in the Amazon Web Services Management Console. The Amazon Web Services account root user password is
 * not affected by this operation.
 *
 * Use UpdateLoginProfile
 * to use the CLI, the Amazon Web Services API, or the **Users** page in
 * the IAM console to change the password for any IAM user. For more information about
 * modifying passwords, see Managing passwords in the
 * *IAM User Guide*.
 */
export const changePassword: API.OperationMethod<
  ChangePasswordRequest & RegionInput,
  ChangePasswordResponse,
  ChangePasswordError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2880, __c180, 0) as any as S.Schema<ChangePasswordRequest>,
  output: __S(2881, __c180, 1) as any as S.Schema<ChangePasswordResponse>,
  errors: [
    EntityTemporarilyUnmodifiableException,
    InvalidUserTypeException,
    LimitExceededException,
    NoSuchEntityException,
    PasswordPolicyViolationException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ChangePassword",
  telemetry: TELEMETRY,
  span: "ChangePassword",
}));

export type CreateAccessKeyError =
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Creates a new Amazon Web Services secret access key and corresponding Amazon Web Services access key ID for the
 * specified user. The default status for new keys is `Active`.
 *
 * If you do not specify a user name, IAM determines the user name implicitly based on
 * the Amazon Web Services access key ID signing the request. This operation works for access keys under
 * the Amazon Web Services account. Consequently, you can use this operation to manage Amazon Web Services account root
 * user credentials. This is true even if the Amazon Web Services account has no associated users.
 *
 * For information about quotas on the number of keys you can create, see IAM and STS
 * quotas in the *IAM User Guide*.
 *
 * To ensure the security of your Amazon Web Services account, the secret access key is accessible
 * only during key and user creation. You must save the key (for example, in a text
 * file) if you want to be able to access it again. If a secret key is lost, you can
 * delete the access keys for the associated user and then create new keys.
 */
export const createAccessKey: API.OperationMethod<
  CreateAccessKeyRequest & RegionInput,
  CreateAccessKeyResponse,
  CreateAccessKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2896, __c181, 0) as any as S.Schema<CreateAccessKeyRequest>,
  output: __S(2898, __c181, 2) as any as S.Schema<CreateAccessKeyResponse>,
  errors: [LimitExceededException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAccessKey",
  telemetry: TELEMETRY,
  span: "CreateAccessKey",
}));

export type CreateAccountAliasError =
  | ConcurrentModificationException
  | EntityAlreadyExistsException
  | LimitExceededException
  | ServiceFailureException
  | CommonErrors;
/**
 * Creates an alias for your Amazon Web Services account. For information about using an Amazon Web Services account
 * alias, see Creating, deleting, and
 * listing an Amazon Web Services account alias in the Amazon Web Services Sign-In User
 * Guide.
 */
export const createAccountAlias: API.OperationMethod<
  CreateAccountAliasRequest & RegionInput,
  CreateAccountAliasResponse,
  CreateAccountAliasError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2912, __c182, 0) as any as S.Schema<CreateAccountAliasRequest>,
  output: __S(2913, __c182, 1) as any as S.Schema<CreateAccountAliasResponse>,
  errors: [
    ConcurrentModificationException,
    EntityAlreadyExistsException,
    LimitExceededException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAccountAlias",
  telemetry: TELEMETRY,
  span: "CreateAccountAlias",
}));

export type CreateDelegationRequestError =
  | ConcurrentModificationException
  | EntityAlreadyExistsException
  | InvalidInputException
  | LimitExceededException
  | ServiceFailureException
  | CommonErrors;
/**
 * Creates an IAM delegation request for temporary access delegation.
 *
 * This API is not available for general use. In order to use this API, a caller first need to
 * go through an onboarding process described in the
 * partner onboarding documentation.
 */
export const createDelegationRequest: API.OperationMethod<
  CreateDelegationRequestRequest & RegionInput,
  CreateDelegationRequestResponse,
  CreateDelegationRequestError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2928, __c183, 0) as any as S.Schema<CreateDelegationRequestRequest>,
  output: __S(2929, __c183, 1) as any as S.Schema<CreateDelegationRequestResponse>,
  errors: [
    ConcurrentModificationException,
    EntityAlreadyExistsException,
    InvalidInputException,
    LimitExceededException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDelegationRequest",
  telemetry: TELEMETRY,
  span: "CreateDelegationRequest",
}));

export type CreateGroupError =
  | EntityAlreadyExistsException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Creates a new group.
 *
 * For information about the number of groups you can create, see IAM and STS
 * quotas in the *IAM User Guide*.
 */
export const createGroup: API.OperationMethod<
  CreateGroupRequest & RegionInput,
  CreateGroupResponse,
  CreateGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2960, __c185, 0) as any as S.Schema<CreateGroupRequest>,
  output: __S(2961, __c185, 1) as any as S.Schema<CreateGroupResponse>,
  errors: [
    EntityAlreadyExistsException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateGroup",
  telemetry: TELEMETRY,
  span: "CreateGroup",
}));

export type CreateInstanceProfileError =
  | ConcurrentModificationException
  | EntityAlreadyExistsException
  | InvalidInputException
  | LimitExceededException
  | ServiceFailureException
  | CommonErrors;
/**
 * Creates a new instance profile. For information about instance profiles, see Using
 * roles for applications on Amazon EC2 in the
 * *IAM User Guide*, and Instance profiles in the *Amazon EC2 User Guide*.
 *
 * For information about the number of instance profiles you can create, see IAM object
 * quotas in the *IAM User Guide*.
 */
export const createInstanceProfile: API.OperationMethod<
  CreateInstanceProfileRequest & RegionInput,
  CreateInstanceProfileResponse,
  CreateInstanceProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2992, __c187, 0) as any as S.Schema<CreateInstanceProfileRequest>,
  output: __S(2993, __c187, 1) as any as S.Schema<CreateInstanceProfileResponse>,
  errors: [
    ConcurrentModificationException,
    EntityAlreadyExistsException,
    InvalidInputException,
    LimitExceededException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateInstanceProfile",
  telemetry: TELEMETRY,
  span: "CreateInstanceProfile",
}));

export type CreateLoginProfileError =
  | EntityAlreadyExistsException
  | LimitExceededException
  | NoSuchEntityException
  | PasswordPolicyViolationException
  | ServiceFailureException
  | CommonErrors;
/**
 * Creates a password for the specified IAM user. A password allows an IAM user to
 * access Amazon Web Services services through the Amazon Web Services Management Console.
 *
 * You can use the CLI, the Amazon Web Services API, or the **Users**
 * page in the IAM console to create a password for any IAM user. Use ChangePassword to update your own existing password in the **My Security Credentials** page in the Amazon Web Services Management Console.
 *
 * For more information about managing passwords, see Managing passwords in the
 * *IAM User Guide*.
 */
export const createLoginProfile: API.OperationMethod<
  CreateLoginProfileRequest & RegionInput,
  CreateLoginProfileResponse,
  CreateLoginProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3040, __c190, 0) as any as S.Schema<CreateLoginProfileRequest>,
  output: __S(3041, __c190, 1) as any as S.Schema<CreateLoginProfileResponse>,
  errors: [
    EntityAlreadyExistsException,
    LimitExceededException,
    NoSuchEntityException,
    PasswordPolicyViolationException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateLoginProfile",
  telemetry: TELEMETRY,
  span: "CreateLoginProfile",
}));

export type CreateOpenIDConnectProviderError =
  | ConcurrentModificationException
  | EntityAlreadyExistsException
  | InvalidInputException
  | LimitExceededException
  | OpenIdIdpCommunicationErrorException
  | ServiceFailureException
  | CommonErrors;
/**
 * Creates an IAM entity to describe an identity provider (IdP) that supports OpenID Connect (OIDC).
 *
 * The OIDC provider that you create with this operation can be used as a principal in a
 * role's trust policy. Such a policy establishes a trust relationship between Amazon Web Services and
 * the OIDC provider.
 *
 * If you are using an OIDC identity provider from Google, Facebook, or Amazon Cognito, you don't
 * need to create a separate IAM identity provider. These OIDC identity providers are
 * already built-in to Amazon Web Services and are available for your use. Instead, you can move directly
 * to creating new roles using your identity provider. To learn more, see Creating
 * a role for web identity or OpenID connect federation in the IAM
 * User Guide.
 *
 * When you create the IAM OIDC provider, you specify the following:
 *
 * - The URL of the OIDC identity provider (IdP) to trust
 *
 * - A list of client IDs (also known as audiences) that identify the application
 * or applications allowed to authenticate using the OIDC provider
 *
 * - A list of tags that are attached to the specified IAM OIDC provider
 *
 * - A list of thumbprints of one or more server certificates that the IdP
 * uses
 *
 * - A trusted identity propagation context provider that defines how the subject
 * is derived and how keys from the provider's token are mapped into trusted
 * context keys. Specifying a context provider enables trusted identity propagation
 * for the provider. For more information, see ContextProvider.
 *
 * - The ARN of an IAM Identity Center instance to associate with the OIDC
 * provider. If you specify an IAM Identity Center instance, you must also
 * specify a context provider.
 *
 * You get the URL, client IDs, and thumbprints from the OIDC IdP you want to use to
 * access Amazon Web Services.
 *
 * Amazon Web Services secures communication with OIDC identity providers (IdPs) using our library of
 * trusted root certificate authorities (CAs) to verify the JSON Web Key Set (JWKS)
 * endpoint's TLS certificate. If your OIDC IdP relies on a certificate that is not signed
 * by one of these trusted CAs, only then we secure communication using the thumbprints set
 * in the IdP's configuration.
 *
 * The trust for the OIDC provider is derived from the IAM provider that this
 * operation creates. Therefore, it is best to limit access to the CreateOpenIDConnectProvider operation to highly privileged
 * users.
 *
 * To control who can configure trusted identity propagation on an OIDC provider, use the
 * iam:EnableIdentityPropagation, iam:EnableIdentityCenterAssociation, iam:RequestIdentityProviderIssuers, iam:ResourceIdentityProviderIssuers, iam:RequestIdentityCenterInstanceArn, and iam:ResourceIdentityCenterInstanceArn condition keys in IAM
 * policies. The `Request` keys contain the values in the request. The
 * `Resource` keys contain the values stored on the provider.
 */
export const createOpenIDConnectProvider: API.OperationMethod<
  CreateOpenIDConnectProviderRequest & RegionInput,
  CreateOpenIDConnectProviderResponse,
  CreateOpenIDConnectProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3072, __c192, 0) as any as S.Schema<CreateOpenIDConnectProviderRequest>,
  output: __S(3073, __c192, 1) as any as S.Schema<CreateOpenIDConnectProviderResponse>,
  errors: [
    ConcurrentModificationException,
    EntityAlreadyExistsException,
    InvalidInputException,
    LimitExceededException,
    OpenIdIdpCommunicationErrorException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateOpenIDConnectProvider",
  telemetry: TELEMETRY,
  span: "CreateOpenIDConnectProvider",
}));

export type CreatePolicyError =
  | ConcurrentModificationException
  | EntityAlreadyExistsException
  | InvalidInputException
  | LimitExceededException
  | MalformedPolicyDocumentException
  | ServiceFailureException
  | CommonErrors;
/**
 * Creates a new managed policy for your Amazon Web Services account.
 *
 * This operation creates a policy version with a version identifier of `v1`
 * and sets v1 as the policy's default version. For more information about policy versions,
 * see Versioning for managed policies in the
 * *IAM User Guide*.
 *
 * As a best practice, you can validate your IAM policies.
 * To learn more, see Validating IAM policies
 * in the *IAM User Guide*.
 *
 * For more information about managed policies in general, see Managed
 * policies and inline policies in the
 * *IAM User Guide*.
 */
export const createPolicy: API.OperationMethod<
  CreatePolicyRequest & RegionInput,
  CreatePolicyResponse,
  CreatePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3136, __c196, 0) as any as S.Schema<CreatePolicyRequest>,
  output: __S(3137, __c196, 1) as any as S.Schema<CreatePolicyResponse>,
  errors: [
    ConcurrentModificationException,
    EntityAlreadyExistsException,
    InvalidInputException,
    LimitExceededException,
    MalformedPolicyDocumentException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreatePolicy",
  telemetry: TELEMETRY,
  span: "CreatePolicy",
}));

export type CreatePolicyVersionError =
  | InvalidInputException
  | LimitExceededException
  | MalformedPolicyDocumentException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Creates a new version of the specified managed policy. To update a managed policy, you
 * create a new policy version. A managed policy can have up to five versions. If the
 * policy has five versions, you must delete an existing version using DeletePolicyVersion before you create a new version.
 *
 * Optionally, you can set the new version as the policy's default version. The default
 * version is the version that is in effect for the IAM users, groups, and roles to which
 * the policy is attached.
 *
 * For more information about managed policy versions, see Versioning for managed
 * policies in the *IAM User Guide*.
 */
export const createPolicyVersion: API.OperationMethod<
  CreatePolicyVersionRequest & RegionInput,
  CreatePolicyVersionResponse,
  CreatePolicyVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3168, __c198, 0) as any as S.Schema<CreatePolicyVersionRequest>,
  output: __S(3169, __c198, 1) as any as S.Schema<CreatePolicyVersionResponse>,
  errors: [
    InvalidInputException,
    LimitExceededException,
    MalformedPolicyDocumentException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreatePolicyVersion",
  telemetry: TELEMETRY,
  span: "CreatePolicyVersion",
}));

export type CreateRoleError =
  | ConcurrentModificationException
  | EntityAlreadyExistsException
  | InvalidInputException
  | LimitExceededException
  | MalformedPolicyDocumentException
  | ServiceFailureException
  | CommonErrors;
/**
 * Creates a new role for your Amazon Web Services account.
 *
 * For more information about roles, see IAM roles in the
 * *IAM User Guide*. For information about quotas for role names
 * and the number of roles you can create, see IAM and STS quotas in the
 * *IAM User Guide*.
 */
export const createRole: API.OperationMethod<
  CreateRoleRequest & RegionInput,
  CreateRoleResponse,
  CreateRoleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3200, __c200, 0) as any as S.Schema<CreateRoleRequest>,
  output: __S(3201, __c200, 1) as any as S.Schema<CreateRoleResponse>,
  errors: [
    ConcurrentModificationException,
    EntityAlreadyExistsException,
    InvalidInputException,
    LimitExceededException,
    MalformedPolicyDocumentException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateRole",
  telemetry: TELEMETRY,
  span: "CreateRole",
}));

export type CreateSAMLProviderError =
  | ConcurrentModificationException
  | EntityAlreadyExistsException
  | InvalidInputException
  | LimitExceededException
  | ServiceFailureException
  | CommonErrors;
/**
 * Creates an IAM resource that describes an identity provider (IdP) that supports SAML
 * 2.0.
 *
 * The SAML provider resource that you create with this operation can be used as a
 * principal in an IAM role's trust policy. Such a policy can enable federated users who
 * sign in using the SAML IdP to assume the role. You can create an IAM role that
 * supports Web-based single sign-on (SSO) to the Amazon Web Services Management Console or one that supports API access
 * to Amazon Web Services.
 *
 * When you create the SAML provider resource, you upload a SAML metadata document that
 * you get from your IdP. That document includes the issuer's name, expiration information,
 * and keys that can be used to validate the SAML authentication response (assertions) that
 * the IdP sends. You must generate the metadata document using the identity management
 * software that is used as your organization's IdP.
 *
 * This operation requires Signature Version 4.
 *
 * For more information, see Enabling SAML 2.0
 * federated users to access the Amazon Web Services Management Console and About SAML 2.0-based
 * federation in the *IAM User Guide*.
 *
 * To control who can configure trusted identity propagation on a SAML provider, use the
 * iam:EnableIdentityPropagation, iam:EnableIdentityCenterAssociation, iam:RequestIdentityProviderIssuers, iam:ResourceIdentityProviderIssuers, iam:RequestIdentityCenterInstanceArn, and iam:ResourceIdentityCenterInstanceArn condition keys in IAM
 * policies. The `Request` keys contain the values in the request. The
 * `Resource` keys contain the values stored on the provider.
 */
export const createSAMLProvider: API.OperationMethod<
  CreateSAMLProviderRequest & RegionInput,
  CreateSAMLProviderResponse,
  CreateSAMLProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3216, __c201, 0) as any as S.Schema<CreateSAMLProviderRequest>,
  output: __S(3217, __c201, 1) as any as S.Schema<CreateSAMLProviderResponse>,
  errors: [
    ConcurrentModificationException,
    EntityAlreadyExistsException,
    InvalidInputException,
    LimitExceededException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateSAMLProvider",
  telemetry: TELEMETRY,
  span: "CreateSAMLProvider",
}));

export type CreateServiceLinkedRoleError =
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Creates an IAM role that is linked to a specific Amazon Web Services service. The service controls
 * the attached policies and when the role can be deleted. This helps ensure that the
 * service is not broken by an unexpectedly changed or deleted role, which could put your
 * Amazon Web Services resources into an unknown state. Allowing the service to control the role helps
 * improve service stability and proper cleanup when a service and its role are no longer
 * needed. For more information, see Using service-linked
 * roles in the *IAM User Guide*.
 *
 * To attach a policy to this service-linked role, you must make the request using the
 * Amazon Web Services service that depends on this role.
 */
export const createServiceLinkedRole: API.OperationMethod<
  CreateServiceLinkedRoleRequest & RegionInput,
  CreateServiceLinkedRoleResponse,
  CreateServiceLinkedRoleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3232, __c202, 0) as any as S.Schema<CreateServiceLinkedRoleRequest>,
  output: __S(3233, __c202, 1) as any as S.Schema<CreateServiceLinkedRoleResponse>,
  errors: [
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateServiceLinkedRole",
  telemetry: TELEMETRY,
  span: "CreateServiceLinkedRole",
}));

export type CreateServiceSpecificCredentialError =
  | LimitExceededException
  | NoSuchEntityException
  | ServiceNotSupportedException
  | CommonErrors;
/**
 * Generates a set of credentials consisting of a user name and password that can be used
 * to access the service specified in the request. These credentials are generated by
 * IAM, and can be used only for the specified service.
 *
 * You can have a maximum of two sets of service-specific credentials for each supported
 * service per user.
 *
 * You can reset the password to a new service-generated value by calling ResetServiceSpecificCredential.
 *
 * For more information about using service-specific credentials to authenticate to an
 * Amazon Web Services service, refer to the following docs:
 *
 * - For service-specific credentials with CodeCommit, refer to IAM credentials for CodeCommit: Git credentials, SSH keys, and Amazon Web Services access
 * keys in the *IAM User Guide*.
 *
 * - For service-specific credentials with Amazon Keyspaces (for Apache Cassandra), refer to Use IAM with
 * Amazon Keyspaces (for Apache Cassandra) in the
 * *IAM User Guide*.
 *
 * - For services that support long-term API keys, refer to API
 * keys for Amazon Web Services services in the
 * *IAM User Guide*.
 */
export const createServiceSpecificCredential: API.OperationMethod<
  CreateServiceSpecificCredentialRequest & RegionInput,
  CreateServiceSpecificCredentialResponse,
  CreateServiceSpecificCredentialError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3248, __c203, 0) as any as S.Schema<CreateServiceSpecificCredentialRequest>,
  output: __S(3249, __c203, 1) as any as S.Schema<CreateServiceSpecificCredentialResponse>,
  errors: [LimitExceededException, NoSuchEntityException, ServiceNotSupportedException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateServiceSpecificCredential",
  telemetry: TELEMETRY,
  span: "CreateServiceSpecificCredential",
}));

export type CreateUserError =
  | ConcurrentModificationException
  | EntityAlreadyExistsException
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Creates a new IAM user for your Amazon Web Services account.
 *
 * For information about quotas for the number of IAM users you can create, see IAM and STS
 * quotas in the *IAM User Guide*.
 */
export const createUser: API.OperationMethod<
  CreateUserRequest & RegionInput,
  CreateUserResponse,
  CreateUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3280, __c205, 0) as any as S.Schema<CreateUserRequest>,
  output: __S(3281, __c205, 1) as any as S.Schema<CreateUserResponse>,
  errors: [
    ConcurrentModificationException,
    EntityAlreadyExistsException,
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateUser",
  telemetry: TELEMETRY,
  span: "CreateUser",
}));

export type CreateVirtualMFADeviceError =
  | ConcurrentModificationException
  | EntityAlreadyExistsException
  | InvalidInputException
  | LimitExceededException
  | ServiceFailureException
  | CommonErrors;
/**
 * Creates a new virtual MFA device for the Amazon Web Services account. After creating the virtual
 * MFA, use EnableMFADevice to
 * attach the MFA device to an IAM user. For more information about creating and working
 * with virtual MFA devices, see Using a virtual MFA device in the
 * *IAM User Guide*.
 *
 * For information about the maximum number of MFA devices you can create, see IAM and STS
 * quotas in the *IAM User Guide*.
 *
 * The seed information contained in the QR code and the Base32 string should be
 * treated like any other secret access information. In other words, protect the seed
 * information as you would your Amazon Web Services access keys or your passwords. After you
 * provision your virtual device, you should ensure that the information is destroyed
 * following secure procedures.
 */
export const createVirtualMFADevice: API.OperationMethod<
  CreateVirtualMFADeviceRequest & RegionInput,
  CreateVirtualMFADeviceResponse,
  CreateVirtualMFADeviceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3312, __c207, 0) as any as S.Schema<CreateVirtualMFADeviceRequest>,
  output: __S(3313, __c207, 1) as any as S.Schema<CreateVirtualMFADeviceResponse>,
  errors: [
    ConcurrentModificationException,
    EntityAlreadyExistsException,
    InvalidInputException,
    LimitExceededException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateVirtualMFADevice",
  telemetry: TELEMETRY,
  span: "CreateVirtualMFADevice",
}));

export type CreateWorkloadIdentityProviderError =
  | ConcurrentModificationException
  | EntityAlreadyExistsException
  | InvalidInputException
  | LimitExceededException
  | ServiceFailureException
  | CommonErrors;
/**
 * Creates a workload identity provider in your account or in your organization,
 * according to `ResourceScope`. A provider is the issuer and the trust boundary
 * for every workload identifier minted under it.
 *
 * The provider's name must be unique within the collection it is created in. A name
 * conflict returns `EntityAlreadyExistsException`.
 *
 * IAM creates one JSON Web Token (JWT) outbound signer for each supported signing
 * algorithm along with the provider.
 */
export const createWorkloadIdentityProvider: API.OperationMethod<
  CreateWorkloadIdentityProviderRequest & RegionInput,
  CreateWorkloadIdentityProviderResponse,
  CreateWorkloadIdentityProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3344, __c209, 0) as any as S.Schema<CreateWorkloadIdentityProviderRequest>,
  output: __S(3345, __c209, 1) as any as S.Schema<CreateWorkloadIdentityProviderResponse>,
  errors: [
    ConcurrentModificationException,
    EntityAlreadyExistsException,
    InvalidInputException,
    LimitExceededException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateWorkloadIdentityProvider",
  telemetry: TELEMETRY,
  span: "CreateWorkloadIdentityProvider",
}));

export type CreateWorkloadIdentityProviderOutboundSignerError =
  | ConcurrentModificationException
  | EntityAlreadyExistsException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Attaches an Amazon Web Services Private CA certificate authority to a workload identity provider as
 * an X.509 outbound signer, in a slot that is empty. An outbound signer is the signing
 * authority a provider uses to issue credentials of one format. It belongs to its provider
 * and has no ARN of its own. IAM groups X.509 signers into slots by key
 * algorithm.
 *
 * For an organization-scoped provider, only the organization's management account or a
 * delegated administrator can call this operation.
 *
 * The new signer starts in `IN_TRANSITION` and begins signing after
 * `SigningDelayInHours`. Until then, the provider issues no X.509 credentials
 * from it. To see the new signer and its `StartSigningTime`, call GetWorkloadIdentityProvider or ListWorkloadIdentityProviderOutboundSigners.
 *
 * If the slot for the certificate authority's key algorithm already holds any signer,
 * the request fails with `EntityAlreadyExistsException`. That includes a signer
 * that is disabled, `VALIDATING` or `INACTIVE`. To replace the
 * authority in a slot, use UpdateWorkloadIdentityProviderOutboundSigner. To free the slot, use DeleteWorkloadIdentityProviderOutboundSigner.
 *
 * The certificate authority must meet all of the following requirements, and a
 * certificate authority that fails any of them returns
 * `InvalidInputException`:
 *
 * - It is in the US East (N. Virginia) Amazon Web Services Region,
 * `us-east-1`.
 *
 * - Its status is `ACTIVE`.
 *
 * - Its type is `ROOT` or `SUBORDINATE`. A subordinate
 * certificate authority must chain up to a root certificate authority, which is
 * the certificate IAM publishes as the trust anchor.
 *
 * - Its key algorithm is one of `EC_prime256v1`,
 * `EC_secp384r1`, `EC_secp521r1`, `RSA_2048`,
 * `RSA_3072` or `RSA_4096`. ML-DSA and SM2 keys are not
 * supported.
 *
 * - It is a service-affiliated certificate authority created for use with IAM
 * Workload Identity, with a `UsageMode` of
 * `SERVICE_AFFILIATED` and a service affiliation code of
 * `IAM_WORKLOAD_IDENTITY`.
 *
 * IAM chooses the signature algorithm from the certificate authority's key algorithm
 * rather than from the certificate authority's configured signing algorithm:
 *
 * - `EC_prime256v1` signs with `ECDSA_SHA_256`.
 *
 * - `EC_secp384r1` signs with `ECDSA_SHA_384`.
 *
 * - `EC_secp521r1` signs with `ECDSA_SHA_512`.
 *
 * - `RSA_2048` signs with
 * `RSASSA_PKCS1_V1_5_SHA_256`.
 *
 * - `RSA_3072` and `RSA_4096` sign with
 * `RSASSA_PKCS1_V1_5_SHA_384`.
 *
 * IAM calls Amazon Web Services Private CA with your credentials, so you need the
 * `acm-pca` permissions on the certificate authority. If the certificate
 * authority is in another account, that certificate authority's resource policy must
 * grant them too.
 */
export const createWorkloadIdentityProviderOutboundSigner: API.OperationMethod<
  CreateWorkloadIdentityProviderOutboundSignerRequest & RegionInput,
  CreateWorkloadIdentityProviderOutboundSignerResponse,
  CreateWorkloadIdentityProviderOutboundSignerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(
    3408,
    __c213,
    0,
  ) as any as S.Schema<CreateWorkloadIdentityProviderOutboundSignerRequest>,
  output: __S(
    3409,
    __c213,
    1,
  ) as any as S.Schema<CreateWorkloadIdentityProviderOutboundSignerResponse>,
  errors: [
    ConcurrentModificationException,
    EntityAlreadyExistsException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateWorkloadIdentityProviderOutboundSigner",
  telemetry: TELEMETRY,
  span: "CreateWorkloadIdentityProviderOutboundSigner",
}));

export type CreateWorkloadIdentityTemplateError =
  | ConcurrentModificationException
  | EntityAlreadyExistsException
  | InvalidInputException
  | LimitExceededException
  | MalformedPolicyDocumentException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Creates a workload identity template under a workload identity provider.
 *
 * The operation accepts two mutually exclusive modes, and the member you supply decides
 * which one you are in. `TemplateDefinition` puts the request in template
 * definition mode, and `PathPattern` puts it in direct authoring mode.
 *
 * Use template definition mode when a service-owned definition already covers the
 * workload you are onboarding. IAM then renders the pattern and the attestation policy
 * for you, so there is less to get wrong. Use direct authoring mode when no definition
 * covers your case, or when you need a pattern or an attestation policy that the available
 * definitions do not offer.
 *
 * - **Template definition mode** - You name a
 * service-owned definition through `TemplateDefinition` and supply only
 * the values that definition leaves open. WorkloadIdentityTemplateDefinitionType carries which values a given
 * definition leaves open and the name it gives each one. IAM renders
 * `PathPattern` and `AttestationPolicy` from the definition,
 * so you author neither. In this mode, `Tags` is the only other request
 * parameter you can supply.
 *
 * - **Direct authoring mode** - You must
 * supply `Name`, `WorkloadIdentityProviderArn` and
 * `PathPattern` yourself, and you can supply `Description`,
 * `PathPrefix`, `AttestationPolicy` and
 * `Tags`.
 *
 * Because the two modes make different members mandatory, no member of this request is
 * unconditionally required, and every parameter below therefore reads Required:
 * No. The per-mode rules are what govern. `TemplateDefinition` is
 * required in template definition mode and forbidden in direct authoring mode.
 * `Name`, `WorkloadIdentityProviderArn` and `PathPattern`
 * are required in direct authoring mode and forbidden in template definition mode, where
 * IAM renders all three from the definition.
 *
 * `AttestationPolicy` is optional on this operation. A policy supplied here
 * is equivalent to one supplied later by PutWorkloadIdentityTemplateAttestationPolicy, and a template created
 * without one admits nothing until a policy is set.
 */
export const createWorkloadIdentityTemplate: API.OperationMethod<
  CreateWorkloadIdentityTemplateRequest & RegionInput,
  CreateWorkloadIdentityTemplateResponse,
  CreateWorkloadIdentityTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3444, __c215, 4) as any as S.Schema<CreateWorkloadIdentityTemplateRequest>,
  output: __S(3445, __c215, 5) as any as S.Schema<CreateWorkloadIdentityTemplateResponse>,
  errors: [
    ConcurrentModificationException,
    EntityAlreadyExistsException,
    InvalidInputException,
    LimitExceededException,
    MalformedPolicyDocumentException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateWorkloadIdentityTemplate",
  telemetry: TELEMETRY,
  span: "CreateWorkloadIdentityTemplate",
}));

export type DeactivateMFADeviceError =
  | ConcurrentModificationException
  | EntityTemporarilyUnmodifiableException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deactivates the specified MFA device and removes it from association with the user
 * name for which it was originally enabled.
 *
 * For more information about creating and working with virtual MFA devices, see Enabling a virtual
 * multi-factor authentication (MFA) device in the
 * *IAM User Guide*.
 */
export const deactivateMFADevice: API.OperationMethod<
  DeactivateMFADeviceRequest & RegionInput,
  DeactivateMFADeviceResponse,
  DeactivateMFADeviceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3456, __c216, 0) as any as S.Schema<DeactivateMFADeviceRequest>,
  output: __S(3457, __c216, 1) as any as S.Schema<DeactivateMFADeviceResponse>,
  errors: [
    ConcurrentModificationException,
    EntityTemporarilyUnmodifiableException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeactivateMFADevice",
  telemetry: TELEMETRY,
  span: "DeactivateMFADevice",
}));

export type DeleteAccessKeyError =
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes the access key pair associated with the specified IAM user.
 *
 * If you do not specify a user name, IAM determines the user name implicitly based on
 * the Amazon Web Services access key ID signing the request. This operation works for access keys under
 * the Amazon Web Services account. Consequently, you can use this operation to manage Amazon Web Services account root
 * user credentials even if the Amazon Web Services account has no associated users.
 */
export const deleteAccessKey: API.OperationMethod<
  DeleteAccessKeyRequest & RegionInput,
  DeleteAccessKeyResponse,
  DeleteAccessKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3472, __c217, 0) as any as S.Schema<DeleteAccessKeyRequest>,
  output: __S(3473, __c217, 1) as any as S.Schema<DeleteAccessKeyResponse>,
  errors: [LimitExceededException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAccessKey",
  telemetry: TELEMETRY,
  span: "DeleteAccessKey",
}));

export type DeleteAccountAliasError =
  | ConcurrentModificationException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes the specified Amazon Web Services account alias. For information about using an Amazon Web Services
 * account alias, see Creating, deleting, and
 * listing an Amazon Web Services account alias in the Amazon Web Services Sign-In User
 * Guide.
 */
export const deleteAccountAlias: API.OperationMethod<
  DeleteAccountAliasRequest & RegionInput,
  DeleteAccountAliasResponse,
  DeleteAccountAliasError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3488, __c218, 0) as any as S.Schema<DeleteAccountAliasRequest>,
  output: __S(3489, __c218, 1) as any as S.Schema<DeleteAccountAliasResponse>,
  errors: [
    ConcurrentModificationException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAccountAlias",
  telemetry: TELEMETRY,
  span: "DeleteAccountAlias",
}));

export type DeleteAccountPasswordPolicyError =
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes the password policy for the Amazon Web Services account. There are no parameters.
 */
export const deleteAccountPasswordPolicy: API.OperationMethod<
  DeleteAccountPasswordPolicyRequest & RegionInput,
  DeleteAccountPasswordPolicyResponse,
  DeleteAccountPasswordPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3504, __c219, 0) as any as S.Schema<DeleteAccountPasswordPolicyRequest>,
  output: __S(3505, __c219, 1) as any as S.Schema<DeleteAccountPasswordPolicyResponse>,
  errors: [LimitExceededException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAccountPasswordPolicy",
  telemetry: TELEMETRY,
  span: "DeleteAccountPasswordPolicy",
}));

export type DeleteGroupError =
  | DeleteConflictException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes the specified IAM group. The group must not contain any users or have any
 * attached policies.
 */
export const deleteGroup: API.OperationMethod<
  DeleteGroupRequest & RegionInput,
  DeleteGroupResponse,
  DeleteGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3520, __c220, 0) as any as S.Schema<DeleteGroupRequest>,
  output: __S(3521, __c220, 1) as any as S.Schema<DeleteGroupResponse>,
  errors: [
    DeleteConflictException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteGroup",
  telemetry: TELEMETRY,
  span: "DeleteGroup",
}));

export type DeleteGroupPolicyError =
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes the specified inline policy that is embedded in the specified IAM
 * group.
 *
 * A group can also have managed policies attached to it. To detach a managed policy from
 * a group, use DetachGroupPolicy.
 * For more information about policies, refer to Managed policies and inline
 * policies in the *IAM User Guide*.
 */
export const deleteGroupPolicy: API.OperationMethod<
  DeleteGroupPolicyRequest & RegionInput,
  DeleteGroupPolicyResponse,
  DeleteGroupPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3536, __c221, 0) as any as S.Schema<DeleteGroupPolicyRequest>,
  output: __S(3537, __c221, 1) as any as S.Schema<DeleteGroupPolicyResponse>,
  errors: [LimitExceededException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteGroupPolicy",
  telemetry: TELEMETRY,
  span: "DeleteGroupPolicy",
}));

export type DeleteInstanceProfileError =
  | DeleteConflictException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes the specified instance profile. The instance profile must not have an
 * associated role.
 *
 * Make sure that you do not have any Amazon EC2 instances running with the instance
 * profile you are about to delete. Deleting a role or instance profile that is
 * associated with a running instance will break any applications running on the
 * instance.
 *
 * For more information about instance profiles, see Using
 * instance profiles in the *IAM User Guide*.
 */
export const deleteInstanceProfile: API.OperationMethod<
  DeleteInstanceProfileRequest & RegionInput,
  DeleteInstanceProfileResponse,
  DeleteInstanceProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3552, __c222, 0) as any as S.Schema<DeleteInstanceProfileRequest>,
  output: __S(3553, __c222, 1) as any as S.Schema<DeleteInstanceProfileResponse>,
  errors: [
    DeleteConflictException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteInstanceProfile",
  telemetry: TELEMETRY,
  span: "DeleteInstanceProfile",
}));

export type DeleteLoginProfileError =
  | EntityTemporarilyUnmodifiableException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes the password for the specified IAM user or root user, For more information, see
 * Managing
 * passwords for IAM users.
 *
 * You can use the CLI, the Amazon Web Services API, or the **Users**
 * page in the IAM console to delete a password for any IAM user. You can use ChangePassword to update, but not delete, your own password in the
 * **My Security Credentials** page in the
 * Amazon Web Services Management Console.
 *
 * Deleting a user's password does not prevent a user from accessing Amazon Web Services through
 * the command line interface or the API. To prevent all user access, you must also
 * either make any access keys inactive or delete them. For more information about
 * making keys inactive or deleting them, see UpdateAccessKey
 * and DeleteAccessKey.
 */
export const deleteLoginProfile: API.OperationMethod<
  DeleteLoginProfileRequest & RegionInput,
  DeleteLoginProfileResponse,
  DeleteLoginProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3568, __c223, 0) as any as S.Schema<DeleteLoginProfileRequest>,
  output: __S(3569, __c223, 1) as any as S.Schema<DeleteLoginProfileResponse>,
  errors: [
    EntityTemporarilyUnmodifiableException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteLoginProfile",
  telemetry: TELEMETRY,
  span: "DeleteLoginProfile",
}));

export type DeleteOpenIDConnectProviderError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes an OpenID Connect identity provider (IdP) resource object in IAM. Deleting the
 * provider also deletes its trusted identity propagation context provider and removes any
 * IAM Identity Center instance association.
 *
 * Deleting an IAM OIDC provider resource does not update any roles that reference the
 * provider as a principal in their trust policies. Any attempt to assume a role that
 * references a deleted provider fails.
 */
export const deleteOpenIDConnectProvider: API.OperationMethod<
  DeleteOpenIDConnectProviderRequest & RegionInput,
  DeleteOpenIDConnectProviderResponse,
  DeleteOpenIDConnectProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3584, __c224, 0) as any as S.Schema<DeleteOpenIDConnectProviderRequest>,
  output: __S(3585, __c224, 1) as any as S.Schema<DeleteOpenIDConnectProviderResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteOpenIDConnectProvider",
  telemetry: TELEMETRY,
  span: "DeleteOpenIDConnectProvider",
}));

export type DeletePolicyError =
  | DeleteConflictException
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes the specified managed policy.
 *
 * Before you can delete a managed policy, you must first detach the policy from all
 * users, groups, and roles that it is attached to. In addition, you must delete all the
 * policy's versions. The following steps describe the process for deleting a managed
 * policy:
 *
 * - Detach the policy from all users, groups, and roles that the policy is
 * attached to, using DetachUserPolicy, DetachGroupPolicy, or DetachRolePolicy. To list all the users, groups, and roles that a
 * policy is attached to, use ListEntitiesForPolicy.
 *
 * - Delete all versions of the policy using DeletePolicyVersion. To list the policy's versions, use ListPolicyVersions. You cannot use DeletePolicyVersion to delete the version that is marked as the
 * default version. You delete the policy's default version in the next step of the
 * process.
 *
 * - Delete the policy (this automatically deletes the policy's default version)
 * using this operation.
 *
 * For information about managed policies, see Managed policies and inline
 * policies in the *IAM User Guide*.
 */
export const deletePolicy: API.OperationMethod<
  DeletePolicyRequest & RegionInput,
  DeletePolicyResponse,
  DeletePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3600, __c225, 0) as any as S.Schema<DeletePolicyRequest>,
  output: __S(3601, __c225, 1) as any as S.Schema<DeletePolicyResponse>,
  errors: [
    DeleteConflictException,
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeletePolicy",
  telemetry: TELEMETRY,
  span: "DeletePolicy",
}));

export type DeletePolicyVersionError =
  | DeleteConflictException
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes the specified version from the specified managed policy.
 *
 * You cannot delete the default version from a policy using this operation. To delete
 * the default version from a policy, use DeletePolicy. To find
 * out which version of a policy is marked as the default version, use ListPolicyVersions.
 *
 * For information about versions for managed policies, see Versioning for managed
 * policies in the *IAM User Guide*.
 */
export const deletePolicyVersion: API.OperationMethod<
  DeletePolicyVersionRequest & RegionInput,
  DeletePolicyVersionResponse,
  DeletePolicyVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3616, __c226, 0) as any as S.Schema<DeletePolicyVersionRequest>,
  output: __S(3617, __c226, 1) as any as S.Schema<DeletePolicyVersionResponse>,
  errors: [
    DeleteConflictException,
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeletePolicyVersion",
  telemetry: TELEMETRY,
  span: "DeletePolicyVersion",
}));

export type DeleteRoleError =
  | ConcurrentModificationException
  | DeleteConflictException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | UnmodifiableEntityException
  | CommonErrors;
/**
 * Deletes the specified role. Unlike the Amazon Web Services Management Console, when you delete a role
 * programmatically, you must delete the items attached to the role manually, or the
 * deletion fails. For more information, see Deleting an IAM role. Before attempting to delete a role, remove the
 * following attached items:
 *
 * - Inline policies (DeleteRolePolicy)
 *
 * - Attached managed policies (DetachRolePolicy)
 *
 * - Instance profile (RemoveRoleFromInstanceProfile)
 *
 * - Optional - Delete instance profile after detaching from role for
 * resource clean up (DeleteInstanceProfile)
 *
 * Make sure that you do not have any Amazon EC2 instances running with the role you are
 * about to delete. Deleting a role or instance profile that is associated with a
 * running instance will break any applications running on the instance.
 */
export const deleteRole: API.OperationMethod<
  DeleteRoleRequest & RegionInput,
  DeleteRoleResponse,
  DeleteRoleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3632, __c227, 0) as any as S.Schema<DeleteRoleRequest>,
  output: __S(3633, __c227, 1) as any as S.Schema<DeleteRoleResponse>,
  errors: [
    ConcurrentModificationException,
    DeleteConflictException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
    UnmodifiableEntityException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteRole",
  telemetry: TELEMETRY,
  span: "DeleteRole",
}));

export type DeleteRolePermissionsBoundaryError =
  | NoSuchEntityException
  | ServiceFailureException
  | UnmodifiableEntityException
  | CommonErrors;
/**
 * Deletes the permissions boundary for the specified IAM role.
 *
 * You cannot set the boundary for a service-linked role.
 *
 * Deleting the permissions boundary for a role might increase its permissions. For
 * example, it might allow anyone who assumes the role to perform all the actions
 * granted in its permissions policies.
 */
export const deleteRolePermissionsBoundary: API.OperationMethod<
  DeleteRolePermissionsBoundaryRequest & RegionInput,
  DeleteRolePermissionsBoundaryResponse,
  DeleteRolePermissionsBoundaryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3648, __c228, 0) as any as S.Schema<DeleteRolePermissionsBoundaryRequest>,
  output: __S(3649, __c228, 1) as any as S.Schema<DeleteRolePermissionsBoundaryResponse>,
  errors: [NoSuchEntityException, ServiceFailureException, UnmodifiableEntityException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteRolePermissionsBoundary",
  telemetry: TELEMETRY,
  span: "DeleteRolePermissionsBoundary",
}));

export type DeleteRolePolicyError =
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | UnmodifiableEntityException
  | CommonErrors;
/**
 * Deletes the specified inline policy that is embedded in the specified IAM
 * role.
 *
 * A role can also have managed policies attached to it. To detach a managed policy from
 * a role, use DetachRolePolicy.
 * For more information about policies, refer to Managed policies and inline
 * policies in the *IAM User Guide*.
 */
export const deleteRolePolicy: API.OperationMethod<
  DeleteRolePolicyRequest & RegionInput,
  DeleteRolePolicyResponse,
  DeleteRolePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3664, __c229, 0) as any as S.Schema<DeleteRolePolicyRequest>,
  output: __S(3665, __c229, 1) as any as S.Schema<DeleteRolePolicyResponse>,
  errors: [
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
    UnmodifiableEntityException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteRolePolicy",
  telemetry: TELEMETRY,
  span: "DeleteRolePolicy",
}));

export type DeleteSAMLProviderError =
  | ConcurrentModificationException
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes a SAML provider resource in IAM.
 *
 * Deleting the provider resource from IAM does not update any roles that reference the
 * SAML provider resource's ARN as a principal in their trust policies. Any attempt to
 * assume a role that references a non-existent provider resource ARN fails.
 *
 * This operation requires Signature Version 4.
 */
export const deleteSAMLProvider: API.OperationMethod<
  DeleteSAMLProviderRequest & RegionInput,
  DeleteSAMLProviderResponse,
  DeleteSAMLProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3680, __c230, 0) as any as S.Schema<DeleteSAMLProviderRequest>,
  output: __S(3681, __c230, 1) as any as S.Schema<DeleteSAMLProviderResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteSAMLProvider",
  telemetry: TELEMETRY,
  span: "DeleteSAMLProvider",
}));

export type DeleteServerCertificateError =
  | DeleteConflictException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes the specified server certificate.
 *
 * For more information about working with server certificates, see Working
 * with server certificates in the *IAM User Guide*. This
 * topic also includes a list of Amazon Web Services services that can use the server certificates that
 * you manage with IAM.
 *
 * If you are using a server certificate with Elastic Load Balancing, deleting the
 * certificate could have implications for your application. If Elastic Load Balancing
 * doesn't detect the deletion of bound certificates, it may continue to use the
 * certificates. This could cause Elastic Load Balancing to stop accepting traffic. We
 * recommend that you remove the reference to the certificate from Elastic Load
 * Balancing before using this command to delete the certificate. For more information,
 * see DeleteLoadBalancerListeners in the Elastic Load Balancing API
 * Reference.
 */
export const deleteServerCertificate: API.OperationMethod<
  DeleteServerCertificateRequest & RegionInput,
  DeleteServerCertificateResponse,
  DeleteServerCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3696, __c231, 0) as any as S.Schema<DeleteServerCertificateRequest>,
  output: __S(3697, __c231, 1) as any as S.Schema<DeleteServerCertificateResponse>,
  errors: [
    DeleteConflictException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteServerCertificate",
  telemetry: TELEMETRY,
  span: "DeleteServerCertificate",
}));

export type DeleteServiceLinkedRoleError =
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Submits a service-linked role deletion request and returns a
 * `DeletionTaskId`, which you can use to check the status of the deletion.
 * Before you call this operation, confirm that the role has no active sessions and that
 * any resources used by the role in the linked service are deleted. If you call this
 * operation more than once for the same service-linked role and an earlier deletion task
 * is not complete, then the `DeletionTaskId` of the earlier request is
 * returned.
 *
 * If you submit a deletion request for a service-linked role whose linked service is
 * still accessing a resource, then the deletion task fails. If it fails, the GetServiceLinkedRoleDeletionStatus operation returns the reason for the
 * failure, usually including the resources that must be deleted. To delete the
 * service-linked role, you must first remove those resources from the linked service and
 * then submit the deletion request again. Resources are specific to the service that is
 * linked to the role. For more information about removing resources from a service, see
 * the Amazon Web Services documentation for your
 * service.
 *
 * For more information about service-linked roles, see Roles terms and concepts: Amazon Web Services service-linked role in the
 * *IAM User Guide*.
 */
export const deleteServiceLinkedRole: API.OperationMethod<
  DeleteServiceLinkedRoleRequest & RegionInput,
  DeleteServiceLinkedRoleResponse,
  DeleteServiceLinkedRoleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3712, __c232, 0) as any as S.Schema<DeleteServiceLinkedRoleRequest>,
  output: __S(3713, __c232, 1) as any as S.Schema<DeleteServiceLinkedRoleResponse>,
  errors: [LimitExceededException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteServiceLinkedRole",
  telemetry: TELEMETRY,
  span: "DeleteServiceLinkedRole",
}));

export type DeleteServiceSpecificCredentialError = NoSuchEntityException | CommonErrors;
/**
 * Deletes the specified service-specific credential.
 */
export const deleteServiceSpecificCredential: API.OperationMethod<
  DeleteServiceSpecificCredentialRequest & RegionInput,
  DeleteServiceSpecificCredentialResponse,
  DeleteServiceSpecificCredentialError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3728, __c233, 0) as any as S.Schema<DeleteServiceSpecificCredentialRequest>,
  output: __S(3729, __c233, 1) as any as S.Schema<DeleteServiceSpecificCredentialResponse>,
  errors: [NoSuchEntityException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteServiceSpecificCredential",
  telemetry: TELEMETRY,
  span: "DeleteServiceSpecificCredential",
}));

export type DeleteSigningCertificateError =
  | ConcurrentModificationException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes a signing certificate associated with the specified IAM user.
 *
 * If you do not specify a user name, IAM determines the user name implicitly based on
 * the Amazon Web Services access key ID signing the request. This operation works for access keys under
 * the Amazon Web Services account. Consequently, you can use this operation to manage Amazon Web Services account root
 * user credentials even if the Amazon Web Services account has no associated IAM users.
 */
export const deleteSigningCertificate: API.OperationMethod<
  DeleteSigningCertificateRequest & RegionInput,
  DeleteSigningCertificateResponse,
  DeleteSigningCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3744, __c234, 0) as any as S.Schema<DeleteSigningCertificateRequest>,
  output: __S(3745, __c234, 1) as any as S.Schema<DeleteSigningCertificateResponse>,
  errors: [
    ConcurrentModificationException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteSigningCertificate",
  telemetry: TELEMETRY,
  span: "DeleteSigningCertificate",
}));

export type DeleteSSHPublicKeyError = NoSuchEntityException | CommonErrors;
/**
 * Deletes the specified SSH public key.
 *
 * The SSH public key deleted by this operation is used only for authenticating the
 * associated IAM user to an CodeCommit repository. For more information about using SSH keys
 * to authenticate to an CodeCommit repository, see Set up CodeCommit for
 * SSH connections in the *CodeCommit User Guide*.
 */
export const deleteSSHPublicKey: API.OperationMethod<
  DeleteSSHPublicKeyRequest & RegionInput,
  DeleteSSHPublicKeyResponse,
  DeleteSSHPublicKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3760, __c235, 0) as any as S.Schema<DeleteSSHPublicKeyRequest>,
  output: __S(3761, __c235, 1) as any as S.Schema<DeleteSSHPublicKeyResponse>,
  errors: [NoSuchEntityException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteSSHPublicKey",
  telemetry: TELEMETRY,
  span: "DeleteSSHPublicKey",
}));

export type DeleteUserError =
  | ConcurrentModificationException
  | DeleteConflictException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes the specified IAM user. Unlike the Amazon Web Services Management Console, when you delete a user
 * programmatically, you must delete the items attached to the user manually, or the
 * deletion fails. For more information, see Deleting an IAM
 * user. Before attempting to delete a user, remove the following items:
 *
 * - Password (DeleteLoginProfile)
 *
 * - Access keys (DeleteAccessKey)
 *
 * - Signing certificate (DeleteSigningCertificate)
 *
 * - SSH public key (DeleteSSHPublicKey)
 *
 * - Git credentials (DeleteServiceSpecificCredential)
 *
 * - Multi-factor authentication (MFA) device (DeactivateMFADevice, DeleteVirtualMFADevice)
 *
 * - Inline policies (DeleteUserPolicy)
 *
 * - Attached managed policies (DetachUserPolicy)
 *
 * - Group memberships (RemoveUserFromGroup)
 */
export const deleteUser: API.OperationMethod<
  DeleteUserRequest & RegionInput,
  DeleteUserResponse,
  DeleteUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3776, __c236, 0) as any as S.Schema<DeleteUserRequest>,
  output: __S(3777, __c236, 1) as any as S.Schema<DeleteUserResponse>,
  errors: [
    ConcurrentModificationException,
    DeleteConflictException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteUser",
  telemetry: TELEMETRY,
  span: "DeleteUser",
}));

export type DeleteUserPermissionsBoundaryError =
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes the permissions boundary for the specified IAM user.
 *
 * Deleting the permissions boundary for a user might increase its permissions by
 * allowing the user to perform all the actions granted in its permissions policies.
 */
export const deleteUserPermissionsBoundary: API.OperationMethod<
  DeleteUserPermissionsBoundaryRequest & RegionInput,
  DeleteUserPermissionsBoundaryResponse,
  DeleteUserPermissionsBoundaryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3792, __c237, 0) as any as S.Schema<DeleteUserPermissionsBoundaryRequest>,
  output: __S(3793, __c237, 1) as any as S.Schema<DeleteUserPermissionsBoundaryResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteUserPermissionsBoundary",
  telemetry: TELEMETRY,
  span: "DeleteUserPermissionsBoundary",
}));

export type DeleteUserPolicyError =
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes the specified inline policy that is embedded in the specified IAM
 * user.
 *
 * A user can also have managed policies attached to it. To detach a managed policy from
 * a user, use DetachUserPolicy.
 * For more information about policies, refer to Managed policies and inline
 * policies in the *IAM User Guide*.
 */
export const deleteUserPolicy: API.OperationMethod<
  DeleteUserPolicyRequest & RegionInput,
  DeleteUserPolicyResponse,
  DeleteUserPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3808, __c238, 0) as any as S.Schema<DeleteUserPolicyRequest>,
  output: __S(3809, __c238, 1) as any as S.Schema<DeleteUserPolicyResponse>,
  errors: [LimitExceededException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteUserPolicy",
  telemetry: TELEMETRY,
  span: "DeleteUserPolicy",
}));

export type DeleteVirtualMFADeviceError =
  | ConcurrentModificationException
  | DeleteConflictException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes a virtual MFA device.
 *
 * You must deactivate a user's virtual MFA device before you can delete it. For
 * information about deactivating MFA devices, see DeactivateMFADevice.
 */
export const deleteVirtualMFADevice: API.OperationMethod<
  DeleteVirtualMFADeviceRequest & RegionInput,
  DeleteVirtualMFADeviceResponse,
  DeleteVirtualMFADeviceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3824, __c239, 0) as any as S.Schema<DeleteVirtualMFADeviceRequest>,
  output: __S(3825, __c239, 1) as any as S.Schema<DeleteVirtualMFADeviceResponse>,
  errors: [
    ConcurrentModificationException,
    DeleteConflictException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteVirtualMFADevice",
  telemetry: TELEMETRY,
  span: "DeleteVirtualMFADevice",
}));

export type DeleteWorkloadIdentityProviderError =
  | ConcurrentModificationException
  | DeleteConflictException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes a workload identity provider.
 *
 * The provider must be empty first. A workload identity template that still references
 * it causes `DeleteConflictException`. Delete every X.509 outbound signer on
 * the provider before you delete the provider itself. A provider that does not exist
 * returns `NoSuchEntityException` rather than success, so a mis-addressed ARN
 * cannot read as a completed delete.
 *
 * The response carries a `DeletionTaskId`, a unique token that expires 24
 * hours after the call. Pass it to GetWorkloadIdentityProviderDeletionStatus to read the status of the
 * deletion.
 */
export const deleteWorkloadIdentityProvider: API.OperationMethod<
  DeleteWorkloadIdentityProviderRequest & RegionInput,
  DeleteWorkloadIdentityProviderResponse,
  DeleteWorkloadIdentityProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3840, __c240, 0) as any as S.Schema<DeleteWorkloadIdentityProviderRequest>,
  output: __S(3841, __c240, 1) as any as S.Schema<DeleteWorkloadIdentityProviderResponse>,
  errors: [
    ConcurrentModificationException,
    DeleteConflictException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteWorkloadIdentityProvider",
  telemetry: TELEMETRY,
  span: "DeleteWorkloadIdentityProvider",
}));

export type DeleteWorkloadIdentityProviderOutboundSignerError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Permanently removes one X.509 outbound signer entry from a workload identity provider.
 * The provider stops signing with that entry's certificate authority, and IAM stops
 * publishing the entry's trust material. The certificate authority itself is not
 * deleted.
 *
 * For an organization-scoped provider, only the organization's management account or a
 * delegated administrator can call this operation.
 *
 * Credentials issued by a deleted signer can no longer be verified. To stop signing
 * while keeping existing credentials verifiable, use DisableWorkloadIdentityProviderOutboundSigner and wait until the signer
 * is `INACTIVE` before you delete it.
 *
 * You can delete a `VALIDATING` or an `INACTIVE` entry. IAM
 * rejects an `ACTIVE` or an `IN_TRANSITION` entry with
 * `InvalidInputException`, so disable the signer first.
 *
 * You identify the entry by its certificate authority, through the identifier and the
 * account. IAM removes only that entry, even if the slot holds others. After you delete
 * the last entry in a slot, CreateWorkloadIdentityProviderOutboundSigner can fill the slot
 * again.
 *
 * IAM releases the association in Amazon Web Services Private CA using your credentials. If Amazon Web Services
 * Private CA refuses to release the association, IAM removes nothing. If Amazon Web Services Private
 * CA reports that the association is already gone, the deletion goes ahead. In neither
 * case is the certificate authority or its certificate deleted. The certificate
 * authority remains in Amazon Web Services Private CA in your account, and deleting it there is a
 * separate action that you take yourself.
 *
 * Delete every X.509 outbound signer on a provider before you delete the provider
 * itself.
 */
export const deleteWorkloadIdentityProviderOutboundSigner: API.OperationMethod<
  DeleteWorkloadIdentityProviderOutboundSignerRequest & RegionInput,
  DeleteWorkloadIdentityProviderOutboundSignerResponse,
  DeleteWorkloadIdentityProviderOutboundSignerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(
    3856,
    __c241,
    0,
  ) as any as S.Schema<DeleteWorkloadIdentityProviderOutboundSignerRequest>,
  output: __S(
    3857,
    __c241,
    1,
  ) as any as S.Schema<DeleteWorkloadIdentityProviderOutboundSignerResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteWorkloadIdentityProviderOutboundSigner",
  telemetry: TELEMETRY,
  span: "DeleteWorkloadIdentityProviderOutboundSigner",
}));

export type DeleteWorkloadIdentityProviderResourcePolicyError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Removes the resource policy from a workload identity provider and leaves the provider
 * in place.
 *
 * Removing the policy while member accounts hold records bound to this provider
 * leaves those members unable to delete their own records, because DeleteWorkloadIdentityTemplate requires
 * `iam:DisassociateWorkloadIdentityTemplate` permission on the
 * provider.
 */
export const deleteWorkloadIdentityProviderResourcePolicy: API.OperationMethod<
  DeleteWorkloadIdentityProviderResourcePolicyRequest & RegionInput,
  DeleteWorkloadIdentityProviderResourcePolicyResponse,
  DeleteWorkloadIdentityProviderResourcePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(
    3872,
    __c242,
    0,
  ) as any as S.Schema<DeleteWorkloadIdentityProviderResourcePolicyRequest>,
  output: __S(
    3873,
    __c242,
    1,
  ) as any as S.Schema<DeleteWorkloadIdentityProviderResourcePolicyResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteWorkloadIdentityProviderResourcePolicy",
  telemetry: TELEMETRY,
  span: "DeleteWorkloadIdentityProviderResourcePolicy",
}));

export type DeleteWorkloadIdentityTemplateError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Deletes a workload identity template, addressed by its own ARN. A template that does
 * not exist returns `NoSuchEntityException` rather than success, so a
 * mis-addressed ARN cannot read as a completed delete.
 */
export const deleteWorkloadIdentityTemplate: API.OperationMethod<
  DeleteWorkloadIdentityTemplateRequest & RegionInput,
  DeleteWorkloadIdentityTemplateResponse,
  DeleteWorkloadIdentityTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3888, __c243, 0) as any as S.Schema<DeleteWorkloadIdentityTemplateRequest>,
  output: __S(3889, __c243, 1) as any as S.Schema<DeleteWorkloadIdentityTemplateResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteWorkloadIdentityTemplate",
  telemetry: TELEMETRY,
  span: "DeleteWorkloadIdentityTemplate",
}));

export type DeleteWorkloadIdentityTemplateAttestationPolicyError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Removes a workload identity template's attestation policy and leaves the template
 * itself in place. The template admits nothing until a policy is set again.
 *
 * A template that holds no policy returns `NoSuchEntityException` rather
 * than success.
 */
export const deleteWorkloadIdentityTemplateAttestationPolicy: API.OperationMethod<
  DeleteWorkloadIdentityTemplateAttestationPolicyRequest & RegionInput,
  DeleteWorkloadIdentityTemplateAttestationPolicyResponse,
  DeleteWorkloadIdentityTemplateAttestationPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(
    3904,
    __c244,
    0,
  ) as any as S.Schema<DeleteWorkloadIdentityTemplateAttestationPolicyRequest>,
  output: __S(
    3905,
    __c244,
    1,
  ) as any as S.Schema<DeleteWorkloadIdentityTemplateAttestationPolicyResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteWorkloadIdentityTemplateAttestationPolicy",
  telemetry: TELEMETRY,
  span: "DeleteWorkloadIdentityTemplateAttestationPolicy",
}));

export type DetachGroupPolicyError =
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Removes the specified managed policy from the specified IAM group.
 *
 * A group can also have inline policies embedded with it. To delete an inline policy,
 * use DeleteGroupPolicy. For information about policies, see Managed
 * policies and inline policies in the
 * *IAM User Guide*.
 */
export const detachGroupPolicy: API.OperationMethod<
  DetachGroupPolicyRequest & RegionInput,
  DetachGroupPolicyResponse,
  DetachGroupPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3920, __c245, 0) as any as S.Schema<DetachGroupPolicyRequest>,
  output: __S(3921, __c245, 1) as any as S.Schema<DetachGroupPolicyResponse>,
  errors: [
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DetachGroupPolicy",
  telemetry: TELEMETRY,
  span: "DetachGroupPolicy",
}));

export type DetachRolePolicyError =
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | UnmodifiableEntityException
  | CommonErrors;
/**
 * Removes the specified managed policy from the specified role.
 *
 * A role can also have inline policies embedded with it. To delete an inline policy, use
 * DeleteRolePolicy. For information about policies, see Managed
 * policies and inline policies in the
 * *IAM User Guide*.
 */
export const detachRolePolicy: API.OperationMethod<
  DetachRolePolicyRequest & RegionInput,
  DetachRolePolicyResponse,
  DetachRolePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3936, __c246, 0) as any as S.Schema<DetachRolePolicyRequest>,
  output: __S(3937, __c246, 1) as any as S.Schema<DetachRolePolicyResponse>,
  errors: [
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
    UnmodifiableEntityException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DetachRolePolicy",
  telemetry: TELEMETRY,
  span: "DetachRolePolicy",
}));

export type DetachUserPolicyError =
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Removes the specified managed policy from the specified user.
 *
 * A user can also have inline policies embedded with it. To delete an inline policy, use
 * DeleteUserPolicy. For information about policies, see Managed
 * policies and inline policies in the
 * *IAM User Guide*.
 */
export const detachUserPolicy: API.OperationMethod<
  DetachUserPolicyRequest & RegionInput,
  DetachUserPolicyResponse,
  DetachUserPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<DetachUserPolicyRequest>,
  output: __S(1, __c0, 1) as any as S.Schema<DetachUserPolicyResponse>,
  errors: [
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DetachUserPolicy",
  telemetry: TELEMETRY,
  span: "DetachUserPolicy",
}));

export type DisableOrganizationLevelResourcesError =
  | CallerIsNotManagementAccountException
  | OrganizationLevelResourcesExistException
  | OrganizationNotFoundException
  | OrganizationNotInAllFeaturesModeException
  | ServiceAccessNotEnabledException
  | ServiceFailureException
  | CommonErrors;
/**
 * Disables your organization's ability to create organization-level resources. An
 * organization-level resource is an IAM resource that your organization owns instead of
 * an individual Amazon Web Services account owning it. After you disable this capability, your
 * organization returns to its default state and cannot create organization-level resources
 * until the management account enables the capability again.
 *
 * The organization-level resources that this capability governs include workload
 * identity providers and workload identity templates that you create with a
 * `ResourceScope` of `ORGANIZATION`.
 *
 * Delete your organization's organization-level resources before you call this
 * operation. If any organization-level resource still exists, IAM rejects the request
 * with `OrganizationLevelResourcesExistException`. To delete an
 * organization-scoped workload identity provider or workload identity template, see DeleteWorkloadIdentityProvider and DeleteWorkloadIdentityTemplate.
 *
 * This operation acts on the organization that the calling account belongs to. Only the
 * management account of that organization can call this operation. A delegated
 * administrator for IAM cannot call it.
 */
export const disableOrganizationLevelResources: API.OperationMethod<
  DisableOrganizationLevelResourcesRequest & RegionInput,
  DisableOrganizationLevelResourcesResponse,
  DisableOrganizationLevelResourcesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(16, __c1, 0) as any as S.Schema<DisableOrganizationLevelResourcesRequest>,
  output: __S(17, __c1, 1) as any as S.Schema<DisableOrganizationLevelResourcesResponse>,
  errors: [
    CallerIsNotManagementAccountException,
    OrganizationLevelResourcesExistException,
    OrganizationNotFoundException,
    OrganizationNotInAllFeaturesModeException,
    ServiceAccessNotEnabledException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisableOrganizationLevelResources",
  telemetry: TELEMETRY,
  span: "DisableOrganizationLevelResources",
}));

export type DisableOrganizationsRootCredentialsManagementError =
  | AccountNotManagementOrDelegatedAdministratorException
  | OrganizationNotFoundException
  | OrganizationNotInAllFeaturesModeException
  | ServiceAccessNotEnabledException
  | CommonErrors;
/**
 * Disables the management of privileged root user credentials across member accounts in
 * your organization. When you disable this feature, the management account and the
 * delegated administrator for IAM can no longer manage root user credentials for member
 * accounts in your organization.
 */
export const disableOrganizationsRootCredentialsManagement: API.OperationMethod<
  DisableOrganizationsRootCredentialsManagementRequest & RegionInput,
  DisableOrganizationsRootCredentialsManagementResponse,
  DisableOrganizationsRootCredentialsManagementError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(48, __c3, 0) as any as S.Schema<DisableOrganizationsRootCredentialsManagementRequest>,
  output: __S(
    49,
    __c3,
    1,
  ) as any as S.Schema<DisableOrganizationsRootCredentialsManagementResponse>,
  errors: [
    AccountNotManagementOrDelegatedAdministratorException,
    OrganizationNotFoundException,
    OrganizationNotInAllFeaturesModeException,
    ServiceAccessNotEnabledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisableOrganizationsRootCredentialsManagement",
  telemetry: TELEMETRY,
  span: "DisableOrganizationsRootCredentialsManagement",
}));

export type DisableOrganizationsRootSessionsError =
  | AccountNotManagementOrDelegatedAdministratorException
  | OrganizationNotFoundException
  | OrganizationNotInAllFeaturesModeException
  | ServiceAccessNotEnabledException
  | CommonErrors;
/**
 * Disables root user sessions for privileged tasks across member accounts in your
 * organization. When you disable this feature, the management account and the delegated
 * administrator for IAM can no longer perform privileged tasks on member accounts in
 * your organization.
 */
export const disableOrganizationsRootSessions: API.OperationMethod<
  DisableOrganizationsRootSessionsRequest & RegionInput,
  DisableOrganizationsRootSessionsResponse,
  DisableOrganizationsRootSessionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c4, 0) as any as S.Schema<DisableOrganizationsRootSessionsRequest>,
  output: __S(65, __c4, 1) as any as S.Schema<DisableOrganizationsRootSessionsResponse>,
  errors: [
    AccountNotManagementOrDelegatedAdministratorException,
    OrganizationNotFoundException,
    OrganizationNotInAllFeaturesModeException,
    ServiceAccessNotEnabledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisableOrganizationsRootSessions",
  telemetry: TELEMETRY,
  span: "DisableOrganizationsRootSessions",
}));

export type DisableOutboundWebIdentityFederationError = FeatureDisabledException | CommonErrors;
/**
 * Disables the outbound identity federation feature for your Amazon Web Services account. When disabled, IAM principals in the account cannot
 * use the `GetWebIdentityToken` API to obtain JSON Web Tokens (JWTs) for authentication with external services. This operation
 * does not affect tokens that were issued before the feature was disabled.
 */
export const disableOutboundWebIdentityFederation: API.OperationMethod<
  DisableOutboundWebIdentityFederationRequest & RegionInput,
  DisableOutboundWebIdentityFederationResponse,
  DisableOutboundWebIdentityFederationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(80, __c5, 0) as any as S.Schema<DisableOutboundWebIdentityFederationRequest>,
  output: __S(81, __c5, 1) as any as S.Schema<DisableOutboundWebIdentityFederationResponse>,
  errors: [FeatureDisabledException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisableOutboundWebIdentityFederation",
  telemetry: TELEMETRY,
  span: "DisableOutboundWebIdentityFederation",
}));

export type DisableWorkloadIdentityProviderOutboundSignerError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Immediately stops a workload identity provider from issuing X.509 credentials.
 *
 * For an organization-scoped provider, only the organization's management account or a
 * delegated administrator can call this operation.
 *
 * - It stops every X.509 signer that is signing or waiting
 * to sign - That includes both halves of a rotation in
 * progress, across all slots. A signing entry gets an `EndSigningTime`
 * of now, and an entry still in `IN_TRANSITION` stops before it ever
 * signs.
 *
 * - It keeps trust material published for 12
 * hours - Every stopped entry gets a
 * `DiscoveryExpirationTime` of now plus 12 hours, so credentials it
 * already issued keep verifying. Stopped entries become `VALIDATING`,
 * then `INACTIVE` after 12 hours.
 *
 * - **It removes nothing** - IAM keeps the
 * certificate authority associations and the signer configuration, so EnableWorkloadIdentityProviderOutboundSigner can resume
 * signing.
 *
 * - **It is idempotent** - Calling it again
 * while a signer is still `VALIDATING` succeeds and changes
 * nothing.
 */
export const disableWorkloadIdentityProviderOutboundSigner: API.OperationMethod<
  DisableWorkloadIdentityProviderOutboundSignerRequest & RegionInput,
  DisableWorkloadIdentityProviderOutboundSignerResponse,
  DisableWorkloadIdentityProviderOutboundSignerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c6, 0) as any as S.Schema<DisableWorkloadIdentityProviderOutboundSignerRequest>,
  output: __S(
    97,
    __c6,
    1,
  ) as any as S.Schema<DisableWorkloadIdentityProviderOutboundSignerResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisableWorkloadIdentityProviderOutboundSigner",
  telemetry: TELEMETRY,
  span: "DisableWorkloadIdentityProviderOutboundSigner",
}));

export type EnableMFADeviceError =
  | ConcurrentModificationException
  | EntityAlreadyExistsException
  | EntityTemporarilyUnmodifiableException
  | InvalidAuthenticationCodeException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Enables the specified MFA device and associates it with the specified IAM user. When
 * enabled, the MFA device is required for every subsequent login by the IAM user
 * associated with the device.
 */
export const enableMFADevice: API.OperationMethod<
  EnableMFADeviceRequest & RegionInput,
  EnableMFADeviceResponse,
  EnableMFADeviceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(112, __c7, 0) as any as S.Schema<EnableMFADeviceRequest>,
  output: __S(113, __c7, 1) as any as S.Schema<EnableMFADeviceResponse>,
  errors: [
    ConcurrentModificationException,
    EntityAlreadyExistsException,
    EntityTemporarilyUnmodifiableException,
    InvalidAuthenticationCodeException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "EnableMFADevice",
  telemetry: TELEMETRY,
  span: "EnableMFADevice",
}));

export type EnableOrganizationLevelResourcesError =
  | CallerIsNotManagementAccountException
  | OrganizationNotFoundException
  | OrganizationNotInAllFeaturesModeException
  | ServiceAccessNotEnabledException
  | ServiceFailureException
  | CommonErrors;
/**
 * Enables your organization to create organization-level resources. An
 * organization-level resource is an IAM resource that your organization owns instead of
 * an individual Amazon Web Services account owning it.
 *
 * Creating organization-level resources is an opt-in capability. Your organization
 * cannot create organization-level resources until the management account enables the
 * capability by calling this operation.
 *
 * The organization-level resources that this capability governs include workload
 * identity providers and workload identity templates that you create with a
 * `ResourceScope` of `ORGANIZATION`. For more information, see
 * CreateWorkloadIdentityProvider and CreateWorkloadIdentityTemplate.
 *
 * This operation acts on the organization that the calling account belongs to. Only the
 * management account of that organization can call this operation. A delegated
 * administrator for IAM cannot call it.
 *
 * Before you call this operation, your organization must be configured with the
 * following settings:
 *
 * - You must manage your Amazon Web Services accounts in Organizations.
 *
 * - Your organization must have All features enabled. For more information, see
 * Available feature sets in the Organizations User
 * Guide.
 *
 * - Enable trusted access for Identity and Access Management in Organizations. For details, see
 * IAM and Organizations in the Organizations User
 * Guide.
 */
export const enableOrganizationLevelResources: API.OperationMethod<
  EnableOrganizationLevelResourcesRequest & RegionInput,
  EnableOrganizationLevelResourcesResponse,
  EnableOrganizationLevelResourcesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c8, 0) as any as S.Schema<EnableOrganizationLevelResourcesRequest>,
  output: __S(129, __c8, 1) as any as S.Schema<EnableOrganizationLevelResourcesResponse>,
  errors: [
    CallerIsNotManagementAccountException,
    OrganizationNotFoundException,
    OrganizationNotInAllFeaturesModeException,
    ServiceAccessNotEnabledException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "EnableOrganizationLevelResources",
  telemetry: TELEMETRY,
  span: "EnableOrganizationLevelResources",
}));

export type EnableOrganizationsRootCredentialsManagementError =
  | AccountNotManagementOrDelegatedAdministratorException
  | CallerIsNotManagementAccountException
  | OrganizationNotFoundException
  | OrganizationNotInAllFeaturesModeException
  | ServiceAccessNotEnabledException
  | CommonErrors;
/**
 * Enables the management of privileged root user credentials across member accounts in your
 * organization. When you enable root credentials management for centralized root access, the management account and the delegated
 * administrator for IAM can manage root user credentials for member accounts in your
 * organization.
 *
 * Before you enable centralized root access, you must have an account configured with
 * the following settings:
 *
 * - You must manage your Amazon Web Services accounts in Organizations.
 *
 * - Enable trusted access for Identity and Access Management in Organizations. For details, see
 * IAM and Organizations in the Organizations User
 * Guide.
 */
export const enableOrganizationsRootCredentialsManagement: API.OperationMethod<
  EnableOrganizationsRootCredentialsManagementRequest & RegionInput,
  EnableOrganizationsRootCredentialsManagementResponse,
  EnableOrganizationsRootCredentialsManagementError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(144, __c9, 0) as any as S.Schema<EnableOrganizationsRootCredentialsManagementRequest>,
  output: __S(
    145,
    __c9,
    1,
  ) as any as S.Schema<EnableOrganizationsRootCredentialsManagementResponse>,
  errors: [
    AccountNotManagementOrDelegatedAdministratorException,
    CallerIsNotManagementAccountException,
    OrganizationNotFoundException,
    OrganizationNotInAllFeaturesModeException,
    ServiceAccessNotEnabledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "EnableOrganizationsRootCredentialsManagement",
  telemetry: TELEMETRY,
  span: "EnableOrganizationsRootCredentialsManagement",
}));

export type EnableOrganizationsRootSessionsError =
  | AccountNotManagementOrDelegatedAdministratorException
  | CallerIsNotManagementAccountException
  | OrganizationNotFoundException
  | OrganizationNotInAllFeaturesModeException
  | ServiceAccessNotEnabledException
  | CommonErrors;
/**
 * Allows the management account or delegated administrator to perform privileged tasks
 * on member accounts in your organization. For more information, see Centrally manage root access for member accounts in the Identity and Access Management
 * User Guide.
 *
 * Before you enable this feature, you must have an account configured with the following
 * settings:
 *
 * - You must manage your Amazon Web Services accounts in Organizations.
 *
 * - Enable trusted access for Identity and Access Management in Organizations. For details, see
 * IAM and Organizations in the Organizations User
 * Guide.
 */
export const enableOrganizationsRootSessions: API.OperationMethod<
  EnableOrganizationsRootSessionsRequest & RegionInput,
  EnableOrganizationsRootSessionsResponse,
  EnableOrganizationsRootSessionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c10, 0) as any as S.Schema<EnableOrganizationsRootSessionsRequest>,
  output: __S(161, __c10, 1) as any as S.Schema<EnableOrganizationsRootSessionsResponse>,
  errors: [
    AccountNotManagementOrDelegatedAdministratorException,
    CallerIsNotManagementAccountException,
    OrganizationNotFoundException,
    OrganizationNotInAllFeaturesModeException,
    ServiceAccessNotEnabledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "EnableOrganizationsRootSessions",
  telemetry: TELEMETRY,
  span: "EnableOrganizationsRootSessions",
}));

export type EnableOutboundWebIdentityFederationError = FeatureEnabledException | CommonErrors;
/**
 * Enables the outbound identity federation feature for your Amazon Web Services account. When enabled, IAM principals in your account
 * can use the `GetWebIdentityToken` API to obtain JSON Web Tokens (JWTs) for secure authentication with external services.
 * This operation also generates a unique issuer URL for your Amazon Web Services account.
 */
export const enableOutboundWebIdentityFederation: API.OperationMethod<
  EnableOutboundWebIdentityFederationRequest & RegionInput,
  EnableOutboundWebIdentityFederationResponse,
  EnableOutboundWebIdentityFederationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(176, __c11, 0) as any as S.Schema<EnableOutboundWebIdentityFederationRequest>,
  output: __S(177, __c11, 1) as any as S.Schema<EnableOutboundWebIdentityFederationResponse>,
  errors: [FeatureEnabledException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "EnableOutboundWebIdentityFederation",
  telemetry: TELEMETRY,
  span: "EnableOutboundWebIdentityFederation",
}));

export type EnableWorkloadIdentityProviderOutboundSignerError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Resumes X.509 signing that was stopped with DisableWorkloadIdentityProviderOutboundSigner.
 *
 * For an organization-scoped provider, only the organization's management account or a
 * delegated administrator can call this operation.
 *
 * In each slot, IAM resumes the entry that stopped signing most recently, even if that
 * entry has already become `INACTIVE`. Each resumed entry returns to
 * `IN_TRANSITION` and IAM clears its end and expiration times. The entry
 * starts signing after `SigningDelayInHours`, so its trust material reaches
 * verifiers again first. Other entries keep retiring on their own schedule.
 *
 * Two rules govern which entries IAM can resume. IAM never resumes an entry that a
 * cancelled rotation stopped before it ever signed, and it does resume an entry that you
 * disabled during its `IN_TRANSITION` period.
 *
 * IAM does not recheck the certificate authority when it resumes a signer.
 * Confirm that the certificate authority is still active in Amazon Web Services Private CA before
 * you enable the signer. Otherwise, credentials issued after signing resumes
 * fail.
 */
export const enableWorkloadIdentityProviderOutboundSigner: API.OperationMethod<
  EnableWorkloadIdentityProviderOutboundSignerRequest & RegionInput,
  EnableWorkloadIdentityProviderOutboundSignerResponse,
  EnableWorkloadIdentityProviderOutboundSignerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c12, 0) as any as S.Schema<EnableWorkloadIdentityProviderOutboundSignerRequest>,
  output: __S(
    193,
    __c12,
    1,
  ) as any as S.Schema<EnableWorkloadIdentityProviderOutboundSignerResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "EnableWorkloadIdentityProviderOutboundSigner",
  telemetry: TELEMETRY,
  span: "EnableWorkloadIdentityProviderOutboundSigner",
}));

export type GenerateCredentialReportError =
  | LimitExceededException
  | ServiceFailureException
  | CommonErrors;
/**
 * Generates a credential report for the Amazon Web Services account. For more information about the
 * credential report, see Getting credential reports in
 * the *IAM User Guide*.
 */
export const generateCredentialReport: API.OperationMethod<
  GenerateCredentialReportRequest & RegionInput,
  GenerateCredentialReportResponse,
  GenerateCredentialReportError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(208, __c13, 0) as any as S.Schema<GenerateCredentialReportRequest>,
  output: __S(209, __c13, 1) as any as S.Schema<GenerateCredentialReportResponse>,
  errors: [LimitExceededException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GenerateCredentialReport",
  telemetry: TELEMETRY,
  span: "GenerateCredentialReport",
}));

export type GenerateOrganizationsAccessReportError =
  | ReportGenerationLimitExceededException
  | CommonErrors;
/**
 * Generates a report for service last accessed data for Organizations. You can generate a
 * report for any entities (organization root, organizational unit, or account) or policies
 * in your organization.
 *
 * To call this operation, you must be signed in using your Organizations management account
 * credentials. You can use your long-term IAM user or root user credentials, or temporary
 * credentials from assuming an IAM role. SCPs must be enabled for your organization
 * root. You must have the required IAM and Organizations permissions. For more information, see
 * Refining permissions using service last accessed data in the
 * *IAM User Guide*.
 *
 * You can generate a service last accessed data report for entities by specifying only
 * the entity's path. This data includes a list of services that are allowed by any service
 * control policies (SCPs) that apply to the entity.
 *
 * You can generate a service last accessed data report for a policy by specifying an
 * entity's path and an optional Organizations policy ID. This data includes a list of services that
 * are allowed by the specified SCP.
 *
 * For each service in both report types, the data includes the most recent account
 * activity that the policy allows to account principals in the entity or the entity's
 * children. For important information about the data, reporting period, permissions
 * required, troubleshooting, and supported Regions see Reducing permissions using
 * service last accessed data in the
 * *IAM User Guide*.
 *
 * The data includes all attempts to access Amazon Web Services, not just the successful ones. This
 * includes all attempts that were made using the Amazon Web Services Management Console, the Amazon Web Services API through any
 * of the SDKs, or any of the command line tools. An unexpected entry in the service
 * last accessed data does not mean that an account has been compromised, because the
 * request might have been denied. Refer to your CloudTrail logs as the authoritative
 * source for information about all API calls and whether they were successful or
 * denied access. For more information, see Logging IAM events with
 * CloudTrail in the *IAM User Guide*.
 *
 * This operation returns a `JobId`. Use this parameter in the
 * GetOrganizationsAccessReport
 * operation to check the status of
 * the report generation. To check the status of this request, use the `JobId`
 * parameter in the
 * GetOrganizationsAccessReport
 * operation and test the
 * `JobStatus` response parameter. When the job is complete, you can
 * retrieve the report.
 *
 * To generate a service last accessed data report for entities, specify an entity path
 * without specifying the optional Organizations policy ID. The type of entity that you specify
 * determines the data returned in the report.
 *
 * - **Root** - When you specify the
 * organizations root as the entity, the resulting report lists all of the services
 * allowed by SCPs that are attached to your root. For each service, the report
 * includes data for all accounts in your organization except the
 * management account, because the management account is not limited by SCPs.
 *
 * - **OU** - When you specify an
 * organizational unit (OU) as the entity, the resulting report lists all of the
 * services allowed by SCPs that are attached to the OU and its parents. For each
 * service, the report includes data for all accounts in the OU or its children.
 * This data excludes the management account, because the management account is not
 * limited by SCPs.
 *
 * - **management account** - When you specify the
 * management account, the resulting report lists all Amazon Web Services services, because the
 * management account is not limited by SCPs. For each service, the report includes
 * data for only the management account.
 *
 * - **Account** - When you specify another
 * account as the entity, the resulting report lists all of the services allowed by
 * SCPs that are attached to the account and its parents. For each service, the
 * report includes data for only the specified account.
 *
 * To generate a service last accessed data report for policies, specify an entity path
 * and the optional Organizations policy ID. The type of entity that you specify determines the data
 * returned for each service.
 *
 * - **Root** - When you specify the root
 * entity and a policy ID, the resulting report lists all of the services that are
 * allowed by the specified SCP. For each service, the report includes data for all
 * accounts in your organization to which the SCP applies. This data excludes the
 * management account, because the management account is not limited by SCPs. If the
 * SCP is not attached to any entities in the organization, then the report will
 * return a list of services with no data.
 *
 * - **OU** - When you specify an OU entity and
 * a policy ID, the resulting report lists all of the services that are allowed by
 * the specified SCP. For each service, the report includes data for all accounts
 * in the OU or its children to which the SCP applies. This means that other
 * accounts outside the OU that are affected by the SCP might not be included in
 * the data. This data excludes the management account, because the
 * management account is not limited by SCPs. If the SCP is not attached to the OU
 * or one of its children, the report will return a list of services with no
 * data.
 *
 * - **management account** - When you specify the
 * management account, the resulting report lists all Amazon Web Services services, because the
 * management account is not limited by SCPs. If you specify a policy ID in the CLI
 * or API, the policy is ignored. For each service, the report includes data for
 * only the management account.
 *
 * - **Account** - When you specify another
 * account entity and a policy ID, the resulting report lists all of the services
 * that are allowed by the specified SCP. For each service, the report includes
 * data for only the specified account. This means that other accounts in the
 * organization that are affected by the SCP might not be included in the data. If
 * the SCP is not attached to the account, the report will return a list of
 * services with no data.
 *
 * Service last accessed data does not use other policy types when determining
 * whether a principal could access a service. These other policy types include
 * identity-based policies, resource-based policies, access control lists, IAM
 * permissions boundaries, and STS assume role policies. It only applies SCP logic.
 * For more about the evaluation of policy types, see Evaluating policies in the
 * *IAM User Guide*.
 *
 * For more information about service last accessed data, see Reducing policy scope by
 * viewing user activity in the *IAM User Guide*.
 */
export const generateOrganizationsAccessReport: API.OperationMethod<
  GenerateOrganizationsAccessReportRequest & RegionInput,
  GenerateOrganizationsAccessReportResponse,
  GenerateOrganizationsAccessReportError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c14, 0) as any as S.Schema<GenerateOrganizationsAccessReportRequest>,
  output: __S(225, __c14, 1) as any as S.Schema<GenerateOrganizationsAccessReportResponse>,
  errors: [ReportGenerationLimitExceededException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GenerateOrganizationsAccessReport",
  telemetry: TELEMETRY,
  span: "GenerateOrganizationsAccessReport",
}));

export type GenerateServiceLastAccessedDetailsError =
  | InvalidInputException
  | NoSuchEntityException
  | CommonErrors;
/**
 * Generates a report that includes details about when an IAM resource (user, group,
 * role, or policy) was last used in an attempt to access Amazon Web Services services. Recent activity
 * usually appears within four hours. IAM reports activity for at least the last 400
 * days, or less if your Region began supporting this feature within the last year. For
 * more information, see Regions where data is tracked. For more information about services and
 * actions for which action last accessed information is displayed, see IAM
 * action last accessed information services and actions.
 *
 * The service last accessed data includes all attempts to access an Amazon Web Services API, not
 * just the successful ones. This includes all attempts that were made using the
 * Amazon Web Services Management Console, the Amazon Web Services API through any of the SDKs, or any of the command line tools.
 * An unexpected entry in the service last accessed data does not mean that your
 * account has been compromised, because the request might have been denied. Refer to
 * your CloudTrail logs as the authoritative source for information about all API calls
 * and whether they were successful or denied access. For more information, see Logging
 * IAM events with CloudTrail in the
 * *IAM User Guide*.
 *
 * The `GenerateServiceLastAccessedDetails` operation returns a
 * `JobId`. Use this parameter in the following operations to retrieve the
 * following details from your report:
 *
 * - GetServiceLastAccessedDetails - Use this operation for
 * users, groups, roles, or policies to list every Amazon Web Services service that the resource
 * could access using permissions policies. For each service, the response includes
 * information about the most recent access attempt.
 *
 * The `JobId` returned by
 * `GenerateServiceLastAccessedDetail` must be used by the same role
 * within a session, or by the same user when used to call
 * `GetServiceLastAccessedDetail`.
 *
 * - GetServiceLastAccessedDetailsWithEntities - Use this
 * operation for groups and policies to list information about the associated
 * entities (users or roles) that attempted to access a specific Amazon Web Services service.
 *
 * To check the status of the `GenerateServiceLastAccessedDetails` request,
 * use the `JobId` parameter in the same operations and test the
 * `JobStatus` response parameter.
 *
 * For additional information about the permissions policies that allow an identity
 * (user, group, or role) to access specific services, use the ListPoliciesGrantingServiceAccess operation.
 *
 * Service last accessed data does not use other policy types when determining
 * whether a resource could access a service. These other policy types include
 * resource-based policies, access control lists, Organizations policies, IAM permissions
 * boundaries, and STS assume role policies. It only applies permissions policy
 * logic. For more about the evaluation of policy types, see Evaluating policies in the
 * *IAM User Guide*.
 *
 * For more information about service and action last accessed data, see Reducing permissions using service last accessed data in the
 * *IAM User Guide*.
 */
export const generateServiceLastAccessedDetails: API.OperationMethod<
  GenerateServiceLastAccessedDetailsRequest & RegionInput,
  GenerateServiceLastAccessedDetailsResponse,
  GenerateServiceLastAccessedDetailsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(240, __c15, 0) as any as S.Schema<GenerateServiceLastAccessedDetailsRequest>,
  output: __S(241, __c15, 1) as any as S.Schema<GenerateServiceLastAccessedDetailsResponse>,
  errors: [InvalidInputException, NoSuchEntityException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GenerateServiceLastAccessedDetails",
  telemetry: TELEMETRY,
  span: "GenerateServiceLastAccessedDetails",
}));

export type GetAccessKeyLastUsedError = CommonErrors;
/**
 * Retrieves information about when the specified access key was last used. The
 * information includes the date and time of last use, along with the Amazon Web Services service and
 * Region that were specified in the last request made with that key.
 */
export const getAccessKeyLastUsed: API.OperationMethod<
  GetAccessKeyLastUsedRequest & RegionInput,
  GetAccessKeyLastUsedResponse,
  GetAccessKeyLastUsedError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(256, __c16, 0) as any as S.Schema<GetAccessKeyLastUsedRequest>,
  output: __S(258, __c16, 2) as any as S.Schema<GetAccessKeyLastUsedResponse>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAccessKeyLastUsed",
  telemetry: TELEMETRY,
  span: "GetAccessKeyLastUsed",
}));

export type GetAccountAuthorizationDetailsError = ServiceFailureException | CommonErrors;
/**
 * Retrieves information about all IAM users, groups, roles, and policies in your Amazon Web Services
 * account, including their relationships to one another. Use this operation to obtain a
 * snapshot of the configuration of IAM permissions (users, groups, roles, and policies)
 * in your account.
 *
 * Policies returned by this operation are URL-encoded compliant
 * with RFC 3986. You can use a URL
 * decoding method to convert the policy back to plain JSON text. For example, if you use Java, you
 * can use the `decode` method of the `java.net.URLDecoder` utility class in
 * the Java SDK. Other languages and SDKs provide similar functionality, and some SDKs do this decoding
 * automatically.
 *
 * You can optionally filter the results using the `Filter` parameter. You can
 * paginate the results using the `MaxItems` and `Marker`
 * parameters.
 */
export const getAccountAuthorizationDetails: API.PaginatedOperationMethod<
  GetAccountAuthorizationDetailsRequest & RegionInput,
  GetAccountAuthorizationDetailsResponse,
  GetAccountAuthorizationDetailsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(273, __c17, 1) as any as S.Schema<GetAccountAuthorizationDetailsRequest>,
  output: __S(285, __c17, 13) as any as S.Schema<GetAccountAuthorizationDetailsResponse>,
  errors: [ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAccountAuthorizationDetails",
  pagination: { inputToken: "Marker", outputToken: "Marker", pageSize: "MaxItems" } as const,
  telemetry: TELEMETRY,
  span: "GetAccountAuthorizationDetails",
})) as any;

export type GetAccountPasswordPolicyError =
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Retrieves the password policy for the Amazon Web Services account. This tells you the complexity
 * requirements and mandatory rotation periods for the IAM user passwords in your account.
 * For more information about using a password policy, see Managing an IAM password
 * policy.
 */
export const getAccountPasswordPolicy: API.OperationMethod<
  GetAccountPasswordPolicyRequest & RegionInput,
  GetAccountPasswordPolicyResponse,
  GetAccountPasswordPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(336, __c21, 0) as any as S.Schema<GetAccountPasswordPolicyRequest>,
  output: __S(338, __c21, 2) as any as S.Schema<GetAccountPasswordPolicyResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAccountPasswordPolicy",
  telemetry: TELEMETRY,
  span: "GetAccountPasswordPolicy",
}));

export type GetAccountPropertiesError =
  | InvalidInputException
  | ServiceFailureException
  | CommonErrors;
/**
 * Retrieves the account-level properties for the caller's Amazon Web Services account. Account
 * properties are configuration settings that control account-wide IAM features such as
 * Role Manager.
 *
 * The service returns properties as key-value pairs in
 * `Namespace/PropertyName` format. Each namespace groups related
 * configuration settings. Use PutAccountProperties to modify these properties.
 */
export const getAccountProperties: API.OperationMethod<
  GetAccountPropertiesRequest & RegionInput,
  GetAccountPropertiesResponse,
  GetAccountPropertiesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c22, 0) as any as S.Schema<GetAccountPropertiesRequest>,
  output: __S(353, __c22, 1) as any as S.Schema<GetAccountPropertiesResponse>,
  errors: [InvalidInputException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAccountProperties",
  telemetry: TELEMETRY,
  span: "GetAccountProperties",
}));

export type GetAccountSummaryError = ServiceFailureException | CommonErrors;
/**
 * Retrieves information about IAM entity usage and IAM quotas in the Amazon Web Services
 * account.
 *
 * For information about IAM quotas, see IAM and STS quotas in the
 * *IAM User Guide*.
 */
export const getAccountSummary: API.OperationMethod<
  GetAccountSummaryRequest & RegionInput,
  GetAccountSummaryResponse,
  GetAccountSummaryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(384, __c24, 0) as any as S.Schema<GetAccountSummaryRequest>,
  output: __S(386, __c24, 2) as any as S.Schema<GetAccountSummaryResponse>,
  errors: [ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAccountSummary",
  telemetry: TELEMETRY,
  span: "GetAccountSummary",
}));

export type GetContextKeysForCustomPolicyError = InvalidInputException | CommonErrors;
/**
 * Gets a list of all of the context keys referenced in the input policies. The policies
 * are supplied as a list of one or more strings. To get the context keys from policies
 * associated with an IAM user, group, or role, use GetContextKeysForPrincipalPolicy.
 *
 * Context keys are variables maintained by Amazon Web Services and its services that provide details
 * about the context of an API query request. Context keys can be evaluated by testing
 * against a value specified in an IAM policy. Use
 * `GetContextKeysForCustomPolicy` to understand what key names and values
 * you must supply when you call SimulateCustomPolicy. Note that all parameters are shown in unencoded form
 * here for clarity but must be URL encoded to be included as a part of a real HTML
 * request.
 */
export const getContextKeysForCustomPolicy: API.OperationMethod<
  GetContextKeysForCustomPolicyRequest & RegionInput,
  GetContextKeysForPolicyResponse,
  GetContextKeysForCustomPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(400, __c25, 0) as any as S.Schema<GetContextKeysForCustomPolicyRequest>,
  output: __S(416, __c26, 0) as any as S.Schema<GetContextKeysForPolicyResponse>,
  errors: [InvalidInputException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetContextKeysForCustomPolicy",
  telemetry: TELEMETRY,
  span: "GetContextKeysForCustomPolicy",
}));

export type GetContextKeysForPrincipalPolicyError =
  | InvalidInputException
  | NoSuchEntityException
  | CommonErrors;
/**
 * Gets a list of all of the context keys referenced in all the IAM policies that are
 * attached to the specified IAM entity. The entity can be an IAM user, group, or role.
 * If you specify a user, then the request also includes all of the policies attached to
 * groups that the user is a member of.
 *
 * You can optionally include a list of one or more additional policies, specified as
 * strings. If you want to include *only* a list of policies by string,
 * use GetContextKeysForCustomPolicy instead.
 *
 * **Note:** This operation discloses information about the
 * permissions granted to other users. If you do not want users to see other user's
 * permissions, then consider allowing them to use GetContextKeysForCustomPolicy instead.
 *
 * Context keys are variables maintained by Amazon Web Services and its services that provide details
 * about the context of an API query request. Context keys can be evaluated by testing
 * against a value in an IAM policy. Use GetContextKeysForPrincipalPolicy to understand what key names and values
 * you must supply when you call SimulatePrincipalPolicy. This operation doesn't return context keys
 * referenced by service control policies (SCPs). Only context keys referenced by the
 * identity-based policies attached to the specified entity, and any additional policies
 * that you provide, are included.
 */
export const getContextKeysForPrincipalPolicy: API.OperationMethod<
  GetContextKeysForPrincipalPolicyRequest & RegionInput,
  GetContextKeysForPolicyResponse,
  GetContextKeysForPrincipalPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c28, 0) as any as S.Schema<GetContextKeysForPrincipalPolicyRequest>,
  output: __S(416, __c26, 0) as any as S.Schema<GetContextKeysForPolicyResponse>,
  errors: [InvalidInputException, NoSuchEntityException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetContextKeysForPrincipalPolicy",
  telemetry: TELEMETRY,
  span: "GetContextKeysForPrincipalPolicy",
}));

export type GetCredentialReportError =
  | CredentialReportExpiredException
  | CredentialReportNotPresentException
  | CredentialReportNotReadyException
  | ServiceFailureException
  | CommonErrors;
/**
 * Retrieves a credential report for the Amazon Web Services account. For more information about the
 * credential report, see Getting credential reports in
 * the *IAM User Guide*.
 */
export const getCredentialReport: API.OperationMethod<
  GetCredentialReportRequest & RegionInput,
  GetCredentialReportResponse,
  GetCredentialReportError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(464, __c29, 0) as any as S.Schema<GetCredentialReportRequest>,
  output: __S(465, __c29, 1) as any as S.Schema<GetCredentialReportResponse>,
  errors: [
    CredentialReportExpiredException,
    CredentialReportNotPresentException,
    CredentialReportNotReadyException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCredentialReport",
  telemetry: TELEMETRY,
  span: "GetCredentialReport",
}));

export type GetDelegationRequestError =
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Retrieves information about a specific delegation request.
 *
 * If a delegation request has no owner or owner account, `GetDelegationRequest` for that delegation request can be called by any account.
 * If the owner account is assigned but there is
 * no owner id, only identities within that owner account can call `GetDelegationRequest`
 * for the delegation request. Once the delegation request is fully owned, the owner of the request gets
 * a default permission to get that delegation request. For more details, see
 *
 * Managing Permissions for Delegation Requests.
 */
export const getDelegationRequest: API.OperationMethod<
  GetDelegationRequestRequest & RegionInput,
  GetDelegationRequestResponse,
  GetDelegationRequestError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c30, 0) as any as S.Schema<GetDelegationRequestRequest>,
  output: __S(481, __c30, 1) as any as S.Schema<GetDelegationRequestResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDelegationRequest",
  telemetry: TELEMETRY,
  span: "GetDelegationRequest",
}));

export type GetGroupError = NoSuchEntityException | ServiceFailureException | CommonErrors;
/**
 * Returns a list of IAM users that are in the specified IAM group. You can paginate
 * the results using the `MaxItems` and `Marker` parameters.
 */
export const getGroup: API.PaginatedOperationMethod<
  GetGroupRequest & RegionInput,
  GetGroupResponse,
  GetGroupError,
  Credentials | HttpClient.HttpClient,
  User
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(512, __c32, 0) as any as S.Schema<GetGroupRequest>,
  output: __S(513, __c32, 1) as any as S.Schema<GetGroupResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetGroup",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Users",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "GetGroup",
})) as any;

export type GetGroupPolicyError = NoSuchEntityException | ServiceFailureException | CommonErrors;
/**
 * Retrieves the specified inline policy document that is embedded in the specified IAM
 * group.
 *
 * Policies returned by this operation are URL-encoded compliant
 * with RFC 3986. You can use a URL
 * decoding method to convert the policy back to plain JSON text. For example, if you use Java, you
 * can use the `decode` method of the `java.net.URLDecoder` utility class in
 * the Java SDK. Other languages and SDKs provide similar functionality, and some SDKs do this decoding
 * automatically.
 *
 * An IAM group can also have managed policies attached to it. To retrieve a managed
 * policy document that is attached to a group, use GetPolicy to determine the
 * policy's default version, then use GetPolicyVersion to
 * retrieve the policy document.
 *
 * For more information about policies, see Managed policies and inline
 * policies in the *IAM User Guide*.
 */
export const getGroupPolicy: API.OperationMethod<
  GetGroupPolicyRequest & RegionInput,
  GetGroupPolicyResponse,
  GetGroupPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c34, 0) as any as S.Schema<GetGroupPolicyRequest>,
  output: __S(545, __c34, 1) as any as S.Schema<GetGroupPolicyResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetGroupPolicy",
  telemetry: TELEMETRY,
  span: "GetGroupPolicy",
}));

export type GetHumanReadableSummaryError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Retrieves a human readable summary for a given entity. At this time, the only supported
 * entity type is `delegation-request`
 *
 * This method uses a Large Language Model (LLM) to generate the summary.
 *
 * If a delegation request has no owner or owner account, `GetHumanReadableSummary` for that delegation request can be called by any account.
 * If the owner account is assigned but there is
 * no owner id, only identities within that owner account can call `GetHumanReadableSummary`
 * for the delegation request to retrieve a summary of that request.
 * Once the delegation request is fully owned, the owner of the request gets
 * a default permission to get that delegation request. For more details, read
 * default permissions granted to delegation requests. These rules are identical to
 * GetDelegationRequest
 * API behavior, such that a party who has permissions to call
 * GetDelegationRequest
 * for a given delegation request will always be able to retrieve the human readable summary for that request.
 */
export const getHumanReadableSummary: API.OperationMethod<
  GetHumanReadableSummaryRequest & RegionInput,
  GetHumanReadableSummaryResponse,
  GetHumanReadableSummaryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(560, __c35, 0) as any as S.Schema<GetHumanReadableSummaryRequest>,
  output: __S(561, __c35, 1) as any as S.Schema<GetHumanReadableSummaryResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetHumanReadableSummary",
  telemetry: TELEMETRY,
  span: "GetHumanReadableSummary",
}));

export type GetInstanceProfileError =
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Retrieves information about the specified instance profile, including the instance
 * profile's path, GUID, ARN, and role. For more information about instance profiles, see
 * Using
 * instance profiles in the *IAM User Guide*.
 */
export const getInstanceProfile: API.OperationMethod<
  GetInstanceProfileRequest & RegionInput,
  GetInstanceProfileResponse,
  GetInstanceProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(576, __c36, 0) as any as S.Schema<GetInstanceProfileRequest>,
  output: __S(577, __c36, 1) as any as S.Schema<GetInstanceProfileResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetInstanceProfile",
  telemetry: TELEMETRY,
  span: "GetInstanceProfile",
}));

export type GetLoginProfileError = NoSuchEntityException | ServiceFailureException | CommonErrors;
/**
 * Retrieves the user name for the specified IAM user. A login profile is created when
 * you create a password for the user to access the Amazon Web Services Management Console. If the user does not exist
 * or does not have a password, the operation returns a 404 (`NoSuchEntity`)
 * error.
 *
 * If you create an IAM user with access to the console, the `CreateDate`
 * reflects the date you created the initial password for the user.
 *
 * If you create an IAM user with programmatic access, and then later add a password
 * for the user to access the Amazon Web Services Management Console, the `CreateDate` reflects the initial
 * password creation date. A user with programmatic access does not have a login profile
 * unless you create a password for the user to access the Amazon Web Services Management Console.
 */
export const getLoginProfile: API.OperationMethod<
  GetLoginProfileRequest & RegionInput,
  GetLoginProfileResponse,
  GetLoginProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(592, __c37, 0) as any as S.Schema<GetLoginProfileRequest>,
  output: __S(593, __c37, 1) as any as S.Schema<GetLoginProfileResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetLoginProfile",
  telemetry: TELEMETRY,
  span: "GetLoginProfile",
}));

export type GetMFADeviceError = NoSuchEntityException | ServiceFailureException | CommonErrors;
/**
 * Retrieves information about an MFA device for a specified user.
 */
export const getMFADevice: API.OperationMethod<
  GetMFADeviceRequest & RegionInput,
  GetMFADeviceResponse,
  GetMFADeviceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c38, 0) as any as S.Schema<GetMFADeviceRequest>,
  output: __S(610, __c38, 2) as any as S.Schema<GetMFADeviceResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetMFADevice",
  telemetry: TELEMETRY,
  span: "GetMFADevice",
}));

export type GetOpenIDConnectProviderError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Returns information about the specified OpenID Connect (OIDC) provider resource object
 * in IAM.
 */
export const getOpenIDConnectProvider: API.OperationMethod<
  GetOpenIDConnectProviderRequest & RegionInput,
  GetOpenIDConnectProviderResponse,
  GetOpenIDConnectProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(624, __c39, 0) as any as S.Schema<GetOpenIDConnectProviderRequest>,
  output: __S(625, __c39, 1) as any as S.Schema<GetOpenIDConnectProviderResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOpenIDConnectProvider",
  telemetry: TELEMETRY,
  span: "GetOpenIDConnectProvider",
}));

export type GetOrganizationsAccessReportError = NoSuchEntityException | CommonErrors;
/**
 * Retrieves the service last accessed data report for Organizations that was previously
 * generated using the
 * GenerateOrganizationsAccessReport
 * operation. This operation
 * retrieves the status of your report job and the report contents.
 *
 * Depending on the parameters that you passed when you generated the report, the data
 * returned could include different information. For details, see GenerateOrganizationsAccessReport.
 *
 * To call this operation, you must be signed in to the management account in your
 * organization. SCPs must be enabled for your organization root. You must have permissions
 * to perform this operation. For more information, see Refining permissions using
 * service last accessed data in the
 * *IAM User Guide*.
 *
 * For each service that principals in an account (root user, IAM users, or IAM roles)
 * could access using SCPs, the operation returns details about the most recent access
 * attempt. If there was no attempt, the service is listed without details about the most
 * recent attempt to access the service. If the operation fails, it returns the reason that
 * it failed.
 *
 * By default, the list is sorted by service namespace.
 */
export const getOrganizationsAccessReport: API.OperationMethod<
  GetOrganizationsAccessReportRequest & RegionInput,
  GetOrganizationsAccessReportResponse,
  GetOrganizationsAccessReportError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(640, __c40, 0) as any as S.Schema<GetOrganizationsAccessReportRequest>,
  output: __S(643, __c40, 3) as any as S.Schema<GetOrganizationsAccessReportResponse>,
  errors: [NoSuchEntityException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOrganizationsAccessReport",
  telemetry: TELEMETRY,
  span: "GetOrganizationsAccessReport",
}));

export type GetOutboundWebIdentityFederationInfoError = FeatureDisabledException | CommonErrors;
/**
 * Retrieves the configuration information for the outbound identity federation feature in your Amazon Web Services account. The response includes the unique issuer URL for your
 * Amazon Web Services account and the current enabled/disabled status of the feature. Use this operation to obtain the issuer URL that you need to configure trust relationships with external services.
 */
export const getOutboundWebIdentityFederationInfo: API.OperationMethod<
  GetOutboundWebIdentityFederationInfoRequest & RegionInput,
  GetOutboundWebIdentityFederationInfoResponse,
  GetOutboundWebIdentityFederationInfoError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(672, __c42, 0) as any as S.Schema<GetOutboundWebIdentityFederationInfoRequest>,
  output: __S(673, __c42, 1) as any as S.Schema<GetOutboundWebIdentityFederationInfoResponse>,
  errors: [FeatureDisabledException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOutboundWebIdentityFederationInfo",
  telemetry: TELEMETRY,
  span: "GetOutboundWebIdentityFederationInfo",
}));

export type GetPolicyError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Retrieves information about the specified managed policy, including the policy's
 * default version and the total number of IAM users, groups, and roles to which the
 * policy is attached. To retrieve the list of the specific users, groups, and roles that
 * the policy is attached to, use ListEntitiesForPolicy. This operation returns metadata about the policy. To
 * retrieve the actual policy document for a specific version of the policy, use GetPolicyVersion.
 *
 * This operation retrieves information about managed policies. To retrieve information
 * about an inline policy that is embedded with an IAM user, group, or role, use GetUserPolicy, GetGroupPolicy, or
 * GetRolePolicy.
 *
 * For more information about policies, see Managed policies and inline
 * policies in the *IAM User Guide*.
 */
export const getPolicy: API.OperationMethod<
  GetPolicyRequest & RegionInput,
  GetPolicyResponse,
  GetPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(688, __c43, 0) as any as S.Schema<GetPolicyRequest>,
  output: __S(689, __c43, 1) as any as S.Schema<GetPolicyResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPolicy",
  telemetry: TELEMETRY,
  span: "GetPolicy",
}));

export type GetPolicyVersionError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Retrieves information about the specified version of the specified managed policy,
 * including the policy document.
 *
 * Policies returned by this operation are URL-encoded compliant
 * with RFC 3986. You can use a URL
 * decoding method to convert the policy back to plain JSON text. For example, if you use Java, you
 * can use the `decode` method of the `java.net.URLDecoder` utility class in
 * the Java SDK. Other languages and SDKs provide similar functionality, and some SDKs do this decoding
 * automatically.
 *
 * To list the available versions for a policy, use ListPolicyVersions.
 *
 * This operation retrieves information about managed policies. To retrieve information
 * about an inline policy that is embedded in a user, group, or role, use GetUserPolicy, GetGroupPolicy, or
 * GetRolePolicy.
 *
 * For more information about the types of policies, see Managed policies and inline
 * policies in the *IAM User Guide*.
 *
 * For more information about managed policy versions, see Versioning for managed
 * policies in the *IAM User Guide*.
 */
export const getPolicyVersion: API.OperationMethod<
  GetPolicyVersionRequest & RegionInput,
  GetPolicyVersionResponse,
  GetPolicyVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(704, __c44, 0) as any as S.Schema<GetPolicyVersionRequest>,
  output: __S(705, __c44, 1) as any as S.Schema<GetPolicyVersionResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPolicyVersion",
  telemetry: TELEMETRY,
  span: "GetPolicyVersion",
}));

export type GetRoleError = NoSuchEntityException | ServiceFailureException | CommonErrors;
/**
 * Retrieves information about the specified role, including the role's path, GUID, ARN,
 * and the role's trust policy that grants permission to assume the role. For more
 * information about roles, see IAM roles in the
 * *IAM User Guide*.
 *
 * Policies returned by this operation are URL-encoded compliant
 * with RFC 3986. You can use a URL
 * decoding method to convert the policy back to plain JSON text. For example, if you use Java, you
 * can use the `decode` method of the `java.net.URLDecoder` utility class in
 * the Java SDK. Other languages and SDKs provide similar functionality, and some SDKs do this decoding
 * automatically.
 */
export const getRole: API.OperationMethod<
  GetRoleRequest & RegionInput,
  GetRoleResponse,
  GetRoleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(720, __c45, 0) as any as S.Schema<GetRoleRequest>,
  output: __S(721, __c45, 1) as any as S.Schema<GetRoleResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRole",
  telemetry: TELEMETRY,
  span: "GetRole",
}));

export type GetRolePolicyError = NoSuchEntityException | ServiceFailureException | CommonErrors;
/**
 * Retrieves the specified inline policy document that is embedded with the specified
 * IAM role.
 *
 * Policies returned by this operation are URL-encoded compliant
 * with RFC 3986. You can use a URL
 * decoding method to convert the policy back to plain JSON text. For example, if you use Java, you
 * can use the `decode` method of the `java.net.URLDecoder` utility class in
 * the Java SDK. Other languages and SDKs provide similar functionality, and some SDKs do this decoding
 * automatically.
 *
 * An IAM role can also have managed policies attached to it. To retrieve a managed
 * policy document that is attached to a role, use GetPolicy to determine the
 * policy's default version, then use GetPolicyVersion to
 * retrieve the policy document.
 *
 * For more information about policies, see Managed policies and inline
 * policies in the *IAM User Guide*.
 *
 * For more information about roles, see IAM roles in the
 * *IAM User Guide*.
 */
export const getRolePolicy: API.OperationMethod<
  GetRolePolicyRequest & RegionInput,
  GetRolePolicyResponse,
  GetRolePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(736, __c46, 0) as any as S.Schema<GetRolePolicyRequest>,
  output: __S(737, __c46, 1) as any as S.Schema<GetRolePolicyResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRolePolicy",
  telemetry: TELEMETRY,
  span: "GetRolePolicy",
}));

export type GetRoleTemplateVersionError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Retrieves information about a version of the specified role template. Role templates
 * define a reusable configuration--including role name and path patterns, trust
 * policy, inline and managed policies, permissions boundary, tags, and maximum session
 * duration--that you use to create IAM roles with AcquireRole.
 *
 * If you do not specify a minor version, the service returns the template's default
 * minor version.
 */
export const getRoleTemplateVersion: API.OperationMethod<
  GetRoleTemplateVersionRequest & RegionInput,
  GetRoleTemplateVersionResponse,
  GetRoleTemplateVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(752, __c47, 0) as any as S.Schema<GetRoleTemplateVersionRequest>,
  output: __S(761, __c47, 9) as any as S.Schema<GetRoleTemplateVersionResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRoleTemplateVersion",
  telemetry: TELEMETRY,
  span: "GetRoleTemplateVersion",
}));

export type GetSAMLProviderError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Returns the SAML provider metadocument that was uploaded when the IAM SAML provider
 * resource object was created or updated.
 *
 * This operation requires Signature Version 4.
 */
export const getSAMLProvider: API.OperationMethod<
  GetSAMLProviderRequest & RegionInput,
  GetSAMLProviderResponse,
  GetSAMLProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(768, __c48, 0) as any as S.Schema<GetSAMLProviderRequest>,
  output: __S(774, __c48, 6) as any as S.Schema<GetSAMLProviderResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSAMLProvider",
  telemetry: TELEMETRY,
  span: "GetSAMLProvider",
}));

export type GetServerCertificateError =
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Retrieves information about the specified server certificate stored in IAM.
 *
 * For more information about working with server certificates, see Working
 * with server certificates in the *IAM User Guide*. This
 * topic includes a list of Amazon Web Services services that can use the server certificates that you
 * manage with IAM.
 */
export const getServerCertificate: API.OperationMethod<
  GetServerCertificateRequest & RegionInput,
  GetServerCertificateResponse,
  GetServerCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(784, __c49, 0) as any as S.Schema<GetServerCertificateRequest>,
  output: __S(786, __c49, 2) as any as S.Schema<GetServerCertificateResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetServerCertificate",
  telemetry: TELEMETRY,
  span: "GetServerCertificate",
}));

export type GetServiceLastAccessedDetailsError =
  | InvalidInputException
  | NoSuchEntityException
  | CommonErrors;
/**
 * Retrieves a service last accessed report that was created using the
 * `GenerateServiceLastAccessedDetails` operation. You can use the
 * `JobId` parameter in `GetServiceLastAccessedDetails` to
 * retrieve the status of your report job. When the report is complete, you can retrieve
 * the generated report. The report includes a list of Amazon Web Services services that the resource
 * (user, group, role, or managed policy) can access.
 *
 * Service last accessed data does not use other policy types when determining
 * whether a resource could access a service. These other policy types include
 * resource-based policies, access control lists, Organizations policies, IAM permissions
 * boundaries, and STS assume role policies. It only applies permissions policy
 * logic. For more about the evaluation of policy types, see Evaluating policies in the
 * *IAM User Guide*.
 *
 * For each service that the resource could access using permissions policies, the
 * operation returns details about the most recent access attempt. If there was no attempt,
 * the service is listed without details about the most recent attempt to access the
 * service. If the operation fails, the `GetServiceLastAccessedDetails`
 * operation returns the reason that it failed.
 *
 * The `GetServiceLastAccessedDetails` operation returns a list of services.
 * This list includes the number of entities that have attempted to access the service and
 * the date and time of the last attempt. It also returns the ARN of the following entity,
 * depending on the resource ARN that you used to generate the report:
 *
 * - **User** - Returns the user ARN that you
 * used to generate the report
 *
 * - **Group** - Returns the ARN of the group
 * member (user) that last attempted to access the service
 *
 * - **Role** - Returns the role ARN that you
 * used to generate the report
 *
 * - **Policy** - Returns the ARN of the user
 * or role that last used the policy to attempt to access the service
 *
 * By default, the list is sorted by service namespace.
 *
 * If you specified `ACTION_LEVEL` granularity when you generated the report,
 * this operation returns service and action last accessed data. This includes the most
 * recent access attempt for each tracked action within a service. Otherwise, this
 * operation returns only service data.
 *
 * For more information about service and action last accessed data, see Reducing permissions using service last accessed data in the
 * *IAM User Guide*.
 */
export const getServiceLastAccessedDetails: API.OperationMethod<
  GetServiceLastAccessedDetailsRequest & RegionInput,
  GetServiceLastAccessedDetailsResponse,
  GetServiceLastAccessedDetailsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(816, __c51, 0) as any as S.Schema<GetServiceLastAccessedDetailsRequest>,
  output: __S(821, __c51, 5) as any as S.Schema<GetServiceLastAccessedDetailsResponse>,
  errors: [InvalidInputException, NoSuchEntityException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetServiceLastAccessedDetails",
  telemetry: TELEMETRY,
  span: "GetServiceLastAccessedDetails",
}));

export type GetServiceLastAccessedDetailsWithEntitiesError =
  | InvalidInputException
  | NoSuchEntityException
  | CommonErrors;
/**
 * After you generate a group or policy report using the
 * `GenerateServiceLastAccessedDetails` operation, you can use the
 * `JobId` parameter in
 * `GetServiceLastAccessedDetailsWithEntities`. This operation retrieves the
 * status of your report job and a list of entities that could have used group or policy
 * permissions to access the specified service.
 *
 * - **Group** - For a group report, this
 * operation returns a list of users in the group that could have used the group's
 * policies in an attempt to access the service.
 *
 * - **Policy** - For a policy report, this
 * operation returns a list of entities (users or roles) that could have used the
 * policy in an attempt to access the service.
 *
 * You can also use this operation for user or role reports to retrieve details about
 * those entities.
 *
 * If the operation fails, the `GetServiceLastAccessedDetailsWithEntities`
 * operation returns the reason that it failed.
 *
 * By default, the list of associated entities is sorted by date, with the most recent
 * access listed first.
 */
export const getServiceLastAccessedDetailsWithEntities: API.OperationMethod<
  GetServiceLastAccessedDetailsWithEntitiesRequest & RegionInput,
  GetServiceLastAccessedDetailsWithEntitiesResponse,
  GetServiceLastAccessedDetailsWithEntitiesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(832, __c52, 0) as any as S.Schema<GetServiceLastAccessedDetailsWithEntitiesRequest>,
  output: __S(836, __c52, 4) as any as S.Schema<GetServiceLastAccessedDetailsWithEntitiesResponse>,
  errors: [InvalidInputException, NoSuchEntityException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetServiceLastAccessedDetailsWithEntities",
  telemetry: TELEMETRY,
  span: "GetServiceLastAccessedDetailsWithEntities",
}));

export type GetServiceLinkedRoleDeletionStatusError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Retrieves the status of your service-linked role deletion. After you use DeleteServiceLinkedRole to submit a service-linked role for deletion, you
 * can use the `DeletionTaskId` parameter in
 * `GetServiceLinkedRoleDeletionStatus` to check the status of the deletion.
 * If the deletion fails, this operation returns the reason that it failed, if that
 * information is returned by the service.
 */
export const getServiceLinkedRoleDeletionStatus: API.OperationMethod<
  GetServiceLinkedRoleDeletionStatusRequest & RegionInput,
  GetServiceLinkedRoleDeletionStatusResponse,
  GetServiceLinkedRoleDeletionStatusError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(848, __c53, 0) as any as S.Schema<GetServiceLinkedRoleDeletionStatusRequest>,
  output: __S(853, __c53, 5) as any as S.Schema<GetServiceLinkedRoleDeletionStatusResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetServiceLinkedRoleDeletionStatus",
  telemetry: TELEMETRY,
  span: "GetServiceLinkedRoleDeletionStatus",
}));

export type GetSSHPublicKeyError =
  | NoSuchEntityException
  | UnrecognizedPublicKeyEncodingException
  | CommonErrors;
/**
 * Retrieves the specified SSH public key, including metadata about the key.
 *
 * The SSH public key retrieved by this operation is used only for authenticating the
 * associated IAM user to an CodeCommit repository. For more information about using SSH keys
 * to authenticate to an CodeCommit repository, see Set up CodeCommit for SSH
 * connections in the *CodeCommit User Guide*.
 */
export const getSSHPublicKey: API.OperationMethod<
  GetSSHPublicKeyRequest & RegionInput,
  GetSSHPublicKeyResponse,
  GetSSHPublicKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(864, __c54, 0) as any as S.Schema<GetSSHPublicKeyRequest>,
  output: __S(865, __c54, 1) as any as S.Schema<GetSSHPublicKeyResponse>,
  errors: [NoSuchEntityException, UnrecognizedPublicKeyEncodingException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSSHPublicKey",
  telemetry: TELEMETRY,
  span: "GetSSHPublicKey",
}));

export type GetUserError = NoSuchEntityException | ServiceFailureException | CommonErrors;
/**
 * Retrieves information about the specified IAM user, including the user's creation
 * date, path, unique ID, and ARN.
 *
 * If you do not specify a user name, IAM determines the user name implicitly based on
 * the Amazon Web Services access key ID used to sign the request to this operation.
 */
export const getUser: API.OperationMethod<
  GetUserRequest & RegionInput,
  GetUserResponse,
  GetUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(896, __c56, 0) as any as S.Schema<GetUserRequest>,
  output: __S(897, __c56, 1) as any as S.Schema<GetUserResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetUser",
  telemetry: TELEMETRY,
  span: "GetUser",
}));

export type GetUserPolicyError = NoSuchEntityException | ServiceFailureException | CommonErrors;
/**
 * Retrieves the specified inline policy document that is embedded in the specified IAM
 * user.
 *
 * Policies returned by this operation are URL-encoded compliant
 * with RFC 3986. You can use a URL
 * decoding method to convert the policy back to plain JSON text. For example, if you use Java, you
 * can use the `decode` method of the `java.net.URLDecoder` utility class in
 * the Java SDK. Other languages and SDKs provide similar functionality, and some SDKs do this decoding
 * automatically.
 *
 * An IAM user can also have managed policies attached to it. To retrieve a managed
 * policy document that is attached to a user, use GetPolicy to determine the
 * policy's default version. Then use GetPolicyVersion to
 * retrieve the policy document.
 *
 * For more information about policies, see Managed policies and inline
 * policies in the *IAM User Guide*.
 */
export const getUserPolicy: API.OperationMethod<
  GetUserPolicyRequest & RegionInput,
  GetUserPolicyResponse,
  GetUserPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(912, __c57, 0) as any as S.Schema<GetUserPolicyRequest>,
  output: __S(913, __c57, 1) as any as S.Schema<GetUserPolicyResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetUserPolicy",
  telemetry: TELEMETRY,
  span: "GetUserPolicy",
}));

export type GetWorkloadIdentityProviderError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Retrieves a workload identity provider by ARN, including its tags and its outbound
 * signers.
 */
export const getWorkloadIdentityProvider: API.OperationMethod<
  GetWorkloadIdentityProviderRequest & RegionInput,
  GetWorkloadIdentityProviderResponse,
  GetWorkloadIdentityProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(928, __c58, 0) as any as S.Schema<GetWorkloadIdentityProviderRequest>,
  output: __S(929, __c58, 1) as any as S.Schema<GetWorkloadIdentityProviderResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetWorkloadIdentityProvider",
  telemetry: TELEMETRY,
  span: "GetWorkloadIdentityProvider",
}));

export type GetWorkloadIdentityProviderDeletionStatusError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Reads the status of the deletion whose identifier DeleteWorkloadIdentityProvider returned. Only the account that sent the
 * delete can read it, and only until the identifier expires.
 */
export const getWorkloadIdentityProviderDeletionStatus: API.OperationMethod<
  GetWorkloadIdentityProviderDeletionStatusRequest & RegionInput,
  GetWorkloadIdentityProviderDeletionStatusResponse,
  GetWorkloadIdentityProviderDeletionStatusError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(944, __c59, 0) as any as S.Schema<GetWorkloadIdentityProviderDeletionStatusRequest>,
  output: __S(945, __c59, 1) as any as S.Schema<GetWorkloadIdentityProviderDeletionStatusResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetWorkloadIdentityProviderDeletionStatus",
  telemetry: TELEMETRY,
  span: "GetWorkloadIdentityProviderDeletionStatus",
}));

export type GetWorkloadIdentityProviderResourcePolicyError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Reads the resource policy on a workload identity provider.
 *
 * `NoSuchEntityException` covers both a provider that does not exist and a
 * provider that has no resource policy.
 */
export const getWorkloadIdentityProviderResourcePolicy: API.OperationMethod<
  GetWorkloadIdentityProviderResourcePolicyRequest & RegionInput,
  GetWorkloadIdentityProviderResourcePolicyResponse,
  GetWorkloadIdentityProviderResourcePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(960, __c60, 0) as any as S.Schema<GetWorkloadIdentityProviderResourcePolicyRequest>,
  output: __S(961, __c60, 1) as any as S.Schema<GetWorkloadIdentityProviderResourcePolicyResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetWorkloadIdentityProviderResourcePolicy",
  telemetry: TELEMETRY,
  span: "GetWorkloadIdentityProviderResourcePolicy",
}));

export type GetWorkloadIdentityTemplateError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Retrieves a workload identity template, including its tags, addressed by its own ARN
 * rather than by any name.
 *
 * The attestation policy is deliberately not returned here. It is read through GetWorkloadIdentityTemplateAttestationPolicy, so a principal that is
 * granted the template read does not thereby learn what the template will attest.
 */
export const getWorkloadIdentityTemplate: API.OperationMethod<
  GetWorkloadIdentityTemplateRequest & RegionInput,
  GetWorkloadIdentityTemplateResponse,
  GetWorkloadIdentityTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(976, __c61, 0) as any as S.Schema<GetWorkloadIdentityTemplateRequest>,
  output: __S(977, __c61, 1) as any as S.Schema<GetWorkloadIdentityTemplateResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetWorkloadIdentityTemplate",
  telemetry: TELEMETRY,
  span: "GetWorkloadIdentityTemplate",
}));

export type GetWorkloadIdentityTemplateAttestationPolicyError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Retrieves a workload identity template's attestation policy.
 *
 * `NoSuchEntityException` covers both a template that does not exist and a
 * template that holds no policy.
 */
export const getWorkloadIdentityTemplateAttestationPolicy: API.OperationMethod<
  GetWorkloadIdentityTemplateAttestationPolicyRequest & RegionInput,
  GetWorkloadIdentityTemplateAttestationPolicyResponse,
  GetWorkloadIdentityTemplateAttestationPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(992, __c62, 0) as any as S.Schema<GetWorkloadIdentityTemplateAttestationPolicyRequest>,
  output: __S(
    993,
    __c62,
    1,
  ) as any as S.Schema<GetWorkloadIdentityTemplateAttestationPolicyResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetWorkloadIdentityTemplateAttestationPolicy",
  telemetry: TELEMETRY,
  span: "GetWorkloadIdentityTemplateAttestationPolicy",
}));

export type ListAccessKeysError = NoSuchEntityException | ServiceFailureException | CommonErrors;
/**
 * Returns information about the access key IDs associated with the specified IAM user.
 * If there is none, the operation returns an empty list.
 *
 * Although each user is limited to a small number of keys, you can still paginate the
 * results using the `MaxItems` and `Marker` parameters.
 *
 * If the `UserName` is not specified, the user name is determined implicitly
 * based on the Amazon Web Services access key ID used to sign the request. If a temporary access key is
 * used, then `UserName` is required. If a long-term key is assigned to the
 * user, then `UserName` is not required.
 *
 * This operation works for access keys under the Amazon Web Services account. If the Amazon Web Services account has
 * no associated users, the root user returns it's own access key IDs by running this
 * command.
 *
 * To ensure the security of your Amazon Web Services account, the secret access key is accessible
 * only during key and user creation.
 */
export const listAccessKeys: API.PaginatedOperationMethod<
  ListAccessKeysRequest & RegionInput,
  ListAccessKeysResponse,
  ListAccessKeysError,
  Credentials | HttpClient.HttpClient,
  AccessKeyMetadata
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1008, __c63, 0) as any as S.Schema<ListAccessKeysRequest>,
  output: __S(1011, __c63, 3) as any as S.Schema<ListAccessKeysResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAccessKeys",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "AccessKeyMetadata",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAccessKeys",
})) as any;

export type ListAccountAliasesError = ServiceFailureException | CommonErrors;
/**
 * Lists the account alias associated with the Amazon Web Services account (Note: you can have only
 * one). For information about using an Amazon Web Services account alias, see Creating,
 * deleting, and listing an Amazon Web Services account alias in the
 * *IAM User Guide*.
 */
export const listAccountAliases: API.PaginatedOperationMethod<
  ListAccountAliasesRequest & RegionInput,
  ListAccountAliasesResponse,
  ListAccountAliasesError,
  Credentials | HttpClient.HttpClient,
  AccountAliasType
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1024, __c64, 0) as any as S.Schema<ListAccountAliasesRequest>,
  output: __S(1026, __c64, 2) as any as S.Schema<ListAccountAliasesResponse>,
  errors: [ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAccountAliases",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "AccountAliases",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAccountAliases",
})) as any;

export type ListAttachedGroupPoliciesError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Lists all managed policies that are attached to the specified IAM group.
 *
 * An IAM group can also have inline policies embedded with it. To list the inline
 * policies for a group, use ListGroupPolicies.
 * For information about policies, see Managed policies and inline
 * policies in the *IAM User Guide*.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters. You can use the `PathPrefix` parameter to limit the list of
 * policies to only those matching the specified path prefix. If there are no policies
 * attached to the specified group (or none that match the specified path prefix), the
 * operation returns an empty list.
 */
export const listAttachedGroupPolicies: API.PaginatedOperationMethod<
  ListAttachedGroupPoliciesRequest & RegionInput,
  ListAttachedGroupPoliciesResponse,
  ListAttachedGroupPoliciesError,
  Credentials | HttpClient.HttpClient,
  AttachedPolicy
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1040, __c65, 0) as any as S.Schema<ListAttachedGroupPoliciesRequest>,
  output: __S(1041, __c65, 1) as any as S.Schema<ListAttachedGroupPoliciesResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAttachedGroupPolicies",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "AttachedPolicies",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAttachedGroupPolicies",
})) as any;

export type ListAttachedRolePoliciesError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Lists all managed policies that are attached to the specified IAM role.
 *
 * An IAM role can also have inline policies embedded with it. To list the inline
 * policies for a role, use ListRolePolicies.
 * For information about policies, see Managed policies and inline
 * policies in the *IAM User Guide*.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters. You can use the `PathPrefix` parameter to limit the list of
 * policies to only those matching the specified path prefix. If there are no policies
 * attached to the specified role (or none that match the specified path prefix), the
 * operation returns an empty list.
 */
export const listAttachedRolePolicies: API.PaginatedOperationMethod<
  ListAttachedRolePoliciesRequest & RegionInput,
  ListAttachedRolePoliciesResponse,
  ListAttachedRolePoliciesError,
  Credentials | HttpClient.HttpClient,
  AttachedPolicy
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1056, __c66, 0) as any as S.Schema<ListAttachedRolePoliciesRequest>,
  output: __S(1057, __c66, 1) as any as S.Schema<ListAttachedRolePoliciesResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAttachedRolePolicies",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "AttachedPolicies",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAttachedRolePolicies",
})) as any;

export type ListAttachedUserPoliciesError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Lists all managed policies that are attached to the specified IAM user.
 *
 * An IAM user can also have inline policies embedded with it. To list the inline
 * policies for a user, use ListUserPolicies.
 * For information about policies, see Managed policies and inline
 * policies in the *IAM User Guide*.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters. You can use the `PathPrefix` parameter to limit the list of
 * policies to only those matching the specified path prefix. If there are no policies
 * attached to the specified group (or none that match the specified path prefix), the
 * operation returns an empty list.
 */
export const listAttachedUserPolicies: API.PaginatedOperationMethod<
  ListAttachedUserPoliciesRequest & RegionInput,
  ListAttachedUserPoliciesResponse,
  ListAttachedUserPoliciesError,
  Credentials | HttpClient.HttpClient,
  AttachedPolicy
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1072, __c67, 0) as any as S.Schema<ListAttachedUserPoliciesRequest>,
  output: __S(1073, __c67, 1) as any as S.Schema<ListAttachedUserPoliciesResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAttachedUserPolicies",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "AttachedPolicies",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAttachedUserPolicies",
})) as any;

export type ListDelegationRequestsError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Lists delegation requests based on the specified criteria.
 *
 * If a delegation request has no owner, even if it is assigned to a specific account, it will not be part of the
 * `ListDelegationRequests` output for that account.
 *
 * For more details, see
 *
 * Managing Permissions for Delegation Requests.
 */
export const listDelegationRequests: API.OperationMethod<
  ListDelegationRequestsRequest & RegionInput,
  ListDelegationRequestsResponse,
  ListDelegationRequestsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1088, __c68, 0) as any as S.Schema<ListDelegationRequestsRequest>,
  output: __S(1090, __c68, 2) as any as S.Schema<ListDelegationRequestsResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDelegationRequests",
  telemetry: TELEMETRY,
  span: "ListDelegationRequests",
}));

export type ListEntitiesForPolicyError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Lists all IAM users, groups, and roles that the specified managed policy is attached
 * to.
 *
 * You can use the optional `EntityFilter` parameter to limit the results to a
 * particular type of entity (users, groups, or roles). For example, to list only the roles
 * that are attached to the specified policy, set `EntityFilter` to
 * `Role`.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters.
 */
export const listEntitiesForPolicy: API.PaginatedOperationMethod<
  ListEntitiesForPolicyRequest & RegionInput,
  ListEntitiesForPolicyResponse,
  ListEntitiesForPolicyError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1104, __c69, 0) as any as S.Schema<ListEntitiesForPolicyRequest>,
  output: __S(1111, __c69, 7) as any as S.Schema<ListEntitiesForPolicyResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListEntitiesForPolicy",
  pagination: { inputToken: "Marker", outputToken: "Marker", pageSize: "MaxItems" } as const,
  telemetry: TELEMETRY,
  span: "ListEntitiesForPolicy",
})) as any;

export type ListGroupPoliciesError = NoSuchEntityException | ServiceFailureException | CommonErrors;
/**
 * Lists the names of the inline policies that are embedded in the specified IAM
 * group.
 *
 * An IAM group can also have managed policies attached to it. To list the managed
 * policies that are attached to a group, use ListAttachedGroupPolicies. For more information about policies, see Managed
 * policies and inline policies in the
 * *IAM User Guide*.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters. If there are no inline policies embedded with the specified group, the
 * operation returns an empty list.
 */
export const listGroupPolicies: API.PaginatedOperationMethod<
  ListGroupPoliciesRequest & RegionInput,
  ListGroupPoliciesResponse,
  ListGroupPoliciesError,
  Credentials | HttpClient.HttpClient,
  PolicyNameType
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1120, __c70, 0) as any as S.Schema<ListGroupPoliciesRequest>,
  output: __S(1121, __c70, 1) as any as S.Schema<ListGroupPoliciesResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListGroupPolicies",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "PolicyNames",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGroupPolicies",
})) as any;

export type ListGroupsError = ServiceFailureException | CommonErrors;
/**
 * Lists the IAM groups that have the specified path prefix.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters.
 */
export const listGroups: API.PaginatedOperationMethod<
  ListGroupsRequest & RegionInput,
  ListGroupsResponse,
  ListGroupsError,
  Credentials | HttpClient.HttpClient,
  Group
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1152, __c72, 0) as any as S.Schema<ListGroupsRequest>,
  output: __S(1153, __c72, 1) as any as S.Schema<ListGroupsResponse>,
  errors: [ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListGroups",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Groups",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGroups",
})) as any;

export type ListGroupsForUserError = NoSuchEntityException | ServiceFailureException | CommonErrors;
/**
 * Lists the IAM groups that the specified IAM user belongs to.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters.
 */
export const listGroupsForUser: API.PaginatedOperationMethod<
  ListGroupsForUserRequest & RegionInput,
  ListGroupsForUserResponse,
  ListGroupsForUserError,
  Credentials | HttpClient.HttpClient,
  Group
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1184, __c74, 0) as any as S.Schema<ListGroupsForUserRequest>,
  output: __S(1185, __c74, 1) as any as S.Schema<ListGroupsForUserResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListGroupsForUser",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Groups",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGroupsForUser",
})) as any;

export type ListInstanceProfilesError = ServiceFailureException | CommonErrors;
/**
 * Lists the instance profiles that have the specified path prefix. If there are none,
 * the operation returns an empty list. For more information about instance profiles, see
 * Using
 * instance profiles in the *IAM User Guide*.
 *
 * IAM resource-listing operations return a subset of the available
 * attributes for the resource. For example, this operation does not return tags, even though they are an attribute of the returned object. To view all of the information for an instance profile, see
 * GetInstanceProfile.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters.
 */
export const listInstanceProfiles: API.PaginatedOperationMethod<
  ListInstanceProfilesRequest & RegionInput,
  ListInstanceProfilesResponse,
  ListInstanceProfilesError,
  Credentials | HttpClient.HttpClient,
  InstanceProfile
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1200, __c75, 0) as any as S.Schema<ListInstanceProfilesRequest>,
  output: __S(1201, __c75, 1) as any as S.Schema<ListInstanceProfilesResponse>,
  errors: [ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListInstanceProfiles",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "InstanceProfiles",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListInstanceProfiles",
})) as any;

export type ListInstanceProfilesForRoleError =
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Lists the instance profiles that have the specified associated IAM role. If there
 * are none, the operation returns an empty list. For more information about instance
 * profiles, go to Using
 * instance profiles in the *IAM User Guide*.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters.
 */
export const listInstanceProfilesForRole: API.PaginatedOperationMethod<
  ListInstanceProfilesForRoleRequest & RegionInput,
  ListInstanceProfilesForRoleResponse,
  ListInstanceProfilesForRoleError,
  Credentials | HttpClient.HttpClient,
  InstanceProfile
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1216, __c76, 0) as any as S.Schema<ListInstanceProfilesForRoleRequest>,
  output: __S(1217, __c76, 1) as any as S.Schema<ListInstanceProfilesForRoleResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListInstanceProfilesForRole",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "InstanceProfiles",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListInstanceProfilesForRole",
})) as any;

export type ListInstanceProfileTagsError =
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Lists the tags that are attached to the specified IAM instance profile. The returned list of tags is sorted by tag key.
 * For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 */
export const listInstanceProfileTags: API.PaginatedOperationMethod<
  ListInstanceProfileTagsRequest & RegionInput,
  ListInstanceProfileTagsResponse,
  ListInstanceProfileTagsError,
  Credentials | HttpClient.HttpClient,
  Tag
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1232, __c77, 0) as any as S.Schema<ListInstanceProfileTagsRequest>,
  output: __S(1233, __c77, 1) as any as S.Schema<ListInstanceProfileTagsResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListInstanceProfileTags",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Tags",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListInstanceProfileTags",
})) as any;

export type ListMFADevicesError = NoSuchEntityException | ServiceFailureException | CommonErrors;
/**
 * Lists the MFA devices for an IAM user. If the request includes a IAM user name,
 * then this operation lists all the MFA devices associated with the specified user. If you
 * do not specify a user name, IAM determines the user name implicitly based on the Amazon Web Services
 * access key ID signing the request for this operation.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters.
 */
export const listMFADevices: API.PaginatedOperationMethod<
  ListMFADevicesRequest & RegionInput,
  ListMFADevicesResponse,
  ListMFADevicesError,
  Credentials | HttpClient.HttpClient,
  MFADevice
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1248, __c78, 0) as any as S.Schema<ListMFADevicesRequest>,
  output: __S(1251, __c78, 3) as any as S.Schema<ListMFADevicesResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListMFADevices",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "MFADevices",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListMFADevices",
})) as any;

export type ListMFADeviceTagsError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Lists the tags that are attached to the specified IAM virtual multi-factor authentication (MFA) device. The returned list of tags is
 * sorted by tag key. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 */
export const listMFADeviceTags: API.PaginatedOperationMethod<
  ListMFADeviceTagsRequest & RegionInput,
  ListMFADeviceTagsResponse,
  ListMFADeviceTagsError,
  Credentials | HttpClient.HttpClient,
  Tag
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1264, __c79, 0) as any as S.Schema<ListMFADeviceTagsRequest>,
  output: __S(1265, __c79, 1) as any as S.Schema<ListMFADeviceTagsResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListMFADeviceTags",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Tags",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListMFADeviceTags",
})) as any;

export type ListOpenIDConnectProvidersError = ServiceFailureException | CommonErrors;
/**
 * Lists information about the IAM OpenID Connect (OIDC) provider resource objects
 * defined in the Amazon Web Services account.
 *
 * IAM resource-listing operations return a subset of the available
 * attributes for the resource. For example, this operation does not return tags, even though they are an attribute of the returned object. To view all of the information for an OIDC provider, see GetOpenIDConnectProvider.
 */
export const listOpenIDConnectProviders: API.OperationMethod<
  ListOpenIDConnectProvidersRequest & RegionInput,
  ListOpenIDConnectProvidersResponse,
  ListOpenIDConnectProvidersError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1280, __c80, 0) as any as S.Schema<ListOpenIDConnectProvidersRequest>,
  output: __S(1283, __c80, 3) as any as S.Schema<ListOpenIDConnectProvidersResponse>,
  errors: [ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListOpenIDConnectProviders",
  telemetry: TELEMETRY,
  span: "ListOpenIDConnectProviders",
}));

export type ListOpenIDConnectProviderTagsError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Lists the tags that are attached to the specified OpenID Connect (OIDC)-compatible
 * identity provider. The returned list of tags is sorted by tag key. For more information, see About web identity
 * federation.
 *
 * For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 */
export const listOpenIDConnectProviderTags: API.PaginatedOperationMethod<
  ListOpenIDConnectProviderTagsRequest & RegionInput,
  ListOpenIDConnectProviderTagsResponse,
  ListOpenIDConnectProviderTagsError,
  Credentials | HttpClient.HttpClient,
  Tag
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1296, __c81, 0) as any as S.Schema<ListOpenIDConnectProviderTagsRequest>,
  output: __S(1297, __c81, 1) as any as S.Schema<ListOpenIDConnectProviderTagsResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListOpenIDConnectProviderTags",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Tags",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListOpenIDConnectProviderTags",
})) as any;

export type ListOrganizationsFeaturesError =
  | AccountNotManagementOrDelegatedAdministratorException
  | OrganizationNotFoundException
  | OrganizationNotInAllFeaturesModeException
  | ServiceAccessNotEnabledException
  | CommonErrors;
/**
 * Lists the centralized root access features enabled for your organization. For more
 * information, see Centrally manage root access for member accounts.
 */
export const listOrganizationsFeatures: API.OperationMethod<
  ListOrganizationsFeaturesRequest & RegionInput,
  ListOrganizationsFeaturesResponse,
  ListOrganizationsFeaturesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1312, __c82, 0) as any as S.Schema<ListOrganizationsFeaturesRequest>,
  output: __S(1313, __c82, 1) as any as S.Schema<ListOrganizationsFeaturesResponse>,
  errors: [
    AccountNotManagementOrDelegatedAdministratorException,
    OrganizationNotFoundException,
    OrganizationNotInAllFeaturesModeException,
    ServiceAccessNotEnabledException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListOrganizationsFeatures",
  telemetry: TELEMETRY,
  span: "ListOrganizationsFeatures",
}));

export type ListPoliciesError = ServiceFailureException | CommonErrors;
/**
 * Lists all the managed policies that are available in your Amazon Web Services account, including
 * your own customer-defined managed policies and all Amazon Web Services managed policies.
 *
 * You can filter the list of policies that is returned using the optional
 * `OnlyAttached`, `Scope`, and `PathPrefix`
 * parameters. For example, to list only the customer managed policies in your Amazon Web Services
 * account, set `Scope` to `Local`. To list only Amazon Web Services managed
 * policies, set `Scope` to `AWS`.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters.
 *
 * For more information about managed policies, see Managed policies and inline
 * policies in the *IAM User Guide*.
 *
 * IAM resource-listing operations return a subset of the available
 * attributes for the resource. For example, this operation does not return tags, even though they are an attribute of the returned object. To view all of the information for a customer manged policy, see
 * GetPolicy.
 */
export const listPolicies: API.PaginatedOperationMethod<
  ListPoliciesRequest & RegionInput,
  ListPoliciesResponse,
  ListPoliciesError,
  Credentials | HttpClient.HttpClient,
  Policy
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1328, __c83, 0) as any as S.Schema<ListPoliciesRequest>,
  output: __S(1330, __c83, 2) as any as S.Schema<ListPoliciesResponse>,
  errors: [ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPolicies",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Policies",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPolicies",
})) as any;

export type ListPoliciesGrantingServiceAccessError =
  | InvalidInputException
  | NoSuchEntityException
  | CommonErrors;
/**
 * Retrieves a list of policies that the IAM identity (user, group, or role) can use to
 * access each specified service.
 *
 * This operation does not use other policy types when determining whether a resource
 * could access a service. These other policy types include resource-based policies,
 * access control lists, Organizations policies, IAM permissions boundaries, and STS
 * assume role policies. It only applies permissions policy logic. For more about the
 * evaluation of policy types, see Evaluating policies in the
 * *IAM User Guide*.
 *
 * The list of policies returned by the operation depends on the ARN of the identity that
 * you provide.
 *
 * - **User** - The list of policies includes
 * the managed and inline policies that are attached to the user directly. The list
 * also includes any additional managed and inline policies that are attached to
 * the group to which the user belongs.
 *
 * - **Group** - The list of policies includes
 * only the managed and inline policies that are attached to the group directly.
 * Policies that are attached to the group's user are not included.
 *
 * - **Role** - The list of policies includes
 * only the managed and inline policies that are attached to the role.
 *
 * For each managed policy, this operation returns the ARN and policy name. For each
 * inline policy, it returns the policy name and the entity to which it is attached. Inline
 * policies do not have an ARN. For more information about these policy types, see Managed policies and inline policies in the
 * *IAM User Guide*.
 *
 * Policies that are attached to users and roles as permissions boundaries are not
 * returned. To view which managed policy is currently used to set the permissions boundary
 * for a user or role, use the GetUser or GetRole
 * operations.
 */
export const listPoliciesGrantingServiceAccess: API.OperationMethod<
  ListPoliciesGrantingServiceAccessRequest & RegionInput,
  ListPoliciesGrantingServiceAccessResponse,
  ListPoliciesGrantingServiceAccessError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1345, __c84, 1) as any as S.Schema<ListPoliciesGrantingServiceAccessRequest>,
  output: __S(1350, __c84, 6) as any as S.Schema<ListPoliciesGrantingServiceAccessResponse>,
  errors: [InvalidInputException, NoSuchEntityException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPoliciesGrantingServiceAccess",
  telemetry: TELEMETRY,
  span: "ListPoliciesGrantingServiceAccess",
}));

export type ListPolicyTagsError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Lists the tags that are attached to the specified IAM customer managed policy.
 * The returned list of tags is sorted by tag key. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 */
export const listPolicyTags: API.PaginatedOperationMethod<
  ListPolicyTagsRequest & RegionInput,
  ListPolicyTagsResponse,
  ListPolicyTagsError,
  Credentials | HttpClient.HttpClient,
  Tag
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1360, __c85, 0) as any as S.Schema<ListPolicyTagsRequest>,
  output: __S(1361, __c85, 1) as any as S.Schema<ListPolicyTagsResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPolicyTags",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Tags",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPolicyTags",
})) as any;

export type ListPolicyVersionsError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Lists information about the versions of the specified managed policy, including the
 * version that is currently set as the policy's default version.
 *
 * For more information about managed policies, see Managed policies and inline
 * policies in the *IAM User Guide*.
 */
export const listPolicyVersions: API.PaginatedOperationMethod<
  ListPolicyVersionsRequest & RegionInput,
  ListPolicyVersionsResponse,
  ListPolicyVersionsError,
  Credentials | HttpClient.HttpClient,
  PolicyVersion
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1376, __c86, 0) as any as S.Schema<ListPolicyVersionsRequest>,
  output: __S(1377, __c86, 1) as any as S.Schema<ListPolicyVersionsResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPolicyVersions",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Versions",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPolicyVersions",
})) as any;

export type ListRolePoliciesError = NoSuchEntityException | ServiceFailureException | CommonErrors;
/**
 * Lists the names of the inline policies that are embedded in the specified IAM
 * role.
 *
 * An IAM role can also have managed policies attached to it. To list the managed
 * policies that are attached to a role, use ListAttachedRolePolicies. For more information about policies, see Managed
 * policies and inline policies in the
 * *IAM User Guide*.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters. If there are no inline policies embedded with the specified role, the
 * operation returns an empty list.
 */
export const listRolePolicies: API.PaginatedOperationMethod<
  ListRolePoliciesRequest & RegionInput,
  ListRolePoliciesResponse,
  ListRolePoliciesError,
  Credentials | HttpClient.HttpClient,
  PolicyNameType
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1392, __c87, 0) as any as S.Schema<ListRolePoliciesRequest>,
  output: __S(1393, __c87, 1) as any as S.Schema<ListRolePoliciesResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRolePolicies",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "PolicyNames",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRolePolicies",
})) as any;

export type ListRolesError = ServiceFailureException | CommonErrors;
/**
 * Lists the IAM roles that have the specified path prefix. If there are none, the
 * operation returns an empty list. For more information about roles, see IAM roles in the
 * *IAM User Guide*.
 *
 * IAM resource-listing operations return a subset of the available
 * attributes for the resource. This operation does not return the following attributes, even though they are an attribute of the returned object:
 *
 * - PermissionsBoundary
 *
 * - RoleLastUsed
 *
 * - Tags
 *
 * To view all of the information for a role, see GetRole.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters.
 */
export const listRoles: API.PaginatedOperationMethod<
  ListRolesRequest & RegionInput,
  ListRolesResponse,
  ListRolesError,
  Credentials | HttpClient.HttpClient,
  Role
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1408, __c88, 0) as any as S.Schema<ListRolesRequest>,
  output: __S(1409, __c88, 1) as any as S.Schema<ListRolesResponse>,
  errors: [ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRoles",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Roles",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRoles",
})) as any;

export type ListRoleTagsError = NoSuchEntityException | ServiceFailureException | CommonErrors;
/**
 * Lists the tags that are attached to the specified role. The returned list of tags is
 * sorted by tag key. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 */
export const listRoleTags: API.PaginatedOperationMethod<
  ListRoleTagsRequest & RegionInput,
  ListRoleTagsResponse,
  ListRoleTagsError,
  Credentials | HttpClient.HttpClient,
  Tag
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1424, __c89, 0) as any as S.Schema<ListRoleTagsRequest>,
  output: __S(1425, __c89, 1) as any as S.Schema<ListRoleTagsResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRoleTags",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Tags",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRoleTags",
})) as any;

export type ListSAMLProvidersError = ServiceFailureException | CommonErrors;
/**
 * Lists the SAML provider resource objects defined in IAM in the account.
 * IAM resource-listing operations return a subset of the available
 * attributes for the resource. For example, this operation does not return tags, even though they are an attribute of the returned object. To view all of the information for a SAML provider, see GetSAMLProvider.
 *
 * This operation requires Signature Version 4.
 */
export const listSAMLProviders: API.OperationMethod<
  ListSAMLProvidersRequest & RegionInput,
  ListSAMLProvidersResponse,
  ListSAMLProvidersError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1440, __c90, 0) as any as S.Schema<ListSAMLProvidersRequest>,
  output: __S(1443, __c90, 3) as any as S.Schema<ListSAMLProvidersResponse>,
  errors: [ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSAMLProviders",
  telemetry: TELEMETRY,
  span: "ListSAMLProviders",
}));

export type ListSAMLProviderTagsError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Lists the tags that are attached to the specified Security Assertion Markup Language
 * (SAML) identity provider. The returned list of tags is sorted by tag key. For more information, see About SAML 2.0-based
 * federation.
 *
 * For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 */
export const listSAMLProviderTags: API.PaginatedOperationMethod<
  ListSAMLProviderTagsRequest & RegionInput,
  ListSAMLProviderTagsResponse,
  ListSAMLProviderTagsError,
  Credentials | HttpClient.HttpClient,
  Tag
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1456, __c91, 0) as any as S.Schema<ListSAMLProviderTagsRequest>,
  output: __S(1457, __c91, 1) as any as S.Schema<ListSAMLProviderTagsResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSAMLProviderTags",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Tags",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSAMLProviderTags",
})) as any;

export type ListServerCertificatesError = ServiceFailureException | CommonErrors;
/**
 * Lists the server certificates stored in IAM that have the specified path prefix. If
 * none exist, the operation returns an empty list.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters.
 *
 * For more information about working with server certificates, see Working
 * with server certificates in the *IAM User Guide*. This
 * topic also includes a list of Amazon Web Services services that can use the server certificates that
 * you manage with IAM.
 *
 * IAM resource-listing operations return a subset of the available
 * attributes for the resource. For example, this operation does not return tags, even though they are an attribute of the returned object. To view all of the information for a servercertificate, see
 * GetServerCertificate.
 */
export const listServerCertificates: API.PaginatedOperationMethod<
  ListServerCertificatesRequest & RegionInput,
  ListServerCertificatesResponse,
  ListServerCertificatesError,
  Credentials | HttpClient.HttpClient,
  ServerCertificateMetadata
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1472, __c92, 0) as any as S.Schema<ListServerCertificatesRequest>,
  output: __S(1474, __c92, 2) as any as S.Schema<ListServerCertificatesResponse>,
  errors: [ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListServerCertificates",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "ServerCertificateMetadataList",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListServerCertificates",
})) as any;

export type ListServerCertificateTagsError =
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Lists the tags that are attached to the specified IAM server certificate. The
 * returned list of tags is sorted by tag key. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 *
 * For certificates in a Region supported by Certificate Manager (ACM), we
 * recommend that you don't use IAM server certificates. Instead, use ACM to provision,
 * manage, and deploy your server certificates. For more information about IAM server
 * certificates, Working with server
 * certificates in the *IAM User Guide*.
 */
export const listServerCertificateTags: API.PaginatedOperationMethod<
  ListServerCertificateTagsRequest & RegionInput,
  ListServerCertificateTagsResponse,
  ListServerCertificateTagsError,
  Credentials | HttpClient.HttpClient,
  Tag
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1488, __c93, 0) as any as S.Schema<ListServerCertificateTagsRequest>,
  output: __S(1489, __c93, 1) as any as S.Schema<ListServerCertificateTagsResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListServerCertificateTags",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Tags",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListServerCertificateTags",
})) as any;

export type ListServiceSpecificCredentialsError =
  | NoSuchEntityException
  | ServiceNotSupportedException
  | RequestLimitExceeded
  | InvalidInput
  | CommonErrors;
/**
 * Returns information about the service-specific credentials associated with the
 * specified IAM user. If none exists, the operation returns an empty list. The
 * service-specific credentials returned by this operation are used only for authenticating
 * the IAM user to a specific service. For more information about using service-specific
 * credentials to authenticate to an Amazon Web Services service, refer to the following docs:
 *
 * - For service-specific credentials with CodeCommit, refer to IAM credentials for CodeCommit: Git credentials, SSH keys, and Amazon Web Services access
 * keys in the *IAM User Guide*.
 *
 * - For service-specific credentials with Amazon Keyspaces (for Apache Cassandra), refer to Use IAM with
 * Amazon Keyspaces (for Apache Cassandra) in the
 * *IAM User Guide*.
 *
 * - For services that support long-term API keys, refer to API
 * keys for Amazon Web Services services in the
 * *IAM User Guide*.
 */
export const listServiceSpecificCredentials: API.OperationMethod<
  ListServiceSpecificCredentialsRequest & RegionInput,
  ListServiceSpecificCredentialsResponse,
  ListServiceSpecificCredentialsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1504, __c94, 0) as any as S.Schema<ListServiceSpecificCredentialsRequest>,
  output: __S(1507, __c94, 3) as any as S.Schema<ListServiceSpecificCredentialsResponse>,
  errors: [NoSuchEntityException, ServiceNotSupportedException, RequestLimitExceeded, InvalidInput],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListServiceSpecificCredentials",
  telemetry: TELEMETRY,
  span: "ListServiceSpecificCredentials",
}));

export type ListSigningCertificatesError =
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Returns information about the signing certificates associated with the specified IAM
 * user. If none exists, the operation returns an empty list.
 *
 * Although each user is limited to a small number of signing certificates, you can still
 * paginate the results using the `MaxItems` and `Marker`
 * parameters.
 *
 * If the `UserName` field is not specified, the user name is determined
 * implicitly based on the Amazon Web Services access key ID used to sign the request for this operation.
 * This operation works for access keys under the Amazon Web Services account. Consequently, you can use
 * this operation to manage Amazon Web Services account root user credentials even if the Amazon Web Services account has no
 * associated users.
 */
export const listSigningCertificates: API.PaginatedOperationMethod<
  ListSigningCertificatesRequest & RegionInput,
  ListSigningCertificatesResponse,
  ListSigningCertificatesError,
  Credentials | HttpClient.HttpClient,
  SigningCertificate
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1520, __c95, 0) as any as S.Schema<ListSigningCertificatesRequest>,
  output: __S(1522, __c95, 2) as any as S.Schema<ListSigningCertificatesResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSigningCertificates",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Certificates",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSigningCertificates",
})) as any;

export type ListSSHPublicKeysError = NoSuchEntityException | CommonErrors;
/**
 * Returns information about the SSH public keys associated with the specified IAM
 * user. If none exists, the operation returns an empty list.
 *
 * The SSH public keys returned by this operation are used only for authenticating the
 * IAM user to an CodeCommit repository. For more information about using SSH keys to
 * authenticate to an CodeCommit repository, see Set up CodeCommit for
 * SSH connections in the *CodeCommit User Guide*.
 *
 * Although each user is limited to a small number of keys, you can still paginate the
 * results using the `MaxItems` and `Marker` parameters.
 */
export const listSSHPublicKeys: API.PaginatedOperationMethod<
  ListSSHPublicKeysRequest & RegionInput,
  ListSSHPublicKeysResponse,
  ListSSHPublicKeysError,
  Credentials | HttpClient.HttpClient,
  SSHPublicKeyMetadata
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1552, __c97, 0) as any as S.Schema<ListSSHPublicKeysRequest>,
  output: __S(1555, __c97, 3) as any as S.Schema<ListSSHPublicKeysResponse>,
  errors: [NoSuchEntityException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSSHPublicKeys",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "SSHPublicKeys",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSSHPublicKeys",
})) as any;

export type ListUserPoliciesError = NoSuchEntityException | ServiceFailureException | CommonErrors;
/**
 * Lists the names of the inline policies embedded in the specified IAM user.
 *
 * An IAM user can also have managed policies attached to it. To list the managed
 * policies that are attached to a user, use ListAttachedUserPolicies. For more information about policies, see Managed
 * policies and inline policies in the
 * *IAM User Guide*.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters. If there are no inline policies embedded with the specified user, the
 * operation returns an empty list.
 */
export const listUserPolicies: API.PaginatedOperationMethod<
  ListUserPoliciesRequest & RegionInput,
  ListUserPoliciesResponse,
  ListUserPoliciesError,
  Credentials | HttpClient.HttpClient,
  PolicyNameType
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1568, __c98, 0) as any as S.Schema<ListUserPoliciesRequest>,
  output: __S(1569, __c98, 1) as any as S.Schema<ListUserPoliciesResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListUserPolicies",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "PolicyNames",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListUserPolicies",
})) as any;

export type ListUsersError = ServiceFailureException | CommonErrors;
/**
 * Lists the IAM users that have the specified path prefix. If no path prefix is
 * specified, the operation returns all users in the Amazon Web Services account. If there are none, the
 * operation returns an empty list.
 *
 * IAM resource-listing operations return a subset of the available
 * attributes for the resource. This operation does not return the following attributes, even though they are an attribute of the returned object:
 *
 * - PermissionsBoundary
 *
 * - Tags
 *
 * To view all of the information for a user, see GetUser.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters.
 */
export const listUsers: API.PaginatedOperationMethod<
  ListUsersRequest & RegionInput,
  ListUsersResponse,
  ListUsersError,
  Credentials | HttpClient.HttpClient,
  User
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1584, __c99, 0) as any as S.Schema<ListUsersRequest>,
  output: __S(1585, __c99, 1) as any as S.Schema<ListUsersResponse>,
  errors: [ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListUsers",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Users",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListUsers",
})) as any;

export type ListUserTagsError = NoSuchEntityException | ServiceFailureException | CommonErrors;
/**
 * Lists the tags that are attached to the specified IAM user. The returned list of tags is sorted by tag key. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 */
export const listUserTags: API.PaginatedOperationMethod<
  ListUserTagsRequest & RegionInput,
  ListUserTagsResponse,
  ListUserTagsError,
  Credentials | HttpClient.HttpClient,
  Tag
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1600, __c100, 0) as any as S.Schema<ListUserTagsRequest>,
  output: __S(1601, __c100, 1) as any as S.Schema<ListUserTagsResponse>,
  errors: [NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListUserTags",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Tags",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListUserTags",
})) as any;

export type ListVirtualMFADevicesError = CommonErrors;
/**
 * Lists the virtual MFA devices defined in the Amazon Web Services account by assignment status. If
 * you do not specify an assignment status, the operation returns a list of all virtual MFA
 * devices. Assignment status can be `Assigned`, `Unassigned`, or
 * `Any`.
 *
 * IAM resource-listing operations return a subset of the available
 * attributes for the resource. For example, this operation does not return tags, even though they are an attribute of the returned object. To view tag information for a virtual MFA device, see ListMFADeviceTags.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters.
 */
export const listVirtualMFADevices: API.PaginatedOperationMethod<
  ListVirtualMFADevicesRequest & RegionInput,
  ListVirtualMFADevicesResponse,
  ListVirtualMFADevicesError,
  Credentials | HttpClient.HttpClient,
  VirtualMFADevice
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1616, __c101, 0) as any as S.Schema<ListVirtualMFADevicesRequest>,
  output: __S(1618, __c101, 2) as any as S.Schema<ListVirtualMFADevicesResponse>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListVirtualMFADevices",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "VirtualMFADevices",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListVirtualMFADevices",
})) as any;

export type ListWorkloadIdentityProviderOutboundSignersError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Lists every outbound signer of a workload identity provider: X.509 and JWT, in every
 * status, including retired (`INACTIVE`) entries.
 *
 * For an organization-scoped provider, any account in the organization can call this
 * operation.
 *
 * GetWorkloadIdentityProvider also returns the provider's signers, but at
 * most ten per credential format and without retired entries. Use this operation to see
 * every entry, for example to find retired entries to delete.
 *
 * - **One flat list** -
 * `SignerType` on each entry tells you its format and which member of
 * `Configuration` is set.
 *
 * - **Consistent order, not chronological** -
 * Signers are returned in the same order on every call, but that order is not by
 * signing time, so a signer recorded later can appear before one recorded
 * earlier. Sort on
 * `StartSigningTime` if you need time order.
 *
 * - **Consistent paging** - Signers created or
 * deleted between calls do not shift the page boundary, so each entry appears at
 * most once.
 *
 * - **Markers are tied to the request** - A
 * marker only works with the same provider ARN, spelled exactly as in the request
 * that returned it.
 *
 * A provider with no signers returns an empty list with `IsTruncated` set to
 * `false`. You can paginate the results using the `MaxItems` and
 * `Marker` parameters. If `IsTruncated` is `true`, pass
 * the returned `Marker` in the next request to retrieve the next page, and
 * repeat until `IsTruncated` is `false`.
 */
export const listWorkloadIdentityProviderOutboundSigners: API.PaginatedOperationMethod<
  ListWorkloadIdentityProviderOutboundSignersRequest & RegionInput,
  ListWorkloadIdentityProviderOutboundSignersResponse,
  ListWorkloadIdentityProviderOutboundSignersError,
  Credentials | HttpClient.HttpClient,
  WorkloadIdentityOutboundSignerSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(
    1632,
    __c102,
    0,
  ) as any as S.Schema<ListWorkloadIdentityProviderOutboundSignersRequest>,
  output: __S(
    1636,
    __c102,
    4,
  ) as any as S.Schema<ListWorkloadIdentityProviderOutboundSignersResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListWorkloadIdentityProviderOutboundSigners",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "OutboundSigners",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListWorkloadIdentityProviderOutboundSigners",
})) as any;

export type ListWorkloadIdentityProvidersError =
  | InvalidInputException
  | ServiceFailureException
  | CommonErrors;
/**
 * Lists the workload identity providers in one collection. If there are none, the
 * operation returns an empty list.
 *
 * `ResourceScope` selects the collection and defaults to
 * `ACCOUNT`, matching the create default, so you list an organization's
 * providers by passing `ORGANIZATION`.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters.
 */
export const listWorkloadIdentityProviders: API.PaginatedOperationMethod<
  ListWorkloadIdentityProvidersRequest & RegionInput,
  ListWorkloadIdentityProvidersResponse,
  ListWorkloadIdentityProvidersError,
  Credentials | HttpClient.HttpClient,
  WorkloadIdentityProviderListEntry
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1648, __c103, 0) as any as S.Schema<ListWorkloadIdentityProvidersRequest>,
  output: __S(1651, __c103, 3) as any as S.Schema<ListWorkloadIdentityProvidersResponse>,
  errors: [InvalidInputException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListWorkloadIdentityProviders",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "WorkloadIdentityProviders",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListWorkloadIdentityProviders",
})) as any;

export type ListWorkloadIdentityProviderTagsError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Lists the tags that are attached to the specified workload identity provider.
 * If no tags are attached to the specified resource, the response contains an empty list. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters. If `IsTruncated` is `true`, pass the returned
 * `Marker` in the next request to retrieve the next page.
 */
export const listWorkloadIdentityProviderTags: API.PaginatedOperationMethod<
  ListWorkloadIdentityProviderTagsRequest & RegionInput,
  ListWorkloadIdentityProviderTagsResponse,
  ListWorkloadIdentityProviderTagsError,
  Credentials | HttpClient.HttpClient,
  Tag
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1664, __c104, 0) as any as S.Schema<ListWorkloadIdentityProviderTagsRequest>,
  output: __S(1665, __c104, 1) as any as S.Schema<ListWorkloadIdentityProviderTagsResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListWorkloadIdentityProviderTags",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Tags",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListWorkloadIdentityProviderTags",
})) as any;

export type ListWorkloadIdentityTemplatesError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Lists the workload identity templates under a workload identity provider. If there are
 * none, the operation returns an empty list.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters.
 */
export const listWorkloadIdentityTemplates: API.PaginatedOperationMethod<
  ListWorkloadIdentityTemplatesRequest & RegionInput,
  ListWorkloadIdentityTemplatesResponse,
  ListWorkloadIdentityTemplatesError,
  Credentials | HttpClient.HttpClient,
  WorkloadIdentityTemplateSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1680, __c105, 0) as any as S.Schema<ListWorkloadIdentityTemplatesRequest>,
  output: __S(1683, __c105, 3) as any as S.Schema<ListWorkloadIdentityTemplatesResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListWorkloadIdentityTemplates",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "WorkloadIdentityTemplates",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListWorkloadIdentityTemplates",
})) as any;

export type ListWorkloadIdentityTemplateTagsError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Lists the tags that are attached to the specified workload identity template.
 * If no tags are attached to the specified resource, the response contains an empty list. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 *
 * You can paginate the results using the `MaxItems` and `Marker`
 * parameters. If `IsTruncated` is `true`, pass the returned
 * `Marker` in the next request to retrieve the next page.
 */
export const listWorkloadIdentityTemplateTags: API.PaginatedOperationMethod<
  ListWorkloadIdentityTemplateTagsRequest & RegionInput,
  ListWorkloadIdentityTemplateTagsResponse,
  ListWorkloadIdentityTemplateTagsError,
  Credentials | HttpClient.HttpClient,
  Tag
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1696, __c106, 0) as any as S.Schema<ListWorkloadIdentityTemplateTagsRequest>,
  output: __S(1697, __c106, 1) as any as S.Schema<ListWorkloadIdentityTemplateTagsResponse>,
  errors: [InvalidInputException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListWorkloadIdentityTemplateTags",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Tags",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "ListWorkloadIdentityTemplateTags",
})) as any;

export type PutAccountPropertiesError =
  | ConcurrentModificationException
  | InvalidInputException
  | ServiceFailureException
  | CommonErrors;
/**
 * Sets account-level properties for the caller's Amazon Web Services account. Account properties are
 * configuration settings that control account-wide IAM features such as Role
 * Manager.
 *
 * Specify properties as key-value pairs in
 * `Namespace/PropertyName` format. All properties in a single request must
 * belong to the same namespace. Use GetAccountProperties to view the current properties.
 */
export const putAccountProperties: API.OperationMethod<
  PutAccountPropertiesRequest & RegionInput,
  PutAccountPropertiesResponse,
  PutAccountPropertiesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1712, __c107, 0) as any as S.Schema<PutAccountPropertiesRequest>,
  output: __S(1713, __c107, 1) as any as S.Schema<PutAccountPropertiesResponse>,
  errors: [ConcurrentModificationException, InvalidInputException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutAccountProperties",
  telemetry: TELEMETRY,
  span: "PutAccountProperties",
}));

export type PutGroupPolicyError =
  | LimitExceededException
  | MalformedPolicyDocumentException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Adds or updates an inline policy document that is embedded in the specified IAM
 * group.
 *
 * A user can also have managed policies attached to it. To attach a managed policy to a
 * group, use
 * `AttachGroupPolicy`
 * . To create a new managed policy, use
 *
 * `CreatePolicy`
 * . For information about policies, see Managed
 * policies and inline policies in the
 * *IAM User Guide*.
 *
 * For information about the maximum number of inline policies that you can embed in a
 * group, see IAM and STS quotas in the *IAM User Guide*.
 *
 * Because policy documents can be large, you should use POST rather than GET when
 * calling `PutGroupPolicy`. For general information about using the Query
 * API with IAM, see Making query requests in the
 * *IAM User Guide*.
 */
export const putGroupPolicy: API.OperationMethod<
  PutGroupPolicyRequest & RegionInput,
  PutGroupPolicyResponse,
  PutGroupPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1728, __c108, 0) as any as S.Schema<PutGroupPolicyRequest>,
  output: __S(1729, __c108, 1) as any as S.Schema<PutGroupPolicyResponse>,
  errors: [
    LimitExceededException,
    MalformedPolicyDocumentException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutGroupPolicy",
  telemetry: TELEMETRY,
  span: "PutGroupPolicy",
}));

export type PutRolePermissionsBoundaryError =
  | InvalidInputException
  | NoSuchEntityException
  | PolicyNotAttachableException
  | ServiceFailureException
  | UnmodifiableEntityException
  | CommonErrors;
/**
 * Adds or updates the policy that is specified as the IAM role's permissions boundary.
 * You can use an Amazon Web Services managed policy or a customer managed policy to set the boundary for
 * a role. Use the boundary to control the maximum permissions that the role can have.
 * Setting a permissions boundary is an advanced feature that can affect the permissions
 * for the role.
 *
 * You cannot set the boundary for a service-linked role.
 *
 * Policies used as permissions boundaries do not provide permissions. You must also
 * attach a permissions policy to the role. To learn how the effective permissions for
 * a role are evaluated, see IAM JSON policy
 * evaluation logic in the IAM User Guide.
 */
export const putRolePermissionsBoundary: API.OperationMethod<
  PutRolePermissionsBoundaryRequest & RegionInput,
  PutRolePermissionsBoundaryResponse,
  PutRolePermissionsBoundaryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1744, __c109, 0) as any as S.Schema<PutRolePermissionsBoundaryRequest>,
  output: __S(1745, __c109, 1) as any as S.Schema<PutRolePermissionsBoundaryResponse>,
  errors: [
    InvalidInputException,
    NoSuchEntityException,
    PolicyNotAttachableException,
    ServiceFailureException,
    UnmodifiableEntityException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutRolePermissionsBoundary",
  telemetry: TELEMETRY,
  span: "PutRolePermissionsBoundary",
}));

export type PutRolePolicyError =
  | LimitExceededException
  | MalformedPolicyDocumentException
  | NoSuchEntityException
  | ServiceFailureException
  | UnmodifiableEntityException
  | CommonErrors;
/**
 * Adds or updates an inline policy document that is embedded in the specified IAM
 * role.
 *
 * When you embed an inline policy in a role, the inline policy is used as part of the
 * role's access (permissions) policy. The role's trust policy is created at the same time
 * as the role, using
 * `CreateRole`
 * .
 * You can update a role's trust policy using
 * `UpdateAssumeRolePolicy`
 * . For more information about roles,
 * see IAM
 * roles in the *IAM User Guide*.
 *
 * A role can also have a managed policy attached to it. To attach a managed policy to a
 * role, use
 * `AttachRolePolicy`
 * . To create a new managed policy, use
 *
 * `CreatePolicy`
 * . For information about policies, see Managed
 * policies and inline policies in the
 * *IAM User Guide*.
 *
 * For information about the maximum number of inline policies that you can embed with a
 * role, see IAM and STS quotas in the *IAM User Guide*.
 *
 * Because policy documents can be large, you should use POST rather than GET when
 * calling `PutRolePolicy`. For general information about using the Query
 * API with IAM, see Making query requests in the
 * *IAM User Guide*.
 */
export const putRolePolicy: API.OperationMethod<
  PutRolePolicyRequest & RegionInput,
  PutRolePolicyResponse,
  PutRolePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1760, __c110, 0) as any as S.Schema<PutRolePolicyRequest>,
  output: __S(1761, __c110, 1) as any as S.Schema<PutRolePolicyResponse>,
  errors: [
    LimitExceededException,
    MalformedPolicyDocumentException,
    NoSuchEntityException,
    ServiceFailureException,
    UnmodifiableEntityException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutRolePolicy",
  telemetry: TELEMETRY,
  span: "PutRolePolicy",
}));

export type PutUserPermissionsBoundaryError =
  | InvalidInputException
  | NoSuchEntityException
  | PolicyNotAttachableException
  | ServiceFailureException
  | CommonErrors;
/**
 * Adds or updates the policy that is specified as the IAM user's permissions
 * boundary. You can use an Amazon Web Services managed policy or a customer managed policy to set the
 * boundary for a user. Use the boundary to control the maximum permissions that the user
 * can have. Setting a permissions boundary is an advanced feature that can affect the
 * permissions for the user.
 *
 * Policies that are used as permissions boundaries do not provide permissions. You
 * must also attach a permissions policy to the user. To learn how the effective
 * permissions for a user are evaluated, see IAM JSON policy
 * evaluation logic in the IAM User Guide.
 */
export const putUserPermissionsBoundary: API.OperationMethod<
  PutUserPermissionsBoundaryRequest & RegionInput,
  PutUserPermissionsBoundaryResponse,
  PutUserPermissionsBoundaryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1776, __c111, 0) as any as S.Schema<PutUserPermissionsBoundaryRequest>,
  output: __S(1777, __c111, 1) as any as S.Schema<PutUserPermissionsBoundaryResponse>,
  errors: [
    InvalidInputException,
    NoSuchEntityException,
    PolicyNotAttachableException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutUserPermissionsBoundary",
  telemetry: TELEMETRY,
  span: "PutUserPermissionsBoundary",
}));

export type PutUserPolicyError =
  | LimitExceededException
  | MalformedPolicyDocumentException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Adds or updates an inline policy document that is embedded in the specified IAM
 * user.
 *
 * An IAM user can also have a managed policy attached to it. To attach a managed
 * policy to a user, use
 * `AttachUserPolicy`
 * . To create a new managed policy, use
 *
 * `CreatePolicy`
 * . For information about policies, see Managed
 * policies and inline policies in the
 * *IAM User Guide*.
 *
 * For information about the maximum number of inline policies that you can embed in a
 * user, see IAM and STS quotas in the *IAM User Guide*.
 *
 * Because policy documents can be large, you should use POST rather than GET when
 * calling `PutUserPolicy`. For general information about using the Query
 * API with IAM, see Making query requests in the
 * *IAM User Guide*.
 */
export const putUserPolicy: API.OperationMethod<
  PutUserPolicyRequest & RegionInput,
  PutUserPolicyResponse,
  PutUserPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1792, __c112, 0) as any as S.Schema<PutUserPolicyRequest>,
  output: __S(1793, __c112, 1) as any as S.Schema<PutUserPolicyResponse>,
  errors: [
    LimitExceededException,
    MalformedPolicyDocumentException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutUserPolicy",
  telemetry: TELEMETRY,
  span: "PutUserPolicy",
}));

export type PutWorkloadIdentityProviderResourcePolicyError =
  | ConcurrentModificationException
  | InvalidInputException
  | LimitExceededException
  | MalformedPolicyDocumentException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Attaches a resource policy to a workload identity provider, or replaces the one
 * attached. A provider carries at most one resource policy, and the policy is a property
 * of the provider rather than a resource of its own.
 *
 * A member account binding to an organization-scoped provider needs a matching
 * `Allow` here for `iam:AssociateWorkloadIdentityTemplate` or
 * `iam:DisassociateWorkloadIdentityTemplate`, in addition to its own identity
 * policy.
 */
export const putWorkloadIdentityProviderResourcePolicy: API.OperationMethod<
  PutWorkloadIdentityProviderResourcePolicyRequest & RegionInput,
  PutWorkloadIdentityProviderResourcePolicyResponse,
  PutWorkloadIdentityProviderResourcePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1808, __c113, 0) as any as S.Schema<PutWorkloadIdentityProviderResourcePolicyRequest>,
  output: __S(
    1809,
    __c113,
    1,
  ) as any as S.Schema<PutWorkloadIdentityProviderResourcePolicyResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    LimitExceededException,
    MalformedPolicyDocumentException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutWorkloadIdentityProviderResourcePolicy",
  telemetry: TELEMETRY,
  span: "PutWorkloadIdentityProviderResourcePolicy",
}));

export type PutWorkloadIdentityTemplateAttestationPolicyError =
  | ConcurrentModificationException
  | InvalidInputException
  | LimitExceededException
  | MalformedPolicyDocumentException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Sets a workload identity template's attestation policy. The operation is an upsert, so
 * any previous policy is superseded.
 */
export const putWorkloadIdentityTemplateAttestationPolicy: API.OperationMethod<
  PutWorkloadIdentityTemplateAttestationPolicyRequest & RegionInput,
  PutWorkloadIdentityTemplateAttestationPolicyResponse,
  PutWorkloadIdentityTemplateAttestationPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(
    1824,
    __c114,
    0,
  ) as any as S.Schema<PutWorkloadIdentityTemplateAttestationPolicyRequest>,
  output: __S(
    1825,
    __c114,
    1,
  ) as any as S.Schema<PutWorkloadIdentityTemplateAttestationPolicyResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    LimitExceededException,
    MalformedPolicyDocumentException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutWorkloadIdentityTemplateAttestationPolicy",
  telemetry: TELEMETRY,
  span: "PutWorkloadIdentityTemplateAttestationPolicy",
}));

export type RejectDelegationRequestError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Rejects a delegation request, denying the requested temporary access.
 *
 * Once a request is rejected, it cannot be accepted or updated later. Rejected requests expire after 7 days.
 *
 * When rejecting a request, an optional explanation can be added using the `Notes` request parameter.
 *
 * For more details, see
 *
 * Managing Permissions for Delegation Requests.
 */
export const rejectDelegationRequest: API.OperationMethod<
  RejectDelegationRequestRequest & RegionInput,
  RejectDelegationRequestResponse,
  RejectDelegationRequestError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1840, __c115, 0) as any as S.Schema<RejectDelegationRequestRequest>,
  output: __S(1841, __c115, 1) as any as S.Schema<RejectDelegationRequestResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RejectDelegationRequest",
  telemetry: TELEMETRY,
  span: "RejectDelegationRequest",
}));

export type RemoveClientIDFromOpenIDConnectProviderError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Removes the specified client ID (also known as audience) from the list of client IDs
 * registered for the specified IAM OpenID Connect (OIDC) provider resource
 * object.
 *
 * This operation is idempotent; it does not fail or return an error if you try to remove
 * a client ID that does not exist.
 */
export const removeClientIDFromOpenIDConnectProvider: API.OperationMethod<
  RemoveClientIDFromOpenIDConnectProviderRequest & RegionInput,
  RemoveClientIDFromOpenIDConnectProviderResponse,
  RemoveClientIDFromOpenIDConnectProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1856, __c116, 0) as any as S.Schema<RemoveClientIDFromOpenIDConnectProviderRequest>,
  output: __S(1857, __c116, 1) as any as S.Schema<RemoveClientIDFromOpenIDConnectProviderResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveClientIDFromOpenIDConnectProvider",
  telemetry: TELEMETRY,
  span: "RemoveClientIDFromOpenIDConnectProvider",
}));

export type RemoveRoleFromInstanceProfileError =
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | UnmodifiableEntityException
  | CommonErrors;
/**
 * Removes the specified IAM role from the specified Amazon EC2 instance profile.
 *
 * Make sure that you do not have any Amazon EC2 instances running with the role you are
 * about to remove from the instance profile. Removing a role from an instance profile
 * that is associated with a running instance might break any applications running on
 * the instance.
 *
 * For more information about roles, see IAM roles in the
 * *IAM User Guide*. For more information about instance profiles,
 * see Using
 * instance profiles in the *IAM User Guide*.
 */
export const removeRoleFromInstanceProfile: API.OperationMethod<
  RemoveRoleFromInstanceProfileRequest & RegionInput,
  RemoveRoleFromInstanceProfileResponse,
  RemoveRoleFromInstanceProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1872, __c117, 0) as any as S.Schema<RemoveRoleFromInstanceProfileRequest>,
  output: __S(1873, __c117, 1) as any as S.Schema<RemoveRoleFromInstanceProfileResponse>,
  errors: [
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
    UnmodifiableEntityException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveRoleFromInstanceProfile",
  telemetry: TELEMETRY,
  span: "RemoveRoleFromInstanceProfile",
}));

export type RemoveUserFromGroupError =
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Removes the specified user from the specified group.
 */
export const removeUserFromGroup: API.OperationMethod<
  RemoveUserFromGroupRequest & RegionInput,
  RemoveUserFromGroupResponse,
  RemoveUserFromGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1888, __c118, 0) as any as S.Schema<RemoveUserFromGroupRequest>,
  output: __S(1889, __c118, 1) as any as S.Schema<RemoveUserFromGroupResponse>,
  errors: [LimitExceededException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveUserFromGroup",
  telemetry: TELEMETRY,
  span: "RemoveUserFromGroup",
}));

export type ResetServiceSpecificCredentialError = NoSuchEntityException | CommonErrors;
/**
 * Resets the password for a service-specific credential. The new password is Amazon Web Services
 * generated and cryptographically strong. It cannot be configured by the user. Resetting
 * the password immediately invalidates the previous password associated with this
 * user.
 */
export const resetServiceSpecificCredential: API.OperationMethod<
  ResetServiceSpecificCredentialRequest & RegionInput,
  ResetServiceSpecificCredentialResponse,
  ResetServiceSpecificCredentialError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1904, __c119, 0) as any as S.Schema<ResetServiceSpecificCredentialRequest>,
  output: __S(1905, __c119, 1) as any as S.Schema<ResetServiceSpecificCredentialResponse>,
  errors: [NoSuchEntityException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ResetServiceSpecificCredential",
  telemetry: TELEMETRY,
  span: "ResetServiceSpecificCredential",
}));

export type ResyncMFADeviceError =
  | ConcurrentModificationException
  | InvalidAuthenticationCodeException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Synchronizes the specified MFA device with its IAM resource object on the Amazon Web Services
 * servers.
 *
 * For more information about creating and working with virtual MFA devices, see Using a virtual MFA
 * device in the *IAM User Guide*.
 */
export const resyncMFADevice: API.OperationMethod<
  ResyncMFADeviceRequest & RegionInput,
  ResyncMFADeviceResponse,
  ResyncMFADeviceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1920, __c120, 0) as any as S.Schema<ResyncMFADeviceRequest>,
  output: __S(1921, __c120, 1) as any as S.Schema<ResyncMFADeviceResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidAuthenticationCodeException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ResyncMFADevice",
  telemetry: TELEMETRY,
  span: "ResyncMFADevice",
}));

export type SendDelegationTokenError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Sends the exchange token for an accepted delegation request.
 *
 * The exchange token is sent to the partner via an asynchronous notification channel, established by the partner.
 *
 * The delegation request must be in the `ACCEPTED` state when calling this API. After the
 * `SendDelegationToken` API
 * call is successful, the request transitions to a `FINALIZED` state and cannot be rolled back. However, a user may reject
 * an accepted request before the `SendDelegationToken` API is called.
 *
 * For more details, see
 *
 * Managing Permissions for Delegation Requests.
 */
export const sendDelegationToken: API.OperationMethod<
  SendDelegationTokenRequest & RegionInput,
  SendDelegationTokenResponse,
  SendDelegationTokenError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1936, __c121, 0) as any as S.Schema<SendDelegationTokenRequest>,
  output: __S(1937, __c121, 1) as any as S.Schema<SendDelegationTokenResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SendDelegationToken",
  telemetry: TELEMETRY,
  span: "SendDelegationToken",
}));

export type SetDefaultPolicyVersionError =
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Sets the specified version of the specified policy as the policy's default (operative)
 * version.
 *
 * This operation affects all users, groups, and roles that the policy is attached to. To
 * list the users, groups, and roles that the policy is attached to, use ListEntitiesForPolicy.
 *
 * For information about managed policies, see Managed policies and inline
 * policies in the *IAM User Guide*.
 */
export const setDefaultPolicyVersion: API.OperationMethod<
  SetDefaultPolicyVersionRequest & RegionInput,
  SetDefaultPolicyVersionResponse,
  SetDefaultPolicyVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1952, __c122, 0) as any as S.Schema<SetDefaultPolicyVersionRequest>,
  output: __S(1953, __c122, 1) as any as S.Schema<SetDefaultPolicyVersionResponse>,
  errors: [
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetDefaultPolicyVersion",
  telemetry: TELEMETRY,
  span: "SetDefaultPolicyVersion",
}));

export type SetSecurityTokenServicePreferencesError = ServiceFailureException | CommonErrors;
/**
 * Sets the specified version of the global endpoint token as the token version used for
 * the Amazon Web Services account.
 *
 * By default, Security Token Service (STS) is available as a global service, and all STS requests
 * go to a single endpoint at `https://sts.amazonaws.com`. Amazon Web Services recommends
 * using Regional STS endpoints to reduce latency, build in redundancy, and increase
 * session token availability. For information about Regional endpoints for STS, see
 * Security Token Service
 * endpoints and quotas in the *Amazon Web Services General Reference*.
 *
 * If you make an STS call to the global endpoint, the resulting session tokens might
 * be valid in some Regions but not others. It depends on the version that is set in this
 * operation. Version 1 tokens are valid only in Amazon Web Services Regions that are
 * available by default. These tokens do not work in manually enabled Regions, such as Asia
 * Pacific (Hong Kong). Version 2 tokens are valid in all Regions. However, version 2
 * tokens are longer and might affect systems where you temporarily store tokens. For
 * information, see Activating and
 * deactivating STS in an Amazon Web Services Region in the
 * *IAM User Guide*.
 *
 * To view the current session token version, see the
 * `GlobalEndpointTokenVersion` entry in the response of the GetAccountSummary operation.
 */
export const setSecurityTokenServicePreferences: API.OperationMethod<
  SetSecurityTokenServicePreferencesRequest & RegionInput,
  SetSecurityTokenServicePreferencesResponse,
  SetSecurityTokenServicePreferencesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1968, __c123, 0) as any as S.Schema<SetSecurityTokenServicePreferencesRequest>,
  output: __S(1969, __c123, 1) as any as S.Schema<SetSecurityTokenServicePreferencesResponse>,
  errors: [ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetSecurityTokenServicePreferences",
  telemetry: TELEMETRY,
  span: "SetSecurityTokenServicePreferences",
}));

export type SimulateCustomPolicyError =
  | InvalidInputException
  | PolicyEvaluationException
  | CommonErrors;
/**
 * Simulate how a set of IAM policies and optionally a resource-based policy works with
 * a list of API operations and Amazon Web Services resources to determine the policies' effective
 * permissions. The policies are provided as strings.
 *
 * The simulation does not perform the API operations; it only checks the authorization
 * to determine if the simulated policies allow or deny the operations. You can simulate
 * resources that don't exist in your account.
 *
 * If you want to simulate existing policies that are attached to an IAM user, group,
 * or role, use SimulatePrincipalPolicy instead.
 *
 * Context keys are variables that are maintained by Amazon Web Services and its services and which
 * provide details about the context of an API query request. You can use the
 * `Condition` element of an IAM policy to evaluate context keys. To get
 * the list of context keys that the policies require for correct simulation, use GetContextKeysForCustomPolicy.
 *
 * If the output is long, you can use `MaxItems` and `Marker`
 * parameters to paginate the results.
 *
 * The IAM policy simulator evaluates statements in identity-based policies,
 * service control policies (SCPs) including their condition keys and resource
 * scoping, and the inputs that you provide during simulation. The policy
 * simulator results can differ from your live Amazon Web Services environment. We recommend that you check your policies
 * against your live Amazon Web Services environment after testing using the policy simulator to
 * confirm that you have the desired results. For more information about using the
 * policy simulator, see Testing IAM
 * policies with the IAM policy simulator in the
 * *IAM User Guide*.
 */
export const simulateCustomPolicy: API.PaginatedOperationMethod<
  SimulateCustomPolicyRequest & RegionInput,
  SimulatePolicyResponse,
  SimulateCustomPolicyError,
  Credentials | HttpClient.HttpClient,
  EvaluationResult
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1986, __c124, 2) as any as S.Schema<SimulateCustomPolicyRequest>,
  output: __S(2015, __c125, 15) as any as S.Schema<SimulatePolicyResponse>,
  errors: [InvalidInputException, PolicyEvaluationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SimulateCustomPolicy",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "EvaluationResults",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "SimulateCustomPolicy",
})) as any;

export type SimulatePrincipalPolicyError =
  | InvalidInputException
  | NoSuchEntityException
  | PolicyEvaluationException
  | CommonErrors;
/**
 * Simulate how a set of IAM policies attached to an IAM entity works with a list of
 * API operations and Amazon Web Services resources to determine the policies' effective permissions. The
 * entity can be an IAM user, group, or role. If you specify a user, then the simulation
 * also includes all of the policies that are attached to groups that the user belongs to.
 * You can simulate resources that don't exist in your account.
 *
 * You can optionally include a list of one or more additional policies specified as
 * strings to include in the simulation. If you want to simulate only policies specified as
 * strings, use SimulateCustomPolicy instead.
 *
 * You can also optionally include one resource-based policy to be evaluated with each of
 * the resources included in the simulation for IAM users only.
 *
 * The simulation does not perform the API operations; it only checks the authorization
 * to determine if the simulated policies allow or deny the operations.
 *
 * For cross-account simulations, `EvalDecisionDetails` returns the decision
 * for each policy type (identity-based policy, resource-based policy, and permissions
 * boundary). This helps you identify which policy type is responsible for an allow or
 * deny decision when policies span multiple accounts.
 *
 * **Note:** This operation discloses information about the
 * permissions granted to other users. If you do not want users to see other user's
 * permissions, then consider allowing them to use SimulateCustomPolicy instead.
 *
 * Context keys are variables maintained by Amazon Web Services and its services that provide details
 * about the context of an API query request. You can use the `Condition`
 * element of an IAM policy to evaluate context keys. To get the list of context keys
 * that the policies require for correct simulation, use GetContextKeysForPrincipalPolicy.
 *
 * If the output is long, you can use the `MaxItems` and `Marker`
 * parameters to paginate the results.
 *
 * The IAM policy simulator evaluates statements in identity-based policies,
 * service control policies (SCPs) including their condition keys and resource
 * scoping, and the inputs that you provide during simulation. The policy
 * simulator results can differ from your live Amazon Web Services environment. We recommend that you check your policies
 * against your live Amazon Web Services environment after testing using the policy simulator to
 * confirm that you have the desired results. For more information about using the
 * policy simulator, see Testing IAM
 * policies with the IAM policy simulator in the
 * *IAM User Guide*.
 */
export const simulatePrincipalPolicy: API.PaginatedOperationMethod<
  SimulatePrincipalPolicyRequest & RegionInput,
  SimulatePolicyResponse,
  SimulatePrincipalPolicyError,
  Credentials | HttpClient.HttpClient,
  EvaluationResult
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2019, __c126, 3) as any as S.Schema<SimulatePrincipalPolicyRequest>,
  output: __S(2015, __c125, 15) as any as S.Schema<SimulatePolicyResponse>,
  errors: [InvalidInputException, NoSuchEntityException, PolicyEvaluationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SimulatePrincipalPolicy",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "EvaluationResults",
    pageSize: "MaxItems",
  } as const,
  telemetry: TELEMETRY,
  span: "SimulatePrincipalPolicy",
})) as any;

export type TagInstanceProfileError =
  | ConcurrentModificationException
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Adds one or more tags to an IAM instance profile. If a tag with the same key name
 * already exists, then that tag is overwritten with the new value.
 *
 * Each tag consists of a key name and an associated value. By assigning tags to your resources, you can do the
 * following:
 *
 * - **Administrative grouping and discovery** - Attach
 * tags to resources to aid in organization and search. For example, you could search for all
 * resources with the key name *Project* and the value
 * *MyImportantProject*. Or search for all resources with the key name
 * *Cost Center* and the value *41200*.
 *
 * - **Access control** - Include tags in IAM user-based
 * and resource-based policies. You can use tags to restrict access to only an IAM instance
 * profile that has a specified tag attached. For examples of policies that show how to use
 * tags to control access, see Control access using IAM tags in the
 * *IAM User Guide*.
 *
 * - If any one of the tags is invalid or if you exceed the allowed maximum number of tags, then the entire request
 * fails and the resource is not created. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 *
 * - Amazon Web Services always interprets the tag `Value` as a single string. If you
 * need to store an array, you can store comma-separated values in the string. However, you
 * must interpret the value in your code.
 */
export const tagInstanceProfile: API.OperationMethod<
  TagInstanceProfileRequest & RegionInput,
  TagInstanceProfileResponse,
  TagInstanceProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2032, __c127, 0) as any as S.Schema<TagInstanceProfileRequest>,
  output: __S(2033, __c127, 1) as any as S.Schema<TagInstanceProfileResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagInstanceProfile",
  telemetry: TELEMETRY,
  span: "TagInstanceProfile",
}));

export type TagMFADeviceError =
  | ConcurrentModificationException
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Adds one or more tags to an IAM virtual multi-factor authentication (MFA) device. If
 * a tag with the same key name already exists, then that tag is overwritten with the new
 * value.
 *
 * A tag consists of a key name and an associated value. By assigning tags to your
 * resources, you can do the following:
 *
 * - **Administrative grouping and discovery** - Attach
 * tags to resources to aid in organization and search. For example, you could search for all
 * resources with the key name *Project* and the value
 * *MyImportantProject*. Or search for all resources with the key name
 * *Cost Center* and the value *41200*.
 *
 * - **Access control** - Include tags in IAM user-based
 * and resource-based policies. You can use tags to restrict access to only an IAM virtual
 * MFA device that has a specified tag attached. For examples of policies that show how to
 * use tags to control access, see Control access using IAM tags in the
 * *IAM User Guide*.
 *
 * - If any one of the tags is invalid or if you exceed the allowed maximum number of tags, then the entire request
 * fails and the resource is not created. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 *
 * - Amazon Web Services always interprets the tag `Value` as a single string. If you
 * need to store an array, you can store comma-separated values in the string. However, you
 * must interpret the value in your code.
 */
export const tagMFADevice: API.OperationMethod<
  TagMFADeviceRequest & RegionInput,
  TagMFADeviceResponse,
  TagMFADeviceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2048, __c128, 0) as any as S.Schema<TagMFADeviceRequest>,
  output: __S(2049, __c128, 1) as any as S.Schema<TagMFADeviceResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagMFADevice",
  telemetry: TELEMETRY,
  span: "TagMFADevice",
}));

export type TagOpenIDConnectProviderError =
  | ConcurrentModificationException
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Adds one or more tags to an OpenID Connect (OIDC)-compatible identity provider. For
 * more information about these providers, see About web identity federation. If
 * a tag with the same key name already exists, then that tag is overwritten with the new
 * value.
 *
 * A tag consists of a key name and an associated value. By assigning tags to your
 * resources, you can do the following:
 *
 * - **Administrative grouping and discovery** - Attach
 * tags to resources to aid in organization and search. For example, you could search for all
 * resources with the key name *Project* and the value
 * *MyImportantProject*. Or search for all resources with the key name
 * *Cost Center* and the value *41200*.
 *
 * - **Access control** - Include tags in IAM identity-based
 * and resource-based policies. You can use tags to restrict access to only an OIDC provider
 * that has a specified tag attached. For examples of policies that show how to use tags to
 * control access, see Control access using IAM tags in the
 * *IAM User Guide*.
 *
 * - If any one of the tags is invalid or if you exceed the allowed maximum number of tags, then the entire request
 * fails and the resource is not created. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 *
 * - Amazon Web Services always interprets the tag `Value` as a single string. If you
 * need to store an array, you can store comma-separated values in the string. However, you
 * must interpret the value in your code.
 */
export const tagOpenIDConnectProvider: API.OperationMethod<
  TagOpenIDConnectProviderRequest & RegionInput,
  TagOpenIDConnectProviderResponse,
  TagOpenIDConnectProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2064, __c129, 0) as any as S.Schema<TagOpenIDConnectProviderRequest>,
  output: __S(2065, __c129, 1) as any as S.Schema<TagOpenIDConnectProviderResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagOpenIDConnectProvider",
  telemetry: TELEMETRY,
  span: "TagOpenIDConnectProvider",
}));

export type TagPolicyError =
  | ConcurrentModificationException
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Adds one or more tags to an IAM customer managed policy. If a tag with the same key
 * name already exists, then that tag is overwritten with the new value.
 *
 * A tag consists of a key name and an associated value. By assigning tags to your
 * resources, you can do the following:
 *
 * - **Administrative grouping and discovery** - Attach
 * tags to resources to aid in organization and search. For example, you could search for all
 * resources with the key name *Project* and the value
 * *MyImportantProject*. Or search for all resources with the key name
 * *Cost Center* and the value *41200*.
 *
 * - **Access control** - Include tags in IAM user-based
 * and resource-based policies. You can use tags to restrict access to only an IAM customer
 * managed policy that has a specified tag attached. For examples of policies that show how
 * to use tags to control access, see Control access using IAM tags in the
 * *IAM User Guide*.
 *
 * - If any one of the tags is invalid or if you exceed the allowed maximum number of tags, then the entire request
 * fails and the resource is not created. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 *
 * - Amazon Web Services always interprets the tag `Value` as a single string. If you
 * need to store an array, you can store comma-separated values in the string. However, you
 * must interpret the value in your code.
 */
export const tagPolicy: API.OperationMethod<
  TagPolicyRequest & RegionInput,
  TagPolicyResponse,
  TagPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2080, __c130, 0) as any as S.Schema<TagPolicyRequest>,
  output: __S(2081, __c130, 1) as any as S.Schema<TagPolicyResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagPolicy",
  telemetry: TELEMETRY,
  span: "TagPolicy",
}));

export type TagRoleError =
  | ConcurrentModificationException
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Adds one or more tags to an IAM role. The role can be a regular role or a
 * service-linked role. If a tag with the same key name already exists, then that tag is
 * overwritten with the new value.
 *
 * A tag consists of a key name and an associated value. By assigning tags to your
 * resources, you can do the following:
 *
 * - **Administrative grouping and discovery** - Attach
 * tags to resources to aid in organization and search. For example, you could search for all
 * resources with the key name *Project* and the value
 * *MyImportantProject*. Or search for all resources with the key name
 * *Cost Center* and the value *41200*.
 *
 * - **Access control** - Include tags in IAM user-based
 * and resource-based policies. You can use tags to restrict access to only an IAM role
 * that has a specified tag attached. You can also restrict access to only those resources
 * that have a certain tag attached. For examples of policies that show how to use tags to
 * control access, see Control access using IAM tags in the
 * *IAM User Guide*.
 *
 * - **Cost allocation** - Use tags to help track which
 * individuals and teams are using which Amazon Web Services resources.
 *
 * - If any one of the tags is invalid or if you exceed the allowed maximum number of tags, then the entire request
 * fails and the resource is not created. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 *
 * - Amazon Web Services always interprets the tag `Value` as a single string. If you
 * need to store an array, you can store comma-separated values in the string. However, you
 * must interpret the value in your code.
 *
 * For more information about tagging, see Tagging IAM identities in the
 * *IAM User Guide*.
 */
export const tagRole: API.OperationMethod<
  TagRoleRequest & RegionInput,
  TagRoleResponse,
  TagRoleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2096, __c131, 0) as any as S.Schema<TagRoleRequest>,
  output: __S(2097, __c131, 1) as any as S.Schema<TagRoleResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagRole",
  telemetry: TELEMETRY,
  span: "TagRole",
}));

export type TagSAMLProviderError =
  | ConcurrentModificationException
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Adds one or more tags to a Security Assertion Markup Language (SAML) identity provider.
 * For more information about these providers, see About SAML 2.0-based federation .
 * If a tag with the same key name already exists, then that tag is overwritten with the new
 * value.
 *
 * A tag consists of a key name and an associated value. By assigning tags to your
 * resources, you can do the following:
 *
 * - **Administrative grouping and discovery** - Attach
 * tags to resources to aid in organization and search. For example, you could search for all
 * resources with the key name *Project* and the value
 * *MyImportantProject*. Or search for all resources with the key name
 * *Cost Center* and the value *41200*.
 *
 * - **Access control** - Include tags in IAM user-based
 * and resource-based policies. You can use tags to restrict access to only a SAML identity
 * provider that has a specified tag attached. For examples of policies that show how to use
 * tags to control access, see Control access using IAM tags in the
 * *IAM User Guide*.
 *
 * - If any one of the tags is invalid or if you exceed the allowed maximum number of tags, then the entire request
 * fails and the resource is not created. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 *
 * - Amazon Web Services always interprets the tag `Value` as a single string. If you
 * need to store an array, you can store comma-separated values in the string. However, you
 * must interpret the value in your code.
 */
export const tagSAMLProvider: API.OperationMethod<
  TagSAMLProviderRequest & RegionInput,
  TagSAMLProviderResponse,
  TagSAMLProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2112, __c132, 0) as any as S.Schema<TagSAMLProviderRequest>,
  output: __S(2113, __c132, 1) as any as S.Schema<TagSAMLProviderResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagSAMLProvider",
  telemetry: TELEMETRY,
  span: "TagSAMLProvider",
}));

export type TagServerCertificateError =
  | ConcurrentModificationException
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Adds one or more tags to an IAM server certificate. If a tag with the same key name
 * already exists, then that tag is overwritten with the new value.
 *
 * For certificates in a Region supported by Certificate Manager (ACM), we
 * recommend that you don't use IAM server certificates. Instead, use ACM to provision,
 * manage, and deploy your server certificates. For more information about IAM server
 * certificates, Working with server
 * certificates in the *IAM User Guide*.
 *
 * A tag consists of a key name and an associated value. By assigning tags to your
 * resources, you can do the following:
 *
 * - **Administrative grouping and discovery** - Attach
 * tags to resources to aid in organization and search. For example, you could search for all
 * resources with the key name *Project* and the value
 * *MyImportantProject*. Or search for all resources with the key name
 * *Cost Center* and the value *41200*.
 *
 * - **Access control** - Include tags in IAM user-based
 * and resource-based policies. You can use tags to restrict access to only a server
 * certificate that has a specified tag attached. For examples of policies that show how to
 * use tags to control access, see Control access using IAM tags in the
 * *IAM User Guide*.
 *
 * - **Cost allocation** - Use tags to help track which
 * individuals and teams are using which Amazon Web Services resources.
 *
 * - If any one of the tags is invalid or if you exceed the allowed maximum number of tags, then the entire request
 * fails and the resource is not created. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 *
 * - Amazon Web Services always interprets the tag `Value` as a single string. If you
 * need to store an array, you can store comma-separated values in the string. However, you
 * must interpret the value in your code.
 */
export const tagServerCertificate: API.OperationMethod<
  TagServerCertificateRequest & RegionInput,
  TagServerCertificateResponse,
  TagServerCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2128, __c133, 0) as any as S.Schema<TagServerCertificateRequest>,
  output: __S(2129, __c133, 1) as any as S.Schema<TagServerCertificateResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagServerCertificate",
  telemetry: TELEMETRY,
  span: "TagServerCertificate",
}));

export type TagUserError =
  | ConcurrentModificationException
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Adds one or more tags to an IAM user. If a tag with the same key name already exists,
 * then that tag is overwritten with the new value.
 *
 * A tag consists of a key name and an associated value. By assigning tags to your
 * resources, you can do the following:
 *
 * - **Administrative grouping and discovery** - Attach
 * tags to resources to aid in organization and search. For example, you could search for all
 * resources with the key name *Project* and the value
 * *MyImportantProject*. Or search for all resources with the key name
 * *Cost Center* and the value *41200*.
 *
 * - **Access control** - Include tags in IAM identity-based
 * and resource-based policies. You can use tags to restrict access to only an IAM
 * requesting user that has a specified tag attached. You can also restrict access to only
 * those resources that have a certain tag attached. For examples of policies that show how
 * to use tags to control access, see Control access using IAM tags in the
 * *IAM User Guide*.
 *
 * - **Cost allocation** - Use tags to help track which
 * individuals and teams are using which Amazon Web Services resources.
 *
 * - If any one of the tags is invalid or if you exceed the allowed maximum number of tags, then the entire request
 * fails and the resource is not created. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 *
 * - Amazon Web Services always interprets the tag `Value` as a single string. If you
 * need to store an array, you can store comma-separated values in the string. However, you
 * must interpret the value in your code.
 *
 * For more information about tagging, see Tagging IAM identities in the
 * *IAM User Guide*.
 */
export const tagUser: API.OperationMethod<
  TagUserRequest & RegionInput,
  TagUserResponse,
  TagUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2144, __c134, 0) as any as S.Schema<TagUserRequest>,
  output: __S(2145, __c134, 1) as any as S.Schema<TagUserResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagUser",
  telemetry: TELEMETRY,
  span: "TagUser",
}));

export type TagWorkloadIdentityProviderError =
  | ConcurrentModificationException
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Adds tags to the specified workload identity provider. A supplied key replaces the
 * value of an existing tag with that key, and tags with other keys are unchanged. Tag keys
 * are case sensitive. A request that would leave the provider with two tag keys that
 * differ only in case is rejected with `InvalidInputException`, whether both
 * keys are in the request or one is already attached. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 */
export const tagWorkloadIdentityProvider: API.OperationMethod<
  TagWorkloadIdentityProviderRequest & RegionInput,
  TagWorkloadIdentityProviderResponse,
  TagWorkloadIdentityProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2160, __c135, 0) as any as S.Schema<TagWorkloadIdentityProviderRequest>,
  output: __S(2161, __c135, 1) as any as S.Schema<TagWorkloadIdentityProviderResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagWorkloadIdentityProvider",
  telemetry: TELEMETRY,
  span: "TagWorkloadIdentityProvider",
}));

export type TagWorkloadIdentityTemplateError =
  | ConcurrentModificationException
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Adds tags to the specified workload identity template. A supplied key replaces the
 * value of an existing tag with that key, and tags with other keys are unchanged. Tag keys
 * are case sensitive. A request that would leave the template with two tag keys that
 * differ only in case is rejected with `InvalidInputException`, whether both
 * keys are in the request or one is already attached. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 */
export const tagWorkloadIdentityTemplate: API.OperationMethod<
  TagWorkloadIdentityTemplateRequest & RegionInput,
  TagWorkloadIdentityTemplateResponse,
  TagWorkloadIdentityTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2176, __c136, 0) as any as S.Schema<TagWorkloadIdentityTemplateRequest>,
  output: __S(2177, __c136, 1) as any as S.Schema<TagWorkloadIdentityTemplateResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagWorkloadIdentityTemplate",
  telemetry: TELEMETRY,
  span: "TagWorkloadIdentityTemplate",
}));

export type UntagInstanceProfileError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Removes the specified tags from the IAM instance profile. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 */
export const untagInstanceProfile: API.OperationMethod<
  UntagInstanceProfileRequest & RegionInput,
  UntagInstanceProfileResponse,
  UntagInstanceProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2192, __c137, 0) as any as S.Schema<UntagInstanceProfileRequest>,
  output: __S(2193, __c137, 1) as any as S.Schema<UntagInstanceProfileResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagInstanceProfile",
  telemetry: TELEMETRY,
  span: "UntagInstanceProfile",
}));

export type UntagMFADeviceError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Removes the specified tags from the IAM virtual multi-factor authentication (MFA)
 * device. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 */
export const untagMFADevice: API.OperationMethod<
  UntagMFADeviceRequest & RegionInput,
  UntagMFADeviceResponse,
  UntagMFADeviceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2224, __c139, 0) as any as S.Schema<UntagMFADeviceRequest>,
  output: __S(2225, __c139, 1) as any as S.Schema<UntagMFADeviceResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagMFADevice",
  telemetry: TELEMETRY,
  span: "UntagMFADevice",
}));

export type UntagOpenIDConnectProviderError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Removes the specified tags from the specified OpenID Connect (OIDC)-compatible identity
 * provider in IAM. For more information about OIDC providers, see About web identity federation.
 * For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 */
export const untagOpenIDConnectProvider: API.OperationMethod<
  UntagOpenIDConnectProviderRequest & RegionInput,
  UntagOpenIDConnectProviderResponse,
  UntagOpenIDConnectProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2240, __c140, 0) as any as S.Schema<UntagOpenIDConnectProviderRequest>,
  output: __S(2241, __c140, 1) as any as S.Schema<UntagOpenIDConnectProviderResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagOpenIDConnectProvider",
  telemetry: TELEMETRY,
  span: "UntagOpenIDConnectProvider",
}));

export type UntagPolicyError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Removes the specified tags from the customer managed policy. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 */
export const untagPolicy: API.OperationMethod<
  UntagPolicyRequest & RegionInput,
  UntagPolicyResponse,
  UntagPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2256, __c141, 0) as any as S.Schema<UntagPolicyRequest>,
  output: __S(2257, __c141, 1) as any as S.Schema<UntagPolicyResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagPolicy",
  telemetry: TELEMETRY,
  span: "UntagPolicy",
}));

export type UntagRoleError =
  | ConcurrentModificationException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Removes the specified tags from the role. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 */
export const untagRole: API.OperationMethod<
  UntagRoleRequest & RegionInput,
  UntagRoleResponse,
  UntagRoleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2272, __c142, 0) as any as S.Schema<UntagRoleRequest>,
  output: __S(2273, __c142, 1) as any as S.Schema<UntagRoleResponse>,
  errors: [ConcurrentModificationException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagRole",
  telemetry: TELEMETRY,
  span: "UntagRole",
}));

export type UntagSAMLProviderError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Removes the specified tags from the specified Security Assertion Markup Language (SAML)
 * identity provider in IAM. For more information about these providers, see About web identity
 * federation. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 */
export const untagSAMLProvider: API.OperationMethod<
  UntagSAMLProviderRequest & RegionInput,
  UntagSAMLProviderResponse,
  UntagSAMLProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2288, __c143, 0) as any as S.Schema<UntagSAMLProviderRequest>,
  output: __S(2289, __c143, 1) as any as S.Schema<UntagSAMLProviderResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagSAMLProvider",
  telemetry: TELEMETRY,
  span: "UntagSAMLProvider",
}));

export type UntagServerCertificateError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Removes the specified tags from the IAM server certificate.
 * For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 *
 * For certificates in a Region supported by Certificate Manager (ACM), we
 * recommend that you don't use IAM server certificates. Instead, use ACM to provision,
 * manage, and deploy your server certificates. For more information about IAM server
 * certificates, Working with server
 * certificates in the *IAM User Guide*.
 */
export const untagServerCertificate: API.OperationMethod<
  UntagServerCertificateRequest & RegionInput,
  UntagServerCertificateResponse,
  UntagServerCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2304, __c144, 0) as any as S.Schema<UntagServerCertificateRequest>,
  output: __S(2305, __c144, 1) as any as S.Schema<UntagServerCertificateResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagServerCertificate",
  telemetry: TELEMETRY,
  span: "UntagServerCertificate",
}));

export type UntagUserError =
  | ConcurrentModificationException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Removes the specified tags from the user. For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 */
export const untagUser: API.OperationMethod<
  UntagUserRequest & RegionInput,
  UntagUserResponse,
  UntagUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2320, __c145, 0) as any as S.Schema<UntagUserRequest>,
  output: __S(2321, __c145, 1) as any as S.Schema<UntagUserResponse>,
  errors: [ConcurrentModificationException, NoSuchEntityException, ServiceFailureException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagUser",
  telemetry: TELEMETRY,
  span: "UntagUser",
}));

export type UntagWorkloadIdentityProviderError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Removes the specified tag keys from the workload identity provider. In a valid
 * request, IAM ignores keys that are not attached to the resource.
 * For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 */
export const untagWorkloadIdentityProvider: API.OperationMethod<
  UntagWorkloadIdentityProviderRequest & RegionInput,
  UntagWorkloadIdentityProviderResponse,
  UntagWorkloadIdentityProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2336, __c146, 0) as any as S.Schema<UntagWorkloadIdentityProviderRequest>,
  output: __S(2337, __c146, 1) as any as S.Schema<UntagWorkloadIdentityProviderResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagWorkloadIdentityProvider",
  telemetry: TELEMETRY,
  span: "UntagWorkloadIdentityProvider",
}));

export type UntagWorkloadIdentityTemplateError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Removes the specified tag keys from the workload identity template. In a valid
 * request, IAM ignores keys that are not attached to the resource.
 * For more information about tagging, see Tagging IAM resources in the
 * *IAM User Guide*.
 */
export const untagWorkloadIdentityTemplate: API.OperationMethod<
  UntagWorkloadIdentityTemplateRequest & RegionInput,
  UntagWorkloadIdentityTemplateResponse,
  UntagWorkloadIdentityTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2352, __c147, 0) as any as S.Schema<UntagWorkloadIdentityTemplateRequest>,
  output: __S(2353, __c147, 1) as any as S.Schema<UntagWorkloadIdentityTemplateResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagWorkloadIdentityTemplate",
  telemetry: TELEMETRY,
  span: "UntagWorkloadIdentityTemplate",
}));

export type UpdateAccessKeyError =
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Changes the status of the specified access key from Active to Inactive, or vice versa.
 * This operation can be used to disable a user's key as part of a key rotation
 * workflow.
 *
 * If the `UserName` is not specified, the user name is determined implicitly
 * based on the Amazon Web Services access key ID used to sign the request. If a temporary access key is
 * used, then `UserName` is required. If a long-term key is assigned to the
 * user, then `UserName` is not required. This operation works for access keys
 * under the Amazon Web Services account. Consequently, you can use this operation to manage Amazon Web Services account root user
 * credentials even if the Amazon Web Services account has no associated users.
 *
 * For information about rotating keys, see Managing keys and certificates
 * in the *IAM User Guide*.
 */
export const updateAccessKey: API.OperationMethod<
  UpdateAccessKeyRequest & RegionInput,
  UpdateAccessKeyResponse,
  UpdateAccessKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2368, __c148, 0) as any as S.Schema<UpdateAccessKeyRequest>,
  output: __S(2369, __c148, 1) as any as S.Schema<UpdateAccessKeyResponse>,
  errors: [
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAccessKey",
  telemetry: TELEMETRY,
  span: "UpdateAccessKey",
}));

export type UpdateAccountPasswordPolicyError =
  | LimitExceededException
  | MalformedPolicyDocumentException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Updates the password policy settings for the Amazon Web Services account.
 *
 * This operation does not support partial updates. No parameters are required, but
 * if you do not specify a parameter, that parameter's value reverts to its default
 * value. See the **Request Parameters** section for each
 * parameter's default value. Also note that some parameters do not allow the default
 * parameter to be explicitly set. Instead, to invoke the default value, do not include
 * that parameter when you invoke the operation.
 *
 * For more information about using a password policy, see Managing an IAM password
 * policy in the *IAM User Guide*.
 */
export const updateAccountPasswordPolicy: API.OperationMethod<
  UpdateAccountPasswordPolicyRequest & RegionInput,
  UpdateAccountPasswordPolicyResponse,
  UpdateAccountPasswordPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2384, __c149, 0) as any as S.Schema<UpdateAccountPasswordPolicyRequest>,
  output: __S(2385, __c149, 1) as any as S.Schema<UpdateAccountPasswordPolicyResponse>,
  errors: [
    LimitExceededException,
    MalformedPolicyDocumentException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAccountPasswordPolicy",
  telemetry: TELEMETRY,
  span: "UpdateAccountPasswordPolicy",
}));

export type UpdateAssumeRolePolicyError =
  | LimitExceededException
  | MalformedPolicyDocumentException
  | NoSuchEntityException
  | ServiceFailureException
  | UnmodifiableEntityException
  | CommonErrors;
/**
 * Updates the policy that grants an IAM entity permission to assume a role. This is
 * typically referred to as the "role trust policy". For more information about roles, see
 * Using roles to
 * delegate permissions and federate identities.
 */
export const updateAssumeRolePolicy: API.OperationMethod<
  UpdateAssumeRolePolicyRequest & RegionInput,
  UpdateAssumeRolePolicyResponse,
  UpdateAssumeRolePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2400, __c150, 0) as any as S.Schema<UpdateAssumeRolePolicyRequest>,
  output: __S(2401, __c150, 1) as any as S.Schema<UpdateAssumeRolePolicyResponse>,
  errors: [
    LimitExceededException,
    MalformedPolicyDocumentException,
    NoSuchEntityException,
    ServiceFailureException,
    UnmodifiableEntityException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAssumeRolePolicy",
  telemetry: TELEMETRY,
  span: "UpdateAssumeRolePolicy",
}));

export type UpdateDelegationRequestError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Updates an existing delegation request with additional information. When the delegation
 * request is updated, it reaches the `PENDING_APPROVAL` state.
 *
 * Once a delegation request has an owner, that owner gets a default permission to update the
 * delegation request. For more details, see
 *
 * Managing Permissions for Delegation Requests.
 */
export const updateDelegationRequest: API.OperationMethod<
  UpdateDelegationRequestRequest & RegionInput,
  UpdateDelegationRequestResponse,
  UpdateDelegationRequestError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2416, __c151, 0) as any as S.Schema<UpdateDelegationRequestRequest>,
  output: __S(2417, __c151, 1) as any as S.Schema<UpdateDelegationRequestResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateDelegationRequest",
  telemetry: TELEMETRY,
  span: "UpdateDelegationRequest",
}));

export type UpdateGroupError =
  | EntityAlreadyExistsException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Updates the name and/or the path of the specified IAM group.
 *
 * You should understand the implications of changing a group's path or name. For
 * more information, see Renaming users and
 * groups in the *IAM User Guide*.
 *
 * The person making the request (the principal), must have permission to change the
 * role group with the old name and the new name. For example, to change the group
 * named `Managers` to `MGRs`, the principal must have a policy
 * that allows them to update both groups. If the principal has permission to update
 * the `Managers` group, but not the `MGRs` group, then the
 * update fails. For more information about permissions, see Access management.
 */
export const updateGroup: API.OperationMethod<
  UpdateGroupRequest & RegionInput,
  UpdateGroupResponse,
  UpdateGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2432, __c152, 0) as any as S.Schema<UpdateGroupRequest>,
  output: __S(2433, __c152, 1) as any as S.Schema<UpdateGroupResponse>,
  errors: [
    EntityAlreadyExistsException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateGroup",
  telemetry: TELEMETRY,
  span: "UpdateGroup",
}));

export type UpdateLoginProfileError =
  | EntityTemporarilyUnmodifiableException
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | PasswordPolicyViolationException
  | ServiceFailureException
  | CommonErrors;
/**
 * Changes the password or the maximum sign-in session duration for the specified
 * IAM user. You can use the CLI, the Amazon Web Services
 * API, or the **Users** page in the IAM console to change
 * the password for any IAM user. Use ChangePassword to
 * change your own password in the **My Security Credentials**
 * page in the Amazon Web Services Management Console.
 *
 * For more information about modifying passwords, see Managing passwords in the
 * *IAM User Guide*.
 */
export const updateLoginProfile: API.OperationMethod<
  UpdateLoginProfileRequest & RegionInput,
  UpdateLoginProfileResponse,
  UpdateLoginProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2448, __c153, 0) as any as S.Schema<UpdateLoginProfileRequest>,
  output: __S(2449, __c153, 1) as any as S.Schema<UpdateLoginProfileResponse>,
  errors: [
    EntityTemporarilyUnmodifiableException,
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    PasswordPolicyViolationException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateLoginProfile",
  telemetry: TELEMETRY,
  span: "UpdateLoginProfile",
}));

export type UpdateOpenIDConnectProviderError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Updates the configuration of an existing IAM OpenID Connect (OIDC) identity provider
 * resource object. Use this operation to set, change, or remove the trusted identity
 * propagation context provider, and to associate or disassociate an IAM Identity Center
 * instance with the provider.
 *
 * This operation does not update the OIDC provider's server certificate thumbprints.
 * Thumbprints are managed only by the UpdateOpenIDConnectProviderThumbprint operation. To change a provider's
 * thumbprints, call that operation instead.
 *
 * To remove a configuration rather than replace it, use the
 * `RemoveContextProvider` and `RemoveIdentityCenterInstance`
 * parameters. For each configuration, provide either the new value or the corresponding
 * `Remove` flag in a single request, but not both. For example, specifying
 * both `ContextProvider` and `RemoveContextProvider` in the same
 * request is not allowed.
 *
 * A single request can change either the context provider or the IAM Identity Center
 * association, but not both. To change both, make separate
 * `UpdateOpenIDConnectProvider` requests. To remove the context provider,
 * first remove the IAM Identity Center association in a separate request.
 *
 * To control who can configure trusted identity propagation on an OIDC provider, use the
 * iam:EnableIdentityPropagation, iam:EnableIdentityCenterAssociation, iam:ResourceIdentityProviderIssuers, iam:RequestIdentityCenterInstanceArn, and iam:ResourceIdentityCenterInstanceArn condition keys in IAM
 * policies. The `Request` keys contain the values in the request. The
 * `Resource` keys contain the values stored on the provider.
 */
export const updateOpenIDConnectProvider: API.OperationMethod<
  UpdateOpenIDConnectProviderRequest & RegionInput,
  UpdateOpenIDConnectProviderResponse,
  UpdateOpenIDConnectProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2464, __c154, 0) as any as S.Schema<UpdateOpenIDConnectProviderRequest>,
  output: __S(2465, __c154, 1) as any as S.Schema<UpdateOpenIDConnectProviderResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateOpenIDConnectProvider",
  telemetry: TELEMETRY,
  span: "UpdateOpenIDConnectProvider",
}));

export type UpdateOpenIDConnectProviderThumbprintError =
  | ConcurrentModificationException
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Replaces the existing list of server certificate thumbprints associated with an OpenID
 * Connect (OIDC) provider resource object with a new list of thumbprints.
 *
 * The list that you pass with this operation completely replaces the existing list of
 * thumbprints. (The lists are not merged.)
 *
 * Typically, you need to update a thumbprint only when the identity provider certificate
 * changes, which occurs rarely. However, if the provider's certificate
 * *does* change, any attempt to assume an IAM role that specifies
 * the OIDC provider as a principal fails until the certificate thumbprint is
 * updated.
 *
 * Amazon Web Services secures communication with OIDC identity providers (IdPs) using our library of
 * trusted root certificate authorities (CAs) to verify the JSON Web Key Set (JWKS)
 * endpoint's TLS certificate. If your OIDC IdP relies on a certificate that is not signed
 * by one of these trusted CAs, only then we secure communication using the thumbprints set
 * in the IdP's configuration.
 *
 * Trust for the OIDC provider is derived from the provider certificate and is
 * validated by the thumbprint. Therefore, it is best to limit access to the
 * `UpdateOpenIDConnectProviderThumbprint` operation to highly
 * privileged users.
 */
export const updateOpenIDConnectProviderThumbprint: API.OperationMethod<
  UpdateOpenIDConnectProviderThumbprintRequest & RegionInput,
  UpdateOpenIDConnectProviderThumbprintResponse,
  UpdateOpenIDConnectProviderThumbprintError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2480, __c155, 0) as any as S.Schema<UpdateOpenIDConnectProviderThumbprintRequest>,
  output: __S(2481, __c155, 1) as any as S.Schema<UpdateOpenIDConnectProviderThumbprintResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateOpenIDConnectProviderThumbprint",
  telemetry: TELEMETRY,
  span: "UpdateOpenIDConnectProviderThumbprint",
}));

export type UpdateRoleError =
  | InvalidInputException
  | NoSuchEntityException
  | ServiceFailureException
  | UnmodifiableEntityException
  | CommonErrors;
/**
 * Updates the description, maximum session duration, or maximum sign-in session duration
 * of a role. You cannot change the maximum sign-in session duration of a service-linked
 * role.
 */
export const updateRole: API.OperationMethod<
  UpdateRoleRequest & RegionInput,
  UpdateRoleResponse,
  UpdateRoleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2496, __c156, 0) as any as S.Schema<UpdateRoleRequest>,
  output: __S(2497, __c156, 1) as any as S.Schema<UpdateRoleResponse>,
  errors: [
    InvalidInputException,
    NoSuchEntityException,
    ServiceFailureException,
    UnmodifiableEntityException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateRole",
  telemetry: TELEMETRY,
  span: "UpdateRole",
}));

export type UpdateRoleDescriptionError =
  | NoSuchEntityException
  | ServiceFailureException
  | UnmodifiableEntityException
  | CommonErrors;
/**
 * Use UpdateRole instead.
 *
 * Modifies only the description of a role. This operation performs the same function as
 * the `Description` parameter in the `UpdateRole` operation.
 */
export const updateRoleDescription: API.OperationMethod<
  UpdateRoleDescriptionRequest & RegionInput,
  UpdateRoleDescriptionResponse,
  UpdateRoleDescriptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2512, __c157, 0) as any as S.Schema<UpdateRoleDescriptionRequest>,
  output: __S(2513, __c157, 1) as any as S.Schema<UpdateRoleDescriptionResponse>,
  errors: [NoSuchEntityException, ServiceFailureException, UnmodifiableEntityException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateRoleDescription",
  telemetry: TELEMETRY,
  span: "UpdateRoleDescription",
}));

export type UpdateSAMLProviderError =
  | ConcurrentModificationException
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Updates the metadata document, SAML encryption settings, and private keys for an
 * existing SAML provider. To rotate private keys, add your new private key and then remove
 * the old key in a separate request.
 *
 * You can also use this operation to set, change, or remove the trusted identity
 * propagation context provider, and to associate or disassociate an IAM Identity Center
 * instance with the provider. To remove a configuration rather than replace it, use the
 * `RemoveContextProvider` and `RemoveIdentityCenterInstance`
 * parameters. For each configuration, provide either the new value or the corresponding
 * `Remove` flag in a single request, but not both.
 *
 * A single request can change either the context provider or the provider metadata, but
 * not both. Provider metadata includes the SAML metadata document, assertion encryption
 * mode, private keys, and IAM Identity Center association. To change both, make separate
 * `UpdateSAMLProvider` requests. To remove the context provider, first
 * remove the IAM Identity Center association in a separate request.
 *
 * To control who can configure trusted identity propagation on a SAML provider, use the
 * iam:EnableIdentityPropagation, iam:EnableIdentityCenterAssociation, iam:RequestIdentityProviderIssuers, iam:ResourceIdentityProviderIssuers, iam:RequestIdentityCenterInstanceArn, and iam:ResourceIdentityCenterInstanceArn condition keys in IAM
 * policies. The `Request` keys contain the values in the request. The
 * `Resource` keys contain the values stored on the provider.
 */
export const updateSAMLProvider: API.OperationMethod<
  UpdateSAMLProviderRequest & RegionInput,
  UpdateSAMLProviderResponse,
  UpdateSAMLProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2528, __c158, 0) as any as S.Schema<UpdateSAMLProviderRequest>,
  output: __S(2529, __c158, 1) as any as S.Schema<UpdateSAMLProviderResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateSAMLProvider",
  telemetry: TELEMETRY,
  span: "UpdateSAMLProvider",
}));

export type UpdateServerCertificateError =
  | EntityAlreadyExistsException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Updates the name and/or the path of the specified server certificate stored in
 * IAM.
 *
 * For more information about working with server certificates, see Working
 * with server certificates in the *IAM User Guide*. This
 * topic also includes a list of Amazon Web Services services that can use the server certificates that
 * you manage with IAM.
 *
 * You should understand the implications of changing a server certificate's path or
 * name. For more information, see Renaming a server certificate in the
 * *IAM User Guide*.
 *
 * The person making the request (the principal), must have permission to change the
 * server certificate with the old name and the new name. For example, to change the
 * certificate named `ProductionCert` to `ProdCert`, the
 * principal must have a policy that allows them to update both certificates. If the
 * principal has permission to update the `ProductionCert` group, but not
 * the `ProdCert` certificate, then the update fails. For more information
 * about permissions, see Access management in the *IAM User Guide*.
 */
export const updateServerCertificate: API.OperationMethod<
  UpdateServerCertificateRequest & RegionInput,
  UpdateServerCertificateResponse,
  UpdateServerCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2544, __c159, 0) as any as S.Schema<UpdateServerCertificateRequest>,
  output: __S(2545, __c159, 1) as any as S.Schema<UpdateServerCertificateResponse>,
  errors: [
    EntityAlreadyExistsException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateServerCertificate",
  telemetry: TELEMETRY,
  span: "UpdateServerCertificate",
}));

export type UpdateServiceSpecificCredentialError = NoSuchEntityException | CommonErrors;
/**
 * Sets the status of a service-specific credential to `Active` or
 * `Inactive`. Service-specific credentials that are inactive cannot be used
 * for authentication to the service. This operation can be used to disable a user's
 * service-specific credential as part of a credential rotation work flow.
 */
export const updateServiceSpecificCredential: API.OperationMethod<
  UpdateServiceSpecificCredentialRequest & RegionInput,
  UpdateServiceSpecificCredentialResponse,
  UpdateServiceSpecificCredentialError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2560, __c160, 0) as any as S.Schema<UpdateServiceSpecificCredentialRequest>,
  output: __S(2561, __c160, 1) as any as S.Schema<UpdateServiceSpecificCredentialResponse>,
  errors: [NoSuchEntityException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateServiceSpecificCredential",
  telemetry: TELEMETRY,
  span: "UpdateServiceSpecificCredential",
}));

export type UpdateSigningCertificateError =
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Changes the status of the specified user signing certificate from active to disabled,
 * or vice versa. This operation can be used to disable an IAM user's signing
 * certificate as part of a certificate rotation work flow.
 *
 * If the `UserName` field is not specified, the user name is determined
 * implicitly based on the Amazon Web Services access key ID used to sign the request. This operation
 * works for access keys under the Amazon Web Services account. Consequently, you can use this operation
 * to manage Amazon Web Services account root user credentials even if the Amazon Web Services account has no associated
 * users.
 */
export const updateSigningCertificate: API.OperationMethod<
  UpdateSigningCertificateRequest & RegionInput,
  UpdateSigningCertificateResponse,
  UpdateSigningCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2576, __c161, 0) as any as S.Schema<UpdateSigningCertificateRequest>,
  output: __S(2577, __c161, 1) as any as S.Schema<UpdateSigningCertificateResponse>,
  errors: [
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateSigningCertificate",
  telemetry: TELEMETRY,
  span: "UpdateSigningCertificate",
}));

export type UpdateSSHPublicKeyError = InvalidInputException | NoSuchEntityException | CommonErrors;
/**
 * Sets the status of an IAM user's SSH public key to active or inactive. SSH public
 * keys that are inactive cannot be used for authentication. This operation can be used to
 * disable a user's SSH public key as part of a key rotation work flow.
 *
 * The SSH public key affected by this operation is used only for authenticating the
 * associated IAM user to an CodeCommit repository. For more information about using SSH keys
 * to authenticate to an CodeCommit repository, see Set up CodeCommit for
 * SSH connections in the *CodeCommit User Guide*.
 */
export const updateSSHPublicKey: API.OperationMethod<
  UpdateSSHPublicKeyRequest & RegionInput,
  UpdateSSHPublicKeyResponse,
  UpdateSSHPublicKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2592, __c162, 0) as any as S.Schema<UpdateSSHPublicKeyRequest>,
  output: __S(2593, __c162, 1) as any as S.Schema<UpdateSSHPublicKeyResponse>,
  errors: [InvalidInputException, NoSuchEntityException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateSSHPublicKey",
  telemetry: TELEMETRY,
  span: "UpdateSSHPublicKey",
}));

export type UpdateUserError =
  | ConcurrentModificationException
  | EntityAlreadyExistsException
  | EntityTemporarilyUnmodifiableException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Updates the name and/or the path of the specified IAM user.
 *
 * You should understand the implications of changing an IAM user's path or
 * name. For more information, see Renaming an IAM
 * user and Renaming an IAM
 * group in the *IAM User Guide*.
 *
 * To change a user name, the requester must have appropriate permissions on both
 * the source object and the target object. For example, to change Bob to Robert, the
 * entity making the request must have permission on Bob and Robert, or must have
 * permission on all (*). For more information about permissions, see Permissions and policies.
 */
export const updateUser: API.OperationMethod<
  UpdateUserRequest & RegionInput,
  UpdateUserResponse,
  UpdateUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2608, __c163, 0) as any as S.Schema<UpdateUserRequest>,
  output: __S(2609, __c163, 1) as any as S.Schema<UpdateUserResponse>,
  errors: [
    ConcurrentModificationException,
    EntityAlreadyExistsException,
    EntityTemporarilyUnmodifiableException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateUser",
  telemetry: TELEMETRY,
  span: "UpdateUser",
}));

export type UpdateWorkloadIdentityProviderOutboundSignerError =
  | ConcurrentModificationException
  | InvalidInputException
  | LimitExceededException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Rotates the X.509 outbound signer in a slot to a different Amazon Web Services Private CA
 * certificate authority with the same key algorithm. You can also use it to cancel or
 * re-time a rotation that is already in progress.
 *
 * For an organization-scoped provider, only the organization's management account or a
 * delegated administrator can call this operation.
 *
 * The certificate authority you specify determines what happens:
 *
 * - **A new authority** - IAM adds a new
 * entry that starts signing after `SigningDelayInHours`. The current
 * signer keeps signing until that moment and then stops, so there is no gap and no
 * overlap in signing. The current signer stays `VALIDATING` for 12
 * hours after it stops, then becomes `INACTIVE`.
 *
 * - **The authority that is currently signing**
 * - If a rotation is pending, IAM cancels it and signing continues
 * without interruption. If no rotation is pending, the request makes no
 * change.
 *
 * - **The authority that is being rotated in**
 * - This changes the rotation's timing. Its start time moves to now plus
 * `SigningDelayInHours`, and the current signer stops at that same
 * moment. IAM adds no entry. You can shorten the delay, and IAM does not
 * check that the delay leaves verifiers enough time to obtain the new trust
 * material.
 *
 * - An authority whose entry in the slot has stopped
 * signing - An entry that is disabled,
 * `VALIDATING` or `INACTIVE` attaches again as the incoming
 * signer, following the rotation process above.
 *
 * A slot holds at most five entries. When a rotation would exceed that, IAM first
 * deletes the oldest `INACTIVE` entries in the slot, calling DeleteWorkloadIdentityProviderOutboundSigner on your behalf. Those
 * deletions are permanent even if the rotation then fails. If there are not enough
 * `INACTIVE` entries, the request fails with
 * `LimitExceededException`.
 *
 * This operation only rotates within a slot. The certificate authority must therefore
 * use the same key algorithm as the slot's signer, and it must meet the certificate
 * authority requirements listed under CreateWorkloadIdentityProviderOutboundSigner. To start using a different
 * key algorithm, use `CreateWorkloadIdentityProviderOutboundSigner` to fill
 * that slot.
 */
export const updateWorkloadIdentityProviderOutboundSigner: API.OperationMethod<
  UpdateWorkloadIdentityProviderOutboundSignerRequest & RegionInput,
  UpdateWorkloadIdentityProviderOutboundSignerResponse,
  UpdateWorkloadIdentityProviderOutboundSignerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(
    2624,
    __c164,
    0,
  ) as any as S.Schema<UpdateWorkloadIdentityProviderOutboundSignerRequest>,
  output: __S(
    2625,
    __c164,
    1,
  ) as any as S.Schema<UpdateWorkloadIdentityProviderOutboundSignerResponse>,
  errors: [
    ConcurrentModificationException,
    InvalidInputException,
    LimitExceededException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateWorkloadIdentityProviderOutboundSigner",
  telemetry: TELEMETRY,
  span: "UpdateWorkloadIdentityProviderOutboundSigner",
}));

export type UploadServerCertificateError =
  | ConcurrentModificationException
  | EntityAlreadyExistsException
  | InvalidInputException
  | KeyPairMismatchException
  | LimitExceededException
  | MalformedCertificateException
  | ServiceFailureException
  | CommonErrors;
/**
 * Uploads a server certificate entity for the Amazon Web Services account. The server certificate
 * entity includes a public key certificate, a private key, and an optional certificate
 * chain, which should all be PEM-encoded.
 *
 * We recommend that you use Certificate Manager to
 * provision, manage, and deploy your server certificates. With ACM you can request a
 * certificate, deploy it to Amazon Web Services resources, and let ACM handle certificate renewals for
 * you. Certificates provided by ACM are free. For more information about using ACM,
 * see the Certificate Manager User
 * Guide.
 *
 * For more information about working with server certificates, see Working
 * with server certificates in the *IAM User Guide*. This
 * topic includes a list of Amazon Web Services services that can use the server certificates that you
 * manage with IAM.
 *
 * For information about the number of server certificates you can upload, see IAM and STS
 * quotas in the *IAM User Guide*.
 *
 * Because the body of the public key certificate, private key, and the certificate
 * chain can be large, you should use POST rather than GET when calling
 * `UploadServerCertificate`. For information about setting up
 * signatures and authorization through the API, see Signing Amazon Web Services API
 * requests in the *Amazon Web Services General Reference*. For general
 * information about using the Query API with IAM, see Calling the API by making HTTP query
 * requests in the *IAM User Guide*.
 */
export const uploadServerCertificate: API.OperationMethod<
  UploadServerCertificateRequest & RegionInput,
  UploadServerCertificateResponse,
  UploadServerCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2640, __c165, 0) as any as S.Schema<UploadServerCertificateRequest>,
  output: __S(2641, __c165, 1) as any as S.Schema<UploadServerCertificateResponse>,
  errors: [
    ConcurrentModificationException,
    EntityAlreadyExistsException,
    InvalidInputException,
    KeyPairMismatchException,
    LimitExceededException,
    MalformedCertificateException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UploadServerCertificate",
  telemetry: TELEMETRY,
  span: "UploadServerCertificate",
}));

export type UploadSigningCertificateError =
  | ConcurrentModificationException
  | DuplicateCertificateException
  | EntityAlreadyExistsException
  | InvalidCertificateException
  | LimitExceededException
  | MalformedCertificateException
  | NoSuchEntityException
  | ServiceFailureException
  | CommonErrors;
/**
 * Uploads an X.509 signing certificate and associates it with the specified IAM user.
 * Some Amazon Web Services services require you to use certificates to validate requests that are signed
 * with a corresponding private key. When you upload the certificate, its default status is
 * `Active`.
 *
 * For information about when you would use an X.509 signing certificate, see Managing
 * server certificates in IAM in the
 * *IAM User Guide*.
 *
 * If the `UserName` is not specified, the IAM user name is determined
 * implicitly based on the Amazon Web Services access key ID used to sign the request. This operation
 * works for access keys under the Amazon Web Services account. Consequently, you can use this operation
 * to manage Amazon Web Services account root user credentials even if the Amazon Web Services account has no associated
 * users.
 *
 * Because the body of an X.509 certificate can be large, you should use POST rather
 * than GET when calling `UploadSigningCertificate`. For information about
 * setting up signatures and authorization through the API, see Signing
 * Amazon Web Services API requests in the *Amazon Web Services General Reference*. For
 * general information about using the Query API with IAM, see Making query
 * requests in the *IAM User Guide*.
 */
export const uploadSigningCertificate: API.OperationMethod<
  UploadSigningCertificateRequest & RegionInput,
  UploadSigningCertificateResponse,
  UploadSigningCertificateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2656, __c166, 0) as any as S.Schema<UploadSigningCertificateRequest>,
  output: __S(2657, __c166, 1) as any as S.Schema<UploadSigningCertificateResponse>,
  errors: [
    ConcurrentModificationException,
    DuplicateCertificateException,
    EntityAlreadyExistsException,
    InvalidCertificateException,
    LimitExceededException,
    MalformedCertificateException,
    NoSuchEntityException,
    ServiceFailureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UploadSigningCertificate",
  telemetry: TELEMETRY,
  span: "UploadSigningCertificate",
}));

export type UploadSSHPublicKeyError =
  | DuplicateSSHPublicKeyException
  | InvalidPublicKeyException
  | LimitExceededException
  | NoSuchEntityException
  | UnrecognizedPublicKeyEncodingException
  | CommonErrors;
/**
 * Uploads an SSH public key and associates it with the specified IAM user.
 *
 * The SSH public key uploaded by this operation can be used only for authenticating the
 * associated IAM user to an CodeCommit repository. For more information about using SSH keys
 * to authenticate to an CodeCommit repository, see Set up CodeCommit for
 * SSH connections in the *CodeCommit User Guide*.
 */
export const uploadSSHPublicKey: API.OperationMethod<
  UploadSSHPublicKeyRequest & RegionInput,
  UploadSSHPublicKeyResponse,
  UploadSSHPublicKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2672, __c167, 0) as any as S.Schema<UploadSSHPublicKeyRequest>,
  output: __S(2673, __c167, 1) as any as S.Schema<UploadSSHPublicKeyResponse>,
  errors: [
    DuplicateSSHPublicKeyException,
    InvalidPublicKeyException,
    LimitExceededException,
    NoSuchEntityException,
    UnrecognizedPublicKeyEncodingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UploadSSHPublicKey",
  telemetry: TELEMETRY,
  span: "UploadSSHPublicKey",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.String, PolicyArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DetachUserPolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DetachUserPolicyResponse",
      });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisableOrganizationLevelResourcesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          OrganizationId: S.optional(S.String),
          EnabledFeatures: S.optional(__S(32, __c2, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "DisableOrganizationLevelResourcesResponse" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisableOrganizationsRootCredentialsManagementRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          OrganizationId: S.optional(S.String),
          EnabledFeatures: S.optional(__S(32, __c2, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "DisableOrganizationsRootCredentialsManagementResponse" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisableOrganizationsRootSessionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          OrganizationId: S.optional(S.String),
          EnabledFeatures: S.optional(__S(32, __c2, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "DisableOrganizationsRootSessionsResponse" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisableOutboundWebIdentityFederationRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DisableOutboundWebIdentityFederationResponse",
      });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkloadIdentityProviderArn: S.String, SignerType: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisableWorkloadIdentityProviderOutboundSignerRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DisableWorkloadIdentityProviderOutboundSignerResponse",
      });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.String,
          SerialNumber: S.String,
          AuthenticationCode1: S.String,
          AuthenticationCode2: S.String,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "EnableMFADeviceRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "EnableMFADeviceResponse",
      });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "EnableOrganizationLevelResourcesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          OrganizationId: S.optional(S.String),
          EnabledFeatures: S.optional(__S(32, __c2, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "EnableOrganizationLevelResourcesResponse" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "EnableOrganizationsRootCredentialsManagementRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          OrganizationId: S.optional(S.String),
          EnabledFeatures: S.optional(__S(32, __c2, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "EnableOrganizationsRootCredentialsManagementResponse" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "EnableOrganizationsRootSessionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          OrganizationId: S.optional(S.String),
          EnabledFeatures: S.optional(__S(32, __c2, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "EnableOrganizationsRootSessionsResponse" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "EnableOutboundWebIdentityFederationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ IssuerIdentifier: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "EnableOutboundWebIdentityFederationResponse" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          WorkloadIdentityProviderArn: S.String,
          SignerType: S.String,
          SigningDelayInHours: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "EnableWorkloadIdentityProviderOutboundSignerRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "EnableWorkloadIdentityProviderOutboundSignerResponse",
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
      ).annotate({ identifier: "GenerateCredentialReportRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ State: S.optional(S.String), Description: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "GenerateCredentialReportResponse" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ EntityPath: S.String, OrganizationsPolicyId: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GenerateOrganizationsAccessReportRequest" });
    case 1:
      return S.suspend(() => S.Struct({ JobId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "GenerateOrganizationsAccessReportResponse",
      });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Arn: S.String, Granularity: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GenerateServiceLastAccessedDetailsRequest" });
    case 1:
      return S.suspend(() => S.Struct({ JobId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "GenerateServiceLastAccessedDetailsResponse",
      });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccessKeyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAccessKeyLastUsedRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          LastUsedDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ServiceName: S.String,
          Region: S.String,
        }),
      ).annotate({ identifier: "AccessKeyLastUsed" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          UserName: S.optional(S.String),
          AccessKeyLastUsed: S.optional(__S(257, __c16, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "GetAccessKeyLastUsedResponse" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          Filter: S.optional(__S(272, __c17, 0)),
          MaxItems: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetAccountAuthorizationDetailsRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({ PolicyName: S.optional(S.String), PolicyDocument: S.optional(S.String) }),
      ).annotate({ identifier: "PolicyDetail" });
    case 3:
      return S.Array(__S(274, __c17, 2));
    case 4:
      return S.Array(S.String);
    case 5:
      return S.suspend(() =>
        S.Struct({
          Path: S.optional(S.String),
          UserName: S.optional(S.String),
          UserId: S.optional(S.String),
          Arn: S.optional(S.String),
          CreateDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          UserPolicyList: S.optional(__S(275, __c17, 3)),
          GroupList: S.optional(__S(276, __c17, 4)),
          AttachedManagedPolicies: S.optional(__S(289, __c18, 1)),
          PermissionsBoundary: S.optional(__S(2752, __c172, 0)),
          Tags: S.optional(__S(2721, __c170, 1)),
        }),
      ).annotate({ identifier: "UserDetail" });
    case 6:
      return S.Array(__S(277, __c17, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          Path: S.optional(S.String),
          GroupName: S.optional(S.String),
          GroupId: S.optional(S.String),
          Arn: S.optional(S.String),
          CreateDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          GroupPolicyList: S.optional(__S(275, __c17, 3)),
          AttachedManagedPolicies: S.optional(__S(289, __c18, 1)),
        }),
      ).annotate({ identifier: "GroupDetail" });
    case 8:
      return S.Array(__S(279, __c17, 7));
    case 9:
      return S.suspend(() =>
        S.Struct({
          Path: S.optional(S.String),
          RoleName: S.optional(S.String),
          RoleId: S.optional(S.String),
          Arn: S.optional(S.String),
          CreateDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          AssumeRolePolicyDocument: S.optional(S.String),
          InstanceProfileList: S.optional(__S(304, __c19, 0)),
          RolePolicyList: S.optional(__S(275, __c17, 3)),
          AttachedManagedPolicies: S.optional(__S(289, __c18, 1)),
          PermissionsBoundary: S.optional(__S(2752, __c172, 0)),
          Tags: S.optional(__S(2721, __c170, 1)),
          RoleLastUsed: S.optional(__S(2736, __c171, 0)),
        }),
      ).annotate({ identifier: "RoleDetail" });
    case 10:
      return S.Array(__S(281, __c17, 9));
    case 11:
      return S.suspend(() =>
        S.Struct({
          PolicyName: S.optional(S.String),
          PolicyId: S.optional(S.String),
          Arn: S.optional(S.String),
          Path: S.optional(S.String),
          DefaultVersionId: S.optional(S.String),
          AttachmentCount: S.optional(S.Number),
          PermissionsBoundaryUsageCount: S.optional(S.Number),
          IsAttachable: S.optional(S.Boolean),
          Description: S.optional(S.String),
          CreateDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          UpdateDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          PolicyVersionList: S.optional(__S(320, __c20, 0)),
        }),
      ).annotate({ identifier: "ManagedPolicyDetail" });
    case 12:
      return S.Array(__S(283, __c17, 11));
    case 13:
      return S.suspend(() =>
        S.Struct({
          UserDetailList: S.optional(__S(278, __c17, 6)),
          GroupDetailList: S.optional(__S(280, __c17, 8)),
          RoleDetailList: S.optional(__S(282, __c17, 10)),
          Policies: S.optional(__S(284, __c17, 12)),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetAccountAuthorizationDetailsResponse" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PolicyName: S.optional(S.String), PolicyArn: S.optional(S.String) }),
      ).annotate({ identifier: "AttachedPolicy" });
    case 1:
      return S.Array(__S(288, __c18, 0));
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(3008, __c188, 0));
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(3184, __c199, 0));
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAccountPasswordPolicyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          MinimumPasswordLength: S.optional(S.Number),
          RequireSymbols: S.optional(S.Boolean),
          RequireNumbers: S.optional(S.Boolean),
          RequireUppercaseCharacters: S.optional(S.Boolean),
          RequireLowercaseCharacters: S.optional(S.Boolean),
          AllowUsersToChangePassword: S.optional(S.Boolean),
          ExpirePasswords: S.optional(S.Boolean),
          MaxPasswordAge: S.optional(S.Number),
          PasswordReusePrevention: S.optional(S.Number),
          HardExpiry: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "PasswordPolicy" });
    case 2:
      return S.suspend(() => S.Struct({ PasswordPolicy: __S(337, __c21, 1) }).pipe(ns)).annotate({
        identifier: "GetAccountPasswordPolicyResponse",
      });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAccountPropertiesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Properties: S.optional(__S(368, __c23, 0)) }).pipe(ns),
      ).annotate({ identifier: "GetAccountPropertiesResponse" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAccountSummaryRequest" });
    case 1:
      return S.Record(S.String, /*@__PURE__*/ S.Number.pipe(S.optional));
    case 2:
      return S.suspend(() =>
        S.Struct({ SummaryMap: S.optional(__S(385, __c24, 1)) }).pipe(ns),
      ).annotate({ identifier: "GetAccountSummaryResponse" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PolicyInputList: __S(432, __c27, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetContextKeysForCustomPolicyRequest" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ContextKeyNames: S.optional(__S(433, __c27, 1)) }).pipe(ns),
      ).annotate({ identifier: "GetContextKeysForPolicyResponse" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.Array(S.String);
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PolicySourceArn: S.String,
          PolicyInputList: S.optional(__S(432, __c27, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetContextKeysForPrincipalPolicyRequest" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetCredentialReportRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Content: S.optional(T.Blob),
          ReportFormat: S.optional(S.String),
          GeneratedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }).pipe(ns),
      ).annotate({ identifier: "GetCredentialReportResponse" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DelegationRequestId: S.String,
          DelegationPermissionCheck: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetDelegationRequestRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DelegationRequest: S.optional(__S(497, __c31, 1)),
          PermissionCheckStatus: S.optional(S.String),
          PermissionCheckResult: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetDelegationRequestResponse" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          DelegationRequestId: S.optional(S.String),
          OwnerAccountId: S.optional(S.String),
          Description: S.optional(S.String),
          RequestMessage: S.optional(S.String),
          Permissions: S.optional(__S(2947, __c184, 3)),
          PermissionPolicy: S.optional(S.String),
          RolePermissionRestrictionArns: S.optional(__S(496, __c31, 0)),
          OwnerId: S.optional(S.String),
          ApproverId: S.optional(S.String),
          State: S.optional(S.String),
          ExpirationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          RequestorId: S.optional(S.String),
          RequestorName: S.optional(S.String),
          CreateDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          SessionDuration: S.optional(S.Number),
          RedirectUrl: S.optional(S.String),
          Notes: S.optional(S.String),
          RejectionReason: S.optional(S.String),
          OnlySendByOwner: S.optional(S.Boolean),
          UpdatedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "DelegationRequest" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GroupName: S.String,
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetGroupRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Group: __S(2976, __c186, 0),
          Users: __S(528, __c33, 0),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetGroupResponse" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(3296, __c206, 0));
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GroupName: S.String, PolicyName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetGroupPolicyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ GroupName: S.String, PolicyName: S.String, PolicyDocument: S.String }).pipe(ns),
      ).annotate({ identifier: "GetGroupPolicyResponse" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ EntityArn: S.String, Locale: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetHumanReadableSummaryRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SummaryContent: S.optional(S.String),
          Locale: S.optional(S.String),
          SummaryState: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetHumanReadableSummaryResponse" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ InstanceProfileName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetInstanceProfileRequest" });
    case 1:
      return S.suspend(() => S.Struct({ InstanceProfile: __S(3008, __c188, 0) }).pipe(ns)).annotate(
        { identifier: "GetInstanceProfileResponse" },
      );
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetLoginProfileRequest" });
    case 1:
      return S.suspend(() => S.Struct({ LoginProfile: __S(3056, __c191, 0) }).pipe(ns)).annotate({
        identifier: "GetLoginProfileResponse",
      });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SerialNumber: S.String, UserName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetMFADeviceRequest" });
    case 1:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
    case 2:
      return S.suspend(() =>
        S.Struct({
          UserName: S.optional(S.String),
          SerialNumber: S.String,
          EnableDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Certifications: S.optional(__S(609, __c38, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "GetMFADeviceResponse" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ OpenIDConnectProviderArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetOpenIDConnectProviderRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Url: S.optional(S.String),
          ClientIDList: S.optional(__S(3088, __c193, 0)),
          ThumbprintList: S.optional(__S(3104, __c194, 0)),
          CreateDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Tags: S.optional(__S(2721, __c170, 1)),
          ContextProvider: S.optional(__S(3122, __c195, 2)),
          IdentityCenterInstanceArn: S.optional(S.String),
          IdentityStoreArn: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetOpenIDConnectProviderResponse" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          JobId: S.String,
          MaxItems: S.optional(S.Number),
          Marker: S.optional(S.String),
          SortKey: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetOrganizationsAccessReportRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ServiceName: S.String,
          ServiceNamespace: S.String,
          Region: S.optional(S.String),
          EntityPath: S.optional(S.String),
          LastAuthenticatedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          TotalAuthenticatedEntities: S.optional(S.Number),
        }),
      ).annotate({ identifier: "AccessDetail" });
    case 2:
      return S.Array(__S(641, __c40, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          JobStatus: S.String,
          JobCreationDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          JobCompletionDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          NumberOfServicesAccessible: S.optional(S.Number),
          NumberOfServicesNotAccessed: S.optional(S.Number),
          AccessDetails: S.optional(__S(642, __c40, 2)),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
          ErrorDetails: S.optional(__S(656, __c41, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "GetOrganizationsAccessReportResponse" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Message: S.String, Code: S.String })).annotate({
        identifier: "ErrorDetails",
      });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetOutboundWebIdentityFederationInfoRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          IssuerIdentifier: S.optional(S.String),
          JwtVendingEnabled: S.optional(S.Boolean),
        }).pipe(ns),
      ).annotate({ identifier: "GetOutboundWebIdentityFederationInfoResponse" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PolicyArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetPolicyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Policy: S.optional(__S(3152, __c197, 0)) }).pipe(ns),
      ).annotate({ identifier: "GetPolicyResponse" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PolicyArn: S.String, VersionId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetPolicyVersionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ PolicyVersion: S.optional(__S(3184, __c199, 0)) }).pipe(ns),
      ).annotate({ identifier: "GetPolicyVersionResponse" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RoleName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetRoleRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Role: __S(2738, __c171, 2) }).pipe(ns)).annotate({
        identifier: "GetRoleResponse",
      });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RoleName: S.String, PolicyName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetRolePolicyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ RoleName: S.String, PolicyName: S.String, PolicyDocument: S.String }).pipe(ns),
      ).annotate({ identifier: "GetRolePolicyResponse" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TemplateArn: S.String, MinorVersion: S.optional(S.Number) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetRoleTemplateVersionRequest" });
    case 1:
      return S.suspend(() => S.Struct({ PolicyName: S.String, PolicyDocument: S.String })).annotate(
        { identifier: "InlinePolicy" },
      );
    case 2:
      return S.Array(__S(753, __c47, 1));
    case 3:
      return S.Array(S.String);
    case 4:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Type: S.String,
          SubType: S.optional(S.String),
          Description: S.optional(S.String),
          IsRequired: S.optional(S.Boolean),
          DefaultValue: S.optional(S.String),
          Immutable: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "ParameterDefinition" });
    case 5:
      return S.Array(__S(756, __c47, 4));
    case 6:
      return S.suspend(() => S.Struct({ Key: S.String, Value: S.String })).annotate({
        identifier: "TagTemplate",
      });
    case 7:
      return S.Array(__S(758, __c47, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          TemplateArn: S.optional(S.String),
          TemplateName: S.optional(S.String),
          TemplateVersionId: S.optional(S.String),
          Description: S.optional(S.String),
          MajorVersion: S.optional(S.Number),
          DefaultMinorVersion: S.optional(S.Number),
          ManagedByType: S.optional(S.String),
          ManagedByValue: S.optional(S.String),
          Enabled: S.optional(S.Boolean),
          MinorVersion: S.optional(S.Number),
          RoleNamePattern: S.optional(S.String),
          RolePathPattern: S.optional(S.String),
          RoleDescriptionPattern: S.optional(S.String),
          AssumeRolePolicyDocumentTemplate: S.optional(S.String),
          InlinePolicyTemplates: S.optional(__S(754, __c47, 2)),
          ManagedPolicyArns: S.optional(__S(755, __c47, 3)),
          PermissionBoundaryArn: S.optional(S.String),
          ParametersDefinition: S.optional(__S(757, __c47, 5)),
          RoleTagsTemplate: S.optional(__S(759, __c47, 7)),
          MaxSessionDuration: S.optional(S.Number),
          VersionEnabled: S.optional(S.Boolean),
          CreateTimestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          UpdateTimestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "RoleTemplateVersion" });
    case 9:
      return S.suspend(() =>
        S.Struct({ RoleTemplateVersion: __S(760, __c47, 8) }).pipe(ns),
      ).annotate({ identifier: "GetRoleTemplateVersionResponse" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SAMLProviderArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetSAMLProviderRequest" });
    case 1:
      return S.Array(S.String);
    case 2:
      return S.suspend(() =>
        S.Struct({ IssuerURL: S.optional(S.String), KeyHashes: S.optional(__S(769, __c48, 1)) }),
      ).annotate({ identifier: "SAMLKeyHashEntry" });
    case 3:
      return S.Array(__S(770, __c48, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.optional(S.String),
          Timestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "SAMLPrivateKey" });
    case 5:
      return S.Array(__S(772, __c48, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          SAMLProviderUUID: S.optional(S.String),
          SAMLMetadataDocument: S.optional(S.String),
          ContextProvider: S.optional(__S(3122, __c195, 2)),
          SAMLKeyHashes: S.optional(__S(771, __c48, 3)),
          CreateDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ValidUntil: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Tags: S.optional(__S(2721, __c170, 1)),
          AssertionEncryptionMode: S.optional(S.String),
          PrivateKeyList: S.optional(__S(773, __c48, 5)),
          IdentityCenterInstanceArn: S.optional(S.String),
          IdentityStoreArn: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetSAMLProviderResponse" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ServerCertificateName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetServerCertificateRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ServerCertificateMetadata: __S(800, __c50, 0),
          CertificateBody: S.String,
          CertificateChain: S.optional(S.String),
          Tags: S.optional(__S(2721, __c170, 1)),
        }),
      ).annotate({ identifier: "ServerCertificate" });
    case 2:
      return S.suspend(() => S.Struct({ ServerCertificate: __S(785, __c49, 1) }).pipe(ns)).annotate(
        { identifier: "GetServerCertificateResponse" },
      );
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Path: S.String,
          ServerCertificateName: S.String,
          ServerCertificateId: S.String,
          Arn: S.String,
          UploadDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Expiration: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "ServerCertificateMetadata" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          JobId: S.String,
          MaxItems: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetServiceLastAccessedDetailsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ActionName: S.optional(S.String),
          LastAccessedEntity: S.optional(S.String),
          LastAccessedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          LastAccessedRegion: S.optional(S.String),
        }),
      ).annotate({ identifier: "TrackedActionLastAccessed" });
    case 2:
      return S.Array(__S(817, __c51, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          ServiceName: S.String,
          LastAuthenticated: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ServiceNamespace: S.String,
          LastAuthenticatedEntity: S.optional(S.String),
          LastAuthenticatedRegion: S.optional(S.String),
          TotalAuthenticatedEntities: S.optional(S.Number),
          TrackedActionsLastAccessed: S.optional(__S(818, __c51, 2)),
        }),
      ).annotate({ identifier: "ServiceLastAccessed" });
    case 4:
      return S.Array(__S(819, __c51, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          JobStatus: S.String,
          JobType: S.optional(S.String),
          JobCreationDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ServicesLastAccessed: __S(820, __c51, 4),
          JobCompletionDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
          Error: S.optional(__S(656, __c41, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "GetServiceLastAccessedDetailsResponse" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          JobId: S.String,
          ServiceNamespace: S.String,
          MaxItems: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetServiceLastAccessedDetailsWithEntitiesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Arn: S.String,
          Name: S.String,
          Type: S.String,
          Id: S.String,
          Path: S.optional(S.String),
        }),
      ).annotate({ identifier: "EntityInfo" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          EntityInfo: __S(833, __c52, 1),
          LastAuthenticated: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "EntityDetails" });
    case 3:
      return S.Array(__S(834, __c52, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          JobStatus: S.String,
          JobCreationDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          JobCompletionDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          EntityDetailsList: __S(835, __c52, 3),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
          Error: S.optional(__S(656, __c41, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "GetServiceLastAccessedDetailsWithEntitiesResponse" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DeletionTaskId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetServiceLinkedRoleDeletionStatusRequest" });
    case 1:
      return S.Array(S.String);
    case 2:
      return S.suspend(() =>
        S.Struct({ Region: S.optional(S.String), Resources: S.optional(__S(849, __c53, 1)) }),
      ).annotate({ identifier: "RoleUsageType" });
    case 3:
      return S.Array(__S(850, __c53, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ Reason: S.optional(S.String), RoleUsageList: S.optional(__S(851, __c53, 3)) }),
      ).annotate({ identifier: "DeletionTaskFailureReasonType" });
    case 5:
      return S.suspend(() =>
        S.Struct({ Status: S.String, Reason: S.optional(__S(852, __c53, 4)) }).pipe(ns),
      ).annotate({ identifier: "GetServiceLinkedRoleDeletionStatusResponse" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.String, SSHPublicKeyId: S.String, Encoding: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetSSHPublicKeyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ SSHPublicKey: S.optional(__S(880, __c55, 0)) }).pipe(ns),
      ).annotate({ identifier: "GetSSHPublicKeyResponse" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.String,
          SSHPublicKeyId: S.String,
          Fingerprint: S.String,
          SSHPublicKeyBody: S.String,
          Status: S.String,
          UploadDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "SSHPublicKey" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetUserRequest" });
    case 1:
      return S.suspend(() => S.Struct({ User: __S(3296, __c206, 0) }).pipe(ns)).annotate({
        identifier: "GetUserResponse",
      });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.String, PolicyName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetUserPolicyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ UserName: S.String, PolicyName: S.String, PolicyDocument: S.String }).pipe(ns),
      ).annotate({ identifier: "GetUserPolicyResponse" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkloadIdentityProviderArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetWorkloadIdentityProviderRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Arn: S.String,
          ResourceScope: S.String,
          ProviderName: S.String,
          ProviderId: S.String,
          Description: S.optional(S.String),
          Scheme: S.String,
          WorkloadIdentityDomain: S.optional(S.String),
          OutboundSigners: S.optional(__S(3364, __c210, 4)),
          Tags: S.optional(__S(2721, __c170, 1)),
          CreateDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }).pipe(ns),
      ).annotate({ identifier: "GetWorkloadIdentityProviderResponse" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DeletionTaskId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetWorkloadIdentityProviderDeletionStatusRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ WorkloadIdentityProviderArn: S.String, Status: S.String }).pipe(ns),
      ).annotate({ identifier: "GetWorkloadIdentityProviderDeletionStatusResponse" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkloadIdentityProviderArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetWorkloadIdentityProviderResourcePolicyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Arn: S.String, PolicyDocument: S.String }).pipe(ns),
      ).annotate({ identifier: "GetWorkloadIdentityProviderResourcePolicyResponse" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkloadIdentityTemplateArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetWorkloadIdentityTemplateRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          TemplateId: S.String,
          Description: S.optional(S.String),
          ResourceScope: S.String,
          Arn: S.String,
          WorkloadIdentityProviderArn: S.String,
          PathPrefix: S.optional(S.String),
          PathPattern: S.String,
          Tags: S.optional(__S(2721, __c170, 1)),
          CreateDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }).pipe(ns),
      ).annotate({ identifier: "GetWorkloadIdentityTemplateResponse" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkloadIdentityTemplateArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetWorkloadIdentityTemplateAttestationPolicyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ WorkloadIdentityTemplateArn: S.String, AttestationPolicy: S.String }).pipe(ns),
      ).annotate({ identifier: "GetWorkloadIdentityTemplateAttestationPolicyResponse" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAccessKeysRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          UserName: S.optional(S.String),
          AccessKeyId: S.optional(S.String),
          Status: S.optional(S.String),
          CreateDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "AccessKeyMetadata" });
    case 2:
      return S.Array(__S(1009, __c63, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          AccessKeyMetadata: __S(1010, __c63, 2),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListAccessKeysResponse" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Marker: S.optional(S.String), MaxItems: S.optional(S.Number) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListAccountAliasesRequest" });
    case 1:
      return S.Array(S.String);
    case 2:
      return S.suspend(() =>
        S.Struct({
          AccountAliases: __S(1025, __c64, 1),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListAccountAliasesResponse" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GroupName: S.String,
          PathPrefix: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAttachedGroupPoliciesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AttachedPolicies: S.optional(__S(289, __c18, 1)),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListAttachedGroupPoliciesResponse" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RoleName: S.String,
          PathPrefix: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAttachedRolePoliciesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AttachedPolicies: S.optional(__S(289, __c18, 1)),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListAttachedRolePoliciesResponse" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.String,
          PathPrefix: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAttachedUserPoliciesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AttachedPolicies: S.optional(__S(289, __c18, 1)),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListAttachedUserPoliciesResponse" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OwnerId: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListDelegationRequestsRequest" });
    case 1:
      return S.Array(__S(497, __c31, 1));
    case 2:
      return S.suspend(() =>
        S.Struct({
          DelegationRequests: S.optional(__S(1089, __c68, 1)),
          Marker: S.optional(S.String),
          isTruncated: S.optional(S.Boolean),
        }).pipe(ns),
      ).annotate({ identifier: "ListDelegationRequestsResponse" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PolicyArn: S.String,
          EntityFilter: S.optional(S.String),
          PathPrefix: S.optional(S.String),
          PolicyUsageFilter: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListEntitiesForPolicyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ GroupName: S.optional(S.String), GroupId: S.optional(S.String) }),
      ).annotate({ identifier: "PolicyGroup" });
    case 2:
      return S.Array(__S(1105, __c69, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ UserName: S.optional(S.String), UserId: S.optional(S.String) }),
      ).annotate({ identifier: "PolicyUser" });
    case 4:
      return S.Array(__S(1107, __c69, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ RoleName: S.optional(S.String), RoleId: S.optional(S.String) }),
      ).annotate({ identifier: "PolicyRole" });
    case 6:
      return S.Array(__S(1109, __c69, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          PolicyGroups: S.optional(__S(1106, __c69, 2)),
          PolicyUsers: S.optional(__S(1108, __c69, 4)),
          PolicyRoles: S.optional(__S(1110, __c69, 6)),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListEntitiesForPolicyResponse" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GroupName: S.String,
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListGroupPoliciesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PolicyNames: __S(1136, __c71, 0),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListGroupPoliciesResponse" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PathPrefix: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListGroupsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Groups: __S(1168, __c73, 0),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListGroupsResponse" });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(2976, __c186, 0));
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.String,
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListGroupsForUserRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Groups: __S(1168, __c73, 0),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListGroupsForUserResponse" });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PathPrefix: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListInstanceProfilesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          InstanceProfiles: __S(304, __c19, 0),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListInstanceProfilesResponse" });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RoleName: S.String,
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListInstanceProfilesForRoleRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          InstanceProfiles: __S(304, __c19, 0),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListInstanceProfilesForRoleResponse" });
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          InstanceProfileName: S.String,
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListInstanceProfileTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Tags: __S(2721, __c170, 1),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListInstanceProfileTagsResponse" });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListMFADevicesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          UserName: S.String,
          SerialNumber: S.String,
          EnableDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "MFADevice" });
    case 2:
      return S.Array(__S(1249, __c78, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          MFADevices: __S(1250, __c78, 2),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListMFADevicesResponse" });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SerialNumber: S.String,
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListMFADeviceTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Tags: __S(2721, __c170, 1),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListMFADeviceTagsResponse" });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListOpenIDConnectProvidersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Arn: S.optional(S.String),
          IsTrustedIdentityPropagationEnabled: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "OpenIDConnectProviderListEntry" });
    case 2:
      return S.Array(__S(1281, __c80, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ OpenIDConnectProviderList: S.optional(__S(1282, __c80, 2)) }).pipe(ns),
      ).annotate({ identifier: "ListOpenIDConnectProvidersResponse" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OpenIDConnectProviderArn: S.String,
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListOpenIDConnectProviderTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Tags: __S(2721, __c170, 1),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListOpenIDConnectProviderTagsResponse" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListOrganizationsFeaturesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          OrganizationId: S.optional(S.String),
          EnabledFeatures: S.optional(__S(32, __c2, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "ListOrganizationsFeaturesResponse" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Scope: S.optional(S.String),
          OnlyAttached: S.optional(S.Boolean),
          PathPrefix: S.optional(S.String),
          PolicyUsageFilter: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListPoliciesRequest" });
    case 1:
      return S.Array(__S(3152, __c197, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Policies: S.optional(__S(1329, __c83, 1)),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListPoliciesResponse" });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          Arn: S.String,
          ServiceNamespaces: __S(1344, __c84, 0),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListPoliciesGrantingServiceAccessRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          PolicyName: S.String,
          PolicyType: S.String,
          PolicyArn: S.optional(S.String),
          EntityType: S.optional(S.String),
          EntityName: S.optional(S.String),
        }),
      ).annotate({ identifier: "PolicyGrantingServiceAccess" });
    case 3:
      return S.Array(__S(1346, __c84, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          ServiceNamespace: S.optional(S.String),
          Policies: S.optional(__S(1347, __c84, 3)),
        }),
      ).annotate({ identifier: "ListPoliciesGrantingServiceAccessEntry" });
    case 5:
      return S.Array(__S(1348, __c84, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          PoliciesGrantingServiceAccess: __S(1349, __c84, 5),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListPoliciesGrantingServiceAccessResponse" });
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PolicyArn: S.String,
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListPolicyTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Tags: __S(2721, __c170, 1),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListPolicyTagsResponse" });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PolicyArn: S.String,
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListPolicyVersionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Versions: S.optional(__S(320, __c20, 0)),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListPolicyVersionsResponse" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RoleName: S.String,
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListRolePoliciesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PolicyNames: __S(1136, __c71, 0),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListRolePoliciesResponse" });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PathPrefix: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListRolesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Roles: __S(3024, __c189, 0),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListRolesResponse" });
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RoleName: S.String,
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListRoleTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Tags: __S(2721, __c170, 1),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListRoleTagsResponse" });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListSAMLProvidersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Arn: S.optional(S.String),
          ValidUntil: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          CreateDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          IsTrustedIdentityPropagationEnabled: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "SAMLProviderListEntry" });
    case 2:
      return S.Array(__S(1441, __c90, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ SAMLProviderList: S.optional(__S(1442, __c90, 2)) }).pipe(ns),
      ).annotate({ identifier: "ListSAMLProvidersResponse" });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SAMLProviderArn: S.String,
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListSAMLProviderTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Tags: __S(2721, __c170, 1),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListSAMLProviderTagsResponse" });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PathPrefix: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListServerCertificatesRequest" });
    case 1:
      return S.Array(__S(800, __c50, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          ServerCertificateMetadataList: __S(1473, __c92, 1),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListServerCertificatesResponse" });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ServerCertificateName: S.String,
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListServerCertificateTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Tags: __S(2721, __c170, 1),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListServerCertificateTagsResponse" });
  }
}
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.optional(S.String),
          ServiceName: S.optional(S.String),
          AllUsers: S.optional(S.Boolean),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListServiceSpecificCredentialsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          UserName: S.String,
          Status: S.String,
          ServiceUserName: S.optional(S.String),
          ServiceCredentialAlias: S.optional(S.String),
          CreateDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ExpirationDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ServiceSpecificCredentialId: S.String,
          ServiceName: S.String,
        }),
      ).annotate({ identifier: "ServiceSpecificCredentialMetadata" });
    case 2:
      return S.Array(__S(1505, __c94, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          ServiceSpecificCredentials: S.optional(__S(1506, __c94, 2)),
          Marker: S.optional(S.String),
          IsTruncated: S.optional(S.Boolean),
        }).pipe(ns),
      ).annotate({ identifier: "ListServiceSpecificCredentialsResponse" });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListSigningCertificatesRequest" });
    case 1:
      return S.Array(__S(1536, __c96, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Certificates: __S(1521, __c95, 1),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListSigningCertificatesResponse" });
  }
}
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.String,
          CertificateId: S.String,
          CertificateBody: S.String,
          Status: S.String,
          UploadDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "SigningCertificate" });
  }
}
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListSSHPublicKeysRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          UserName: S.String,
          SSHPublicKeyId: S.String,
          Status: S.String,
          UploadDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "SSHPublicKeyMetadata" });
    case 2:
      return S.Array(__S(1553, __c97, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          SSHPublicKeys: S.optional(__S(1554, __c97, 2)),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListSSHPublicKeysResponse" });
  }
}
function __c98(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.String,
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListUserPoliciesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PolicyNames: __S(1136, __c71, 0),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListUserPoliciesResponse" });
  }
}
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PathPrefix: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListUsersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Users: __S(528, __c33, 0),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListUsersResponse" });
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.String,
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListUserTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Tags: __S(2721, __c170, 1),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListUserTagsResponse" });
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AssignmentStatus: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListVirtualMFADevicesRequest" });
    case 1:
      return S.Array(__S(3328, __c208, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          VirtualMFADevices: __S(1617, __c101, 1),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListVirtualMFADevicesResponse" });
  }
}
function __c102(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          WorkloadIdentityProviderArn: S.String,
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListWorkloadIdentityProviderOutboundSignersRequest" });
    case 1:
      return S.Union([
        /*@__PURE__*/ S.Struct({ X509: __S(3392, __c212, 0) }),
        /*@__PURE__*/ S.Struct({ Jwt: __S(3376, __c211, 0) }),
      ]);
    case 2:
      return S.suspend(() =>
        S.Struct({
          SignerType: S.String,
          Configuration: S.optional(__S(1633, __c102, 1)),
          Status: S.optional(S.String),
          SigningAlgorithm: S.optional(S.String),
          StartSigningTime: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          EndSigningTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          DiscoveryExpirationTime: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
        }),
      ).annotate({ identifier: "WorkloadIdentityOutboundSignerSummary" });
    case 3:
      return S.Array(__S(1634, __c102, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          OutboundSigners: __S(1635, __c102, 3),
          IsTruncated: S.Boolean,
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListWorkloadIdentityProviderOutboundSignersResponse" });
  }
}
function __c103(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceScope: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListWorkloadIdentityProvidersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Arn: S.String,
          ProviderName: S.String,
          ProviderId: S.String,
          ResourceScope: S.String,
          Scheme: S.String,
          Description: S.optional(S.String),
          WorkloadIdentityDomain: S.optional(S.String),
          CreateDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "WorkloadIdentityProviderListEntry" });
    case 2:
      return S.Array(__S(1649, __c103, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          WorkloadIdentityProviders: __S(1650, __c103, 2),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListWorkloadIdentityProvidersResponse" });
  }
}
function __c104(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          WorkloadIdentityProviderArn: S.String,
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListWorkloadIdentityProviderTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Tags: __S(2721, __c170, 1),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListWorkloadIdentityProviderTagsResponse" });
  }
}
function __c105(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          WorkloadIdentityProviderArn: S.String,
          ResourceScope: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
          Filter: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListWorkloadIdentityTemplatesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Arn: S.String,
          WorkloadIdentityProviderArn: S.String,
          ResourceScope: S.String,
          Description: S.optional(S.String),
          PathPrefix: S.optional(S.String),
          PathPattern: S.String,
          CreateDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "WorkloadIdentityTemplateSummary" });
    case 2:
      return S.Array(__S(1681, __c105, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          WorkloadIdentityTemplates: __S(1682, __c105, 2),
          IsTruncated: S.Boolean,
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListWorkloadIdentityTemplatesResponse" });
  }
}
function __c106(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          WorkloadIdentityTemplateArn: S.String,
          Marker: S.optional(S.String),
          MaxItems: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListWorkloadIdentityTemplateTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Tags: __S(2721, __c170, 1),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListWorkloadIdentityTemplateTagsResponse" });
  }
}
function __c107(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Properties: __S(368, __c23, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutAccountPropertiesRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "PutAccountPropertiesResponse",
      });
  }
}
function __c108(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GroupName: S.String, PolicyName: S.String, PolicyDocument: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutGroupPolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "PutGroupPolicyResponse",
      });
  }
}
function __c109(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RoleName: S.String, PermissionsBoundary: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutRolePermissionsBoundaryRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "PutRolePermissionsBoundaryResponse",
      });
  }
}
function __c110(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RoleName: S.String, PolicyName: S.String, PolicyDocument: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutRolePolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "PutRolePolicyResponse",
      });
  }
}
function __c111(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.String, PermissionsBoundary: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutUserPermissionsBoundaryRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "PutUserPermissionsBoundaryResponse",
      });
  }
}
function __c112(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.String, PolicyName: S.String, PolicyDocument: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutUserPolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "PutUserPolicyResponse",
      });
  }
}
function __c113(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkloadIdentityProviderArn: S.String, PolicyDocument: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutWorkloadIdentityProviderResourcePolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "PutWorkloadIdentityProviderResourcePolicyResponse",
      });
  }
}
function __c114(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkloadIdentityTemplateArn: S.String, AttestationPolicy: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutWorkloadIdentityTemplateAttestationPolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "PutWorkloadIdentityTemplateAttestationPolicyResponse",
      });
  }
}
function __c115(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DelegationRequestId: S.String, Notes: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "RejectDelegationRequestRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "RejectDelegationRequestResponse",
      });
  }
}
function __c116(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ OpenIDConnectProviderArn: S.String, ClientID: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "RemoveClientIDFromOpenIDConnectProviderRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "RemoveClientIDFromOpenIDConnectProviderResponse",
      });
  }
}
function __c117(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ InstanceProfileName: S.String, RoleName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "RemoveRoleFromInstanceProfileRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "RemoveRoleFromInstanceProfileResponse",
      });
  }
}
function __c118(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GroupName: S.String, UserName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "RemoveUserFromGroupRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "RemoveUserFromGroupResponse",
      });
  }
}
function __c119(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.optional(S.String), ServiceSpecificCredentialId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ResetServiceSpecificCredentialRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ServiceSpecificCredential: S.optional(__S(3264, __c204, 0)) }).pipe(ns),
      ).annotate({ identifier: "ResetServiceSpecificCredentialResponse" });
  }
}
function __c120(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.String,
          SerialNumber: S.String,
          AuthenticationCode1: S.String,
          AuthenticationCode2: S.String,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ResyncMFADeviceRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "ResyncMFADeviceResponse",
      });
  }
}
function __c121(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DelegationRequestId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "SendDelegationTokenRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "SendDelegationTokenResponse",
      });
  }
}
function __c122(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PolicyArn: S.String, VersionId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "SetDefaultPolicyVersionRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "SetDefaultPolicyVersionResponse",
      });
  }
}
function __c123(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GlobalEndpointTokenVersion: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "SetSecurityTokenServicePreferencesRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "SetSecurityTokenServicePreferencesResponse",
      });
  }
}
function __c124(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ServiceControlPolicyInputList: S.optional(__S(432, __c27, 0)) }),
      ).annotate({ identifier: "OrderedOrganizationPolicyType" });
    case 1:
      return S.Array(__S(1984, __c124, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          PolicyInputList: __S(432, __c27, 0),
          PermissionsBoundaryPolicyInputList: S.optional(__S(432, __c27, 0)),
          OrderedOrganizationPolicyInputList: S.optional(__S(1985, __c124, 1)),
          ActionNames: __S(2000, __c125, 0),
          ResourceArns: S.optional(__S(2001, __c125, 1)),
          ResourcePolicy: S.optional(S.String),
          ResourceOwner: S.optional(S.String),
          CallerArn: S.optional(S.String),
          ContextEntries: S.optional(__S(2004, __c125, 4)),
          ResourceHandlingOption: S.optional(S.String),
          MaxItems: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SimulateCustomPolicyRequest" });
  }
}
function __c125(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.Array(S.String);
    case 2:
      return S.Array(S.String);
    case 3:
      return S.suspend(() =>
        S.Struct({
          ContextKeyName: S.optional(S.String),
          ContextKeyValues: S.optional(__S(2002, __c125, 2)),
          ContextKeyType: S.optional(S.String),
        }),
      ).annotate({ identifier: "ContextEntry" });
    case 4:
      return S.Array(__S(2003, __c125, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ Line: S.optional(S.Number), Column: S.optional(S.Number) }),
      ).annotate({ identifier: "Position" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          SourcePolicyId: S.optional(S.String),
          SourcePolicyType: S.optional(S.String),
          StartPosition: S.optional(__S(2005, __c125, 5)),
          EndPosition: S.optional(__S(2005, __c125, 5)),
        }),
      ).annotate({ identifier: "Statement" });
    case 7:
      return S.Array(__S(2006, __c125, 6));
    case 8:
      return S.suspend(() => S.Struct({ AllowedByOrganizations: S.optional(S.Boolean) })).annotate({
        identifier: "OrganizationsDecisionDetail",
      });
    case 9:
      return S.suspend(() =>
        S.Struct({ AllowedByPermissionsBoundary: S.optional(S.Boolean) }),
      ).annotate({ identifier: "PermissionsBoundaryDecisionDetail" });
    case 10:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
    case 11:
      return S.suspend(() =>
        S.Struct({
          EvalResourceName: S.String,
          EvalResourceDecision: S.String,
          MatchedStatements: S.optional(__S(2007, __c125, 7)),
          MissingContextValues: S.optional(__S(433, __c27, 1)),
          EvalDecisionDetails: S.optional(__S(2010, __c125, 10)),
          PermissionsBoundaryDecisionDetail: S.optional(__S(2009, __c125, 9)),
        }),
      ).annotate({ identifier: "ResourceSpecificResult" });
    case 12:
      return S.Array(__S(2011, __c125, 11));
    case 13:
      return S.suspend(() =>
        S.Struct({
          EvalActionName: S.String,
          EvalResourceName: S.optional(S.String),
          EvalDecision: S.String,
          MatchedStatements: S.optional(__S(2007, __c125, 7)),
          MissingContextValues: S.optional(__S(433, __c27, 1)),
          OrganizationsDecisionDetail: S.optional(__S(2008, __c125, 8)),
          PermissionsBoundaryDecisionDetail: S.optional(__S(2009, __c125, 9)),
          EvalDecisionDetails: S.optional(__S(2010, __c125, 10)),
          ResourceSpecificResults: S.optional(__S(2012, __c125, 12)),
        }),
      ).annotate({ identifier: "EvaluationResult" });
    case 14:
      return S.Array(__S(2013, __c125, 13));
    case 15:
      return S.suspend(() =>
        S.Struct({
          EvaluationResults: S.optional(__S(2014, __c125, 14)),
          IsTruncated: S.optional(S.Boolean),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "SimulatePolicyResponse" });
  }
}
function __c126(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PolicyName: S.String, AttachmentType: S.String, AttachmentName: S.String }),
      ).annotate({ identifier: "InlinePolicyIdentifierType" });
    case 1:
      return S.Union([
        /*@__PURE__*/ S.Struct({ PolicyType: S.String }),
        /*@__PURE__*/ S.Struct({ PolicyArn: S.String }),
        /*@__PURE__*/ S.Struct({ InlinePolicyIdentifier: __S(2016, __c126, 0) }),
      ]);
    case 2:
      return S.Array(__S(2017, __c126, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          PolicySourceArn: S.String,
          PolicyInputList: S.optional(__S(432, __c27, 0)),
          PermissionsBoundaryPolicyInputList: S.optional(__S(432, __c27, 0)),
          PolicyExclusionList: S.optional(__S(2018, __c126, 2)),
          ActionNames: __S(2000, __c125, 0),
          ResourceArns: S.optional(__S(2001, __c125, 1)),
          ResourcePolicy: S.optional(S.String),
          ResourceOwner: S.optional(S.String),
          CallerArn: S.optional(S.String),
          ContextEntries: S.optional(__S(2004, __c125, 4)),
          ResourceHandlingOption: S.optional(S.String),
          MaxItems: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SimulatePrincipalPolicyRequest" });
  }
}
function __c127(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ InstanceProfileName: S.String, Tags: __S(2721, __c170, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagInstanceProfileRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "TagInstanceProfileResponse",
      });
  }
}
function __c128(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SerialNumber: S.String, Tags: __S(2721, __c170, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagMFADeviceRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "TagMFADeviceResponse",
      });
  }
}
function __c129(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ OpenIDConnectProviderArn: S.String, Tags: __S(2721, __c170, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagOpenIDConnectProviderRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "TagOpenIDConnectProviderResponse",
      });
  }
}
function __c130(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PolicyArn: S.String, Tags: __S(2721, __c170, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagPolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "TagPolicyResponse" });
  }
}
function __c131(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RoleName: S.String, Tags: __S(2721, __c170, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagRoleRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "TagRoleResponse" });
  }
}
function __c132(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SAMLProviderArn: S.String, Tags: __S(2721, __c170, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagSAMLProviderRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "TagSAMLProviderResponse",
      });
  }
}
function __c133(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ServerCertificateName: S.String, Tags: __S(2721, __c170, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagServerCertificateRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "TagServerCertificateResponse",
      });
  }
}
function __c134(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.String, Tags: __S(2721, __c170, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagUserRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "TagUserResponse" });
  }
}
function __c135(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkloadIdentityProviderArn: S.String, Tags: __S(2721, __c170, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagWorkloadIdentityProviderRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "TagWorkloadIdentityProviderResponse",
      });
  }
}
function __c136(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkloadIdentityTemplateArn: S.String, Tags: __S(2721, __c170, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagWorkloadIdentityTemplateRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "TagWorkloadIdentityTemplateResponse",
      });
  }
}
function __c137(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ InstanceProfileName: S.String, TagKeys: __S(2208, __c138, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagInstanceProfileRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UntagInstanceProfileResponse",
      });
  }
}
function __c138(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c139(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SerialNumber: S.String, TagKeys: __S(2208, __c138, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagMFADeviceRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UntagMFADeviceResponse",
      });
  }
}
function __c140(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ OpenIDConnectProviderArn: S.String, TagKeys: __S(2208, __c138, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagOpenIDConnectProviderRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UntagOpenIDConnectProviderResponse",
      });
  }
}
function __c141(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PolicyArn: S.String, TagKeys: __S(2208, __c138, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagPolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "UntagPolicyResponse" });
  }
}
function __c142(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RoleName: S.String, TagKeys: __S(2208, __c138, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagRoleRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "UntagRoleResponse" });
  }
}
function __c143(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SAMLProviderArn: S.String, TagKeys: __S(2208, __c138, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagSAMLProviderRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UntagSAMLProviderResponse",
      });
  }
}
function __c144(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ServerCertificateName: S.String, TagKeys: __S(2208, __c138, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagServerCertificateRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UntagServerCertificateResponse",
      });
  }
}
function __c145(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.String, TagKeys: __S(2208, __c138, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagUserRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "UntagUserResponse" });
  }
}
function __c146(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkloadIdentityProviderArn: S.String, TagKeys: __S(2208, __c138, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagWorkloadIdentityProviderRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UntagWorkloadIdentityProviderResponse",
      });
  }
}
function __c147(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkloadIdentityTemplateArn: S.String, TagKeys: __S(2208, __c138, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagWorkloadIdentityTemplateRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UntagWorkloadIdentityTemplateResponse",
      });
  }
}
function __c148(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.optional(S.String), AccessKeyId: S.String, Status: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateAccessKeyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UpdateAccessKeyResponse",
      });
  }
}
function __c149(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MinimumPasswordLength: S.optional(S.Number),
          RequireSymbols: S.optional(S.Boolean),
          RequireNumbers: S.optional(S.Boolean),
          RequireUppercaseCharacters: S.optional(S.Boolean),
          RequireLowercaseCharacters: S.optional(S.Boolean),
          AllowUsersToChangePassword: S.optional(S.Boolean),
          MaxPasswordAge: S.optional(S.Number),
          PasswordReusePrevention: S.optional(S.Number),
          HardExpiry: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateAccountPasswordPolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UpdateAccountPasswordPolicyResponse",
      });
  }
}
function __c150(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RoleName: S.String, PolicyDocument: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateAssumeRolePolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UpdateAssumeRolePolicyResponse",
      });
  }
}
function __c151(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DelegationRequestId: S.String, Notes: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateDelegationRequestRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UpdateDelegationRequestResponse",
      });
  }
}
function __c152(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GroupName: S.String,
          NewPath: S.optional(S.String),
          NewGroupName: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateGroupRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "UpdateGroupResponse" });
  }
}
function __c153(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.String,
          Password: S.optional(SensitiveString),
          PasswordResetRequired: S.optional(S.Boolean),
          MaxSigninSessionDuration: S.optional(S.Number),
          ResetMaxSigninSessionDuration: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateLoginProfileRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UpdateLoginProfileResponse",
      });
  }
}
function __c154(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OpenIDConnectProviderArn: S.String,
          ContextProvider: S.optional(__S(3122, __c195, 2)),
          IdentityCenterInstanceArn: S.optional(S.String),
          RemoveContextProvider: S.optional(S.Boolean),
          RemoveIdentityCenterInstance: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateOpenIDConnectProviderRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UpdateOpenIDConnectProviderResponse",
      });
  }
}
function __c155(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ OpenIDConnectProviderArn: S.String, ThumbprintList: __S(3104, __c194, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateOpenIDConnectProviderThumbprintRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UpdateOpenIDConnectProviderThumbprintResponse",
      });
  }
}
function __c156(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RoleName: S.String,
          Description: S.optional(S.String),
          MaxSessionDuration: S.optional(S.Number),
          MaxSigninSessionDuration: S.optional(S.Number),
          ResetMaxSigninSessionDuration: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateRoleRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "UpdateRoleResponse" });
  }
}
function __c157(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RoleName: S.String, Description: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateRoleDescriptionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Role: S.optional(__S(2738, __c171, 2)) }).pipe(ns),
      ).annotate({ identifier: "UpdateRoleDescriptionResponse" });
  }
}
function __c158(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SAMLMetadataDocument: S.optional(S.String),
          SAMLProviderArn: S.String,
          AssertionEncryptionMode: S.optional(S.String),
          AddPrivateKey: S.optional(SensitiveString),
          RemovePrivateKey: S.optional(S.String),
          ContextProvider: S.optional(__S(3122, __c195, 2)),
          IdentityCenterInstanceArn: S.optional(S.String),
          RemoveContextProvider: S.optional(S.Boolean),
          RemoveIdentityCenterInstance: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateSAMLProviderRequest" });
    case 1:
      return S.suspend(() => S.Struct({ SAMLProviderArn: S.optional(S.String) }).pipe(ns)).annotate(
        { identifier: "UpdateSAMLProviderResponse" },
      );
  }
}
function __c159(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ServerCertificateName: S.String,
          NewPath: S.optional(S.String),
          NewServerCertificateName: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateServerCertificateRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UpdateServerCertificateResponse",
      });
  }
}
function __c160(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.optional(S.String),
          ServiceSpecificCredentialId: S.String,
          Status: S.String,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateServiceSpecificCredentialRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UpdateServiceSpecificCredentialResponse",
      });
  }
}
function __c161(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.optional(S.String),
          CertificateId: S.String,
          Status: S.String,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateSigningCertificateRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UpdateSigningCertificateResponse",
      });
  }
}
function __c162(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.String, SSHPublicKeyId: S.String, Status: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateSSHPublicKeyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UpdateSSHPublicKeyResponse",
      });
  }
}
function __c163(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.String,
          NewPath: S.optional(S.String),
          NewUserName: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateUserRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "UpdateUserResponse" });
  }
}
function __c164(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          WorkloadIdentityProviderArn: S.String,
          OutboundSigner: __S(3424, __c214, 0),
          SigningDelayInHours: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateWorkloadIdentityProviderOutboundSignerRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "UpdateWorkloadIdentityProviderOutboundSignerResponse",
      });
  }
}
function __c165(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Path: S.optional(S.String),
          ServerCertificateName: S.String,
          CertificateBody: S.String,
          PrivateKey: SensitiveString,
          CertificateChain: S.optional(S.String),
          Tags: S.optional(__S(2721, __c170, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UploadServerCertificateRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ServerCertificateMetadata: S.optional(__S(800, __c50, 0)),
          Tags: S.optional(__S(2721, __c170, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "UploadServerCertificateResponse" });
  }
}
function __c166(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.optional(S.String), CertificateBody: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UploadSigningCertificateRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Certificate: __S(1536, __c96, 0) }).pipe(ns)).annotate({
        identifier: "UploadSigningCertificateResponse",
      });
  }
}
function __c167(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.String, SSHPublicKeyBody: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UploadSSHPublicKeyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ SSHPublicKey: S.optional(__S(880, __c55, 0)) }).pipe(ns),
      ).annotate({ identifier: "UploadSSHPublicKeyResponse" });
  }
}
function __c168(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DelegationRequestId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AcceptDelegationRequestRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "AcceptDelegationRequestResponse",
      });
  }
}
function __c169(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() => S.Struct({ Values: __S(2704, __c169, 0) })).annotate({
        identifier: "ReplacementValueEntry",
      });
    case 2:
      return S.Record(S.String, /*@__PURE__*/ __S(2705, __c169, 1).pipe(S.optional));
    case 3:
      return S.suspend(() =>
        S.Struct({
          TemplateArn: S.String,
          TemplateMinorVersion: S.optional(S.Number),
          ReplacementValues: S.optional(__S(2706, __c169, 2)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AcquireRoleRequest" });
    case 4:
      return S.suspend(() => S.Struct({ Role: __S(2738, __c171, 2) }).pipe(ns)).annotate({
        identifier: "AcquireRoleResponse",
      });
  }
}
function __c170(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Key: S.String, Value: S.String })).annotate({
        identifier: "Tag",
      });
    case 1:
      return S.Array(__S(2720, __c170, 0));
  }
}
function __c171(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          LastUsedDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Region: S.optional(S.String),
        }),
      ).annotate({ identifier: "RoleLastUsed" });
    case 1:
      return S.suspend(() =>
        S.Struct({ TemplateArn: S.String, TemplateMinorVersion: S.Number }),
      ).annotate({ identifier: "SourceRoleTemplate" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          Path: S.String,
          RoleName: S.String,
          RoleId: S.String,
          Arn: S.String,
          CreateDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          AssumeRolePolicyDocument: S.optional(S.String),
          Description: S.optional(S.String),
          MaxSessionDuration: S.optional(S.Number),
          MaxSigninSessionDuration: S.optional(S.Number),
          PermissionsBoundary: S.optional(__S(2752, __c172, 0)),
          Tags: S.optional(__S(2721, __c170, 1)),
          RoleLastUsed: S.optional(__S(2736, __c171, 0)),
          SourceRoleTemplate: S.optional(__S(2737, __c171, 1)),
        }),
      ).annotate({ identifier: "Role" });
  }
}
function __c172(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PermissionsBoundaryType: S.optional(S.String),
          PermissionsBoundaryArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "AttachedPermissionsBoundary" });
  }
}
function __c173(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ OpenIDConnectProviderArn: S.String, ClientID: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AddClientIDToOpenIDConnectProviderRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "AddClientIDToOpenIDConnectProviderResponse",
      });
  }
}
function __c174(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ InstanceProfileName: S.String, RoleName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AddRoleToInstanceProfileRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "AddRoleToInstanceProfileResponse",
      });
  }
}
function __c175(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GroupName: S.String, UserName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AddUserToGroupRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "AddUserToGroupResponse",
      });
  }
}
function __c176(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DelegationRequestId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AssociateDelegationRequestRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "AssociateDelegationRequestResponse",
      });
  }
}
function __c177(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GroupName: S.String, PolicyArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AttachGroupPolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "AttachGroupPolicyResponse",
      });
  }
}
function __c178(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RoleName: S.String, PolicyArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AttachRolePolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "AttachRolePolicyResponse",
      });
  }
}
function __c179(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.String, PolicyArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AttachUserPolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "AttachUserPolicyResponse",
      });
  }
}
function __c180(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ OldPassword: SensitiveString, NewPassword: SensitiveString }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ChangePasswordRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "ChangePasswordResponse",
      });
  }
}
function __c181(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateAccessKeyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          UserName: S.String,
          AccessKeyId: S.String,
          Status: S.String,
          SecretAccessKey: SensitiveString,
          CreateDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "AccessKey" });
    case 2:
      return S.suspend(() => S.Struct({ AccessKey: __S(2897, __c181, 1) }).pipe(ns)).annotate({
        identifier: "CreateAccessKeyResponse",
      });
  }
}
function __c182(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccountAlias: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateAccountAliasRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "CreateAccountAliasResponse",
      });
  }
}
function __c183(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OwnerAccountId: S.optional(S.String),
          Description: S.String,
          Permissions: __S(2947, __c184, 3),
          RequestMessage: S.optional(S.String),
          RequestorWorkflowId: S.String,
          RedirectUrl: S.optional(S.String),
          NotificationChannel: S.String,
          SessionDuration: S.Number,
          OnlySendByOwner: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDelegationRequestRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ConsoleDeepLink: S.optional(S.String),
          DelegationRequestId: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "CreateDelegationRequestResponse" });
  }
}
function __c184(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          Values: S.optional(__S(2944, __c184, 0)),
          Type: S.optional(S.String),
        }),
      ).annotate({ identifier: "PolicyParameter" });
    case 2:
      return S.Array(__S(2945, __c184, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          PolicyTemplateArn: S.optional(S.String),
          Parameters: S.optional(__S(2946, __c184, 2)),
        }),
      ).annotate({ identifier: "DelegationPermission" });
  }
}
function __c185(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Path: S.optional(S.String), GroupName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateGroupRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Group: __S(2976, __c186, 0) }).pipe(ns)).annotate({
        identifier: "CreateGroupResponse",
      });
  }
}
function __c186(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Path: S.String,
          GroupName: S.String,
          GroupId: S.String,
          Arn: S.String,
          CreateDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "Group" });
  }
}
function __c187(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          InstanceProfileName: S.String,
          Path: S.optional(S.String),
          Tags: S.optional(__S(2721, __c170, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateInstanceProfileRequest" });
    case 1:
      return S.suspend(() => S.Struct({ InstanceProfile: __S(3008, __c188, 0) }).pipe(ns)).annotate(
        { identifier: "CreateInstanceProfileResponse" },
      );
  }
}
function __c188(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Path: S.String,
          InstanceProfileName: S.String,
          InstanceProfileId: S.String,
          Arn: S.String,
          CreateDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          Roles: __S(3024, __c189, 0),
          Tags: S.optional(__S(2721, __c170, 1)),
        }),
      ).annotate({ identifier: "InstanceProfile" });
  }
}
function __c189(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(2738, __c171, 2));
  }
}
function __c190(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.optional(S.String),
          Password: S.optional(SensitiveString),
          PasswordResetRequired: S.optional(S.Boolean),
          MaxSigninSessionDuration: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateLoginProfileRequest" });
    case 1:
      return S.suspend(() => S.Struct({ LoginProfile: __S(3056, __c191, 0) }).pipe(ns)).annotate({
        identifier: "CreateLoginProfileResponse",
      });
  }
}
function __c191(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.String,
          CreateDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          PasswordResetRequired: S.optional(S.Boolean),
          MaxSigninSessionDuration: S.optional(S.Number),
        }),
      ).annotate({ identifier: "LoginProfile" });
  }
}
function __c192(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Url: S.String,
          ClientIDList: S.optional(__S(3088, __c193, 0)),
          ThumbprintList: S.optional(__S(3104, __c194, 0)),
          Tags: S.optional(__S(2721, __c170, 1)),
          ContextProvider: S.optional(__S(3122, __c195, 2)),
          IdentityCenterInstanceArn: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateOpenIDConnectProviderRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          OpenIDConnectProviderArn: S.optional(S.String),
          Tags: S.optional(__S(2721, __c170, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "CreateOpenIDConnectProviderResponse" });
  }
}
function __c193(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c194(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c195(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SourceKey: S.String, TargetKey: S.optional(S.String) }),
      ).annotate({ identifier: "ContextProviderKeyDefinition" });
    case 1:
      return S.Array(__S(3120, __c195, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          KeyDefinitionList: S.optional(__S(3121, __c195, 1)),
          SubjectSourceKey: S.String,
          SubjectTypeValue: S.optional(S.String),
          SubjectTypeSourceKey: S.optional(S.String),
        }),
      ).annotate({ identifier: "ContextProvider" });
  }
}
function __c196(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PolicyName: S.String,
          Path: S.optional(S.String),
          PolicyDocument: S.String,
          Description: S.optional(S.String),
          Tags: S.optional(__S(2721, __c170, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreatePolicyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Policy: S.optional(__S(3152, __c197, 0)) }).pipe(ns),
      ).annotate({ identifier: "CreatePolicyResponse" });
  }
}
function __c197(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PolicyName: S.optional(S.String),
          PolicyId: S.optional(S.String),
          Arn: S.optional(S.String),
          Path: S.optional(S.String),
          DefaultVersionId: S.optional(S.String),
          AttachmentCount: S.optional(S.Number),
          PermissionsBoundaryUsageCount: S.optional(S.Number),
          IsAttachable: S.optional(S.Boolean),
          Description: S.optional(S.String),
          CreateDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          UpdateDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Tags: S.optional(__S(2721, __c170, 1)),
        }),
      ).annotate({ identifier: "Policy" });
  }
}
function __c198(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PolicyArn: S.String,
          PolicyDocument: S.String,
          SetAsDefault: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreatePolicyVersionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ PolicyVersion: S.optional(__S(3184, __c199, 0)) }).pipe(ns),
      ).annotate({ identifier: "CreatePolicyVersionResponse" });
  }
}
function __c199(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Document: S.optional(S.String),
          VersionId: S.optional(S.String),
          IsDefaultVersion: S.optional(S.Boolean),
          CreateDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "PolicyVersion" });
  }
}
function __c200(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Path: S.optional(S.String),
          RoleName: S.String,
          AssumeRolePolicyDocument: S.String,
          Description: S.optional(S.String),
          MaxSessionDuration: S.optional(S.Number),
          MaxSigninSessionDuration: S.optional(S.Number),
          PermissionsBoundary: S.optional(S.String),
          Tags: S.optional(__S(2721, __c170, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateRoleRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Role: __S(2738, __c171, 2) }).pipe(ns)).annotate({
        identifier: "CreateRoleResponse",
      });
  }
}
function __c201(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SAMLMetadataDocument: S.String,
          Name: S.String,
          Tags: S.optional(__S(2721, __c170, 1)),
          AssertionEncryptionMode: S.optional(S.String),
          AddPrivateKey: S.optional(SensitiveString),
          ContextProvider: S.optional(__S(3122, __c195, 2)),
          IdentityCenterInstanceArn: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateSAMLProviderRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SAMLProviderArn: S.optional(S.String),
          Tags: S.optional(__S(2721, __c170, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "CreateSAMLProviderResponse" });
  }
}
function __c202(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AWSServiceName: S.String,
          Description: S.optional(S.String),
          CustomSuffix: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateServiceLinkedRoleRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Role: S.optional(__S(2738, __c171, 2)) }).pipe(ns),
      ).annotate({ identifier: "CreateServiceLinkedRoleResponse" });
  }
}
function __c203(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          UserName: S.String,
          ServiceName: S.String,
          CredentialAgeDays: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateServiceSpecificCredentialRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ServiceSpecificCredential: S.optional(__S(3264, __c204, 0)) }).pipe(ns),
      ).annotate({ identifier: "CreateServiceSpecificCredentialResponse" });
  }
}
function __c204(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CreateDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ExpirationDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ServiceName: S.String,
          ServiceUserName: S.optional(S.String),
          ServicePassword: S.optional(SensitiveString),
          ServiceCredentialAlias: S.optional(S.String),
          ServiceCredentialSecret: S.optional(SensitiveString),
          ServiceSpecificCredentialId: S.String,
          UserName: S.String,
          Status: S.String,
        }),
      ).annotate({ identifier: "ServiceSpecificCredential" });
  }
}
function __c205(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Path: S.optional(S.String),
          UserName: S.String,
          PermissionsBoundary: S.optional(S.String),
          Tags: S.optional(__S(2721, __c170, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateUserRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ User: S.optional(__S(3296, __c206, 0)) }).pipe(ns),
      ).annotate({ identifier: "CreateUserResponse" });
  }
}
function __c206(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Path: S.String,
          UserName: S.String,
          UserId: S.String,
          Arn: S.String,
          CreateDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          PasswordLastUsed: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          PermissionsBoundary: S.optional(__S(2752, __c172, 0)),
          Tags: S.optional(__S(2721, __c170, 1)),
        }),
      ).annotate({ identifier: "User" });
  }
}
function __c207(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Path: S.optional(S.String),
          VirtualMFADeviceName: S.String,
          Tags: S.optional(__S(2721, __c170, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateVirtualMFADeviceRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ VirtualMFADevice: __S(3328, __c208, 0) }).pipe(ns),
      ).annotate({ identifier: "CreateVirtualMFADeviceResponse" });
  }
}
function __c208(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SerialNumber: S.String,
          Base32StringSeed: S.optional(SensitiveBlob),
          QRCodePNG: S.optional(SensitiveBlob),
          User: S.optional(__S(3296, __c206, 0)),
          EnableDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Tags: S.optional(__S(2721, __c170, 1)),
        }),
      ).annotate({ identifier: "VirtualMFADevice" });
  }
}
function __c209(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ProviderName: S.String,
          Description: S.optional(S.String),
          Scheme: S.String,
          WorkloadIdentityDomain: S.optional(S.String),
          ResourceScope: S.optional(S.String),
          Tags: S.optional(__S(2721, __c170, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateWorkloadIdentityProviderRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Arn: S.String,
          ResourceScope: S.String,
          ProviderName: S.String,
          ProviderId: S.String,
          Description: S.optional(S.String),
          Scheme: S.String,
          WorkloadIdentityDomain: S.optional(S.String),
          OutboundSigners: S.optional(__S(3364, __c210, 4)),
          Tags: S.optional(__S(2721, __c170, 1)),
          CreateDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }).pipe(ns),
      ).annotate({ identifier: "CreateWorkloadIdentityProviderResponse" });
  }
}
function __c210(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Configuration: S.optional(__S(3392, __c212, 0)),
          Status: S.optional(S.String),
          StartSigningTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          EndSigningTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          DiscoveryExpirationTime: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
        }),
      ).annotate({ identifier: "WorkloadIdentityX509OutboundSignerDetail" });
    case 1:
      return S.Array(__S(3360, __c210, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          SigningAlgorithm: S.optional(S.String),
          Configuration: S.optional(__S(3376, __c211, 0)),
          StartSigningTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "WorkloadIdentityJwtOutboundSignerDetail" });
    case 3:
      return S.Array(__S(3362, __c210, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          X509: S.optional(__S(3361, __c210, 1)),
          Jwt: S.optional(__S(3363, __c210, 3)),
          OidcIssuerUri: S.optional(S.String),
          BundleEndpointUrl: S.optional(S.String),
        }),
      ).annotate({ identifier: "WorkloadIdentityOutboundSigners" });
  }
}
function __c211(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ KeyAlgorithm: S.String })).annotate({
        identifier: "WorkloadIdentityJwtSignerConfiguration",
      });
  }
}
function __c212(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateAuthorityId: S.String, AccountId: S.String }),
      ).annotate({ identifier: "WorkloadIdentityPrivateCa" });
  }
}
function __c213(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          WorkloadIdentityProviderArn: S.String,
          OutboundSigner: __S(3424, __c214, 0),
          SigningDelayInHours: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateWorkloadIdentityProviderOutboundSignerRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "CreateWorkloadIdentityProviderOutboundSignerResponse",
      });
  }
}
function __c214(j: number): any {
  switch (j) {
    case 0:
      return S.Union([/*@__PURE__*/ S.Struct({ X509: __S(3392, __c212, 0) })]);
  }
}
function __c215(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() => S.Struct({ Values: __S(3440, __c215, 0) })).annotate({
        identifier: "WorkloadIdentityReplacementValueEntry",
      });
    case 2:
      return S.Record(S.String, /*@__PURE__*/ __S(3441, __c215, 1).pipe(S.optional));
    case 3:
      return S.suspend(() =>
        S.Struct({
          TemplateDefinitionArn: S.String,
          ReplacementValues: S.optional(__S(3442, __c215, 2)),
        }),
      ).annotate({ identifier: "WorkloadIdentityTemplateDefinitionType" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          Description: S.optional(S.String),
          ResourceScope: S.optional(S.String),
          WorkloadIdentityProviderArn: S.optional(S.String),
          PathPrefix: S.optional(S.String),
          PathPattern: S.optional(S.String),
          AttestationPolicy: S.optional(S.String),
          Tags: S.optional(__S(2721, __c170, 1)),
          TemplateDefinition: S.optional(__S(3443, __c215, 3)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateWorkloadIdentityTemplateRequest" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          TemplateId: S.String,
          Description: S.optional(S.String),
          ResourceScope: S.String,
          Arn: S.String,
          WorkloadIdentityProviderArn: S.String,
          PathPrefix: S.optional(S.String),
          PathPattern: S.String,
          AttestationPolicy: S.optional(S.String),
          Tags: S.optional(__S(2721, __c170, 1)),
          CreateDate: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }).pipe(ns),
      ).annotate({ identifier: "CreateWorkloadIdentityTemplateResponse" });
  }
}
function __c216(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.optional(S.String), SerialNumber: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeactivateMFADeviceRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeactivateMFADeviceResponse",
      });
  }
}
function __c217(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.optional(S.String), AccessKeyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteAccessKeyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteAccessKeyResponse",
      });
  }
}
function __c218(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccountAlias: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteAccountAliasRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteAccountAliasResponse",
      });
  }
}
function __c219(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteAccountPasswordPolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteAccountPasswordPolicyResponse",
      });
  }
}
function __c220(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GroupName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteGroupRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "DeleteGroupResponse" });
  }
}
function __c221(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GroupName: S.String, PolicyName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteGroupPolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteGroupPolicyResponse",
      });
  }
}
function __c222(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ InstanceProfileName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteInstanceProfileRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteInstanceProfileResponse",
      });
  }
}
function __c223(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteLoginProfileRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteLoginProfileResponse",
      });
  }
}
function __c224(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ OpenIDConnectProviderArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteOpenIDConnectProviderRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteOpenIDConnectProviderResponse",
      });
  }
}
function __c225(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PolicyArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeletePolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeletePolicyResponse",
      });
  }
}
function __c226(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ PolicyArn: S.String, VersionId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeletePolicyVersionRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeletePolicyVersionResponse",
      });
  }
}
function __c227(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RoleName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteRoleRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "DeleteRoleResponse" });
  }
}
function __c228(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RoleName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteRolePermissionsBoundaryRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteRolePermissionsBoundaryResponse",
      });
  }
}
function __c229(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RoleName: S.String, PolicyName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteRolePolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteRolePolicyResponse",
      });
  }
}
function __c230(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SAMLProviderArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteSAMLProviderRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteSAMLProviderResponse",
      });
  }
}
function __c231(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ServerCertificateName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteServerCertificateRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteServerCertificateResponse",
      });
  }
}
function __c232(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RoleName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteServiceLinkedRoleRequest" });
    case 1:
      return S.suspend(() => S.Struct({ DeletionTaskId: S.String }).pipe(ns)).annotate({
        identifier: "DeleteServiceLinkedRoleResponse",
      });
  }
}
function __c233(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.optional(S.String), ServiceSpecificCredentialId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteServiceSpecificCredentialRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteServiceSpecificCredentialResponse",
      });
  }
}
function __c234(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.optional(S.String), CertificateId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteSigningCertificateRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteSigningCertificateResponse",
      });
  }
}
function __c235(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.String, SSHPublicKeyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteSSHPublicKeyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteSSHPublicKeyResponse",
      });
  }
}
function __c236(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteUserRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "DeleteUserResponse" });
  }
}
function __c237(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteUserPermissionsBoundaryRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteUserPermissionsBoundaryResponse",
      });
  }
}
function __c238(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ UserName: S.String, PolicyName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteUserPolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteUserPolicyResponse",
      });
  }
}
function __c239(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SerialNumber: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteVirtualMFADeviceRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteVirtualMFADeviceResponse",
      });
  }
}
function __c240(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkloadIdentityProviderArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteWorkloadIdentityProviderRequest" });
    case 1:
      return S.suspend(() => S.Struct({ DeletionTaskId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "DeleteWorkloadIdentityProviderResponse",
      });
  }
}
function __c241(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          WorkloadIdentityProviderArn: S.String,
          OutboundSigner: __S(3424, __c214, 0),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteWorkloadIdentityProviderOutboundSignerRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          WorkloadIdentityProviderArn: S.String,
          OutboundSigner: __S(3424, __c214, 0),
          Status: S.String,
        }).pipe(ns),
      ).annotate({ identifier: "DeleteWorkloadIdentityProviderOutboundSignerResponse" });
  }
}
function __c242(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkloadIdentityProviderArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteWorkloadIdentityProviderResourcePolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteWorkloadIdentityProviderResourcePolicyResponse",
      });
  }
}
function __c243(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkloadIdentityTemplateArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteWorkloadIdentityTemplateRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ WorkloadIdentityTemplateArn: S.String, Status: S.String }).pipe(ns),
      ).annotate({ identifier: "DeleteWorkloadIdentityTemplateResponse" });
  }
}
function __c244(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WorkloadIdentityTemplateArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteWorkloadIdentityTemplateAttestationPolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteWorkloadIdentityTemplateAttestationPolicyResponse",
      });
  }
}
function __c245(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GroupName: S.String, PolicyArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DetachGroupPolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DetachGroupPolicyResponse",
      });
  }
}
function __c246(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RoleName: S.String, PolicyArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DetachRolePolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DetachRolePolicyResponse",
      });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
