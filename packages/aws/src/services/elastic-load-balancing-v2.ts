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
const ns = /*@__PURE__*/ T.XmlNamespace(
  "http://elasticloadbalancing.amazonaws.com/doc/2015-12-01/",
);
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "Elastic Load Balancing v2",
  serviceShapeName: "ElasticLoadBalancing_v10",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "elasticloadbalancing" });
const ver = /*@__PURE__*/ T.ServiceVersion("2015-12-01");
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
              `https://elasticloadbalancing-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            if (_.getAttr(PartitionResult, "name") === "aws-us-gov") {
              return e(`https://elasticloadbalancing.${Region}.amazonaws.com`);
            }
            return e(
              `https://elasticloadbalancing-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            );
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(
              `https://elasticloadbalancing.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(
          `https://elasticloadbalancing.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
        );
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://elasticloadbalancing.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "ElasticLoadBalancingv2",
  service: "ElasticLoadBalancingv2",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class AllocationIdNotFoundException
  extends /*@__PURE__*/ S.TaggedError<AllocationIdNotFoundException>()(
    "AllocationIdNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "AllocationIdNotFound", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class ALPNPolicyNotSupportedException
  extends /*@__PURE__*/ S.TaggedError<ALPNPolicyNotSupportedException>()(
    "ALPNPolicyNotSupportedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ALPNPolicyNotFound", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class AvailabilityZoneNotSupportedException
  extends /*@__PURE__*/ S.TaggedError<AvailabilityZoneNotSupportedException>()(
    "AvailabilityZoneNotSupportedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "AvailabilityZoneNotSupported",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class CaCertificatesBundleNotFoundException
  extends /*@__PURE__*/ S.TaggedError<CaCertificatesBundleNotFoundException>()(
    "CaCertificatesBundleNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "CaCertificatesBundleNotFound",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class CapacityDecreaseRequestsLimitExceededException
  extends /*@__PURE__*/ S.TaggedError<CapacityDecreaseRequestsLimitExceededException>()(
    "CapacityDecreaseRequestsLimitExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "CapacityDecreaseRequestLimitExceeded",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class CapacityReservationPendingException
  extends /*@__PURE__*/ S.TaggedError<CapacityReservationPendingException>()(
    "CapacityReservationPendingException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "CapacityReservationPending", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class CapacityUnitsLimitExceededException
  extends /*@__PURE__*/ S.TaggedError<CapacityUnitsLimitExceededException>()(
    "CapacityUnitsLimitExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "CapacityUnitsLimitExceeded", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class CertificateNotFoundException
  extends /*@__PURE__*/ S.TaggedError<CertificateNotFoundException>()(
    "CertificateNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "CertificateNotFound", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DeleteAssociationSameAccountException
  extends /*@__PURE__*/ S.TaggedError<DeleteAssociationSameAccountException>()(
    "DeleteAssociationSameAccountException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DeleteAssociationSameAccount",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DuplicateListenerException
  extends /*@__PURE__*/ S.TaggedError<DuplicateListenerException>()(
    "DuplicateListenerException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DuplicateListener", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DuplicateLoadBalancerNameException
  extends /*@__PURE__*/ S.TaggedError<DuplicateLoadBalancerNameException>()(
    "DuplicateLoadBalancerNameException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DuplicateLoadBalancerName", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DuplicateTagKeysException
  extends /*@__PURE__*/ S.TaggedError<DuplicateTagKeysException>()(
    "DuplicateTagKeysException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DuplicateTagKeys", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DuplicateTargetGroupNameException
  extends /*@__PURE__*/ S.TaggedError<DuplicateTargetGroupNameException>()(
    "DuplicateTargetGroupNameException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DuplicateTargetGroupName", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DuplicateTrustStoreNameException
  extends /*@__PURE__*/ S.TaggedError<DuplicateTrustStoreNameException>()(
    "DuplicateTrustStoreNameException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DuplicateTrustStoreName", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class HealthUnavailableException
  extends /*@__PURE__*/ S.TaggedError<HealthUnavailableException>()(
    "HealthUnavailableException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "HealthUnavailable", httpResponseCode: 500 }),
      /*@__PURE__*/ T.HttpError(500),
    ),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class IncompatibleProtocolsException
  extends /*@__PURE__*/ S.TaggedError<IncompatibleProtocolsException>()(
    "IncompatibleProtocolsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "IncompatibleProtocols", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InsufficientCapacityException
  extends /*@__PURE__*/ S.TaggedError<InsufficientCapacityException>()(
    "InsufficientCapacityException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InsufficientCapacity", httpResponseCode: 500 }),
      /*@__PURE__*/ T.HttpError(500),
    ),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class InvalidCaCertificatesBundleException
  extends /*@__PURE__*/ S.TaggedError<InvalidCaCertificatesBundleException>()(
    "InvalidCaCertificatesBundleException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidCaCertificatesBundle", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidConfigurationRequestException
  extends /*@__PURE__*/ S.TaggedError<InvalidConfigurationRequestException>()(
    "InvalidConfigurationRequestException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidConfigurationRequest", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidLoadBalancerActionException
  extends /*@__PURE__*/ S.TaggedError<InvalidLoadBalancerActionException>()(
    "InvalidLoadBalancerActionException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidLoadBalancerAction", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidRevocationContentException
  extends /*@__PURE__*/ S.TaggedError<InvalidRevocationContentException>()(
    "InvalidRevocationContentException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidRevocationContent", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidSchemeException
  extends /*@__PURE__*/ S.TaggedError<InvalidSchemeException>()(
    "InvalidSchemeException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidScheme", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidSecurityGroupException
  extends /*@__PURE__*/ S.TaggedError<InvalidSecurityGroupException>()(
    "InvalidSecurityGroupException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidSecurityGroup", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidSubnetException
  extends /*@__PURE__*/ S.TaggedError<InvalidSubnetException>()(
    "InvalidSubnetException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidSubnet", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidTargetException
  extends /*@__PURE__*/ S.TaggedError<InvalidTargetException>()(
    "InvalidTargetException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidTarget", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class ListenerNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ListenerNotFoundException>()(
    "ListenerNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ListenerNotFound", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class LoadBalancerNotFoundException
  extends /*@__PURE__*/ S.TaggedError<LoadBalancerNotFoundException>()(
    "LoadBalancerNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "LoadBalancerNotFound", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class OperationNotPermittedException
  extends /*@__PURE__*/ S.TaggedError<OperationNotPermittedException>()(
    "OperationNotPermittedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "OperationNotPermitted", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class PriorityInUseException
  extends /*@__PURE__*/ S.TaggedError<PriorityInUseException>()(
    "PriorityInUseException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "PriorityInUse", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class PriorRequestNotCompleteException
  extends /*@__PURE__*/ S.TaggedError<PriorRequestNotCompleteException>()(
    "PriorRequestNotCompleteException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "PriorRequestNotComplete", httpResponseCode: 429 }),
      /*@__PURE__*/ T.HttpError(429),
    ),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class ResourceInUseException
  extends /*@__PURE__*/ S.TaggedError<ResourceInUseException>()(
    "ResourceInUseException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ResourceInUse", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ResourceNotFound", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class RevocationContentNotFoundException
  extends /*@__PURE__*/ S.TaggedError<RevocationContentNotFoundException>()(
    "RevocationContentNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "RevocationContentNotFound", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class RevocationIdNotFoundException
  extends /*@__PURE__*/ S.TaggedError<RevocationIdNotFoundException>()(
    "RevocationIdNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "RevocationIdNotFound", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class RuleNotFoundException
  extends /*@__PURE__*/ S.TaggedError<RuleNotFoundException>()(
    "RuleNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "RuleNotFound", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class SSLPolicyNotFoundException
  extends /*@__PURE__*/ S.TaggedError<SSLPolicyNotFoundException>()(
    "SSLPolicyNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "SSLPolicyNotFound", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class SubnetNotFoundException
  extends /*@__PURE__*/ S.TaggedError<SubnetNotFoundException>()(
    "SubnetNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "SubnetNotFound", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class TargetGroupAssociationLimitException
  extends /*@__PURE__*/ S.TaggedError<TargetGroupAssociationLimitException>()(
    "TargetGroupAssociationLimitException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TargetGroupAssociationLimit", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class TargetGroupNotFoundException
  extends /*@__PURE__*/ S.TaggedError<TargetGroupNotFoundException>()(
    "TargetGroupNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TargetGroupNotFound", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class TooManyActionsException
  extends /*@__PURE__*/ S.TaggedError<TooManyActionsException>()(
    "TooManyActionsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TooManyActions", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class TooManyCertificatesException
  extends /*@__PURE__*/ S.TaggedError<TooManyCertificatesException>()(
    "TooManyCertificatesException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TooManyCertificates", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class TooManyListenersException
  extends /*@__PURE__*/ S.TaggedError<TooManyListenersException>()(
    "TooManyListenersException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TooManyListeners", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class TooManyLoadBalancersException
  extends /*@__PURE__*/ S.TaggedError<TooManyLoadBalancersException>()(
    "TooManyLoadBalancersException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TooManyLoadBalancers", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class TooManyRegistrationsForTargetIdException
  extends /*@__PURE__*/ S.TaggedError<TooManyRegistrationsForTargetIdException>()(
    "TooManyRegistrationsForTargetIdException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "TooManyRegistrationsForTargetId",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class TooManyRulesException
  extends /*@__PURE__*/ S.TaggedError<TooManyRulesException>()(
    "TooManyRulesException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TooManyRules", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class TooManyTagsException
  extends /*@__PURE__*/ S.TaggedError<TooManyTagsException>()(
    "TooManyTagsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TooManyTags", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class TooManyTargetGroupsException
  extends /*@__PURE__*/ S.TaggedError<TooManyTargetGroupsException>()(
    "TooManyTargetGroupsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TooManyTargetGroups", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class TooManyTargetsException
  extends /*@__PURE__*/ S.TaggedError<TooManyTargetsException>()(
    "TooManyTargetsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TooManyTargets", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class TooManyTrustStoreRevocationEntriesException
  extends /*@__PURE__*/ S.TaggedError<TooManyTrustStoreRevocationEntriesException>()(
    "TooManyTrustStoreRevocationEntriesException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "TooManyTrustStoreRevocationEntries",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class TooManyTrustStoresException
  extends /*@__PURE__*/ S.TaggedError<TooManyTrustStoresException>()(
    "TooManyTrustStoresException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TooManyTrustStores", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class TooManyUniqueTargetGroupsPerLoadBalancerException
  extends /*@__PURE__*/ S.TaggedError<TooManyUniqueTargetGroupsPerLoadBalancerException>()(
    "TooManyUniqueTargetGroupsPerLoadBalancerException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "TooManyUniqueTargetGroupsPerLoadBalancer",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class TrustStoreAssociationNotFoundException
  extends /*@__PURE__*/ S.TaggedError<TrustStoreAssociationNotFoundException>()(
    "TrustStoreAssociationNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "AssociationNotFound", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class TrustStoreInUseException
  extends /*@__PURE__*/ S.TaggedError<TrustStoreInUseException>()(
    "TrustStoreInUseException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TrustStoreInUse", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class TrustStoreNotFoundException
  extends /*@__PURE__*/ S.TaggedError<TrustStoreNotFoundException>()(
    "TrustStoreNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TrustStoreNotFound", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class TrustStoreNotReadyException
  extends /*@__PURE__*/ S.TaggedError<TrustStoreNotReadyException>()(
    "TrustStoreNotReadyException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TrustStoreNotReady", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class UnsupportedProtocolException
  extends /*@__PURE__*/ S.TaggedError<UnsupportedProtocolException>()(
    "UnsupportedProtocolException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "UnsupportedProtocol", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export type ListenerArn = string;
export type CertificateArn = string;
export type Default = boolean;
export interface Certificate {
  CertificateArn?: string | undefined;
  IsDefault?: boolean | undefined;
}
export type CertificateList = Certificate[];
export interface AddListenerCertificatesInput {
  ListenerArn?: string | undefined;
  Certificates?: Certificate[] | undefined;
}
export interface AddListenerCertificatesOutput {
  Certificates?: Certificate[] | undefined;
}
export type ResourceArn = string;
export type ResourceArns = string[];
export type TagKey = string;
export type TagValue = string;
export interface Tag {
  Key?: string | undefined;
  Value?: string | undefined;
}
export type TagList = Tag[];
export interface AddTagsInput {
  ResourceArns?: string[] | undefined;
  Tags?: Tag[] | undefined;
}
export interface AddTagsOutput {}
export type TrustStoreArn = string;
export type S3Bucket = string;
export type S3Key = string;
export type S3ObjectVersion = string;
export type RevocationType = "CRL" | (string & {});
export interface RevocationContent {
  S3Bucket?: string | undefined;
  S3Key?: string | undefined;
  S3ObjectVersion?: string | undefined;
  RevocationType?: RevocationType | undefined;
}
export type RevocationContents = RevocationContent[];
export interface AddTrustStoreRevocationsInput {
  TrustStoreArn?: string | undefined;
  RevocationContents?: RevocationContent[] | undefined;
}
export type RevocationId = number;
export type NumberOfRevokedEntries = number;
export interface TrustStoreRevocation {
  TrustStoreArn?: string | undefined;
  RevocationId?: number | undefined;
  RevocationType?: RevocationType | undefined;
  NumberOfRevokedEntries?: number | undefined;
}
export type TrustStoreRevocations = TrustStoreRevocation[];
export interface AddTrustStoreRevocationsOutput {
  TrustStoreRevocations?: TrustStoreRevocation[] | undefined;
}
export type LoadBalancerArn = string;
export type ProtocolEnum =
  | "HTTP"
  | "HTTPS"
  | "TCP"
  | "TLS"
  | "UDP"
  | "TCP_UDP"
  | "GENEVE"
  | "QUIC"
  | "TCP_QUIC"
  | (string & {});
export type Port = number;
export type SslPolicyName = string;
export type ActionTypeEnum =
  | "forward"
  | "authenticate-oidc"
  | "authenticate-cognito"
  | "redirect"
  | "fixed-response"
  | "jwt-validation"
  | (string & {});
export type TargetGroupArn = string;
export type AuthenticateOidcActionIssuer = string;
export type AuthenticateOidcActionAuthorizationEndpoint = string;
export type AuthenticateOidcActionTokenEndpoint = string;
export type AuthenticateOidcActionUserInfoEndpoint = string;
export type AuthenticateOidcActionClientId = string;
export type AuthenticateOidcActionClientSecret = string;
export type AuthenticateOidcActionSessionCookieName = string;
export type AuthenticateOidcActionScope = string;
export type AuthenticateOidcActionSessionTimeout = number;
export type AuthenticateOidcActionAuthenticationRequestParamName = string;
export type AuthenticateOidcActionAuthenticationRequestParamValue = string;
export type AuthenticateOidcActionAuthenticationRequestExtraParams = {
  [key: string]: string | undefined;
};
export type AuthenticateOidcActionConditionalBehaviorEnum =
  | "deny"
  | "allow"
  | "authenticate"
  | (string & {});
export type AuthenticateOidcActionUseExistingClientSecret = boolean;
export interface AuthenticateOidcActionConfig {
  Issuer?: string | undefined;
  AuthorizationEndpoint?: string | undefined;
  TokenEndpoint?: string | undefined;
  UserInfoEndpoint?: string | undefined;
  ClientId?: string | undefined;
  ClientSecret?: string | redacted.Redacted<string> | undefined;
  SessionCookieName?: string | undefined;
  Scope?: string | undefined;
  SessionTimeout?: number | undefined;
  AuthenticationRequestExtraParams?: { [key: string]: string | undefined } | undefined;
  OnUnauthenticatedRequest?: AuthenticateOidcActionConditionalBehaviorEnum | undefined;
  UseExistingClientSecret?: boolean | undefined;
}
export type AuthenticateCognitoActionUserPoolArn = string;
export type AuthenticateCognitoActionUserPoolClientId = string;
export type AuthenticateCognitoActionUserPoolDomain = string;
export type AuthenticateCognitoActionSessionCookieName = string;
export type AuthenticateCognitoActionScope = string;
export type AuthenticateCognitoActionSessionTimeout = number;
export type AuthenticateCognitoActionAuthenticationRequestParamName = string;
export type AuthenticateCognitoActionAuthenticationRequestParamValue = string;
export type AuthenticateCognitoActionAuthenticationRequestExtraParams = {
  [key: string]: string | undefined;
};
export type AuthenticateCognitoActionConditionalBehaviorEnum =
  | "deny"
  | "allow"
  | "authenticate"
  | (string & {});
export interface AuthenticateCognitoActionConfig {
  UserPoolArn?: string | undefined;
  UserPoolClientId?: string | undefined;
  UserPoolDomain?: string | undefined;
  SessionCookieName?: string | undefined;
  Scope?: string | undefined;
  SessionTimeout?: number | undefined;
  AuthenticationRequestExtraParams?: { [key: string]: string | undefined } | undefined;
  OnUnauthenticatedRequest?: AuthenticateCognitoActionConditionalBehaviorEnum | undefined;
}
export type ActionOrder = number;
export type RedirectActionProtocol = string;
export type RedirectActionPort = string;
export type RedirectActionHost = string;
export type RedirectActionPath = string;
export type RedirectActionQuery = string;
export type RedirectActionStatusCodeEnum = "HTTP_301" | "HTTP_302" | (string & {});
export interface RedirectActionConfig {
  Protocol?: string | undefined;
  Port?: string | undefined;
  Host?: string | undefined;
  Path?: string | undefined;
  Query?: string | undefined;
  StatusCode?: RedirectActionStatusCodeEnum | undefined;
}
export type FixedResponseActionMessage = string;
export type FixedResponseActionStatusCode = string;
export type FixedResponseActionContentType = string;
export interface FixedResponseActionConfig {
  MessageBody?: string | undefined;
  StatusCode?: string | undefined;
  ContentType?: string | undefined;
}
export type TargetGroupWeight = number;
export interface TargetGroupTuple {
  TargetGroupArn?: string | undefined;
  Weight?: number | undefined;
}
export type TargetGroupList = TargetGroupTuple[];
export type TargetGroupStickinessEnabled = boolean;
export type TargetGroupStickinessDurationSeconds = number;
export interface TargetGroupStickinessConfig {
  Enabled?: boolean | undefined;
  DurationSeconds?: number | undefined;
}
export interface ForwardActionConfig {
  TargetGroups?: TargetGroupTuple[] | undefined;
  TargetGroupStickinessConfig?: TargetGroupStickinessConfig | undefined;
}
export type JwtValidationActionJwksEndpoint = string;
export type JwtValidationActionIssuer = string;
export type JwtValidationActionAdditionalClaimFormatEnum =
  | "single-string"
  | "string-array"
  | "space-separated-values"
  | (string & {});
export type JwtValidationActionAdditionalClaimName = string;
export type JwtValidationActionAdditionalClaimValue = string;
export type JwtValidationActionAdditionalClaimValues = string[];
export interface JwtValidationActionAdditionalClaim {
  Format?: JwtValidationActionAdditionalClaimFormatEnum | undefined;
  Name?: string | undefined;
  Values?: string[] | undefined;
}
export type JwtValidationActionAdditionalClaims = JwtValidationActionAdditionalClaim[];
export interface JwtValidationActionConfig {
  JwksEndpoint?: string | undefined;
  Issuer?: string | undefined;
  AdditionalClaims?: JwtValidationActionAdditionalClaim[] | undefined;
}
export interface Action {
  Type?: ActionTypeEnum | undefined;
  TargetGroupArn?: string | undefined;
  AuthenticateOidcConfig?: AuthenticateOidcActionConfig | undefined;
  AuthenticateCognitoConfig?: AuthenticateCognitoActionConfig | undefined;
  Order?: number | undefined;
  RedirectConfig?: RedirectActionConfig | undefined;
  FixedResponseConfig?: FixedResponseActionConfig | undefined;
  ForwardConfig?: ForwardActionConfig | undefined;
  JwtValidationConfig?: JwtValidationActionConfig | undefined;
}
export type Actions = Action[];
export type AlpnPolicyValue = string;
export type AlpnPolicyName = string[];
export type Mode = string;
export type IgnoreClientCertificateExpiry = boolean;
export type TrustStoreAssociationStatusEnum = "active" | "removed" | (string & {});
export type AdvertiseTrustStoreCaNamesEnum = "on" | "off" | (string & {});
export type ClientCertificateIdentityFilterField =
  | "subject-cn"
  | "subject-ou"
  | "san-dns"
  | "san-uri"
  | (string & {});
export type ClientCertificateIdentityFilterAction = "accept" | (string & {});
export type ClientCertificateIdentityFilterMatchType = "exact" | "prefix" | (string & {});
export type ClientCertificateIdentityFilterValue = string;
export interface ClientCertificateIdentityFilter {
  Field?: ClientCertificateIdentityFilterField | undefined;
  Action?: ClientCertificateIdentityFilterAction | undefined;
  MatchType?: ClientCertificateIdentityFilterMatchType | undefined;
  Value?: string | undefined;
}
export type ClientCertificateIdentityFilters = ClientCertificateIdentityFilter[];
export interface MutualAuthenticationAttributes {
  Mode?: string | undefined;
  TrustStoreArn?: string | undefined;
  IgnoreClientCertificateExpiry?: boolean | undefined;
  TrustStoreAssociationStatus?: TrustStoreAssociationStatusEnum | undefined;
  AdvertiseTrustStoreCaNames?: AdvertiseTrustStoreCaNamesEnum | undefined;
  ClientCertificateIdentityFilters?: ClientCertificateIdentityFilter[] | undefined;
}
export interface CreateListenerInput {
  LoadBalancerArn?: string | undefined;
  Protocol?: ProtocolEnum | undefined;
  Port?: number | undefined;
  SslPolicy?: string | undefined;
  Certificates?: Certificate[] | undefined;
  DefaultActions?: Action[] | undefined;
  AlpnPolicy?: string[] | undefined;
  Tags?: Tag[] | undefined;
  MutualAuthentication?: MutualAuthenticationAttributes | undefined;
}
export interface Listener {
  ListenerArn?: string | undefined;
  LoadBalancerArn?: string | undefined;
  Port?: number | undefined;
  Protocol?: ProtocolEnum | undefined;
  Certificates?: Certificate[] | undefined;
  SslPolicy?: string | undefined;
  DefaultActions?: Action[] | undefined;
  AlpnPolicy?: string[] | undefined;
  MutualAuthentication?: MutualAuthenticationAttributes | undefined;
}
export type Listeners = Listener[];
export interface CreateListenerOutput {
  Listeners?:
    | (Listener & {
        DefaultActions: (Action & {
          Type: ActionTypeEnum;
          AuthenticateOidcConfig: AuthenticateOidcActionConfig & {
            Issuer: AuthenticateOidcActionIssuer;
            AuthorizationEndpoint: AuthenticateOidcActionAuthorizationEndpoint;
            TokenEndpoint: AuthenticateOidcActionTokenEndpoint;
            UserInfoEndpoint: AuthenticateOidcActionUserInfoEndpoint;
            ClientId: AuthenticateOidcActionClientId;
          };
          AuthenticateCognitoConfig: AuthenticateCognitoActionConfig & {
            UserPoolArn: AuthenticateCognitoActionUserPoolArn;
            UserPoolClientId: AuthenticateCognitoActionUserPoolClientId;
            UserPoolDomain: AuthenticateCognitoActionUserPoolDomain;
          };
          RedirectConfig: RedirectActionConfig & { StatusCode: RedirectActionStatusCodeEnum };
          FixedResponseConfig: FixedResponseActionConfig & {
            StatusCode: FixedResponseActionStatusCode;
          };
          JwtValidationConfig: JwtValidationActionConfig & {
            JwksEndpoint: JwtValidationActionJwksEndpoint;
            Issuer: JwtValidationActionIssuer;
            AdditionalClaims: (JwtValidationActionAdditionalClaim & {
              Format: JwtValidationActionAdditionalClaimFormatEnum;
              Name: JwtValidationActionAdditionalClaimName;
              Values: JwtValidationActionAdditionalClaimValues;
            })[];
          };
        })[];
        MutualAuthentication: MutualAuthenticationAttributes & {
          ClientCertificateIdentityFilters: (ClientCertificateIdentityFilter & {
            Field: ClientCertificateIdentityFilterField;
            Action: ClientCertificateIdentityFilterAction;
            MatchType: ClientCertificateIdentityFilterMatchType;
            Value: ClientCertificateIdentityFilterValue;
          })[];
        };
      })[]
    | undefined;
}
export type LoadBalancerName = string;
export type SubnetId = string;
export type Subnets = string[];
export type AllocationId = string;
export type PrivateIPv4Address = string;
export type IPv6Address = string;
export type SourceNatIpv6Prefix = string;
export interface SubnetMapping {
  SubnetId?: string | undefined;
  AllocationId?: string | undefined;
  PrivateIPv4Address?: string | undefined;
  IPv6Address?: string | undefined;
  SourceNatIpv6Prefix?: string | undefined;
}
export type SubnetMappings = SubnetMapping[];
export type SecurityGroupId = string;
export type SecurityGroups = string[];
export type LoadBalancerSchemeEnum = "internet-facing" | "internal" | (string & {});
export type LoadBalancerTypeEnum = "application" | "network" | "gateway" | (string & {});
export type IpAddressType = "ipv4" | "dualstack" | "dualstack-without-public-ipv4" | (string & {});
export type CustomerOwnedIpv4Pool = string;
export type EnablePrefixForIpv6SourceNatEnum = "on" | "off" | (string & {});
export type IpamPoolId = string;
export interface IpamPools {
  Ipv4IpamPoolId?: string | undefined;
}
export interface CreateLoadBalancerInput {
  Name?: string | undefined;
  Subnets?: string[] | undefined;
  SubnetMappings?: SubnetMapping[] | undefined;
  SecurityGroups?: string[] | undefined;
  Scheme?: LoadBalancerSchemeEnum | undefined;
  Tags?: Tag[] | undefined;
  Type?: LoadBalancerTypeEnum | undefined;
  IpAddressType?: IpAddressType | undefined;
  CustomerOwnedIpv4Pool?: string | undefined;
  EnablePrefixForIpv6SourceNat?: EnablePrefixForIpv6SourceNatEnum | undefined;
  IpamPools?: IpamPools | undefined;
}
export type DNSName = string;
export type CanonicalHostedZoneId = string;
export type CreatedTime = Date;
export type VpcId = string;
export type LoadBalancerStateEnum =
  | "active"
  | "provisioning"
  | "active_impaired"
  | "failed"
  | (string & {});
export type StateReason = string;
export interface LoadBalancerState {
  Code?: LoadBalancerStateEnum | undefined;
  Reason?: string | undefined;
}
export type ZoneName = string;
export type OutpostId = string;
export type IpAddress = string;
export interface LoadBalancerAddress {
  IpAddress?: string | undefined;
  AllocationId?: string | undefined;
  PrivateIPv4Address?: string | undefined;
  IPv6Address?: string | undefined;
}
export type LoadBalancerAddresses = LoadBalancerAddress[];
export type SourceNatIpv6Prefixes = string[];
export interface AvailabilityZone {
  ZoneName?: string | undefined;
  SubnetId?: string | undefined;
  OutpostId?: string | undefined;
  LoadBalancerAddresses?: LoadBalancerAddress[] | undefined;
  SourceNatIpv6Prefixes?: string[] | undefined;
}
export type AvailabilityZones = AvailabilityZone[];
export type EnforceSecurityGroupInboundRulesOnPrivateLinkTraffic = string;
export interface LoadBalancer {
  LoadBalancerArn?: string | undefined;
  DNSName?: string | undefined;
  CanonicalHostedZoneId?: string | undefined;
  CreatedTime?: Date | undefined;
  LoadBalancerName?: string | undefined;
  Scheme?: LoadBalancerSchemeEnum | undefined;
  VpcId?: string | undefined;
  State?: LoadBalancerState | undefined;
  Type?: LoadBalancerTypeEnum | undefined;
  AvailabilityZones?: AvailabilityZone[] | undefined;
  SecurityGroups?: string[] | undefined;
  IpAddressType?: IpAddressType | undefined;
  CustomerOwnedIpv4Pool?: string | undefined;
  EnforceSecurityGroupInboundRulesOnPrivateLinkTraffic?: string | undefined;
  EnablePrefixForIpv6SourceNat?: EnablePrefixForIpv6SourceNatEnum | undefined;
  IpamPools?: IpamPools | undefined;
}
export type LoadBalancers = LoadBalancer[];
export interface CreateLoadBalancerOutput {
  LoadBalancers?: LoadBalancer[] | undefined;
}
export type ConditionFieldName = string;
export type StringValue = string;
export type ListOfString = string[];
export interface HostHeaderConditionConfig {
  Values?: string[] | undefined;
  RegexValues?: string[] | undefined;
}
export interface PathPatternConditionConfig {
  Values?: string[] | undefined;
  RegexValues?: string[] | undefined;
}
export type HttpHeaderConditionName = string;
export interface HttpHeaderConditionConfig {
  HttpHeaderName?: string | undefined;
  Values?: string[] | undefined;
  RegexValues?: string[] | undefined;
}
export interface QueryStringKeyValuePair {
  Key?: string | undefined;
  Value?: string | undefined;
}
export type QueryStringKeyValuePairList = QueryStringKeyValuePair[];
export interface QueryStringConditionConfig {
  Values?: QueryStringKeyValuePair[] | undefined;
}
export interface HttpRequestMethodConditionConfig {
  Values?: string[] | undefined;
}
export type SourceIpAddressTypeEnum = "ipv4" | "ipv6" | (string & {});
export interface SourceIpConditionConfig {
  Values?: string[] | undefined;
  IpAddressType?: SourceIpAddressTypeEnum | undefined;
}
export interface RuleCondition {
  Field?: string | undefined;
  Values?: string[] | undefined;
  HostHeaderConfig?: HostHeaderConditionConfig | undefined;
  PathPatternConfig?: PathPatternConditionConfig | undefined;
  HttpHeaderConfig?: HttpHeaderConditionConfig | undefined;
  QueryStringConfig?: QueryStringConditionConfig | undefined;
  HttpRequestMethodConfig?: HttpRequestMethodConditionConfig | undefined;
  SourceIpConfig?: SourceIpConditionConfig | undefined;
  RegexValues?: string[] | undefined;
}
export type RuleConditionList = RuleCondition[];
export type RulePriority = number;
export type TransformTypeEnum = "host-header-rewrite" | "url-rewrite" | (string & {});
export interface RewriteConfig {
  Regex?: string | undefined;
  Replace?: string | undefined;
}
export type RewriteConfigList = RewriteConfig[];
export interface HostHeaderRewriteConfig {
  Rewrites?: RewriteConfig[] | undefined;
}
export interface UrlRewriteConfig {
  Rewrites?: RewriteConfig[] | undefined;
}
export interface RuleTransform {
  Type?: TransformTypeEnum | undefined;
  HostHeaderRewriteConfig?: HostHeaderRewriteConfig | undefined;
  UrlRewriteConfig?: UrlRewriteConfig | undefined;
}
export type RuleTransformList = RuleTransform[];
export interface CreateRuleInput {
  ListenerArn?: string | undefined;
  Conditions?: RuleCondition[] | undefined;
  Priority?: number | undefined;
  Actions?: Action[] | undefined;
  Tags?: Tag[] | undefined;
  Transforms?: RuleTransform[] | undefined;
}
export type RuleArn = string;
export type IsDefault = boolean;
export interface Rule {
  RuleArn?: string | undefined;
  Priority?: string | undefined;
  Conditions?: RuleCondition[] | undefined;
  Actions?: Action[] | undefined;
  IsDefault?: boolean | undefined;
  Transforms?: RuleTransform[] | undefined;
}
export type Rules = Rule[];
export interface CreateRuleOutput {
  Rules?:
    | (Rule & {
        Actions: (Action & {
          Type: ActionTypeEnum;
          AuthenticateOidcConfig: AuthenticateOidcActionConfig & {
            Issuer: AuthenticateOidcActionIssuer;
            AuthorizationEndpoint: AuthenticateOidcActionAuthorizationEndpoint;
            TokenEndpoint: AuthenticateOidcActionTokenEndpoint;
            UserInfoEndpoint: AuthenticateOidcActionUserInfoEndpoint;
            ClientId: AuthenticateOidcActionClientId;
          };
          AuthenticateCognitoConfig: AuthenticateCognitoActionConfig & {
            UserPoolArn: AuthenticateCognitoActionUserPoolArn;
            UserPoolClientId: AuthenticateCognitoActionUserPoolClientId;
            UserPoolDomain: AuthenticateCognitoActionUserPoolDomain;
          };
          RedirectConfig: RedirectActionConfig & { StatusCode: RedirectActionStatusCodeEnum };
          FixedResponseConfig: FixedResponseActionConfig & {
            StatusCode: FixedResponseActionStatusCode;
          };
          JwtValidationConfig: JwtValidationActionConfig & {
            JwksEndpoint: JwtValidationActionJwksEndpoint;
            Issuer: JwtValidationActionIssuer;
            AdditionalClaims: (JwtValidationActionAdditionalClaim & {
              Format: JwtValidationActionAdditionalClaimFormatEnum;
              Name: JwtValidationActionAdditionalClaimName;
              Values: JwtValidationActionAdditionalClaimValues;
            })[];
          };
        })[];
        Transforms: (RuleTransform & {
          Type: TransformTypeEnum;
          HostHeaderRewriteConfig: HostHeaderRewriteConfig & {
            Rewrites: (RewriteConfig & { Regex: StringValue; Replace: StringValue })[];
          };
          UrlRewriteConfig: UrlRewriteConfig & {
            Rewrites: (RewriteConfig & { Regex: StringValue; Replace: StringValue })[];
          };
        })[];
      })[]
    | undefined;
}
export type TargetGroupName = string;
export type ProtocolVersion = string;
export type HealthCheckPort = string;
export type HealthCheckEnabled = boolean;
export type Path = string;
export type HealthCheckIntervalSeconds = number;
export type HealthCheckTimeoutSeconds = number;
export type HealthCheckThresholdCount = number;
export type HttpCode = string;
export type GrpcCode = string;
export interface Matcher {
  HttpCode?: string | undefined;
  GrpcCode?: string | undefined;
}
export type TargetTypeEnum = "instance" | "ip" | "lambda" | "alb" | (string & {});
export type TargetGroupIpAddressTypeEnum = "ipv4" | "ipv6" | (string & {});
export type TargetControlPort = number;
export type QuicCidEncryptionEnabled = boolean;
export interface CreateTargetGroupInput {
  Name?: string | undefined;
  Protocol?: ProtocolEnum | undefined;
  ProtocolVersion?: string | undefined;
  Port?: number | undefined;
  VpcId?: string | undefined;
  HealthCheckProtocol?: ProtocolEnum | undefined;
  HealthCheckPort?: string | undefined;
  HealthCheckEnabled?: boolean | undefined;
  HealthCheckPath?: string | undefined;
  HealthCheckIntervalSeconds?: number | undefined;
  HealthCheckTimeoutSeconds?: number | undefined;
  HealthyThresholdCount?: number | undefined;
  UnhealthyThresholdCount?: number | undefined;
  Matcher?: Matcher | undefined;
  TargetType?: TargetTypeEnum | undefined;
  Tags?: Tag[] | undefined;
  IpAddressType?: TargetGroupIpAddressTypeEnum | undefined;
  TargetControlPort?: number | undefined;
  QuicCidEncryptionEnabled?: boolean | undefined;
}
export type LoadBalancerArns = string[];
export type QuicCidEncryptionSecretArn = string;
export type QuicCidEncryptionSecretStatusEnum = "active" | "impaired" | (string & {});
export type QuicCidEncryptionSecretReasonEnum =
  | "Secret.AccessDenied"
  | "Secret.Deleted"
  | (string & {});
export interface QuicCidEncryption {
  SecretArn?: string | undefined;
  SecretStatus?: QuicCidEncryptionSecretStatusEnum | undefined;
  Reason?: QuicCidEncryptionSecretReasonEnum | undefined;
}
export interface TargetGroup {
  TargetGroupArn?: string | undefined;
  TargetGroupName?: string | undefined;
  Protocol?: ProtocolEnum | undefined;
  Port?: number | undefined;
  VpcId?: string | undefined;
  HealthCheckProtocol?: ProtocolEnum | undefined;
  HealthCheckPort?: string | undefined;
  HealthCheckEnabled?: boolean | undefined;
  HealthCheckIntervalSeconds?: number | undefined;
  HealthCheckTimeoutSeconds?: number | undefined;
  HealthyThresholdCount?: number | undefined;
  UnhealthyThresholdCount?: number | undefined;
  HealthCheckPath?: string | undefined;
  Matcher?: Matcher | undefined;
  LoadBalancerArns?: string[] | undefined;
  TargetType?: TargetTypeEnum | undefined;
  ProtocolVersion?: string | undefined;
  IpAddressType?: TargetGroupIpAddressTypeEnum | undefined;
  TargetControlPort?: number | undefined;
  QuicCidEncryption?: QuicCidEncryption | undefined;
}
export type TargetGroups = TargetGroup[];
export interface CreateTargetGroupOutput {
  TargetGroups?: TargetGroup[] | undefined;
}
export type TrustStoreName = string;
export interface CreateTrustStoreInput {
  Name?: string | undefined;
  CaCertificatesBundleS3Bucket?: string | undefined;
  CaCertificatesBundleS3Key?: string | undefined;
  CaCertificatesBundleS3ObjectVersion?: string | undefined;
  Tags?: Tag[] | undefined;
}
export type TrustStoreStatus = "ACTIVE" | "CREATING" | (string & {});
export type NumberOfCaCertificates = number;
export type TotalRevokedEntries = number;
export interface TrustStore {
  Name?: string | undefined;
  TrustStoreArn?: string | undefined;
  Status?: TrustStoreStatus | undefined;
  NumberOfCaCertificates?: number | undefined;
  TotalRevokedEntries?: number | undefined;
}
export type TrustStores = TrustStore[];
export interface CreateTrustStoreOutput {
  TrustStores?: TrustStore[] | undefined;
}
export interface DeleteListenerInput {
  ListenerArn?: string | undefined;
}
export interface DeleteListenerOutput {}
export interface DeleteLoadBalancerInput {
  LoadBalancerArn?: string | undefined;
}
export interface DeleteLoadBalancerOutput {}
export interface DeleteRuleInput {
  RuleArn?: string | undefined;
}
export interface DeleteRuleOutput {}
export interface DeleteSharedTrustStoreAssociationInput {
  TrustStoreArn?: string | undefined;
  ResourceArn?: string | undefined;
}
export interface DeleteSharedTrustStoreAssociationOutput {}
export interface DeleteTargetGroupInput {
  TargetGroupArn?: string | undefined;
}
export interface DeleteTargetGroupOutput {}
export interface DeleteTrustStoreInput {
  TrustStoreArn?: string | undefined;
}
export interface DeleteTrustStoreOutput {}
export type TargetId = string;
export type QuicServerId = string;
export interface TargetDescription {
  Id?: string | undefined;
  Port?: number | undefined;
  AvailabilityZone?: string | undefined;
  QuicServerId?: string | undefined;
}
export type TargetDescriptions = TargetDescription[];
export interface DeregisterTargetsInput {
  TargetGroupArn?: string | undefined;
  Targets?: TargetDescription[] | undefined;
}
export interface DeregisterTargetsOutput {}
export type Marker = string;
export type PageSize = number;
export interface DescribeAccountLimitsInput {
  Marker?: string | undefined;
  PageSize?: number | undefined;
}
export type Name = string;
export type Max = string;
export interface Limit {
  Name?: string | undefined;
  Max?: string | undefined;
}
export type Limits = Limit[];
export interface DescribeAccountLimitsOutput {
  Limits?: Limit[] | undefined;
  NextMarker?: string | undefined;
}
export interface DescribeCapacityReservationInput {
  LoadBalancerArn?: string | undefined;
}
export type LastModifiedTime = Date;
export type DecreaseRequestsRemaining = number;
export type CapacityUnits = number;
export interface MinimumLoadBalancerCapacity {
  CapacityUnits?: number | undefined;
}
export type CapacityReservationStateEnum =
  | "provisioned"
  | "pending"
  | "rebalancing"
  | "failed"
  | (string & {});
export interface CapacityReservationStatus {
  Code?: CapacityReservationStateEnum | undefined;
  Reason?: string | undefined;
}
export type CapacityUnitsDouble = number;
export interface ZonalCapacityReservationState {
  State?: CapacityReservationStatus | undefined;
  AvailabilityZone?: string | undefined;
  EffectiveCapacityUnits?: number | undefined;
}
export type ZonalCapacityReservationStates = ZonalCapacityReservationState[];
export interface DescribeCapacityReservationOutput {
  LastModifiedTime?: Date | undefined;
  DecreaseRequestsRemaining?: number | undefined;
  MinimumLoadBalancerCapacity?: MinimumLoadBalancerCapacity | undefined;
  CapacityReservationState?: ZonalCapacityReservationState[] | undefined;
}
export interface DescribeListenerAttributesInput {
  ListenerArn?: string | undefined;
}
export type ListenerAttributeKey = string;
export type ListenerAttributeValue = string;
export interface ListenerAttribute {
  Key?: string | undefined;
  Value?: string | undefined;
}
export type ListenerAttributes = ListenerAttribute[];
export interface DescribeListenerAttributesOutput {
  Attributes?: ListenerAttribute[] | undefined;
}
export interface DescribeListenerCertificatesInput {
  ListenerArn?: string | undefined;
  Marker?: string | undefined;
  PageSize?: number | undefined;
}
export interface DescribeListenerCertificatesOutput {
  Certificates?: Certificate[] | undefined;
  NextMarker?: string | undefined;
}
export type ListenerArns = string[];
export interface DescribeListenersInput {
  LoadBalancerArn?: string | undefined;
  ListenerArns?: string[] | undefined;
  Marker?: string | undefined;
  PageSize?: number | undefined;
}
export interface DescribeListenersOutput {
  Listeners?:
    | (Listener & {
        DefaultActions: (Action & {
          Type: ActionTypeEnum;
          AuthenticateOidcConfig: AuthenticateOidcActionConfig & {
            Issuer: AuthenticateOidcActionIssuer;
            AuthorizationEndpoint: AuthenticateOidcActionAuthorizationEndpoint;
            TokenEndpoint: AuthenticateOidcActionTokenEndpoint;
            UserInfoEndpoint: AuthenticateOidcActionUserInfoEndpoint;
            ClientId: AuthenticateOidcActionClientId;
          };
          AuthenticateCognitoConfig: AuthenticateCognitoActionConfig & {
            UserPoolArn: AuthenticateCognitoActionUserPoolArn;
            UserPoolClientId: AuthenticateCognitoActionUserPoolClientId;
            UserPoolDomain: AuthenticateCognitoActionUserPoolDomain;
          };
          RedirectConfig: RedirectActionConfig & { StatusCode: RedirectActionStatusCodeEnum };
          FixedResponseConfig: FixedResponseActionConfig & {
            StatusCode: FixedResponseActionStatusCode;
          };
          JwtValidationConfig: JwtValidationActionConfig & {
            JwksEndpoint: JwtValidationActionJwksEndpoint;
            Issuer: JwtValidationActionIssuer;
            AdditionalClaims: (JwtValidationActionAdditionalClaim & {
              Format: JwtValidationActionAdditionalClaimFormatEnum;
              Name: JwtValidationActionAdditionalClaimName;
              Values: JwtValidationActionAdditionalClaimValues;
            })[];
          };
        })[];
        MutualAuthentication: MutualAuthenticationAttributes & {
          ClientCertificateIdentityFilters: (ClientCertificateIdentityFilter & {
            Field: ClientCertificateIdentityFilterField;
            Action: ClientCertificateIdentityFilterAction;
            MatchType: ClientCertificateIdentityFilterMatchType;
            Value: ClientCertificateIdentityFilterValue;
          })[];
        };
      })[]
    | undefined;
  NextMarker?: string | undefined;
}
export interface DescribeLoadBalancerAttributesInput {
  LoadBalancerArn?: string | undefined;
}
export type LoadBalancerAttributeKey = string;
export type LoadBalancerAttributeValue = string;
export interface LoadBalancerAttribute {
  Key?: string | undefined;
  Value?: string | undefined;
}
export type LoadBalancerAttributes = LoadBalancerAttribute[];
export interface DescribeLoadBalancerAttributesOutput {
  Attributes?: LoadBalancerAttribute[] | undefined;
}
export type LoadBalancerNames = string[];
export interface DescribeLoadBalancersInput {
  LoadBalancerArns?: string[] | undefined;
  Names?: string[] | undefined;
  Marker?: string | undefined;
  PageSize?: number | undefined;
}
export interface DescribeLoadBalancersOutput {
  LoadBalancers?: LoadBalancer[] | undefined;
  NextMarker?: string | undefined;
}
export type RuleArns = string[];
export interface DescribeRulesInput {
  ListenerArn?: string | undefined;
  RuleArns?: string[] | undefined;
  Marker?: string | undefined;
  PageSize?: number | undefined;
}
export interface DescribeRulesOutput {
  Rules?:
    | (Rule & {
        Actions: (Action & {
          Type: ActionTypeEnum;
          AuthenticateOidcConfig: AuthenticateOidcActionConfig & {
            Issuer: AuthenticateOidcActionIssuer;
            AuthorizationEndpoint: AuthenticateOidcActionAuthorizationEndpoint;
            TokenEndpoint: AuthenticateOidcActionTokenEndpoint;
            UserInfoEndpoint: AuthenticateOidcActionUserInfoEndpoint;
            ClientId: AuthenticateOidcActionClientId;
          };
          AuthenticateCognitoConfig: AuthenticateCognitoActionConfig & {
            UserPoolArn: AuthenticateCognitoActionUserPoolArn;
            UserPoolClientId: AuthenticateCognitoActionUserPoolClientId;
            UserPoolDomain: AuthenticateCognitoActionUserPoolDomain;
          };
          RedirectConfig: RedirectActionConfig & { StatusCode: RedirectActionStatusCodeEnum };
          FixedResponseConfig: FixedResponseActionConfig & {
            StatusCode: FixedResponseActionStatusCode;
          };
          JwtValidationConfig: JwtValidationActionConfig & {
            JwksEndpoint: JwtValidationActionJwksEndpoint;
            Issuer: JwtValidationActionIssuer;
            AdditionalClaims: (JwtValidationActionAdditionalClaim & {
              Format: JwtValidationActionAdditionalClaimFormatEnum;
              Name: JwtValidationActionAdditionalClaimName;
              Values: JwtValidationActionAdditionalClaimValues;
            })[];
          };
        })[];
        Transforms: (RuleTransform & {
          Type: TransformTypeEnum;
          HostHeaderRewriteConfig: HostHeaderRewriteConfig & {
            Rewrites: (RewriteConfig & { Regex: StringValue; Replace: StringValue })[];
          };
          UrlRewriteConfig: UrlRewriteConfig & {
            Rewrites: (RewriteConfig & { Regex: StringValue; Replace: StringValue })[];
          };
        })[];
      })[]
    | undefined;
  NextMarker?: string | undefined;
}
export type SslPolicyNames = string[];
export interface DescribeSSLPoliciesInput {
  Names?: string[] | undefined;
  Marker?: string | undefined;
  PageSize?: number | undefined;
  LoadBalancerType?: LoadBalancerTypeEnum | undefined;
}
export type SslProtocol = string;
export type SslProtocols = string[];
export type CipherName = string;
export type CipherPriority = number;
export interface Cipher {
  Name?: string | undefined;
  Priority?: number | undefined;
}
export type Ciphers = Cipher[];
export interface SslPolicy {
  SslProtocols?: string[] | undefined;
  Ciphers?: Cipher[] | undefined;
  Name?: string | undefined;
  SupportedLoadBalancerTypes?: string[] | undefined;
}
export type SslPolicies = SslPolicy[];
export interface DescribeSSLPoliciesOutput {
  SslPolicies?: SslPolicy[] | undefined;
  NextMarker?: string | undefined;
}
export interface DescribeTagsInput {
  ResourceArns?: string[] | undefined;
}
export interface TagDescription {
  ResourceArn?: string | undefined;
  Tags?: Tag[] | undefined;
}
export type TagDescriptions = TagDescription[];
export interface DescribeTagsOutput {
  TagDescriptions?: (TagDescription & { Tags: (Tag & { Key: TagKey })[] })[] | undefined;
}
export interface DescribeTargetGroupAttributesInput {
  TargetGroupArn?: string | undefined;
}
export type TargetGroupAttributeKey = string;
export type TargetGroupAttributeValue = string;
export interface TargetGroupAttribute {
  Key?: string | undefined;
  Value?: string | undefined;
}
export type TargetGroupAttributes = TargetGroupAttribute[];
export interface DescribeTargetGroupAttributesOutput {
  Attributes?: TargetGroupAttribute[] | undefined;
}
export type TargetGroupArns = string[];
export type TargetGroupNames = string[];
export interface DescribeTargetGroupsInput {
  LoadBalancerArn?: string | undefined;
  TargetGroupArns?: string[] | undefined;
  Names?: string[] | undefined;
  Marker?: string | undefined;
  PageSize?: number | undefined;
}
export interface DescribeTargetGroupsOutput {
  TargetGroups?: TargetGroup[] | undefined;
  NextMarker?: string | undefined;
}
export type DescribeTargetHealthInputIncludeEnum = "AnomalyDetection" | "All" | (string & {});
export type ListOfDescribeTargetHealthIncludeOptions = DescribeTargetHealthInputIncludeEnum[];
export interface DescribeTargetHealthInput {
  TargetGroupArn?: string | undefined;
  Targets?: TargetDescription[] | undefined;
  Include?: DescribeTargetHealthInputIncludeEnum[] | undefined;
}
export type TargetHealthStateEnum =
  | "initial"
  | "healthy"
  | "unhealthy"
  | "unhealthy.draining"
  | "unused"
  | "draining"
  | "unavailable"
  | (string & {});
export type TargetHealthReasonEnum =
  | "Elb.RegistrationInProgress"
  | "Elb.InitialHealthChecking"
  | "Target.ResponseCodeMismatch"
  | "Target.Timeout"
  | "Target.FailedHealthChecks"
  | "Target.NotRegistered"
  | "Target.NotInUse"
  | "Target.DeregistrationInProgress"
  | "Target.InvalidState"
  | "Target.IpUnusable"
  | "Target.HealthCheckDisabled"
  | "Elb.InternalError"
  | (string & {});
export type Description = string;
export interface TargetHealth {
  State?: TargetHealthStateEnum | undefined;
  Reason?: TargetHealthReasonEnum | undefined;
  Description?: string | undefined;
}
export type AnomalyResultEnum = "anomalous" | "normal" | (string & {});
export type MitigationInEffectEnum = "yes" | "no" | (string & {});
export interface AnomalyDetection {
  Result?: AnomalyResultEnum | undefined;
  MitigationInEffect?: MitigationInEffectEnum | undefined;
}
export type TargetAdministrativeOverrideStateEnum =
  | "unknown"
  | "no_override"
  | "zonal_shift_active"
  | "zonal_shift_delegated_to_dns"
  | (string & {});
export type TargetAdministrativeOverrideReasonEnum =
  | "AdministrativeOverride.Unknown"
  | "AdministrativeOverride.NoOverride"
  | "AdministrativeOverride.ZonalShiftActive"
  | "AdministrativeOverride.ZonalShiftDelegatedToDns"
  | (string & {});
export interface AdministrativeOverride {
  State?: TargetAdministrativeOverrideStateEnum | undefined;
  Reason?: TargetAdministrativeOverrideReasonEnum | undefined;
  Description?: string | undefined;
}
export interface TargetHealthDescription {
  Target?: TargetDescription | undefined;
  HealthCheckPort?: string | undefined;
  TargetHealth?: TargetHealth | undefined;
  AnomalyDetection?: AnomalyDetection | undefined;
  AdministrativeOverride?: AdministrativeOverride | undefined;
}
export type TargetHealthDescriptions = TargetHealthDescription[];
export interface DescribeTargetHealthOutput {
  TargetHealthDescriptions?:
    | (TargetHealthDescription & { Target: TargetDescription & { Id: TargetId } })[]
    | undefined;
}
export interface DescribeTrustStoreAssociationsInput {
  TrustStoreArn?: string | undefined;
  Marker?: string | undefined;
  PageSize?: number | undefined;
}
export type TrustStoreAssociationResourceArn = string;
export interface TrustStoreAssociation {
  ResourceArn?: string | undefined;
}
export type TrustStoreAssociations = TrustStoreAssociation[];
export interface DescribeTrustStoreAssociationsOutput {
  TrustStoreAssociations?: TrustStoreAssociation[] | undefined;
  NextMarker?: string | undefined;
}
export type RevocationIds = number[];
export interface DescribeTrustStoreRevocationsInput {
  TrustStoreArn?: string | undefined;
  RevocationIds?: number[] | undefined;
  Marker?: string | undefined;
  PageSize?: number | undefined;
}
export interface DescribeTrustStoreRevocation {
  TrustStoreArn?: string | undefined;
  RevocationId?: number | undefined;
  RevocationType?: RevocationType | undefined;
  NumberOfRevokedEntries?: number | undefined;
}
export type DescribeTrustStoreRevocationResponse = DescribeTrustStoreRevocation[];
export interface DescribeTrustStoreRevocationsOutput {
  TrustStoreRevocations?: DescribeTrustStoreRevocation[] | undefined;
  NextMarker?: string | undefined;
}
export type TrustStoreArns = string[];
export type TrustStoreNames = string[];
export interface DescribeTrustStoresInput {
  TrustStoreArns?: string[] | undefined;
  Names?: string[] | undefined;
  Marker?: string | undefined;
  PageSize?: number | undefined;
}
export interface DescribeTrustStoresOutput {
  TrustStores?: TrustStore[] | undefined;
  NextMarker?: string | undefined;
}
export interface GetResourcePolicyInput {
  ResourceArn?: string | undefined;
}
export type Policy = string;
export interface GetResourcePolicyOutput {
  Policy?: string | undefined;
}
export interface GetTrustStoreCaCertificatesBundleInput {
  TrustStoreArn?: string | undefined;
}
export type Location = string;
export interface GetTrustStoreCaCertificatesBundleOutput {
  Location?: string | undefined;
}
export interface GetTrustStoreRevocationContentInput {
  TrustStoreArn?: string | undefined;
  RevocationId?: number | undefined;
}
export interface GetTrustStoreRevocationContentOutput {
  Location?: string | undefined;
}
export type ResetCapacityReservation = boolean;
export interface ModifyCapacityReservationInput {
  LoadBalancerArn?: string | undefined;
  MinimumLoadBalancerCapacity?: MinimumLoadBalancerCapacity | undefined;
  ResetCapacityReservation?: boolean | undefined;
}
export interface ModifyCapacityReservationOutput {
  LastModifiedTime?: Date | undefined;
  DecreaseRequestsRemaining?: number | undefined;
  MinimumLoadBalancerCapacity?: MinimumLoadBalancerCapacity | undefined;
  CapacityReservationState?: ZonalCapacityReservationState[] | undefined;
}
export type RemoveIpamPoolEnum = "ipv4" | (string & {});
export type RemoveIpamPools = RemoveIpamPoolEnum[];
export interface ModifyIpPoolsInput {
  LoadBalancerArn?: string | undefined;
  IpamPools?: IpamPools | undefined;
  RemoveIpamPools?: RemoveIpamPoolEnum[] | undefined;
}
export interface ModifyIpPoolsOutput {
  IpamPools?: IpamPools | undefined;
}
export interface ModifyListenerInput {
  ListenerArn?: string | undefined;
  Port?: number | undefined;
  Protocol?: ProtocolEnum | undefined;
  SslPolicy?: string | undefined;
  Certificates?: Certificate[] | undefined;
  DefaultActions?: Action[] | undefined;
  AlpnPolicy?: string[] | undefined;
  MutualAuthentication?: MutualAuthenticationAttributes | undefined;
}
export interface ModifyListenerOutput {
  Listeners?:
    | (Listener & {
        DefaultActions: (Action & {
          Type: ActionTypeEnum;
          AuthenticateOidcConfig: AuthenticateOidcActionConfig & {
            Issuer: AuthenticateOidcActionIssuer;
            AuthorizationEndpoint: AuthenticateOidcActionAuthorizationEndpoint;
            TokenEndpoint: AuthenticateOidcActionTokenEndpoint;
            UserInfoEndpoint: AuthenticateOidcActionUserInfoEndpoint;
            ClientId: AuthenticateOidcActionClientId;
          };
          AuthenticateCognitoConfig: AuthenticateCognitoActionConfig & {
            UserPoolArn: AuthenticateCognitoActionUserPoolArn;
            UserPoolClientId: AuthenticateCognitoActionUserPoolClientId;
            UserPoolDomain: AuthenticateCognitoActionUserPoolDomain;
          };
          RedirectConfig: RedirectActionConfig & { StatusCode: RedirectActionStatusCodeEnum };
          FixedResponseConfig: FixedResponseActionConfig & {
            StatusCode: FixedResponseActionStatusCode;
          };
          JwtValidationConfig: JwtValidationActionConfig & {
            JwksEndpoint: JwtValidationActionJwksEndpoint;
            Issuer: JwtValidationActionIssuer;
            AdditionalClaims: (JwtValidationActionAdditionalClaim & {
              Format: JwtValidationActionAdditionalClaimFormatEnum;
              Name: JwtValidationActionAdditionalClaimName;
              Values: JwtValidationActionAdditionalClaimValues;
            })[];
          };
        })[];
        MutualAuthentication: MutualAuthenticationAttributes & {
          ClientCertificateIdentityFilters: (ClientCertificateIdentityFilter & {
            Field: ClientCertificateIdentityFilterField;
            Action: ClientCertificateIdentityFilterAction;
            MatchType: ClientCertificateIdentityFilterMatchType;
            Value: ClientCertificateIdentityFilterValue;
          })[];
        };
      })[]
    | undefined;
}
export interface ModifyListenerAttributesInput {
  ListenerArn?: string | undefined;
  Attributes?: ListenerAttribute[] | undefined;
}
export interface ModifyListenerAttributesOutput {
  Attributes?: ListenerAttribute[] | undefined;
}
export interface ModifyLoadBalancerAttributesInput {
  LoadBalancerArn?: string | undefined;
  Attributes?: LoadBalancerAttribute[] | undefined;
}
export interface ModifyLoadBalancerAttributesOutput {
  Attributes?: LoadBalancerAttribute[] | undefined;
}
export type ResetTransforms = boolean;
export interface ModifyRuleInput {
  RuleArn?: string | undefined;
  Conditions?: RuleCondition[] | undefined;
  Actions?: Action[] | undefined;
  Transforms?: RuleTransform[] | undefined;
  ResetTransforms?: boolean | undefined;
}
export interface ModifyRuleOutput {
  Rules?:
    | (Rule & {
        Actions: (Action & {
          Type: ActionTypeEnum;
          AuthenticateOidcConfig: AuthenticateOidcActionConfig & {
            Issuer: AuthenticateOidcActionIssuer;
            AuthorizationEndpoint: AuthenticateOidcActionAuthorizationEndpoint;
            TokenEndpoint: AuthenticateOidcActionTokenEndpoint;
            UserInfoEndpoint: AuthenticateOidcActionUserInfoEndpoint;
            ClientId: AuthenticateOidcActionClientId;
          };
          AuthenticateCognitoConfig: AuthenticateCognitoActionConfig & {
            UserPoolArn: AuthenticateCognitoActionUserPoolArn;
            UserPoolClientId: AuthenticateCognitoActionUserPoolClientId;
            UserPoolDomain: AuthenticateCognitoActionUserPoolDomain;
          };
          RedirectConfig: RedirectActionConfig & { StatusCode: RedirectActionStatusCodeEnum };
          FixedResponseConfig: FixedResponseActionConfig & {
            StatusCode: FixedResponseActionStatusCode;
          };
          JwtValidationConfig: JwtValidationActionConfig & {
            JwksEndpoint: JwtValidationActionJwksEndpoint;
            Issuer: JwtValidationActionIssuer;
            AdditionalClaims: (JwtValidationActionAdditionalClaim & {
              Format: JwtValidationActionAdditionalClaimFormatEnum;
              Name: JwtValidationActionAdditionalClaimName;
              Values: JwtValidationActionAdditionalClaimValues;
            })[];
          };
        })[];
        Transforms: (RuleTransform & {
          Type: TransformTypeEnum;
          HostHeaderRewriteConfig: HostHeaderRewriteConfig & {
            Rewrites: (RewriteConfig & { Regex: StringValue; Replace: StringValue })[];
          };
          UrlRewriteConfig: UrlRewriteConfig & {
            Rewrites: (RewriteConfig & { Regex: StringValue; Replace: StringValue })[];
          };
        })[];
      })[]
    | undefined;
}
export interface ModifyTargetGroupInput {
  TargetGroupArn?: string | undefined;
  HealthCheckProtocol?: ProtocolEnum | undefined;
  HealthCheckPort?: string | undefined;
  HealthCheckPath?: string | undefined;
  HealthCheckEnabled?: boolean | undefined;
  HealthCheckIntervalSeconds?: number | undefined;
  HealthCheckTimeoutSeconds?: number | undefined;
  HealthyThresholdCount?: number | undefined;
  UnhealthyThresholdCount?: number | undefined;
  Matcher?: Matcher | undefined;
}
export interface ModifyTargetGroupOutput {
  TargetGroups?: TargetGroup[] | undefined;
}
export interface ModifyTargetGroupAttributesInput {
  TargetGroupArn?: string | undefined;
  Attributes?: TargetGroupAttribute[] | undefined;
}
export interface ModifyTargetGroupAttributesOutput {
  Attributes?: TargetGroupAttribute[] | undefined;
}
export interface ModifyTrustStoreInput {
  TrustStoreArn?: string | undefined;
  CaCertificatesBundleS3Bucket?: string | undefined;
  CaCertificatesBundleS3Key?: string | undefined;
  CaCertificatesBundleS3ObjectVersion?: string | undefined;
}
export interface ModifyTrustStoreOutput {
  TrustStores?: TrustStore[] | undefined;
}
export interface RegisterTargetsInput {
  TargetGroupArn?: string | undefined;
  Targets?: TargetDescription[] | undefined;
}
export interface RegisterTargetsOutput {}
export interface RemoveListenerCertificatesInput {
  ListenerArn?: string | undefined;
  Certificates?: Certificate[] | undefined;
}
export interface RemoveListenerCertificatesOutput {}
export type TagKeys = string[];
export interface RemoveTagsInput {
  ResourceArns?: string[] | undefined;
  TagKeys?: string[] | undefined;
}
export interface RemoveTagsOutput {}
export interface RemoveTrustStoreRevocationsInput {
  TrustStoreArn?: string | undefined;
  RevocationIds?: number[] | undefined;
}
export interface RemoveTrustStoreRevocationsOutput {}
export interface SetIpAddressTypeInput {
  LoadBalancerArn?: string | undefined;
  IpAddressType?: IpAddressType | undefined;
}
export interface SetIpAddressTypeOutput {
  IpAddressType?: IpAddressType | undefined;
}
export interface RulePriorityPair {
  RuleArn?: string | undefined;
  Priority?: number | undefined;
}
export type RulePriorityList = RulePriorityPair[];
export interface SetRulePrioritiesInput {
  RulePriorities?: RulePriorityPair[] | undefined;
}
export interface SetRulePrioritiesOutput {
  Rules?:
    | (Rule & {
        Actions: (Action & {
          Type: ActionTypeEnum;
          AuthenticateOidcConfig: AuthenticateOidcActionConfig & {
            Issuer: AuthenticateOidcActionIssuer;
            AuthorizationEndpoint: AuthenticateOidcActionAuthorizationEndpoint;
            TokenEndpoint: AuthenticateOidcActionTokenEndpoint;
            UserInfoEndpoint: AuthenticateOidcActionUserInfoEndpoint;
            ClientId: AuthenticateOidcActionClientId;
          };
          AuthenticateCognitoConfig: AuthenticateCognitoActionConfig & {
            UserPoolArn: AuthenticateCognitoActionUserPoolArn;
            UserPoolClientId: AuthenticateCognitoActionUserPoolClientId;
            UserPoolDomain: AuthenticateCognitoActionUserPoolDomain;
          };
          RedirectConfig: RedirectActionConfig & { StatusCode: RedirectActionStatusCodeEnum };
          FixedResponseConfig: FixedResponseActionConfig & {
            StatusCode: FixedResponseActionStatusCode;
          };
          JwtValidationConfig: JwtValidationActionConfig & {
            JwksEndpoint: JwtValidationActionJwksEndpoint;
            Issuer: JwtValidationActionIssuer;
            AdditionalClaims: (JwtValidationActionAdditionalClaim & {
              Format: JwtValidationActionAdditionalClaimFormatEnum;
              Name: JwtValidationActionAdditionalClaimName;
              Values: JwtValidationActionAdditionalClaimValues;
            })[];
          };
        })[];
        Transforms: (RuleTransform & {
          Type: TransformTypeEnum;
          HostHeaderRewriteConfig: HostHeaderRewriteConfig & {
            Rewrites: (RewriteConfig & { Regex: StringValue; Replace: StringValue })[];
          };
          UrlRewriteConfig: UrlRewriteConfig & {
            Rewrites: (RewriteConfig & { Regex: StringValue; Replace: StringValue })[];
          };
        })[];
      })[]
    | undefined;
}
export type EnforceSecurityGroupInboundRulesOnPrivateLinkTrafficEnum = "on" | "off" | (string & {});
export interface SetSecurityGroupsInput {
  LoadBalancerArn?: string | undefined;
  SecurityGroups?: string[] | undefined;
  EnforceSecurityGroupInboundRulesOnPrivateLinkTraffic?:
    | EnforceSecurityGroupInboundRulesOnPrivateLinkTrafficEnum
    | undefined;
}
export interface SetSecurityGroupsOutput {
  SecurityGroupIds?: string[] | undefined;
  EnforceSecurityGroupInboundRulesOnPrivateLinkTraffic?:
    | EnforceSecurityGroupInboundRulesOnPrivateLinkTrafficEnum
    | undefined;
}
export interface SetSubnetsInput {
  LoadBalancerArn?: string | undefined;
  Subnets?: string[] | undefined;
  SubnetMappings?: SubnetMapping[] | undefined;
  IpAddressType?: IpAddressType | undefined;
  EnablePrefixForIpv6SourceNat?: EnablePrefixForIpv6SourceNatEnum | undefined;
}
export interface SetSubnetsOutput {
  AvailabilityZones?: AvailabilityZone[] | undefined;
  IpAddressType?: IpAddressType | undefined;
  EnablePrefixForIpv6SourceNat?: EnablePrefixForIpv6SourceNatEnum | undefined;
}
export type ErrorDescription = string;
export type AddListenerCertificatesError =
  | CertificateNotFoundException
  | ListenerNotFoundException
  | TooManyCertificatesException
  | CommonErrors;
/**
 * Adds the specified SSL server certificate to the certificate list for the specified HTTPS
 * or TLS listener.
 *
 * If the certificate in already in the certificate list, the call is successful but the
 * certificate is not added again.
 *
 * For more information, see SSL
 * certificates in the *Application Load Balancers Guide* or Server
 * certificates in the *Network Load Balancers Guide*.
 */
export const addListenerCertificates: API.OperationMethod<
  AddListenerCertificatesInput & RegionInput,
  AddListenerCertificatesOutput,
  AddListenerCertificatesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c7, 0) as any as S.Schema<AddListenerCertificatesInput>,
  output: __S(225, __c7, 1) as any as S.Schema<AddListenerCertificatesOutput>,
  errors: [CertificateNotFoundException, ListenerNotFoundException, TooManyCertificatesException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddListenerCertificates",
  telemetry: TELEMETRY,
  span: "AddListenerCertificates",
}));

export type AddTagsError =
  | DuplicateTagKeysException
  | ListenerNotFoundException
  | LoadBalancerNotFoundException
  | RuleNotFoundException
  | TargetGroupNotFoundException
  | TooManyTagsException
  | TrustStoreNotFoundException
  | CommonErrors;
/**
 * Adds the specified tags to the specified Elastic Load Balancing resource. You can tag your
 * Application Load Balancers, Network Load Balancers, Gateway Load Balancers, target groups,
 * trust stores, listeners, and rules.
 *
 * Each tag consists of a key and an optional value. If a resource already has a tag with the
 * same key, `AddTags` updates its value.
 */
export const addTags: API.OperationMethod<
  AddTagsInput & RegionInput,
  AddTagsOutput,
  AddTagsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(288, __c9, 0) as any as S.Schema<AddTagsInput>,
  output: __S(289, __c9, 1) as any as S.Schema<AddTagsOutput>,
  errors: [
    DuplicateTagKeysException,
    ListenerNotFoundException,
    LoadBalancerNotFoundException,
    RuleNotFoundException,
    TargetGroupNotFoundException,
    TooManyTagsException,
    TrustStoreNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddTags",
  telemetry: TELEMETRY,
  span: "AddTags",
}));

export type AddTrustStoreRevocationsError =
  | InvalidRevocationContentException
  | RevocationContentNotFoundException
  | TooManyTrustStoreRevocationEntriesException
  | TrustStoreNotFoundException
  | CommonErrors;
/**
 * Adds the specified revocation file to the specified trust store.
 */
export const addTrustStoreRevocations: API.OperationMethod<
  AddTrustStoreRevocationsInput & RegionInput,
  AddTrustStoreRevocationsOutput,
  AddTrustStoreRevocationsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(386, __c12, 2) as any as S.Schema<AddTrustStoreRevocationsInput>,
  output: __S(389, __c12, 5) as any as S.Schema<AddTrustStoreRevocationsOutput>,
  errors: [
    InvalidRevocationContentException,
    RevocationContentNotFoundException,
    TooManyTrustStoreRevocationEntriesException,
    TrustStoreNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddTrustStoreRevocations",
  telemetry: TELEMETRY,
  span: "AddTrustStoreRevocations",
}));

export type CreateListenerError =
  | ALPNPolicyNotSupportedException
  | CertificateNotFoundException
  | DuplicateListenerException
  | IncompatibleProtocolsException
  | InvalidConfigurationRequestException
  | InvalidLoadBalancerActionException
  | LoadBalancerNotFoundException
  | SSLPolicyNotFoundException
  | TargetGroupAssociationLimitException
  | TargetGroupNotFoundException
  | TooManyActionsException
  | TooManyCertificatesException
  | TooManyListenersException
  | TooManyRegistrationsForTargetIdException
  | TooManyTagsException
  | TooManyTargetsException
  | TooManyUniqueTargetGroupsPerLoadBalancerException
  | TrustStoreNotFoundException
  | TrustStoreNotReadyException
  | UnsupportedProtocolException
  | CommonErrors;
/**
 * Creates a listener for the specified Application Load Balancer, Network Load Balancer, or
 * Gateway Load Balancer.
 *
 * For more information, see the following:
 *
 * - Listeners for
 * your Application Load Balancers
 *
 * - Listeners for
 * your Network Load Balancers
 *
 * - Listeners for your
 * Gateway Load Balancers
 *
 * This operation is idempotent, which means that it completes at most one time. If you
 * attempt to create multiple listeners with the same settings, each call succeeds.
 */
export const createListener: API.OperationMethod<
  CreateListenerInput & RegionInput,
  CreateListenerOutput,
  CreateListenerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c13, 0) as any as S.Schema<CreateListenerInput>,
  output: __S(417, __c13, 1) as any as S.Schema<CreateListenerOutput>,
  errors: [
    ALPNPolicyNotSupportedException,
    CertificateNotFoundException,
    DuplicateListenerException,
    IncompatibleProtocolsException,
    InvalidConfigurationRequestException,
    InvalidLoadBalancerActionException,
    LoadBalancerNotFoundException,
    SSLPolicyNotFoundException,
    TargetGroupAssociationLimitException,
    TargetGroupNotFoundException,
    TooManyActionsException,
    TooManyCertificatesException,
    TooManyListenersException,
    TooManyRegistrationsForTargetIdException,
    TooManyTagsException,
    TooManyTargetsException,
    TooManyUniqueTargetGroupsPerLoadBalancerException,
    TrustStoreNotFoundException,
    TrustStoreNotReadyException,
    UnsupportedProtocolException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateListener",
  telemetry: TELEMETRY,
  span: "CreateListener",
}));

export type CreateLoadBalancerError =
  | AllocationIdNotFoundException
  | AvailabilityZoneNotSupportedException
  | DuplicateLoadBalancerNameException
  | DuplicateTagKeysException
  | InvalidConfigurationRequestException
  | InvalidSchemeException
  | InvalidSecurityGroupException
  | InvalidSubnetException
  | OperationNotPermittedException
  | ResourceInUseException
  | SubnetNotFoundException
  | TooManyLoadBalancersException
  | TooManyTagsException
  | CommonErrors;
/**
 * Creates an Application Load Balancer, Network Load Balancer, or Gateway Load
 * Balancer.
 *
 * For more information, see the following:
 *
 * - Application Load Balancers
 *
 * - Network Load
 * Balancers
 *
 * - Gateway Load
 * Balancers
 *
 * This operation is idempotent, which means that it completes at most one time. If you
 * attempt to create multiple load balancers with the same settings, each call succeeds.
 */
export const createLoadBalancer: API.OperationMethod<
  CreateLoadBalancerInput & RegionInput,
  CreateLoadBalancerOutput,
  CreateLoadBalancerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c16, 0) as any as S.Schema<CreateLoadBalancerInput>,
  output: __S(513, __c16, 1) as any as S.Schema<CreateLoadBalancerOutput>,
  errors: [
    AllocationIdNotFoundException,
    AvailabilityZoneNotSupportedException,
    DuplicateLoadBalancerNameException,
    DuplicateTagKeysException,
    InvalidConfigurationRequestException,
    InvalidSchemeException,
    InvalidSecurityGroupException,
    InvalidSubnetException,
    OperationNotPermittedException,
    ResourceInUseException,
    SubnetNotFoundException,
    TooManyLoadBalancersException,
    TooManyTagsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateLoadBalancer",
  telemetry: TELEMETRY,
  span: "CreateLoadBalancer",
}));

export type CreateRuleError =
  | IncompatibleProtocolsException
  | InvalidConfigurationRequestException
  | InvalidLoadBalancerActionException
  | ListenerNotFoundException
  | PriorityInUseException
  | TargetGroupAssociationLimitException
  | TargetGroupNotFoundException
  | TooManyActionsException
  | TooManyRegistrationsForTargetIdException
  | TooManyRulesException
  | TooManyTagsException
  | TooManyTargetGroupsException
  | TooManyTargetsException
  | TooManyUniqueTargetGroupsPerLoadBalancerException
  | UnsupportedProtocolException
  | CommonErrors;
/**
 * Creates a rule for the specified listener. The listener must be associated with an
 * Application Load Balancer or a dual-stack Network Load Balancer.
 *
 * Each rule consists of a priority, one or more actions, and one or more conditions. Rules
 * are evaluated in priority order, from the lowest value to the highest value. When the
 * conditions for a rule are met, its actions are performed. If the conditions for no rules are
 * met, the actions for the default rule are performed. For more information, see Listener rules in the *Application Load Balancers Guide* or
 * Listener rules in the *Network Load Balancers Guide*.
 */
export const createRule: API.OperationMethod<
  CreateRuleInput & RegionInput,
  CreateRuleOutput,
  CreateRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(704, __c22, 0) as any as S.Schema<CreateRuleInput>,
  output: __S(705, __c22, 1) as any as S.Schema<CreateRuleOutput>,
  errors: [
    IncompatibleProtocolsException,
    InvalidConfigurationRequestException,
    InvalidLoadBalancerActionException,
    ListenerNotFoundException,
    PriorityInUseException,
    TargetGroupAssociationLimitException,
    TargetGroupNotFoundException,
    TooManyActionsException,
    TooManyRegistrationsForTargetIdException,
    TooManyRulesException,
    TooManyTagsException,
    TooManyTargetGroupsException,
    TooManyTargetsException,
    TooManyUniqueTargetGroupsPerLoadBalancerException,
    UnsupportedProtocolException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateRule",
  telemetry: TELEMETRY,
  span: "CreateRule",
}));

export type CreateTargetGroupError =
  | DuplicateTargetGroupNameException
  | InvalidConfigurationRequestException
  | TooManyTagsException
  | TooManyTargetGroupsException
  | CommonErrors;
/**
 * Creates a target group.
 *
 * For more information, see the following:
 *
 * - Target
 * groups for your Application Load Balancers
 *
 * - Target groups
 * for your Network Load Balancers
 *
 * - Target groups for your
 * Gateway Load Balancers
 *
 * This operation is idempotent, which means that it completes at most one time. If you
 * attempt to create multiple target groups with the same settings, each call succeeds.
 */
export const createTargetGroup: API.OperationMethod<
  CreateTargetGroupInput & RegionInput,
  CreateTargetGroupOutput,
  CreateTargetGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c25, 0) as any as S.Schema<CreateTargetGroupInput>,
  output: __S(801, __c25, 1) as any as S.Schema<CreateTargetGroupOutput>,
  errors: [
    DuplicateTargetGroupNameException,
    InvalidConfigurationRequestException,
    TooManyTagsException,
    TooManyTargetGroupsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateTargetGroup",
  telemetry: TELEMETRY,
  span: "CreateTargetGroup",
}));

export type CreateTrustStoreError =
  | CaCertificatesBundleNotFoundException
  | DuplicateTagKeysException
  | DuplicateTrustStoreNameException
  | InvalidCaCertificatesBundleException
  | TooManyTagsException
  | TooManyTrustStoresException
  | CommonErrors;
/**
 * Creates a trust store.
 *
 * For more information, see Mutual TLS for Application Load Balancers
 * or Mutual TLS for Network Load Balancers.
 */
export const createTrustStore: API.OperationMethod<
  CreateTrustStoreInput & RegionInput,
  CreateTrustStoreOutput,
  CreateTrustStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(896, __c28, 0) as any as S.Schema<CreateTrustStoreInput>,
  output: __S(897, __c28, 1) as any as S.Schema<CreateTrustStoreOutput>,
  errors: [
    CaCertificatesBundleNotFoundException,
    DuplicateTagKeysException,
    DuplicateTrustStoreNameException,
    InvalidCaCertificatesBundleException,
    TooManyTagsException,
    TooManyTrustStoresException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateTrustStore",
  telemetry: TELEMETRY,
  span: "CreateTrustStore",
}));

export type DeleteListenerError = ListenerNotFoundException | ResourceInUseException | CommonErrors;
/**
 * Deletes the specified listener.
 *
 * Alternatively, your listener is deleted when you delete the load balancer to which it is
 * attached.
 */
export const deleteListener: API.OperationMethod<
  DeleteListenerInput & RegionInput,
  DeleteListenerOutput,
  DeleteListenerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(960, __c30, 0) as any as S.Schema<DeleteListenerInput>,
  output: __S(961, __c30, 1) as any as S.Schema<DeleteListenerOutput>,
  errors: [ListenerNotFoundException, ResourceInUseException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteListener",
  telemetry: TELEMETRY,
  span: "DeleteListener",
}));

export type DeleteLoadBalancerError =
  | LoadBalancerNotFoundException
  | OperationNotPermittedException
  | ResourceInUseException
  | CommonErrors;
/**
 * Deletes the specified Application Load Balancer, Network Load Balancer, or Gateway Load
 * Balancer. Deleting a load balancer also deletes its listeners.
 *
 * You can't delete a load balancer if deletion protection is enabled. If the load balancer
 * does not exist or has already been deleted, the call succeeds.
 *
 * Deleting a load balancer does not affect its registered targets. For example, your EC2
 * instances continue to run and are still registered to their target groups. If you no longer
 * need these EC2 instances, you can stop or terminate them.
 */
export const deleteLoadBalancer: API.OperationMethod<
  DeleteLoadBalancerInput & RegionInput,
  DeleteLoadBalancerOutput,
  DeleteLoadBalancerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(992, __c31, 0) as any as S.Schema<DeleteLoadBalancerInput>,
  output: __S(993, __c31, 1) as any as S.Schema<DeleteLoadBalancerOutput>,
  errors: [LoadBalancerNotFoundException, OperationNotPermittedException, ResourceInUseException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteLoadBalancer",
  telemetry: TELEMETRY,
  span: "DeleteLoadBalancer",
}));

export type DeleteRuleError = OperationNotPermittedException | RuleNotFoundException | CommonErrors;
/**
 * Deletes the specified rule.
 *
 * You can't delete the default rule.
 */
export const deleteRule: API.OperationMethod<
  DeleteRuleInput & RegionInput,
  DeleteRuleOutput,
  DeleteRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1024, __c32, 0) as any as S.Schema<DeleteRuleInput>,
  output: __S(1025, __c32, 1) as any as S.Schema<DeleteRuleOutput>,
  errors: [OperationNotPermittedException, RuleNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteRule",
  telemetry: TELEMETRY,
  span: "DeleteRule",
}));

export type DeleteSharedTrustStoreAssociationError =
  | DeleteAssociationSameAccountException
  | TrustStoreAssociationNotFoundException
  | TrustStoreNotFoundException
  | CommonErrors;
/**
 * Deletes a shared trust store association.
 */
export const deleteSharedTrustStoreAssociation: API.OperationMethod<
  DeleteSharedTrustStoreAssociationInput & RegionInput,
  DeleteSharedTrustStoreAssociationOutput,
  DeleteSharedTrustStoreAssociationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1056, __c33, 0) as any as S.Schema<DeleteSharedTrustStoreAssociationInput>,
  output: __S(1057, __c33, 1) as any as S.Schema<DeleteSharedTrustStoreAssociationOutput>,
  errors: [
    DeleteAssociationSameAccountException,
    TrustStoreAssociationNotFoundException,
    TrustStoreNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteSharedTrustStoreAssociation",
  telemetry: TELEMETRY,
  span: "DeleteSharedTrustStoreAssociation",
}));

export type DeleteTargetGroupError = ResourceInUseException | CommonErrors;
/**
 * Deletes the specified target group.
 *
 * You can delete a target group if it is not referenced by any actions. Deleting a target
 * group also deletes any associated health checks. Deleting a target group does not affect its
 * registered targets. For example, any EC2 instances continue to run until you stop or terminate
 * them.
 */
export const deleteTargetGroup: API.OperationMethod<
  DeleteTargetGroupInput & RegionInput,
  DeleteTargetGroupOutput,
  DeleteTargetGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1088, __c34, 0) as any as S.Schema<DeleteTargetGroupInput>,
  output: __S(1089, __c34, 1) as any as S.Schema<DeleteTargetGroupOutput>,
  errors: [ResourceInUseException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteTargetGroup",
  telemetry: TELEMETRY,
  span: "DeleteTargetGroup",
}));

export type DeleteTrustStoreError =
  | TrustStoreInUseException
  | TrustStoreNotFoundException
  | CommonErrors;
/**
 * Deletes a trust store.
 */
export const deleteTrustStore: API.OperationMethod<
  DeleteTrustStoreInput & RegionInput,
  DeleteTrustStoreOutput,
  DeleteTrustStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1120, __c35, 0) as any as S.Schema<DeleteTrustStoreInput>,
  output: __S(1121, __c35, 1) as any as S.Schema<DeleteTrustStoreOutput>,
  errors: [TrustStoreInUseException, TrustStoreNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteTrustStore",
  telemetry: TELEMETRY,
  span: "DeleteTrustStore",
}));

export type DeregisterTargetsError =
  | InvalidTargetException
  | TargetGroupNotFoundException
  | CommonErrors;
/**
 * Deregisters the specified targets from the specified target group. After the targets are
 * deregistered, they no longer receive traffic from the load balancer.
 *
 * The load balancer stops sending requests to targets that are deregistering, but uses
 * connection draining to ensure that in-flight traffic completes on the existing connections.
 * This deregistration delay is configured by default but can be updated for each target group.
 *
 * For more information, see the following:
 *
 * -
 * Deregistration delay in the *Application Load Balancers User Guide*
 *
 * -
 * Deregistration delay in the *Network Load Balancers User Guide*
 *
 * -
 * Deregistration delay in the *Gateway Load Balancers User Guide*
 *
 * Note: If the specified target does not exist, the action returns successfully.
 */
export const deregisterTargets: API.OperationMethod<
  DeregisterTargetsInput & RegionInput,
  DeregisterTargetsOutput,
  DeregisterTargetsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1152, __c36, 0) as any as S.Schema<DeregisterTargetsInput>,
  output: __S(1153, __c36, 1) as any as S.Schema<DeregisterTargetsOutput>,
  errors: [InvalidTargetException, TargetGroupNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeregisterTargets",
  telemetry: TELEMETRY,
  span: "DeregisterTargets",
}));

export type DescribeAccountLimitsError = CommonErrors;
/**
 * Describes the current Elastic Load Balancing resource limits for your Amazon Web Services
 * account.
 *
 * For more information, see the following:
 *
 * - Quotas for your
 * Application Load Balancers
 *
 * - Quotas for your
 * Network Load Balancers
 *
 * - Quotas for your Gateway
 * Load Balancers
 */
export const describeAccountLimits: API.PaginatedOperationMethod<
  DescribeAccountLimitsInput & RegionInput,
  DescribeAccountLimitsOutput,
  DescribeAccountLimitsError,
  Credentials | HttpClient.HttpClient,
  Limit
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1216, __c38, 0) as any as S.Schema<DescribeAccountLimitsInput>,
  output: __S(1219, __c38, 3) as any as S.Schema<DescribeAccountLimitsOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeAccountLimits",
  pagination: { inputToken: "Marker", outputToken: "NextMarker", items: "Limits" } as const,
  telemetry: TELEMETRY,
  span: "DescribeAccountLimits",
})) as any;

export type DescribeCapacityReservationError = LoadBalancerNotFoundException | CommonErrors;
/**
 * Describes the capacity reservation status for the specified load balancer.
 */
export const describeCapacityReservation: API.OperationMethod<
  DescribeCapacityReservationInput & RegionInput,
  DescribeCapacityReservationOutput,
  DescribeCapacityReservationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1248, __c39, 0) as any as S.Schema<DescribeCapacityReservationInput>,
  output: __S(1249, __c39, 1) as any as S.Schema<DescribeCapacityReservationOutput>,
  errors: [LoadBalancerNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeCapacityReservation",
  telemetry: TELEMETRY,
  span: "DescribeCapacityReservation",
}));

export type DescribeListenerAttributesError = ListenerNotFoundException | CommonErrors;
/**
 * Describes the attributes for the specified listener.
 */
export const describeListenerAttributes: API.OperationMethod<
  DescribeListenerAttributesInput & RegionInput,
  DescribeListenerAttributesOutput,
  DescribeListenerAttributesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1312, __c41, 0) as any as S.Schema<DescribeListenerAttributesInput>,
  output: __S(1313, __c41, 1) as any as S.Schema<DescribeListenerAttributesOutput>,
  errors: [ListenerNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeListenerAttributes",
  telemetry: TELEMETRY,
  span: "DescribeListenerAttributes",
}));

export type DescribeListenerCertificatesError = ListenerNotFoundException | CommonErrors;
/**
 * Describes the default certificate and the certificate list for the specified HTTPS or TLS
 * listener.
 *
 * If the default certificate is also in the certificate list, it appears twice in the
 * results (once with `IsDefault` set to true and once with `IsDefault` set
 * to false).
 *
 * For more information, see SSL certificates in the *Application Load Balancers Guide* or
 * Server certificates in the Network Load Balancers
 * Guide.
 */
export const describeListenerCertificates: API.PaginatedOperationMethod<
  DescribeListenerCertificatesInput & RegionInput,
  DescribeListenerCertificatesOutput,
  DescribeListenerCertificatesError,
  Credentials | HttpClient.HttpClient,
  Certificate
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1376, __c43, 0) as any as S.Schema<DescribeListenerCertificatesInput>,
  output: __S(1377, __c43, 1) as any as S.Schema<DescribeListenerCertificatesOutput>,
  errors: [ListenerNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeListenerCertificates",
  pagination: { inputToken: "Marker", outputToken: "NextMarker", items: "Certificates" } as const,
  telemetry: TELEMETRY,
  span: "DescribeListenerCertificates",
})) as any;

export type DescribeListenersError =
  | ListenerNotFoundException
  | LoadBalancerNotFoundException
  | UnsupportedProtocolException
  | CommonErrors;
/**
 * Describes the specified listeners or the listeners for the specified Application Load
 * Balancer, Network Load Balancer, or Gateway Load Balancer. You must specify either a load
 * balancer or one or more listeners.
 */
export const describeListeners: API.PaginatedOperationMethod<
  DescribeListenersInput & RegionInput,
  DescribeListenersOutput,
  DescribeListenersError,
  Credentials | HttpClient.HttpClient,
  Listener
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1409, __c44, 1) as any as S.Schema<DescribeListenersInput>,
  output: __S(1410, __c44, 2) as any as S.Schema<DescribeListenersOutput>,
  errors: [ListenerNotFoundException, LoadBalancerNotFoundException, UnsupportedProtocolException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeListeners",
  pagination: { inputToken: "Marker", outputToken: "NextMarker", items: "Listeners" } as const,
  telemetry: TELEMETRY,
  span: "DescribeListeners",
})) as any;

export type DescribeLoadBalancerAttributesError = LoadBalancerNotFoundException | CommonErrors;
/**
 * Describes the attributes for the specified Application Load Balancer, Network Load
 * Balancer, or Gateway Load Balancer.
 *
 * For more information, see the following:
 *
 * - Load balancer attributes in the Application Load Balancers
 * Guide
 *
 * - Load balancer attributes in the Network Load Balancers
 * Guide
 *
 * - Load balancer attributes in the Gateway Load Balancers
 * Guide
 */
export const describeLoadBalancerAttributes: API.OperationMethod<
  DescribeLoadBalancerAttributesInput & RegionInput,
  DescribeLoadBalancerAttributesOutput,
  DescribeLoadBalancerAttributesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1440, __c45, 0) as any as S.Schema<DescribeLoadBalancerAttributesInput>,
  output: __S(1441, __c45, 1) as any as S.Schema<DescribeLoadBalancerAttributesOutput>,
  errors: [LoadBalancerNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeLoadBalancerAttributes",
  telemetry: TELEMETRY,
  span: "DescribeLoadBalancerAttributes",
}));

export type DescribeLoadBalancersError = LoadBalancerNotFoundException | CommonErrors;
/**
 * Describes the specified load balancers or all of your load balancers.
 */
export const describeLoadBalancers: API.PaginatedOperationMethod<
  DescribeLoadBalancersInput & RegionInput,
  DescribeLoadBalancersOutput,
  DescribeLoadBalancersError,
  Credentials | HttpClient.HttpClient,
  LoadBalancer
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1505, __c47, 1) as any as S.Schema<DescribeLoadBalancersInput>,
  output: __S(1506, __c47, 2) as any as S.Schema<DescribeLoadBalancersOutput>,
  errors: [LoadBalancerNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeLoadBalancers",
  pagination: { inputToken: "Marker", outputToken: "NextMarker", items: "LoadBalancers" } as const,
  telemetry: TELEMETRY,
  span: "DescribeLoadBalancers",
})) as any;

export type DescribeRulesError =
  | ListenerNotFoundException
  | RuleNotFoundException
  | UnsupportedProtocolException
  | CommonErrors;
/**
 * Describes the specified rules or the rules for the specified listener. You must specify
 * either a listener or rules.
 */
export const describeRules: API.PaginatedOperationMethod<
  DescribeRulesInput & RegionInput,
  DescribeRulesOutput,
  DescribeRulesError,
  Credentials | HttpClient.HttpClient,
  Rule
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1537, __c48, 1) as any as S.Schema<DescribeRulesInput>,
  output: __S(1538, __c48, 2) as any as S.Schema<DescribeRulesOutput>,
  errors: [ListenerNotFoundException, RuleNotFoundException, UnsupportedProtocolException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeRules",
  pagination: { inputToken: "Marker", outputToken: "NextMarker", items: "Rules" } as const,
  telemetry: TELEMETRY,
  span: "DescribeRules",
})) as any;

export type DescribeSSLPoliciesError = SSLPolicyNotFoundException | CommonErrors;
/**
 * Describes the specified policies or all policies used for SSL negotiation.
 *
 * For more information, see Security policies in the *Application Load Balancers Guide* and
 * Security policies in the *Network Load Balancers Guide*.
 */
export const describeSSLPolicies: API.OperationMethod<
  DescribeSSLPoliciesInput & RegionInput,
  DescribeSSLPoliciesOutput,
  DescribeSSLPoliciesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1569, __c49, 1) as any as S.Schema<DescribeSSLPoliciesInput>,
  output: __S(1575, __c49, 7) as any as S.Schema<DescribeSSLPoliciesOutput>,
  errors: [SSLPolicyNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeSSLPolicies",
  telemetry: TELEMETRY,
  span: "DescribeSSLPolicies",
}));

export type DescribeTagsError =
  | ListenerNotFoundException
  | LoadBalancerNotFoundException
  | RuleNotFoundException
  | TargetGroupNotFoundException
  | TrustStoreNotFoundException
  | CommonErrors;
/**
 * Describes the tags for the specified Elastic Load Balancing resources. You can describe
 * the tags for one or more Application Load Balancers, Network Load Balancers, Gateway Load
 * Balancers, target groups, listeners, or rules.
 */
export const describeTags: API.OperationMethod<
  DescribeTagsInput & RegionInput,
  DescribeTagsOutput,
  DescribeTagsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1600, __c50, 0) as any as S.Schema<DescribeTagsInput>,
  output: __S(1603, __c50, 3) as any as S.Schema<DescribeTagsOutput>,
  errors: [
    ListenerNotFoundException,
    LoadBalancerNotFoundException,
    RuleNotFoundException,
    TargetGroupNotFoundException,
    TrustStoreNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeTags",
  telemetry: TELEMETRY,
  span: "DescribeTags",
}));

export type DescribeTargetGroupAttributesError = TargetGroupNotFoundException | CommonErrors;
/**
 * Describes the attributes for the specified target group.
 *
 * For more information, see the following:
 *
 * - Target group attributes in the Application Load Balancers
 * Guide
 *
 * - Target group attributes in the Network Load Balancers
 * Guide
 *
 * - Target group attributes in the Gateway Load Balancers
 * Guide
 */
export const describeTargetGroupAttributes: API.OperationMethod<
  DescribeTargetGroupAttributesInput & RegionInput,
  DescribeTargetGroupAttributesOutput,
  DescribeTargetGroupAttributesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1632, __c51, 0) as any as S.Schema<DescribeTargetGroupAttributesInput>,
  output: __S(1633, __c51, 1) as any as S.Schema<DescribeTargetGroupAttributesOutput>,
  errors: [TargetGroupNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeTargetGroupAttributes",
  telemetry: TELEMETRY,
  span: "DescribeTargetGroupAttributes",
}));

export type DescribeTargetGroupsError =
  | LoadBalancerNotFoundException
  | TargetGroupNotFoundException
  | CommonErrors;
/**
 * Describes the specified target groups or all of your target groups. By default, all target
 * groups are described. Alternatively, you can specify one of the following to filter the
 * results: the ARN of the load balancer, the names of one or more target groups, or the ARNs of
 * one or more target groups.
 */
export const describeTargetGroups: API.PaginatedOperationMethod<
  DescribeTargetGroupsInput & RegionInput,
  DescribeTargetGroupsOutput,
  DescribeTargetGroupsError,
  Credentials | HttpClient.HttpClient,
  TargetGroup
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1698, __c53, 2) as any as S.Schema<DescribeTargetGroupsInput>,
  output: __S(1699, __c53, 3) as any as S.Schema<DescribeTargetGroupsOutput>,
  errors: [LoadBalancerNotFoundException, TargetGroupNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeTargetGroups",
  pagination: { inputToken: "Marker", outputToken: "NextMarker", items: "TargetGroups" } as const,
  telemetry: TELEMETRY,
  span: "DescribeTargetGroups",
})) as any;

export type DescribeTargetHealthError =
  | HealthUnavailableException
  | InvalidTargetException
  | TargetGroupNotFoundException
  | CommonErrors;
/**
 * Describes the health of the specified targets or all of your targets.
 */
export const describeTargetHealth: API.OperationMethod<
  DescribeTargetHealthInput & RegionInput,
  DescribeTargetHealthOutput,
  DescribeTargetHealthError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1729, __c54, 1) as any as S.Schema<DescribeTargetHealthInput>,
  output: __S(1735, __c54, 7) as any as S.Schema<DescribeTargetHealthOutput>,
  errors: [HealthUnavailableException, InvalidTargetException, TargetGroupNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeTargetHealth",
  telemetry: TELEMETRY,
  span: "DescribeTargetHealth",
}));

export type DescribeTrustStoreAssociationsError = TrustStoreNotFoundException | CommonErrors;
/**
 * Describes all resources associated with the specified trust store.
 */
export const describeTrustStoreAssociations: API.PaginatedOperationMethod<
  DescribeTrustStoreAssociationsInput & RegionInput,
  DescribeTrustStoreAssociationsOutput,
  DescribeTrustStoreAssociationsError,
  Credentials | HttpClient.HttpClient,
  TrustStoreAssociation
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1760, __c55, 0) as any as S.Schema<DescribeTrustStoreAssociationsInput>,
  output: __S(1763, __c55, 3) as any as S.Schema<DescribeTrustStoreAssociationsOutput>,
  errors: [TrustStoreNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeTrustStoreAssociations",
  pagination: {
    inputToken: "Marker",
    outputToken: "NextMarker",
    items: "TrustStoreAssociations",
    pageSize: "PageSize",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeTrustStoreAssociations",
})) as any;

export type DescribeTrustStoreRevocationsError =
  | RevocationIdNotFoundException
  | TrustStoreNotFoundException
  | CommonErrors;
/**
 * Describes the revocation files in use by the specified trust store or revocation
 * files.
 */
export const describeTrustStoreRevocations: API.PaginatedOperationMethod<
  DescribeTrustStoreRevocationsInput & RegionInput,
  DescribeTrustStoreRevocationsOutput,
  DescribeTrustStoreRevocationsError,
  Credentials | HttpClient.HttpClient,
  DescribeTrustStoreRevocation
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1792, __c56, 0) as any as S.Schema<DescribeTrustStoreRevocationsInput>,
  output: __S(1795, __c56, 3) as any as S.Schema<DescribeTrustStoreRevocationsOutput>,
  errors: [RevocationIdNotFoundException, TrustStoreNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeTrustStoreRevocations",
  pagination: {
    inputToken: "Marker",
    outputToken: "NextMarker",
    items: "TrustStoreRevocations",
    pageSize: "PageSize",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeTrustStoreRevocations",
})) as any;

export type DescribeTrustStoresError = TrustStoreNotFoundException | CommonErrors;
/**
 * Describes all trust stores for the specified account.
 */
export const describeTrustStores: API.PaginatedOperationMethod<
  DescribeTrustStoresInput & RegionInput,
  DescribeTrustStoresOutput,
  DescribeTrustStoresError,
  Credentials | HttpClient.HttpClient,
  TrustStore
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1858, __c58, 2) as any as S.Schema<DescribeTrustStoresInput>,
  output: __S(1859, __c58, 3) as any as S.Schema<DescribeTrustStoresOutput>,
  errors: [TrustStoreNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeTrustStores",
  pagination: {
    inputToken: "Marker",
    outputToken: "NextMarker",
    items: "TrustStores",
    pageSize: "PageSize",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeTrustStores",
})) as any;

export type GetResourcePolicyError = ResourceNotFoundException | CommonErrors;
/**
 * Retrieves the resource policy for a specified resource.
 */
export const getResourcePolicy: API.OperationMethod<
  GetResourcePolicyInput & RegionInput,
  GetResourcePolicyOutput,
  GetResourcePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1888, __c59, 0) as any as S.Schema<GetResourcePolicyInput>,
  output: __S(1889, __c59, 1) as any as S.Schema<GetResourcePolicyOutput>,
  errors: [ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetResourcePolicy",
  telemetry: TELEMETRY,
  span: "GetResourcePolicy",
}));

export type GetTrustStoreCaCertificatesBundleError = TrustStoreNotFoundException | CommonErrors;
/**
 * Retrieves the ca certificate bundle.
 *
 * This action returns a pre-signed S3 URI which is
 * active for ten minutes.
 */
export const getTrustStoreCaCertificatesBundle: API.OperationMethod<
  GetTrustStoreCaCertificatesBundleInput & RegionInput,
  GetTrustStoreCaCertificatesBundleOutput,
  GetTrustStoreCaCertificatesBundleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1920, __c60, 0) as any as S.Schema<GetTrustStoreCaCertificatesBundleInput>,
  output: __S(1921, __c60, 1) as any as S.Schema<GetTrustStoreCaCertificatesBundleOutput>,
  errors: [TrustStoreNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTrustStoreCaCertificatesBundle",
  telemetry: TELEMETRY,
  span: "GetTrustStoreCaCertificatesBundle",
}));

export type GetTrustStoreRevocationContentError =
  | RevocationIdNotFoundException
  | TrustStoreNotFoundException
  | CommonErrors;
/**
 * Retrieves the specified revocation file.
 *
 * This action returns a pre-signed S3 URI which is
 * active for ten minutes.
 */
export const getTrustStoreRevocationContent: API.OperationMethod<
  GetTrustStoreRevocationContentInput & RegionInput,
  GetTrustStoreRevocationContentOutput,
  GetTrustStoreRevocationContentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1952, __c61, 0) as any as S.Schema<GetTrustStoreRevocationContentInput>,
  output: __S(1953, __c61, 1) as any as S.Schema<GetTrustStoreRevocationContentOutput>,
  errors: [RevocationIdNotFoundException, TrustStoreNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTrustStoreRevocationContent",
  telemetry: TELEMETRY,
  span: "GetTrustStoreRevocationContent",
}));

export type ModifyCapacityReservationError =
  | CapacityDecreaseRequestsLimitExceededException
  | CapacityReservationPendingException
  | CapacityUnitsLimitExceededException
  | InsufficientCapacityException
  | InvalidConfigurationRequestException
  | LoadBalancerNotFoundException
  | OperationNotPermittedException
  | PriorRequestNotCompleteException
  | CommonErrors;
/**
 * Modifies the capacity reservation of the specified load balancer.
 *
 * When modifying capacity reservation, you must include at least one `MinimumLoadBalancerCapacity`
 * or `ResetCapacityReservation`.
 */
export const modifyCapacityReservation: API.OperationMethod<
  ModifyCapacityReservationInput & RegionInput,
  ModifyCapacityReservationOutput,
  ModifyCapacityReservationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1984, __c62, 0) as any as S.Schema<ModifyCapacityReservationInput>,
  output: __S(1985, __c62, 1) as any as S.Schema<ModifyCapacityReservationOutput>,
  errors: [
    CapacityDecreaseRequestsLimitExceededException,
    CapacityReservationPendingException,
    CapacityUnitsLimitExceededException,
    InsufficientCapacityException,
    InvalidConfigurationRequestException,
    LoadBalancerNotFoundException,
    OperationNotPermittedException,
    PriorRequestNotCompleteException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyCapacityReservation",
  telemetry: TELEMETRY,
  span: "ModifyCapacityReservation",
}));

export type ModifyIpPoolsError = LoadBalancerNotFoundException | CommonErrors;
/**
 * [Application Load Balancers] Modify the IP pool associated to a load balancer.
 */
export const modifyIpPools: API.OperationMethod<
  ModifyIpPoolsInput & RegionInput,
  ModifyIpPoolsOutput,
  ModifyIpPoolsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2017, __c63, 1) as any as S.Schema<ModifyIpPoolsInput>,
  output: __S(2018, __c63, 2) as any as S.Schema<ModifyIpPoolsOutput>,
  errors: [LoadBalancerNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyIpPools",
  telemetry: TELEMETRY,
  span: "ModifyIpPools",
}));

export type ModifyListenerError =
  | ALPNPolicyNotSupportedException
  | CertificateNotFoundException
  | DuplicateListenerException
  | IncompatibleProtocolsException
  | InvalidConfigurationRequestException
  | InvalidLoadBalancerActionException
  | ListenerNotFoundException
  | SSLPolicyNotFoundException
  | TargetGroupAssociationLimitException
  | TargetGroupNotFoundException
  | TooManyActionsException
  | TooManyCertificatesException
  | TooManyListenersException
  | TooManyRegistrationsForTargetIdException
  | TooManyTargetsException
  | TooManyUniqueTargetGroupsPerLoadBalancerException
  | TrustStoreNotFoundException
  | TrustStoreNotReadyException
  | UnsupportedProtocolException
  | CommonErrors;
/**
 * Replaces the specified properties of the specified listener. Any properties that you do
 * not specify remain unchanged.
 *
 * Changing the protocol from HTTPS to HTTP, or from TLS to TCP, removes the security policy
 * and default certificate properties. If you change the protocol from HTTP to HTTPS, or from TCP
 * to TLS, you must add the security policy and default certificate properties.
 *
 * To add an item to a list, remove an item from a list, or update an item in a list, you
 * must provide the entire list. For example, to add an action, specify a list with the current
 * actions plus the new action.
 */
export const modifyListener: API.OperationMethod<
  ModifyListenerInput & RegionInput,
  ModifyListenerOutput,
  ModifyListenerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2048, __c64, 0) as any as S.Schema<ModifyListenerInput>,
  output: __S(2049, __c64, 1) as any as S.Schema<ModifyListenerOutput>,
  errors: [
    ALPNPolicyNotSupportedException,
    CertificateNotFoundException,
    DuplicateListenerException,
    IncompatibleProtocolsException,
    InvalidConfigurationRequestException,
    InvalidLoadBalancerActionException,
    ListenerNotFoundException,
    SSLPolicyNotFoundException,
    TargetGroupAssociationLimitException,
    TargetGroupNotFoundException,
    TooManyActionsException,
    TooManyCertificatesException,
    TooManyListenersException,
    TooManyRegistrationsForTargetIdException,
    TooManyTargetsException,
    TooManyUniqueTargetGroupsPerLoadBalancerException,
    TrustStoreNotFoundException,
    TrustStoreNotReadyException,
    UnsupportedProtocolException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyListener",
  telemetry: TELEMETRY,
  span: "ModifyListener",
}));

export type ModifyListenerAttributesError =
  | InvalidConfigurationRequestException
  | ListenerNotFoundException
  | CommonErrors;
/**
 * Modifies the specified attributes of the specified listener.
 */
export const modifyListenerAttributes: API.OperationMethod<
  ModifyListenerAttributesInput & RegionInput,
  ModifyListenerAttributesOutput,
  ModifyListenerAttributesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2080, __c65, 0) as any as S.Schema<ModifyListenerAttributesInput>,
  output: __S(2081, __c65, 1) as any as S.Schema<ModifyListenerAttributesOutput>,
  errors: [InvalidConfigurationRequestException, ListenerNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyListenerAttributes",
  telemetry: TELEMETRY,
  span: "ModifyListenerAttributes",
}));

export type ModifyLoadBalancerAttributesError =
  | InvalidConfigurationRequestException
  | LoadBalancerNotFoundException
  | CommonErrors;
/**
 * Modifies the specified attributes of the specified Application Load Balancer, Network Load
 * Balancer, or Gateway Load Balancer.
 *
 * If any of the specified attributes can't be modified as requested, the call fails. Any
 * existing attributes that you do not modify retain their current values.
 */
export const modifyLoadBalancerAttributes: API.OperationMethod<
  ModifyLoadBalancerAttributesInput & RegionInput,
  ModifyLoadBalancerAttributesOutput,
  ModifyLoadBalancerAttributesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2112, __c66, 0) as any as S.Schema<ModifyLoadBalancerAttributesInput>,
  output: __S(2113, __c66, 1) as any as S.Schema<ModifyLoadBalancerAttributesOutput>,
  errors: [InvalidConfigurationRequestException, LoadBalancerNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyLoadBalancerAttributes",
  telemetry: TELEMETRY,
  span: "ModifyLoadBalancerAttributes",
}));

export type ModifyRuleError =
  | IncompatibleProtocolsException
  | InvalidLoadBalancerActionException
  | OperationNotPermittedException
  | RuleNotFoundException
  | TargetGroupAssociationLimitException
  | TargetGroupNotFoundException
  | TooManyActionsException
  | TooManyRegistrationsForTargetIdException
  | TooManyTargetsException
  | TooManyUniqueTargetGroupsPerLoadBalancerException
  | UnsupportedProtocolException
  | CommonErrors;
/**
 * Replaces the specified properties of the specified rule. Any properties that you do not
 * specify are unchanged.
 *
 * To add an item to a list, remove an item from a list, or update an item in a list, you
 * must provide the entire list. For example, to add an action, specify a list with the current
 * actions plus the new action.
 */
export const modifyRule: API.OperationMethod<
  ModifyRuleInput & RegionInput,
  ModifyRuleOutput,
  ModifyRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2144, __c67, 0) as any as S.Schema<ModifyRuleInput>,
  output: __S(2145, __c67, 1) as any as S.Schema<ModifyRuleOutput>,
  errors: [
    IncompatibleProtocolsException,
    InvalidLoadBalancerActionException,
    OperationNotPermittedException,
    RuleNotFoundException,
    TargetGroupAssociationLimitException,
    TargetGroupNotFoundException,
    TooManyActionsException,
    TooManyRegistrationsForTargetIdException,
    TooManyTargetsException,
    TooManyUniqueTargetGroupsPerLoadBalancerException,
    UnsupportedProtocolException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyRule",
  telemetry: TELEMETRY,
  span: "ModifyRule",
}));

export type ModifyTargetGroupError =
  | InvalidConfigurationRequestException
  | TargetGroupNotFoundException
  | CommonErrors;
/**
 * Modifies the health checks used when evaluating the health state of the targets in the
 * specified target group.
 */
export const modifyTargetGroup: API.OperationMethod<
  ModifyTargetGroupInput & RegionInput,
  ModifyTargetGroupOutput,
  ModifyTargetGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2176, __c68, 0) as any as S.Schema<ModifyTargetGroupInput>,
  output: __S(2177, __c68, 1) as any as S.Schema<ModifyTargetGroupOutput>,
  errors: [InvalidConfigurationRequestException, TargetGroupNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyTargetGroup",
  telemetry: TELEMETRY,
  span: "ModifyTargetGroup",
}));

export type ModifyTargetGroupAttributesError =
  | InvalidConfigurationRequestException
  | TargetGroupNotFoundException
  | CommonErrors;
/**
 * Modifies the specified attributes of the specified target group.
 */
export const modifyTargetGroupAttributes: API.OperationMethod<
  ModifyTargetGroupAttributesInput & RegionInput,
  ModifyTargetGroupAttributesOutput,
  ModifyTargetGroupAttributesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2208, __c69, 0) as any as S.Schema<ModifyTargetGroupAttributesInput>,
  output: __S(2209, __c69, 1) as any as S.Schema<ModifyTargetGroupAttributesOutput>,
  errors: [InvalidConfigurationRequestException, TargetGroupNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyTargetGroupAttributes",
  telemetry: TELEMETRY,
  span: "ModifyTargetGroupAttributes",
}));

export type ModifyTrustStoreError =
  | CaCertificatesBundleNotFoundException
  | InvalidCaCertificatesBundleException
  | TrustStoreNotFoundException
  | CommonErrors;
/**
 * Update the ca certificate bundle for the specified trust store.
 */
export const modifyTrustStore: API.OperationMethod<
  ModifyTrustStoreInput & RegionInput,
  ModifyTrustStoreOutput,
  ModifyTrustStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2240, __c70, 0) as any as S.Schema<ModifyTrustStoreInput>,
  output: __S(2241, __c70, 1) as any as S.Schema<ModifyTrustStoreOutput>,
  errors: [
    CaCertificatesBundleNotFoundException,
    InvalidCaCertificatesBundleException,
    TrustStoreNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyTrustStore",
  telemetry: TELEMETRY,
  span: "ModifyTrustStore",
}));

export type RegisterTargetsError =
  | InvalidTargetException
  | TargetGroupNotFoundException
  | TooManyRegistrationsForTargetIdException
  | TooManyTargetsException
  | CommonErrors;
/**
 * Registers the specified targets with the specified target group.
 *
 * If the target is an EC2 instance, it must be in the `running` state when you
 * register it.
 *
 * By default, the load balancer routes requests to registered targets using the protocol and
 * port for the target group. Alternatively, you can override the port for a target when you
 * register it. You can register each EC2 instance or IP address with the same target group
 * multiple times using different ports.
 *
 * For more information, see the following:
 *
 * - Register
 * targets for your Application Load Balancer
 *
 * - Register targets
 * for your Network Load Balancer
 *
 * - Register targets for your
 * Gateway Load Balancer
 */
export const registerTargets: API.OperationMethod<
  RegisterTargetsInput & RegionInput,
  RegisterTargetsOutput,
  RegisterTargetsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2272, __c71, 0) as any as S.Schema<RegisterTargetsInput>,
  output: __S(2273, __c71, 1) as any as S.Schema<RegisterTargetsOutput>,
  errors: [
    InvalidTargetException,
    TargetGroupNotFoundException,
    TooManyRegistrationsForTargetIdException,
    TooManyTargetsException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RegisterTargets",
  telemetry: TELEMETRY,
  span: "RegisterTargets",
}));

export type RemoveListenerCertificatesError =
  | ListenerNotFoundException
  | OperationNotPermittedException
  | CommonErrors;
/**
 * Removes the specified certificate from the certificate list for the specified HTTPS or TLS
 * listener.
 */
export const removeListenerCertificates: API.OperationMethod<
  RemoveListenerCertificatesInput & RegionInput,
  RemoveListenerCertificatesOutput,
  RemoveListenerCertificatesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<RemoveListenerCertificatesInput>,
  output: __S(1, __c0, 1) as any as S.Schema<RemoveListenerCertificatesOutput>,
  errors: [ListenerNotFoundException, OperationNotPermittedException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveListenerCertificates",
  telemetry: TELEMETRY,
  span: "RemoveListenerCertificates",
}));

export type RemoveTagsError =
  | ListenerNotFoundException
  | LoadBalancerNotFoundException
  | RuleNotFoundException
  | TargetGroupNotFoundException
  | TooManyTagsException
  | TrustStoreNotFoundException
  | CommonErrors;
/**
 * Removes the specified tags from the specified Elastic Load Balancing resources. You can
 * remove the tags for one or more Application Load Balancers, Network Load Balancers, Gateway
 * Load Balancers, target groups, listeners, or rules.
 */
export const removeTags: API.OperationMethod<
  RemoveTagsInput & RegionInput,
  RemoveTagsOutput,
  RemoveTagsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(33, __c1, 1) as any as S.Schema<RemoveTagsInput>,
  output: __S(34, __c1, 2) as any as S.Schema<RemoveTagsOutput>,
  errors: [
    ListenerNotFoundException,
    LoadBalancerNotFoundException,
    RuleNotFoundException,
    TargetGroupNotFoundException,
    TooManyTagsException,
    TrustStoreNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveTags",
  telemetry: TELEMETRY,
  span: "RemoveTags",
}));

export type RemoveTrustStoreRevocationsError =
  | RevocationIdNotFoundException
  | TrustStoreNotFoundException
  | CommonErrors;
/**
 * Removes the specified revocation file from the specified trust store.
 */
export const removeTrustStoreRevocations: API.OperationMethod<
  RemoveTrustStoreRevocationsInput & RegionInput,
  RemoveTrustStoreRevocationsOutput,
  RemoveTrustStoreRevocationsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c2, 0) as any as S.Schema<RemoveTrustStoreRevocationsInput>,
  output: __S(65, __c2, 1) as any as S.Schema<RemoveTrustStoreRevocationsOutput>,
  errors: [RevocationIdNotFoundException, TrustStoreNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveTrustStoreRevocations",
  telemetry: TELEMETRY,
  span: "RemoveTrustStoreRevocations",
}));

export type SetIpAddressTypeError =
  | InvalidConfigurationRequestException
  | InvalidSubnetException
  | LoadBalancerNotFoundException
  | CommonErrors;
/**
 * Sets the type of IP addresses used by the subnets of the specified load balancer.
 */
export const setIpAddressType: API.OperationMethod<
  SetIpAddressTypeInput & RegionInput,
  SetIpAddressTypeOutput,
  SetIpAddressTypeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c3, 0) as any as S.Schema<SetIpAddressTypeInput>,
  output: __S(97, __c3, 1) as any as S.Schema<SetIpAddressTypeOutput>,
  errors: [
    InvalidConfigurationRequestException,
    InvalidSubnetException,
    LoadBalancerNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetIpAddressType",
  telemetry: TELEMETRY,
  span: "SetIpAddressType",
}));

export type SetRulePrioritiesError =
  | OperationNotPermittedException
  | PriorityInUseException
  | RuleNotFoundException
  | CommonErrors;
/**
 * Sets the priorities of the specified rules.
 *
 * You can reorder the rules as long as there are no priority conflicts in the new order. Any
 * existing rules that you do not specify retain their current priority.
 */
export const setRulePriorities: API.OperationMethod<
  SetRulePrioritiesInput & RegionInput,
  SetRulePrioritiesOutput,
  SetRulePrioritiesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(130, __c4, 2) as any as S.Schema<SetRulePrioritiesInput>,
  output: __S(131, __c4, 3) as any as S.Schema<SetRulePrioritiesOutput>,
  errors: [OperationNotPermittedException, PriorityInUseException, RuleNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetRulePriorities",
  telemetry: TELEMETRY,
  span: "SetRulePriorities",
}));

export type SetSecurityGroupsError =
  | InvalidConfigurationRequestException
  | InvalidSecurityGroupException
  | LoadBalancerNotFoundException
  | CommonErrors;
/**
 * Associates the specified security groups with the specified Application Load Balancer or
 * Network Load Balancer. The specified security groups override the previously associated
 * security groups.
 *
 * You can't perform this operation on a Network Load Balancer unless you specified a
 * security group for the load balancer when you created it.
 *
 * You can't associate a security group with a Gateway Load Balancer.
 */
export const setSecurityGroups: API.OperationMethod<
  SetSecurityGroupsInput & RegionInput,
  SetSecurityGroupsOutput,
  SetSecurityGroupsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c5, 0) as any as S.Schema<SetSecurityGroupsInput>,
  output: __S(161, __c5, 1) as any as S.Schema<SetSecurityGroupsOutput>,
  errors: [
    InvalidConfigurationRequestException,
    InvalidSecurityGroupException,
    LoadBalancerNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetSecurityGroups",
  telemetry: TELEMETRY,
  span: "SetSecurityGroups",
}));

export type SetSubnetsError =
  | AllocationIdNotFoundException
  | AvailabilityZoneNotSupportedException
  | CapacityReservationPendingException
  | InvalidConfigurationRequestException
  | InvalidSubnetException
  | LoadBalancerNotFoundException
  | SubnetNotFoundException
  | CommonErrors;
/**
 * Enables the Availability Zones for the specified public subnets for the specified
 * Application Load Balancer, Network Load Balancer or Gateway Load Balancer. The specified subnets
 * replace the previously enabled subnets.
 */
export const setSubnets: API.OperationMethod<
  SetSubnetsInput & RegionInput,
  SetSubnetsOutput,
  SetSubnetsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c6, 0) as any as S.Schema<SetSubnetsInput>,
  output: __S(193, __c6, 1) as any as S.Schema<SetSubnetsOutput>,
  errors: [
    AllocationIdNotFoundException,
    AvailabilityZoneNotSupportedException,
    CapacityReservationPendingException,
    InvalidConfigurationRequestException,
    InvalidSubnetException,
    LoadBalancerNotFoundException,
    SubnetNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetSubnets",
  telemetry: TELEMETRY,
  span: "SetSubnets",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ListenerArn: S.optional(S.String),
          Certificates: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RemoveListenerCertificatesInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "RemoveListenerCertificatesOutput",
      });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          ResourceArns: S.optional(__S(352, __c11, 0)),
          TagKeys: S.optional(__S(32, __c1, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RemoveTagsInput" });
    case 2:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "RemoveTagsOutput" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TrustStoreArn: S.optional(S.String),
          RevocationIds: S.optional(__S(1824, __c57, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RemoveTrustStoreRevocationsInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "RemoveTrustStoreRevocationsOutput",
      });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          LoadBalancerArn: S.optional(S.String),
          IpAddressType: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SetIpAddressTypeInput" });
    case 1:
      return S.suspend(() => S.Struct({ IpAddressType: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "SetIpAddressTypeOutput",
      });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RuleArn: S.optional(S.String), Priority: S.optional(S.Number) }),
      ).annotate({ identifier: "RulePriorityPair" });
    case 1:
      return S.Array(__S(128, __c4, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ RulePriorities: S.optional(__S(129, __c4, 1)) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "SetRulePrioritiesInput" });
    case 3:
      return S.suspend(() =>
        S.Struct({ Rules: S.optional(__S(785, __c24, 17)) }).pipe(ns),
      ).annotate({ identifier: "SetRulePrioritiesOutput" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          LoadBalancerArn: S.optional(S.String),
          SecurityGroups: S.optional(__S(608, __c19, 0)),
          EnforceSecurityGroupInboundRulesOnPrivateLinkTraffic: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SetSecurityGroupsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SecurityGroupIds: S.optional(__S(608, __c19, 0)),
          EnforceSecurityGroupInboundRulesOnPrivateLinkTraffic: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "SetSecurityGroupsOutput" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          LoadBalancerArn: S.optional(S.String),
          Subnets: S.optional(__S(544, __c17, 0)),
          SubnetMappings: S.optional(__S(546, __c17, 2)),
          IpAddressType: S.optional(S.String),
          EnablePrefixForIpv6SourceNat: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SetSubnetsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AvailabilityZones: S.optional(__S(644, __c20, 4)),
          IpAddressType: S.optional(S.String),
          EnablePrefixForIpv6SourceNat: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "SetSubnetsOutput" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ListenerArn: S.optional(S.String),
          Certificates: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AddListenerCertificatesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Certificates: S.optional(__S(257, __c8, 1)) }).pipe(ns),
      ).annotate({ identifier: "AddListenerCertificatesOutput" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CertificateArn: S.optional(S.String), IsDefault: S.optional(S.Boolean) }),
      ).annotate({ identifier: "Certificate" });
    case 1:
      return S.Array(__S(256, __c8, 0));
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceArns: S.optional(__S(352, __c11, 0)),
          Tags: S.optional(__S(321, __c10, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AddTagsInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "AddTagsOutput" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Key: S.optional(S.String), Value: S.optional(S.String) }),
      ).annotate({ identifier: "Tag" });
    case 1:
      return S.Array(__S(320, __c10, 0));
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          S3Bucket: S.optional(S.String),
          S3Key: S.optional(S.String),
          S3ObjectVersion: S.optional(S.String),
          RevocationType: S.optional(S.String),
        }),
      ).annotate({ identifier: "RevocationContent" });
    case 1:
      return S.Array(__S(384, __c12, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          TrustStoreArn: S.optional(S.String),
          RevocationContents: S.optional(__S(385, __c12, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AddTrustStoreRevocationsInput" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          TrustStoreArn: S.optional(S.String),
          RevocationId: S.optional(S.Number),
          RevocationType: S.optional(S.String),
          NumberOfRevokedEntries: S.optional(S.Number),
        }),
      ).annotate({ identifier: "TrustStoreRevocation" });
    case 4:
      return S.Array(__S(387, __c12, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ TrustStoreRevocations: S.optional(__S(388, __c12, 4)) }).pipe(ns),
      ).annotate({ identifier: "AddTrustStoreRevocationsOutput" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          LoadBalancerArn: S.optional(S.String),
          Protocol: S.optional(S.String),
          Port: S.optional(S.Number),
          SslPolicy: S.optional(S.String),
          Certificates: S.optional(__S(257, __c8, 1)),
          DefaultActions: S.optional(__S(463, __c14, 15)),
          AlpnPolicy: S.optional(__S(480, __c15, 0)),
          Tags: S.optional(__S(321, __c10, 1)),
          MutualAuthentication: S.optional(__S(483, __c15, 3)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateListenerInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Listeners: S.optional(__S(485, __c15, 5)) }).pipe(ns),
      ).annotate({ identifier: "CreateListenerOutput" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
    case 1:
      return S.suspend(() =>
        S.Struct({
          Issuer: S.optional(S.String),
          AuthorizationEndpoint: S.optional(S.String),
          TokenEndpoint: S.optional(S.String),
          UserInfoEndpoint: S.optional(S.String),
          ClientId: S.optional(S.String),
          ClientSecret: S.optional(SensitiveString),
          SessionCookieName: S.optional(S.String),
          Scope: S.optional(S.String),
          SessionTimeout: S.optional(S.Number),
          AuthenticationRequestExtraParams: S.optional(__S(448, __c14, 0)),
          OnUnauthenticatedRequest: S.optional(S.String),
          UseExistingClientSecret: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "AuthenticateOidcActionConfig" });
    case 2:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
    case 3:
      return S.suspend(() =>
        S.Struct({
          UserPoolArn: S.optional(S.String),
          UserPoolClientId: S.optional(S.String),
          UserPoolDomain: S.optional(S.String),
          SessionCookieName: S.optional(S.String),
          Scope: S.optional(S.String),
          SessionTimeout: S.optional(S.Number),
          AuthenticationRequestExtraParams: S.optional(__S(450, __c14, 2)),
          OnUnauthenticatedRequest: S.optional(S.String),
        }),
      ).annotate({ identifier: "AuthenticateCognitoActionConfig" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          Protocol: S.optional(S.String),
          Port: S.optional(S.String),
          Host: S.optional(S.String),
          Path: S.optional(S.String),
          Query: S.optional(S.String),
          StatusCode: S.optional(S.String),
        }),
      ).annotate({ identifier: "RedirectActionConfig" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          MessageBody: S.optional(S.String),
          StatusCode: S.optional(S.String),
          ContentType: S.optional(S.String),
        }),
      ).annotate({ identifier: "FixedResponseActionConfig" });
    case 6:
      return S.suspend(() =>
        S.Struct({ TargetGroupArn: S.optional(S.String), Weight: S.optional(S.Number) }),
      ).annotate({ identifier: "TargetGroupTuple" });
    case 7:
      return S.Array(__S(454, __c14, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({ Enabled: S.optional(S.Boolean), DurationSeconds: S.optional(S.Number) }),
      ).annotate({ identifier: "TargetGroupStickinessConfig" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          TargetGroups: S.optional(__S(455, __c14, 7)),
          TargetGroupStickinessConfig: S.optional(__S(456, __c14, 8)),
        }),
      ).annotate({ identifier: "ForwardActionConfig" });
    case 10:
      return S.Array(S.String);
    case 11:
      return S.suspend(() =>
        S.Struct({
          Format: S.optional(S.String),
          Name: S.optional(S.String),
          Values: S.optional(__S(458, __c14, 10)),
        }),
      ).annotate({ identifier: "JwtValidationActionAdditionalClaim" });
    case 12:
      return S.Array(__S(459, __c14, 11));
    case 13:
      return S.suspend(() =>
        S.Struct({
          JwksEndpoint: S.optional(S.String),
          Issuer: S.optional(S.String),
          AdditionalClaims: S.optional(__S(460, __c14, 12)),
        }),
      ).annotate({ identifier: "JwtValidationActionConfig" });
    case 14:
      return S.suspend(() =>
        S.Struct({
          Type: S.optional(S.String),
          TargetGroupArn: S.optional(S.String),
          AuthenticateOidcConfig: S.optional(__S(449, __c14, 1)),
          AuthenticateCognitoConfig: S.optional(__S(451, __c14, 3)),
          Order: S.optional(S.Number),
          RedirectConfig: S.optional(__S(452, __c14, 4)),
          FixedResponseConfig: S.optional(__S(453, __c14, 5)),
          ForwardConfig: S.optional(__S(457, __c14, 9)),
          JwtValidationConfig: S.optional(__S(461, __c14, 13)),
        }),
      ).annotate({ identifier: "Action" });
    case 15:
      return S.Array(__S(462, __c14, 14));
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          Field: S.optional(S.String),
          Action: S.optional(S.String),
          MatchType: S.optional(S.String),
          Value: S.optional(S.String),
        }),
      ).annotate({ identifier: "ClientCertificateIdentityFilter" });
    case 2:
      return S.Array(__S(481, __c15, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Mode: S.optional(S.String),
          TrustStoreArn: S.optional(S.String),
          IgnoreClientCertificateExpiry: S.optional(S.Boolean),
          TrustStoreAssociationStatus: S.optional(S.String),
          AdvertiseTrustStoreCaNames: S.optional(S.String),
          ClientCertificateIdentityFilters: S.optional(__S(482, __c15, 2)),
        }),
      ).annotate({ identifier: "MutualAuthenticationAttributes" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          ListenerArn: S.optional(S.String),
          LoadBalancerArn: S.optional(S.String),
          Port: S.optional(S.Number),
          Protocol: S.optional(S.String),
          Certificates: S.optional(__S(257, __c8, 1)),
          SslPolicy: S.optional(S.String),
          DefaultActions: S.optional(__S(463, __c14, 15)),
          AlpnPolicy: S.optional(__S(480, __c15, 0)),
          MutualAuthentication: S.optional(__S(483, __c15, 3)),
        }),
      ).annotate({ identifier: "Listener" });
    case 5:
      return S.Array(__S(484, __c15, 4));
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          Subnets: S.optional(__S(544, __c17, 0)),
          SubnetMappings: S.optional(__S(546, __c17, 2)),
          SecurityGroups: S.optional(__S(608, __c19, 0)),
          Scheme: S.optional(S.String),
          Tags: S.optional(__S(321, __c10, 1)),
          Type: S.optional(S.String),
          IpAddressType: S.optional(S.String),
          CustomerOwnedIpv4Pool: S.optional(S.String),
          EnablePrefixForIpv6SourceNat: S.optional(S.String),
          IpamPools: S.optional(__S(672, __c21, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateLoadBalancerInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ LoadBalancers: S.optional(__S(578, __c18, 2)) }).pipe(ns),
      ).annotate({ identifier: "CreateLoadBalancerOutput" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          SubnetId: S.optional(S.String),
          AllocationId: S.optional(S.String),
          PrivateIPv4Address: S.optional(S.String),
          IPv6Address: S.optional(S.String),
          SourceNatIpv6Prefix: S.optional(S.String),
        }),
      ).annotate({ identifier: "SubnetMapping" });
    case 2:
      return S.Array(__S(545, __c17, 1));
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Code: S.optional(S.String), Reason: S.optional(S.String) }),
      ).annotate({ identifier: "LoadBalancerState" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          LoadBalancerArn: S.optional(S.String),
          DNSName: S.optional(S.String),
          CanonicalHostedZoneId: S.optional(S.String),
          CreatedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          LoadBalancerName: S.optional(S.String),
          Scheme: S.optional(S.String),
          VpcId: S.optional(S.String),
          State: S.optional(__S(576, __c18, 0)),
          Type: S.optional(S.String),
          AvailabilityZones: S.optional(__S(644, __c20, 4)),
          SecurityGroups: S.optional(__S(608, __c19, 0)),
          IpAddressType: S.optional(S.String),
          CustomerOwnedIpv4Pool: S.optional(S.String),
          EnforceSecurityGroupInboundRulesOnPrivateLinkTraffic: S.optional(S.String),
          EnablePrefixForIpv6SourceNat: S.optional(S.String),
          IpamPools: S.optional(__S(672, __c21, 0)),
        }),
      ).annotate({ identifier: "LoadBalancer" });
    case 2:
      return S.Array(__S(577, __c18, 1));
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          IpAddress: S.optional(S.String),
          AllocationId: S.optional(S.String),
          PrivateIPv4Address: S.optional(S.String),
          IPv6Address: S.optional(S.String),
        }),
      ).annotate({ identifier: "LoadBalancerAddress" });
    case 1:
      return S.Array(__S(640, __c20, 0));
    case 2:
      return S.Array(S.String);
    case 3:
      return S.suspend(() =>
        S.Struct({
          ZoneName: S.optional(S.String),
          SubnetId: S.optional(S.String),
          OutpostId: S.optional(S.String),
          LoadBalancerAddresses: S.optional(__S(641, __c20, 1)),
          SourceNatIpv6Prefixes: S.optional(__S(642, __c20, 2)),
        }),
      ).annotate({ identifier: "AvailabilityZone" });
    case 4:
      return S.Array(__S(643, __c20, 3));
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Ipv4IpamPoolId: S.optional(S.String) })).annotate({
        identifier: "IpamPools",
      });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ListenerArn: S.optional(S.String),
          Conditions: S.optional(__S(777, __c24, 9)),
          Priority: S.optional(S.Number),
          Actions: S.optional(__S(463, __c14, 15)),
          Tags: S.optional(__S(321, __c10, 1)),
          Transforms: S.optional(__S(783, __c24, 15)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateRuleInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Rules: S.optional(__S(785, __c24, 17)) }).pipe(ns),
      ).annotate({ identifier: "CreateRuleOutput" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Values: S.optional(__S(736, __c23, 0)),
          RegexValues: S.optional(__S(736, __c23, 0)),
        }),
      ).annotate({ identifier: "HostHeaderConditionConfig" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Values: S.optional(__S(736, __c23, 0)),
          RegexValues: S.optional(__S(736, __c23, 0)),
        }),
      ).annotate({ identifier: "PathPatternConditionConfig" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          HttpHeaderName: S.optional(S.String),
          Values: S.optional(__S(736, __c23, 0)),
          RegexValues: S.optional(__S(736, __c23, 0)),
        }),
      ).annotate({ identifier: "HttpHeaderConditionConfig" });
    case 3:
      return S.suspend(() =>
        S.Struct({ Key: S.optional(S.String), Value: S.optional(S.String) }),
      ).annotate({ identifier: "QueryStringKeyValuePair" });
    case 4:
      return S.Array(__S(771, __c24, 3));
    case 5:
      return S.suspend(() => S.Struct({ Values: S.optional(__S(772, __c24, 4)) })).annotate({
        identifier: "QueryStringConditionConfig",
      });
    case 6:
      return S.suspend(() => S.Struct({ Values: S.optional(__S(736, __c23, 0)) })).annotate({
        identifier: "HttpRequestMethodConditionConfig",
      });
    case 7:
      return S.suspend(() =>
        S.Struct({ Values: S.optional(__S(736, __c23, 0)), IpAddressType: S.optional(S.String) }),
      ).annotate({ identifier: "SourceIpConditionConfig" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          Field: S.optional(S.String),
          Values: S.optional(__S(736, __c23, 0)),
          HostHeaderConfig: S.optional(__S(768, __c24, 0)),
          PathPatternConfig: S.optional(__S(769, __c24, 1)),
          HttpHeaderConfig: S.optional(__S(770, __c24, 2)),
          QueryStringConfig: S.optional(__S(773, __c24, 5)),
          HttpRequestMethodConfig: S.optional(__S(774, __c24, 6)),
          SourceIpConfig: S.optional(__S(775, __c24, 7)),
          RegexValues: S.optional(__S(736, __c23, 0)),
        }),
      ).annotate({ identifier: "RuleCondition" });
    case 9:
      return S.Array(__S(776, __c24, 8));
    case 10:
      return S.suspend(() =>
        S.Struct({ Regex: S.optional(S.String), Replace: S.optional(S.String) }),
      ).annotate({ identifier: "RewriteConfig" });
    case 11:
      return S.Array(__S(778, __c24, 10));
    case 12:
      return S.suspend(() => S.Struct({ Rewrites: S.optional(__S(779, __c24, 11)) })).annotate({
        identifier: "HostHeaderRewriteConfig",
      });
    case 13:
      return S.suspend(() => S.Struct({ Rewrites: S.optional(__S(779, __c24, 11)) })).annotate({
        identifier: "UrlRewriteConfig",
      });
    case 14:
      return S.suspend(() =>
        S.Struct({
          Type: S.optional(S.String),
          HostHeaderRewriteConfig: S.optional(__S(780, __c24, 12)),
          UrlRewriteConfig: S.optional(__S(781, __c24, 13)),
        }),
      ).annotate({ identifier: "RuleTransform" });
    case 15:
      return S.Array(__S(782, __c24, 14));
    case 16:
      return S.suspend(() =>
        S.Struct({
          RuleArn: S.optional(S.String),
          Priority: S.optional(S.String),
          Conditions: S.optional(__S(777, __c24, 9)),
          Actions: S.optional(__S(463, __c14, 15)),
          IsDefault: S.optional(S.Boolean),
          Transforms: S.optional(__S(783, __c24, 15)),
        }),
      ).annotate({ identifier: "Rule" });
    case 17:
      return S.Array(__S(784, __c24, 16));
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          Protocol: S.optional(S.String),
          ProtocolVersion: S.optional(S.String),
          Port: S.optional(S.Number),
          VpcId: S.optional(S.String),
          HealthCheckProtocol: S.optional(S.String),
          HealthCheckPort: S.optional(S.String),
          HealthCheckEnabled: S.optional(S.Boolean),
          HealthCheckPath: S.optional(S.String),
          HealthCheckIntervalSeconds: S.optional(S.Number),
          HealthCheckTimeoutSeconds: S.optional(S.Number),
          HealthyThresholdCount: S.optional(S.Number),
          UnhealthyThresholdCount: S.optional(S.Number),
          Matcher: S.optional(__S(864, __c27, 0)),
          TargetType: S.optional(S.String),
          Tags: S.optional(__S(321, __c10, 1)),
          IpAddressType: S.optional(S.String),
          TargetControlPort: S.optional(S.Number),
          QuicCidEncryptionEnabled: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateTargetGroupInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ TargetGroups: S.optional(__S(867, __c27, 3)) }).pipe(ns),
      ).annotate({ identifier: "CreateTargetGroupOutput" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ HttpCode: S.optional(S.String), GrpcCode: S.optional(S.String) }),
      ).annotate({ identifier: "Matcher" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SecretArn: S.optional(S.String),
          SecretStatus: S.optional(S.String),
          Reason: S.optional(S.String),
        }),
      ).annotate({ identifier: "QuicCidEncryption" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          TargetGroupArn: S.optional(S.String),
          TargetGroupName: S.optional(S.String),
          Protocol: S.optional(S.String),
          Port: S.optional(S.Number),
          VpcId: S.optional(S.String),
          HealthCheckProtocol: S.optional(S.String),
          HealthCheckPort: S.optional(S.String),
          HealthCheckEnabled: S.optional(S.Boolean),
          HealthCheckIntervalSeconds: S.optional(S.Number),
          HealthCheckTimeoutSeconds: S.optional(S.Number),
          HealthyThresholdCount: S.optional(S.Number),
          UnhealthyThresholdCount: S.optional(S.Number),
          HealthCheckPath: S.optional(S.String),
          Matcher: S.optional(__S(864, __c27, 0)),
          LoadBalancerArns: S.optional(__S(832, __c26, 0)),
          TargetType: S.optional(S.String),
          ProtocolVersion: S.optional(S.String),
          IpAddressType: S.optional(S.String),
          TargetControlPort: S.optional(S.Number),
          QuicCidEncryption: S.optional(__S(865, __c27, 1)),
        }),
      ).annotate({ identifier: "TargetGroup" });
    case 3:
      return S.Array(__S(866, __c27, 2));
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          CaCertificatesBundleS3Bucket: S.optional(S.String),
          CaCertificatesBundleS3Key: S.optional(S.String),
          CaCertificatesBundleS3ObjectVersion: S.optional(S.String),
          Tags: S.optional(__S(321, __c10, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateTrustStoreInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ TrustStores: S.optional(__S(929, __c29, 1)) }).pipe(ns),
      ).annotate({ identifier: "CreateTrustStoreOutput" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          TrustStoreArn: S.optional(S.String),
          Status: S.optional(S.String),
          NumberOfCaCertificates: S.optional(S.Number),
          TotalRevokedEntries: S.optional(S.Number),
        }),
      ).annotate({ identifier: "TrustStore" });
    case 1:
      return S.Array(__S(928, __c29, 0));
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ListenerArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteListenerInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteListenerOutput",
      });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ LoadBalancerArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteLoadBalancerInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteLoadBalancerOutput",
      });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RuleArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteRuleInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "DeleteRuleOutput" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TrustStoreArn: S.optional(S.String), ResourceArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteSharedTrustStoreAssociationInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteSharedTrustStoreAssociationOutput",
      });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TargetGroupArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteTargetGroupInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteTargetGroupOutput",
      });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TrustStoreArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteTrustStoreInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteTrustStoreOutput",
      });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TargetGroupArn: S.optional(S.String),
          Targets: S.optional(__S(1185, __c37, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeregisterTargetsInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeregisterTargetsOutput",
      });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.optional(S.String),
          Port: S.optional(S.Number),
          AvailabilityZone: S.optional(S.String),
          QuicServerId: S.optional(S.String),
        }),
      ).annotate({ identifier: "TargetDescription" });
    case 1:
      return S.Array(__S(1184, __c37, 0));
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Marker: S.optional(S.String), PageSize: S.optional(S.Number) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeAccountLimitsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), Max: S.optional(S.String) }),
      ).annotate({ identifier: "Limit" });
    case 2:
      return S.Array(__S(1217, __c38, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Limits: S.optional(__S(1218, __c38, 2)),
          NextMarker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeAccountLimitsOutput" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ LoadBalancerArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeCapacityReservationInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          LastModifiedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          DecreaseRequestsRemaining: S.optional(S.Number),
          MinimumLoadBalancerCapacity: S.optional(__S(1280, __c40, 0)),
          CapacityReservationState: S.optional(__S(1283, __c40, 3)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeCapacityReservationOutput" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ CapacityUnits: S.optional(S.Number) })).annotate({
        identifier: "MinimumLoadBalancerCapacity",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({ Code: S.optional(S.String), Reason: S.optional(S.String) }),
      ).annotate({ identifier: "CapacityReservationStatus" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          State: S.optional(__S(1281, __c40, 1)),
          AvailabilityZone: S.optional(S.String),
          EffectiveCapacityUnits: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ZonalCapacityReservationState" });
    case 3:
      return S.Array(__S(1282, __c40, 2));
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ListenerArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeListenerAttributesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Attributes: S.optional(__S(1345, __c42, 1)) }).pipe(ns),
      ).annotate({ identifier: "DescribeListenerAttributesOutput" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Key: S.optional(S.String), Value: S.optional(S.String) }),
      ).annotate({ identifier: "ListenerAttribute" });
    case 1:
      return S.Array(__S(1344, __c42, 0));
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ListenerArn: S.optional(S.String),
          Marker: S.optional(S.String),
          PageSize: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeListenerCertificatesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Certificates: S.optional(__S(257, __c8, 1)),
          NextMarker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeListenerCertificatesOutput" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          LoadBalancerArn: S.optional(S.String),
          ListenerArns: S.optional(__S(1408, __c44, 0)),
          Marker: S.optional(S.String),
          PageSize: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeListenersInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          Listeners: S.optional(__S(485, __c15, 5)),
          NextMarker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeListenersOutput" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ LoadBalancerArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeLoadBalancerAttributesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Attributes: S.optional(__S(1473, __c46, 1)) }).pipe(ns),
      ).annotate({ identifier: "DescribeLoadBalancerAttributesOutput" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Key: S.optional(S.String), Value: S.optional(S.String) }),
      ).annotate({ identifier: "LoadBalancerAttribute" });
    case 1:
      return S.Array(__S(1472, __c46, 0));
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          LoadBalancerArns: S.optional(__S(832, __c26, 0)),
          Names: S.optional(__S(1504, __c47, 0)),
          Marker: S.optional(S.String),
          PageSize: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeLoadBalancersInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          LoadBalancers: S.optional(__S(578, __c18, 2)),
          NextMarker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeLoadBalancersOutput" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          ListenerArn: S.optional(S.String),
          RuleArns: S.optional(__S(1536, __c48, 0)),
          Marker: S.optional(S.String),
          PageSize: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeRulesInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({ Rules: S.optional(__S(785, __c24, 17)), NextMarker: S.optional(S.String) }).pipe(
          ns,
        ),
      ).annotate({ identifier: "DescribeRulesOutput" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          Names: S.optional(__S(1568, __c49, 0)),
          Marker: S.optional(S.String),
          PageSize: S.optional(S.Number),
          LoadBalancerType: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeSSLPoliciesInput" });
    case 2:
      return S.Array(S.String);
    case 3:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), Priority: S.optional(S.Number) }),
      ).annotate({ identifier: "Cipher" });
    case 4:
      return S.Array(__S(1571, __c49, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          SslProtocols: S.optional(__S(1570, __c49, 2)),
          Ciphers: S.optional(__S(1572, __c49, 4)),
          Name: S.optional(S.String),
          SupportedLoadBalancerTypes: S.optional(__S(736, __c23, 0)),
        }),
      ).annotate({ identifier: "SslPolicy" });
    case 6:
      return S.Array(__S(1573, __c49, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          SslPolicies: S.optional(__S(1574, __c49, 6)),
          NextMarker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeSSLPoliciesOutput" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArns: S.optional(__S(352, __c11, 0)) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeTagsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.optional(S.String), Tags: S.optional(__S(321, __c10, 1)) }),
      ).annotate({ identifier: "TagDescription" });
    case 2:
      return S.Array(__S(1601, __c50, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ TagDescriptions: S.optional(__S(1602, __c50, 2)) }).pipe(ns),
      ).annotate({ identifier: "DescribeTagsOutput" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TargetGroupArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeTargetGroupAttributesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Attributes: S.optional(__S(1665, __c52, 1)) }).pipe(ns),
      ).annotate({ identifier: "DescribeTargetGroupAttributesOutput" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Key: S.optional(S.String), Value: S.optional(S.String) }),
      ).annotate({ identifier: "TargetGroupAttribute" });
    case 1:
      return S.Array(__S(1664, __c52, 0));
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.Array(S.String);
    case 2:
      return S.suspend(() =>
        S.Struct({
          LoadBalancerArn: S.optional(S.String),
          TargetGroupArns: S.optional(__S(1696, __c53, 0)),
          Names: S.optional(__S(1697, __c53, 1)),
          Marker: S.optional(S.String),
          PageSize: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeTargetGroupsInput" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          TargetGroups: S.optional(__S(867, __c27, 3)),
          NextMarker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeTargetGroupsOutput" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          TargetGroupArn: S.optional(S.String),
          Targets: S.optional(__S(1185, __c37, 1)),
          Include: S.optional(__S(1728, __c54, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeTargetHealthInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          State: S.optional(S.String),
          Reason: S.optional(S.String),
          Description: S.optional(S.String),
        }),
      ).annotate({ identifier: "TargetHealth" });
    case 3:
      return S.suspend(() =>
        S.Struct({ Result: S.optional(S.String), MitigationInEffect: S.optional(S.String) }),
      ).annotate({ identifier: "AnomalyDetection" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          State: S.optional(S.String),
          Reason: S.optional(S.String),
          Description: S.optional(S.String),
        }),
      ).annotate({ identifier: "AdministrativeOverride" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          Target: S.optional(__S(1184, __c37, 0)),
          HealthCheckPort: S.optional(S.String),
          TargetHealth: S.optional(__S(1730, __c54, 2)),
          AnomalyDetection: S.optional(__S(1731, __c54, 3)),
          AdministrativeOverride: S.optional(__S(1732, __c54, 4)),
        }),
      ).annotate({ identifier: "TargetHealthDescription" });
    case 6:
      return S.Array(__S(1733, __c54, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({ TargetHealthDescriptions: S.optional(__S(1734, __c54, 6)) }).pipe(ns),
      ).annotate({ identifier: "DescribeTargetHealthOutput" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TrustStoreArn: S.optional(S.String),
          Marker: S.optional(S.String),
          PageSize: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeTrustStoreAssociationsInput" });
    case 1:
      return S.suspend(() => S.Struct({ ResourceArn: S.optional(S.String) })).annotate({
        identifier: "TrustStoreAssociation",
      });
    case 2:
      return S.Array(__S(1761, __c55, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          TrustStoreAssociations: S.optional(__S(1762, __c55, 2)),
          NextMarker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeTrustStoreAssociationsOutput" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TrustStoreArn: S.optional(S.String),
          RevocationIds: S.optional(__S(1824, __c57, 0)),
          Marker: S.optional(S.String),
          PageSize: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeTrustStoreRevocationsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          TrustStoreArn: S.optional(S.String),
          RevocationId: S.optional(S.Number),
          RevocationType: S.optional(S.String),
          NumberOfRevokedEntries: S.optional(S.Number),
        }),
      ).annotate({ identifier: "DescribeTrustStoreRevocation" });
    case 2:
      return S.Array(__S(1793, __c56, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          TrustStoreRevocations: S.optional(__S(1794, __c56, 2)),
          NextMarker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeTrustStoreRevocationsOutput" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.Number);
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.Array(S.String);
    case 2:
      return S.suspend(() =>
        S.Struct({
          TrustStoreArns: S.optional(__S(1856, __c58, 0)),
          Names: S.optional(__S(1857, __c58, 1)),
          Marker: S.optional(S.String),
          PageSize: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeTrustStoresInput" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          TrustStores: S.optional(__S(929, __c29, 1)),
          NextMarker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeTrustStoresOutput" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetResourcePolicyInput" });
    case 1:
      return S.suspend(() => S.Struct({ Policy: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "GetResourcePolicyOutput",
      });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TrustStoreArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetTrustStoreCaCertificatesBundleInput" });
    case 1:
      return S.suspend(() => S.Struct({ Location: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "GetTrustStoreCaCertificatesBundleOutput",
      });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ TrustStoreArn: S.optional(S.String), RevocationId: S.optional(S.Number) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetTrustStoreRevocationContentInput" });
    case 1:
      return S.suspend(() => S.Struct({ Location: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "GetTrustStoreRevocationContentOutput",
      });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          LoadBalancerArn: S.optional(S.String),
          MinimumLoadBalancerCapacity: S.optional(__S(1280, __c40, 0)),
          ResetCapacityReservation: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyCapacityReservationInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          LastModifiedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          DecreaseRequestsRemaining: S.optional(S.Number),
          MinimumLoadBalancerCapacity: S.optional(__S(1280, __c40, 0)),
          CapacityReservationState: S.optional(__S(1283, __c40, 3)),
        }).pipe(ns),
      ).annotate({ identifier: "ModifyCapacityReservationOutput" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          LoadBalancerArn: S.optional(S.String),
          IpamPools: S.optional(__S(672, __c21, 0)),
          RemoveIpamPools: S.optional(__S(2016, __c63, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyIpPoolsInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({ IpamPools: S.optional(__S(672, __c21, 0)) }).pipe(ns),
      ).annotate({ identifier: "ModifyIpPoolsOutput" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ListenerArn: S.optional(S.String),
          Port: S.optional(S.Number),
          Protocol: S.optional(S.String),
          SslPolicy: S.optional(S.String),
          Certificates: S.optional(__S(257, __c8, 1)),
          DefaultActions: S.optional(__S(463, __c14, 15)),
          AlpnPolicy: S.optional(__S(480, __c15, 0)),
          MutualAuthentication: S.optional(__S(483, __c15, 3)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyListenerInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Listeners: S.optional(__S(485, __c15, 5)) }).pipe(ns),
      ).annotate({ identifier: "ModifyListenerOutput" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ListenerArn: S.optional(S.String),
          Attributes: S.optional(__S(1345, __c42, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyListenerAttributesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Attributes: S.optional(__S(1345, __c42, 1)) }).pipe(ns),
      ).annotate({ identifier: "ModifyListenerAttributesOutput" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          LoadBalancerArn: S.optional(S.String),
          Attributes: S.optional(__S(1473, __c46, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyLoadBalancerAttributesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Attributes: S.optional(__S(1473, __c46, 1)) }).pipe(ns),
      ).annotate({ identifier: "ModifyLoadBalancerAttributesOutput" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RuleArn: S.optional(S.String),
          Conditions: S.optional(__S(777, __c24, 9)),
          Actions: S.optional(__S(463, __c14, 15)),
          Transforms: S.optional(__S(783, __c24, 15)),
          ResetTransforms: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyRuleInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Rules: S.optional(__S(785, __c24, 17)) }).pipe(ns),
      ).annotate({ identifier: "ModifyRuleOutput" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TargetGroupArn: S.optional(S.String),
          HealthCheckProtocol: S.optional(S.String),
          HealthCheckPort: S.optional(S.String),
          HealthCheckPath: S.optional(S.String),
          HealthCheckEnabled: S.optional(S.Boolean),
          HealthCheckIntervalSeconds: S.optional(S.Number),
          HealthCheckTimeoutSeconds: S.optional(S.Number),
          HealthyThresholdCount: S.optional(S.Number),
          UnhealthyThresholdCount: S.optional(S.Number),
          Matcher: S.optional(__S(864, __c27, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyTargetGroupInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ TargetGroups: S.optional(__S(867, __c27, 3)) }).pipe(ns),
      ).annotate({ identifier: "ModifyTargetGroupOutput" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TargetGroupArn: S.optional(S.String),
          Attributes: S.optional(__S(1665, __c52, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyTargetGroupAttributesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Attributes: S.optional(__S(1665, __c52, 1)) }).pipe(ns),
      ).annotate({ identifier: "ModifyTargetGroupAttributesOutput" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TrustStoreArn: S.optional(S.String),
          CaCertificatesBundleS3Bucket: S.optional(S.String),
          CaCertificatesBundleS3Key: S.optional(S.String),
          CaCertificatesBundleS3ObjectVersion: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyTrustStoreInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ TrustStores: S.optional(__S(929, __c29, 1)) }).pipe(ns),
      ).annotate({ identifier: "ModifyTrustStoreOutput" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TargetGroupArn: S.optional(S.String),
          Targets: S.optional(__S(1185, __c37, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RegisterTargetsInput" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "RegisterTargetsOutput",
      });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
