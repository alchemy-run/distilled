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
const ns = /*@__PURE__*/ T.XmlNamespace("https://trent.amazonaws.com/doc/2014-11-01/");
const svc = /*@__PURE__*/ T.AwsApiService({ sdkId: "KMS", serviceShapeName: "TrentService" });
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "kms" });
const ver = /*@__PURE__*/ T.ServiceVersion("2014-11-01");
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
              `https://kms-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(`https://kms-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(`https://kms.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`);
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://kms.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://kms.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "KMS",
  service: "KMS",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class AlreadyExistsException
  extends /*@__PURE__*/ S.TaggedError<AlreadyExistsException>()(
    "AlreadyExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "AlreadyExists", httpResponseCode: 409 }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError, C.withAlreadyExistsError) {}
export class CloudHsmClusterInUseException
  extends /*@__PURE__*/ S.TaggedError<CloudHsmClusterInUseException>()(
    "CloudHsmClusterInUseException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "CloudHsmClusterInUseException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class CloudHsmClusterInvalidConfigurationException
  extends /*@__PURE__*/ S.TaggedError<CloudHsmClusterInvalidConfigurationException>()(
    "CloudHsmClusterInvalidConfigurationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "CloudHsmClusterInvalidConfigurationException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class CloudHsmClusterNotActiveException
  extends /*@__PURE__*/ S.TaggedError<CloudHsmClusterNotActiveException>()(
    "CloudHsmClusterNotActiveException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "CloudHsmClusterNotActiveException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class CloudHsmClusterNotFoundException
  extends /*@__PURE__*/ S.TaggedError<CloudHsmClusterNotFoundException>()(
    "CloudHsmClusterNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "CloudHsmClusterNotFoundException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class CloudHsmClusterNotRelatedException
  extends /*@__PURE__*/ S.TaggedError<CloudHsmClusterNotRelatedException>()(
    "CloudHsmClusterNotRelatedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "CloudHsmClusterNotRelatedException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()(
    "ConflictException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ConflictException", httpResponseCode: 409 }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError) {}
export class CustomKeyStoreHasCMKsException
  extends /*@__PURE__*/ S.TaggedError<CustomKeyStoreHasCMKsException>()(
    "CustomKeyStoreHasCMKsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "CustomKeyStoreHasCMKsException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class CustomKeyStoreInvalidStateException
  extends /*@__PURE__*/ S.TaggedError<CustomKeyStoreInvalidStateException>()(
    "CustomKeyStoreInvalidStateException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "CustomKeyStoreInvalidStateException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class CustomKeyStoreNameInUseException
  extends /*@__PURE__*/ S.TaggedError<CustomKeyStoreNameInUseException>()(
    "CustomKeyStoreNameInUseException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "CustomKeyStoreNameInUseException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class CustomKeyStoreNotFoundException
  extends /*@__PURE__*/ S.TaggedError<CustomKeyStoreNotFoundException>()(
    "CustomKeyStoreNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "CustomKeyStoreNotFoundException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DependencyTimeoutException
  extends /*@__PURE__*/ S.TaggedError<DependencyTimeoutException>()(
    "DependencyTimeoutException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DependencyTimeout", httpResponseCode: 503 }),
      /*@__PURE__*/ T.HttpError(503),
    ),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class DisabledException
  extends /*@__PURE__*/ S.TaggedError<DisabledException>()(
    "DisabledException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "Disabled", httpResponseCode: 409 }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError) {}
export class DryRunOperationException
  extends /*@__PURE__*/ S.TaggedError<DryRunOperationException>()(
    "DryRunOperationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DryRunOperation", httpResponseCode: 412 }),
      /*@__PURE__*/ T.HttpError(412),
    ),
  ) {}
export class ExpiredImportTokenException
  extends /*@__PURE__*/ S.TaggedError<ExpiredImportTokenException>()(
    "ExpiredImportTokenException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ExpiredImportTokenException", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class IncorrectKeyException
  extends /*@__PURE__*/ S.TaggedError<IncorrectKeyException>()(
    "IncorrectKeyException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "IncorrectKeyException", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class IncorrectKeyMaterialException
  extends /*@__PURE__*/ S.TaggedError<IncorrectKeyMaterialException>()(
    "IncorrectKeyMaterialException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "IncorrectKeyMaterialException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class IncorrectTrustAnchorException
  extends /*@__PURE__*/ S.TaggedError<IncorrectTrustAnchorException>()(
    "IncorrectTrustAnchorException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "IncorrectTrustAnchorException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidAliasNameException
  extends /*@__PURE__*/ S.TaggedError<InvalidAliasNameException>()(
    "InvalidAliasNameException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidAliasName", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidArnException
  extends /*@__PURE__*/ S.TaggedError<InvalidArnException>()(
    "InvalidArnException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidArn", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidCiphertextException
  extends /*@__PURE__*/ S.TaggedError<InvalidCiphertextException>()(
    "InvalidCiphertextException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidCiphertext", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidGrantIdException
  extends /*@__PURE__*/ S.TaggedError<InvalidGrantIdException>()(
    "InvalidGrantIdException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidGrantId", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidGrantTokenException
  extends /*@__PURE__*/ S.TaggedError<InvalidGrantTokenException>()(
    "InvalidGrantTokenException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidGrantToken", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidImportTokenException
  extends /*@__PURE__*/ S.TaggedError<InvalidImportTokenException>()(
    "InvalidImportTokenException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidImportTokenException", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidKeyUsageException
  extends /*@__PURE__*/ S.TaggedError<InvalidKeyUsageException>()(
    "InvalidKeyUsageException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidKeyUsage", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidMarkerException
  extends /*@__PURE__*/ S.TaggedError<InvalidMarkerException>()(
    "InvalidMarkerException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidMarker", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class KeyUnavailableException
  extends /*@__PURE__*/ S.TaggedError<KeyUnavailableException>()(
    "KeyUnavailableException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "KeyUnavailable", httpResponseCode: 500 }),
      /*@__PURE__*/ T.HttpError(500),
    ),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class KMSInternalException
  extends /*@__PURE__*/ S.TaggedError<KMSInternalException>()(
    "KMSInternalException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "KMSInternal", httpResponseCode: 500 }),
      /*@__PURE__*/ T.HttpError(500),
    ),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class KMSInvalidMacException
  extends /*@__PURE__*/ S.TaggedError<KMSInvalidMacException>()(
    "KMSInvalidMacException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "KMSInvalidMac", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class KMSInvalidSignatureException
  extends /*@__PURE__*/ S.TaggedError<KMSInvalidSignatureException>()(
    "KMSInvalidSignatureException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "KMSInvalidSignature", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class KMSInvalidStateException
  extends /*@__PURE__*/ S.TaggedError<KMSInvalidStateException>()(
    "KMSInvalidStateException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "KMSInvalidStateException", httpResponseCode: 409 }),
      /*@__PURE__*/ T.HttpError(409),
    ),
  ).pipe(C.withConflictError) {}
export class LimitExceededException
  extends /*@__PURE__*/ S.TaggedError<LimitExceededException>()(
    "LimitExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "LimitExceeded", httpResponseCode: 400 }),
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
export class NotFoundException
  extends /*@__PURE__*/ S.TaggedError<NotFoundException>()(
    "NotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "NotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withNotFoundError) {}
export class TagException
  extends /*@__PURE__*/ S.TaggedError<TagException>()(
    "TagException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TagException", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class UnsupportedOperationException
  extends /*@__PURE__*/ S.TaggedError<UnsupportedOperationException>()(
    "UnsupportedOperationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "UnsupportedOperation", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class XksKeyAlreadyInUseException
  extends /*@__PURE__*/ S.TaggedError<XksKeyAlreadyInUseException>()(
    "XksKeyAlreadyInUseException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "XksKeyAlreadyInUse", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class XksKeyInvalidConfigurationException
  extends /*@__PURE__*/ S.TaggedError<XksKeyInvalidConfigurationException>()(
    "XksKeyInvalidConfigurationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "XksKeyInvalidConfiguration", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class XksKeyNotFoundException
  extends /*@__PURE__*/ S.TaggedError<XksKeyNotFoundException>()(
    "XksKeyNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "XksKeyNotFoundException", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class XksProxyIncorrectAuthenticationCredentialException
  extends /*@__PURE__*/ S.TaggedError<XksProxyIncorrectAuthenticationCredentialException>()(
    "XksProxyIncorrectAuthenticationCredentialException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "XksProxyIncorrectAuthenticationCredentialException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class XksProxyInvalidConfigurationException
  extends /*@__PURE__*/ S.TaggedError<XksProxyInvalidConfigurationException>()(
    "XksProxyInvalidConfigurationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "XksProxyInvalidConfigurationException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class XksProxyInvalidResponseException
  extends /*@__PURE__*/ S.TaggedError<XksProxyInvalidResponseException>()(
    "XksProxyInvalidResponseException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "XksProxyInvalidResponseException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class XksProxyUriEndpointInUseException
  extends /*@__PURE__*/ S.TaggedError<XksProxyUriEndpointInUseException>()(
    "XksProxyUriEndpointInUseException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "XksProxyUriEndpointInUseException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class XksProxyUriInUseException
  extends /*@__PURE__*/ S.TaggedError<XksProxyUriInUseException>()(
    "XksProxyUriInUseException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "XksProxyUriInUseException", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class XksProxyUriUnreachableException
  extends /*@__PURE__*/ S.TaggedError<XksProxyUriUnreachableException>()(
    "XksProxyUriUnreachableException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "XksProxyUriUnreachableException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class XksProxyVpcEndpointServiceInUseException
  extends /*@__PURE__*/ S.TaggedError<XksProxyVpcEndpointServiceInUseException>()(
    "XksProxyVpcEndpointServiceInUseException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "XksProxyVpcEndpointServiceInUseException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class XksProxyVpcEndpointServiceInvalidConfigurationException
  extends /*@__PURE__*/ S.TaggedError<XksProxyVpcEndpointServiceInvalidConfigurationException>()(
    "XksProxyVpcEndpointServiceInvalidConfigurationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "XksProxyVpcEndpointServiceInvalidConfigurationException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class XksProxyVpcEndpointServiceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<XksProxyVpcEndpointServiceNotFoundException>()(
    "XksProxyVpcEndpointServiceNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "XksProxyVpcEndpointServiceNotFoundException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export type KeyIdType = string;
export interface CancelKeyDeletionRequest {
  KeyId: string;
}
export interface CancelKeyDeletionResponse {
  KeyId?: string | undefined;
}
export type CustomKeyStoreIdType = string;
export interface ConnectCustomKeyStoreRequest {
  CustomKeyStoreId: string;
}
export interface ConnectCustomKeyStoreResponse {}
export type AliasNameType = string;
export interface CreateAliasRequest {
  AliasName: string;
  TargetKeyId: string;
}
export interface CreateAliasResponse {}
export type CustomKeyStoreNameType = string;
export type CloudHsmClusterIdType = string;
export type TrustAnchorCertificateType = string;
export type KeyStorePasswordType = redacted.Redacted<string>;
export type CustomKeyStoreType = "AWS_CLOUDHSM" | "EXTERNAL_KEY_STORE" | (string & {});
export type XksProxyUriEndpointType = string;
export type XksProxyUriPathType = string;
export type XksProxyVpcEndpointServiceNameType = string;
export type AccountIdType = string;
export type XksProxyAuthenticationAccessKeyIdType = redacted.Redacted<string>;
export type XksProxyAuthenticationRawSecretAccessKeyType = redacted.Redacted<string>;
export interface XksProxyAuthenticationCredentialType {
  AccessKeyId: redacted.Redacted<string>;
  RawSecretAccessKey: redacted.Redacted<string>;
}
export type XksProxyConnectivityType = "PUBLIC_ENDPOINT" | "VPC_ENDPOINT_SERVICE" | (string & {});
export interface CreateCustomKeyStoreRequest {
  CustomKeyStoreName: string;
  CloudHsmClusterId?: string | undefined;
  TrustAnchorCertificate?: string | undefined;
  KeyStorePassword?: redacted.Redacted<string> | undefined;
  CustomKeyStoreType?: CustomKeyStoreType | undefined;
  XksProxyUriEndpoint?: string | undefined;
  XksProxyUriPath?: string | undefined;
  XksProxyVpcEndpointServiceName?: string | undefined;
  XksProxyVpcEndpointServiceOwner?: string | undefined;
  XksProxyAuthenticationCredential?: XksProxyAuthenticationCredentialType | undefined;
  XksProxyConnectivity?: XksProxyConnectivityType | undefined;
}
export interface CreateCustomKeyStoreResponse {
  CustomKeyStoreId?: string | undefined;
}
export type PrincipalIdType = string;
export type GrantOperation =
  | "Decrypt"
  | "Encrypt"
  | "GenerateDataKey"
  | "GenerateDataKeyWithoutPlaintext"
  | "ReEncryptFrom"
  | "ReEncryptTo"
  | "Sign"
  | "Verify"
  | "GetPublicKey"
  | "CreateGrant"
  | "RetireGrant"
  | "DescribeKey"
  | "GenerateDataKeyPair"
  | "GenerateDataKeyPairWithoutPlaintext"
  | "GenerateMac"
  | "VerifyMac"
  | "DeriveSharedSecret"
  | "Encapsulate"
  | "Decapsulate"
  | (string & {});
export type GrantOperationList = GrantOperation[];
export type EncryptionContextKey = string;
export type EncryptionContextValue = string;
export type EncryptionContextType = { [key: string]: string | undefined };
export type GrantConstraintSourceArnType = string;
export interface GrantConstraints {
  EncryptionContextSubset?: { [key: string]: string | undefined } | undefined;
  EncryptionContextEquals?: { [key: string]: string | undefined } | undefined;
  SourceArn?: string | undefined;
}
export type GrantTokenType = string;
export type GrantTokenList = string[];
export type GrantNameType = string;
export type NullableBooleanType = boolean;
export type ServicePrincipalType = string;
export interface CreateGrantRequest {
  KeyId: string;
  GranteePrincipal?: string | undefined;
  RetiringPrincipal?: string | undefined;
  Operations: GrantOperation[];
  Constraints?: GrantConstraints | undefined;
  GrantTokens?: string[] | undefined;
  Name?: string | undefined;
  DryRun?: boolean | undefined;
  GranteeServicePrincipal?: string | undefined;
  RetiringServicePrincipal?: string | undefined;
}
export type GrantIdType = string;
export interface CreateGrantResponse {
  GrantToken?: string | undefined;
  GrantId?: string | undefined;
}
export type PolicyType = string;
export type DescriptionType = string;
export type KeyUsageType =
  | "SIGN_VERIFY"
  | "ENCRYPT_DECRYPT"
  | "GENERATE_VERIFY_MAC"
  | "KEY_AGREEMENT"
  | "ENCAPSULATE_DECAPSULATE"
  | (string & {});
export type CustomerMasterKeySpec =
  | "RSA_2048"
  | "RSA_3072"
  | "RSA_4096"
  | "ECC_NIST_P256"
  | "ECC_NIST_P384"
  | "ECC_NIST_P521"
  | "ECC_SECG_P256K1"
  | "SYMMETRIC_DEFAULT"
  | "HMAC_224"
  | "HMAC_256"
  | "HMAC_384"
  | "HMAC_512"
  | "SM2"
  | (string & {});
export type KeySpec =
  | "RSA_2048"
  | "RSA_3072"
  | "RSA_4096"
  | "ECC_NIST_P256"
  | "ECC_NIST_P384"
  | "ECC_NIST_P521"
  | "ECC_SECG_P256K1"
  | "SYMMETRIC_DEFAULT"
  | "HMAC_224"
  | "HMAC_256"
  | "HMAC_384"
  | "HMAC_512"
  | "SM2"
  | "ML_DSA_44"
  | "ML_DSA_65"
  | "ML_DSA_87"
  | "ECC_NIST_EDWARDS25519"
  | "ML_KEM_512"
  | "ML_KEM_768"
  | "ML_KEM_1024"
  | (string & {});
export type OriginType =
  | "AWS_KMS"
  | "EXTERNAL"
  | "AWS_CLOUDHSM"
  | "EXTERNAL_KEY_STORE"
  | (string & {});
export type TagKeyType = string;
export type TagValueType = string;
export interface Tag {
  TagKey: string;
  TagValue: string;
}
export type TagList = Tag[];
export type XksKeyIdType = string;
export interface CreateKeyRequest {
  Policy?: string | undefined;
  Description?: string | undefined;
  KeyUsage?: KeyUsageType | undefined;
  CustomerMasterKeySpec?: CustomerMasterKeySpec | undefined;
  KeySpec?: KeySpec | undefined;
  Origin?: OriginType | undefined;
  CustomKeyStoreId?: string | undefined;
  BypassPolicyLockoutSafetyCheck?: boolean | undefined;
  Tags?: Tag[] | undefined;
  MultiRegion?: boolean | undefined;
  XksKeyId?: string | undefined;
}
export type AWSAccountIdType = string;
export type ArnType = string;
export type KeyState =
  | "Creating"
  | "Enabled"
  | "Disabled"
  | "PendingDeletion"
  | "PendingImport"
  | "PendingReplicaDeletion"
  | "Unavailable"
  | "Updating"
  | (string & {});
export type ExpirationModelType =
  | "KEY_MATERIAL_EXPIRES"
  | "KEY_MATERIAL_DOES_NOT_EXPIRE"
  | (string & {});
export type KeyManagerType = "AWS" | "CUSTOMER" | (string & {});
export type EncryptionAlgorithmSpec =
  | "SYMMETRIC_DEFAULT"
  | "RSAES_OAEP_SHA_1"
  | "RSAES_OAEP_SHA_256"
  | "SM2PKE"
  | (string & {});
export type EncryptionAlgorithmSpecList = EncryptionAlgorithmSpec[];
export type SigningAlgorithmSpec =
  | "RSASSA_PSS_SHA_256"
  | "RSASSA_PSS_SHA_384"
  | "RSASSA_PSS_SHA_512"
  | "RSASSA_PKCS1_V1_5_SHA_256"
  | "RSASSA_PKCS1_V1_5_SHA_384"
  | "RSASSA_PKCS1_V1_5_SHA_512"
  | "ECDSA_SHA_256"
  | "ECDSA_SHA_384"
  | "ECDSA_SHA_512"
  | "SM2DSA"
  | "ML_DSA_SHAKE_256"
  | "ED25519_SHA_512"
  | "ED25519_PH_SHA_512"
  | (string & {});
export type SigningAlgorithmSpecList = SigningAlgorithmSpec[];
export type KeyAgreementAlgorithmSpec = "ECDH" | (string & {});
export type KeyAgreementAlgorithmSpecList = KeyAgreementAlgorithmSpec[];
export type EncapsulationAlgorithmSpec = "ML_KEM" | (string & {});
export type EncapsulationAlgorithmSpecList = EncapsulationAlgorithmSpec[];
export type MultiRegionKeyType = "PRIMARY" | "REPLICA" | (string & {});
export type RegionType = string;
export interface MultiRegionKey {
  Arn?: string | undefined;
  Region?: string | undefined;
}
export type MultiRegionKeyList = MultiRegionKey[];
export interface MultiRegionConfiguration {
  MultiRegionKeyType?: MultiRegionKeyType | undefined;
  PrimaryKey?: MultiRegionKey | undefined;
  ReplicaKeys?: MultiRegionKey[] | undefined;
}
export type PendingWindowInDaysType = number;
export type MacAlgorithmSpec =
  | "HMAC_SHA_224"
  | "HMAC_SHA_256"
  | "HMAC_SHA_384"
  | "HMAC_SHA_512"
  | (string & {});
export type MacAlgorithmSpecList = MacAlgorithmSpec[];
export interface XksKeyConfigurationType {
  Id?: string | undefined;
}
export type BackingKeyIdType = string;
export interface KeyMetadata {
  AWSAccountId?: string | undefined;
  KeyId: string;
  Arn?: string | undefined;
  CreationDate?: Date | undefined;
  Enabled?: boolean | undefined;
  Description?: string | undefined;
  KeyUsage?: KeyUsageType | undefined;
  KeyState?: KeyState | undefined;
  DeletionDate?: Date | undefined;
  ValidTo?: Date | undefined;
  Origin?: OriginType | undefined;
  CustomKeyStoreId?: string | undefined;
  CloudHsmClusterId?: string | undefined;
  ExpirationModel?: ExpirationModelType | undefined;
  KeyManager?: KeyManagerType | undefined;
  CustomerMasterKeySpec?: CustomerMasterKeySpec | undefined;
  KeySpec?: KeySpec | undefined;
  EncryptionAlgorithms?: EncryptionAlgorithmSpec[] | undefined;
  SigningAlgorithms?: SigningAlgorithmSpec[] | undefined;
  KeyAgreementAlgorithms?: KeyAgreementAlgorithmSpec[] | undefined;
  EncapsulationAlgorithms?: EncapsulationAlgorithmSpec[] | undefined;
  MultiRegion?: boolean | undefined;
  MultiRegionConfiguration?: MultiRegionConfiguration | undefined;
  PendingDeletionWindowInDays?: number | undefined;
  MacAlgorithms?: MacAlgorithmSpec[] | undefined;
  XksKeyConfiguration?: XksKeyConfigurationType | undefined;
  CurrentKeyMaterialId?: string | undefined;
}
export interface CreateKeyResponse {
  KeyMetadata?: KeyMetadata | undefined;
}
export type CiphertextType = Uint8Array;
export interface DecapsulateRequest {
  KeyId: string;
  SharedSecretCiphertextBlob: Uint8Array;
  EncapsulationAlgorithm: EncapsulationAlgorithmSpec;
  GrantTokens?: string[] | undefined;
  DryRun?: boolean | undefined;
}
export type PlaintextType = redacted.Redacted<Uint8Array>;
export interface DecapsulateResponse {
  KeyId?: string | undefined;
  SharedSecret?: redacted.Redacted<Uint8Array> | undefined;
  EncapsulationAlgorithm?: EncapsulationAlgorithmSpec | undefined;
}
export type KeyEncryptionMechanism = "RSAES_OAEP_SHA_256" | (string & {});
export type AttestationDocumentType = Uint8Array;
export interface RecipientInfo {
  KeyEncryptionAlgorithm?: KeyEncryptionMechanism | undefined;
  AttestationDocument?: Uint8Array | undefined;
}
export type DryRunModifierType = "IGNORE_CIPHERTEXT" | (string & {});
export type DryRunModifierList = DryRunModifierType[];
export interface DecryptRequest {
  CiphertextBlob?: Uint8Array | undefined;
  EncryptionContext?: { [key: string]: string | undefined } | undefined;
  GrantTokens?: string[] | undefined;
  KeyId?: string | undefined;
  EncryptionAlgorithm?: EncryptionAlgorithmSpec | undefined;
  Recipient?: RecipientInfo | undefined;
  DryRun?: boolean | undefined;
  DryRunModifiers?: DryRunModifierType[] | undefined;
}
export interface DecryptResponse {
  KeyId?: string | undefined;
  Plaintext?: redacted.Redacted<Uint8Array> | undefined;
  EncryptionAlgorithm?: EncryptionAlgorithmSpec | undefined;
  CiphertextForRecipient?: Uint8Array | undefined;
  KeyMaterialId?: string | undefined;
}
export interface DeleteAliasRequest {
  AliasName: string;
}
export interface DeleteAliasResponse {}
export interface DeleteCustomKeyStoreRequest {
  CustomKeyStoreId: string;
}
export interface DeleteCustomKeyStoreResponse {}
export interface DeleteImportedKeyMaterialRequest {
  KeyId: string;
  KeyMaterialId?: string | undefined;
}
export type BackingKeyIdResponseType = string;
export interface DeleteImportedKeyMaterialResponse {
  KeyId?: string | undefined;
  KeyMaterialId?: string | undefined;
}
export type PublicKeyType = Uint8Array;
export interface DeriveSharedSecretRequest {
  KeyId: string;
  KeyAgreementAlgorithm: KeyAgreementAlgorithmSpec;
  PublicKey: Uint8Array;
  GrantTokens?: string[] | undefined;
  DryRun?: boolean | undefined;
  Recipient?: RecipientInfo | undefined;
}
export interface DeriveSharedSecretResponse {
  KeyId?: string | undefined;
  SharedSecret?: redacted.Redacted<Uint8Array> | undefined;
  CiphertextForRecipient?: Uint8Array | undefined;
  KeyAgreementAlgorithm?: KeyAgreementAlgorithmSpec | undefined;
  KeyOrigin?: OriginType | undefined;
}
export type LimitType = number;
export type MarkerType = string;
export interface DescribeCustomKeyStoresRequest {
  CustomKeyStoreId?: string | undefined;
  CustomKeyStoreName?: string | undefined;
  Limit?: number | undefined;
  Marker?: string | undefined;
}
export type ConnectionStateType =
  | "CONNECTED"
  | "CONNECTING"
  | "FAILED"
  | "DISCONNECTED"
  | "DISCONNECTING"
  | (string & {});
export type ConnectionErrorCodeType =
  | "INVALID_CREDENTIALS"
  | "CLUSTER_NOT_FOUND"
  | "NETWORK_ERRORS"
  | "INTERNAL_ERROR"
  | "INSUFFICIENT_CLOUDHSM_HSMS"
  | "USER_LOCKED_OUT"
  | "USER_NOT_FOUND"
  | "USER_LOGGED_IN"
  | "SUBNET_NOT_FOUND"
  | "INSUFFICIENT_FREE_ADDRESSES_IN_SUBNET"
  | "XKS_PROXY_ACCESS_DENIED"
  | "XKS_PROXY_NOT_REACHABLE"
  | "XKS_VPC_ENDPOINT_SERVICE_NOT_FOUND"
  | "XKS_PROXY_INVALID_RESPONSE"
  | "XKS_PROXY_INVALID_CONFIGURATION"
  | "XKS_VPC_ENDPOINT_SERVICE_INVALID_CONFIGURATION"
  | "XKS_PROXY_TIMED_OUT"
  | "XKS_PROXY_INVALID_TLS_CONFIGURATION"
  | (string & {});
export interface XksProxyConfigurationType {
  Connectivity?: XksProxyConnectivityType | undefined;
  AccessKeyId?: redacted.Redacted<string> | undefined;
  UriEndpoint?: string | undefined;
  UriPath?: string | undefined;
  VpcEndpointServiceName?: string | undefined;
  VpcEndpointServiceOwner?: string | undefined;
}
export interface CustomKeyStoresListEntry {
  CustomKeyStoreId?: string | undefined;
  CustomKeyStoreName?: string | undefined;
  CloudHsmClusterId?: string | undefined;
  TrustAnchorCertificate?: string | undefined;
  ConnectionState?: ConnectionStateType | undefined;
  ConnectionErrorCode?: ConnectionErrorCodeType | undefined;
  CreationDate?: Date | undefined;
  CustomKeyStoreType?: CustomKeyStoreType | undefined;
  XksProxyConfiguration?: XksProxyConfigurationType | undefined;
}
export type CustomKeyStoresList = CustomKeyStoresListEntry[];
export interface DescribeCustomKeyStoresResponse {
  CustomKeyStores?: CustomKeyStoresListEntry[] | undefined;
  NextMarker?: string | undefined;
  Truncated?: boolean | undefined;
}
export interface DescribeKeyRequest {
  KeyId: string;
  GrantTokens?: string[] | undefined;
}
export interface DescribeKeyResponse {
  KeyMetadata?: KeyMetadata | undefined;
}
export interface DisableKeyRequest {
  KeyId: string;
}
export interface DisableKeyResponse {}
export interface DisableKeyRotationRequest {
  KeyId: string;
}
export interface DisableKeyRotationResponse {}
export interface DisconnectCustomKeyStoreRequest {
  CustomKeyStoreId: string;
}
export interface DisconnectCustomKeyStoreResponse {}
export interface EnableKeyRequest {
  KeyId: string;
}
export interface EnableKeyResponse {}
export type RotationPeriodInDaysType = number;
export interface EnableKeyRotationRequest {
  KeyId: string;
  RotationPeriodInDays?: number | undefined;
}
export interface EnableKeyRotationResponse {}
export interface EncapsulateRequest {
  KeyId: string;
  EncapsulationAlgorithm: EncapsulationAlgorithmSpec;
  GrantTokens?: string[] | undefined;
  DryRun?: boolean | undefined;
}
export interface EncapsulateResponse {
  KeyId?: string | undefined;
  SharedSecret?: redacted.Redacted<Uint8Array> | undefined;
  SharedSecretCiphertextBlob?: Uint8Array | undefined;
  EncapsulationAlgorithm?: EncapsulationAlgorithmSpec | undefined;
}
export interface EncryptRequest {
  KeyId: string;
  Plaintext: redacted.Redacted<Uint8Array>;
  EncryptionContext?: { [key: string]: string | undefined } | undefined;
  GrantTokens?: string[] | undefined;
  EncryptionAlgorithm?: EncryptionAlgorithmSpec | undefined;
  DryRun?: boolean | undefined;
}
export interface EncryptResponse {
  CiphertextBlob?: Uint8Array | undefined;
  KeyId?: string | undefined;
  EncryptionAlgorithm?: EncryptionAlgorithmSpec | undefined;
}
export type NumberOfBytesType = number;
export type DataKeySpec = "AES_256" | "AES_128" | (string & {});
export interface GenerateDataKeyRequest {
  KeyId: string;
  EncryptionContext?: { [key: string]: string | undefined } | undefined;
  NumberOfBytes?: number | undefined;
  KeySpec?: DataKeySpec | undefined;
  GrantTokens?: string[] | undefined;
  Recipient?: RecipientInfo | undefined;
  DryRun?: boolean | undefined;
}
export interface GenerateDataKeyResponse {
  CiphertextBlob?: Uint8Array | undefined;
  Plaintext?: redacted.Redacted<Uint8Array> | undefined;
  KeyId?: string | undefined;
  CiphertextForRecipient?: Uint8Array | undefined;
  KeyMaterialId?: string | undefined;
}
export type DataKeyPairSpec =
  | "RSA_2048"
  | "RSA_3072"
  | "RSA_4096"
  | "ECC_NIST_P256"
  | "ECC_NIST_P384"
  | "ECC_NIST_P521"
  | "ECC_SECG_P256K1"
  | "SM2"
  | "ECC_NIST_EDWARDS25519"
  | "ML_KEM_512"
  | "ML_KEM_768"
  | "ML_KEM_1024"
  | "ML_DSA_44"
  | "ML_DSA_65"
  | "ML_DSA_87"
  | (string & {});
export interface GenerateDataKeyPairRequest {
  EncryptionContext?: { [key: string]: string | undefined } | undefined;
  KeyId: string;
  KeyPairSpec: DataKeyPairSpec;
  GrantTokens?: string[] | undefined;
  Recipient?: RecipientInfo | undefined;
  DryRun?: boolean | undefined;
}
export interface GenerateDataKeyPairResponse {
  PrivateKeyCiphertextBlob?: Uint8Array | undefined;
  PrivateKeyPlaintext?: redacted.Redacted<Uint8Array> | undefined;
  PublicKey?: Uint8Array | undefined;
  KeyId?: string | undefined;
  KeyPairSpec?: DataKeyPairSpec | undefined;
  CiphertextForRecipient?: Uint8Array | undefined;
  KeyMaterialId?: string | undefined;
}
export interface GenerateDataKeyPairWithoutPlaintextRequest {
  EncryptionContext?: { [key: string]: string | undefined } | undefined;
  KeyId: string;
  KeyPairSpec: DataKeyPairSpec;
  GrantTokens?: string[] | undefined;
  DryRun?: boolean | undefined;
}
export interface GenerateDataKeyPairWithoutPlaintextResponse {
  PrivateKeyCiphertextBlob?: Uint8Array | undefined;
  PublicKey?: Uint8Array | undefined;
  KeyId?: string | undefined;
  KeyPairSpec?: DataKeyPairSpec | undefined;
  KeyMaterialId?: string | undefined;
}
export interface GenerateDataKeyWithoutPlaintextRequest {
  KeyId: string;
  EncryptionContext?: { [key: string]: string | undefined } | undefined;
  KeySpec?: DataKeySpec | undefined;
  NumberOfBytes?: number | undefined;
  GrantTokens?: string[] | undefined;
  DryRun?: boolean | undefined;
}
export interface GenerateDataKeyWithoutPlaintextResponse {
  CiphertextBlob?: Uint8Array | undefined;
  KeyId?: string | undefined;
  KeyMaterialId?: string | undefined;
}
export interface GenerateMacRequest {
  Message: redacted.Redacted<Uint8Array>;
  KeyId: string;
  MacAlgorithm: MacAlgorithmSpec;
  GrantTokens?: string[] | undefined;
  DryRun?: boolean | undefined;
}
export interface GenerateMacResponse {
  Mac?: Uint8Array | undefined;
  MacAlgorithm?: MacAlgorithmSpec | undefined;
  KeyId?: string | undefined;
}
export interface GenerateRandomRequest {
  NumberOfBytes?: number | undefined;
  CustomKeyStoreId?: string | undefined;
  Recipient?: RecipientInfo | undefined;
}
export interface GenerateRandomResponse {
  Plaintext?: redacted.Redacted<Uint8Array> | undefined;
  CiphertextForRecipient?: Uint8Array | undefined;
}
export interface GetKeyLastUsageRequest {
  KeyId: string;
}
export type KeyLastUsageTrackingOperation =
  | "Decrypt"
  | "DeriveSharedSecret"
  | "Encrypt"
  | "GenerateDataKey"
  | "GenerateDataKeyPair"
  | "GenerateDataKeyPairWithoutPlaintext"
  | "GenerateDataKeyWithoutPlaintext"
  | "GenerateMac"
  | "ReEncrypt"
  | "Sign"
  | "Verify"
  | "VerifyMac"
  | "Encapsulate"
  | "Decapsulate"
  | (string & {});
export type CloudTrailEventIdType = string;
export type KmsRequestIdType = string;
export interface KeyLastUsageData {
  Operation?: KeyLastUsageTrackingOperation | undefined;
  Timestamp?: Date | undefined;
  CloudTrailEventId?: string | undefined;
  KmsRequestId?: string | undefined;
}
export interface GetKeyLastUsageResponse {
  KeyId?: string | undefined;
  KeyLastUsage?: KeyLastUsageData | undefined;
  TrackingStartDate?: Date | undefined;
  KeyCreationDate?: Date | undefined;
}
export type PolicyNameType = string;
export interface GetKeyPolicyRequest {
  KeyId: string;
  PolicyName?: string | undefined;
}
export interface GetKeyPolicyResponse {
  Policy?: string | undefined;
  PolicyName?: string | undefined;
}
export interface GetKeyRotationStatusRequest {
  KeyId: string;
}
export interface GetKeyRotationStatusResponse {
  KeyRotationEnabled?: boolean | undefined;
  KeyId?: string | undefined;
  RotationPeriodInDays?: number | undefined;
  NextRotationDate?: Date | undefined;
  OnDemandRotationStartDate?: Date | undefined;
}
export type AlgorithmSpec =
  | "RSAES_PKCS1_V1_5"
  | "RSAES_OAEP_SHA_1"
  | "RSAES_OAEP_SHA_256"
  | "RSA_AES_KEY_WRAP_SHA_1"
  | "RSA_AES_KEY_WRAP_SHA_256"
  | "SM2PKE"
  | (string & {});
export type WrappingKeySpec = "RSA_2048" | "RSA_3072" | "RSA_4096" | "SM2" | (string & {});
export interface GetParametersForImportRequest {
  KeyId: string;
  WrappingAlgorithm: AlgorithmSpec;
  WrappingKeySpec: WrappingKeySpec;
}
export interface GetParametersForImportResponse {
  KeyId?: string | undefined;
  ImportToken?: Uint8Array | undefined;
  PublicKey?: redacted.Redacted<Uint8Array> | undefined;
  ParametersValidTo?: Date | undefined;
}
export interface GetPublicKeyRequest {
  KeyId: string;
  GrantTokens?: string[] | undefined;
}
export interface GetPublicKeyResponse {
  KeyId?: string | undefined;
  PublicKey?: Uint8Array | undefined;
  CustomerMasterKeySpec?: CustomerMasterKeySpec | undefined;
  KeySpec?: KeySpec | undefined;
  KeyUsage?: KeyUsageType | undefined;
  EncryptionAlgorithms?: EncryptionAlgorithmSpec[] | undefined;
  SigningAlgorithms?: SigningAlgorithmSpec[] | undefined;
  KeyAgreementAlgorithms?: KeyAgreementAlgorithmSpec[] | undefined;
  EncapsulationAlgorithms?: EncapsulationAlgorithmSpec[] | undefined;
}
export type ImportType = "NEW_KEY_MATERIAL" | "EXISTING_KEY_MATERIAL" | (string & {});
export type KeyMaterialDescriptionType = string;
export interface ImportKeyMaterialRequest {
  KeyId: string;
  ImportToken: Uint8Array;
  EncryptedKeyMaterial: Uint8Array;
  ValidTo?: Date | undefined;
  ExpirationModel?: ExpirationModelType | undefined;
  ImportType?: ImportType | undefined;
  KeyMaterialDescription?: string | undefined;
  KeyMaterialId?: string | undefined;
}
export interface ImportKeyMaterialResponse {
  KeyId?: string | undefined;
  KeyMaterialId?: string | undefined;
}
export interface ListAliasesRequest {
  KeyId?: string | undefined;
  Limit?: number | undefined;
  Marker?: string | undefined;
}
export interface AliasListEntry {
  AliasName?: string | undefined;
  AliasArn?: string | undefined;
  TargetKeyId?: string | undefined;
  CreationDate?: Date | undefined;
  LastUpdatedDate?: Date | undefined;
}
export type AliasList = AliasListEntry[];
export interface ListAliasesResponse {
  Aliases?: AliasListEntry[] | undefined;
  NextMarker?: string | undefined;
  Truncated?: boolean | undefined;
}
export interface ListGrantsRequest {
  Limit?: number | undefined;
  Marker?: string | undefined;
  KeyId: string;
  GrantId?: string | undefined;
  GranteePrincipal?: string | undefined;
  GranteeServicePrincipal?: string | undefined;
}
export interface GrantListEntry {
  KeyId?: string | undefined;
  GrantId?: string | undefined;
  Name?: string | undefined;
  CreationDate?: Date | undefined;
  GranteePrincipal?: string | undefined;
  RetiringPrincipal?: string | undefined;
  IssuingAccount?: string | undefined;
  Operations?: GrantOperation[] | undefined;
  Constraints?: GrantConstraints | undefined;
  GranteeServicePrincipal?: string | undefined;
  RetiringServicePrincipal?: string | undefined;
}
export type GrantList = GrantListEntry[];
export interface ListGrantsResponse {
  Grants?: GrantListEntry[] | undefined;
  NextMarker?: string | undefined;
  Truncated?: boolean | undefined;
}
export interface ListKeyPoliciesRequest {
  KeyId: string;
  Limit?: number | undefined;
  Marker?: string | undefined;
}
export type PolicyNameList = string[];
export interface ListKeyPoliciesResponse {
  PolicyNames?: string[] | undefined;
  NextMarker?: string | undefined;
  Truncated?: boolean | undefined;
}
export type IncludeKeyMaterial = "ALL_KEY_MATERIAL" | "ROTATIONS_ONLY" | (string & {});
export interface ListKeyRotationsRequest {
  KeyId: string;
  IncludeKeyMaterial?: IncludeKeyMaterial | undefined;
  Limit?: number | undefined;
  Marker?: string | undefined;
}
export type ImportState = "IMPORTED" | "PENDING_IMPORT" | (string & {});
export type KeyMaterialState =
  | "NON_CURRENT"
  | "CURRENT"
  | "PENDING_ROTATION"
  | "PENDING_MULTI_REGION_IMPORT_AND_ROTATION"
  | (string & {});
export type RotationType = "AUTOMATIC" | "ON_DEMAND" | (string & {});
export interface RotationsListEntry {
  KeyId?: string | undefined;
  KeyMaterialId?: string | undefined;
  KeyMaterialDescription?: string | undefined;
  ImportState?: ImportState | undefined;
  KeyMaterialState?: KeyMaterialState | undefined;
  ExpirationModel?: ExpirationModelType | undefined;
  ValidTo?: Date | undefined;
  RotationDate?: Date | undefined;
  RotationType?: RotationType | undefined;
}
export type RotationsList = RotationsListEntry[];
export interface ListKeyRotationsResponse {
  Rotations?: RotationsListEntry[] | undefined;
  NextMarker?: string | undefined;
  Truncated?: boolean | undefined;
}
export type ResourceOwnerType = "SELF" | "OTHER_ACCOUNTS_VIA_RAM" | (string & {});
export type ResourceOwnersList = ResourceOwnerType[];
export interface ListKeysRequest {
  Limit?: number | undefined;
  Marker?: string | undefined;
  ResourceOwners?: ResourceOwnerType[] | undefined;
}
export interface KeyListEntry {
  KeyId?: string | undefined;
  KeyArn?: string | undefined;
}
export type KeyList = KeyListEntry[];
export interface ListKeysResponse {
  Keys?: KeyListEntry[] | undefined;
  NextMarker?: string | undefined;
  Truncated?: boolean | undefined;
}
export interface ListResourceTagsRequest {
  KeyId: string;
  Limit?: number | undefined;
  Marker?: string | undefined;
}
export interface ListResourceTagsResponse {
  Tags?: Tag[] | undefined;
  NextMarker?: string | undefined;
  Truncated?: boolean | undefined;
}
export interface ListRetirableGrantsRequest {
  Limit?: number | undefined;
  Marker?: string | undefined;
  RetiringPrincipal?: string | undefined;
  RetiringServicePrincipal?: string | undefined;
}
export interface PutKeyPolicyRequest {
  KeyId: string;
  PolicyName?: string | undefined;
  Policy: string;
  BypassPolicyLockoutSafetyCheck?: boolean | undefined;
}
export interface PutKeyPolicyResponse {}
export interface ReEncryptRequest {
  CiphertextBlob?: Uint8Array | undefined;
  SourceEncryptionContext?: { [key: string]: string | undefined } | undefined;
  SourceKeyId?: string | undefined;
  DestinationKeyId: string;
  DestinationEncryptionContext?: { [key: string]: string | undefined } | undefined;
  SourceEncryptionAlgorithm?: EncryptionAlgorithmSpec | undefined;
  DestinationEncryptionAlgorithm?: EncryptionAlgorithmSpec | undefined;
  GrantTokens?: string[] | undefined;
  DryRun?: boolean | undefined;
  DryRunModifiers?: DryRunModifierType[] | undefined;
}
export interface ReEncryptResponse {
  CiphertextBlob?: Uint8Array | undefined;
  SourceKeyId?: string | undefined;
  KeyId?: string | undefined;
  SourceEncryptionAlgorithm?: EncryptionAlgorithmSpec | undefined;
  DestinationEncryptionAlgorithm?: EncryptionAlgorithmSpec | undefined;
  SourceKeyMaterialId?: string | undefined;
  DestinationKeyMaterialId?: string | undefined;
}
export interface ReplicateKeyRequest {
  KeyId: string;
  ReplicaRegion: string;
  Policy?: string | undefined;
  BypassPolicyLockoutSafetyCheck?: boolean | undefined;
  Description?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface ReplicateKeyResponse {
  ReplicaKeyMetadata?: KeyMetadata | undefined;
  ReplicaPolicy?: string | undefined;
  ReplicaTags?: Tag[] | undefined;
}
export interface RetireGrantRequest {
  GrantToken?: string | undefined;
  KeyId?: string | undefined;
  GrantId?: string | undefined;
  DryRun?: boolean | undefined;
}
export interface RetireGrantResponse {}
export interface RevokeGrantRequest {
  KeyId: string;
  GrantId: string;
  DryRun?: boolean | undefined;
}
export interface RevokeGrantResponse {}
export interface RotateKeyOnDemandRequest {
  KeyId: string;
}
export interface RotateKeyOnDemandResponse {
  KeyId?: string | undefined;
}
export interface ScheduleKeyDeletionRequest {
  KeyId: string;
  PendingWindowInDays?: number | undefined;
}
export interface ScheduleKeyDeletionResponse {
  KeyId?: string | undefined;
  DeletionDate?: Date | undefined;
  KeyState?: KeyState | undefined;
  PendingWindowInDays?: number | undefined;
}
export type MessageType = "RAW" | "DIGEST" | "EXTERNAL_MU" | "PRE_HASH" | (string & {});
export interface SignRequest {
  KeyId: string;
  Message: redacted.Redacted<Uint8Array>;
  MessageType?: MessageType | undefined;
  GrantTokens?: string[] | undefined;
  SigningAlgorithm: SigningAlgorithmSpec;
  DryRun?: boolean | undefined;
}
export interface SignResponse {
  KeyId?: string | undefined;
  Signature?: Uint8Array | undefined;
  SigningAlgorithm?: SigningAlgorithmSpec | undefined;
}
export interface TagResourceRequest {
  KeyId: string;
  Tags: Tag[];
}
export interface TagResourceResponse {}
export type TagKeyList = string[];
export interface UntagResourceRequest {
  KeyId: string;
  TagKeys: string[];
}
export interface UntagResourceResponse {}
export interface UpdateAliasRequest {
  AliasName: string;
  TargetKeyId: string;
}
export interface UpdateAliasResponse {}
export interface UpdateCustomKeyStoreRequest {
  CustomKeyStoreId: string;
  NewCustomKeyStoreName?: string | undefined;
  KeyStorePassword?: redacted.Redacted<string> | undefined;
  CloudHsmClusterId?: string | undefined;
  XksProxyUriEndpoint?: string | undefined;
  XksProxyUriPath?: string | undefined;
  XksProxyVpcEndpointServiceName?: string | undefined;
  XksProxyVpcEndpointServiceOwner?: string | undefined;
  XksProxyAuthenticationCredential?: XksProxyAuthenticationCredentialType | undefined;
  XksProxyConnectivity?: XksProxyConnectivityType | undefined;
}
export interface UpdateCustomKeyStoreResponse {}
export interface UpdateKeyDescriptionRequest {
  KeyId: string;
  Description: string;
}
export interface UpdateKeyDescriptionResponse {}
export interface UpdatePrimaryRegionRequest {
  KeyId: string;
  PrimaryRegion: string;
}
export interface UpdatePrimaryRegionResponse {}
export interface VerifyRequest {
  KeyId: string;
  Message: redacted.Redacted<Uint8Array>;
  MessageType?: MessageType | undefined;
  Signature: Uint8Array;
  SigningAlgorithm: SigningAlgorithmSpec;
  GrantTokens?: string[] | undefined;
  DryRun?: boolean | undefined;
}
export interface VerifyResponse {
  KeyId?: string | undefined;
  SignatureValid?: boolean | undefined;
  SigningAlgorithm?: SigningAlgorithmSpec | undefined;
}
export interface VerifyMacRequest {
  Message: redacted.Redacted<Uint8Array>;
  KeyId: string;
  MacAlgorithm: MacAlgorithmSpec;
  Mac: Uint8Array;
  GrantTokens?: string[] | undefined;
  DryRun?: boolean | undefined;
}
export interface VerifyMacResponse {
  KeyId?: string | undefined;
  MacValid?: boolean | undefined;
  MacAlgorithm?: MacAlgorithmSpec | undefined;
}
export type ErrorMessageType = string;
export type CancelKeyDeletionError =
  | DependencyTimeoutException
  | InvalidArnException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Cancels the deletion of a KMS key. When this operation succeeds, the key state of the KMS
 * key is `Disabled`. To enable the KMS key, use EnableKey.
 *
 * For more information about scheduling and canceling deletion of a KMS key, see Deleting KMS keys in the
 * *Key Management Service Developer Guide*.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:CancelKeyDeletion (key policy)
 *
 * **Related operations**: ScheduleKeyDeletion
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const cancelKeyDeletion: API.OperationMethod<
  CancelKeyDeletionRequest & RegionInput,
  CancelKeyDeletionResponse,
  CancelKeyDeletionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c4, 0) as any as S.Schema<CancelKeyDeletionRequest>,
  output: __S(40, __c5, 0) as any as S.Schema<CancelKeyDeletionResponse>,
  errors: [
    DependencyTimeoutException,
    InvalidArnException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelKeyDeletion",
  telemetry: TELEMETRY,
  span: "CancelKeyDeletion",
}));

export type ConnectCustomKeyStoreError =
  | CloudHsmClusterInvalidConfigurationException
  | CloudHsmClusterNotActiveException
  | CustomKeyStoreInvalidStateException
  | CustomKeyStoreNotFoundException
  | KMSInternalException
  | CommonErrors;
/**
 * Connects or reconnects a custom key store to its backing key store. For an CloudHSM key
 * store, `ConnectCustomKeyStore` connects the key store to its associated CloudHSM
 * cluster. For an external key store, `ConnectCustomKeyStore` connects the key store
 * to the external key store proxy that communicates with your external key manager.
 *
 * The custom key store must be connected before you can create KMS keys in the key store or
 * use the KMS keys it contains. You can disconnect and reconnect a custom key store at any
 * time.
 *
 * The connection process for a custom key store can take an extended amount of time to
 * complete. This operation starts the connection process, but it does not wait for it to
 * complete. When it succeeds, this operation quickly returns an HTTP 200 response and a JSON
 * object with no properties. However, this response does not indicate that the custom key store
 * is connected. To get the connection state of the custom key store, use the DescribeCustomKeyStores operation.
 *
 * This operation is part of the custom key stores feature in KMS, which
 * combines the convenience and extensive integration of KMS with the isolation and control of a
 * key store that you own and manage.
 *
 * The `ConnectCustomKeyStore` operation might fail for various reasons. To find
 * the reason, use the DescribeCustomKeyStores operation and see the
 * `ConnectionErrorCode` in the response. For help interpreting the
 * `ConnectionErrorCode`, see CustomKeyStoresListEntry.
 *
 * To fix the failure, use the DisconnectCustomKeyStore operation to
 * disconnect the custom key store, correct the error, use the UpdateCustomKeyStore operation if necessary, and then use
 * `ConnectCustomKeyStore` again.
 *
 * **CloudHSM key store**
 *
 * During the connection process for an CloudHSM key store, KMS finds the CloudHSM cluster that
 * is associated with the custom key store, creates the connection infrastructure, connects to
 * the cluster, logs into the CloudHSM client as the `kmsuser` CU, and rotates its
 * password.
 *
 * To connect an CloudHSM key store, its associated CloudHSM cluster must have at least one active
 * HSM. To get the number of active HSMs in a cluster, use the DescribeClusters operation. To add HSMs
 * to the cluster, use the CreateHsm operation. Also, the
 * `kmsuser` crypto
 * user (CU) must not be logged into the cluster. This prevents KMS from using this
 * account to log in.
 *
 * If you are having trouble connecting or disconnecting a CloudHSM key store, see Troubleshooting an CloudHSM key
 * store in the *Key Management Service Developer Guide*.
 *
 * **External key store**
 *
 * When you connect an external key store that uses public endpoint connectivity, KMS tests
 * its ability to communicate with your external key manager by sending a request via the
 * external key store proxy.
 *
 * When you connect to an external key store that uses VPC endpoint service connectivity,
 * KMS establishes the networking elements that it needs to communicate with your external key
 * manager via the external key store proxy. This includes creating an interface endpoint to the
 * VPC endpoint service and a private hosted zone for traffic between KMS and the VPC endpoint
 * service.
 *
 * To connect an external key store, KMS must be able to connect to the external key store
 * proxy, the external key store proxy must be able to communicate with your external key
 * manager, and the external key manager must be available for cryptographic operations.
 *
 * If you are having trouble connecting or disconnecting an external key store, see Troubleshooting an external
 * key store in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a custom key store in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:ConnectCustomKeyStore (IAM policy)
 *
 * **Related operations**
 *
 * - CreateCustomKeyStore
 *
 * - DeleteCustomKeyStore
 *
 * - DescribeCustomKeyStores
 *
 * - DisconnectCustomKeyStore
 *
 * - UpdateCustomKeyStore
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const connectCustomKeyStore: API.OperationMethod<
  ConnectCustomKeyStoreRequest & RegionInput,
  ConnectCustomKeyStoreResponse,
  ConnectCustomKeyStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(48, __c6, 0) as any as S.Schema<ConnectCustomKeyStoreRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<ConnectCustomKeyStoreResponse>,
  errors: [
    CloudHsmClusterInvalidConfigurationException,
    CloudHsmClusterNotActiveException,
    CustomKeyStoreInvalidStateException,
    CustomKeyStoreNotFoundException,
    KMSInternalException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ConnectCustomKeyStore",
  telemetry: TELEMETRY,
  span: "ConnectCustomKeyStore",
}));

export type CreateAliasError =
  | AlreadyExistsException
  | DependencyTimeoutException
  | InvalidAliasNameException
  | KMSInternalException
  | KMSInvalidStateException
  | LimitExceededException
  | NotFoundException
  | CommonErrors;
/**
 * Creates a friendly name for a KMS key.
 *
 * Adding, deleting, or updating an alias can allow or deny permission to the KMS key. For details, see ABAC for KMS in the *Key Management Service Developer Guide*.
 *
 * You can use an alias to identify a KMS key in the KMS console, in the DescribeKey operation and in cryptographic operations, such as Encrypt and
 * GenerateDataKey. You can also change the KMS key that's associated with
 * the alias (UpdateAlias) or delete the alias (DeleteAlias)
 * at any time. These operations don't affect the underlying KMS key.
 *
 * You can associate the alias with any customer managed key in the same Amazon Web Services Region. Each
 * alias is associated with only one KMS key at a time, but a KMS key can have multiple aliases.
 * A valid KMS key is required. You can't create an alias without a KMS key.
 *
 * The alias must be unique in the account and Region, but you can have aliases with the same
 * name in different Regions. For detailed information about aliases, see Aliases in KMS in the
 * *Key Management Service Developer Guide*.
 *
 * This operation does not return a response. To get the alias that you created, use the
 * ListAliases operation.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on an alias in a different Amazon Web Services account.
 *
 * **Required permissions**
 *
 * - kms:CreateAlias on
 * the alias (IAM policy).
 *
 * - kms:CreateAlias on
 * the KMS key (key policy).
 *
 * For details, see Controlling access to aliases in the *Key Management Service Developer Guide*.
 *
 * **Related operations:**
 *
 * - DeleteAlias
 *
 * - ListAliases
 *
 * - UpdateAlias
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const createAlias: API.OperationMethod<
  CreateAliasRequest & RegionInput,
  CreateAliasResponse,
  CreateAliasError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c8, 0) as any as S.Schema<CreateAliasRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<CreateAliasResponse>,
  errors: [
    AlreadyExistsException,
    DependencyTimeoutException,
    InvalidAliasNameException,
    KMSInternalException,
    KMSInvalidStateException,
    LimitExceededException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAlias",
  telemetry: TELEMETRY,
  span: "CreateAlias",
}));

export type CreateCustomKeyStoreError =
  | CloudHsmClusterInUseException
  | CloudHsmClusterInvalidConfigurationException
  | CloudHsmClusterNotActiveException
  | CloudHsmClusterNotFoundException
  | CustomKeyStoreNameInUseException
  | IncorrectTrustAnchorException
  | KMSInternalException
  | LimitExceededException
  | XksProxyIncorrectAuthenticationCredentialException
  | XksProxyInvalidConfigurationException
  | XksProxyInvalidResponseException
  | XksProxyUriEndpointInUseException
  | XksProxyUriInUseException
  | XksProxyUriUnreachableException
  | XksProxyVpcEndpointServiceInUseException
  | XksProxyVpcEndpointServiceInvalidConfigurationException
  | XksProxyVpcEndpointServiceNotFoundException
  | CommonErrors;
/**
 * Creates a custom key store backed by a key store that you own and manage. When you use a
 * KMS key in a custom key store for a cryptographic operation, the cryptographic operation is
 * actually performed in your key store using your keys. KMS supports CloudHSM key stores
 * backed by an CloudHSM cluster
 * and external key
 * stores backed by an external key store proxy and external key manager outside of
 * Amazon Web Services.
 *
 * This operation is part of the custom key stores feature in KMS, which
 * combines the convenience and extensive integration of KMS with the isolation and control of a
 * key store that you own and manage.
 *
 * Before you create the custom key store, the required elements must be in place and
 * operational. We recommend that you use the test tools that KMS provides to verify the
 * configuration your external key store proxy. For details about the required elements and
 * verification tests, see Assemble the prerequisites (for
 * CloudHSM key stores) or Assemble the prerequisites (for
 * external key stores) in the *Key Management Service Developer Guide*.
 *
 * To create a custom key store, use the following parameters.
 *
 * - To create an CloudHSM key store, specify the `CustomKeyStoreName`,
 * `CloudHsmClusterId`, `KeyStorePassword`, and
 * `TrustAnchorCertificate`. The `CustomKeyStoreType` parameter is
 * optional for CloudHSM key stores. If you include it, set it to the default value,
 * `AWS_CLOUDHSM`. For help with failures, see Troubleshooting an CloudHSM key store in the
 * *Key Management Service Developer Guide*.
 *
 * - To create an external key store, specify the `CustomKeyStoreName` and a
 * `CustomKeyStoreType` of `EXTERNAL_KEY_STORE`. Also, specify values
 * for `XksProxyConnectivity`, `XksProxyAuthenticationCredential`,
 * `XksProxyUriEndpoint`, and `XksProxyUriPath`. If your
 * `XksProxyConnectivity` value is `VPC_ENDPOINT_SERVICE`, specify
 * the `XksProxyVpcEndpointServiceName` parameter. For help with failures, see
 * Troubleshooting
 * an external key store in the *Key Management Service Developer Guide*.
 *
 * For external key stores:
 *
 * Some external key managers provide a simpler method for creating an external key store.
 * For details, see your external key manager documentation.
 *
 * When creating an external key store in the KMS console, you can upload a JSON-based
 * proxy configuration file with the desired values. You cannot use a proxy configuration with
 * the `CreateCustomKeyStore` operation. However, you can use the values in the file
 * to help you determine the correct values for the `CreateCustomKeyStore`
 * parameters.
 *
 * When the operation completes successfully, it returns the ID of the new custom key store.
 * Before you can use your new custom key store, you need to use the ConnectCustomKeyStore operation to connect a new CloudHSM key store to its CloudHSM
 * cluster, or to connect a new external key store to the external key store proxy for your
 * external key manager. Even if you are not going to use your custom key store immediately, you
 * might want to connect it to verify that all settings are correct and then disconnect it until
 * you are ready to use it.
 *
 * **Cross-account use**: No. You cannot perform this operation on a custom key store in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:CreateCustomKeyStore (IAM policy).
 *
 * **Related operations:**
 *
 * - ConnectCustomKeyStore
 *
 * - DeleteCustomKeyStore
 *
 * - DescribeCustomKeyStores
 *
 * - DisconnectCustomKeyStore
 *
 * - UpdateCustomKeyStore
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const createCustomKeyStore: API.OperationMethod<
  CreateCustomKeyStoreRequest & RegionInput,
  CreateCustomKeyStoreResponse,
  CreateCustomKeyStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(72, __c9, 0) as any as S.Schema<CreateCustomKeyStoreRequest>,
  output: __S(73, __c9, 1) as any as S.Schema<CreateCustomKeyStoreResponse>,
  errors: [
    CloudHsmClusterInUseException,
    CloudHsmClusterInvalidConfigurationException,
    CloudHsmClusterNotActiveException,
    CloudHsmClusterNotFoundException,
    CustomKeyStoreNameInUseException,
    IncorrectTrustAnchorException,
    KMSInternalException,
    LimitExceededException,
    XksProxyIncorrectAuthenticationCredentialException,
    XksProxyInvalidConfigurationException,
    XksProxyInvalidResponseException,
    XksProxyUriEndpointInUseException,
    XksProxyUriInUseException,
    XksProxyUriUnreachableException,
    XksProxyVpcEndpointServiceInUseException,
    XksProxyVpcEndpointServiceInvalidConfigurationException,
    XksProxyVpcEndpointServiceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateCustomKeyStore",
  telemetry: TELEMETRY,
  span: "CreateCustomKeyStore",
}));

export type CreateGrantError =
  | DependencyTimeoutException
  | DisabledException
  | DryRunOperationException
  | InvalidArnException
  | InvalidGrantTokenException
  | KMSInternalException
  | KMSInvalidStateException
  | LimitExceededException
  | NotFoundException
  | CommonErrors;
/**
 * Adds a grant to a KMS key.
 *
 * A *grant* is a policy instrument that allows Amazon Web Services principals to use
 * KMS keys in cryptographic operations. It also can allow them to view a KMS key (DescribeKey) and create and manage grants. When authorizing access to a KMS key,
 * grants are considered along with key policies and IAM policies. Grants are often used for
 * temporary permissions because you can create one, use its permissions, and delete it without
 * changing your key policies or IAM policies.
 *
 * You can create a grant for an Amazon Web Services principal (IAM user, IAM role, or Amazon Web Services account) by
 * specifying the `GranteePrincipal` parameter. You can also create a grant for an
 * Amazon Web Services service principal by specifying the `GranteeServicePrincipal`
 * parameter.
 *
 * For detailed information about grants, including grant terminology, see Grants in KMS in the
 *
 * *Key Management Service Developer Guide*
 * . For examples of creating grants in several
 * programming languages, see Use CreateGrant with an Amazon Web Services SDK or CLI.
 *
 * The `CreateGrant` operation returns a `GrantToken` and a
 * `GrantId`.
 *
 * - When you create, retire, or revoke a grant, there might be a brief delay, usually less than five minutes, until the grant is available throughout KMS. This state is known as *eventual consistency*. Once the grant has achieved eventual consistency, the grantee
 * principal can use the permissions in the grant without identifying the grant.
 *
 * However, to use the permissions in the grant immediately, use the
 * `GrantToken` that `CreateGrant` returns. For details, see Using a grant
 * token in the
 * *Key Management Service Developer Guide*
 * .
 *
 * - The `CreateGrant` operation also returns a `GrantId`. You can
 * use the `GrantId` and a key identifier to identify the grant in the RetireGrant and RevokeGrant operations. To find the grant
 * ID, use the ListGrants or ListRetirableGrants
 * operations.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: Yes. To perform this operation on a KMS key in a different Amazon Web Services account, specify the key
 * ARN in the value of the `KeyId` parameter.
 *
 * **Required permissions**: kms:CreateGrant (key policy)
 *
 * **Related operations:**
 *
 * - ListGrants
 *
 * - ListRetirableGrants
 *
 * - RetireGrant
 *
 * - RevokeGrant
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const createGrant: API.OperationMethod<
  CreateGrantRequest & RegionInput,
  CreateGrantResponse,
  CreateGrantError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(88, __c11, 0) as any as S.Schema<CreateGrantRequest>,
  output: __S(89, __c11, 1) as any as S.Schema<CreateGrantResponse>,
  errors: [
    DependencyTimeoutException,
    DisabledException,
    DryRunOperationException,
    InvalidArnException,
    InvalidGrantTokenException,
    KMSInternalException,
    KMSInvalidStateException,
    LimitExceededException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateGrant",
  telemetry: TELEMETRY,
  span: "CreateGrant",
}));

export type CreateKeyError =
  | CloudHsmClusterInvalidConfigurationException
  | CustomKeyStoreInvalidStateException
  | CustomKeyStoreNotFoundException
  | DependencyTimeoutException
  | InvalidArnException
  | KMSInternalException
  | LimitExceededException
  | MalformedPolicyDocumentException
  | TagException
  | UnsupportedOperationException
  | XksKeyAlreadyInUseException
  | XksKeyInvalidConfigurationException
  | XksKeyNotFoundException
  | CommonErrors;
/**
 * Creates a unique customer managed KMS key in your Amazon Web Services account and Region.
 * You can use a KMS key in cryptographic operations, such as encryption and signing. Some Amazon Web Services
 * services let you use KMS keys that you create and manage to protect your service
 * resources.
 *
 * A KMS key is a logical representation of a cryptographic key. In addition to the key
 * material used in cryptographic operations, a KMS key includes metadata, such as the key ID,
 * key policy, creation date, description, and key state.
 *
 * Use the parameters of `CreateKey` to specify the type of KMS key, the source of
 * its key material, its key policy, description, tags, and other properties.
 *
 * KMS has replaced the term *customer master key (CMK)* with *Key Management Service key*
 * and *KMS key*. The concept has not changed. To prevent breaking changes, KMS is keeping some variations of this term.
 *
 * To create different types of KMS keys, use the following guidance:
 *
 * ### Symmetric encryption KMS key
 *
 * By default, `CreateKey` creates a symmetric encryption KMS key with key
 * material that KMS generates. This is the basic and most widely used type of KMS key, and
 * provides the best performance.
 *
 * To create a symmetric encryption KMS key, you don't need to specify any parameters.
 * The default value for `KeySpec`, `SYMMETRIC_DEFAULT`, the default
 * value for `KeyUsage`, `ENCRYPT_DECRYPT`, and the default value for
 * `Origin`, `AWS_KMS`, create a symmetric encryption KMS key with
 * KMS key material.
 *
 * If you need a key for basic encryption and decryption or you are creating a KMS key
 * to protect your resources in an Amazon Web Services service, create a symmetric encryption KMS key.
 * The key material in a symmetric encryption key never leaves KMS unencrypted. You can
 * use a symmetric encryption KMS key to encrypt and decrypt data up to 4,096 bytes, but
 * they are typically used to generate data keys and data keys pairs. For details, see
 * GenerateDataKey and GenerateDataKeyPair.
 *
 * ### Asymmetric KMS keys
 *
 * To create an asymmetric KMS key, use the `KeySpec` parameter to specify
 * the type of key material in the KMS key. Then, use the `KeyUsage` parameter
 * to determine whether the KMS key will be used to encrypt and decrypt or sign and verify.
 * You can't change these properties after the KMS key is created.
 *
 * Asymmetric KMS keys contain an RSA key pair, Elliptic Curve (ECC) key pair, ML-DSA
 * key pair or an SM2 key pair (China Regions only). The private key in an asymmetric KMS
 * key never leaves KMS unencrypted. However, you can use the GetPublicKey operation to download the public key so it can be used
 * outside of KMS. Each KMS key can have only one key usage. KMS keys with RSA key pairs
 * can be used to encrypt and decrypt data or sign and verify messages (but not both). KMS
 * keys with NIST-standard ECC key pairs can be used to sign and verify messages or
 * derive shared secrets (but not both). KMS keys with `ECC_SECG_P256K1` can be
 * used only to sign and verify messages. KMS keys with ML-DSA key pairs can be used to
 * sign and verify messages. KMS keys with SM2 key pairs (China Regions only) can be used
 * to either encrypt and decrypt data, sign and verify messages, or derive shared secrets
 * (you must choose one key usage type). For information about asymmetric KMS keys, see
 * Asymmetric
 * KMS keys in the *Key Management Service Developer Guide*.
 *
 * ### HMAC KMS key
 *
 * To create an HMAC KMS key, set the `KeySpec` parameter to a key spec
 * value for HMAC KMS keys. Then set the `KeyUsage` parameter to
 * `GENERATE_VERIFY_MAC`. You must set the key usage even though
 * `GENERATE_VERIFY_MAC` is the only valid key usage value for HMAC KMS keys.
 * You can't change these properties after the KMS key is created.
 *
 * HMAC KMS keys are symmetric keys that never leave KMS unencrypted. You can use
 * HMAC keys to generate (GenerateMac) and verify (VerifyMac) HMAC codes for messages up to 4096 bytes.
 *
 * ### Multi-Region primary keys
 *
 * To create a multi-Region *primary key* in the local Amazon Web Services Region,
 * use the `MultiRegion` parameter with a value of `True`. To create
 * a multi-Region *replica key*, that is, a KMS key with the same key ID
 * and key material as a primary key, but in a different Amazon Web Services Region, use the ReplicateKey operation. To change a replica key to a primary key, and its
 * primary key to a replica key, use the UpdatePrimaryRegion
 * operation.
 *
 * You can create multi-Region KMS keys for all supported KMS key types: symmetric
 * encryption KMS keys, HMAC KMS keys, asymmetric encryption KMS keys, and asymmetric
 * signing KMS keys. You can also create multi-Region keys with imported key material.
 * However, you can't create multi-Region keys in a custom key store.
 *
 * This operation supports *multi-Region keys*, an KMS feature that lets you create multiple
 * interoperable KMS keys in different Amazon Web Services Regions. Because these KMS keys have the same key ID, key
 * material, and other metadata, you can use them interchangeably to encrypt data in one Amazon Web Services Region and decrypt
 * it in a different Amazon Web Services Region without re-encrypting the data or making a cross-Region call. For more information about multi-Region keys, see Multi-Region keys in KMS in the *Key Management Service Developer Guide*.
 *
 * ### Imported key material
 *
 * To import your own key material into a KMS key, begin by creating a KMS key with no
 * key material. To do this, use the `Origin` parameter of
 * `CreateKey` with a value of `EXTERNAL`. Next, use GetParametersForImport operation to get a public key and import token. Use
 * the wrapping public key to encrypt your key material. Then, use ImportKeyMaterial with your import token to import the key material. For
 * step-by-step instructions, see Importing Key Material in the
 * *Key Management Service Developer Guide*
 * .
 *
 * You can import key material into KMS keys of all supported KMS key types: symmetric
 * encryption KMS keys, HMAC KMS keys, asymmetric encryption KMS keys, and asymmetric
 * signing KMS keys. You can also create multi-Region keys with imported key material.
 * However, you can't import key material into a KMS key in a custom key store.
 *
 * To create a multi-Region primary key with imported key material, use the
 * `Origin` parameter of `CreateKey` with a value of
 * `EXTERNAL` and the `MultiRegion` parameter with a value of
 * `True`. To create replicas of the multi-Region primary key, use the ReplicateKey operation. For instructions, see Importing key material step
 * 1. For more information about multi-Region keys, see Multi-Region keys in KMS in the *Key Management Service Developer Guide*.
 *
 * ### Custom key store
 *
 * A custom key store lets you protect your Amazon Web Services resources using keys in a backing key
 * store that you own and manage. When you request a cryptographic operation with a KMS key
 * in a custom key store, the operation is performed in the backing key store using its
 * cryptographic keys.
 *
 * KMS supports CloudHSM key stores backed by an CloudHSM cluster and external key stores backed by an
 * external key manager outside of Amazon Web Services. When you create a KMS key in an CloudHSM key store,
 * KMS generates an encryption key in the CloudHSM cluster and associates it with the KMS
 * key. When you create a KMS key in an external key store, you specify an existing
 * encryption key in the external key manager.
 *
 * Some external key managers provide a simpler method for creating a KMS key in an
 * external key store. For details, see your external key manager documentation.
 *
 * Before you create a KMS key in a custom key store, the `ConnectionState`
 * of the key store must be `CONNECTED`. To connect the custom key store, use
 * the ConnectCustomKeyStore operation. To find the
 * `ConnectionState`, use the DescribeCustomKeyStores
 * operation.
 *
 * To create a KMS key in a custom key store, use the `CustomKeyStoreId`.
 * Use the default `KeySpec` value, `SYMMETRIC_DEFAULT`, and the
 * default `KeyUsage` value, `ENCRYPT_DECRYPT` to create a symmetric
 * encryption key. No other key type is supported in a custom key store.
 *
 * To create a KMS key in an CloudHSM key store, use the
 * `Origin` parameter with a value of `AWS_CLOUDHSM`. The CloudHSM
 * cluster that is associated with the custom key store must have at least two active HSMs
 * in different Availability Zones in the Amazon Web Services Region.
 *
 * To create a KMS key in an external key store, use the
 * `Origin` parameter with a value of `EXTERNAL_KEY_STORE` and an
 * `XksKeyId` parameter that identifies an existing external key.
 *
 * Some external key managers provide a simpler method for creating a KMS key in an
 * external key store. For details, see your external key manager documentation.
 *
 * **Cross-account use**: No. You cannot use this operation to
 * create a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:CreateKey (IAM policy). To use the
 * `Tags` parameter, kms:TagResource (IAM policy). For examples and information about related
 * permissions, see Allow a user
 * to create KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Related operations:**
 *
 * - DescribeKey
 *
 * - ListKeys
 *
 * - ScheduleKeyDeletion
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const createKey: API.OperationMethod<
  CreateKeyRequest & RegionInput,
  CreateKeyResponse,
  CreateKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c16, 0) as any as S.Schema<CreateKeyRequest>,
  output: __S(136, __c17, 0) as any as S.Schema<CreateKeyResponse>,
  errors: [
    CloudHsmClusterInvalidConfigurationException,
    CustomKeyStoreInvalidStateException,
    CustomKeyStoreNotFoundException,
    DependencyTimeoutException,
    InvalidArnException,
    KMSInternalException,
    LimitExceededException,
    MalformedPolicyDocumentException,
    TagException,
    UnsupportedOperationException,
    XksKeyAlreadyInUseException,
    XksKeyInvalidConfigurationException,
    XksKeyNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateKey",
  telemetry: TELEMETRY,
  span: "CreateKey",
}));

export type DecapsulateError =
  | DependencyTimeoutException
  | DisabledException
  | DryRunOperationException
  | InvalidCiphertextException
  | InvalidGrantTokenException
  | InvalidKeyUsageException
  | KeyUnavailableException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Recovers the shared secret that was encapsulated with the public key of an ML-KEM KMS key.
 * Module-Lattice-Based Key-Encapsulation Mechanism (ML-KEM), specified in FIPS 203 on the NIST website, is a
 * post-quantum algorithm for establishing a shared secret between two parties. For an example
 * of how two parties establish a shared secret over an insecure channel using ML-KEM, see
 * ML-KEM
 * keys in KMS in the *Key Management Service Developer Guide*.
 *
 * The Decapsulate operation is not available in China Regions.
 *
 * `Decapsulate` returns the shared secret as a 32-byte value. You can use it directly
 * as key material, or run it through a key derivation function to derive multiple keys and nonces.
 *
 * `Decapsulate` returns an `InvalidCiphertextException` when the
 * length of the `SharedSecretCiphertextBlob` is inconsistent with the ML-KEM key
 * spec. In all other cases, `Decapsulate` returns a 32-byte pseudo-random
 * value. This is true even when the `SharedSecretCiphertextBlob` was created using
 * a different ML-KEM key or altered from its original value. This behavior is a security
 * feature called *implicit rejection* that helps protect against
 * chosen-ciphertext attacks.
 *
 * Because a response does not indicate that the ciphertext and key are valid, confirm the
 * two parties derived the same shared secret before using it.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: Yes. To perform this operation with a KMS key in a different Amazon Web Services account, specify
 * the key ARN or alias ARN in the value of the `KeyId` parameter.
 *
 * **Required permissions**: kms:Decapsulate (key policy)
 *
 * **Related operations:**
 *
 * - Encapsulate
 *
 * - CreateKey
 *
 * - GetPublicKey
 *
 * - DescribeKey
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const decapsulate: API.OperationMethod<
  DecapsulateRequest & RegionInput,
  DecapsulateResponse,
  DecapsulateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c20, 0) as any as S.Schema<DecapsulateRequest>,
  output: __S(161, __c20, 1) as any as S.Schema<DecapsulateResponse>,
  errors: [
    DependencyTimeoutException,
    DisabledException,
    DryRunOperationException,
    InvalidCiphertextException,
    InvalidGrantTokenException,
    InvalidKeyUsageException,
    KeyUnavailableException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "Decapsulate",
  telemetry: TELEMETRY,
  span: "Decapsulate",
}));

export type DecryptError =
  | DependencyTimeoutException
  | DisabledException
  | DryRunOperationException
  | IncorrectKeyException
  | InvalidCiphertextException
  | InvalidGrantTokenException
  | InvalidKeyUsageException
  | KeyUnavailableException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Decrypts ciphertext that was encrypted by a KMS key using any of the following
 * operations:
 *
 * - Encrypt
 *
 * - GenerateDataKey
 *
 * - GenerateDataKeyPair
 *
 * - GenerateDataKeyWithoutPlaintext
 *
 * - GenerateDataKeyPairWithoutPlaintext
 *
 * You can use this operation to decrypt ciphertext that was encrypted under a symmetric
 * encryption KMS key or an asymmetric encryption KMS key. When the KMS key is asymmetric, you
 * must specify the KMS key and the encryption algorithm that was used to encrypt the ciphertext.
 * For information about asymmetric KMS keys, see Asymmetric KMS keys in the *Key Management Service Developer Guide*.
 *
 * The `Decrypt` operation also decrypts ciphertext that was encrypted outside of
 * KMS by the public key in an KMS asymmetric KMS key. However, it cannot decrypt symmetric
 * ciphertext produced by other libraries, such as the Amazon Web Services Encryption SDK or Amazon S3 client-side encryption.
 * These libraries return a ciphertext format that is incompatible with KMS.
 *
 * If the ciphertext was encrypted under a symmetric encryption KMS key, the
 * `KeyId` parameter is optional. KMS can get this information from metadata that
 * it adds to the symmetric ciphertext blob. This feature adds durability to your implementation
 * by ensuring that authorized users can decrypt ciphertext decades after it was encrypted, even
 * if they've lost track of the key ID. However, specifying the KMS key is always recommended as
 * a best practice. When you use the `KeyId` parameter to specify a KMS key, KMS
 * only uses the KMS key you specify. If the ciphertext was encrypted under a different KMS key,
 * the `Decrypt` operation fails. This practice ensures that you use the KMS key that
 * you intend.
 *
 * Whenever possible, use key policies to give users permission to call the
 * `Decrypt` operation on a particular KMS key, instead of using IAM policies.
 * Otherwise, you might create an IAM policy that gives the user `Decrypt`
 * permission on all KMS keys. This user could decrypt ciphertext that was encrypted by KMS keys
 * in other accounts if the key policy for the cross-account KMS key permits it. If you must use
 * an IAM policy for `Decrypt` permissions, limit the user to particular KMS keys or
 * particular trusted accounts. For details, see Best practices for IAM
 * policies in the *Key Management Service Developer Guide*.
 *
 * `Decrypt` also supports Amazon Web Services Nitro Enclaves and NitroTPM, which
 * provide attested environments in Amazon EC2. To call `Decrypt` for a Nitro enclave or
 * NitroTPM, use the Amazon Web Services Nitro Enclaves SDK or any Amazon Web Services SDK. Use the `Recipient`
 * parameter to provide the attestation document for the attested environment. Instead of the
 * plaintext data, the response includes the plaintext data encrypted with the public key from
 * the attestation document (`CiphertextForRecipient`). For information about the interaction between KMS and Amazon Web Services Nitro Enclaves or Amazon Web Services NitroTPM, see Cryptographic attestation support in KMS in the *Key Management Service Developer Guide*.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: Yes. To specify a KMS key
 * in a different Amazon Web Services account, use the key ARN or alias
 * ARN. A short key ID is also acceptable
 * when decrypting symmetric ciphertexts, though using a full key ARN is recommended
 * to be more explicit about the intended KMS key.
 *
 * **Required permissions**: kms:Decrypt (key policy)
 *
 * **Related operations:**
 *
 * - Encrypt
 *
 * - GenerateDataKey
 *
 * - GenerateDataKeyPair
 *
 * - ReEncrypt
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const decrypt: API.OperationMethod<
  DecryptRequest & RegionInput,
  DecryptResponse,
  DecryptError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(168, __c21, 0) as any as S.Schema<DecryptRequest>,
  output: __S(169, __c21, 1) as any as S.Schema<DecryptResponse>,
  errors: [
    DependencyTimeoutException,
    DisabledException,
    DryRunOperationException,
    IncorrectKeyException,
    InvalidCiphertextException,
    InvalidGrantTokenException,
    InvalidKeyUsageException,
    KeyUnavailableException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "Decrypt",
  telemetry: TELEMETRY,
  span: "Decrypt",
}));

export type DeleteAliasError =
  | DependencyTimeoutException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Deletes the specified alias.
 *
 * Adding, deleting, or updating an alias can allow or deny permission to the KMS key. For details, see ABAC for KMS in the *Key Management Service Developer Guide*.
 *
 * Because an alias is not a property of a KMS key, you can delete and change the aliases of
 * a KMS key without affecting the KMS key. Also, aliases do not appear in the response from the
 * DescribeKey operation. To get the aliases of all KMS keys, use the ListAliases operation.
 *
 * Each KMS key can have multiple aliases. To change the alias of a KMS key, use DeleteAlias to delete the current alias and CreateAlias to
 * create a new alias. To associate an existing alias with a different KMS key, call UpdateAlias.
 *
 * **Cross-account use**: No. You cannot perform this operation on an alias in a different Amazon Web Services account.
 *
 * **Required permissions**
 *
 * - kms:DeleteAlias on
 * the alias (IAM policy).
 *
 * - kms:DeleteAlias on
 * the KMS key (key policy).
 *
 * For details, see Controlling access to aliases in the
 * *Key Management Service Developer Guide*.
 *
 * **Related operations:**
 *
 * - CreateAlias
 *
 * - ListAliases
 *
 * - UpdateAlias
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const deleteAlias: API.OperationMethod<
  DeleteAliasRequest & RegionInput,
  DeleteAliasResponse,
  DeleteAliasError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(184, __c23, 0) as any as S.Schema<DeleteAliasRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<DeleteAliasResponse>,
  errors: [
    DependencyTimeoutException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAlias",
  telemetry: TELEMETRY,
  span: "DeleteAlias",
}));

export type DeleteCustomKeyStoreError =
  | CustomKeyStoreHasCMKsException
  | CustomKeyStoreInvalidStateException
  | CustomKeyStoreNotFoundException
  | KMSInternalException
  | CommonErrors;
/**
 * Deletes a custom key store. This operation does not affect any backing elements of the
 * custom key store. It does not delete the CloudHSM cluster that is associated with an CloudHSM key
 * store, or affect any users or keys in the cluster. For an external key store, it does not
 * affect the external key store proxy, external key manager, or any external keys.
 *
 * This operation is part of the custom key stores feature in KMS, which
 * combines the convenience and extensive integration of KMS with the isolation and control of a
 * key store that you own and manage.
 *
 * The custom key store that you delete cannot contain any KMS keys. Before deleting the key store,
 * verify that you will never need to use any of the KMS keys in the key store for any
 * cryptographic operations. Then, use ScheduleKeyDeletion to delete the KMS keys from the
 * key store. After the required waiting period expires and all KMS keys are deleted from the
 * custom key store, use DisconnectCustomKeyStore to disconnect the key store
 * from KMS. Then, you can delete the custom key store.
 *
 * For keys in an CloudHSM key store, the `ScheduleKeyDeletion` operation makes a
 * best effort to delete the key material from the associated cluster. However, you might need to
 * manually delete the orphaned key
 * material from the cluster and its backups. KMS never creates, manages, or deletes
 * cryptographic keys in the external key manager associated with an external key store. You must
 * manage them using your external key manager tools.
 *
 * Instead of deleting the custom key store, consider using the DisconnectCustomKeyStore operation to disconnect the custom key store from its
 * backing key store. While the key store is disconnected, you cannot create or use the KMS keys
 * in the key store. But, you do not need to delete KMS keys and you can reconnect a disconnected
 * custom key store at any time.
 *
 * If the operation succeeds, it returns a JSON object with no
 * properties.
 *
 * **Cross-account use**: No. You cannot perform this operation on a custom key store in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:DeleteCustomKeyStore (IAM policy)
 *
 * **Related operations:**
 *
 * - ConnectCustomKeyStore
 *
 * - CreateCustomKeyStore
 *
 * - DescribeCustomKeyStores
 *
 * - DisconnectCustomKeyStore
 *
 * - UpdateCustomKeyStore
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const deleteCustomKeyStore: API.OperationMethod<
  DeleteCustomKeyStoreRequest & RegionInput,
  DeleteCustomKeyStoreResponse,
  DeleteCustomKeyStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c24, 0) as any as S.Schema<DeleteCustomKeyStoreRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<DeleteCustomKeyStoreResponse>,
  errors: [
    CustomKeyStoreHasCMKsException,
    CustomKeyStoreInvalidStateException,
    CustomKeyStoreNotFoundException,
    KMSInternalException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteCustomKeyStore",
  telemetry: TELEMETRY,
  span: "DeleteCustomKeyStore",
}));

export type DeleteImportedKeyMaterialError =
  | DependencyTimeoutException
  | InvalidArnException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | UnsupportedOperationException
  | CommonErrors;
/**
 * Deletes key material that was previously imported. This operation makes the specified KMS
 * key temporarily unusable. To restore the usability of the KMS key, reimport the same key
 * material. For more information about importing key material into KMS, see Importing Key Material
 * in the *Key Management Service Developer Guide*.
 *
 * When the specified KMS key is in the `PendingDeletion` state, this operation
 * does not change the KMS key's state. Otherwise, it changes the KMS key's state to
 * `PendingImport`.
 *
 * **Considerations for multi-Region symmetric encryption keys**
 *
 * - When you delete the key material of a primary Region key that is in
 * `PENDING_ROTATION` or `PENDING_MULTI_REGION_IMPORT_AND_ROTATION`state,
 * you'll also be deleting the key materials for the replica Region keys.
 *
 * - If you delete any key material of a replica Region key, the primary Region key and
 * other replica Region keys remain unchanged.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:DeleteImportedKeyMaterial (key policy)
 *
 * **Related operations:**
 *
 * - GetParametersForImport
 *
 * - ListKeyRotations
 *
 * - ImportKeyMaterial
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const deleteImportedKeyMaterial: API.OperationMethod<
  DeleteImportedKeyMaterialRequest & RegionInput,
  DeleteImportedKeyMaterialResponse,
  DeleteImportedKeyMaterialError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(200, __c25, 0) as any as S.Schema<DeleteImportedKeyMaterialRequest>,
  output: __S(208, __c26, 0) as any as S.Schema<DeleteImportedKeyMaterialResponse>,
  errors: [
    DependencyTimeoutException,
    InvalidArnException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
    UnsupportedOperationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteImportedKeyMaterial",
  telemetry: TELEMETRY,
  span: "DeleteImportedKeyMaterial",
}));

export type DeriveSharedSecretError =
  | DependencyTimeoutException
  | DisabledException
  | DryRunOperationException
  | InvalidGrantTokenException
  | InvalidKeyUsageException
  | KeyUnavailableException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Derives a shared secret using a key agreement algorithm.
 *
 * You must use an asymmetric NIST-standard elliptic curve (ECC) or SM2 (China Regions
 * only) KMS key pair with a `KeyUsage` value of `KEY_AGREEMENT` to call
 * DeriveSharedSecret.
 *
 * DeriveSharedSecret uses the Elliptic Curve Cryptography Cofactor Diffie-Hellman Primitive (ECDH) to establish a
 * key agreement between two peers by deriving a shared secret from their elliptic curve
 * public-private key pairs. You can use the raw shared secret that DeriveSharedSecret returns to
 * derive a symmetric key that can encrypt and decrypt data that is sent between the two peers,
 * or that can generate and verify HMACs. KMS recommends that you follow NIST
 * recommendations for key derivation when using the raw shared secret to derive a
 * symmetric key.
 *
 * The following workflow demonstrates how to establish key agreement over an insecure
 * communication channel using DeriveSharedSecret.
 *
 * - **Alice** calls CreateKey to create an
 * asymmetric KMS key pair with a `KeyUsage` value of
 * `KEY_AGREEMENT`.
 *
 * The asymmetric KMS key must use a NIST-standard elliptic curve (ECC) or SM2 (China
 * Regions only) key spec.
 *
 * - **Bob** creates an elliptic curve key pair.
 *
 * Bob can call CreateKey to create an asymmetric KMS key pair or
 * generate a key pair outside of KMS. Bob's key pair must use the same NIST-standard
 * elliptic curve (ECC) or SM2 (China Regions ony) curve as Alice.
 *
 * - Alice and Bob **exchange their public keys** through an
 * insecure communication channel (like the internet).
 *
 * Use GetPublicKey to download the public key of your asymmetric KMS
 * key pair.
 *
 * KMS strongly recommends verifying that the public key you receive came from the
 * expected party before using it to derive a shared secret.
 *
 * - **Alice** calls DeriveSharedSecret.
 *
 * KMS uses the private key from the KMS key pair generated in **Step 1**, Bob's public key, and the Elliptic Curve Cryptography Cofactor
 * Diffie-Hellman Primitive to derive the shared secret. The private key in your KMS key pair
 * never leaves KMS unencrypted. DeriveSharedSecret returns the raw shared secret.
 *
 * - **Bob** uses the Elliptic Curve Cryptography Cofactor
 * Diffie-Hellman Primitive to calculate the same raw secret using his private key and
 * Alice's public key.
 *
 * To derive a shared secret you must provide a key agreement algorithm, the private key of
 * the caller's asymmetric NIST-standard elliptic curve or SM2 (China Regions only) KMS key
 * pair, and the public key from your peer's NIST-standard elliptic curve or SM2 (China
 * Regions only) key pair. The public key can be from another asymmetric KMS key pair or from a
 * key pair generated outside of KMS, but both key pairs must be on the same elliptic
 * curve.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: Yes. To perform this operation with a KMS key in a different Amazon Web Services account, specify
 * the key ARN or alias ARN in the value of the `KeyId` parameter.
 *
 * **Required permissions**: kms:DeriveSharedSecret (key policy)
 *
 * **Related operations:**
 *
 * - CreateKey
 *
 * - GetPublicKey
 *
 * - DescribeKey
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const deriveSharedSecret: API.OperationMethod<
  DeriveSharedSecretRequest & RegionInput,
  DeriveSharedSecretResponse,
  DeriveSharedSecretError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(216, __c27, 0) as any as S.Schema<DeriveSharedSecretRequest>,
  output: __S(217, __c27, 1) as any as S.Schema<DeriveSharedSecretResponse>,
  errors: [
    DependencyTimeoutException,
    DisabledException,
    DryRunOperationException,
    InvalidGrantTokenException,
    InvalidKeyUsageException,
    KeyUnavailableException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeriveSharedSecret",
  telemetry: TELEMETRY,
  span: "DeriveSharedSecret",
}));

export type DescribeCustomKeyStoresError =
  | CustomKeyStoreNotFoundException
  | InvalidMarkerException
  | KMSInternalException
  | CommonErrors;
/**
 * Gets information about custom key stores in the account and Region.
 *
 * This operation is part of the custom key stores feature in KMS, which
 * combines the convenience and extensive integration of KMS with the isolation and control of a
 * key store that you own and manage.
 *
 * By default, this operation returns information about all custom key stores in the account
 * and Region. To get only information about a particular custom key store, use either the
 * `CustomKeyStoreName` or `CustomKeyStoreId` parameter (but not
 * both).
 *
 * To determine whether the custom key store is connected to its CloudHSM cluster or external
 * key store proxy, use the `ConnectionState` element in the response. If an attempt
 * to connect the custom key store failed, the `ConnectionState` value is
 * `FAILED` and the `ConnectionErrorCode` element in the response
 * indicates the cause of the failure. For help interpreting the
 * `ConnectionErrorCode`, see CustomKeyStoresListEntry.
 *
 * Custom key stores have a `DISCONNECTED` connection state if the key store has
 * never been connected or you used the DisconnectCustomKeyStore operation to
 * disconnect it. Otherwise, the connection state is CONNECTED. If your custom key store
 * connection state is `CONNECTED` but you are having trouble using it, verify that
 * the backing store is active and available. For an CloudHSM key store, verify that the associated
 * CloudHSM cluster is active and contains the minimum number of HSMs required for the operation, if
 * any. For an external key store, verify that the external key store proxy and its associated
 * external key manager are reachable and enabled.
 *
 * For help repairing your CloudHSM key store, see the Troubleshooting CloudHSM key stores. For help
 * repairing your external key store, see the Troubleshooting external key stores.
 * Both topics are in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a custom key store in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:DescribeCustomKeyStores (IAM policy)
 *
 * **Related operations:**
 *
 * - ConnectCustomKeyStore
 *
 * - CreateCustomKeyStore
 *
 * - DeleteCustomKeyStore
 *
 * - DisconnectCustomKeyStore
 *
 * - UpdateCustomKeyStore
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const describeCustomKeyStores: API.PaginatedOperationMethod<
  DescribeCustomKeyStoresRequest & RegionInput,
  DescribeCustomKeyStoresResponse,
  DescribeCustomKeyStoresError,
  Credentials | HttpClient.HttpClient,
  CustomKeyStoresListEntry
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(224, __c28, 0) as any as S.Schema<DescribeCustomKeyStoresRequest>,
  output: __S(228, __c28, 4) as any as S.Schema<DescribeCustomKeyStoresResponse>,
  errors: [CustomKeyStoreNotFoundException, InvalidMarkerException, KMSInternalException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeCustomKeyStores",
  pagination: {
    inputToken: "Marker",
    outputToken: "NextMarker",
    items: "CustomKeyStores",
    pageSize: "Limit",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeCustomKeyStores",
})) as any;

export type DescribeKeyError =
  | DependencyTimeoutException
  | InvalidArnException
  | KMSInternalException
  | NotFoundException
  | CommonErrors;
/**
 * Provides detailed information about a KMS key. You can run `DescribeKey` on a
 * customer
 * managed key or an Amazon Web Services managed key.
 *
 * This detailed information includes the key ARN, creation date (and deletion date, if
 * applicable), the key state, and the origin and expiration date (if any) of the key material.
 * It includes fields, like `KeySpec`, that help you distinguish different types of
 * KMS keys. It also displays the key usage (encryption, signing, or generating and verifying
 * MACs) and the algorithms that the KMS key supports.
 *
 * For multi-Region keys, `DescribeKey` displays the primary key and all
 * related replica keys. For KMS keys in CloudHSM key stores, it includes information
 * about the key store, such as the key store ID and the CloudHSM cluster ID. For KMS keys in external key stores,
 * it includes the custom key store ID and the ID of the external key.
 *
 * `DescribeKey` does not return the following information:
 *
 * - Aliases associated with the KMS key. To get this information, use ListAliases.
 *
 * - Whether automatic key rotation is enabled on the KMS key. To get this information, use
 * GetKeyRotationStatus. Also, some key states prevent a KMS key from
 * being automatically rotated. For details, see How key rotation
 * works in the *Key Management Service Developer Guide*.
 *
 * - Tags on the KMS key. To get this information, use ListResourceTags.
 *
 * - Key policies and grants on the KMS key. To get this information, use GetKeyPolicy and ListGrants.
 *
 * In general, `DescribeKey` is a non-mutating operation. It returns data about
 * KMS keys, but doesn't change them. However, Amazon Web Services services use `DescribeKey` to
 * create Amazon Web Services
 * managed keys from a *predefined Amazon Web Services alias* with no key
 * ID.
 *
 * **Cross-account use**: Yes. To perform this operation with a KMS key in a different Amazon Web Services account, specify
 * the key ARN or alias ARN in the value of the `KeyId` parameter.
 *
 * **Required permissions**: kms:DescribeKey (key policy)
 *
 * **Related operations:**
 *
 * - GetKeyPolicy
 *
 * - GetKeyRotationStatus
 *
 * - ListAliases
 *
 * - ListGrants
 *
 * - ListKeys
 *
 * - ListResourceTags
 *
 * - ListRetirableGrants
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const describeKey: API.OperationMethod<
  DescribeKeyRequest & RegionInput,
  DescribeKeyResponse,
  DescribeKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(232, __c29, 0) as any as S.Schema<DescribeKeyRequest>,
  output: __S(136, __c17, 0) as any as S.Schema<DescribeKeyResponse>,
  errors: [
    DependencyTimeoutException,
    InvalidArnException,
    KMSInternalException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeKey",
  telemetry: TELEMETRY,
  span: "DescribeKey",
}));

export type DisableKeyError =
  | DependencyTimeoutException
  | InvalidArnException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Sets the state of a KMS key to disabled. This change temporarily prevents use of the KMS
 * key for cryptographic operations.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For more
 * information about how key state affects the use of a KMS key, see Key states of KMS keys in the
 *
 * *Key Management Service Developer Guide*
 * .
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:DisableKey (key policy)
 *
 * **Related operations**: EnableKey
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const disableKey: API.OperationMethod<
  DisableKeyRequest & RegionInput,
  DisableKeyResponse,
  DisableKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(240, __c30, 0) as any as S.Schema<DisableKeyRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<DisableKeyResponse>,
  errors: [
    DependencyTimeoutException,
    InvalidArnException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisableKey",
  telemetry: TELEMETRY,
  span: "DisableKey",
}));

export type DisableKeyRotationError =
  | DependencyTimeoutException
  | DisabledException
  | InvalidArnException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | UnsupportedOperationException
  | CommonErrors;
/**
 * Disables automatic rotation of the key material of the specified symmetric encryption KMS
 * key.
 *
 * Automatic key rotation is supported only on symmetric encryption KMS keys.
 * You cannot enable automatic rotation of asymmetric KMS keys, HMAC KMS keys, KMS keys with imported key material, or KMS keys in a custom key store. To enable or disable automatic rotation of a set of related multi-Region keys, set the property on the primary key.
 *
 * You can enable (EnableKeyRotation) and disable automatic rotation of the
 * key material in customer managed KMS keys. Key material rotation of Amazon Web Services managed KMS keys is not
 * configurable. KMS always rotates the key material for every year. Rotation of Amazon Web Services owned KMS
 * keys varies.
 *
 * In May 2022, KMS changed the rotation schedule for Amazon Web Services managed keys from every three
 * years to every year. For details, see EnableKeyRotation.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:DisableKeyRotation (key policy)
 *
 * **Related operations:**
 *
 * - EnableKeyRotation
 *
 * - GetKeyRotationStatus
 *
 * - ListKeyRotations
 *
 * - RotateKeyOnDemand
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const disableKeyRotation: API.OperationMethod<
  DisableKeyRotationRequest & RegionInput,
  DisableKeyRotationResponse,
  DisableKeyRotationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(248, __c31, 0) as any as S.Schema<DisableKeyRotationRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<DisableKeyRotationResponse>,
  errors: [
    DependencyTimeoutException,
    DisabledException,
    InvalidArnException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
    UnsupportedOperationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisableKeyRotation",
  telemetry: TELEMETRY,
  span: "DisableKeyRotation",
}));

export type DisconnectCustomKeyStoreError =
  | CustomKeyStoreInvalidStateException
  | CustomKeyStoreNotFoundException
  | KMSInternalException
  | CommonErrors;
/**
 * Disconnects the custom key store from its backing key store. This operation disconnects an
 * CloudHSM key store from its associated CloudHSM cluster or disconnects an external key store from
 * the external key store proxy that communicates with your external key manager.
 *
 * This operation is part of the custom key stores feature in KMS, which
 * combines the convenience and extensive integration of KMS with the isolation and control of a
 * key store that you own and manage.
 *
 * While a custom key store is disconnected, you can manage the custom key store and its KMS
 * keys, but you cannot create or use its KMS keys. You can reconnect the custom key store at any
 * time.
 *
 * While a custom key store is disconnected, all attempts to create KMS keys in the custom key store or to use existing KMS keys in cryptographic operations will
 * fail. This action can prevent users from storing and accessing sensitive data.
 *
 * When you disconnect a custom key store, its `ConnectionState` changes to
 * `Disconnected`. To find the connection state of a custom key store, use the DescribeCustomKeyStores operation. To reconnect a custom key store, use the
 * ConnectCustomKeyStore operation.
 *
 * If the operation succeeds, it returns a JSON object with no
 * properties.
 *
 * **Cross-account use**: No. You cannot perform this operation on a custom key store in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:DisconnectCustomKeyStore (IAM policy)
 *
 * **Related operations:**
 *
 * - ConnectCustomKeyStore
 *
 * - CreateCustomKeyStore
 *
 * - DeleteCustomKeyStore
 *
 * - DescribeCustomKeyStores
 *
 * - UpdateCustomKeyStore
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const disconnectCustomKeyStore: API.OperationMethod<
  DisconnectCustomKeyStoreRequest & RegionInput,
  DisconnectCustomKeyStoreResponse,
  DisconnectCustomKeyStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(256, __c32, 0) as any as S.Schema<DisconnectCustomKeyStoreRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<DisconnectCustomKeyStoreResponse>,
  errors: [
    CustomKeyStoreInvalidStateException,
    CustomKeyStoreNotFoundException,
    KMSInternalException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisconnectCustomKeyStore",
  telemetry: TELEMETRY,
  span: "DisconnectCustomKeyStore",
}));

export type EnableKeyError =
  | DependencyTimeoutException
  | InvalidArnException
  | KMSInternalException
  | KMSInvalidStateException
  | LimitExceededException
  | NotFoundException
  | CommonErrors;
/**
 * Sets the key state of a KMS key to enabled. This allows you to use the KMS key for
 * cryptographic operations.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:EnableKey (key policy)
 *
 * **Related operations**: DisableKey
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const enableKey: API.OperationMethod<
  EnableKeyRequest & RegionInput,
  EnableKeyResponse,
  EnableKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(264, __c33, 0) as any as S.Schema<EnableKeyRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<EnableKeyResponse>,
  errors: [
    DependencyTimeoutException,
    InvalidArnException,
    KMSInternalException,
    KMSInvalidStateException,
    LimitExceededException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "EnableKey",
  telemetry: TELEMETRY,
  span: "EnableKey",
}));

export type EnableKeyRotationError =
  | DependencyTimeoutException
  | DisabledException
  | InvalidArnException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | UnsupportedOperationException
  | CommonErrors;
/**
 * Enables automatic rotation of the key material of the specified symmetric encryption KMS
 * key.
 *
 * By default, when you enable automatic rotation of a customer managed KMS key, KMS
 * rotates the key material of the KMS key one year (approximately 365 days) from the enable date
 * and every year thereafter. You can use the optional `RotationPeriodInDays`
 * parameter to specify a custom rotation period when you enable key rotation, or you can use
 * `RotationPeriodInDays` to modify the rotation period of a key that you previously
 * enabled automatic key rotation on.
 *
 * You can monitor rotation of the key material for your KMS keys in CloudTrail and Amazon CloudWatch. To disable rotation of the key material in a customer managed KMS key, use
 * the DisableKeyRotation operation. You can use the GetKeyRotationStatus operation to identify any in progress rotations. You can
 * use the ListKeyRotations operation to view the details of completed
 * rotations.
 *
 * Automatic key rotation is supported only on symmetric encryption KMS keys. You cannot enable automatic rotation of asymmetric KMS keys, HMAC KMS keys, KMS keys with imported key material, or KMS keys in a custom key store. To enable or disable automatic rotation of a set of related multi-Region keys, set the property on the primary key.
 *
 * You cannot enable or disable automatic rotation of Amazon Web Services managed KMS keys. KMS
 * always rotates the key material of Amazon Web Services managed keys every year. Rotation of Amazon Web Services owned KMS
 * keys is managed by the Amazon Web Services service that owns the key.
 *
 * In May 2022, KMS changed the rotation schedule for Amazon Web Services managed keys from every three
 * years (approximately 1,095 days) to every year (approximately 365 days).
 *
 * New Amazon Web Services managed keys are automatically rotated one year after they are created, and
 * approximately every year thereafter.
 *
 * Existing Amazon Web Services managed keys are automatically rotated one year after their most recent
 * rotation, and every year thereafter.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:EnableKeyRotation (key policy)
 *
 * **Related operations:**
 *
 * - DisableKeyRotation
 *
 * - GetKeyRotationStatus
 *
 * - ListKeyRotations
 *
 * - RotateKeyOnDemand
 *
 * You can perform on-demand (RotateKeyOnDemand) rotation of the key
 * material in customer managed KMS keys, regardless of whether or not automatic key
 * rotation is enabled.
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const enableKeyRotation: API.OperationMethod<
  EnableKeyRotationRequest & RegionInput,
  EnableKeyRotationResponse,
  EnableKeyRotationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(272, __c34, 0) as any as S.Schema<EnableKeyRotationRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<EnableKeyRotationResponse>,
  errors: [
    DependencyTimeoutException,
    DisabledException,
    InvalidArnException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
    UnsupportedOperationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "EnableKeyRotation",
  telemetry: TELEMETRY,
  span: "EnableKeyRotation",
}));

export type EncapsulateError =
  | DependencyTimeoutException
  | DisabledException
  | DryRunOperationException
  | InvalidGrantTokenException
  | InvalidKeyUsageException
  | KeyUnavailableException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Generates a shared secret and its encapsulated (ciphertext) form using the public key of
 * an ML-KEM KMS key pair. Module-Lattice-Based Key-Encapsulation Mechanism (ML-KEM), specified in FIPS 203 on the NIST website, is a
 * post-quantum algorithm for establishing a shared secret between two parties.
 *
 * For an example of how two parties establish a shared secret over an insecure channel using
 * ML-KEM, see ML-KEM keys in
 * KMS in the *Key Management Service Developer Guide*.
 *
 * The Encapsulate operation is not available in China Regions.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: Yes. To perform this operation with a KMS key in a different Amazon Web Services account, specify
 * the key ARN or alias ARN in the value of the `KeyId` parameter.
 *
 * **Required permissions**: kms:Encapsulate (key policy)
 *
 * **Related operations:**
 *
 * - Decapsulate
 *
 * - DeriveSharedSecret
 *
 * - CreateKey
 *
 * - GetPublicKey
 *
 * - DescribeKey
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const encapsulate: API.OperationMethod<
  EncapsulateRequest & RegionInput,
  EncapsulateResponse,
  EncapsulateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(280, __c35, 0) as any as S.Schema<EncapsulateRequest>,
  output: __S(281, __c35, 1) as any as S.Schema<EncapsulateResponse>,
  errors: [
    DependencyTimeoutException,
    DisabledException,
    DryRunOperationException,
    InvalidGrantTokenException,
    InvalidKeyUsageException,
    KeyUnavailableException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "Encapsulate",
  telemetry: TELEMETRY,
  span: "Encapsulate",
}));

export type EncryptError =
  | DependencyTimeoutException
  | DisabledException
  | DryRunOperationException
  | InvalidGrantTokenException
  | InvalidKeyUsageException
  | KeyUnavailableException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Encrypts plaintext of up to 4,096 bytes using a KMS key. You can use a symmetric or
 * asymmetric KMS key with a `KeyUsage` of `ENCRYPT_DECRYPT`.
 *
 * You can use this operation to encrypt small amounts of arbitrary data, such as a personal
 * identifier or database password, or other sensitive information. You don't need to use the
 * `Encrypt` operation to encrypt a data key. The GenerateDataKey
 * and GenerateDataKeyPair operations return a plaintext data key and an
 * encrypted copy of that data key.
 *
 * If you use a symmetric encryption KMS key, you can use an encryption context to add
 * additional security to your encryption operation. If you specify an
 * `EncryptionContext` when encrypting data, you must specify the same encryption
 * context (a case-sensitive exact match) when decrypting the data. Otherwise, the request to
 * decrypt fails with an `InvalidCiphertextException`. For more information, see
 * Encryption
 * Context in the *Key Management Service Developer Guide*.
 *
 * If you specify an asymmetric KMS key, you must also specify the encryption algorithm. The
 * algorithm must be compatible with the KMS key spec.
 *
 * When you use an asymmetric KMS key to encrypt or reencrypt data, be sure to record the KMS key and encryption algorithm that you choose. You will be required to provide the same KMS key and encryption algorithm when you decrypt the data. If the KMS key and algorithm do not match the values used to encrypt the data, the decrypt operation fails.
 *
 * You are not required to supply the key ID and encryption algorithm when you decrypt with symmetric encryption KMS keys because KMS stores this information in the ciphertext blob. KMS cannot store metadata in ciphertext generated with asymmetric keys. The standard format for asymmetric key ciphertext does not include configurable fields.
 *
 * The maximum size of the data that you can encrypt varies with the type of KMS key and the
 * encryption algorithm that you choose.
 *
 * - Symmetric encryption KMS keys
 *
 * - `SYMMETRIC_DEFAULT`: 4096 bytes
 *
 * - `RSA_2048`
 *
 * - `RSAES_OAEP_SHA_1`: 214 bytes
 *
 * - `RSAES_OAEP_SHA_256`: 190 bytes
 *
 * - `RSA_3072`
 *
 * - `RSAES_OAEP_SHA_1`: 342 bytes
 *
 * - `RSAES_OAEP_SHA_256`: 318 bytes
 *
 * - `RSA_4096`
 *
 * - `RSAES_OAEP_SHA_1`: 470 bytes
 *
 * - `RSAES_OAEP_SHA_256`: 446 bytes
 *
 * - `SM2PKE`: 1024 bytes (China Regions only)
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: Yes. To perform this operation with a KMS key in a different Amazon Web Services account, specify
 * the key ARN or alias ARN in the value of the `KeyId` parameter.
 *
 * **Required permissions**: kms:Encrypt (key policy)
 *
 * **Related operations:**
 *
 * - Decrypt
 *
 * - GenerateDataKey
 *
 * - GenerateDataKeyPair
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const encrypt: API.OperationMethod<
  EncryptRequest & RegionInput,
  EncryptResponse,
  EncryptError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(288, __c36, 0) as any as S.Schema<EncryptRequest>,
  output: __S(289, __c36, 1) as any as S.Schema<EncryptResponse>,
  errors: [
    DependencyTimeoutException,
    DisabledException,
    DryRunOperationException,
    InvalidGrantTokenException,
    InvalidKeyUsageException,
    KeyUnavailableException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "Encrypt",
  telemetry: TELEMETRY,
  span: "Encrypt",
}));

export type GenerateDataKeyError =
  | DependencyTimeoutException
  | DisabledException
  | DryRunOperationException
  | InvalidGrantTokenException
  | InvalidKeyUsageException
  | KeyUnavailableException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Returns a unique symmetric data key for use outside of KMS. This operation returns a
 * plaintext copy of the data key and a copy that is encrypted under a symmetric encryption KMS
 * key that you specify. The bytes in the plaintext key are random; they are not related to the
 * caller or the KMS key. You can use the plaintext key to encrypt your data outside of KMS and
 * store the encrypted data key with the encrypted data.
 *
 * To generate a data key, specify the symmetric encryption KMS key that will be used to
 * encrypt the data key. You cannot use an asymmetric KMS key to encrypt data keys. To get the
 * type of your KMS key, use the DescribeKey operation.
 *
 * You must also specify the length of the data key. Use either the `KeySpec` or
 * `NumberOfBytes` parameters (but not both). For 128-bit and 256-bit data keys, use
 * the `KeySpec` parameter.
 *
 * To generate a 128-bit SM4 data key (China Regions only), specify a `KeySpec`
 * value of `AES_128` or a `NumberOfBytes` value of `16`. The
 * symmetric encryption key used in China Regions to encrypt your data key is an SM4 encryption
 * key.
 *
 * To get only an encrypted copy of the data key, use GenerateDataKeyWithoutPlaintext. To generate an asymmetric data key pair, use
 * the GenerateDataKeyPair or GenerateDataKeyPairWithoutPlaintext operation. To get a cryptographically secure
 * random byte string, use GenerateRandom.
 *
 * You can use an optional encryption context to add additional security to the encryption
 * operation. If you specify an `EncryptionContext`, you must specify the same
 * encryption context (a case-sensitive exact match) when decrypting the encrypted data key.
 * Otherwise, the request to decrypt fails with an `InvalidCiphertextException`. For more information, see Encryption Context in the
 * *Key Management Service Developer Guide*.
 *
 * `GenerateDataKey` also supports Amazon Web Services Nitro Enclaves, which provide an
 * isolated compute environment in Amazon EC2. To call `GenerateDataKey` for an Amazon Web Services Nitro
 * enclave or NitroTPM, use the Amazon Web Services Nitro Enclaves SDK or any Amazon Web Services SDK. Use the
 * `Recipient` parameter to provide the attestation document for the attested
 * environment. `GenerateDataKey` returns a copy of the data key encrypted under the
 * specified KMS key, as usual. But instead of a plaintext copy of the data key, the response
 * includes a copy of the data key encrypted under the public key from the attestation document
 * (`CiphertextForRecipient`). For information about the interaction between KMS and Amazon Web Services Nitro Enclaves or Amazon Web Services NitroTPM, see Cryptographic attestation support in KMS in the *Key Management Service Developer Guide*.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **How to use your data key**
 *
 * We recommend that you use the following pattern to encrypt data locally in your
 * application. You can write your own code or use a client-side encryption library, such as the
 * Amazon Web Services Encryption SDK, the
 * Amazon DynamoDB Encryption Client,
 * or Amazon S3
 * client-side encryption to do these tasks for you.
 *
 * To encrypt data outside of KMS:
 *
 * - Use the `GenerateDataKey` operation to get a data key.
 *
 * - Use the plaintext data key (in the `Plaintext` field of the response) to
 * encrypt your data outside of KMS. Then erase the plaintext data key from memory.
 *
 * - Store the encrypted data key (in the `CiphertextBlob` field of the
 * response) with the encrypted data.
 *
 * To decrypt data outside of KMS:
 *
 * - Use the Decrypt operation to decrypt the encrypted data key. The
 * operation returns a plaintext copy of the data key.
 *
 * - Use the plaintext data key to decrypt data outside of KMS, then erase the plaintext
 * data key from memory.
 *
 * **Cross-account use**: Yes. To perform this operation with a KMS key in a different Amazon Web Services account, specify
 * the key ARN or alias ARN in the value of the `KeyId` parameter.
 *
 * **Required permissions**: kms:GenerateDataKey (key policy)
 *
 * **Related operations:**
 *
 * - Decrypt
 *
 * - Encrypt
 *
 * - GenerateDataKeyPair
 *
 * - GenerateDataKeyPairWithoutPlaintext
 *
 * - GenerateDataKeyWithoutPlaintext
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const generateDataKey: API.OperationMethod<
  GenerateDataKeyRequest & RegionInput,
  GenerateDataKeyResponse,
  GenerateDataKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(296, __c37, 0) as any as S.Schema<GenerateDataKeyRequest>,
  output: __S(297, __c37, 1) as any as S.Schema<GenerateDataKeyResponse>,
  errors: [
    DependencyTimeoutException,
    DisabledException,
    DryRunOperationException,
    InvalidGrantTokenException,
    InvalidKeyUsageException,
    KeyUnavailableException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GenerateDataKey",
  telemetry: TELEMETRY,
  span: "GenerateDataKey",
}));

export type GenerateDataKeyPairError =
  | DependencyTimeoutException
  | DisabledException
  | DryRunOperationException
  | InvalidGrantTokenException
  | InvalidKeyUsageException
  | KeyUnavailableException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | UnsupportedOperationException
  | CommonErrors;
/**
 * Returns a unique asymmetric data key pair for use outside of KMS. This operation returns
 * a plaintext public key, a plaintext private key, and a copy of the private key that is
 * encrypted under the symmetric encryption KMS key you specify. You can use the data key pair to
 * perform asymmetric cryptography and implement digital signatures outside of KMS. The bytes
 * in the keys are random; they are not related to the caller or to the KMS key that is used to
 * encrypt the private key.
 *
 * You can use the public key that `GenerateDataKeyPair` returns to encrypt data
 * or verify a signature outside of KMS. Then, store the encrypted private key with the data.
 * When you are ready to decrypt data or sign a message, you can use the Decrypt operation to decrypt the encrypted private key.
 *
 * To generate a data key pair, you must specify a symmetric encryption KMS key to encrypt
 * the private key in a data key pair. You cannot use an asymmetric KMS key or a KMS key in a
 * custom key store. To get the type and origin of your KMS key, use the DescribeKey operation.
 *
 * Use the `KeyPairSpec` parameter to choose an RSA, ECC, ML-KEM, or ML-DSA data
 * key pair. In the China Regions, you can also choose an SM2 data key pair. Use ECC key pairs
 * for either ECDSA signing or ECDH key agreement, but not both.
 * Use RSA key pairs for either encryption or signing, but not both. Use SM2 key pairs for
 * encryption, signing, or ECDH key agreement, but only one of these purposes. However, KMS
 * cannot enforce any restrictions on the use of data key pairs outside of KMS.
 *
 * If you are using the data key pair to encrypt data, or for any operation where you don't
 * immediately need a private key, consider using the GenerateDataKeyPairWithoutPlaintext operation.
 * `GenerateDataKeyPairWithoutPlaintext` returns a plaintext public key and an
 * encrypted private key, but omits the plaintext private key that you need only to decrypt
 * ciphertext or sign a message. Later, when you need to decrypt the data or sign a message, use
 * the Decrypt operation to decrypt the encrypted private key in the data key
 * pair.
 *
 * `GenerateDataKeyPair` returns a unique data key pair for each request. The
 * bytes in the keys are random; they are not related to the caller or the KMS key that is used
 * to encrypt the private key. The public key is a DER-encoded X.509 SubjectPublicKeyInfo, as
 * specified in RFC 5280. The private
 * key is a DER-encoded PKCS8 PrivateKeyInfo, as specified in RFC 5958.
 *
 * For ML-KEM and ML-DSA data key pairs, the DER-encoded PKCS8 PrivateKeyInfo contains the
 * private key in seed format. The private key length is the same for all key pair specs within
 * each family.
 *
 * `GenerateDataKeyPair` also supports Amazon Web Services Nitro Enclaves, which provide an
 * isolated compute environment in Amazon EC2. To call `GenerateDataKeyPair` for an Amazon Web Services
 * Nitro enclave or NitroTPM, use the Amazon Web Services Nitro Enclaves SDK or any Amazon Web Services SDK. Use the
 * `Recipient` parameter to provide the attestation document for the attested
 * environment. `GenerateDataKeyPair` returns the public data key and a copy of the
 * private data key encrypted under the specified KMS key, as usual. But instead of a plaintext
 * copy of the private data key (`PrivateKeyPlaintext`), the response includes a copy
 * of the private data key encrypted under the public key from the attestation document
 * (`CiphertextForRecipient`). For information about the interaction between KMS and Amazon Web Services Nitro Enclaves or Amazon Web Services NitroTPM, see Cryptographic attestation support in KMS in the *Key Management Service Developer Guide*.
 *
 * You can use an optional encryption context to add additional security to the encryption
 * operation. If you specify an `EncryptionContext`, you must specify the same
 * encryption context (a case-sensitive exact match) when decrypting the encrypted data key.
 * Otherwise, the request to decrypt fails with an `InvalidCiphertextException`. For more information, see Encryption Context in the
 * *Key Management Service Developer Guide*.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: Yes. To perform this operation with a KMS key in a different Amazon Web Services account, specify
 * the key ARN or alias ARN in the value of the `KeyId` parameter.
 *
 * **Required permissions**: kms:GenerateDataKeyPair (key policy)
 *
 * **Related operations:**
 *
 * - Decrypt
 *
 * - Encrypt
 *
 * - GenerateDataKey
 *
 * - GenerateDataKeyPairWithoutPlaintext
 *
 * - GenerateDataKeyWithoutPlaintext
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const generateDataKeyPair: API.OperationMethod<
  GenerateDataKeyPairRequest & RegionInput,
  GenerateDataKeyPairResponse,
  GenerateDataKeyPairError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(304, __c38, 0) as any as S.Schema<GenerateDataKeyPairRequest>,
  output: __S(305, __c38, 1) as any as S.Schema<GenerateDataKeyPairResponse>,
  errors: [
    DependencyTimeoutException,
    DisabledException,
    DryRunOperationException,
    InvalidGrantTokenException,
    InvalidKeyUsageException,
    KeyUnavailableException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
    UnsupportedOperationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GenerateDataKeyPair",
  telemetry: TELEMETRY,
  span: "GenerateDataKeyPair",
}));

export type GenerateDataKeyPairWithoutPlaintextError =
  | DependencyTimeoutException
  | DisabledException
  | DryRunOperationException
  | InvalidGrantTokenException
  | InvalidKeyUsageException
  | KeyUnavailableException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | UnsupportedOperationException
  | CommonErrors;
/**
 * Returns a unique asymmetric data key pair for use outside of KMS. This operation returns
 * a plaintext public key and a copy of the private key that is encrypted under the symmetric
 * encryption KMS key you specify. Unlike GenerateDataKeyPair, this operation
 * does not return a plaintext private key. The bytes in the keys are random; they are not
 * related to the caller or to the KMS key that is used to encrypt the private key.
 *
 * You can use the public key that `GenerateDataKeyPairWithoutPlaintext` returns
 * to encrypt data or verify a signature outside of KMS. Then, store the encrypted private key
 * with the data. When you are ready to decrypt data or sign a message, you can use the Decrypt operation to decrypt the encrypted private key.
 *
 * To generate a data key pair, you must specify a symmetric encryption KMS key to encrypt
 * the private key in a data key pair. You cannot use an asymmetric KMS key or a KMS key in a
 * custom key store. To get the type and origin of your KMS key, use the DescribeKey operation.
 *
 * Use the `KeyPairSpec` parameter to choose an RSA, ECC, ML-KEM, or ML-DSA data
 * key pair. In the China Regions, you can also choose an SM2 data key pair. Use ECC key pairs
 * for either ECDSA signing or ECDH key agreement, but not both.
 * Use RSA key pairs for either encryption or signing, but not both. Use SM2 key pairs for
 * encryption, signing, or ECDH key agreement, but only one of these purposes. However, KMS
 * cannot enforce any restrictions on the use of data key pairs outside of KMS.
 *
 * `GenerateDataKeyPairWithoutPlaintext` returns a unique data key pair for each
 * request. The bytes in the key are not related to the caller or KMS key that is used to encrypt
 * the private key. The public key is a DER-encoded X.509 SubjectPublicKeyInfo, as specified in
 * RFC 5280.
 *
 * For ML-KEM and ML-DSA data key pairs, the DER-encoded PKCS8 PrivateKeyInfo contains the
 * private key in seed format. The private key length is the same for all key pair specs within
 * each family.
 *
 * You can use an optional encryption context to add additional security to the encryption
 * operation. If you specify an `EncryptionContext`, you must specify the same
 * encryption context (a case-sensitive exact match) when decrypting the encrypted data key.
 * Otherwise, the request to decrypt fails with an `InvalidCiphertextException`. For more information, see Encryption Context in the
 * *Key Management Service Developer Guide*.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: Yes. To perform this operation with a KMS key in a different Amazon Web Services account, specify
 * the key ARN or alias ARN in the value of the `KeyId` parameter.
 *
 * **Required permissions**: kms:GenerateDataKeyPairWithoutPlaintext (key
 * policy)
 *
 * **Related operations:**
 *
 * - Decrypt
 *
 * - Encrypt
 *
 * - GenerateDataKey
 *
 * - GenerateDataKeyPair
 *
 * - GenerateDataKeyWithoutPlaintext
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const generateDataKeyPairWithoutPlaintext: API.OperationMethod<
  GenerateDataKeyPairWithoutPlaintextRequest & RegionInput,
  GenerateDataKeyPairWithoutPlaintextResponse,
  GenerateDataKeyPairWithoutPlaintextError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(312, __c39, 0) as any as S.Schema<GenerateDataKeyPairWithoutPlaintextRequest>,
  output: __S(313, __c39, 1) as any as S.Schema<GenerateDataKeyPairWithoutPlaintextResponse>,
  errors: [
    DependencyTimeoutException,
    DisabledException,
    DryRunOperationException,
    InvalidGrantTokenException,
    InvalidKeyUsageException,
    KeyUnavailableException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
    UnsupportedOperationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GenerateDataKeyPairWithoutPlaintext",
  telemetry: TELEMETRY,
  span: "GenerateDataKeyPairWithoutPlaintext",
}));

export type GenerateDataKeyWithoutPlaintextError =
  | DependencyTimeoutException
  | DisabledException
  | DryRunOperationException
  | InvalidGrantTokenException
  | InvalidKeyUsageException
  | KeyUnavailableException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Returns a unique symmetric data key for use outside of KMS. This operation returns a
 * data key that is encrypted under a symmetric encryption KMS key that you specify. The bytes in
 * the key are random; they are not related to the caller or to the KMS key.
 *
 * `GenerateDataKeyWithoutPlaintext` is identical to the GenerateDataKey operation except that it does not return a plaintext copy of the
 * data key.
 *
 * This operation is useful for systems that need to encrypt data at some point, but not
 * immediately. When you need to encrypt the data, you call the Decrypt
 * operation on the encrypted copy of the key.
 *
 * It's also useful in distributed systems with different levels of trust. For example, you
 * might store encrypted data in containers. One component of your system creates new containers
 * and stores an encrypted data key with each container. Then, a different component puts the
 * data into the containers. That component first decrypts the data key, uses the plaintext data
 * key to encrypt data, puts the encrypted data into the container, and then destroys the
 * plaintext data key. In this system, the component that creates the containers never sees the
 * plaintext data key.
 *
 * To request an asymmetric data key pair, use the GenerateDataKeyPair or
 * GenerateDataKeyPairWithoutPlaintext operations.
 *
 * To generate a data key, you must specify the symmetric encryption KMS key that is used to
 * encrypt the data key. You cannot use an asymmetric KMS key or a key in a custom key store to
 * generate a data key. To get the type of your KMS key, use the DescribeKey
 * operation.
 *
 * You must also specify the length of the data key. Use either the `KeySpec` or
 * `NumberOfBytes` parameters (but not both). For 128-bit and 256-bit data keys, use
 * the `KeySpec` parameter.
 *
 * To generate an SM4 data key (China Regions only), specify a `KeySpec` value of
 * `AES_128` or `NumberOfBytes` value of `16`. The symmetric
 * encryption key used in China Regions to encrypt your data key is an SM4 encryption key.
 *
 * If the operation succeeds, you will find the encrypted copy of the data key in the
 * `CiphertextBlob` field.
 *
 * You can use an optional encryption context to add additional security to the encryption
 * operation. If you specify an `EncryptionContext`, you must specify the same
 * encryption context (a case-sensitive exact match) when decrypting the encrypted data key.
 * Otherwise, the request to decrypt fails with an `InvalidCiphertextException`. For more information, see Encryption Context in the
 * *Key Management Service Developer Guide*.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: Yes. To perform this operation with a KMS key in a different Amazon Web Services account, specify
 * the key ARN or alias ARN in the value of the `KeyId` parameter.
 *
 * **Required permissions**: kms:GenerateDataKeyWithoutPlaintext (key
 * policy)
 *
 * **Related operations:**
 *
 * - Decrypt
 *
 * - Encrypt
 *
 * - GenerateDataKey
 *
 * - GenerateDataKeyPair
 *
 * - GenerateDataKeyPairWithoutPlaintext
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const generateDataKeyWithoutPlaintext: API.OperationMethod<
  GenerateDataKeyWithoutPlaintextRequest & RegionInput,
  GenerateDataKeyWithoutPlaintextResponse,
  GenerateDataKeyWithoutPlaintextError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(320, __c40, 0) as any as S.Schema<GenerateDataKeyWithoutPlaintextRequest>,
  output: __S(321, __c40, 1) as any as S.Schema<GenerateDataKeyWithoutPlaintextResponse>,
  errors: [
    DependencyTimeoutException,
    DisabledException,
    DryRunOperationException,
    InvalidGrantTokenException,
    InvalidKeyUsageException,
    KeyUnavailableException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GenerateDataKeyWithoutPlaintext",
  telemetry: TELEMETRY,
  span: "GenerateDataKeyWithoutPlaintext",
}));

export type GenerateMacError =
  | DisabledException
  | DryRunOperationException
  | InvalidGrantTokenException
  | InvalidKeyUsageException
  | KeyUnavailableException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Generates a hash-based message authentication code (HMAC) for a message using an HMAC KMS
 * key and a MAC algorithm that the key supports. HMAC KMS keys and the HMAC algorithms that
 * KMS uses conform to industry standards defined in RFC 2104.
 *
 * You can use value that GenerateMac returns in the VerifyMac operation to
 * demonstrate that the original message has not changed. Also, because a secret key is used to
 * create the hash, you can verify that the party that generated the hash has the required secret
 * key. You can also use the raw result to implement HMAC-based algorithms such as key derivation
 * functions. This operation is part of KMS support for HMAC KMS keys. For
 * details, see HMAC keys in
 * KMS in the
 * *Key Management Service Developer Guide*
 * .
 *
 * Best practices recommend that you limit the time during which any signing mechanism,
 * including an HMAC, is effective. This deters an attack where the actor uses a signed message
 * to establish validity repeatedly or long after the message is superseded. HMAC tags do not
 * include a timestamp, but you can include a timestamp in the token or message to help you
 * detect when its time to refresh the HMAC.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: Yes. To perform this operation with a KMS key in a different Amazon Web Services account, specify
 * the key ARN or alias ARN in the value of the `KeyId` parameter.
 *
 * **Required permissions**: kms:GenerateMac (key policy)
 *
 * **Related operations**: VerifyMac
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const generateMac: API.OperationMethod<
  GenerateMacRequest & RegionInput,
  GenerateMacResponse,
  GenerateMacError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(328, __c41, 0) as any as S.Schema<GenerateMacRequest>,
  output: __S(329, __c41, 1) as any as S.Schema<GenerateMacResponse>,
  errors: [
    DisabledException,
    DryRunOperationException,
    InvalidGrantTokenException,
    InvalidKeyUsageException,
    KeyUnavailableException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GenerateMac",
  telemetry: TELEMETRY,
  span: "GenerateMac",
}));

export type GenerateRandomError =
  | CustomKeyStoreInvalidStateException
  | CustomKeyStoreNotFoundException
  | DependencyTimeoutException
  | KMSInternalException
  | UnsupportedOperationException
  | CommonErrors;
/**
 * Returns a random byte string that is cryptographically secure.
 *
 * You must use the `NumberOfBytes` parameter to specify the length of the random
 * byte string. There is no default value for string length.
 *
 * By default, the random byte string is generated in KMS. To generate the byte string in
 * the CloudHSM cluster associated with an CloudHSM key store, use the `CustomKeyStoreId`
 * parameter.
 *
 * `GenerateRandom` also supports Amazon Web Services Nitro Enclaves, which provide an
 * isolated compute environment in Amazon EC2. To call `GenerateRandom` for a Nitro enclave
 * or NitroTPM, use the Amazon Web Services Nitro Enclaves SDK or any Amazon Web Services SDK. Use the `Recipient`
 * parameter to provide the attestation document for the attested environment. Instead of
 * plaintext bytes, the response includes the plaintext bytes encrypted under the public key from
 * the attestation document (`CiphertextForRecipient`). For information about the interaction between KMS and Amazon Web Services Nitro Enclaves or Amazon Web Services NitroTPM, see Cryptographic attestation support in KMS in the *Key Management Service Developer Guide*.
 *
 * For more information about entropy and random number generation, see Entropy and random number generation in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: Not applicable.
 * `GenerateRandom` does not use any account-specific resources, such as KMS
 * keys.
 *
 * **Required permissions**: kms:GenerateRandom (IAM policy)
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const generateRandom: API.OperationMethod<
  GenerateRandomRequest & RegionInput,
  GenerateRandomResponse,
  GenerateRandomError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(336, __c42, 0) as any as S.Schema<GenerateRandomRequest>,
  output: __S(337, __c42, 1) as any as S.Schema<GenerateRandomResponse>,
  errors: [
    CustomKeyStoreInvalidStateException,
    CustomKeyStoreNotFoundException,
    DependencyTimeoutException,
    KMSInternalException,
    UnsupportedOperationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GenerateRandom",
  telemetry: TELEMETRY,
  span: "GenerateRandom",
}));

export type GetKeyLastUsageError =
  | DependencyTimeoutException
  | InvalidArnException
  | KMSInternalException
  | NotFoundException
  | CommonErrors;
/**
 * Returns usage information about the last successful cryptographic operation performed with a
 * specified KMS key, including the operation type, timestamp, and associated CloudTrail event
 * ID.
 *
 * The `TrackingStartDate` in the `GetKeyLastUsage` response indicates
 * the date from which KMS began recording cryptographic activity for a given key. Use this
 * value together with `KeyCreationDate` to understand the key's usage
 * history:
 *
 * - If the `KeyLastUsage` response element is *present*,
 * the key has been used for a successful cryptographic operation since the
 * `TrackingStartDate`. The response includes the operation type, timestamp, and
 * associated CloudTrail event ID.
 *
 * - If the `KeyLastUsage` response element is *empty* and
 * `KeyCreationDate` is on or after `TrackingStartDate`, the key has
 * not been used for a successful cryptographic operation since it was created.
 *
 * - If the `KeyLastUsage` response element is *empty* and
 * `KeyCreationDate` is before `TrackingStartDate`, there is no record
 * of the key being used for a successful cryptographic operation since the
 * `TrackingStartDate`. However, the key may have been used before tracking
 * began. To determine whether the key was used before the `TrackingStartDate`,
 * examine your past CloudTrail logs.
 *
 * For multi-Region KMS keys, primary and replica keys track last usage independently. Each
 * key in a multi-Region key set maintains its own usage information.
 *
 * The `ReEncrypt` operation uses two keys: a source key for decryption and a
 * destination key for encryption. Usage information is recorded for both keys independently,
 * each with the CloudTrail event ID from the respective key owner's account.
 *
 * Do not use `GetKeyLastUsage` as the sole indicator when scheduling a key for
 * deletion. Instead, first disable the key and monitor CloudTrail for
 * `DisabledException` entries, as there could be infrequent workflows that are
 * dependent on the key. By looking for this exception, you can identify potential dependencies
 * and workload failures before they occur. CloudTrail remains the authoritative source for all
 * API calls made to your key.
 *
 * **Cross-account use**: No. You cannot perform this operation
 * on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:GetKeyLastUsage (key policy)
 *
 * **Related operations:**
 *
 * - DescribeKey
 *
 * - DisableKey
 *
 * - ScheduleKeyDeletion
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const getKeyLastUsage: API.OperationMethod<
  GetKeyLastUsageRequest & RegionInput,
  GetKeyLastUsageResponse,
  GetKeyLastUsageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(344, __c43, 0) as any as S.Schema<GetKeyLastUsageRequest>,
  output: __S(346, __c43, 2) as any as S.Schema<GetKeyLastUsageResponse>,
  errors: [
    DependencyTimeoutException,
    InvalidArnException,
    KMSInternalException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetKeyLastUsage",
  telemetry: TELEMETRY,
  span: "GetKeyLastUsage",
}));

export type GetKeyPolicyError =
  | DependencyTimeoutException
  | InvalidArnException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Gets a key policy attached to the specified KMS key.
 *
 * A KMS key can have two key policies. You manage the `default` key policy.
 * Resource Access Manager (RAM) manages the `AWS_RAM` key policy for KMS keys that you share
 * through RAM. You can use `GetKeyPolicy` to view the `AWS_RAM` key
 * policy, but you can't change it with PutKeyPolicy. To get the
 * `AWS_RAM` key policy, set the `PolicyName` parameter to
 * `AWS_RAM`. If the KMS key doesn't have an `AWS_RAM` key policy,
 * `GetKeyPolicy` returns a `NotFoundException`. For information about sharing KMS keys, see Sharing KMS keys with RAM in the
 * *Key Management Service Developer Guide*. For information about RAM managed permissions, see Managing
 * permissions in RAM in the *RAM User Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:GetKeyPolicy (key policy)
 *
 * You can use the kms:PolicyName condition key to control access to this operation based on
 * the value of the `PolicyName` parameter in the request. If the request doesn't
 * include `PolicyName`, the value of `kms:PolicyName` is
 * `default`.
 *
 * **Related operations**: PutKeyPolicy
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const getKeyPolicy: API.OperationMethod<
  GetKeyPolicyRequest & RegionInput,
  GetKeyPolicyResponse,
  GetKeyPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c44, 0) as any as S.Schema<GetKeyPolicyRequest>,
  output: __S(353, __c44, 1) as any as S.Schema<GetKeyPolicyResponse>,
  errors: [
    DependencyTimeoutException,
    InvalidArnException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetKeyPolicy",
  telemetry: TELEMETRY,
  span: "GetKeyPolicy",
}));

export type GetKeyRotationStatusError =
  | DependencyTimeoutException
  | InvalidArnException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | UnsupportedOperationException
  | CommonErrors;
/**
 * Provides detailed information about the rotation status for a KMS key, including whether
 * automatic
 * rotation of the key material is enabled for the specified KMS key, the rotation
 * period, and the next scheduled rotation date.
 *
 * Automatic key rotation is supported only on symmetric encryption KMS keys.
 * You cannot enable automatic rotation of asymmetric KMS keys, HMAC KMS keys, KMS keys with imported key material, or KMS keys in a custom key store. To enable or disable automatic rotation of a set of related multi-Region keys, set the property on the primary key.
 *
 * You can enable (EnableKeyRotation) and disable automatic rotation (DisableKeyRotation) of the key material in customer managed KMS keys. Key
 * material rotation of Amazon Web Services managed KMS keys is not
 * configurable. KMS always rotates the key material in Amazon Web Services managed KMS keys every year. The
 * key rotation status for Amazon Web Services managed KMS keys is always `true`.
 *
 * You can perform on-demand (RotateKeyOnDemand) rotation of the key
 * material in customer managed KMS keys, regardless of whether or not automatic key rotation is
 * enabled. You can use GetKeyRotationStatus to identify the date and time that an in progress
 * on-demand rotation was initiated. You can use ListKeyRotations to view the
 * details of completed rotations.
 *
 * In May 2022, KMS changed the rotation schedule for Amazon Web Services managed keys from every three
 * years to every year. For details, see EnableKeyRotation.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * - Disabled: The key rotation status does not change when you disable a KMS key. However,
 * while the KMS key is disabled, KMS does not rotate the key material. When you re-enable
 * the KMS key, rotation resumes. If the key material in the re-enabled KMS key hasn't been
 * rotated in one year, KMS rotates it immediately, and every year thereafter. If it's been
 * less than a year since the key material in the re-enabled KMS key was rotated, the KMS key
 * resumes its prior rotation schedule.
 *
 * - Pending deletion: While a KMS key is pending deletion, its key rotation status is
 * `false` and KMS does not rotate the key material. If you cancel the
 * deletion, the original key rotation status returns to `true`.
 *
 * **Cross-account use**: Yes. To perform this operation on a KMS key in a different Amazon Web Services account, specify the key
 * ARN in the value of the `KeyId` parameter.
 *
 * **Required permissions**: kms:GetKeyRotationStatus (key policy)
 *
 * **Related operations:**
 *
 * - DisableKeyRotation
 *
 * - EnableKeyRotation
 *
 * - ListKeyRotations
 *
 * - RotateKeyOnDemand
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const getKeyRotationStatus: API.OperationMethod<
  GetKeyRotationStatusRequest & RegionInput,
  GetKeyRotationStatusResponse,
  GetKeyRotationStatusError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(360, __c45, 0) as any as S.Schema<GetKeyRotationStatusRequest>,
  output: __S(361, __c45, 1) as any as S.Schema<GetKeyRotationStatusResponse>,
  errors: [
    DependencyTimeoutException,
    InvalidArnException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
    UnsupportedOperationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetKeyRotationStatus",
  telemetry: TELEMETRY,
  span: "GetKeyRotationStatus",
}));

export type GetParametersForImportError =
  | DependencyTimeoutException
  | InvalidArnException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | UnsupportedOperationException
  | CommonErrors;
/**
 * Returns the public key and an import token you need to import or reimport key material for
 * a KMS key.
 *
 * By default, KMS keys are created with key material that KMS generates. This operation
 * supports Importing key
 * material, an advanced feature that lets you generate and import the cryptographic
 * key material for a KMS key.
 *
 * Before calling `GetParametersForImport`, use the CreateKey
 * operation with an `Origin` value of `EXTERNAL` to create a KMS key with
 * no key material. You can import key material for a symmetric encryption KMS key, HMAC KMS key,
 * asymmetric encryption KMS key, or asymmetric signing KMS key. You can also import key material
 * into a multi-Region key of any supported type. However, you can't import key material into
 * a KMS key in a custom
 * key store. You can also use `GetParametersForImport` to get a public key
 * and import token to reimport
 * the original key material into a KMS key whose key material expired or was
 * deleted.
 *
 * `GetParametersForImport` returns the items that you need to import your key
 * material.
 *
 * - The public key (or "wrapping key") of an RSA key pair that KMS generates.
 *
 * You will use this public key to encrypt ("wrap") your key material while it's in
 * transit to KMS.
 *
 * - A import token that ensures that KMS can decrypt your key material and associate it
 * with the correct KMS key.
 *
 * The public key and its import token are permanently linked and must be used together. Each
 * public key and import token set is valid for 24 hours. The expiration date and time appear in
 * the `ParametersValidTo` field in the `GetParametersForImport` response.
 * You cannot use an expired public key or import token in an ImportKeyMaterial
 * request. If your key and token expire, send another `GetParametersForImport`
 * request.
 *
 * `GetParametersForImport` requires the following information:
 *
 * - The key ID of the KMS key for which you are importing the key material.
 *
 * - The key spec of the public key ("wrapping key") that you will use to encrypt your key
 * material during import.
 *
 * - The wrapping algorithm that you will use with the public key to encrypt your key
 * material.
 *
 * You can use the same or a different public key spec and wrapping algorithm each time you
 * import or reimport the same key material.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:GetParametersForImport (key policy)
 *
 * **Related operations:**
 *
 * - ImportKeyMaterial
 *
 * - DeleteImportedKeyMaterial
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const getParametersForImport: API.OperationMethod<
  GetParametersForImportRequest & RegionInput,
  GetParametersForImportResponse,
  GetParametersForImportError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(368, __c46, 0) as any as S.Schema<GetParametersForImportRequest>,
  output: __S(369, __c46, 1) as any as S.Schema<GetParametersForImportResponse>,
  errors: [
    DependencyTimeoutException,
    InvalidArnException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
    UnsupportedOperationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetParametersForImport",
  telemetry: TELEMETRY,
  span: "GetParametersForImport",
}));

export type GetPublicKeyError =
  | DependencyTimeoutException
  | DisabledException
  | InvalidArnException
  | InvalidGrantTokenException
  | InvalidKeyUsageException
  | KeyUnavailableException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | UnsupportedOperationException
  | CommonErrors;
/**
 * Returns the public key of an asymmetric KMS key. Unlike the private key of a asymmetric
 * KMS key, which never leaves KMS unencrypted, callers with `kms:GetPublicKey`
 * permission can download the public key of an asymmetric KMS key. You can share the public key
 * to allow others to encrypt messages and verify signatures outside of KMS.
 * For information about asymmetric KMS keys, see Asymmetric KMS keys in the *Key Management Service Developer Guide*.
 *
 * You do not need to download the public key. Instead, you can use the public key within
 * KMS by calling the Encrypt, ReEncrypt, or Verify operations with the identifier of an asymmetric KMS key. When you use the
 * public key within KMS, you benefit from the authentication, authorization, and logging that
 * are part of every KMS operation. You also reduce of risk of encrypting data that cannot be
 * decrypted. These features are not effective outside of KMS.
 *
 * To help you use the public key safely outside of KMS, `GetPublicKey` returns
 * important information about the public key in the response, including:
 *
 * - KeySpec: The type of key material in the public key, such as
 * `RSA_4096` or `ECC_NIST_P521`.
 *
 * - KeyUsage: Whether the key is used for encryption, signing, or deriving a shared
 * secret.
 *
 * - EncryptionAlgorithms, KeyAgreementAlgorithms, or SigningAlgorithms: A list of the encryption algorithms, key agreement
 * algorithms, or signing algorithms for the key.
 *
 * Although KMS cannot enforce these restrictions on external operations, it is crucial
 * that you use this information to prevent the public key from being used improperly. For
 * example, you can prevent a public signing key from being used encrypt data, or prevent a
 * public key from being used with an encryption algorithm that is not supported by KMS. You
 * can also avoid errors, such as using the wrong signing algorithm in a verification
 * operation.
 *
 * To verify a signature outside of KMS with an SM2 public key (China Regions only), you
 * must specify the distinguishing ID. By default, KMS uses `1234567812345678` as
 * the distinguishing ID. For more information, see Offline
 * verification with SM2 key pairs.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: Yes. To perform this operation with a KMS key in a different Amazon Web Services account, specify
 * the key ARN or alias ARN in the value of the `KeyId` parameter.
 *
 * **Required permissions**: kms:GetPublicKey (key policy)
 *
 * **Related operations**: CreateKey
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const getPublicKey: API.OperationMethod<
  GetPublicKeyRequest & RegionInput,
  GetPublicKeyResponse,
  GetPublicKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(376, __c47, 0) as any as S.Schema<GetPublicKeyRequest>,
  output: __S(377, __c47, 1) as any as S.Schema<GetPublicKeyResponse>,
  errors: [
    DependencyTimeoutException,
    DisabledException,
    InvalidArnException,
    InvalidGrantTokenException,
    InvalidKeyUsageException,
    KeyUnavailableException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
    UnsupportedOperationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPublicKey",
  telemetry: TELEMETRY,
  span: "GetPublicKey",
}));

export type ImportKeyMaterialError =
  | DependencyTimeoutException
  | ExpiredImportTokenException
  | IncorrectKeyMaterialException
  | InvalidArnException
  | InvalidCiphertextException
  | InvalidImportTokenException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | UnsupportedOperationException
  | CommonErrors;
/**
 * Imports or reimports key material into an existing KMS key that was created without key
 * material. You can also use this operation to set or update the expiration model and expiration
 * date of the imported key material.
 *
 * By default, KMS creates KMS keys with key material that it generates. You can also
 * generate and import your own key material. For more information about importing key material,
 * see Importing key
 * material.
 *
 * For asymmetric and HMAC keys, you cannot change the key material after the initial import.
 * You can import multiple key materials into symmetric encryption keys and rotate the key
 * material on demand using `RotateKeyOnDemand`.
 *
 * You can import new key materials into multi-Region symmetric encryption keys. To do so, you must
 * import the new key material into the primary Region key. Then you can import the same key
 * materials into the replica Region keys. You cannot directly import new key material into
 * the replica Region keys.
 *
 * To import new key material for a multi-Region symmetric key, you'll need to complete the
 * following:
 *
 * - Call `ImportKeyMaterial` on the primary Region key with the
 * `ImportType`set to `NEW_KEY_MATERIAL`.
 *
 * - Call `ImportKeyMaterial` on the replica Region key with the
 * `ImportType` set to `EXISTING_KEY_MATERIAL` using the same key
 * material imported to the primary Region key. You must do this for every replica
 * Region key before you can perform the RotateKeyOnDemand operation
 * on the primary Region key.
 *
 * After you import key material, you can reimport
 * the same key material into that KMS key or, if the key supports on-demand rotation,
 * import new key material. You can use the `ImportType` parameter to indicate whether
 * you are importing new key material or re-importing previously imported key material. You might
 * reimport key material to replace key material that expired or key material that you deleted.
 * You might also reimport key material to change the expiration model or expiration date of the
 * key material.
 *
 * Each time you import key material into KMS, you can determine whether
 * (`ExpirationModel`) and when (`ValidTo`) the key material expires. To
 * change the expiration of your key material, you must import it again, either by calling
 * `ImportKeyMaterial` or using the import features of the KMS console.
 *
 * Before you call `ImportKeyMaterial`, complete these steps:
 *
 * - Create or identify a KMS key with `EXTERNAL` origin, which indicates that
 * the KMS key is designed for imported key material.
 *
 * To create a new KMS key for imported key material, call the CreateKey operation with an `Origin` value of `EXTERNAL`. You can create a
 * symmetric encryption KMS key, HMAC KMS key, asymmetric encryption KMS key, asymmetric key
 * agreement key, or asymmetric signing KMS key. You can also import key material into a
 * multi-Region key of any supported type. However, you can't import key material
 * into a KMS key in a custom key store.
 *
 * - Call the GetParametersForImport operation to get a public key and
 * import token set for importing key material.
 *
 * - Use the public key in the GetParametersForImport response to encrypt
 * your key material.
 *
 * Then, in an `ImportKeyMaterial` request, you submit your encrypted key
 * material and import token. When calling this operation, you must specify the following
 * values:
 *
 * - The key ID or key ARN of the KMS key to associate with the imported key material. Its
 * `Origin` must be `EXTERNAL` and its `KeyState` must be
 * `PendingImport` or `Enabled`. You cannot perform this operation on
 * a KMS key in a custom key store, or on a KMS key in a different Amazon Web Services account. To get the
 * `Origin` and `KeyState` of a KMS key, call DescribeKey.
 *
 * - The encrypted key material.
 *
 * - The import token that GetParametersForImport returned. You must use
 * a public key and token from the same `GetParametersForImport` response.
 *
 * - Whether the key material expires (`ExpirationModel`) and, if so, when
 * (`ValidTo`). For help with this choice, see Setting an expiration time in the *Key Management Service Developer Guide*.
 *
 * If you set an expiration date, KMS deletes the key material from the KMS key on the
 * specified date, making the KMS key unusable. To use the KMS key in cryptographic
 * operations again, you must reimport the same key material. However, you can delete and
 * reimport the key material at any time, including before the key material expires. Each
 * time you reimport, you can eliminate or reset the expiration time.
 *
 * When this operation is successful, the state of the KMS key changes to `Enabled`,
 * and you can use the KMS key in cryptographic operations. For symmetric encryption keys, you will
 * need to import all of the key materials associated with the KMS key to change its state to
 * `Enabled`. Use the `ListKeyRotations` operation to list the ID and import
 * state of each key material associated with a KMS key.
 *
 * If this operation fails, use the exception to help determine the problem. If the error is
 * related to the key material, the import token, or wrapping key, use GetParametersForImport to get a new public key and import token for the KMS key
 * and repeat the import procedure. For help, see Create a KMS key with imported key
 * material in the *Key Management Service Developer Guide*.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:ImportKeyMaterial (key policy)
 *
 * **Related operations:**
 *
 * - DeleteImportedKeyMaterial
 *
 * - GetParametersForImport
 *
 * - ListKeyRotations
 *
 * - RotateKeyOnDemand
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const importKeyMaterial: API.OperationMethod<
  ImportKeyMaterialRequest & RegionInput,
  ImportKeyMaterialResponse,
  ImportKeyMaterialError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(384, __c48, 0) as any as S.Schema<ImportKeyMaterialRequest>,
  output: __S(208, __c26, 0) as any as S.Schema<ImportKeyMaterialResponse>,
  errors: [
    DependencyTimeoutException,
    ExpiredImportTokenException,
    IncorrectKeyMaterialException,
    InvalidArnException,
    InvalidCiphertextException,
    InvalidImportTokenException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
    UnsupportedOperationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ImportKeyMaterial",
  telemetry: TELEMETRY,
  span: "ImportKeyMaterial",
}));

export type ListAliasesError =
  | DependencyTimeoutException
  | InvalidArnException
  | InvalidMarkerException
  | KMSInternalException
  | NotFoundException
  | CommonErrors;
/**
 * Gets a list of aliases in the caller's Amazon Web Services account and region. For more information
 * about aliases, see CreateAlias.
 *
 * By default, the `ListAliases` operation returns all aliases in the account and
 * region. To get only the aliases associated with a particular KMS key, use the
 * `KeyId` parameter.
 *
 * The `ListAliases` response can include aliases that you created and associated
 * with your customer managed keys, and aliases that Amazon Web Services created and associated with Amazon Web Services
 * managed keys in your account. You can recognize Amazon Web Services aliases because their names have the
 * format `aws/`, such as `aws/dynamodb`.
 *
 * The response might also include aliases that have no `TargetKeyId` field. These
 * are predefined aliases that Amazon Web Services has created but has not yet associated with a KMS key.
 * Aliases that Amazon Web Services creates in your account, including predefined aliases, do not count against
 * your KMS
 * aliases quota.
 *
 * **Cross-account use**: No. `ListAliases` does not
 * return aliases in other Amazon Web Services accounts.
 *
 * **Required permissions**: kms:ListAliases (IAM policy)
 *
 * For details, see Controlling access to aliases in the *Key Management Service Developer Guide*.
 *
 * **Related operations:**
 *
 * - CreateAlias
 *
 * - DeleteAlias
 *
 * - UpdateAlias
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const listAliases: API.PaginatedOperationMethod<
  ListAliasesRequest & RegionInput,
  ListAliasesResponse,
  ListAliasesError,
  Credentials | HttpClient.HttpClient,
  AliasListEntry
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(392, __c49, 0) as any as S.Schema<ListAliasesRequest>,
  output: __S(395, __c49, 3) as any as S.Schema<ListAliasesResponse>,
  errors: [
    DependencyTimeoutException,
    InvalidArnException,
    InvalidMarkerException,
    KMSInternalException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAliases",
  pagination: {
    inputToken: "Marker",
    outputToken: "NextMarker",
    items: "Aliases",
    pageSize: "Limit",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAliases",
})) as any;

export type ListGrantsError =
  | DependencyTimeoutException
  | InvalidArnException
  | InvalidGrantIdException
  | InvalidMarkerException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Gets a list of all grants for the specified KMS key.
 *
 * You must specify the KMS key in all requests. You can filter the grant list by grant ID,
 * grantee principal, or grantee service principal.
 *
 * For detailed information about grants, including grant terminology, see Grants in KMS in the
 *
 * *Key Management Service Developer Guide*
 * . For examples of creating grants in several
 * programming languages, see Use CreateGrant with an Amazon Web Services SDK or CLI.
 *
 * When a grant is created with the `GranteePrincipal` field, the `ListGrants`
 * response usually contains the user or role designated as the grantee principal in the grant. However, if the grantee principal
 * is an Amazon Web Services service, the `GranteePrincipal` field contains an Amazon Web Services service principal, which
 * might correspond to several different grantee principals, such as an IAM user, IAM role, or Amazon Web Services account.
 *
 * When a grant is created with the `GranteeServicePrincipal` field, the `ListGrants`
 * response always includes a `GranteeServicePrincipal` that indicates the grantee is actually
 * an Amazon Web Services service principal.
 *
 * **Cross-account use**: Yes. To perform this operation on a KMS key in a different Amazon Web Services account, specify the key
 * ARN in the value of the `KeyId` parameter.
 *
 * **Required permissions**: kms:ListGrants (key policy)
 *
 * **Related operations:**
 *
 * - CreateGrant
 *
 * - ListRetirableGrants
 *
 * - RetireGrant
 *
 * - RevokeGrant
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const listGrants: API.PaginatedOperationMethod<
  ListGrantsRequest & RegionInput,
  ListGrantsResponse,
  ListGrantsError,
  Credentials | HttpClient.HttpClient,
  GrantListEntry
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(400, __c50, 0) as any as S.Schema<ListGrantsRequest>,
  output: __S(410, __c51, 2) as any as S.Schema<ListGrantsResponse>,
  errors: [
    DependencyTimeoutException,
    InvalidArnException,
    InvalidGrantIdException,
    InvalidMarkerException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListGrants",
  pagination: {
    inputToken: "Marker",
    outputToken: "NextMarker",
    items: "Grants",
    pageSize: "Limit",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGrants",
})) as any;

export type ListKeyPoliciesError =
  | DependencyTimeoutException
  | InvalidArnException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Gets the names of the key policies that are attached to a KMS key. This operation is
 * designed to get policy names that you can use in a GetKeyPolicy operation.
 * The valid policy names are `default` and `AWS_RAM`.
 *
 * For information about the `AWS_RAM` key policy, see Sharing KMS keys with
 * RAM in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:ListKeyPolicies (key policy)
 *
 * **Related operations:**
 *
 * - GetKeyPolicy
 *
 * - PutKeyPolicy
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const listKeyPolicies: API.PaginatedOperationMethod<
  ListKeyPoliciesRequest & RegionInput,
  ListKeyPoliciesResponse,
  ListKeyPoliciesError,
  Credentials | HttpClient.HttpClient,
  PolicyNameType
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(416, __c52, 0) as any as S.Schema<ListKeyPoliciesRequest>,
  output: __S(417, __c52, 1) as any as S.Schema<ListKeyPoliciesResponse>,
  errors: [
    DependencyTimeoutException,
    InvalidArnException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListKeyPolicies",
  pagination: {
    inputToken: "Marker",
    outputToken: "NextMarker",
    items: "PolicyNames",
    pageSize: "Limit",
  } as const,
  telemetry: TELEMETRY,
  span: "ListKeyPolicies",
})) as any;

export type ListKeyRotationsError =
  | InvalidArnException
  | InvalidMarkerException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | UnsupportedOperationException
  | CommonErrors;
/**
 * Returns information about the key materials associated with the specified KMS key. You can
 * use the optional `IncludeKeyMaterial` parameter to control which key materials are
 * included in the response.
 *
 * You must specify the KMS key in all requests. You can refine the key rotations list by
 * limiting the number of rotations returned.
 *
 * For detailed information about automatic and on-demand key rotations, see Rotate KMS keys in the
 * *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:ListKeyRotations (key policy)
 *
 * **Related operations:**
 *
 * - EnableKeyRotation
 *
 * - DeleteImportedKeyMaterial
 *
 * - DisableKeyRotation
 *
 * - GetKeyRotationStatus
 *
 * - ImportKeyMaterial
 *
 * - RotateKeyOnDemand
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const listKeyRotations: API.PaginatedOperationMethod<
  ListKeyRotationsRequest & RegionInput,
  ListKeyRotationsResponse,
  ListKeyRotationsError,
  Credentials | HttpClient.HttpClient,
  RotationsListEntry
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(424, __c53, 0) as any as S.Schema<ListKeyRotationsRequest>,
  output: __S(427, __c53, 3) as any as S.Schema<ListKeyRotationsResponse>,
  errors: [
    InvalidArnException,
    InvalidMarkerException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
    UnsupportedOperationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListKeyRotations",
  pagination: {
    inputToken: "Marker",
    outputToken: "NextMarker",
    items: "Rotations",
    pageSize: "Limit",
  } as const,
  telemetry: TELEMETRY,
  span: "ListKeyRotations",
})) as any;

export type ListKeysError =
  | DependencyTimeoutException
  | InvalidMarkerException
  | KMSInternalException
  | CommonErrors;
/**
 * Gets a list of all KMS keys in the caller's Amazon Web Services account and Region.
 *
 * You can also use `ListKeys` to list KMS keys in the Region that other
 * Amazon Web Services accounts shared with the caller's Amazon Web Services account through Resource Access Manager (RAM). To list
 * them, use the `ResourceOwners` parameter. If you omit `ResourceOwners`,
 * `ListKeys` lists only the KMS keys in the caller's Amazon Web Services account.
 *
 * When `ResourceOwners` includes `OTHER_ACCOUNTS_VIA_RAM`,
 * `ListKeys` returns the KMS keys that other Amazon Web Services accounts currently share with
 * the caller's Amazon Web Services account through RAM. For information about how and when a resource
 * that another account shares becomes available to your Amazon Web Services account, see Access Amazon Web Services
 * resources shared with you in the *RAM User Guide*.
 *
 * **Cross-account use**: No. This operation doesn't take a KMS
 * key parameter, so you can't use it to list the KMS keys of a specific Amazon Web Services account. The only
 * KMS keys in other Amazon Web Services accounts that `ListKeys` returns are the ones that other
 * accounts shared with the caller's Amazon Web Services account through RAM. To list them, set the
 * `ResourceOwners` parameter to include `OTHER_ACCOUNTS_VIA_RAM`.
 *
 * **Required permissions**: kms:ListKeys (IAM policy)
 *
 * The same `kms:ListKeys` permission lets you list the KMS keys that other
 * accounts shared with you through RAM. KMS doesn't evaluate the key policies of shared KMS
 * keys when it lists them. To use a shared KMS key, you need permission for each operation on
 * that KMS key.
 *
 * **Related operations:**
 *
 * - CreateKey
 *
 * - DescribeKey
 *
 * - ListAliases
 *
 * - ListResourceTags
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 *
 * KMS keys that other Amazon Web Services accounts share with you can take some time to appear in or
 * disappear from `ListKeys` results after changes to resource shares, such as
 * accepting an invitation or deleting a resource share.
 */
export const listKeys: API.PaginatedOperationMethod<
  ListKeysRequest & RegionInput,
  ListKeysResponse,
  ListKeysError,
  Credentials | HttpClient.HttpClient,
  KeyListEntry
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(432, __c54, 0) as any as S.Schema<ListKeysRequest>,
  output: __S(435, __c54, 3) as any as S.Schema<ListKeysResponse>,
  errors: [DependencyTimeoutException, InvalidMarkerException, KMSInternalException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListKeys",
  pagination: {
    inputToken: "Marker",
    outputToken: "NextMarker",
    items: "Keys",
    pageSize: "Limit",
  } as const,
  telemetry: TELEMETRY,
  span: "ListKeys",
})) as any;

export type ListResourceTagsError =
  | InvalidArnException
  | InvalidMarkerException
  | KMSInternalException
  | NotFoundException
  | CommonErrors;
/**
 * Returns all tags on the specified KMS key.
 *
 * For general information about tags, including the format and syntax, see Tagging Amazon Web Services resources in
 * the *Amazon Web Services General Reference*. For information about using
 * tags in KMS, see Tags in
 * KMS.
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:ListResourceTags (key policy)
 *
 * **Related operations:**
 *
 * - CreateKey
 *
 * - ReplicateKey
 *
 * - TagResource
 *
 * - UntagResource
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const listResourceTags: API.PaginatedOperationMethod<
  ListResourceTagsRequest & RegionInput,
  ListResourceTagsResponse,
  ListResourceTagsError,
  Credentials | HttpClient.HttpClient,
  Tag
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(440, __c55, 0) as any as S.Schema<ListResourceTagsRequest>,
  output: __S(441, __c55, 1) as any as S.Schema<ListResourceTagsResponse>,
  errors: [InvalidArnException, InvalidMarkerException, KMSInternalException, NotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResourceTags",
  pagination: {
    inputToken: "Marker",
    outputToken: "NextMarker",
    items: "Tags",
    pageSize: "Limit",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResourceTags",
})) as any;

export type ListRetirableGrantsError =
  | DependencyTimeoutException
  | InvalidArnException
  | InvalidMarkerException
  | KMSInternalException
  | NotFoundException
  | CommonErrors;
/**
 * Returns information about all grants in the Amazon Web Services account and Region that have the
 * specified retiring principal or retiring service principal.
 *
 * You can specify any principal in your Amazon Web Services account. The grants that are returned include
 * grants for KMS keys in your Amazon Web Services account and other Amazon Web Services accounts. You might use this
 * operation to determine which grants you may retire. To retire a grant, use the RetireGrant operation.
 *
 * For detailed information about grants, including grant terminology, see Grants in KMS in the
 *
 * *Key Management Service Developer Guide*
 * . For examples of creating grants in several
 * programming languages, see Use CreateGrant with an Amazon Web Services SDK or CLI.
 *
 * **Cross-account use**: You must specify a principal in your
 * Amazon Web Services account. This operation returns a list of grants where the retiring principal specified
 * in the `ListRetirableGrants` request is the same retiring principal on the grant.
 * This can include grants on KMS keys owned by other Amazon Web Services accounts, but you do not need
 * `kms:ListRetirableGrants` permission (or any other additional permission) in any
 * Amazon Web Services account other than your own.
 *
 * **Required permissions**: kms:ListRetirableGrants (IAM policy) in your
 * Amazon Web Services account.
 *
 * When listing retirable grants by `RetiringPrincipal`, KMS authorizes
 * `ListRetirableGrants` requests by evaluating the caller
 * account's kms:ListRetirableGrants permissions. The authorized resource in
 * `ListRetirableGrants` calls is the retiring principal specified in the request.
 * KMS does not evaluate the caller's permissions to verify their access to any KMS keys or
 * grants that might be returned by the `ListRetirableGrants` call.
 *
 * The `RetiringServicePrincipal` filter is only usable by callers in a
 * service principal.
 *
 * **Related operations:**
 *
 * - CreateGrant
 *
 * - ListGrants
 *
 * - RetireGrant
 *
 * - RevokeGrant
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const listRetirableGrants: API.PaginatedOperationMethod<
  ListRetirableGrantsRequest & RegionInput,
  ListGrantsResponse,
  ListRetirableGrantsError,
  Credentials | HttpClient.HttpClient,
  GrantListEntry
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(448, __c56, 0) as any as S.Schema<ListRetirableGrantsRequest>,
  output: __S(410, __c51, 2) as any as S.Schema<ListGrantsResponse>,
  errors: [
    DependencyTimeoutException,
    InvalidArnException,
    InvalidMarkerException,
    KMSInternalException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRetirableGrants",
  pagination: {
    inputToken: "Marker",
    outputToken: "NextMarker",
    items: "Grants",
    pageSize: "Limit",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRetirableGrants",
})) as any;

export type PutKeyPolicyError =
  | DependencyTimeoutException
  | InvalidArnException
  | KMSInternalException
  | KMSInvalidStateException
  | LimitExceededException
  | MalformedPolicyDocumentException
  | NotFoundException
  | UnsupportedOperationException
  | CommonErrors;
/**
 * Attaches a key policy to the specified KMS key. You can use this operation to set only the
 * `default` key policy.
 *
 * For more information about key policies, see Key Policies in the *Key Management Service Developer Guide*.
 * For help writing and formatting a JSON policy document, see the IAM JSON Policy Reference in the
 * *Identity and Access Management User Guide*
 * . For examples of adding a key policy in multiple programming languages,
 * see Use
 * PutKeyPolicy with an Amazon Web Services SDK or CLI in the *Key Management Service Developer Guide*.
 *
 * A KMS key can also have an `AWS_RAM` key policy, which Resource Access Manager (RAM)
 * manages for KMS keys that you share through RAM. You can't use `PutKeyPolicy` to
 * create, change, or delete the `AWS_RAM` key policy. If you set
 * `PolicyName` to `AWS_RAM`, the request fails with a
 * `ValidationException` and the message The AWS_RAM policy can only be
 * managed by the RAM service. To view the `AWS_RAM` key policy, use GetKeyPolicy. For information about sharing KMS keys, see Sharing KMS keys with
 * RAM in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:PutKeyPolicy (key policy)
 *
 * You can use the kms:PolicyName condition key to control access to this operation based on
 * the value of the `PolicyName` parameter in the request. If the request doesn't
 * include `PolicyName`, the value of `kms:PolicyName` is
 * `default`.
 *
 * **Related operations**: GetKeyPolicy
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const putKeyPolicy: API.OperationMethod<
  PutKeyPolicyRequest & RegionInput,
  PutKeyPolicyResponse,
  PutKeyPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(456, __c57, 0) as any as S.Schema<PutKeyPolicyRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<PutKeyPolicyResponse>,
  errors: [
    DependencyTimeoutException,
    InvalidArnException,
    KMSInternalException,
    KMSInvalidStateException,
    LimitExceededException,
    MalformedPolicyDocumentException,
    NotFoundException,
    UnsupportedOperationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutKeyPolicy",
  telemetry: TELEMETRY,
  span: "PutKeyPolicy",
}));

export type ReEncryptError =
  | DependencyTimeoutException
  | DisabledException
  | DryRunOperationException
  | IncorrectKeyException
  | InvalidCiphertextException
  | InvalidGrantTokenException
  | InvalidKeyUsageException
  | KeyUnavailableException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Decrypts ciphertext and then reencrypts it entirely within KMS. You can use this
 * operation to change the KMS key under which data is encrypted, such as when you manually rotate a
 * KMS key or change the KMS key that protects a ciphertext. You can also use it to reencrypt
 * ciphertext under the same KMS key, such as to change the encryption context of a ciphertext.
 *
 * The `ReEncrypt` operation can decrypt ciphertext that was encrypted by using a
 * KMS key in an KMS operation, such as Encrypt or GenerateDataKey. It can also decrypt ciphertext that was encrypted by using the
 * public key of an asymmetric KMS key outside of KMS. However, it cannot decrypt ciphertext produced
 * by other libraries, such as the Amazon Web Services
 * Encryption SDK or Amazon S3 client-side encryption.
 * These libraries return a ciphertext format that is incompatible with KMS.
 *
 * When you use the `ReEncrypt` operation, you need to provide information for the
 * decrypt operation and the subsequent encrypt operation.
 *
 * - If your ciphertext was encrypted under an asymmetric KMS key, you must use the
 * `SourceKeyId` parameter to identify the KMS key that encrypted the
 * ciphertext. You must also supply the encryption algorithm that was used. This information
 * is required to decrypt the data.
 *
 * - If your ciphertext was encrypted under a symmetric encryption KMS key, the
 * `SourceKeyId` parameter is optional. KMS can get this information from
 * metadata that it adds to the symmetric ciphertext blob. This feature adds durability to
 * your implementation by ensuring that authorized users can decrypt ciphertext decades after
 * it was encrypted, even if they've lost track of the key ID. However, specifying the source
 * KMS key is always recommended as a best practice. When you use the
 * `SourceKeyId` parameter to specify a KMS key, KMS uses only the KMS key you
 * specify. If the ciphertext was encrypted under a different KMS key, the
 * `ReEncrypt` operation fails. This practice ensures that you use the KMS key
 * that you intend.
 *
 * - To reencrypt the data, you must use the `DestinationKeyId` parameter to
 * specify the KMS key that re-encrypts the data after it is decrypted. If the destination
 * KMS key is an asymmetric KMS key, you must also provide the encryption algorithm. The
 * algorithm that you choose must be compatible with the KMS key.
 *
 * When you use an asymmetric KMS key to encrypt or reencrypt data, be sure to record the KMS key and encryption algorithm that you choose. You will be required to provide the same KMS key and encryption algorithm when you decrypt the data. If the KMS key and algorithm do not match the values used to encrypt the data, the decrypt operation fails.
 *
 * You are not required to supply the key ID and encryption algorithm when you decrypt with symmetric encryption KMS keys because KMS stores this information in the ciphertext blob. KMS cannot store metadata in ciphertext generated with asymmetric keys. The standard format for asymmetric key ciphertext does not include configurable fields.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * When using grants with `SourceArn` constraints for
 * `ReEncrypt` operations, the grants on both the source KMS key (for
 * `ReEncryptFrom`) and the destination KMS key (for `ReEncryptTo`)
 * must specify the same `SourceArn` value.
 *
 * **Cross-account use**: Yes. The source KMS key and
 * destination KMS key can be in different Amazon Web Services accounts. Either or both KMS keys can be in a
 * different account than the caller. To specify a KMS key in a different account, use the key ARN
 * or alias ARN. A short key ID
 * is also acceptable for the source key when decrypting symmetric ciphertexts, though
 * using a full key ARN is recommended to be more explicit about the intended KMS key.
 *
 * **Required permissions**:
 *
 * - kms:ReEncryptFrom
 * permission on the source KMS key (key policy)
 *
 * - kms:ReEncryptTo
 * permission on the destination KMS key (key policy)
 *
 * To permit reencryption from or to a KMS key, include the `"kms:ReEncrypt*"`
 * permission in your key policy. This permission is
 * automatically included in the key policy when you use the console to create a KMS key. But you
 * must include it manually when you create a KMS key programmatically or when you use the PutKeyPolicy operation to set a key policy.
 *
 * **Related operations:**
 *
 * - Decrypt
 *
 * - Encrypt
 *
 * - GenerateDataKey
 *
 * - GenerateDataKeyPair
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const reEncrypt: API.OperationMethod<
  ReEncryptRequest & RegionInput,
  ReEncryptResponse,
  ReEncryptError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(464, __c58, 0) as any as S.Schema<ReEncryptRequest>,
  output: __S(465, __c58, 1) as any as S.Schema<ReEncryptResponse>,
  errors: [
    DependencyTimeoutException,
    DisabledException,
    DryRunOperationException,
    IncorrectKeyException,
    InvalidCiphertextException,
    InvalidGrantTokenException,
    InvalidKeyUsageException,
    KeyUnavailableException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ReEncrypt",
  telemetry: TELEMETRY,
  span: "ReEncrypt",
}));

export type ReplicateKeyError =
  | AlreadyExistsException
  | DisabledException
  | InvalidArnException
  | KMSInternalException
  | KMSInvalidStateException
  | LimitExceededException
  | MalformedPolicyDocumentException
  | NotFoundException
  | TagException
  | UnsupportedOperationException
  | CommonErrors;
/**
 * Replicates a multi-Region key into the specified Region. This operation creates a
 * multi-Region replica key based on a multi-Region primary key in a different Region of the same
 * Amazon Web Services partition. You can create multiple replicas of a primary key, but each must be in a
 * different Region. To create a multi-Region primary key, use the CreateKey
 * operation.
 *
 * This operation supports *multi-Region keys*, an KMS feature that lets you create multiple
 * interoperable KMS keys in different Amazon Web Services Regions. Because these KMS keys have the same key ID, key
 * material, and other metadata, you can use them interchangeably to encrypt data in one Amazon Web Services Region and decrypt
 * it in a different Amazon Web Services Region without re-encrypting the data or making a cross-Region call. For more information about multi-Region keys, see Multi-Region keys in KMS in the *Key Management Service Developer Guide*.
 *
 * A *replica key* is a fully-functional KMS key that can be used
 * independently of its primary and peer replica keys. A primary key and its replica keys share
 * properties that make them interoperable. They have the same key ID and key material. They also
 * have the same key spec, key usage, key material origin, and automatic key rotation status.
 * KMS automatically synchronizes these shared properties among related multi-Region keys. All
 * other properties of a replica key can differ, including its key policy, tags, aliases, and key state. KMS pricing and quotas for KMS keys
 * apply to each primary key and replica key.
 *
 * When this operation completes, the new replica key has a transient key state of
 * `Creating`. This key state changes to `Enabled` (or
 * `PendingImport`) after a few seconds when the process of creating the new replica
 * key is complete. While the key state is `Creating`, you can manage key, but you
 * cannot yet use it in cryptographic operations. If you are creating and using the replica key
 * programmatically, retry on `KMSInvalidStateException` or call
 * `DescribeKey` to check its `KeyState` value before using it. For
 * details about the `Creating` key state, see Key states of KMS keys in the
 * *Key Management Service Developer Guide*.
 *
 * You cannot create more than one replica of a primary key in any Region. If the Region
 * already includes a replica of the key you're trying to replicate, `ReplicateKey`
 * returns an `AlreadyExistsException` error. If the key state of the existing replica
 * is `PendingDeletion`, you can cancel the scheduled key deletion (CancelKeyDeletion) or wait for the key to be deleted. The new replica key you
 * create will have the same shared
 * properties as the original replica key.
 *
 * The CloudTrail log of a `ReplicateKey` operation records a
 * `ReplicateKey` operation in the primary key's Region and a CreateKey operation in the replica key's Region.
 *
 * If you replicate a multi-Region primary key with imported key material, the replica key is
 * created with no key material. You must import the same key material that you imported into the
 * primary key.
 *
 * To convert a replica key to a primary key, use the UpdatePrimaryRegion
 * operation.
 *
 * `ReplicateKey` uses different default values for the `KeyPolicy`
 * and `Tags` parameters than those used in the KMS console. For details, see the
 * parameter descriptions.
 *
 * **Cross-account use**: No. You cannot use this operation to
 * create a replica key in a different Amazon Web Services account.
 *
 * **Required permissions**:
 *
 * - `kms:ReplicateKey` on the primary key (in the primary key's Region).
 * Include this permission in the primary key's key policy.
 *
 * - `kms:CreateKey` in an IAM policy in the replica Region.
 *
 * - To use the `Tags` parameter, `kms:TagResource` in an IAM policy
 * in the replica Region.
 *
 * **Related operations**
 *
 * - CreateKey
 *
 * - UpdatePrimaryRegion
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const replicateKey: API.OperationMethod<
  ReplicateKeyRequest & RegionInput,
  ReplicateKeyResponse,
  ReplicateKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(472, __c59, 0) as any as S.Schema<ReplicateKeyRequest>,
  output: __S(473, __c59, 1) as any as S.Schema<ReplicateKeyResponse>,
  errors: [
    AlreadyExistsException,
    DisabledException,
    InvalidArnException,
    KMSInternalException,
    KMSInvalidStateException,
    LimitExceededException,
    MalformedPolicyDocumentException,
    NotFoundException,
    TagException,
    UnsupportedOperationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ReplicateKey",
  telemetry: TELEMETRY,
  span: "ReplicateKey",
}));

export type RetireGrantError =
  | DependencyTimeoutException
  | DryRunOperationException
  | InvalidArnException
  | InvalidGrantIdException
  | InvalidGrantTokenException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Deletes a grant. Typically, you retire a grant when you no longer need its permissions. To
 * identify the grant to retire, use a grant token, or both the grant ID and a
 * key identifier (key ID or key ARN) of the KMS key. The CreateGrant operation
 * returns both values.
 *
 * This operation can be called by the *retiring principal* for a grant,
 * by the *grantee principal* if the grant allows the `RetireGrant`
 * operation, and by the Amazon Web Services account in which the grant is created. It can also be called by
 * principals to whom permission for retiring a grant is delegated.
 *
 * For detailed information about grants, including grant terminology, see Grants in KMS in the
 *
 * *Key Management Service Developer Guide*
 * . For examples of creating grants in several
 * programming languages, see Use CreateGrant with an Amazon Web Services SDK or CLI.
 *
 * **Cross-account use**: Yes. You can retire a grant on a KMS
 * key in a different Amazon Web Services account.
 *
 * **Required permissions**: Permission to retire a grant is
 * determined primarily by the grant. For details, see Retiring and revoking grants in the
 * *Key Management Service Developer Guide*.
 *
 * **Related operations:**
 *
 * - CreateGrant
 *
 * - ListGrants
 *
 * - ListRetirableGrants
 *
 * - RevokeGrant
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const retireGrant: API.OperationMethod<
  RetireGrantRequest & RegionInput,
  RetireGrantResponse,
  RetireGrantError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c60, 0) as any as S.Schema<RetireGrantRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<RetireGrantResponse>,
  errors: [
    DependencyTimeoutException,
    DryRunOperationException,
    InvalidArnException,
    InvalidGrantIdException,
    InvalidGrantTokenException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RetireGrant",
  telemetry: TELEMETRY,
  span: "RetireGrant",
}));

export type RevokeGrantError =
  | DependencyTimeoutException
  | DryRunOperationException
  | InvalidArnException
  | InvalidGrantIdException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Deletes the specified grant. You revoke a grant to terminate the permissions that the
 * grant allows. For more information, see Retiring and revoking grants in the
 *
 * *Key Management Service Developer Guide*
 * .
 *
 * When you create, retire, or revoke a grant, there might be a brief delay, usually less than five minutes, until the grant is available throughout KMS. This state is known as *eventual consistency*. For details, see Eventual consistency in
 * the
 * *Key Management Service Developer Guide*
 * .
 *
 * For detailed information about grants, including grant terminology, see Grants in KMS in the
 *
 * *Key Management Service Developer Guide*
 * . For examples of creating grants in several
 * programming languages, see Use CreateGrant with an Amazon Web Services SDK or CLI.
 *
 * **Cross-account use**: Yes. To perform this operation on a KMS key in a different Amazon Web Services account, specify the key
 * ARN in the value of the `KeyId` parameter.
 *
 * **Required permissions**: kms:RevokeGrant (key policy).
 *
 * **Related operations:**
 *
 * - CreateGrant
 *
 * - ListGrants
 *
 * - ListRetirableGrants
 *
 * - RetireGrant
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const revokeGrant: API.OperationMethod<
  RevokeGrantRequest & RegionInput,
  RevokeGrantResponse,
  RevokeGrantError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(488, __c61, 0) as any as S.Schema<RevokeGrantRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<RevokeGrantResponse>,
  errors: [
    DependencyTimeoutException,
    DryRunOperationException,
    InvalidArnException,
    InvalidGrantIdException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RevokeGrant",
  telemetry: TELEMETRY,
  span: "RevokeGrant",
}));

export type RotateKeyOnDemandError =
  | ConflictException
  | DependencyTimeoutException
  | DisabledException
  | InvalidArnException
  | KMSInternalException
  | KMSInvalidStateException
  | LimitExceededException
  | NotFoundException
  | UnsupportedOperationException
  | CommonErrors;
/**
 * Immediately initiates rotation of the key material of the specified symmetric encryption
 * KMS key.
 *
 * You can perform on-demand rotation of the key
 * material in customer managed KMS keys, regardless of whether or not automatic key
 * rotation is enabled. On-demand rotations do not change existing automatic rotation
 * schedules. For example, consider a KMS key that has automatic key rotation enabled with a
 * rotation period of 730 days. If the key is scheduled to automatically rotate on April 14,
 * 2024, and you perform an on-demand rotation on April 10, 2024, the key will automatically
 * rotate, as scheduled, on April 14, 2024 and every 730 days thereafter.
 *
 * You can perform on-demand key rotation a maximum of 25
 * times per KMS key. You can use the KMS console to view the number of
 * remaining on-demand rotations available for a KMS key.
 *
 * You can use GetKeyRotationStatus to identify any in progress on-demand
 * rotations. You can use ListKeyRotations to identify the date that completed
 * on-demand rotations were performed. You can monitor rotation of the key material for your KMS
 * keys in CloudTrail and Amazon CloudWatch.
 *
 * On-demand key rotation is supported only on symmetric encryption KMS keys. You cannot
 * perform on-demand rotation of asymmetric KMS keys, HMAC KMS keys, or KMS keys in a
 * custom key store. When you initiate on-demand key rotation on a symmetric encryption KMS key
 * with imported key material, you must have already imported new key material and that
 * key material's state should be `PENDING_ROTATION`. Use the
 * `ListKeyRotations` operation to check the state of all key materials associated
 * with a KMS key. To perform on-demand rotation of a set of related multi-Region keys, import
 * new key material in the primary Region key, import the same key material in each replica
 * Region key, and invoke the on-demand rotation on the primary Region key.
 *
 * You cannot initiate on-demand rotation of Amazon Web Services managed KMS keys. KMS
 * always rotates the key material of Amazon Web Services managed keys every year. Rotation of Amazon Web Services owned KMS
 * keys is managed by the Amazon Web Services service that owns the key.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:RotateKeyOnDemand (key policy)
 *
 * **Related operations:**
 *
 * - EnableKeyRotation
 *
 * - DisableKeyRotation
 *
 * - GetKeyRotationStatus
 *
 * - ImportKeyMaterial
 *
 * - ListKeyRotations
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const rotateKeyOnDemand: API.OperationMethod<
  RotateKeyOnDemandRequest & RegionInput,
  RotateKeyOnDemandResponse,
  RotateKeyOnDemandError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(496, __c62, 0) as any as S.Schema<RotateKeyOnDemandRequest>,
  output: __S(40, __c5, 0) as any as S.Schema<RotateKeyOnDemandResponse>,
  errors: [
    ConflictException,
    DependencyTimeoutException,
    DisabledException,
    InvalidArnException,
    KMSInternalException,
    KMSInvalidStateException,
    LimitExceededException,
    NotFoundException,
    UnsupportedOperationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RotateKeyOnDemand",
  telemetry: TELEMETRY,
  span: "RotateKeyOnDemand",
}));

export type ScheduleKeyDeletionError =
  | DependencyTimeoutException
  | InvalidArnException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Schedules the deletion of a KMS key. By default, KMS applies a waiting period of 30
 * days, but you can specify a waiting period of 7-30 days. When this operation is successful,
 * the key state of the KMS key changes to `PendingDeletion` and the key can't be used
 * in any cryptographic operations. It remains in this state for the duration of the waiting
 * period. Before the waiting period ends, you can use CancelKeyDeletion to
 * cancel the deletion of the KMS key. After the waiting period ends, KMS deletes the KMS key,
 * its key material, and all KMS data associated with it, including all aliases that refer to
 * it.
 *
 * Deleting a KMS key is a destructive and potentially dangerous operation. When a KMS key
 * is deleted, all data that was encrypted under the KMS key is unrecoverable. (The only
 * exception is a multi-Region replica key, or an asymmetric or HMAC KMS key with
 * imported key material.) To prevent the use of a KMS key without deleting it, use
 * DisableKey.
 *
 * You can schedule the deletion of a multi-Region primary key and its replica keys at any
 * time. However, KMS will not delete a multi-Region primary key with existing replica keys. If
 * you schedule the deletion of a primary key with replicas, its key state changes to
 * `PendingReplicaDeletion` and it cannot be replicated or used in cryptographic
 * operations. This status can continue indefinitely. When the last of its replicas keys is
 * deleted (not just scheduled), the key state of the primary key changes to
 * `PendingDeletion` and its waiting period (`PendingWindowInDays`)
 * begins. For details, see Deleting multi-Region keys in
 * the *Key Management Service Developer Guide*.
 *
 * When KMS deletes a KMS key from an CloudHSM
 * key store, it makes a best effort to delete the associated key material from the
 * associated CloudHSM cluster. However, you might need to manually delete the orphaned key
 * material from the cluster and its backups. Deleting a KMS key from an external key
 * store has no effect on the associated external key. However, for both types of
 * custom key stores, deleting a KMS key is destructive and irreversible. You cannot decrypt
 * ciphertext encrypted under the KMS key by using only its associated external key or CloudHSM key.
 * Also, you cannot recreate a KMS key in an external key store by creating a new KMS key with
 * the same key material.
 *
 * For more information about scheduling a KMS key for deletion, see Deleting KMS keys in the
 * *Key Management Service Developer Guide*.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:ScheduleKeyDeletion (key
 * policy)
 *
 * **Related operations**
 *
 * - CancelKeyDeletion
 *
 * - DisableKey
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const scheduleKeyDeletion: API.OperationMethod<
  ScheduleKeyDeletionRequest & RegionInput,
  ScheduleKeyDeletionResponse,
  ScheduleKeyDeletionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(504, __c63, 0) as any as S.Schema<ScheduleKeyDeletionRequest>,
  output: __S(505, __c63, 1) as any as S.Schema<ScheduleKeyDeletionResponse>,
  errors: [
    DependencyTimeoutException,
    InvalidArnException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ScheduleKeyDeletion",
  telemetry: TELEMETRY,
  span: "ScheduleKeyDeletion",
}));

export type SignError =
  | DependencyTimeoutException
  | DisabledException
  | DryRunOperationException
  | InvalidGrantTokenException
  | InvalidKeyUsageException
  | KeyUnavailableException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Creates a digital
 * signature for a message or message digest by using the private key in an asymmetric
 * signing KMS key. To verify the signature, use the Verify operation, or use
 * the public key in the same asymmetric KMS key outside of KMS. For information about asymmetric KMS keys, see Asymmetric KMS keys in the *Key Management Service Developer Guide*.
 *
 * Digital signatures are generated and verified by using asymmetric key pair, such as an
 * RSA, ECC, or ML-DSA pair that is represented by an asymmetric KMS key. The key owner (or an
 * authorized user) uses their private key to sign a message. Anyone with the public key can
 * verify that the message was signed with that particular private key and that the message
 * hasn't changed since it was signed.
 *
 * To use the `Sign` operation, provide the following information:
 *
 * - Use the `KeyId` parameter to identify an asymmetric KMS key with a
 * `KeyUsage` value of `SIGN_VERIFY`. To get the
 * `KeyUsage` value of a KMS key, use the DescribeKey
 * operation. The caller must have `kms:Sign` permission on the KMS key.
 *
 * - Use the `Message` parameter to specify the message or message digest to
 * sign. You can submit messages of up to 4096 bytes. To sign a larger message, generate a
 * hash digest of the message, and then provide the hash digest in the `Message`
 * parameter. To indicate whether the message is a full message, a digest, an ML-DSA
 * EXTERNAL_MU, or an Ed25519ph pre-hash, use the `MessageType` parameter.
 *
 * - Choose a signing algorithm that is compatible with the KMS key.
 *
 * When signing a message, be sure to record the KMS key and the signing algorithm. This
 * information is required to verify the signature.
 *
 * Best practices recommend that you limit the time during which any signature is
 * effective. This deters an attack where the actor uses a signed message to establish validity
 * repeatedly or long after the message is superseded. Signatures do not include a timestamp,
 * but you can include a timestamp in the signed message to help you detect when its time to
 * refresh the signature.
 *
 * To verify the signature that this operation generates, use the Verify
 * operation. Or use the GetPublicKey operation to download the public key and
 * then use the public key to verify the signature outside of KMS.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: Yes. To perform this operation with a KMS key in a different Amazon Web Services account, specify
 * the key ARN or alias ARN in the value of the `KeyId` parameter.
 *
 * **Required permissions**: kms:Sign (key policy)
 *
 * **Related operations**: Verify
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const sign: API.OperationMethod<
  SignRequest & RegionInput,
  SignResponse,
  SignError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c64, 0) as any as S.Schema<SignRequest>,
  output: __S(513, __c64, 1) as any as S.Schema<SignResponse>,
  errors: [
    DependencyTimeoutException,
    DisabledException,
    DryRunOperationException,
    InvalidGrantTokenException,
    InvalidKeyUsageException,
    KeyUnavailableException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "Sign",
  telemetry: TELEMETRY,
  span: "Sign",
}));

export type TagResourceError =
  | InvalidArnException
  | KMSInternalException
  | KMSInvalidStateException
  | LimitExceededException
  | NotFoundException
  | TagException
  | CommonErrors;
/**
 * Adds or edits tags on a customer managed key.
 *
 * Tagging or untagging a KMS key can allow or deny permission to the KMS key. For details, see ABAC for KMS in the *Key Management Service Developer Guide*.
 *
 * Each tag consists of a tag key and a tag value, both of which are case-sensitive strings.
 * The tag value can be an empty (null) string. To add a tag, specify a new tag key and a tag
 * value. To edit a tag, specify an existing tag key and a new tag value.
 *
 * You can use this operation to tag a customer managed key, but you
 * cannot tag an Amazon Web Services managed key, an Amazon Web Services owned key, a custom key store,
 * or an alias.
 *
 * You can also add tags to a KMS key while creating it (CreateKey) or
 * replicating it (ReplicateKey).
 *
 * For information about using tags in KMS, see Tagging keys. For general information about
 * tags, including the format and syntax, see Tagging Amazon Web Services resources in the Amazon
 * Web Services General Reference.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:TagResource (key policy)
 *
 * **Related operations**
 *
 * - CreateKey
 *
 * - ListResourceTags
 *
 * - ReplicateKey
 *
 * - UntagResource
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(520, __c65, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<TagResourceResponse>,
  errors: [
    InvalidArnException,
    KMSInternalException,
    KMSInvalidStateException,
    LimitExceededException,
    NotFoundException,
    TagException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagResource",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type UntagResourceError =
  | InvalidArnException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | TagException
  | CommonErrors;
/**
 * Deletes tags from a customer managed key. To delete a
 * tag, specify the tag key and the KMS key.
 *
 * Tagging or untagging a KMS key can allow or deny permission to the KMS key. For details, see ABAC for KMS in the *Key Management Service Developer Guide*.
 *
 * When it succeeds, the `UntagResource` operation doesn't return any output.
 * Also, if the specified tag key isn't found on the KMS key, it doesn't throw an exception or
 * return a response. To confirm that the operation worked, use the ListResourceTags operation.
 *
 * For information about using tags in KMS, see Tagging keys. For general information about
 * tags, including the format and syntax, see Tagging Amazon Web Services resources in the Amazon
 * Web Services General Reference.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:UntagResource (key policy)
 *
 * **Related operations**
 *
 * - CreateKey
 *
 * - ListResourceTags
 *
 * - ReplicateKey
 *
 * - TagResource
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(528, __c66, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<UntagResourceResponse>,
  errors: [
    InvalidArnException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
    TagException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateAliasError =
  | DependencyTimeoutException
  | KMSInternalException
  | KMSInvalidStateException
  | LimitExceededException
  | NotFoundException
  | CommonErrors;
/**
 * Associates an existing KMS alias with a different KMS key. Each alias is associated with
 * only one KMS key at a time, although a KMS key can have multiple aliases. The alias and the
 * KMS key must be in the same Amazon Web Services account and Region.
 *
 * Adding, deleting, or updating an alias can allow or deny permission to the KMS key. For details, see ABAC for KMS in the *Key Management Service Developer Guide*.
 *
 * The current and new KMS key must be the same type (both symmetric or both asymmetric or
 * both HMAC), and they must have the same key usage. This restriction prevents errors in code
 * that uses aliases. If you must assign an alias to a different type of KMS key, use DeleteAlias to delete the old alias and CreateAlias to create
 * a new alias.
 *
 * You cannot use `UpdateAlias` to change an alias name. To change an alias name,
 * use DeleteAlias to delete the old alias and CreateAlias to
 * create a new alias.
 *
 * Because an alias is not a property of a KMS key, you can create, update, and delete the
 * aliases of a KMS key without affecting the KMS key. Also, aliases do not appear in the
 * response from the DescribeKey operation. To get the aliases of all KMS keys
 * in the account, use the ListAliases operation.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**
 *
 * - kms:UpdateAlias on
 * the alias (IAM policy).
 *
 * - kms:UpdateAlias on
 * the current KMS key (key policy).
 *
 * - kms:UpdateAlias on
 * the new KMS key (key policy).
 *
 * For details, see Controlling access to aliases in the
 * *Key Management Service Developer Guide*.
 *
 * **Related operations:**
 *
 * - CreateAlias
 *
 * - DeleteAlias
 *
 * - ListAliases
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const updateAlias: API.OperationMethod<
  UpdateAliasRequest & RegionInput,
  UpdateAliasResponse,
  UpdateAliasError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(536, __c67, 0) as any as S.Schema<UpdateAliasRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<UpdateAliasResponse>,
  errors: [
    DependencyTimeoutException,
    KMSInternalException,
    KMSInvalidStateException,
    LimitExceededException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAlias",
  telemetry: TELEMETRY,
  span: "UpdateAlias",
}));

export type UpdateCustomKeyStoreError =
  | CloudHsmClusterInvalidConfigurationException
  | CloudHsmClusterNotActiveException
  | CloudHsmClusterNotFoundException
  | CloudHsmClusterNotRelatedException
  | CustomKeyStoreInvalidStateException
  | CustomKeyStoreNameInUseException
  | CustomKeyStoreNotFoundException
  | KMSInternalException
  | XksProxyIncorrectAuthenticationCredentialException
  | XksProxyInvalidConfigurationException
  | XksProxyInvalidResponseException
  | XksProxyUriEndpointInUseException
  | XksProxyUriInUseException
  | XksProxyUriUnreachableException
  | XksProxyVpcEndpointServiceInUseException
  | XksProxyVpcEndpointServiceInvalidConfigurationException
  | XksProxyVpcEndpointServiceNotFoundException
  | CommonErrors;
/**
 * Changes the properties of a custom key store. You can use this operation to change the
 * properties of an CloudHSM key store or an external key store.
 *
 * Use the required `CustomKeyStoreId` parameter to identify the custom key store.
 * Use the remaining optional parameters to change its properties. This operation does not return
 * any property values. To verify the updated property values, use the DescribeCustomKeyStores operation.
 *
 * This operation is part of the custom key stores feature in KMS, which
 * combines the convenience and extensive integration of KMS with the isolation and control of a
 * key store that you own and manage.
 *
 * When updating the properties of an external key store, verify that the updated settings
 * connect your key store, via the external key store proxy, to the same external key manager
 * as the previous settings, or to a backup or snapshot of the external key manager with the
 * same cryptographic keys. If the updated connection settings fail, you can fix them and
 * retry, although an extended delay might disrupt Amazon Web Services services. However, if KMS
 * permanently loses its access to cryptographic keys, ciphertext encrypted under those keys is
 * unrecoverable.
 *
 * For external key stores:
 *
 * Some external key managers provide a simpler method for updating an external key store.
 * For details, see your external key manager documentation.
 *
 * When updating an external key store in the KMS console, you can upload a JSON-based
 * proxy configuration file with the desired values. You cannot upload the proxy configuration
 * file to the `UpdateCustomKeyStore` operation. However, you can use the file to
 * help you determine the correct values for the `UpdateCustomKeyStore`
 * parameters.
 *
 * For an CloudHSM key store, you can use this operation to change the custom key store friendly
 * name (`NewCustomKeyStoreName`), to tell KMS about a change to the
 * `kmsuser` crypto user password (`KeyStorePassword`), or to associate
 * the custom key store with a different, but related, CloudHSM cluster
 * (`CloudHsmClusterId`). To update most properties of an CloudHSM key store, the
 * `ConnectionState` of the CloudHSM key store must be `DISCONNECTED`.
 * However, you can update the `CustomKeyStoreName` of an AWS CloudHSM key store
 * when it is in the `CONNECTED` or `DISCONNECTED` state.
 *
 * For an external key store, you can use this operation to change the custom key store
 * friendly name (`NewCustomKeyStoreName`), or to tell KMS about a change to the
 * external key store proxy authentication credentials
 * (`XksProxyAuthenticationCredential`), connection method
 * (`XksProxyConnectivity`), external proxy endpoint
 * (`XksProxyUriEndpoint`) and path (`XksProxyUriPath`). For external key
 * stores with an `XksProxyConnectivity` of `VPC_ENDPOINT_SERVICE`, you can
 * also update the Amazon VPC endpoint service name (`XksProxyVpcEndpointServiceName`). To
 * update most properties of an external key store, the `ConnectionState` of the
 * external key store must be `DISCONNECTED`. However, you can update the
 * `CustomKeyStoreName`, `XksProxyAuthenticationCredential`, and
 * `XksProxyUriPath` of an external key store when it is in the CONNECTED or
 * DISCONNECTED state.
 *
 * If your update requires a `DISCONNECTED` state, before using
 * `UpdateCustomKeyStore`, use the DisconnectCustomKeyStore
 * operation to disconnect the custom key store. After the `UpdateCustomKeyStore`
 * operation completes, use the ConnectCustomKeyStore to reconnect the custom
 * key store. To find the `ConnectionState` of the custom key store, use the DescribeCustomKeyStores operation.
 *
 * Before updating the custom key store, verify that the new values allow KMS to connect
 * the custom key store to its backing key store. For example, before you change the
 * `XksProxyUriPath` value, verify that the external key store proxy is reachable at
 * the new path.
 *
 * If the operation succeeds, it returns a JSON object with no
 * properties.
 *
 * **Cross-account use**: No. You cannot perform this operation on a custom key store in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:UpdateCustomKeyStore (IAM policy)
 *
 * **Related operations:**
 *
 * - ConnectCustomKeyStore
 *
 * - CreateCustomKeyStore
 *
 * - DeleteCustomKeyStore
 *
 * - DescribeCustomKeyStores
 *
 * - DisconnectCustomKeyStore
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const updateCustomKeyStore: API.OperationMethod<
  UpdateCustomKeyStoreRequest & RegionInput,
  UpdateCustomKeyStoreResponse,
  UpdateCustomKeyStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c68, 0) as any as S.Schema<UpdateCustomKeyStoreRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<UpdateCustomKeyStoreResponse>,
  errors: [
    CloudHsmClusterInvalidConfigurationException,
    CloudHsmClusterNotActiveException,
    CloudHsmClusterNotFoundException,
    CloudHsmClusterNotRelatedException,
    CustomKeyStoreInvalidStateException,
    CustomKeyStoreNameInUseException,
    CustomKeyStoreNotFoundException,
    KMSInternalException,
    XksProxyIncorrectAuthenticationCredentialException,
    XksProxyInvalidConfigurationException,
    XksProxyInvalidResponseException,
    XksProxyUriEndpointInUseException,
    XksProxyUriInUseException,
    XksProxyUriUnreachableException,
    XksProxyVpcEndpointServiceInUseException,
    XksProxyVpcEndpointServiceInvalidConfigurationException,
    XksProxyVpcEndpointServiceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateCustomKeyStore",
  telemetry: TELEMETRY,
  span: "UpdateCustomKeyStore",
}));

export type UpdateKeyDescriptionError =
  | DependencyTimeoutException
  | InvalidArnException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Updates the description of a KMS key. To see the description of a KMS key, use DescribeKey.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: No. You cannot perform this operation on a KMS key in a different Amazon Web Services account.
 *
 * **Required permissions**: kms:UpdateKeyDescription (key policy)
 *
 * **Related operations**
 *
 * - CreateKey
 *
 * - DescribeKey
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const updateKeyDescription: API.OperationMethod<
  UpdateKeyDescriptionRequest & RegionInput,
  UpdateKeyDescriptionResponse,
  UpdateKeyDescriptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<UpdateKeyDescriptionRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<UpdateKeyDescriptionResponse>,
  errors: [
    DependencyTimeoutException,
    InvalidArnException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateKeyDescription",
  telemetry: TELEMETRY,
  span: "UpdateKeyDescription",
}));

export type UpdatePrimaryRegionError =
  | DisabledException
  | InvalidArnException
  | KMSInternalException
  | KMSInvalidStateException
  | NotFoundException
  | UnsupportedOperationException
  | CommonErrors;
/**
 * Changes the primary key of a multi-Region key.
 *
 * This operation changes the replica key in the specified Region to a primary key and
 * changes the former primary key to a replica key. For example, suppose you have a primary key
 * in `us-east-1` and a replica key in `eu-west-2`. If you run
 * `UpdatePrimaryRegion` with a `PrimaryRegion` value of
 * `eu-west-2`, the primary key is now the key in `eu-west-2`, and the
 * key in `us-east-1` becomes a replica key. For details, see Change the primary key in a
 * set of multi-Region keys in the *Key Management Service Developer Guide*.
 *
 * This operation supports *multi-Region keys*, an KMS feature that lets you create multiple
 * interoperable KMS keys in different Amazon Web Services Regions. Because these KMS keys have the same key ID, key
 * material, and other metadata, you can use them interchangeably to encrypt data in one Amazon Web Services Region and decrypt
 * it in a different Amazon Web Services Region without re-encrypting the data or making a cross-Region call. For more information about multi-Region keys, see Multi-Region keys in KMS in the *Key Management Service Developer Guide*.
 *
 * The *primary key* of a multi-Region key is the source for properties
 * that are always shared by primary and replica keys, including the key material, key ID, key spec, key usage, key material
 * origin, and automatic
 * key rotation. It's the only key that can be replicated. You cannot delete the primary
 * key until all replica keys are deleted.
 *
 * The key ID and primary Region that you specify uniquely identify the replica key that will
 * become the primary key. The primary Region must already have a replica key. This operation
 * does not create a KMS key in the specified Region. To find the replica keys, use the DescribeKey operation on the primary key or any replica key. To create a replica
 * key, use the ReplicateKey operation.
 *
 * You can run this operation while using the affected multi-Region keys in cryptographic
 * operations. This operation should not delay, interrupt, or cause failures in cryptographic
 * operations.
 *
 * Even after this operation completes, the process of updating the primary Region might
 * still be in progress for a few more seconds. Operations such as `DescribeKey` might
 * display both the old and new primary keys as replicas. The old and new primary keys have a
 * transient key state of `Updating`. The original key state is restored when the
 * update is complete. While the key state is `Updating`, you can use the keys in
 * cryptographic operations, but you cannot replicate the new primary key or perform certain
 * management operations, such as enabling or disabling these keys. For details about the
 * `Updating` key state, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * This operation does not return any output. To verify that primary key is changed, use the
 * DescribeKey operation.
 *
 * **Cross-account use**: No. You cannot use this operation in a
 * different Amazon Web Services account.
 *
 * **Required permissions**:
 *
 * - `kms:UpdatePrimaryRegion` on the current primary key (in the primary key's
 * Region). Include this permission primary key's key policy.
 *
 * - `kms:UpdatePrimaryRegion` on the current replica key (in the replica key's
 * Region). Include this permission in the replica key's key policy.
 *
 * **Related operations**
 *
 * - CreateKey
 *
 * - ReplicateKey
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const updatePrimaryRegion: API.OperationMethod<
  UpdatePrimaryRegionRequest & RegionInput,
  UpdatePrimaryRegionResponse,
  UpdatePrimaryRegionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8, __c1, 0) as any as S.Schema<UpdatePrimaryRegionRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<UpdatePrimaryRegionResponse>,
  errors: [
    DisabledException,
    InvalidArnException,
    KMSInternalException,
    KMSInvalidStateException,
    NotFoundException,
    UnsupportedOperationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdatePrimaryRegion",
  telemetry: TELEMETRY,
  span: "UpdatePrimaryRegion",
}));

export type VerifyError =
  | DependencyTimeoutException
  | DisabledException
  | DryRunOperationException
  | InvalidGrantTokenException
  | InvalidKeyUsageException
  | KeyUnavailableException
  | KMSInternalException
  | KMSInvalidSignatureException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Verifies a digital signature that was generated by the Sign operation.
 *
 * Verification confirms that an authorized user signed the message with the specified KMS
 * key and signing algorithm, and the message hasn't changed since it was signed. If the
 * signature is verified, the value of the `SignatureValid` field in the response is
 * `True`. If the signature verification fails, the `Verify` operation
 * fails with an `KMSInvalidSignatureException` exception.
 *
 * A digital signature is generated by using the private key in an asymmetric KMS key. The
 * signature is verified by using the public key in the same asymmetric KMS key.
 * For information about asymmetric KMS keys, see Asymmetric KMS keys in the *Key Management Service Developer Guide*.
 *
 * To use the `Verify` operation, specify the same asymmetric KMS key, message,
 * and signing algorithm that were used to produce the signature. The message type does not need
 * to be the same as the one used for signing, but it must indicate whether the value of the
 * `Message` parameter should be hashed as part of the verification process.
 *
 * You can also verify the digital signature by using the public key of the KMS key outside
 * of KMS. Use the GetPublicKey operation to download the public key in the
 * asymmetric KMS key and then use the public key to verify the signature outside of KMS. The
 * advantage of using the `Verify` operation is that it is performed within KMS. As
 * a result, it's easy to call, the operation is performed within the FIPS boundary, it is logged
 * in CloudTrail, and you can use key policy and IAM policy to determine who is authorized to use
 * the KMS key to verify signatures.
 *
 * To verify a signature outside of KMS with an SM2 public key (China Regions only), you
 * must specify the distinguishing ID. By default, KMS uses `1234567812345678` as
 * the distinguishing ID. For more information, see Offline
 * verification with SM2 key pairs.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: Yes. To perform this operation with a KMS key in a different Amazon Web Services account, specify
 * the key ARN or alias ARN in the value of the `KeyId` parameter.
 *
 * **Required permissions**: kms:Verify (key policy)
 *
 * **Related operations**: Sign
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const verify: API.OperationMethod<
  VerifyRequest & RegionInput,
  VerifyResponse,
  VerifyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(16, __c2, 0) as any as S.Schema<VerifyRequest>,
  output: __S(17, __c2, 1) as any as S.Schema<VerifyResponse>,
  errors: [
    DependencyTimeoutException,
    DisabledException,
    DryRunOperationException,
    InvalidGrantTokenException,
    InvalidKeyUsageException,
    KeyUnavailableException,
    KMSInternalException,
    KMSInvalidSignatureException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "Verify",
  telemetry: TELEMETRY,
  span: "Verify",
}));

export type VerifyMacError =
  | DisabledException
  | DryRunOperationException
  | InvalidGrantTokenException
  | InvalidKeyUsageException
  | KeyUnavailableException
  | KMSInternalException
  | KMSInvalidMacException
  | KMSInvalidStateException
  | NotFoundException
  | CommonErrors;
/**
 * Verifies the hash-based message authentication code (HMAC) for a specified message, HMAC
 * KMS key, and MAC algorithm. To verify the HMAC, `VerifyMac` computes an HMAC using
 * the message, HMAC KMS key, and MAC algorithm that you specify, and compares the computed HMAC
 * to the HMAC that you specify. If the HMACs are identical, the verification succeeds;
 * otherwise, it fails. Verification indicates that the message hasn't changed since the HMAC was
 * calculated, and the specified key was used to generate and verify the HMAC.
 *
 * HMAC KMS keys and the HMAC algorithms that KMS uses conform to industry standards
 * defined in RFC 2104.
 *
 * This operation is part of KMS support for HMAC KMS keys. For details, see
 * HMAC keys in KMS in the
 * *Key Management Service Developer Guide*.
 *
 * The KMS key that you use for this operation must be in a compatible key state. For
 * details, see Key states of KMS keys in the *Key Management Service Developer Guide*.
 *
 * **Cross-account use**: Yes. To perform this operation with a KMS key in a different Amazon Web Services account, specify
 * the key ARN or alias ARN in the value of the `KeyId` parameter.
 *
 * **Required permissions**: kms:VerifyMac (key policy)
 *
 * **Related operations**: GenerateMac
 *
 * **Eventual consistency**: The KMS API follows an eventual consistency model.
 * For more information, see KMS eventual consistency.
 */
export const verifyMac: API.OperationMethod<
  VerifyMacRequest & RegionInput,
  VerifyMacResponse,
  VerifyMacError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(24, __c3, 0) as any as S.Schema<VerifyMacRequest>,
  output: __S(25, __c3, 1) as any as S.Schema<VerifyMacResponse>,
  errors: [
    DisabledException,
    DryRunOperationException,
    InvalidGrantTokenException,
    InvalidKeyUsageException,
    KeyUnavailableException,
    KMSInternalException,
    KMSInvalidMacException,
    KMSInvalidStateException,
    NotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "VerifyMac",
  telemetry: TELEMETRY,
  span: "VerifyMac",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String, Description: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateKeyDescriptionRequest" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String, PrimaryRegion: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdatePrimaryRegionRequest" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.String,
          Message: SensitiveBlob,
          MessageType: S.optional(S.String),
          Signature: T.Blob,
          SigningAlgorithm: S.String,
          GrantTokens: S.optional(__S(104, __c13, 0)),
          DryRun: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "VerifyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.optional(S.String),
          SignatureValid: S.optional(S.Boolean),
          SigningAlgorithm: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "VerifyResponse" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Message: SensitiveBlob,
          KeyId: S.String,
          MacAlgorithm: S.String,
          Mac: T.Blob,
          GrantTokens: S.optional(__S(104, __c13, 0)),
          DryRun: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "VerifyMacRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.optional(S.String),
          MacValid: S.optional(S.Boolean),
          MacAlgorithm: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "VerifyMacResponse" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CancelKeyDeletionRequest" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ KeyId: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "CancelKeyDeletionResponse",
      });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CustomKeyStoreId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ConnectCustomKeyStoreRequest" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "ConnectCustomKeyStoreResponse",
      });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AliasName: S.String, TargetKeyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateAliasRequest" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CustomKeyStoreName: S.String,
          CloudHsmClusterId: S.optional(S.String),
          TrustAnchorCertificate: S.optional(S.String),
          KeyStorePassword: S.optional(SensitiveString),
          CustomKeyStoreType: S.optional(S.String),
          XksProxyUriEndpoint: S.optional(S.String),
          XksProxyUriPath: S.optional(S.String),
          XksProxyVpcEndpointServiceName: S.optional(S.String),
          XksProxyVpcEndpointServiceOwner: S.optional(S.String),
          XksProxyAuthenticationCredential: S.optional(__S(80, __c10, 0)),
          XksProxyConnectivity: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateCustomKeyStoreRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ CustomKeyStoreId: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "CreateCustomKeyStoreResponse" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccessKeyId: SensitiveString, RawSecretAccessKey: SensitiveString }),
      ).annotate({ identifier: "XksProxyAuthenticationCredentialType" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.String,
          GranteePrincipal: S.optional(S.String),
          RetiringPrincipal: S.optional(S.String),
          Operations: __S(96, __c12, 0),
          Constraints: S.optional(__S(120, __c15, 0)),
          GrantTokens: S.optional(__S(104, __c13, 0)),
          Name: S.optional(S.String),
          DryRun: S.optional(S.Boolean),
          GranteeServicePrincipal: S.optional(S.String),
          RetiringServicePrincipal: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateGrantRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ GrantToken: S.optional(S.String), GrantId: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "CreateGrantResponse" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          EncryptionContextSubset: S.optional(__S(112, __c14, 0)),
          EncryptionContextEquals: S.optional(__S(112, __c14, 0)),
          SourceArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "GrantConstraints" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Policy: S.optional(S.String),
          Description: S.optional(S.String),
          KeyUsage: S.optional(S.String),
          CustomerMasterKeySpec: S.optional(S.String),
          KeySpec: S.optional(S.String),
          Origin: S.optional(S.String),
          CustomKeyStoreId: S.optional(S.String),
          BypassPolicyLockoutSafetyCheck: S.optional(S.Boolean),
          Tags: S.optional(__S(153, __c19, 1)),
          MultiRegion: S.optional(S.Boolean),
          XksKeyId: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateKeyRequest" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyMetadata: S.optional(__S(148, __c18, 4)) }).pipe(ns),
      ).annotate({ identifier: "CreateKeyResponse" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Arn: S.optional(S.String), Region: S.optional(S.String) }),
      ).annotate({ identifier: "MultiRegionKey" });
    case 1:
      return S.Array(__S(144, __c18, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          MultiRegionKeyType: S.optional(S.String),
          PrimaryKey: S.optional(__S(144, __c18, 0)),
          ReplicaKeys: S.optional(__S(145, __c18, 1)),
        }),
      ).annotate({ identifier: "MultiRegionConfiguration" });
    case 3:
      return S.suspend(() => S.Struct({ Id: S.optional(S.String) })).annotate({
        identifier: "XksKeyConfigurationType",
      });
    case 4:
      return S.suspend(() =>
        S.Struct({
          AWSAccountId: S.optional(S.String),
          KeyId: S.String,
          Arn: S.optional(S.String),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Enabled: S.optional(S.Boolean),
          Description: S.optional(S.String),
          KeyUsage: S.optional(S.String),
          KeyState: S.optional(S.String),
          DeletionDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ValidTo: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Origin: S.optional(S.String),
          CustomKeyStoreId: S.optional(S.String),
          CloudHsmClusterId: S.optional(S.String),
          ExpirationModel: S.optional(S.String),
          KeyManager: S.optional(S.String),
          CustomerMasterKeySpec: S.optional(S.String),
          KeySpec: S.optional(S.String),
          EncryptionAlgorithms: S.optional(__S(96, __c12, 0)),
          SigningAlgorithms: S.optional(__S(96, __c12, 0)),
          KeyAgreementAlgorithms: S.optional(__S(96, __c12, 0)),
          EncapsulationAlgorithms: S.optional(__S(96, __c12, 0)),
          MultiRegion: S.optional(S.Boolean),
          MultiRegionConfiguration: S.optional(__S(146, __c18, 2)),
          PendingDeletionWindowInDays: S.optional(S.Number),
          MacAlgorithms: S.optional(__S(96, __c12, 0)),
          XksKeyConfiguration: S.optional(__S(147, __c18, 3)),
          CurrentKeyMaterialId: S.optional(S.String),
        }),
      ).annotate({ identifier: "KeyMetadata" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ TagKey: S.String, TagValue: S.String })).annotate({
        identifier: "Tag",
      });
    case 1:
      return S.Array(__S(152, __c19, 0));
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.String,
          SharedSecretCiphertextBlob: T.Blob,
          EncapsulationAlgorithm: S.String,
          GrantTokens: S.optional(__S(104, __c13, 0)),
          DryRun: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DecapsulateRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.optional(S.String),
          SharedSecret: S.optional(SensitiveBlob),
          EncapsulationAlgorithm: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DecapsulateResponse" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CiphertextBlob: S.optional(T.Blob),
          EncryptionContext: S.optional(__S(112, __c14, 0)),
          GrantTokens: S.optional(__S(104, __c13, 0)),
          KeyId: S.optional(S.String),
          EncryptionAlgorithm: S.optional(S.String),
          Recipient: S.optional(__S(176, __c22, 0)),
          DryRun: S.optional(S.Boolean),
          DryRunModifiers: S.optional(__S(96, __c12, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DecryptRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.optional(S.String),
          Plaintext: S.optional(SensitiveBlob),
          EncryptionAlgorithm: S.optional(S.String),
          CiphertextForRecipient: S.optional(T.Blob),
          KeyMaterialId: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DecryptResponse" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          KeyEncryptionAlgorithm: S.optional(S.String),
          AttestationDocument: S.optional(T.Blob),
        }),
      ).annotate({ identifier: "RecipientInfo" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AliasName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteAliasRequest" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CustomKeyStoreId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteCustomKeyStoreRequest" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String, KeyMaterialId: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteImportedKeyMaterialRequest" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.optional(S.String), KeyMaterialId: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "DeleteImportedKeyMaterialResponse" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.String,
          KeyAgreementAlgorithm: S.String,
          PublicKey: T.Blob,
          GrantTokens: S.optional(__S(104, __c13, 0)),
          DryRun: S.optional(S.Boolean),
          Recipient: S.optional(__S(176, __c22, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeriveSharedSecretRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.optional(S.String),
          SharedSecret: S.optional(SensitiveBlob),
          CiphertextForRecipient: S.optional(T.Blob),
          KeyAgreementAlgorithm: S.optional(S.String),
          KeyOrigin: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DeriveSharedSecretResponse" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CustomKeyStoreId: S.optional(S.String),
          CustomKeyStoreName: S.optional(S.String),
          Limit: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeCustomKeyStoresRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Connectivity: S.optional(S.String),
          AccessKeyId: S.optional(SensitiveString),
          UriEndpoint: S.optional(S.String),
          UriPath: S.optional(S.String),
          VpcEndpointServiceName: S.optional(S.String),
          VpcEndpointServiceOwner: S.optional(S.String),
        }),
      ).annotate({ identifier: "XksProxyConfigurationType" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          CustomKeyStoreId: S.optional(S.String),
          CustomKeyStoreName: S.optional(S.String),
          CloudHsmClusterId: S.optional(S.String),
          TrustAnchorCertificate: S.optional(S.String),
          ConnectionState: S.optional(S.String),
          ConnectionErrorCode: S.optional(S.String),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CustomKeyStoreType: S.optional(S.String),
          XksProxyConfiguration: S.optional(__S(225, __c28, 1)),
        }),
      ).annotate({ identifier: "CustomKeyStoresListEntry" });
    case 3:
      return S.Array(__S(226, __c28, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          CustomKeyStores: S.optional(__S(227, __c28, 3)),
          NextMarker: S.optional(S.String),
          Truncated: S.optional(S.Boolean),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeCustomKeyStoresResponse" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String, GrantTokens: S.optional(__S(104, __c13, 0)) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeKeyRequest" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisableKeyRequest" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisableKeyRotationRequest" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CustomKeyStoreId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisconnectCustomKeyStoreRequest" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "EnableKeyRequest" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String, RotationPeriodInDays: S.optional(S.Number) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "EnableKeyRotationRequest" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.String,
          EncapsulationAlgorithm: S.String,
          GrantTokens: S.optional(__S(104, __c13, 0)),
          DryRun: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "EncapsulateRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.optional(S.String),
          SharedSecret: S.optional(SensitiveBlob),
          SharedSecretCiphertextBlob: S.optional(T.Blob),
          EncapsulationAlgorithm: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "EncapsulateResponse" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.String,
          Plaintext: SensitiveBlob,
          EncryptionContext: S.optional(__S(112, __c14, 0)),
          GrantTokens: S.optional(__S(104, __c13, 0)),
          EncryptionAlgorithm: S.optional(S.String),
          DryRun: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "EncryptRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CiphertextBlob: S.optional(T.Blob),
          KeyId: S.optional(S.String),
          EncryptionAlgorithm: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "EncryptResponse" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.String,
          EncryptionContext: S.optional(__S(112, __c14, 0)),
          NumberOfBytes: S.optional(S.Number),
          KeySpec: S.optional(S.String),
          GrantTokens: S.optional(__S(104, __c13, 0)),
          Recipient: S.optional(__S(176, __c22, 0)),
          DryRun: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GenerateDataKeyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CiphertextBlob: S.optional(T.Blob),
          Plaintext: S.optional(SensitiveBlob),
          KeyId: S.optional(S.String),
          CiphertextForRecipient: S.optional(T.Blob),
          KeyMaterialId: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GenerateDataKeyResponse" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          EncryptionContext: S.optional(__S(112, __c14, 0)),
          KeyId: S.String,
          KeyPairSpec: S.String,
          GrantTokens: S.optional(__S(104, __c13, 0)),
          Recipient: S.optional(__S(176, __c22, 0)),
          DryRun: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GenerateDataKeyPairRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PrivateKeyCiphertextBlob: S.optional(T.Blob),
          PrivateKeyPlaintext: S.optional(SensitiveBlob),
          PublicKey: S.optional(T.Blob),
          KeyId: S.optional(S.String),
          KeyPairSpec: S.optional(S.String),
          CiphertextForRecipient: S.optional(T.Blob),
          KeyMaterialId: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GenerateDataKeyPairResponse" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          EncryptionContext: S.optional(__S(112, __c14, 0)),
          KeyId: S.String,
          KeyPairSpec: S.String,
          GrantTokens: S.optional(__S(104, __c13, 0)),
          DryRun: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GenerateDataKeyPairWithoutPlaintextRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PrivateKeyCiphertextBlob: S.optional(T.Blob),
          PublicKey: S.optional(T.Blob),
          KeyId: S.optional(S.String),
          KeyPairSpec: S.optional(S.String),
          KeyMaterialId: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GenerateDataKeyPairWithoutPlaintextResponse" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.String,
          EncryptionContext: S.optional(__S(112, __c14, 0)),
          KeySpec: S.optional(S.String),
          NumberOfBytes: S.optional(S.Number),
          GrantTokens: S.optional(__S(104, __c13, 0)),
          DryRun: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GenerateDataKeyWithoutPlaintextRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CiphertextBlob: S.optional(T.Blob),
          KeyId: S.optional(S.String),
          KeyMaterialId: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GenerateDataKeyWithoutPlaintextResponse" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Message: SensitiveBlob,
          KeyId: S.String,
          MacAlgorithm: S.String,
          GrantTokens: S.optional(__S(104, __c13, 0)),
          DryRun: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GenerateMacRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Mac: S.optional(T.Blob),
          MacAlgorithm: S.optional(S.String),
          KeyId: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GenerateMacResponse" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NumberOfBytes: S.optional(S.Number),
          CustomKeyStoreId: S.optional(S.String),
          Recipient: S.optional(__S(176, __c22, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GenerateRandomRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Plaintext: S.optional(SensitiveBlob),
          CiphertextForRecipient: S.optional(T.Blob),
        }).pipe(ns),
      ).annotate({ identifier: "GenerateRandomResponse" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetKeyLastUsageRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Operation: S.optional(S.String),
          Timestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CloudTrailEventId: S.optional(S.String),
          KmsRequestId: S.optional(S.String),
        }),
      ).annotate({ identifier: "KeyLastUsageData" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.optional(S.String),
          KeyLastUsage: S.optional(__S(345, __c43, 1)),
          TrackingStartDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          KeyCreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }).pipe(ns),
      ).annotate({ identifier: "GetKeyLastUsageResponse" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String, PolicyName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetKeyPolicyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Policy: S.optional(S.String), PolicyName: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "GetKeyPolicyResponse" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetKeyRotationStatusRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          KeyRotationEnabled: S.optional(S.Boolean),
          KeyId: S.optional(S.String),
          RotationPeriodInDays: S.optional(S.Number),
          NextRotationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          OnDemandRotationStartDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }).pipe(ns),
      ).annotate({ identifier: "GetKeyRotationStatusResponse" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String, WrappingAlgorithm: S.String, WrappingKeySpec: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetParametersForImportRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.optional(S.String),
          ImportToken: S.optional(T.Blob),
          PublicKey: S.optional(SensitiveBlob),
          ParametersValidTo: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }).pipe(ns),
      ).annotate({ identifier: "GetParametersForImportResponse" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String, GrantTokens: S.optional(__S(104, __c13, 0)) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetPublicKeyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.optional(S.String),
          PublicKey: S.optional(T.Blob),
          CustomerMasterKeySpec: S.optional(S.String),
          KeySpec: S.optional(S.String),
          KeyUsage: S.optional(S.String),
          EncryptionAlgorithms: S.optional(__S(96, __c12, 0)),
          SigningAlgorithms: S.optional(__S(96, __c12, 0)),
          KeyAgreementAlgorithms: S.optional(__S(96, __c12, 0)),
          EncapsulationAlgorithms: S.optional(__S(96, __c12, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "GetPublicKeyResponse" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.String,
          ImportToken: T.Blob,
          EncryptedKeyMaterial: T.Blob,
          ValidTo: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ExpirationModel: S.optional(S.String),
          ImportType: S.optional(S.String),
          KeyMaterialDescription: S.optional(S.String),
          KeyMaterialId: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ImportKeyMaterialRequest" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.optional(S.String),
          Limit: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAliasesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AliasName: S.optional(S.String),
          AliasArn: S.optional(S.String),
          TargetKeyId: S.optional(S.String),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastUpdatedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "AliasListEntry" });
    case 2:
      return S.Array(__S(393, __c49, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Aliases: S.optional(__S(394, __c49, 2)),
          NextMarker: S.optional(S.String),
          Truncated: S.optional(S.Boolean),
        }).pipe(ns),
      ).annotate({ identifier: "ListAliasesResponse" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Limit: S.optional(S.Number),
          Marker: S.optional(S.String),
          KeyId: S.String,
          GrantId: S.optional(S.String),
          GranteePrincipal: S.optional(S.String),
          GranteeServicePrincipal: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListGrantsRequest" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.optional(S.String),
          GrantId: S.optional(S.String),
          Name: S.optional(S.String),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          GranteePrincipal: S.optional(S.String),
          RetiringPrincipal: S.optional(S.String),
          IssuingAccount: S.optional(S.String),
          Operations: S.optional(__S(96, __c12, 0)),
          Constraints: S.optional(__S(120, __c15, 0)),
          GranteeServicePrincipal: S.optional(S.String),
          RetiringServicePrincipal: S.optional(S.String),
        }),
      ).annotate({ identifier: "GrantListEntry" });
    case 1:
      return S.Array(__S(408, __c51, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Grants: S.optional(__S(409, __c51, 1)),
          NextMarker: S.optional(S.String),
          Truncated: S.optional(S.Boolean),
        }).pipe(ns),
      ).annotate({ identifier: "ListGrantsResponse" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.String,
          Limit: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListKeyPoliciesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PolicyNames: S.optional(__S(104, __c13, 0)),
          NextMarker: S.optional(S.String),
          Truncated: S.optional(S.Boolean),
        }).pipe(ns),
      ).annotate({ identifier: "ListKeyPoliciesResponse" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.String,
          IncludeKeyMaterial: S.optional(S.String),
          Limit: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListKeyRotationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.optional(S.String),
          KeyMaterialId: S.optional(S.String),
          KeyMaterialDescription: S.optional(S.String),
          ImportState: S.optional(S.String),
          KeyMaterialState: S.optional(S.String),
          ExpirationModel: S.optional(S.String),
          ValidTo: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          RotationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          RotationType: S.optional(S.String),
        }),
      ).annotate({ identifier: "RotationsListEntry" });
    case 2:
      return S.Array(__S(425, __c53, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Rotations: S.optional(__S(426, __c53, 2)),
          NextMarker: S.optional(S.String),
          Truncated: S.optional(S.Boolean),
        }).pipe(ns),
      ).annotate({ identifier: "ListKeyRotationsResponse" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Limit: S.optional(S.Number),
          Marker: S.optional(S.String),
          ResourceOwners: S.optional(__S(96, __c12, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListKeysRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ KeyId: S.optional(S.String), KeyArn: S.optional(S.String) }),
      ).annotate({ identifier: "KeyListEntry" });
    case 2:
      return S.Array(__S(433, __c54, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Keys: S.optional(__S(434, __c54, 2)),
          NextMarker: S.optional(S.String),
          Truncated: S.optional(S.Boolean),
        }).pipe(ns),
      ).annotate({ identifier: "ListKeysResponse" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.String,
          Limit: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListResourceTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Tags: S.optional(__S(153, __c19, 1)),
          NextMarker: S.optional(S.String),
          Truncated: S.optional(S.Boolean),
        }).pipe(ns),
      ).annotate({ identifier: "ListResourceTagsResponse" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Limit: S.optional(S.Number),
          Marker: S.optional(S.String),
          RetiringPrincipal: S.optional(S.String),
          RetiringServicePrincipal: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListRetirableGrantsRequest" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.String,
          PolicyName: S.optional(S.String),
          Policy: S.String,
          BypassPolicyLockoutSafetyCheck: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "PutKeyPolicyRequest" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CiphertextBlob: S.optional(T.Blob),
          SourceEncryptionContext: S.optional(__S(112, __c14, 0)),
          SourceKeyId: S.optional(S.String),
          DestinationKeyId: S.String,
          DestinationEncryptionContext: S.optional(__S(112, __c14, 0)),
          SourceEncryptionAlgorithm: S.optional(S.String),
          DestinationEncryptionAlgorithm: S.optional(S.String),
          GrantTokens: S.optional(__S(104, __c13, 0)),
          DryRun: S.optional(S.Boolean),
          DryRunModifiers: S.optional(__S(96, __c12, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ReEncryptRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CiphertextBlob: S.optional(T.Blob),
          SourceKeyId: S.optional(S.String),
          KeyId: S.optional(S.String),
          SourceEncryptionAlgorithm: S.optional(S.String),
          DestinationEncryptionAlgorithm: S.optional(S.String),
          SourceKeyMaterialId: S.optional(S.String),
          DestinationKeyMaterialId: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ReEncryptResponse" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.String,
          ReplicaRegion: S.String,
          Policy: S.optional(S.String),
          BypassPolicyLockoutSafetyCheck: S.optional(S.Boolean),
          Description: S.optional(S.String),
          Tags: S.optional(__S(153, __c19, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ReplicateKeyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ReplicaKeyMetadata: S.optional(__S(148, __c18, 4)),
          ReplicaPolicy: S.optional(S.String),
          ReplicaTags: S.optional(__S(153, __c19, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "ReplicateKeyResponse" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GrantToken: S.optional(S.String),
          KeyId: S.optional(S.String),
          GrantId: S.optional(S.String),
          DryRun: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RetireGrantRequest" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String, GrantId: S.String, DryRun: S.optional(S.Boolean) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "RevokeGrantRequest" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "RotateKeyOnDemandRequest" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String, PendingWindowInDays: S.optional(S.Number) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ScheduleKeyDeletionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.optional(S.String),
          DeletionDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          KeyState: S.optional(S.String),
          PendingWindowInDays: S.optional(S.Number),
        }).pipe(ns),
      ).annotate({ identifier: "ScheduleKeyDeletionResponse" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.String,
          Message: SensitiveBlob,
          MessageType: S.optional(S.String),
          GrantTokens: S.optional(__S(104, __c13, 0)),
          SigningAlgorithm: S.String,
          DryRun: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SignRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          KeyId: S.optional(S.String),
          Signature: S.optional(T.Blob),
          SigningAlgorithm: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "SignResponse" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String, Tags: __S(153, __c19, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagResourceRequest" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ KeyId: S.String, TagKeys: __S(104, __c13, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagResourceRequest" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AliasName: S.String, TargetKeyId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateAliasRequest" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CustomKeyStoreId: S.String,
          NewCustomKeyStoreName: S.optional(S.String),
          KeyStorePassword: S.optional(SensitiveString),
          CloudHsmClusterId: S.optional(S.String),
          XksProxyUriEndpoint: S.optional(S.String),
          XksProxyUriPath: S.optional(S.String),
          XksProxyVpcEndpointServiceName: S.optional(S.String),
          XksProxyVpcEndpointServiceOwner: S.optional(S.String),
          XksProxyAuthenticationCredential: S.optional(__S(80, __c10, 0)),
          XksProxyConnectivity: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateCustomKeyStoreRequest" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
