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
const ns = /*@__PURE__*/ T.XmlNamespace("http://rds.amazonaws.com/doc/2014-10-31/");
const svc = /*@__PURE__*/ T.AwsApiService({ sdkId: "RDS", serviceShapeName: "AmazonRDSv19" });
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "rds" });
const ver = /*@__PURE__*/ T.ServiceVersion("2014-10-31");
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
              `https://rds-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            if (_.getAttr(PartitionResult, "name") === "aws-us-gov") {
              return e(`https://rds.${Region}.amazonaws.com`);
            }
            return e(`https://rds-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(`https://rds.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`);
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://rds.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://rds.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "RDS",
  service: "RDS",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class AuthorizationAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<AuthorizationAlreadyExistsFault>()(
    "AuthorizationAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "AuthorizationAlreadyExists", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class AuthorizationNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<AuthorizationNotFoundFault>()(
    "AuthorizationNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "AuthorizationNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class AuthorizationQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<AuthorizationQuotaExceededFault>()(
    "AuthorizationQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "AuthorizationQuotaExceeded", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class BackupPolicyNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<BackupPolicyNotFoundFault>()(
    "BackupPolicyNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "BackupPolicyNotFoundFault", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class BlueGreenDeploymentAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<BlueGreenDeploymentAlreadyExistsFault>()(
    "BlueGreenDeploymentAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "BlueGreenDeploymentAlreadyExistsFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class BlueGreenDeploymentNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<BlueGreenDeploymentNotFoundFault>()(
    "BlueGreenDeploymentNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "BlueGreenDeploymentNotFoundFault",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class BranchAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<BranchAlreadyExistsFault>()(
    "BranchAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "BranchAlreadyExists", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withConflictError, C.withAlreadyExistsError) {}
export class BranchNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<BranchNotFoundFault>()(
    "BranchNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "BranchNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError, C.withNotFoundError) {}
export class BranchQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<BranchQuotaExceededFault>()(
    "BranchQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "BranchQuotaExceeded", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withQuotaError) {}
export class BranchSourceDataApiEnabled
  extends /*@__PURE__*/ S.TaggedError<BranchSourceDataApiEnabled>()(
    "BranchSourceDataApiEnabled",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.SyntheticError({
      from: "InvalidBranchSource",
      message: { includes: "has the RDS Data API enabled" },
    }),
  ).pipe(C.withBadRequestError) {}
export class BranchSourceHasNoWriter
  extends /*@__PURE__*/ S.TaggedError<BranchSourceHasNoWriter>()(
    "BranchSourceHasNoWriter",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.SyntheticError({
      from: "InvalidBranchSource",
      message: { includes: "has no writer DB instance" },
    }),
  ).pipe(C.withConflictError) {}
export class CertificateNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<CertificateNotFoundFault>()(
    "CertificateNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "CertificateNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class CreateCustomDBEngineVersionFault
  extends /*@__PURE__*/ S.TaggedError<CreateCustomDBEngineVersionFault>()(
    "CreateCustomDBEngineVersionFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "CreateCustomDBEngineVersionFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class CustomAvailabilityZoneNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<CustomAvailabilityZoneNotFoundFault>()(
    "CustomAvailabilityZoneNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "CustomAvailabilityZoneNotFound",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class CustomDBEngineVersionAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<CustomDBEngineVersionAlreadyExistsFault>()(
    "CustomDBEngineVersionAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "CustomDBEngineVersionAlreadyExistsFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class CustomDBEngineVersionNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<CustomDBEngineVersionNotFoundFault>()(
    "CustomDBEngineVersionNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "CustomDBEngineVersionNotFoundFault",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class CustomDBEngineVersionQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<CustomDBEngineVersionQuotaExceededFault>()(
    "CustomDBEngineVersionQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "CustomDBEngineVersionQuotaExceededFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DataGroupEndpointAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<DataGroupEndpointAlreadyExistsFault>()(
    "DataGroupEndpointAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DataGroupEndpointAlreadyExistsFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class DataGroupEndpointNameRequiredFault
  extends /*@__PURE__*/ S.TaggedError<DataGroupEndpointNameRequiredFault>()(
    "DataGroupEndpointNameRequiredFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DataGroupEndpointNameRequiredFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DataGroupEndpointQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<DataGroupEndpointQuotaExceededFault>()(
    "DataGroupEndpointQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DataGroupEndpointQuotaExceededFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DataGroupNameInUseFault
  extends /*@__PURE__*/ S.TaggedError<DataGroupNameInUseFault>()(
    "DataGroupNameInUseFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DataGroupNameInUseFault", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DataGroupNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DataGroupNotFoundFault>()(
    "DataGroupNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DataGroupNotFoundFault", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DataGroupQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<DataGroupQuotaExceededFault>()(
    "DataGroupQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DataGroupQuotaExceededFault", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DataGroupRestoreWindowNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DataGroupRestoreWindowNotFoundFault>()(
    "DataGroupRestoreWindowNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DataGroupRestoreWindowNotFoundFault",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBCapacityReservationAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<DBCapacityReservationAlreadyExistsFault>()(
    "DBCapacityReservationAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBCapacityReservationAlreadyExists",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class DBCapacityReservationNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBCapacityReservationNotFoundFault>()(
    "DBCapacityReservationNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBCapacityReservationNotFound",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBCapacityReservationUnsupportedFault
  extends /*@__PURE__*/ S.TaggedError<DBCapacityReservationUnsupportedFault>()(
    "DBCapacityReservationUnsupportedFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBCapacityReservationUnsupported",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBClusterAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterAlreadyExistsFault>()(
    "DBClusterAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBClusterAlreadyExistsFault", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withConflictError, C.withAlreadyExistsError) {}
export class DBClusterAutomatedBackupNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterAutomatedBackupNotFoundFault>()(
    "DBClusterAutomatedBackupNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBClusterAutomatedBackupNotFoundFault",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBClusterAutomatedBackupQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterAutomatedBackupQuotaExceededFault>()(
    "DBClusterAutomatedBackupQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBClusterAutomatedBackupQuotaExceededFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBClusterBacktrackNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterBacktrackNotFoundFault>()(
    "DBClusterBacktrackNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBClusterBacktrackNotFoundFault",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBClusterDeletionProtected
  extends /*@__PURE__*/ S.TaggedError<DBClusterDeletionProtected>()(
    "DBClusterDeletionProtected",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.SyntheticError({
      from: "InvalidParameterCombination",
      message: { includes: "Cannot delete protected Cluster" },
    }),
  ) {}
export class DBClusterEndpointAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterEndpointAlreadyExistsFault>()(
    "DBClusterEndpointAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBClusterEndpointAlreadyExistsFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class DBClusterEndpointNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterEndpointNotFoundFault>()(
    "DBClusterEndpointNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBClusterEndpointNotFoundFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBClusterEndpointQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterEndpointQuotaExceededFault>()(
    "DBClusterEndpointQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBClusterEndpointQuotaExceededFault",
        httpResponseCode: 403,
      }),
      /*@__PURE__*/ T.HttpError(403),
    ),
  ).pipe(C.withAuthError) {}
export class DBClusterGroupAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterGroupAlreadyExistsFault>()(
    "DBClusterGroupAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBClusterGroupAlreadyExists", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class DBClusterGroupAutomatedBackupNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterGroupAutomatedBackupNotFoundFault>()(
    "DBClusterGroupAutomatedBackupNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBClusterGroupAutomatedBackupNotFound",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBClusterGroupMemberQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterGroupMemberQuotaExceededFault>()(
    "DBClusterGroupMemberQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBClusterGroupMemberQuotaExceeded",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBClusterGroupNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterGroupNotFoundFault>()(
    "DBClusterGroupNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBClusterGroupNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBClusterGroupQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterGroupQuotaExceededFault>()(
    "DBClusterGroupQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBClusterGroupQuotaExceeded", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBClusterGroupSnapshotAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterGroupSnapshotAlreadyExistsFault>()(
    "DBClusterGroupSnapshotAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBClusterGroupSnapshotAlreadyExists",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class DBClusterGroupSnapshotNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterGroupSnapshotNotFoundFault>()(
    "DBClusterGroupSnapshotNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBClusterGroupSnapshotNotFound",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBClusterGroupSnapshotQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterGroupSnapshotQuotaExceededFault>()(
    "DBClusterGroupSnapshotQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBClusterGroupSnapshotQuotaExceeded",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBClusterNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterNotFoundFault>()(
    "DBClusterNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBClusterNotFoundFault", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError, C.withNotFoundError) {}
export class DBClusterParameterGroupNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterParameterGroupNotFoundFault>()(
    "DBClusterParameterGroupNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBClusterParameterGroupNotFound",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBClusterQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterQuotaExceededFault>()(
    "DBClusterQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBClusterQuotaExceededFault", httpResponseCode: 403 }),
      /*@__PURE__*/ T.HttpError(403),
    ),
  ).pipe(C.withAuthError, C.withQuotaError) {}
export class DBClusterRoleAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterRoleAlreadyExistsFault>()(
    "DBClusterRoleAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBClusterRoleAlreadyExists", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class DBClusterRoleNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterRoleNotFoundFault>()(
    "DBClusterRoleNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBClusterRoleNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBClusterRoleQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterRoleQuotaExceededFault>()(
    "DBClusterRoleQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBClusterRoleQuotaExceeded", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBClusterSnapshotAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterSnapshotAlreadyExistsFault>()(
    "DBClusterSnapshotAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBClusterSnapshotAlreadyExistsFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class DBClusterSnapshotDataGroupNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterSnapshotDataGroupNotFoundFault>()(
    "DBClusterSnapshotDataGroupNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBClusterSnapshotDataGroupNotFoundFault",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBClusterSnapshotNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBClusterSnapshotNotFoundFault>()(
    "DBClusterSnapshotNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBClusterSnapshotNotFoundFault",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBInstanceAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<DBInstanceAlreadyExistsFault>()(
    "DBInstanceAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBInstanceAlreadyExists", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class DBInstanceAutomatedBackupNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBInstanceAutomatedBackupNotFoundFault>()(
    "DBInstanceAutomatedBackupNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBInstanceAutomatedBackupNotFound",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBInstanceAutomatedBackupQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<DBInstanceAutomatedBackupQuotaExceededFault>()(
    "DBInstanceAutomatedBackupQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBInstanceAutomatedBackupQuotaExceeded",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBInstanceDeletionProtected
  extends /*@__PURE__*/ S.TaggedError<DBInstanceDeletionProtected>()(
    "DBInstanceDeletionProtected",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.SyntheticError({
      from: "InvalidParameterCombination",
      message: { includes: "Cannot delete protected DB Instance" },
    }),
  ) {}
export class DBInstanceNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBInstanceNotFoundFault>()(
    "DBInstanceNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBInstanceNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBInstanceNotReadyFault
  extends /*@__PURE__*/ S.TaggedError<DBInstanceNotReadyFault>()(
    "DBInstanceNotReadyFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBInstanceNotReady", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBInstanceRoleAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<DBInstanceRoleAlreadyExistsFault>()(
    "DBInstanceRoleAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBInstanceRoleAlreadyExists", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class DBInstanceRoleNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBInstanceRoleNotFoundFault>()(
    "DBInstanceRoleNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBInstanceRoleNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBInstanceRoleQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<DBInstanceRoleQuotaExceededFault>()(
    "DBInstanceRoleQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBInstanceRoleQuotaExceeded", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBLogFileNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBLogFileNotFoundFault>()(
    "DBLogFileNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBLogFileNotFoundFault", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBParameterGroupAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<DBParameterGroupAlreadyExistsFault>()(
    "DBParameterGroupAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBParameterGroupAlreadyExists",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class DBParameterGroupNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBParameterGroupNotFoundFault>()(
    "DBParameterGroupNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBParameterGroupNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError, C.withNotFoundError) {}
export class DBParameterGroupQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<DBParameterGroupQuotaExceededFault>()(
    "DBParameterGroupQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBParameterGroupQuotaExceeded",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBProxyAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<DBProxyAlreadyExistsFault>()(
    "DBProxyAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBProxyAlreadyExistsFault", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class DBProxyEndpointAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<DBProxyEndpointAlreadyExistsFault>()(
    "DBProxyEndpointAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBProxyEndpointAlreadyExistsFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class DBProxyEndpointNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBProxyEndpointNotFoundFault>()(
    "DBProxyEndpointNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBProxyEndpointNotFoundFault",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBProxyEndpointQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<DBProxyEndpointQuotaExceededFault>()(
    "DBProxyEndpointQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBProxyEndpointQuotaExceededFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBProxyNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBProxyNotFoundFault>()(
    "DBProxyNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBProxyNotFoundFault", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBProxyQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<DBProxyQuotaExceededFault>()(
    "DBProxyQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBProxyQuotaExceededFault", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBProxyTargetAlreadyRegisteredFault
  extends /*@__PURE__*/ S.TaggedError<DBProxyTargetAlreadyRegisteredFault>()(
    "DBProxyTargetAlreadyRegisteredFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBProxyTargetAlreadyRegisteredFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBProxyTargetGroupNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBProxyTargetGroupNotFoundFault>()(
    "DBProxyTargetGroupNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBProxyTargetGroupNotFoundFault",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBProxyTargetNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBProxyTargetNotFoundFault>()(
    "DBProxyTargetNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBProxyTargetNotFoundFault", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBSecurityGroupAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<DBSecurityGroupAlreadyExistsFault>()(
    "DBSecurityGroupAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBSecurityGroupAlreadyExists",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class DBSecurityGroupNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBSecurityGroupNotFoundFault>()(
    "DBSecurityGroupNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBSecurityGroupNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError, C.withNotFoundError) {}
export class DBSecurityGroupNotSupportedFault
  extends /*@__PURE__*/ S.TaggedError<DBSecurityGroupNotSupportedFault>()(
    "DBSecurityGroupNotSupportedFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBSecurityGroupNotSupported", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBSecurityGroupQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<DBSecurityGroupQuotaExceededFault>()(
    "DBSecurityGroupQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "QuotaExceeded.DBSecurityGroup",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBShardGroupAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<DBShardGroupAlreadyExistsFault>()(
    "DBShardGroupAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBShardGroupAlreadyExists", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class DBShardGroupNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBShardGroupNotFoundFault>()(
    "DBShardGroupNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBShardGroupNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBSnapshotAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<DBSnapshotAlreadyExistsFault>()(
    "DBSnapshotAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBSnapshotAlreadyExists", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class DBSnapshotNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBSnapshotNotFoundFault>()(
    "DBSnapshotNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBSnapshotNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBSnapshotTenantDatabaseNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBSnapshotTenantDatabaseNotFoundFault>()(
    "DBSnapshotTenantDatabaseNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBSnapshotTenantDatabaseNotFoundFault",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBSubnetGroupAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<DBSubnetGroupAlreadyExistsFault>()(
    "DBSubnetGroupAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBSubnetGroupAlreadyExists", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class DBSubnetGroupDoesNotCoverEnoughAZs
  extends /*@__PURE__*/ S.TaggedError<DBSubnetGroupDoesNotCoverEnoughAZs>()(
    "DBSubnetGroupDoesNotCoverEnoughAZs",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBSubnetGroupDoesNotCoverEnoughAZs",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBSubnetGroupNotAllowedFault
  extends /*@__PURE__*/ S.TaggedError<DBSubnetGroupNotAllowedFault>()(
    "DBSubnetGroupNotAllowedFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "DBSubnetGroupNotAllowedFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBSubnetGroupNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DBSubnetGroupNotFoundFault>()(
    "DBSubnetGroupNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBSubnetGroupNotFoundFault", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError, C.withNotFoundError) {}
export class DBSubnetGroupQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<DBSubnetGroupQuotaExceededFault>()(
    "DBSubnetGroupQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBSubnetGroupQuotaExceeded", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withQuotaError) {}
export class DBSubnetQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<DBSubnetQuotaExceededFault>()(
    "DBSubnetQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBSubnetQuotaExceededFault", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DBUpgradeDependencyFailureFault
  extends /*@__PURE__*/ S.TaggedError<DBUpgradeDependencyFailureFault>()(
    "DBUpgradeDependencyFailureFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DBUpgradeDependencyFailure", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class DomainNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<DomainNotFoundFault>()(
    "DomainNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "DomainNotFoundFault", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class Ec2ImagePropertiesNotSupportedFault
  extends /*@__PURE__*/ S.TaggedError<Ec2ImagePropertiesNotSupportedFault>()(
    "Ec2ImagePropertiesNotSupportedFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "Ec2ImagePropertiesNotSupportedFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class EventSubscriptionQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<EventSubscriptionQuotaExceededFault>()(
    "EventSubscriptionQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "EventSubscriptionQuotaExceeded",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class ExportTaskAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<ExportTaskAlreadyExistsFault>()(
    "ExportTaskAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ExportTaskAlreadyExists", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class ExportTaskNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<ExportTaskNotFoundFault>()(
    "ExportTaskNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ExportTaskNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class GlobalClusterAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<GlobalClusterAlreadyExistsFault>()(
    "GlobalClusterAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "GlobalClusterAlreadyExistsFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class GlobalClusterNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<GlobalClusterNotFoundFault>()(
    "GlobalClusterNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "GlobalClusterNotFoundFault", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class GlobalClusterQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<GlobalClusterQuotaExceededFault>()(
    "GlobalClusterQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "GlobalClusterQuotaExceededFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class IamRoleMissingPermissionsFault
  extends /*@__PURE__*/ S.TaggedError<IamRoleMissingPermissionsFault>()(
    "IamRoleMissingPermissionsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "IamRoleMissingPermissions", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class IamRoleNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<IamRoleNotFoundFault>()(
    "IamRoleNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "IamRoleNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class InstanceQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<InstanceQuotaExceededFault>()(
    "InstanceQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InstanceQuotaExceeded", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InsufficientAvailableIPsInSubnetFault
  extends /*@__PURE__*/ S.TaggedError<InsufficientAvailableIPsInSubnetFault>()(
    "InsufficientAvailableIPsInSubnetFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InsufficientAvailableIPsInSubnetFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InsufficientCapacityFault
  extends /*@__PURE__*/ S.TaggedError<InsufficientCapacityFault>()(
    "InsufficientCapacityFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InsufficientCapacity", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withQuotaError) {}
export class InsufficientDBClusterCapacityFault
  extends /*@__PURE__*/ S.TaggedError<InsufficientDBClusterCapacityFault>()(
    "InsufficientDBClusterCapacityFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InsufficientDBClusterCapacityFault",
        httpResponseCode: 403,
      }),
      /*@__PURE__*/ T.HttpError(403),
    ),
  ).pipe(C.withAuthError, C.withQuotaError) {}
export class InsufficientDBInstanceCapacityFault
  extends /*@__PURE__*/ S.TaggedError<InsufficientDBInstanceCapacityFault>()(
    "InsufficientDBInstanceCapacityFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InsufficientDBInstanceCapacity",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InsufficientStorageClusterCapacityFault
  extends /*@__PURE__*/ S.TaggedError<InsufficientStorageClusterCapacityFault>()(
    "InsufficientStorageClusterCapacityFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InsufficientStorageClusterCapacity",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class IntegrationAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<IntegrationAlreadyExistsFault>()(
    "IntegrationAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "IntegrationAlreadyExistsFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class IntegrationConflictOperationFault
  extends /*@__PURE__*/ S.TaggedError<IntegrationConflictOperationFault>()(
    "IntegrationConflictOperationFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "IntegrationConflictOperationFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class IntegrationNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<IntegrationNotFoundFault>()(
    "IntegrationNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "IntegrationNotFoundFault", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class IntegrationQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<IntegrationQuotaExceededFault>()(
    "IntegrationQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "IntegrationQuotaExceededFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidBlueGreenDeploymentStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidBlueGreenDeploymentStateFault>()(
    "InvalidBlueGreenDeploymentStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidBlueGreenDeploymentStateFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidBranchName
  extends /*@__PURE__*/ S.TaggedError<InvalidBranchName>()(
    "InvalidBranchName",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.SyntheticError({
      from: "InvalidParameterValue",
      message: { includes: "for BranchName isn't valid" },
    }),
  ).pipe(C.withBadRequestError) {}
export class InvalidBranchSourceFault
  extends /*@__PURE__*/ S.TaggedError<InvalidBranchSourceFault>()(
    "InvalidBranchSourceFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidBranchSource", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidBranchStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidBranchStateFault>()(
    "InvalidBranchStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidBranchState", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withConflictError) {}
export class InvalidCustomDBEngineVersionStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidCustomDBEngineVersionStateFault>()(
    "InvalidCustomDBEngineVersionStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidCustomDBEngineVersionStateFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDataGroupStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDataGroupStateFault>()(
    "InvalidDataGroupStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidDataGroupStateFault", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBCapacityReservationStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBCapacityReservationStateFault>()(
    "InvalidDBCapacityReservationStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidDBCapacityReservationState",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBClusterAutomatedBackupStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBClusterAutomatedBackupStateFault>()(
    "InvalidDBClusterAutomatedBackupStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidDBClusterAutomatedBackupStateFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBClusterCapacityFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBClusterCapacityFault>()(
    "InvalidDBClusterCapacityFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidDBClusterCapacityFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBClusterEndpointStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBClusterEndpointStateFault>()(
    "InvalidDBClusterEndpointStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidDBClusterEndpointStateFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBClusterGroupAutomatedBackupStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBClusterGroupAutomatedBackupStateFault>()(
    "InvalidDBClusterGroupAutomatedBackupStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidDBClusterGroupAutomatedBackupState",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBClusterGroupSnapshotStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBClusterGroupSnapshotStateFault>()(
    "InvalidDBClusterGroupSnapshotStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidDBClusterGroupSnapshotState",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBClusterGroupStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBClusterGroupStateFault>()(
    "InvalidDBClusterGroupStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidDBClusterGroupState", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBClusterSnapshotStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBClusterSnapshotStateFault>()(
    "InvalidDBClusterSnapshotStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidDBClusterSnapshotStateFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBClusterStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBClusterStateFault>()(
    "InvalidDBClusterStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidDBClusterStateFault", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withConflictError, C.withRetryableError) {}
export class InvalidDBInstanceAutomatedBackupStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBInstanceAutomatedBackupStateFault>()(
    "InvalidDBInstanceAutomatedBackupStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidDBInstanceAutomatedBackupState",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBInstanceStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBInstanceStateFault>()(
    "InvalidDBInstanceStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidDBInstanceState", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBParameterGroupStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBParameterGroupStateFault>()(
    "InvalidDBParameterGroupStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidDBParameterGroupState",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBProxyEndpointStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBProxyEndpointStateFault>()(
    "InvalidDBProxyEndpointStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidDBProxyEndpointStateFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBProxyStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBProxyStateFault>()(
    "InvalidDBProxyStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidDBProxyStateFault", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBSecurityGroupStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBSecurityGroupStateFault>()(
    "InvalidDBSecurityGroupStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidDBSecurityGroupState", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBShardGroupStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBShardGroupStateFault>()(
    "InvalidDBShardGroupStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidDBShardGroupState", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBSnapshotStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBSnapshotStateFault>()(
    "InvalidDBSnapshotStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidDBSnapshotState", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBSubnetGroupFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBSubnetGroupFault>()(
    "InvalidDBSubnetGroupFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidDBSubnetGroupFault", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBSubnetGroupStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBSubnetGroupStateFault>()(
    "InvalidDBSubnetGroupStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidDBSubnetGroupStateFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidDBSubnetStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidDBSubnetStateFault>()(
    "InvalidDBSubnetStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidDBSubnetStateFault", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidEventSubscriptionStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidEventSubscriptionStateFault>()(
    "InvalidEventSubscriptionStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidEventSubscriptionState",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidExportOnlyFault
  extends /*@__PURE__*/ S.TaggedError<InvalidExportOnlyFault>()(
    "InvalidExportOnlyFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidExportOnly", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidExportSourceStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidExportSourceStateFault>()(
    "InvalidExportSourceStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidExportSourceState", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidExportTaskStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidExportTaskStateFault>()(
    "InvalidExportTaskStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidExportTaskStateFault", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidGlobalClusterStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidGlobalClusterStateFault>()(
    "InvalidGlobalClusterStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidGlobalClusterStateFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidIntegrationStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidIntegrationStateFault>()(
    "InvalidIntegrationStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidIntegrationStateFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidOptionGroupStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidOptionGroupStateFault>()(
    "InvalidOptionGroupStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "InvalidOptionGroupStateFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidParameterCombination
  extends /*@__PURE__*/ S.TaggedError<InvalidParameterCombination>()(
    "InvalidParameterCombination",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ).pipe(C.withBadRequestError) {}
export class InvalidParameterValue
  extends /*@__PURE__*/ S.TaggedError<InvalidParameterValue>()("InvalidParameterValue", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withBadRequestError) {}
export class InvalidResourceStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidResourceStateFault>()(
    "InvalidResourceStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidResourceStateFault", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidRestoreFault
  extends /*@__PURE__*/ S.TaggedError<InvalidRestoreFault>()(
    "InvalidRestoreFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidRestoreFault", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidS3BucketFault
  extends /*@__PURE__*/ S.TaggedError<InvalidS3BucketFault>()(
    "InvalidS3BucketFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidS3BucketFault", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidSubnet
  extends /*@__PURE__*/ S.TaggedError<InvalidSubnet>()(
    "InvalidSubnet",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidSubnet", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class InvalidVPCNetworkStateFault
  extends /*@__PURE__*/ S.TaggedError<InvalidVPCNetworkStateFault>()(
    "InvalidVPCNetworkStateFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "InvalidVPCNetworkStateFault", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class KMSKeyNotAccessibleFault
  extends /*@__PURE__*/ S.TaggedError<KMSKeyNotAccessibleFault>()(
    "KMSKeyNotAccessibleFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "KMSKeyNotAccessibleFault", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class MaxDBShardGroupLimitReached
  extends /*@__PURE__*/ S.TaggedError<MaxDBShardGroupLimitReached>()(
    "MaxDBShardGroupLimitReached",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "MaxDBShardGroupLimitReached", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class NetworkTypeNotSupported
  extends /*@__PURE__*/ S.TaggedError<NetworkTypeNotSupported>()(
    "NetworkTypeNotSupported",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "NetworkTypeNotSupported", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class OptionGroupAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<OptionGroupAlreadyExistsFault>()(
    "OptionGroupAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "OptionGroupAlreadyExistsFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class OptionGroupNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<OptionGroupNotFoundFault>()(
    "OptionGroupNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "OptionGroupNotFoundFault", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class OptionGroupQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<OptionGroupQuotaExceededFault>()(
    "OptionGroupQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "OptionGroupQuotaExceededFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class PointInTimeRestoreNotEnabledFault
  extends /*@__PURE__*/ S.TaggedError<PointInTimeRestoreNotEnabledFault>()(
    "PointInTimeRestoreNotEnabledFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "PointInTimeRestoreNotEnabled",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class ProvisionedIopsNotAvailableInAZFault
  extends /*@__PURE__*/ S.TaggedError<ProvisionedIopsNotAvailableInAZFault>()(
    "ProvisionedIopsNotAvailableInAZFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "ProvisionedIopsNotAvailableInAZFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withQuotaError) {}
export class ReservedDBInstanceAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<ReservedDBInstanceAlreadyExistsFault>()(
    "ReservedDBInstanceAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "ReservedDBInstanceAlreadyExists",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class ReservedDBInstanceNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<ReservedDBInstanceNotFoundFault>()(
    "ReservedDBInstanceNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ReservedDBInstanceNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class ReservedDBInstanceQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<ReservedDBInstanceQuotaExceededFault>()(
    "ReservedDBInstanceQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "ReservedDBInstanceQuotaExceeded",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class ReservedDBInstancesOfferingNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<ReservedDBInstancesOfferingNotFoundFault>()(
    "ReservedDBInstancesOfferingNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "ReservedDBInstancesOfferingNotFound",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class ResourceNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundFault>()(
    "ResourceNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "ResourceNotFoundFault", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class SharedSnapshotQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<SharedSnapshotQuotaExceededFault>()(
    "SharedSnapshotQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "SharedSnapshotQuotaExceeded", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class SnapshotQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<SnapshotQuotaExceededFault>()(
    "SnapshotQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "SnapshotQuotaExceeded", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class SNSInvalidTopicFault
  extends /*@__PURE__*/ S.TaggedError<SNSInvalidTopicFault>()(
    "SNSInvalidTopicFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "SNSInvalidTopic", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class SNSNoAuthorizationFault
  extends /*@__PURE__*/ S.TaggedError<SNSNoAuthorizationFault>()(
    "SNSNoAuthorizationFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "SNSNoAuthorization", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class SNSTopicArnNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<SNSTopicArnNotFoundFault>()(
    "SNSTopicArnNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "SNSTopicArnNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class SourceClusterNotSupportedFault
  extends /*@__PURE__*/ S.TaggedError<SourceClusterNotSupportedFault>()(
    "SourceClusterNotSupportedFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "SourceClusterNotSupportedFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class SourceDatabaseNotSupportedFault
  extends /*@__PURE__*/ S.TaggedError<SourceDatabaseNotSupportedFault>()(
    "SourceDatabaseNotSupportedFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "SourceDatabaseNotSupportedFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class SourceNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<SourceNotFoundFault>()(
    "SourceNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "SourceNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class StorageQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<StorageQuotaExceededFault>()(
    "StorageQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "StorageQuotaExceeded", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class StorageTypeNotAvailableFault
  extends /*@__PURE__*/ S.TaggedError<StorageTypeNotAvailableFault>()(
    "StorageTypeNotAvailableFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "StorageTypeNotAvailableFault",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class StorageTypeNotSupportedFault
  extends /*@__PURE__*/ S.TaggedError<StorageTypeNotSupportedFault>()(
    "StorageTypeNotSupportedFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "StorageTypeNotSupported", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class SubnetAlreadyInUse
  extends /*@__PURE__*/ S.TaggedError<SubnetAlreadyInUse>()(
    "SubnetAlreadyInUse",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "SubnetAlreadyInUse", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withDependencyViolationError) {}
export class SubscriptionAlreadyExistFault
  extends /*@__PURE__*/ S.TaggedError<SubscriptionAlreadyExistFault>()(
    "SubscriptionAlreadyExistFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "SubscriptionAlreadyExist", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class SubscriptionCategoryNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<SubscriptionCategoryNotFoundFault>()(
    "SubscriptionCategoryNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "SubscriptionCategoryNotFound",
        httpResponseCode: 404,
      }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class SubscriptionNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<SubscriptionNotFoundFault>()(
    "SubscriptionNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "SubscriptionNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class TenantDatabaseAlreadyExistsFault
  extends /*@__PURE__*/ S.TaggedError<TenantDatabaseAlreadyExistsFault>()(
    "TenantDatabaseAlreadyExistsFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TenantDatabaseAlreadyExists", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError, C.withAlreadyExistsError) {}
export class TenantDatabaseNotFoundFault
  extends /*@__PURE__*/ S.TaggedError<TenantDatabaseNotFoundFault>()(
    "TenantDatabaseNotFoundFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TenantDatabaseNotFound", httpResponseCode: 404 }),
      /*@__PURE__*/ T.HttpError(404),
    ),
  ).pipe(C.withBadRequestError) {}
export class TenantDatabaseQuotaExceededFault
  extends /*@__PURE__*/ S.TaggedError<TenantDatabaseQuotaExceededFault>()(
    "TenantDatabaseQuotaExceededFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "TenantDatabaseQuotaExceeded", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class UnsupportedDBEngineVersionFault
  extends /*@__PURE__*/ S.TaggedError<UnsupportedDBEngineVersionFault>()(
    "UnsupportedDBEngineVersionFault",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({ code: "UnsupportedDBEngineVersion", httpResponseCode: 400 }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export class VpcEncryptionControlViolationException
  extends /*@__PURE__*/ S.TaggedError<VpcEncryptionControlViolationException>()(
    "VpcEncryptionControlViolationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.AwsQueryError({
        code: "VpcEncryptionControlViolationException",
        httpResponseCode: 400,
      }),
      /*@__PURE__*/ T.HttpError(400),
    ),
  ).pipe(C.withBadRequestError) {}
export type DBClusterGroupIdentifier = string;
export interface AddDBClusterToDBClusterGroupMessage {
  DBClusterGroupIdentifier: string;
  DBClusterIdentifier: string;
  DBClusterGroupUpgradeWave?: number | undefined;
}
export interface AddDBClusterToDBClusterGroupResponse {}
export type IAMRoleArn = string;
export interface AddRoleToDBClusterMessage {
  DBClusterIdentifier?: string | undefined;
  RoleArn?: string | undefined;
  FeatureName?: string | undefined;
}
export interface AddRoleToDBClusterResponse {}
export interface AddRoleToDBInstanceMessage {
  DBInstanceIdentifier?: string | undefined;
  RoleArn?: string | undefined;
  FeatureName?: string | undefined;
}
export interface AddRoleToDBInstanceResponse {}
export interface AddSourceIdentifierToSubscriptionMessage {
  SubscriptionName?: string | undefined;
  SourceIdentifier?: string | undefined;
}
export type SourceIdsList = string[];
export type EventCategoriesList = string[];
export interface EventSubscription {
  CustomerAwsId?: string | undefined;
  CustSubscriptionId?: string | undefined;
  SnsTopicArn?: string | undefined;
  Status?: string | undefined;
  SubscriptionCreationTime?: string | undefined;
  SourceType?: string | undefined;
  SourceIdsList?: string[] | undefined;
  EventCategoriesList?: string[] | undefined;
  Enabled?: boolean | undefined;
  EventSubscriptionArn?: string | undefined;
}
export interface AddSourceIdentifierToSubscriptionResult {
  EventSubscription?: EventSubscription | undefined;
}
export interface Tag {
  Key?: string | undefined;
  Value?: string | undefined;
}
export type TagList = Tag[];
export interface AddTagsToResourceMessage {
  ResourceName?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface AddTagsToResourceResponse {}
export interface ApplyPendingMaintenanceActionMessage {
  ResourceIdentifier?: string | undefined;
  ApplyAction?: string | undefined;
  OptInType?: string | undefined;
}
export interface PendingMaintenanceAction {
  Action?: string | undefined;
  AutoAppliedAfterDate?: Date | undefined;
  ForcedApplyDate?: Date | undefined;
  OptInStatus?: string | undefined;
  CurrentApplyDate?: Date | undefined;
  Description?: string | undefined;
}
export type PendingMaintenanceActionDetails = PendingMaintenanceAction[];
export interface ResourcePendingMaintenanceActions {
  ResourceIdentifier?: string | undefined;
  PendingMaintenanceActionDetails?: PendingMaintenanceAction[] | undefined;
}
export interface ApplyPendingMaintenanceActionResult {
  ResourcePendingMaintenanceActions?: ResourcePendingMaintenanceActions | undefined;
}
export interface AuthorizeDBSecurityGroupIngressMessage {
  DBSecurityGroupName?: string | undefined;
  CIDRIP?: string | undefined;
  EC2SecurityGroupName?: string | undefined;
  EC2SecurityGroupId?: string | undefined;
  EC2SecurityGroupOwnerId?: string | undefined;
}
export interface EC2SecurityGroup {
  Status?: string | undefined;
  EC2SecurityGroupName?: string | undefined;
  EC2SecurityGroupId?: string | undefined;
  EC2SecurityGroupOwnerId?: string | undefined;
}
export type EC2SecurityGroupList = EC2SecurityGroup[];
export interface IPRange {
  Status?: string | undefined;
  CIDRIP?: string | undefined;
}
export type IPRangeList = IPRange[];
export interface DBSecurityGroup {
  OwnerId?: string | undefined;
  DBSecurityGroupName?: string | undefined;
  DBSecurityGroupDescription?: string | undefined;
  VpcId?: string | undefined;
  EC2SecurityGroups?: EC2SecurityGroup[] | undefined;
  IPRanges?: IPRange[] | undefined;
  DBSecurityGroupArn?: string | undefined;
}
export interface AuthorizeDBSecurityGroupIngressResult {
  DBSecurityGroup?: DBSecurityGroup | undefined;
}
export interface BacktrackDBClusterMessage {
  DBClusterIdentifier?: string | undefined;
  BacktrackTo?: Date | undefined;
  Force?: boolean | undefined;
  UseEarliestTimeOnPointInTimeUnavailable?: boolean | undefined;
}
export interface DBClusterBacktrack {
  DBClusterIdentifier?: string | undefined;
  BacktrackIdentifier?: string | undefined;
  BacktrackTo?: Date | undefined;
  BacktrackedFrom?: Date | undefined;
  BacktrackRequestCreationTime?: Date | undefined;
  Status?: string | undefined;
}
export type DBCapacityReservationIdentifier = string;
export interface CancelDBCapacityReservationRequest {
  DBCapacityReservationIdentifier?: string | undefined;
}
export type DBCapacityReservationName = string;
export type DBInstanceClass = string;
export interface AvailableCapacityPerAvailabilityZone {
  AvailabilityZone?: string | undefined;
  AvailableCapacity?: number | undefined;
}
export type AvailableCapacityPerAvailabilityZoneList = AvailableCapacityPerAvailabilityZone[];
export interface DBCapacityReservationCommitmentInfo {
  CommittedCapacityPerAvailabilityZone?: number | undefined;
  CommitmentEndDate?: Date | undefined;
}
export type DBCapacityReservationState =
  | "active"
  | "expired"
  | "cancelled"
  | "pending"
  | "failed"
  | "assessing"
  | "scheduled"
  | "delayed"
  | "unsupported"
  | (string & {});
export interface DBCapacityReservation {
  DBCapacityReservationName?: string | undefined;
  DBInstanceClass?: string | undefined;
  Engine?: string | undefined;
  LicenseModel?: string | undefined;
  ReservedCapacityPerAvailabilityZone?: number | undefined;
  AvailableCapacityPerAvailabilityZoneList?: AvailableCapacityPerAvailabilityZone[] | undefined;
  EndDate?: Date | undefined;
  CreateDate?: Date | undefined;
  StartDate?: Date | undefined;
  CommitmentInfo?: DBCapacityReservationCommitmentInfo | undefined;
  State?: DBCapacityReservationState | undefined;
  DBCapacityReservationArn?: string | undefined;
  DBCapacityReservationIdentifier?: string | undefined;
  TagList?: Tag[] | undefined;
}
export interface CancelDBCapacityReservationResponse {
  DBCapacityReservation?: DBCapacityReservation | undefined;
}
export interface CancelExportTaskMessage {
  ExportTaskIdentifier?: string | undefined;
}
export type StringList = string[];
export type ExportSourceType = "SNAPSHOT" | "CLUSTER" | (string & {});
export interface ExportTask {
  ExportTaskIdentifier?: string | undefined;
  SourceArn?: string | undefined;
  ExportOnly?: string[] | undefined;
  SnapshotTime?: Date | undefined;
  TaskStartTime?: Date | undefined;
  TaskEndTime?: Date | undefined;
  S3Bucket?: string | undefined;
  S3Prefix?: string | undefined;
  IamRoleArn?: string | undefined;
  KmsKeyId?: string | undefined;
  Status?: string | undefined;
  PercentProgress?: number | undefined;
  TotalExtractedDataInGB?: number | undefined;
  FailureCause?: string | undefined;
  WarningMessage?: string | undefined;
  SourceType?: ExportSourceType | undefined;
}
export interface CopyDBClusterParameterGroupMessage {
  SourceDBClusterParameterGroupIdentifier?: string | undefined;
  TargetDBClusterParameterGroupIdentifier?: string | undefined;
  TargetDBClusterParameterGroupDescription?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface DBClusterParameterGroup {
  DBClusterParameterGroupName?: string | undefined;
  DBParameterGroupFamily?: string | undefined;
  Description?: string | undefined;
  DBClusterParameterGroupArn?: string | undefined;
}
export interface CopyDBClusterParameterGroupResult {
  DBClusterParameterGroup?: DBClusterParameterGroup | undefined;
}
export type SensitiveString = string | redacted.Redacted<string>;
export interface CopyDBClusterSnapshotMessage {
  SourceDBClusterSnapshotIdentifier?: string | undefined;
  TargetDBClusterSnapshotIdentifier?: string | undefined;
  KmsKeyId?: string | undefined;
  PreSignedUrl?: string | redacted.Redacted<string> | undefined;
  CopyTags?: boolean | undefined;
  Tags?: Tag[] | undefined;
}
export type AvailabilityZones = string[];
export type StorageEncryptionType = "none" | "sse-kms" | "sse-rds" | (string & {});
export interface DBClusterSnapshot {
  AvailabilityZones?: string[] | undefined;
  DBClusterSnapshotIdentifier?: string | undefined;
  DBClusterIdentifier?: string | undefined;
  SnapshotCreateTime?: Date | undefined;
  Engine?: string | undefined;
  EngineMode?: string | undefined;
  AllocatedStorage?: number | undefined;
  Status?: string | undefined;
  Port?: number | undefined;
  VpcId?: string | undefined;
  ClusterCreateTime?: Date | undefined;
  MasterUsername?: string | undefined;
  EngineVersion?: string | undefined;
  LicenseModel?: string | undefined;
  SnapshotType?: string | undefined;
  PercentProgress?: number | undefined;
  StorageEncrypted?: boolean | undefined;
  StorageEncryptionType?: StorageEncryptionType | undefined;
  BackupRetentionPeriod?: number | undefined;
  PreferredBackupWindow?: string | undefined;
  KmsKeyId?: string | undefined;
  DBClusterSnapshotArn?: string | undefined;
  SourceDBClusterSnapshotArn?: string | undefined;
  IAMDatabaseAuthenticationEnabled?: boolean | undefined;
  TagList?: Tag[] | undefined;
  StorageType?: string | undefined;
  StorageThroughput?: number | undefined;
  DbClusterResourceId?: string | undefined;
  DBSystemId?: string | undefined;
  CustomDataGroupPresent?: boolean | undefined;
}
export interface CopyDBClusterSnapshotResult {
  DBClusterSnapshot?: DBClusterSnapshot | undefined;
}
export interface CopyDBParameterGroupMessage {
  SourceDBParameterGroupIdentifier?: string | undefined;
  TargetDBParameterGroupIdentifier?: string | undefined;
  TargetDBParameterGroupDescription?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface DBParameterGroup {
  DBParameterGroupName?: string | undefined;
  DBParameterGroupFamily?: string | undefined;
  Description?: string | undefined;
  DBParameterGroupArn?: string | undefined;
}
export interface CopyDBParameterGroupResult {
  DBParameterGroup?: DBParameterGroup | undefined;
}
export interface TagSpecification {
  ResourceType?: string | undefined;
  Tags?: Tag[] | undefined;
}
export type TagSpecificationList = TagSpecification[];
export interface CopyDBSnapshotMessage {
  SourceDBSnapshotIdentifier?: string | undefined;
  TargetDBSnapshotIdentifier?: string | undefined;
  KmsKeyId?: string | undefined;
  Tags?: Tag[] | undefined;
  CopyTags?: boolean | undefined;
  PreSignedUrl?: string | redacted.Redacted<string> | undefined;
  OptionGroupName?: string | undefined;
  TargetCustomAvailabilityZone?: string | undefined;
  SnapshotTarget?: string | undefined;
  CopyOptionGroup?: boolean | undefined;
  SnapshotAvailabilityZone?: string | undefined;
  TagSpecifications?: TagSpecification[] | undefined;
}
export interface ProcessorFeature {
  Name?: string | undefined;
  Value?: string | undefined;
}
export type ProcessorFeatureList = ProcessorFeature[];
export interface AdditionalStorageVolume {
  VolumeName?: string | undefined;
  AllocatedStorage?: number | undefined;
  IOPS?: number | undefined;
  MaxAllocatedStorage?: number | undefined;
  StorageThroughput?: number | undefined;
  StorageType?: string | undefined;
}
export type AdditionalStorageVolumesList = AdditionalStorageVolume[];
export interface DBSnapshot {
  DBSnapshotIdentifier?: string | undefined;
  DBInstanceIdentifier?: string | undefined;
  SnapshotCreateTime?: Date | undefined;
  Engine?: string | undefined;
  AllocatedStorage?: number | undefined;
  Status?: string | undefined;
  Port?: number | undefined;
  AvailabilityZone?: string | undefined;
  VpcId?: string | undefined;
  InstanceCreateTime?: Date | undefined;
  MasterUsername?: string | undefined;
  EngineVersion?: string | undefined;
  LicenseModel?: string | undefined;
  SnapshotType?: string | undefined;
  Iops?: number | undefined;
  StorageThroughput?: number | undefined;
  OptionGroupName?: string | undefined;
  PercentProgress?: number | undefined;
  SourceRegion?: string | undefined;
  SourceDBSnapshotIdentifier?: string | undefined;
  StorageType?: string | undefined;
  TdeCredentialArn?: string | undefined;
  Encrypted?: boolean | undefined;
  StorageEncryptionType?: StorageEncryptionType | undefined;
  BackupRetentionPeriod?: number | undefined;
  PreferredBackupWindow?: string | undefined;
  KmsKeyId?: string | undefined;
  DBSnapshotArn?: string | undefined;
  Timezone?: string | undefined;
  IAMDatabaseAuthenticationEnabled?: boolean | undefined;
  ProcessorFeatures?: ProcessorFeature[] | undefined;
  DbiResourceId?: string | undefined;
  TagList?: Tag[] | undefined;
  SnapshotTarget?: string | undefined;
  OriginalSnapshotCreateTime?: Date | undefined;
  SnapshotDatabaseTime?: Date | undefined;
  DBSystemId?: string | undefined;
  MultiTenant?: boolean | undefined;
  DedicatedLogVolume?: boolean | undefined;
  AdditionalStorageVolumes?: AdditionalStorageVolume[] | undefined;
  SnapshotAvailabilityZone?: string | undefined;
  FullSnapshotSizeInBytes?: number | undefined;
}
export interface CopyDBSnapshotResult {
  DBSnapshot?:
    | (DBSnapshot & {
        AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
      })
    | undefined;
}
export interface CopyOptionGroupMessage {
  SourceOptionGroupIdentifier?: string | undefined;
  TargetOptionGroupIdentifier?: string | undefined;
  TargetOptionGroupDescription?: string | undefined;
  Tags?: Tag[] | undefined;
}
export type PotentiallySensitiveOptionSettingValue = string | redacted.Redacted<string>;
export interface OptionSetting {
  Name?: string | undefined;
  Value?: string | redacted.Redacted<string> | undefined;
  DefaultValue?: string | undefined;
  Description?: string | undefined;
  ApplyType?: string | undefined;
  DataType?: string | undefined;
  AllowedValues?: string | undefined;
  IsModifiable?: boolean | undefined;
  IsCollection?: boolean | undefined;
}
export type OptionSettingConfigurationList = OptionSetting[];
export interface DBSecurityGroupMembership {
  DBSecurityGroupName?: string | undefined;
  Status?: string | undefined;
}
export type DBSecurityGroupMembershipList = DBSecurityGroupMembership[];
export interface VpcSecurityGroupMembership {
  VpcSecurityGroupId?: string | undefined;
  Status?: string | undefined;
}
export type VpcSecurityGroupMembershipList = VpcSecurityGroupMembership[];
export interface Option {
  OptionName?: string | undefined;
  OptionDescription?: string | undefined;
  Persistent?: boolean | undefined;
  Permanent?: boolean | undefined;
  Port?: number | undefined;
  OptionVersion?: string | undefined;
  OptionSettings?: OptionSetting[] | undefined;
  DBSecurityGroupMemberships?: DBSecurityGroupMembership[] | undefined;
  VpcSecurityGroupMemberships?: VpcSecurityGroupMembership[] | undefined;
}
export type OptionsList = Option[];
export interface OptionGroup {
  OptionGroupName?: string | undefined;
  OptionGroupDescription?: string | undefined;
  EngineName?: string | undefined;
  MajorEngineVersion?: string | undefined;
  Options?: Option[] | undefined;
  AllowsVpcAndNonVpcInstanceMemberships?: boolean | undefined;
  VpcId?: string | undefined;
  OptionGroupArn?: string | undefined;
  SourceOptionGroup?: string | undefined;
  SourceAccountId?: string | undefined;
  CopyTimestamp?: Date | undefined;
  SourceRegion?: string | undefined;
}
export interface CopyOptionGroupResult {
  OptionGroup?: OptionGroup | undefined;
}
export type BlueGreenDeploymentName = string;
export type DatabaseArn = string;
export type TargetEngineVersion = string;
export type TargetDBParameterGroupName = string;
export type TargetDBClusterParameterGroupName = string;
export type TargetDBInstanceClass = string;
export type TargetStorageType = string;
export type DBAndClusterArn = string;
export type KmsKeyIdOrArn = string;
export interface TargetResourceConfiguration {
  SourceArn: string;
  TargetKmsKeyId?: string | undefined;
}
export type TargetResourceConfigurationList = TargetResourceConfiguration[];
export interface CreateBlueGreenDeploymentRequest {
  BlueGreenDeploymentName?: string | undefined;
  Source?: string | undefined;
  TargetEngineVersion?: string | undefined;
  TargetDBParameterGroupName?: string | undefined;
  TargetDBClusterParameterGroupName?: string | undefined;
  Tags?: Tag[] | undefined;
  TargetDBInstanceClass?: string | undefined;
  UpgradeTargetStorageConfig?: boolean | undefined;
  TargetIops?: number | undefined;
  TargetStorageType?: string | undefined;
  TargetAllocatedStorage?: number | undefined;
  TargetStorageThroughput?: number | undefined;
  TargetResourceConfigurations?: TargetResourceConfiguration[] | undefined;
}
export type BlueGreenDeploymentIdentifier = string;
export type SwitchoverDetailStatus = string;
export interface SwitchoverDetail {
  SourceMember?: string | undefined;
  TargetMember?: string | undefined;
  Status?: string | undefined;
}
export type SwitchoverDetailList = SwitchoverDetail[];
export type BlueGreenDeploymentTaskName = string;
export type BlueGreenDeploymentTaskStatus = string;
export interface BlueGreenDeploymentTask {
  Name?: string | undefined;
  Status?: string | undefined;
}
export type BlueGreenDeploymentTaskList = BlueGreenDeploymentTask[];
export type BlueGreenDeploymentStatus = string;
export type BlueGreenDeploymentStatusDetails = string;
export interface BlueGreenDeployment {
  BlueGreenDeploymentIdentifier?: string | undefined;
  BlueGreenDeploymentName?: string | undefined;
  Source?: string | undefined;
  Target?: string | undefined;
  SwitchoverDetails?: SwitchoverDetail[] | undefined;
  Tasks?: BlueGreenDeploymentTask[] | undefined;
  Status?: string | undefined;
  StatusDetails?: string | undefined;
  CreateTime?: Date | undefined;
  DeleteTime?: Date | undefined;
  TagList?: Tag[] | undefined;
}
export interface CreateBlueGreenDeploymentResponse {
  BlueGreenDeployment?: BlueGreenDeployment | undefined;
}
export type BranchName = string;
export interface BranchScalingConfiguration {
  MaxCapacity?: number | undefined;
  SecondsUntilAutoPause?: number | undefined;
}
export type BranchSourceIdentifier = string;
export interface CreateBranchMessage {
  BranchName: string;
  ScalingConfiguration?: BranchScalingConfiguration | undefined;
  SourceBranchName?: string | undefined;
  SourceDBClusterIdentifier: string;
  Tags?: Tag[] | undefined;
  TtlSeconds?: number | undefined;
}
export type BranchStatus =
  | "creating"
  | "available"
  | "deleting"
  | "failed"
  | "insufficient-capacity"
  | "incompatible-network"
  | (string & {});
export interface Branch {
  BranchArn?: string | undefined;
  BranchCreateTime?: Date | undefined;
  BranchExpiryTime?: Date | undefined;
  BranchName?: string | undefined;
  BranchResourceId?: string | undefined;
  DBClusterParameterGroup?: string | undefined;
  DBSubnetGroup?: string | undefined;
  Endpoint?: string | undefined;
  Engine?: string | undefined;
  EngineVersion?: string | undefined;
  HttpEndpointEnabled?: boolean | undefined;
  IAMDatabaseAuthenticationEnabled?: boolean | undefined;
  InternetAccessGatewayEnabled?: boolean | undefined;
  Port?: number | undefined;
  RootArn?: string | undefined;
  ScalingConfiguration?: BranchScalingConfiguration | undefined;
  SourceArn?: string | undefined;
  Status?: BranchStatus | undefined;
  TagList?: Tag[] | undefined;
  TtlSeconds?: number | undefined;
  VpcSecurityGroups?: VpcSecurityGroupMembership[] | undefined;
}
export interface CreateBranchResult {
  Branch?: Branch | undefined;
}
export type CustomEngineName = string;
export type CustomEngineVersion = string;
export type BucketName = string;
export type String255 = string;
export type Description = string;
export type CustomDBEngineVersionManifest = string;
export interface CreateCustomDBEngineVersionMessage {
  Engine?: string | undefined;
  EngineVersion?: string | undefined;
  DatabaseInstallationFilesS3BucketName?: string | undefined;
  DatabaseInstallationFilesS3Prefix?: string | undefined;
  DatabaseInstallationFiles?: string[] | undefined;
  ImageId?: string | undefined;
  KMSKeyId?: string | undefined;
  SourceCustomDbEngineVersionIdentifier?: string | undefined;
  UseAwsProvidedLatestImage?: boolean | undefined;
  Description?: string | undefined;
  Manifest?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface CharacterSet {
  CharacterSetName?: string | undefined;
  CharacterSetDescription?: string | undefined;
}
export interface CustomDBEngineVersionAMI {
  ImageId?: string | undefined;
  Status?: string | undefined;
}
export type SupportedCharacterSetsList = CharacterSet[];
export type EngineModeList = string[];
export interface UpgradeTarget {
  Engine?: string | undefined;
  EngineVersion?: string | undefined;
  Description?: string | undefined;
  AutoUpgrade?: boolean | undefined;
  IsMajorVersionUpgrade?: boolean | undefined;
  SupportedEngineModes?: string[] | undefined;
  SupportsParallelQuery?: boolean | undefined;
  SupportsGlobalDatabases?: boolean | undefined;
  SupportsBabelfish?: boolean | undefined;
  SupportsLimitlessDatabase?: boolean | undefined;
  SupportsLocalWriteForwarding?: boolean | undefined;
  SupportsIntegrations?: boolean | undefined;
  SupportsDataGroups?: boolean | undefined;
}
export type ValidUpgradeTargetList = UpgradeTarget[];
export interface Timezone {
  TimezoneName?: string | undefined;
}
export type SupportedTimezonesList = Timezone[];
export type LogTypeList = string[];
export type FeatureNameList = string[];
export type CACertificateIdentifiersList = string[];
export interface ServerlessV2FeaturesSupport {
  MinCapacity?: number | undefined;
  MaxCapacity?: number | undefined;
}
export interface DBEngineVersion {
  Engine?: string | undefined;
  MajorEngineVersion?: string | undefined;
  EngineVersion?: string | undefined;
  DatabaseInstallationFilesS3BucketName?: string | undefined;
  DatabaseInstallationFilesS3Prefix?: string | undefined;
  DatabaseInstallationFiles?: string[] | undefined;
  CustomDBEngineVersionManifest?: string | undefined;
  DBParameterGroupFamily?: string | undefined;
  DBEngineDescription?: string | undefined;
  DBEngineVersionArn?: string | undefined;
  DBEngineVersionDescription?: string | undefined;
  DefaultCharacterSet?: CharacterSet | undefined;
  FailureReason?: string | undefined;
  Image?: CustomDBEngineVersionAMI | undefined;
  DBEngineMediaType?: string | undefined;
  KMSKeyId?: string | undefined;
  CreateTime?: Date | undefined;
  SupportedCharacterSets?: CharacterSet[] | undefined;
  SupportedNcharCharacterSets?: CharacterSet[] | undefined;
  ValidUpgradeTarget?: UpgradeTarget[] | undefined;
  SupportedTimezones?: Timezone[] | undefined;
  ExportableLogTypes?: string[] | undefined;
  SupportsLogExportsToCloudwatchLogs?: boolean | undefined;
  SupportsReadReplica?: boolean | undefined;
  SupportedEngineModes?: string[] | undefined;
  SupportedFeatureNames?: string[] | undefined;
  Status?: string | undefined;
  SupportsParallelQuery?: boolean | undefined;
  SupportsGlobalDatabases?: boolean | undefined;
  TagList?: Tag[] | undefined;
  SupportsBabelfish?: boolean | undefined;
  SupportsLimitlessDatabase?: boolean | undefined;
  SupportsCertificateRotationWithoutRestart?: boolean | undefined;
  SupportedCACertificateIdentifiers?: string[] | undefined;
  SupportsLocalWriteForwarding?: boolean | undefined;
  SupportsIntegrations?: boolean | undefined;
  SupportsDataGroups?: boolean | undefined;
  ServerlessV2FeaturesSupport?: ServerlessV2FeaturesSupport | undefined;
  SupportsDBClusterGroup?: boolean | undefined;
}
export type DBClusterIdentifier = string;
export type DataGroupName = string;
export type EncryptionContextMap = { [key: string]: string | undefined };
export type DataGroupEndpointName = string;
export interface CreateDataGroupMessage {
  DBClusterIdentifier?: string | undefined;
  DataGroupName?: string | undefined;
  KmsKeyId?: string | undefined;
  AdditionalEncryptionContext?: { [key: string]: string | undefined } | undefined;
  EnableEndpoint?: boolean | undefined;
  DataGroupEndpointName?: string | undefined;
  Tags?: Tag[] | undefined;
}
export type DataGroupIdentifier = string;
export type DataGroupArn = string;
export type DataGroupStatus =
  | "creating"
  | "create-failed"
  | "active"
  | "inaccessible-encryption-credentials"
  | "preparing-for-move"
  | "cancelling-move"
  | "ready-to-move"
  | "move-in-progress"
  | "deleting"
  | "restoring"
  | "modifying"
  | (string & {});
export interface DataGroup {
  DBClusterIdentifier?: string | undefined;
  TargetDBClusterIdentifier?: string | undefined;
  DataGroupName?: string | undefined;
  DataGroupIdentifier?: string | undefined;
  DataGroupArn?: string | undefined;
  KmsKeyId?: string | undefined;
  AdditionalEncryptionContext?: { [key: string]: string | undefined } | undefined;
  Status?: DataGroupStatus | undefined;
  Endpoint?: string | undefined;
  ReaderEndpoint?: string | undefined;
  HostedZoneId?: string | undefined;
  TagList?: Tag[] | undefined;
  DataGroupCreateTime?: Date | undefined;
  StorageEncryptionType?: StorageEncryptionType | undefined;
}
export interface CreateDataGroupResult {
  DataGroup?: DataGroup | undefined;
}
export interface CreateDBCapacityReservationRequest {
  DBCapacityReservationName?: string | undefined;
  DBInstanceClass?: string | undefined;
  Engine?: string | undefined;
  CapacityPerAvailabilityZone?: number | undefined;
  AvailabilityZones?: string[] | undefined;
  EndDate?: Date | undefined;
  StartDate?: Date | undefined;
  CommitmentDuration?: number | undefined;
  LicenseModel?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateDBCapacityReservationResponse {
  DBCapacityReservation?: DBCapacityReservation | undefined;
}
export type VpcSecurityGroupIdList = string[];
export interface ScalingConfiguration {
  MinCapacity?: number | undefined;
  MaxCapacity?: number | undefined;
  AutoPause?: boolean | undefined;
  SecondsUntilAutoPause?: number | undefined;
  TimeoutAction?: string | undefined;
  SecondsBeforeTimeout?: number | undefined;
}
export type ReplicaMode = "open-read-only" | "mounted" | (string & {});
export interface RdsCustomClusterConfiguration {
  InterconnectSubnetId?: string | undefined;
  TransitGatewayMulticastDomainId?: string | undefined;
  ReplicaMode?: ReplicaMode | undefined;
}
export type GlobalClusterIdentifier = string;
export interface ServerlessV2ScalingConfiguration {
  MinCapacity?: number | undefined;
  MaxCapacity?: number | undefined;
  SecondsUntilAutoPause?: number | undefined;
}
export type DatabaseInsightsMode = "standard" | "advanced" | (string & {});
export type ClusterScalabilityType = "standard" | "limitless" | (string & {});
export type MasterUserAuthenticationType = "password" | "iam-db-auth" | (string & {});
export interface DBClusterAssociatedRole {
  RoleArn: string;
  FeatureName?: string | undefined;
}
export type DBClusterAssociatedRoles = DBClusterAssociatedRole[];
export interface CreateDBClusterMessage {
  AvailabilityZones?: string[] | undefined;
  BackupRetentionPeriod?: number | undefined;
  CharacterSetName?: string | undefined;
  DatabaseName?: string | undefined;
  DBClusterIdentifier?: string | undefined;
  DBClusterParameterGroupName?: string | undefined;
  VpcSecurityGroupIds?: string[] | undefined;
  DBSubnetGroupName?: string | undefined;
  Engine?: string | undefined;
  EngineVersion?: string | undefined;
  Port?: number | undefined;
  MasterUsername?: string | undefined;
  MasterUserPassword?: string | redacted.Redacted<string> | undefined;
  OptionGroupName?: string | undefined;
  PreferredBackupWindow?: string | undefined;
  PreferredMaintenanceWindow?: string | undefined;
  ReplicationSourceIdentifier?: string | undefined;
  Tags?: Tag[] | undefined;
  StorageEncrypted?: boolean | undefined;
  KmsKeyId?: string | undefined;
  PreSignedUrl?: string | redacted.Redacted<string> | undefined;
  EnableIAMDatabaseAuthentication?: boolean | undefined;
  BacktrackWindow?: number | undefined;
  EnableCloudwatchLogsExports?: string[] | undefined;
  EngineMode?: string | undefined;
  ScalingConfiguration?: ScalingConfiguration | undefined;
  RdsCustomClusterConfiguration?: RdsCustomClusterConfiguration | undefined;
  DBClusterInstanceClass?: string | undefined;
  AllocatedStorage?: number | undefined;
  StorageType?: string | undefined;
  Iops?: number | undefined;
  PubliclyAccessible?: boolean | undefined;
  AutoMinorVersionUpgrade?: boolean | undefined;
  DeletionProtection?: boolean | undefined;
  GlobalClusterIdentifier?: string | undefined;
  EnableHttpEndpoint?: boolean | undefined;
  CopyTagsToSnapshot?: boolean | undefined;
  Domain?: string | undefined;
  DomainIAMRoleName?: string | undefined;
  EnableGlobalWriteForwarding?: boolean | undefined;
  NetworkType?: string | undefined;
  ServerlessV2ScalingConfiguration?: ServerlessV2ScalingConfiguration | undefined;
  MonitoringInterval?: number | undefined;
  MonitoringRoleArn?: string | undefined;
  DatabaseInsightsMode?: DatabaseInsightsMode | undefined;
  EnablePerformanceInsights?: boolean | undefined;
  PerformanceInsightsKMSKeyId?: string | undefined;
  PerformanceInsightsRetentionPeriod?: number | undefined;
  EnableLimitlessDatabase?: boolean | undefined;
  ClusterScalabilityType?: ClusterScalabilityType | undefined;
  DBSystemId?: string | undefined;
  ManageMasterUserPassword?: boolean | undefined;
  EnableLocalWriteForwarding?: boolean | undefined;
  MasterUserSecretKmsKeyId?: string | undefined;
  CACertificateIdentifier?: string | undefined;
  EngineLifecycleSupport?: string | undefined;
  TagSpecifications?: TagSpecification[] | undefined;
  MasterUserAuthenticationType?: MasterUserAuthenticationType | undefined;
  EnableVPCNetworking?: boolean | undefined;
  WithExpressConfiguration?: boolean | undefined;
  EnableInternetAccessGateway?: boolean | undefined;
  AssociatedRoles?: DBClusterAssociatedRole[] | undefined;
}
export interface DBClusterOptionGroupStatus {
  DBClusterOptionGroupName?: string | undefined;
  Status?: string | undefined;
}
export type DBClusterOptionGroupMemberships = DBClusterOptionGroupStatus[];
export type UpgradeRolloutOrder = "first" | "second" | "last" | (string & {});
export type ReadReplicaIdentifierList = string[];
export interface DBClusterStatusInfo {
  StatusType?: string | undefined;
  Normal?: boolean | undefined;
  Status?: string | undefined;
  Message?: string | undefined;
}
export type DBClusterStatusInfoList = DBClusterStatusInfo[];
export interface DBClusterMember {
  DBInstanceIdentifier?: string | undefined;
  IsClusterWriter?: boolean | undefined;
  DBClusterParameterGroupStatus?: string | undefined;
  PromotionTier?: number | undefined;
}
export type DBClusterMemberList = DBClusterMember[];
export interface DBClusterRole {
  RoleArn?: string | undefined;
  Status?: string | undefined;
  FeatureName?: string | undefined;
}
export type DBClusterRoles = DBClusterRole[];
export interface PendingCloudwatchLogsExports {
  LogTypesToEnable?: string[] | undefined;
  LogTypesToDisable?: string[] | undefined;
}
export interface CertificateDetails {
  CAIdentifier?: string | undefined;
  ValidTill?: Date | undefined;
}
export interface ClusterPendingModifiedValues {
  PendingCloudwatchLogsExports?: PendingCloudwatchLogsExports | undefined;
  DBClusterIdentifier?: string | undefined;
  MasterUserPassword?: string | redacted.Redacted<string> | undefined;
  IAMDatabaseAuthenticationEnabled?: boolean | undefined;
  EngineVersion?: string | undefined;
  BackupRetentionPeriod?: number | undefined;
  StorageType?: string | undefined;
  AllocatedStorage?: number | undefined;
  RdsCustomClusterConfiguration?: RdsCustomClusterConfiguration | undefined;
  Iops?: number | undefined;
  CertificateDetails?: CertificateDetails | undefined;
  VPCNetworkingEnabled?: boolean | undefined;
  InternetAccessGatewayEnabled?: boolean | undefined;
}
export interface ScalingConfigurationInfo {
  MinCapacity?: number | undefined;
  MaxCapacity?: number | undefined;
  AutoPause?: boolean | undefined;
  SecondsUntilAutoPause?: number | undefined;
  TimeoutAction?: string | undefined;
  SecondsBeforeTimeout?: number | undefined;
}
export type ActivityStreamMode = "sync" | "async" | (string & {});
export type ActivityStreamStatus = "stopped" | "starting" | "started" | "stopping" | (string & {});
export interface DomainMembership {
  Domain?: string | undefined;
  Status?: string | undefined;
  FQDN?: string | undefined;
  IAMRoleName?: string | undefined;
  OU?: string | undefined;
  AuthSecretArn?: string | undefined;
  DnsIps?: string[] | undefined;
}
export type DomainMembershipList = DomainMembership[];
export type WriteForwardingStatus =
  | "enabled"
  | "disabled"
  | "enabling"
  | "disabling"
  | "unknown"
  | (string & {});
export interface ServerlessV2ScalingConfigurationInfo {
  MinCapacity?: number | undefined;
  MaxCapacity?: number | undefined;
  SecondsUntilAutoPause?: number | undefined;
}
export interface MasterUserSecret {
  SecretArn?: string | undefined;
  SecretStatus?: string | undefined;
  KmsKeyId?: string | undefined;
}
export type LocalWriteForwardingStatus =
  | "enabled"
  | "disabled"
  | "enabling"
  | "disabling"
  | "requested"
  | (string & {});
export type LimitlessDatabaseStatus =
  | "active"
  | "not-in-use"
  | "enabled"
  | "disabled"
  | "enabling"
  | "disabling"
  | "modifying-max-capacity"
  | "error"
  | (string & {});
export interface LimitlessDatabase {
  Status?: LimitlessDatabaseStatus | undefined;
  MinRequiredACU?: number | undefined;
}
export type DataGroupDomainIdentifier = string;
export interface DBCluster {
  AllocatedStorage?: number | undefined;
  AvailabilityZones?: string[] | undefined;
  BackupRetentionPeriod?: number | undefined;
  CharacterSetName?: string | undefined;
  DatabaseName?: string | undefined;
  DBClusterIdentifier?: string | undefined;
  DBClusterParameterGroup?: string | undefined;
  DBSubnetGroup?: string | undefined;
  Status?: string | undefined;
  PercentProgress?: string | undefined;
  EarliestRestorableTime?: Date | undefined;
  Endpoint?: string | undefined;
  ReaderEndpoint?: string | undefined;
  CustomEndpoints?: string[] | undefined;
  MultiAZ?: boolean | undefined;
  Engine?: string | undefined;
  EngineVersion?: string | undefined;
  LatestRestorableTime?: Date | undefined;
  Port?: number | undefined;
  MasterUsername?: string | undefined;
  DBClusterOptionGroupMemberships?: DBClusterOptionGroupStatus[] | undefined;
  PreferredBackupWindow?: string | undefined;
  PreferredMaintenanceWindow?: string | undefined;
  UpgradeRolloutOrder?: UpgradeRolloutOrder | undefined;
  ReplicationSourceIdentifier?: string | undefined;
  ReadReplicaIdentifiers?: string[] | undefined;
  StatusInfos?: DBClusterStatusInfo[] | undefined;
  DBClusterMembers?: DBClusterMember[] | undefined;
  VpcSecurityGroups?: VpcSecurityGroupMembership[] | undefined;
  HostedZoneId?: string | undefined;
  StorageEncrypted?: boolean | undefined;
  StorageEncryptionType?: StorageEncryptionType | undefined;
  KmsKeyId?: string | undefined;
  DbClusterResourceId?: string | undefined;
  DBClusterArn?: string | undefined;
  AssociatedRoles?: DBClusterRole[] | undefined;
  IAMDatabaseAuthenticationEnabled?: boolean | undefined;
  CloneGroupId?: string | undefined;
  ClusterCreateTime?: Date | undefined;
  EarliestBacktrackTime?: Date | undefined;
  BacktrackWindow?: number | undefined;
  BacktrackConsumedChangeRecords?: number | undefined;
  EnabledCloudwatchLogsExports?: string[] | undefined;
  Capacity?: number | undefined;
  PendingModifiedValues?: ClusterPendingModifiedValues | undefined;
  EngineMode?: string | undefined;
  ScalingConfigurationInfo?: ScalingConfigurationInfo | undefined;
  RdsCustomClusterConfiguration?: RdsCustomClusterConfiguration | undefined;
  DBClusterInstanceClass?: string | undefined;
  StorageType?: string | undefined;
  Iops?: number | undefined;
  StorageThroughput?: number | undefined;
  IOOptimizedNextAllowedModificationTime?: Date | undefined;
  PubliclyAccessible?: boolean | undefined;
  AutoMinorVersionUpgrade?: boolean | undefined;
  DeletionProtection?: boolean | undefined;
  HttpEndpointEnabled?: boolean | undefined;
  ActivityStreamMode?: ActivityStreamMode | undefined;
  ActivityStreamStatus?: ActivityStreamStatus | undefined;
  ActivityStreamKmsKeyId?: string | undefined;
  ActivityStreamKinesisStreamName?: string | undefined;
  CopyTagsToSnapshot?: boolean | undefined;
  CrossAccountClone?: boolean | undefined;
  DomainMemberships?: DomainMembership[] | undefined;
  TagList?: Tag[] | undefined;
  GlobalClusterIdentifier?: string | undefined;
  GlobalWriteForwardingStatus?: WriteForwardingStatus | undefined;
  GlobalWriteForwardingRequested?: boolean | undefined;
  NetworkType?: string | undefined;
  AutomaticRestartTime?: Date | undefined;
  ServerlessV2ScalingConfiguration?: ServerlessV2ScalingConfigurationInfo | undefined;
  ServerlessV2PlatformVersion?: string | undefined;
  MonitoringInterval?: number | undefined;
  MonitoringRoleArn?: string | undefined;
  DatabaseInsightsMode?: DatabaseInsightsMode | undefined;
  PerformanceInsightsEnabled?: boolean | undefined;
  PerformanceInsightsKMSKeyId?: string | undefined;
  PerformanceInsightsRetentionPeriod?: number | undefined;
  DBSystemId?: string | undefined;
  MasterUserSecret?: MasterUserSecret | undefined;
  LocalWriteForwardingStatus?: LocalWriteForwardingStatus | undefined;
  AwsBackupRecoveryPointArn?: string | undefined;
  LimitlessDatabase?: LimitlessDatabase | undefined;
  ClusterScalabilityType?: ClusterScalabilityType | undefined;
  CertificateDetails?: CertificateDetails | undefined;
  EngineLifecycleSupport?: string | undefined;
  VPCNetworkingEnabled?: boolean | undefined;
  InternetAccessGatewayEnabled?: boolean | undefined;
  DBClusterGroupIdentifier?: string | undefined;
  DBClusterGroupUpgradeWave?: number | undefined;
  CustomDataGroupPresent?: boolean | undefined;
  DataGroupDomainIdentifier?: string | undefined;
}
export interface CreateDBClusterResult {
  DBCluster?: DBCluster | undefined;
}
export interface CreateDBClusterEndpointMessage {
  DBClusterIdentifier?: string | undefined;
  DBClusterEndpointIdentifier?: string | undefined;
  EndpointType?: string | undefined;
  StaticMembers?: string[] | undefined;
  ExcludedMembers?: string[] | undefined;
  Tags?: Tag[] | undefined;
}
export interface DBClusterEndpoint {
  DBClusterEndpointIdentifier?: string | undefined;
  DBClusterIdentifier?: string | undefined;
  DBClusterEndpointResourceIdentifier?: string | undefined;
  Endpoint?: string | undefined;
  Status?: string | undefined;
  EndpointType?: string | undefined;
  CustomEndpointType?: string | undefined;
  StaticMembers?: string[] | undefined;
  ExcludedMembers?: string[] | undefined;
  DBClusterEndpointArn?: string | undefined;
}
export type SubnetIdentifierList = string[];
export type EndpointNetworkType = "IPV4" | "IPV6" | "DUAL" | (string & {});
export type RoutingEndpointConfigurationParameterMap = { [key: string]: string | undefined };
export interface RoutingEndpointConfiguration {
  VpcSubnetIds?: string[] | undefined;
  VpcSecurityGroupIds?: string[] | undefined;
  NetworkType?: EndpointNetworkType | undefined;
  Parameters?: { [key: string]: string | undefined } | undefined;
}
export interface CreateDBClusterGroupMessage {
  DBClusterGroupIdentifier: string;
  Engine: string;
  PreferredMaintenanceWindow?: string | undefined;
  CopyTagsToSnapshot?: boolean | undefined;
  PreferredBackupWindow?: string | undefined;
  BackupRetentionPeriod?: number | undefined;
  DeletionProtection?: boolean | undefined;
  EnableRouting?: boolean | undefined;
  RoutingEndpointConfiguration?: RoutingEndpointConfiguration | undefined;
  Tags?: Tag[] | undefined;
  TagSpecifications?: TagSpecification[] | undefined;
  AdminUsername?: string | undefined;
  AdminUserPassword?: string | redacted.Redacted<string> | undefined;
}
export type DBClusterGroupStatus =
  | "creating"
  | "available"
  | "deleting"
  | "modifying"
  | "incompatible-restore"
  | (string & {});
export interface DBClusterGroupPendingModifiedValues {
  EngineVersion?: string | undefined;
}
export type RoutingEndpointStatus =
  | "available"
  | "modifying"
  | "incompatible-network"
  | "insufficient-resource-limits"
  | "creating"
  | "deleting"
  | (string & {});
export interface RoutingEndpointConfigurationInfo {
  VpcSubnetIds?: string[] | undefined;
  VpcSecurityGroupIds?: string[] | undefined;
  NetworkType?: EndpointNetworkType | undefined;
  Status?: RoutingEndpointStatus | undefined;
  Endpoint?: string | undefined;
  ReaderEndpoint?: string | undefined;
  Port?: number | undefined;
  VpcId?: string | undefined;
  Parameters?: { [key: string]: string | undefined } | undefined;
}
export interface DBClusterGroupMember {
  DBClusterArn?: string | undefined;
}
export type DBClusterGroupMemberList = DBClusterGroupMember[];
export interface DBClusterGroup {
  DBClusterGroupIdentifier?: string | undefined;
  DBClusterGroupResourceId?: string | undefined;
  DBClusterGroupArn?: string | undefined;
  Status?: DBClusterGroupStatus | undefined;
  Engine?: string | undefined;
  MinEngineVersion?: string | undefined;
  MaxEngineVersion?: string | undefined;
  PendingModifiedValues?: DBClusterGroupPendingModifiedValues | undefined;
  PreferredMaintenanceWindow?: string | undefined;
  CopyTagsToSnapshot?: boolean | undefined;
  PreferredBackupWindow?: string | undefined;
  BackupRetentionPeriod?: number | undefined;
  EarliestRestorableTime?: Date | undefined;
  LatestRestorableTime?: Date | undefined;
  DBClusterGroupCreateTime?: Date | undefined;
  DeletionProtection?: boolean | undefined;
  RoutingEnabled?: boolean | undefined;
  RoutingEndpointConfigurationInfo?: RoutingEndpointConfigurationInfo | undefined;
  TagList?: Tag[] | undefined;
  DBClusterGroupMembers?: DBClusterGroupMember[] | undefined;
  AdminUsername?: string | undefined;
}
export interface CreateDBClusterGroupResult {
  DBClusterGroup?: DBClusterGroup | undefined;
}
export type DBClusterGroupSnapshotIdentifier = string;
export interface CreateDBClusterGroupSnapshotMessage {
  DBClusterGroupIdentifier: string;
  DBClusterGroupSnapshotIdentifier: string;
  Tags?: Tag[] | undefined;
}
export type DBClusterGroupResourceId = string;
export type DBClusterGroupSnapshotArn = string;
export type DBClusterGroupSnapshotType = "manual" | "automated" | "awsbackup" | (string & {});
export type DBClusterGroupEngine = "aurora-postgresql" | "aurora-mysql" | (string & {});
export type DBClusterGroupSnapshotStatus =
  | "available"
  | "creating"
  | "deleting"
  | "failed"
  | (string & {});
export type DBClusterResourceId = string;
export type EngineVersion = string;
export interface DBClusterGroupMemberSnapshot {
  DBClusterIdentifier?: string | undefined;
  DBClusterResourceId?: string | undefined;
  KmsKeyId?: string | undefined;
  EngineVersion?: string | undefined;
  StorageEncryptionType?: StorageEncryptionType | undefined;
}
export type DBClusterGroupMemberSnapshotList = DBClusterGroupMemberSnapshot[];
export type BackupWindow = string;
export interface DBClusterGroupSnapshot {
  DBClusterGroupSnapshotIdentifier?: string | undefined;
  DBClusterGroupIdentifier?: string | undefined;
  DBClusterGroupResourceId?: string | undefined;
  DBClusterGroupSnapshotArn?: string | undefined;
  SnapshotType?: DBClusterGroupSnapshotType | undefined;
  SnapshotCreateTime?: Date | undefined;
  Engine?: DBClusterGroupEngine | undefined;
  Status?: DBClusterGroupSnapshotStatus | undefined;
  SnapshotDatabaseTime?: Date | undefined;
  DBClusterGroupMemberSnapshots?: DBClusterGroupMemberSnapshot[] | undefined;
  BackupRetentionPeriod?: number | undefined;
  PreferredBackupWindow?: string | undefined;
  AdminUsername?: string | undefined;
  TagList?: Tag[] | undefined;
}
export interface CreateDBClusterGroupSnapshotResult {
  DBClusterGroupSnapshot?: DBClusterGroupSnapshot | undefined;
}
export interface CreateDBClusterParameterGroupMessage {
  DBClusterParameterGroupName?: string | undefined;
  DBParameterGroupFamily?: string | undefined;
  Description?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateDBClusterParameterGroupResult {
  DBClusterParameterGroup?: DBClusterParameterGroup | undefined;
}
export interface CreateDBClusterSnapshotMessage {
  DBClusterSnapshotIdentifier?: string | undefined;
  DBClusterIdentifier?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateDBClusterSnapshotResult {
  DBClusterSnapshot?: DBClusterSnapshot | undefined;
}
export type DBSecurityGroupNameList = string[];
export interface CreateDBInstanceMessage {
  DBName?: string | undefined;
  DBInstanceIdentifier?: string | undefined;
  AllocatedStorage?: number | undefined;
  DBInstanceClass?: string | undefined;
  Engine?: string | undefined;
  MasterUsername?: string | undefined;
  MasterUserPassword?: string | redacted.Redacted<string> | undefined;
  DBSecurityGroups?: string[] | undefined;
  VpcSecurityGroupIds?: string[] | undefined;
  AvailabilityZone?: string | undefined;
  DBSubnetGroupName?: string | undefined;
  PreferredMaintenanceWindow?: string | undefined;
  DBParameterGroupName?: string | undefined;
  BackupRetentionPeriod?: number | undefined;
  PreferredBackupWindow?: string | undefined;
  Port?: number | undefined;
  MultiAZ?: boolean | undefined;
  EngineVersion?: string | undefined;
  AutoMinorVersionUpgrade?: boolean | undefined;
  LicenseModel?: string | undefined;
  Iops?: number | undefined;
  StorageThroughput?: number | undefined;
  OptionGroupName?: string | undefined;
  CharacterSetName?: string | undefined;
  NcharCharacterSetName?: string | undefined;
  PubliclyAccessible?: boolean | undefined;
  Tags?: Tag[] | undefined;
  DBClusterIdentifier?: string | undefined;
  StorageType?: string | undefined;
  TdeCredentialArn?: string | undefined;
  TdeCredentialPassword?: string | redacted.Redacted<string> | undefined;
  StorageEncrypted?: boolean | undefined;
  KmsKeyId?: string | undefined;
  Domain?: string | undefined;
  DomainFqdn?: string | undefined;
  DomainOu?: string | undefined;
  DomainAuthSecretArn?: string | undefined;
  DomainDnsIps?: string[] | undefined;
  CopyTagsToSnapshot?: boolean | undefined;
  MonitoringInterval?: number | undefined;
  MonitoringRoleArn?: string | undefined;
  DomainIAMRoleName?: string | undefined;
  PromotionTier?: number | undefined;
  Timezone?: string | undefined;
  EnableIAMDatabaseAuthentication?: boolean | undefined;
  DatabaseInsightsMode?: DatabaseInsightsMode | undefined;
  EnablePerformanceInsights?: boolean | undefined;
  PerformanceInsightsKMSKeyId?: string | undefined;
  PerformanceInsightsRetentionPeriod?: number | undefined;
  EnableCloudwatchLogsExports?: string[] | undefined;
  ProcessorFeatures?: ProcessorFeature[] | undefined;
  DeletionProtection?: boolean | undefined;
  MaxAllocatedStorage?: number | undefined;
  EnableCustomerOwnedIp?: boolean | undefined;
  NetworkType?: string | undefined;
  BackupTarget?: string | undefined;
  CustomIamInstanceProfile?: string | undefined;
  DBSystemId?: string | undefined;
  CACertificateIdentifier?: string | undefined;
  ManageMasterUserPassword?: boolean | undefined;
  MasterUserSecretKmsKeyId?: string | undefined;
  MultiTenant?: boolean | undefined;
  DedicatedLogVolume?: boolean | undefined;
  EngineLifecycleSupport?: string | undefined;
  AdditionalStorageVolumes?: AdditionalStorageVolume[] | undefined;
  TagSpecifications?: TagSpecification[] | undefined;
  DBCapacityReservationIdentifier?: string | undefined;
  MasterUserAuthenticationType?: MasterUserAuthenticationType | undefined;
}
export interface Endpoint {
  Address?: string | undefined;
  Port?: number | undefined;
  HostedZoneId?: string | undefined;
}
const Endpoint = /*@__PURE__*/ __L.at(__c1, 0) as any as S.Schema<Endpoint>;
export interface PrimaryEndpoint {
  Address?: string | undefined;
  HostedZoneId?: string | undefined;
}
export interface DBParameterGroupStatus {
  DBParameterGroupName?: string | undefined;
  ParameterApplyStatus?: string | undefined;
}
export type DBParameterGroupStatusList = DBParameterGroupStatus[];
export interface AvailabilityZone {
  Name?: string | undefined;
}
export interface Outpost {
  Arn?: string | undefined;
}
export interface Subnet {
  SubnetIdentifier?: string | undefined;
  SubnetAvailabilityZone?: AvailabilityZone | undefined;
  SubnetOutpost?: Outpost | undefined;
  SubnetStatus?: string | undefined;
}
export type SubnetList = Subnet[];
export interface DBSubnetGroup {
  DBSubnetGroupName?: string | undefined;
  DBSubnetGroupDescription?: string | undefined;
  VpcId?: string | undefined;
  SubnetGroupStatus?: string | undefined;
  Subnets?: Subnet[] | undefined;
  DBSubnetGroupArn?: string | undefined;
  SupportedNetworkTypes?: string[] | undefined;
}
export type AutomationMode = "full" | "all-paused" | (string & {});
export interface PendingModifiedValues {
  DBInstanceClass?: string | undefined;
  AllocatedStorage?: number | undefined;
  MasterUserPassword?: string | redacted.Redacted<string> | undefined;
  Port?: number | undefined;
  BackupRetentionPeriod?: number | undefined;
  MultiAZ?: boolean | undefined;
  EngineVersion?: string | undefined;
  LicenseModel?: string | undefined;
  Iops?: number | undefined;
  StorageThroughput?: number | undefined;
  DBInstanceIdentifier?: string | undefined;
  StorageType?: string | undefined;
  CACertificateIdentifier?: string | undefined;
  DBSubnetGroupName?: string | undefined;
  PendingCloudwatchLogsExports?: PendingCloudwatchLogsExports | undefined;
  ProcessorFeatures?: ProcessorFeature[] | undefined;
  AutomationMode?: AutomationMode | undefined;
  ResumeFullAutomationModeTime?: Date | undefined;
  MultiTenant?: boolean | undefined;
  IAMDatabaseAuthenticationEnabled?: boolean | undefined;
  DedicatedLogVolume?: boolean | undefined;
  Engine?: string | undefined;
  AdditionalStorageVolumes?: AdditionalStorageVolume[] | undefined;
  DBCapacityReservationIdentifier?: string | undefined;
}
export type ReadReplicaDBInstanceIdentifierList = string[];
export type ReadReplicaDBClusterIdentifierList = string[];
export interface OptionGroupMembership {
  OptionGroupName?: string | undefined;
  Status?: string | undefined;
}
export type OptionGroupMembershipList = OptionGroupMembership[];
export interface DBInstanceStatusInfo {
  StatusType?: string | undefined;
  Normal?: boolean | undefined;
  Status?: string | undefined;
  Message?: string | undefined;
}
export type DBInstanceStatusInfoList = DBInstanceStatusInfo[];
export interface DBInstanceRole {
  RoleArn?: string | undefined;
  FeatureName?: string | undefined;
  Status?: string | undefined;
}
export type DBInstanceRoles = DBInstanceRole[];
export interface DBInstanceAutomatedBackupsReplication {
  DBInstanceAutomatedBackupsArn?: string | undefined;
}
export type DBInstanceAutomatedBackupsReplicationList = DBInstanceAutomatedBackupsReplication[];
export type ActivityStreamPolicyStatus =
  | "locked"
  | "unlocked"
  | "locking-policy"
  | "unlocking-policy"
  | (string & {});
export interface AdditionalStorageVolumeOutput {
  VolumeName?: string | undefined;
  StorageVolumeStatus?: string | undefined;
  StorageOperationStatus?: string | undefined;
  StorageOperationPercentProgress?: number | undefined;
  AllocatedStorage?: number | undefined;
  IOPS?: number | undefined;
  MaxAllocatedStorage?: number | undefined;
  StorageThroughput?: number | undefined;
  StorageType?: string | undefined;
}
export type AdditionalStorageVolumesOutputList = AdditionalStorageVolumeOutput[];
export interface DBInstance {
  DBInstanceIdentifier?: string | undefined;
  DBInstanceClass?: string | undefined;
  Engine?: string | undefined;
  DBInstanceStatus?: string | undefined;
  MasterUsername?: string | undefined;
  DBName?: string | undefined;
  Endpoint?: Endpoint | undefined;
  PrimaryEndpoint?: PrimaryEndpoint | undefined;
  AllocatedStorage?: number | undefined;
  InstanceCreateTime?: Date | undefined;
  PreferredBackupWindow?: string | undefined;
  BackupRetentionPeriod?: number | undefined;
  DBSecurityGroups?: DBSecurityGroupMembership[] | undefined;
  VpcSecurityGroups?: VpcSecurityGroupMembership[] | undefined;
  DBParameterGroups?: DBParameterGroupStatus[] | undefined;
  AvailabilityZone?: string | undefined;
  DBSubnetGroup?: DBSubnetGroup | undefined;
  PreferredMaintenanceWindow?: string | undefined;
  UpgradeRolloutOrder?: UpgradeRolloutOrder | undefined;
  PendingModifiedValues?: PendingModifiedValues | undefined;
  LatestRestorableTime?: Date | undefined;
  MultiAZ?: boolean | undefined;
  EngineVersion?: string | undefined;
  AutoMinorVersionUpgrade?: boolean | undefined;
  ReadReplicaSourceDBInstanceIdentifier?: string | undefined;
  ReadReplicaDBInstanceIdentifiers?: string[] | undefined;
  ReadReplicaDBClusterIdentifiers?: string[] | undefined;
  ReplicaMode?: ReplicaMode | undefined;
  LicenseModel?: string | undefined;
  Iops?: number | undefined;
  StorageThroughput?: number | undefined;
  OptionGroupMemberships?: OptionGroupMembership[] | undefined;
  CharacterSetName?: string | undefined;
  NcharCharacterSetName?: string | undefined;
  SecondaryAvailabilityZone?: string | undefined;
  PubliclyAccessible?: boolean | undefined;
  StatusInfos?: DBInstanceStatusInfo[] | undefined;
  StorageType?: string | undefined;
  StorageEncryptionType?: StorageEncryptionType | undefined;
  TdeCredentialArn?: string | undefined;
  DbInstancePort?: number | undefined;
  DBClusterIdentifier?: string | undefined;
  StorageEncrypted?: boolean | undefined;
  KmsKeyId?: string | undefined;
  DbiResourceId?: string | undefined;
  CACertificateIdentifier?: string | undefined;
  DomainMemberships?: DomainMembership[] | undefined;
  CopyTagsToSnapshot?: boolean | undefined;
  MonitoringInterval?: number | undefined;
  EnhancedMonitoringResourceArn?: string | undefined;
  MonitoringRoleArn?: string | undefined;
  PromotionTier?: number | undefined;
  DBInstanceArn?: string | undefined;
  Timezone?: string | undefined;
  IAMDatabaseAuthenticationEnabled?: boolean | undefined;
  DatabaseInsightsMode?: DatabaseInsightsMode | undefined;
  PerformanceInsightsEnabled?: boolean | undefined;
  PerformanceInsightsKMSKeyId?: string | undefined;
  PerformanceInsightsRetentionPeriod?: number | undefined;
  EnabledCloudwatchLogsExports?: string[] | undefined;
  ProcessorFeatures?: ProcessorFeature[] | undefined;
  DeletionProtection?: boolean | undefined;
  AssociatedRoles?: DBInstanceRole[] | undefined;
  ListenerEndpoint?: Endpoint | undefined;
  MaxAllocatedStorage?: number | undefined;
  TagList?: Tag[] | undefined;
  AutomationMode?: AutomationMode | undefined;
  ResumeFullAutomationModeTime?: Date | undefined;
  CustomerOwnedIpEnabled?: boolean | undefined;
  NetworkType?: string | undefined;
  ActivityStreamStatus?: ActivityStreamStatus | undefined;
  ActivityStreamKmsKeyId?: string | undefined;
  ActivityStreamKinesisStreamName?: string | undefined;
  ActivityStreamMode?: ActivityStreamMode | undefined;
  ActivityStreamEngineNativeAuditFieldsIncluded?: boolean | undefined;
  AwsBackupRecoveryPointArn?: string | undefined;
  DBInstanceAutomatedBackupsReplications?: DBInstanceAutomatedBackupsReplication[] | undefined;
  BackupTarget?: string | undefined;
  AutomaticRestartTime?: Date | undefined;
  CustomIamInstanceProfile?: string | undefined;
  ActivityStreamPolicyStatus?: ActivityStreamPolicyStatus | undefined;
  CertificateDetails?: CertificateDetails | undefined;
  DBSystemId?: string | undefined;
  MasterUserSecret?: MasterUserSecret | undefined;
  ReadReplicaSourceDBClusterIdentifier?: string | undefined;
  PercentProgress?: string | undefined;
  MultiTenant?: boolean | undefined;
  DedicatedLogVolume?: boolean | undefined;
  IsStorageConfigUpgradeAvailable?: boolean | undefined;
  EngineLifecycleSupport?: string | undefined;
  AdditionalStorageVolumes?: AdditionalStorageVolumeOutput[] | undefined;
  StorageVolumeStatus?: string | undefined;
  StorageOperationStatus?: string | undefined;
  StorageOperationPercentProgress?: number | undefined;
  DBCapacityReservationIdentifier?: string | undefined;
  VPCNetworkingEnabled?: boolean | undefined;
}
export interface CreateDBInstanceResult {
  DBInstance?:
    | (DBInstance & {
        PendingModifiedValues: PendingModifiedValues & {
          AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
        };
      })
    | undefined;
}
export interface CreateDBInstanceReadReplicaMessage {
  DBInstanceIdentifier?: string | undefined;
  SourceDBInstanceIdentifier?: string | undefined;
  DBInstanceClass?: string | undefined;
  AvailabilityZone?: string | undefined;
  Port?: number | undefined;
  MultiAZ?: boolean | undefined;
  AutoMinorVersionUpgrade?: boolean | undefined;
  Iops?: number | undefined;
  StorageThroughput?: number | undefined;
  OptionGroupName?: string | undefined;
  DBParameterGroupName?: string | undefined;
  PubliclyAccessible?: boolean | undefined;
  Tags?: Tag[] | undefined;
  DBSubnetGroupName?: string | undefined;
  VpcSecurityGroupIds?: string[] | undefined;
  StorageType?: string | undefined;
  CopyTagsToSnapshot?: boolean | undefined;
  MonitoringInterval?: number | undefined;
  MonitoringRoleArn?: string | undefined;
  KmsKeyId?: string | undefined;
  PreSignedUrl?: string | redacted.Redacted<string> | undefined;
  EnableIAMDatabaseAuthentication?: boolean | undefined;
  DatabaseInsightsMode?: DatabaseInsightsMode | undefined;
  EnablePerformanceInsights?: boolean | undefined;
  PerformanceInsightsKMSKeyId?: string | undefined;
  PerformanceInsightsRetentionPeriod?: number | undefined;
  EnableCloudwatchLogsExports?: string[] | undefined;
  ProcessorFeatures?: ProcessorFeature[] | undefined;
  UseDefaultProcessorFeatures?: boolean | undefined;
  DeletionProtection?: boolean | undefined;
  Domain?: string | undefined;
  DomainIAMRoleName?: string | undefined;
  DomainFqdn?: string | undefined;
  DomainOu?: string | undefined;
  DomainAuthSecretArn?: string | undefined;
  DomainDnsIps?: string[] | undefined;
  ReplicaMode?: ReplicaMode | undefined;
  EnableCustomerOwnedIp?: boolean | undefined;
  NetworkType?: string | undefined;
  MaxAllocatedStorage?: number | undefined;
  BackupTarget?: string | undefined;
  CustomIamInstanceProfile?: string | undefined;
  AllocatedStorage?: number | undefined;
  SourceDBClusterIdentifier?: string | undefined;
  DedicatedLogVolume?: boolean | undefined;
  UpgradeStorageConfig?: boolean | undefined;
  CACertificateIdentifier?: string | undefined;
  AdditionalStorageVolumes?: AdditionalStorageVolume[] | undefined;
  TagSpecifications?: TagSpecification[] | undefined;
  DBCapacityReservationIdentifier?: string | undefined;
}
export interface CreateDBInstanceReadReplicaResult {
  DBInstance?:
    | (DBInstance & {
        PendingModifiedValues: PendingModifiedValues & {
          AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
        };
      })
    | undefined;
}
export interface CreateDBParameterGroupMessage {
  DBParameterGroupName?: string | undefined;
  DBParameterGroupFamily?: string | undefined;
  Description?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateDBParameterGroupResult {
  DBParameterGroup?: DBParameterGroup | undefined;
}
export type DBProxyName = string;
export type EngineFamily = "MYSQL" | "POSTGRESQL" | "SQLSERVER" | (string & {});
export type DefaultAuthScheme = "IAM_AUTH" | "NONE" | (string & {});
export type AuthUserName = string;
export type AuthScheme = "SECRETS" | (string & {});
export type Arn = string;
export type IAMAuthMode = "DISABLED" | "REQUIRED" | "ENABLED" | (string & {});
export type ClientPasswordAuthType =
  | "MYSQL_NATIVE_PASSWORD"
  | "MYSQL_CACHING_SHA2_PASSWORD"
  | "POSTGRES_SCRAM_SHA_256"
  | "POSTGRES_MD5"
  | "SQL_SERVER_AUTHENTICATION"
  | (string & {});
export interface UserAuthConfig {
  Description?: string | undefined;
  UserName?: string | undefined;
  AuthScheme?: AuthScheme | undefined;
  SecretArn?: string | undefined;
  IAMAuth?: IAMAuthMode | undefined;
  ClientPasswordAuthType?: ClientPasswordAuthType | undefined;
}
export type UserAuthConfigList = UserAuthConfig[];
export type TargetConnectionNetworkType = "IPV4" | "IPV6" | (string & {});
export interface CreateDBProxyRequest {
  DBProxyName?: string | undefined;
  EngineFamily?: EngineFamily | undefined;
  DefaultAuthScheme?: DefaultAuthScheme | undefined;
  Auth?: UserAuthConfig[] | undefined;
  RoleArn?: string | undefined;
  VpcSubnetIds?: string[] | undefined;
  VpcSecurityGroupIds?: string[] | undefined;
  RequireTLS?: boolean | undefined;
  IdleClientTimeout?: number | undefined;
  DebugLogging?: boolean | undefined;
  Tags?: Tag[] | undefined;
  EndpointNetworkType?: EndpointNetworkType | undefined;
  TargetConnectionNetworkType?: TargetConnectionNetworkType | undefined;
}
export type DBProxyStatus =
  | "available"
  | "modifying"
  | "incompatible-network"
  | "insufficient-resource-limits"
  | "creating"
  | "deleting"
  | "suspended"
  | "suspending"
  | "reactivating"
  | (string & {});
export interface UserAuthConfigInfo {
  Description?: string | undefined;
  UserName?: string | undefined;
  AuthScheme?: AuthScheme | undefined;
  SecretArn?: string | undefined;
  IAMAuth?: IAMAuthMode | undefined;
  ClientPasswordAuthType?: ClientPasswordAuthType | undefined;
}
export type UserAuthConfigInfoList = UserAuthConfigInfo[];
export interface DBProxy {
  DBProxyName?: string | undefined;
  DBProxyArn?: string | undefined;
  Status?: DBProxyStatus | undefined;
  EngineFamily?: string | undefined;
  VpcId?: string | undefined;
  VpcSecurityGroupIds?: string[] | undefined;
  VpcSubnetIds?: string[] | undefined;
  DefaultAuthScheme?: string | undefined;
  Auth?: UserAuthConfigInfo[] | undefined;
  RoleArn?: string | undefined;
  Endpoint?: string | undefined;
  RequireTLS?: boolean | undefined;
  IdleClientTimeout?: number | undefined;
  DebugLogging?: boolean | undefined;
  CreatedDate?: Date | undefined;
  UpdatedDate?: Date | undefined;
  EndpointNetworkType?: EndpointNetworkType | undefined;
  TargetConnectionNetworkType?: TargetConnectionNetworkType | undefined;
}
export interface CreateDBProxyResponse {
  DBProxy?: DBProxy | undefined;
}
export type DBProxyEndpointName = string;
export type DBProxyEndpointTargetRole = "READ_WRITE" | "READ_ONLY" | (string & {});
export interface CreateDBProxyEndpointRequest {
  DBProxyName?: string | undefined;
  DBProxyEndpointName?: string | undefined;
  VpcSubnetIds?: string[] | undefined;
  VpcSecurityGroupIds?: string[] | undefined;
  TargetRole?: DBProxyEndpointTargetRole | undefined;
  Tags?: Tag[] | undefined;
  EndpointNetworkType?: EndpointNetworkType | undefined;
}
export type DBProxyEndpointStatus =
  | "available"
  | "modifying"
  | "incompatible-network"
  | "insufficient-resource-limits"
  | "creating"
  | "deleting"
  | (string & {});
export interface DBProxyEndpoint {
  DBProxyEndpointName?: string | undefined;
  DBProxyEndpointArn?: string | undefined;
  DBProxyName?: string | undefined;
  Status?: DBProxyEndpointStatus | undefined;
  VpcId?: string | undefined;
  VpcSecurityGroupIds?: string[] | undefined;
  VpcSubnetIds?: string[] | undefined;
  Endpoint?: string | undefined;
  CreatedDate?: Date | undefined;
  TargetRole?: DBProxyEndpointTargetRole | undefined;
  IsDefault?: boolean | undefined;
  EndpointNetworkType?: EndpointNetworkType | undefined;
}
export interface CreateDBProxyEndpointResponse {
  DBProxyEndpoint?: DBProxyEndpoint | undefined;
}
export interface CreateDBSecurityGroupMessage {
  DBSecurityGroupName?: string | undefined;
  DBSecurityGroupDescription?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateDBSecurityGroupResult {
  DBSecurityGroup?: DBSecurityGroup | undefined;
}
export interface CreateDBShardGroupMessage {
  DBShardGroupIdentifier?: string | undefined;
  DBClusterIdentifier?: string | undefined;
  ComputeRedundancy?: number | undefined;
  MaxACU?: number | undefined;
  MinACU?: number | undefined;
  PubliclyAccessible?: boolean | undefined;
  Tags?: Tag[] | undefined;
}
export type DBShardGroupIdentifier = string;
export interface DBShardGroup {
  DBShardGroupResourceId?: string | undefined;
  DBShardGroupIdentifier?: string | undefined;
  DBClusterIdentifier?: string | undefined;
  MaxACU?: number | undefined;
  MinACU?: number | undefined;
  ComputeRedundancy?: number | undefined;
  Status?: string | undefined;
  PubliclyAccessible?: boolean | undefined;
  Endpoint?: string | undefined;
  DBShardGroupArn?: string | undefined;
  TagList?: Tag[] | undefined;
}
export interface CreateDBSnapshotMessage {
  DBSnapshotIdentifier?: string | undefined;
  DBInstanceIdentifier?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateDBSnapshotResult {
  DBSnapshot?:
    | (DBSnapshot & {
        AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
      })
    | undefined;
}
export interface CreateDBSubnetGroupMessage {
  DBSubnetGroupName?: string | undefined;
  DBSubnetGroupDescription?: string | undefined;
  SubnetIds?: string[] | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateDBSubnetGroupResult {
  DBSubnetGroup?: DBSubnetGroup | undefined;
}
export interface CreateEventSubscriptionMessage {
  SubscriptionName?: string | undefined;
  SnsTopicArn?: string | undefined;
  SourceType?: string | undefined;
  EventCategories?: string[] | undefined;
  SourceIds?: string[] | undefined;
  Enabled?: boolean | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateEventSubscriptionResult {
  EventSubscription?: EventSubscription | undefined;
}
export interface CreateGlobalClusterMessage {
  GlobalClusterIdentifier?: string | undefined;
  SourceDBClusterIdentifier?: string | undefined;
  Engine?: string | undefined;
  EngineVersion?: string | undefined;
  EngineLifecycleSupport?: string | undefined;
  DeletionProtection?: boolean | undefined;
  DatabaseName?: string | undefined;
  StorageEncrypted?: boolean | undefined;
  Tags?: Tag[] | undefined;
}
export type ReadersArnList = string[];
export type GlobalClusterMemberSynchronizationStatus =
  | "connected"
  | "pending-resync"
  | (string & {});
export interface GlobalClusterMember {
  DBClusterArn?: string | undefined;
  Readers?: string[] | undefined;
  IsWriter?: boolean | undefined;
  GlobalWriteForwardingStatus?: WriteForwardingStatus | undefined;
  SynchronizationStatus?: GlobalClusterMemberSynchronizationStatus | undefined;
}
export type GlobalClusterMemberList = GlobalClusterMember[];
export type FailoverStatus = "pending" | "failing-over" | "cancelling" | (string & {});
export interface FailoverState {
  Status?: FailoverStatus | undefined;
  FromDbClusterArn?: string | undefined;
  ToDbClusterArn?: string | undefined;
  IsDataLossAllowed?: boolean | undefined;
}
export interface GlobalCluster {
  GlobalClusterIdentifier?: string | undefined;
  GlobalClusterResourceId?: string | undefined;
  GlobalClusterArn?: string | undefined;
  Status?: string | undefined;
  Engine?: string | undefined;
  EngineVersion?: string | undefined;
  EngineLifecycleSupport?: string | undefined;
  DatabaseName?: string | undefined;
  StorageEncrypted?: boolean | undefined;
  StorageEncryptionType?: StorageEncryptionType | undefined;
  DeletionProtection?: boolean | undefined;
  GlobalClusterMembers?: GlobalClusterMember[] | undefined;
  Endpoint?: string | undefined;
  FailoverState?: FailoverState | undefined;
  TagList?: Tag[] | undefined;
}
export interface CreateGlobalClusterResult {
  GlobalCluster?: GlobalCluster | undefined;
}
export type SourceArn = string;
export type IntegrationName = string;
export type DataFilter = string;
export type IntegrationDescription = string;
export type DataRules = string;
export interface CreateIntegrationMessage {
  SourceArn?: string | undefined;
  TargetArn?: string | undefined;
  IntegrationName?: string | undefined;
  KMSKeyId?: string | undefined;
  AdditionalEncryptionContext?: { [key: string]: string | undefined } | undefined;
  Tags?: Tag[] | undefined;
  DataFilter?: string | undefined;
  Description?: string | undefined;
  DataRules?: string | undefined;
}
export type IntegrationArn = string;
export type IntegrationStatus =
  | "creating"
  | "active"
  | "modifying"
  | "failed"
  | "deleting"
  | "syncing"
  | "needs_attention"
  | (string & {});
export interface IntegrationError {
  ErrorCode?: string | undefined;
  ErrorMessage?: string | undefined;
}
export type IntegrationErrorList = IntegrationError[];
export interface IntegrationStatistics {
  ReplicationLagMilliseconds?: number | undefined;
  TablesReplicating?: number | undefined;
  TablesErrored?: number | undefined;
  TablesDropped?: number | undefined;
}
export interface Integration {
  SourceArn?: string | undefined;
  TargetArn?: string | undefined;
  IntegrationName?: string | undefined;
  IntegrationArn?: string | undefined;
  KMSKeyId?: string | undefined;
  AdditionalEncryptionContext?: { [key: string]: string | undefined } | undefined;
  Status?: IntegrationStatus | undefined;
  Tags?: Tag[] | undefined;
  ErrorMessage?: string | undefined;
  IntegrationCreateTime?: Date | undefined;
  DataFilter?: string | undefined;
  Description?: string | undefined;
  DataRules?: string | undefined;
  CreateTime?: Date | undefined;
  Errors?: (IntegrationError & { ErrorCode: string })[] | undefined;
  Statistics?: IntegrationStatistics | undefined;
}
export interface CreateOptionGroupMessage {
  OptionGroupName?: string | undefined;
  EngineName?: string | undefined;
  MajorEngineVersion?: string | undefined;
  OptionGroupDescription?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateOptionGroupResult {
  OptionGroup?: OptionGroup | undefined;
}
export interface CreateTenantDatabaseMessage {
  DBInstanceIdentifier?: string | undefined;
  TenantDBName?: string | undefined;
  MasterUsername?: string | undefined;
  MasterUserPassword?: string | redacted.Redacted<string> | undefined;
  CharacterSetName?: string | undefined;
  NcharCharacterSetName?: string | undefined;
  ManageMasterUserPassword?: boolean | undefined;
  MasterUserSecretKmsKeyId?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface TenantDatabasePendingModifiedValues {
  MasterUserPassword?: string | redacted.Redacted<string> | undefined;
  TenantDBName?: string | undefined;
}
export interface TenantDatabase {
  TenantDatabaseCreateTime?: Date | undefined;
  DBInstanceIdentifier?: string | undefined;
  TenantDBName?: string | undefined;
  Status?: string | undefined;
  MasterUsername?: string | undefined;
  DbiResourceId?: string | undefined;
  TenantDatabaseResourceId?: string | undefined;
  TenantDatabaseARN?: string | undefined;
  CharacterSetName?: string | undefined;
  NcharCharacterSetName?: string | undefined;
  DeletionProtection?: boolean | undefined;
  PendingModifiedValues?: TenantDatabasePendingModifiedValues | undefined;
  MasterUserSecret?: MasterUserSecret | undefined;
  TagList?: Tag[] | undefined;
}
export interface CreateTenantDatabaseResult {
  TenantDatabase?: TenantDatabase | undefined;
}
export interface DeleteBlueGreenDeploymentRequest {
  BlueGreenDeploymentIdentifier?: string | undefined;
  DeleteTarget?: boolean | undefined;
}
export interface DeleteBlueGreenDeploymentResponse {
  BlueGreenDeployment?: BlueGreenDeployment | undefined;
}
export interface DeleteBranchMessage {
  BranchName: string;
  DBClusterIdentifier: string;
}
export interface DeleteBranchResult {
  Branch?: Branch | undefined;
}
export interface DeleteCustomDBEngineVersionMessage {
  Engine?: string | undefined;
  EngineVersion?: string | undefined;
}
export interface DeleteDataGroupMessage {
  DataGroupIdentifier?: string | undefined;
}
export interface DeleteDataGroupResult {
  DataGroup?: DataGroup | undefined;
}
export interface DeleteDBClusterMessage {
  DBClusterIdentifier?: string | undefined;
  SkipFinalSnapshot?: boolean | undefined;
  FinalDBSnapshotIdentifier?: string | undefined;
  DeleteAutomatedBackups?: boolean | undefined;
  DeleteDBInstances?: boolean | undefined;
}
export interface DeleteDBClusterResult {
  DBCluster?: DBCluster | undefined;
}
export interface DeleteDBClusterAutomatedBackupMessage {
  DbClusterResourceId?: string | undefined;
}
export interface RestoreWindow {
  EarliestTime?: Date | undefined;
  LatestTime?: Date | undefined;
}
export interface DBClusterAutomatedBackup {
  Engine?: string | undefined;
  VpcId?: string | undefined;
  DBClusterAutomatedBackupsArn?: string | undefined;
  DBClusterIdentifier?: string | undefined;
  RestoreWindow?: RestoreWindow | undefined;
  MasterUsername?: string | undefined;
  DbClusterResourceId?: string | undefined;
  Region?: string | undefined;
  LicenseModel?: string | undefined;
  Status?: string | undefined;
  IAMDatabaseAuthenticationEnabled?: boolean | undefined;
  ClusterCreateTime?: Date | undefined;
  StorageEncrypted?: boolean | undefined;
  StorageEncryptionType?: StorageEncryptionType | undefined;
  AllocatedStorage?: number | undefined;
  EngineVersion?: string | undefined;
  DBClusterArn?: string | undefined;
  BackupRetentionPeriod?: number | undefined;
  PreferredBackupWindow?: string | undefined;
  EngineMode?: string | undefined;
  AvailabilityZones?: string[] | undefined;
  Port?: number | undefined;
  KmsKeyId?: string | undefined;
  StorageType?: string | undefined;
  Iops?: number | undefined;
  StorageThroughput?: number | undefined;
  AwsBackupRecoveryPointArn?: string | undefined;
  TagList?: Tag[] | undefined;
  CustomDataGroupPresent?: boolean | undefined;
}
export interface DeleteDBClusterAutomatedBackupResult {
  DBClusterAutomatedBackup?: DBClusterAutomatedBackup | undefined;
}
export interface DeleteDBClusterEndpointMessage {
  DBClusterEndpointIdentifier?: string | undefined;
}
export interface DeleteDBClusterGroupMessage {
  DBClusterGroupIdentifier: string;
  DeleteAutomatedBackups?: boolean | undefined;
}
export interface DeleteDBClusterGroupResult {
  DBClusterGroup?: DBClusterGroup | undefined;
}
export interface DeleteDBClusterGroupAutomatedBackupMessage {
  DBClusterGroupResourceId: string;
}
export type DBClusterGroupAutomatedBackupArn = string;
export type DBClusterGroupArn = string;
export type DBClusterGroupRegion = string;
export type DBClusterGroupAutomatedBackupStatus =
  | "active"
  | "retained"
  | "deleting"
  | "creating"
  | (string & {});
export interface DBClusterGroupAutomatedBackup {
  Engine?: DBClusterGroupEngine | undefined;
  DBClusterGroupAutomatedBackupArn?: string | undefined;
  DBClusterGroupArn?: string | undefined;
  DBClusterGroupIdentifier?: string | undefined;
  DBClusterGroupResourceId?: string | undefined;
  RestoreWindow?: RestoreWindow | undefined;
  Region?: string | undefined;
  Status?: DBClusterGroupAutomatedBackupStatus | undefined;
  BackupRetentionPeriod?: number | undefined;
  PreferredBackupWindow?: string | undefined;
  DBClusterGroupCreateTime?: Date | undefined;
  TagList?: Tag[] | undefined;
}
export interface DeleteDBClusterGroupAutomatedBackupResult {
  DBClusterGroupAutomatedBackup?: DBClusterGroupAutomatedBackup | undefined;
}
export interface DeleteDBClusterGroupSnapshotMessage {
  DBClusterGroupSnapshotIdentifier: string;
}
export interface DeleteDBClusterGroupSnapshotResult {
  DBClusterGroupSnapshot?: DBClusterGroupSnapshot | undefined;
}
export interface DeleteDBClusterParameterGroupMessage {
  DBClusterParameterGroupName?: string | undefined;
}
export interface DeleteDBClusterParameterGroupResponse {}
export interface DeleteDBClusterSnapshotMessage {
  DBClusterSnapshotIdentifier?: string | undefined;
}
export interface DeleteDBClusterSnapshotResult {
  DBClusterSnapshot?: DBClusterSnapshot | undefined;
}
export interface DeleteDBInstanceMessage {
  DBInstanceIdentifier?: string | undefined;
  SkipFinalSnapshot?: boolean | undefined;
  FinalDBSnapshotIdentifier?: string | undefined;
  DeleteAutomatedBackups?: boolean | undefined;
}
export interface DeleteDBInstanceResult {
  DBInstance?:
    | (DBInstance & {
        PendingModifiedValues: PendingModifiedValues & {
          AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
        };
      })
    | undefined;
}
export interface DeleteDBInstanceAutomatedBackupMessage {
  DbiResourceId?: string | undefined;
  DBInstanceAutomatedBackupsArn?: string | undefined;
}
export interface DBInstanceAutomatedBackup {
  DBInstanceArn?: string | undefined;
  DbiResourceId?: string | undefined;
  Region?: string | undefined;
  DBInstanceIdentifier?: string | undefined;
  RestoreWindow?: RestoreWindow | undefined;
  AllocatedStorage?: number | undefined;
  Status?: string | undefined;
  Port?: number | undefined;
  AvailabilityZone?: string | undefined;
  VpcId?: string | undefined;
  InstanceCreateTime?: Date | undefined;
  MasterUsername?: string | undefined;
  Engine?: string | undefined;
  EngineVersion?: string | undefined;
  LicenseModel?: string | undefined;
  Iops?: number | undefined;
  StorageThroughput?: number | undefined;
  OptionGroupName?: string | undefined;
  TdeCredentialArn?: string | undefined;
  Encrypted?: boolean | undefined;
  StorageEncryptionType?: StorageEncryptionType | undefined;
  StorageType?: string | undefined;
  KmsKeyId?: string | undefined;
  Timezone?: string | undefined;
  IAMDatabaseAuthenticationEnabled?: boolean | undefined;
  BackupRetentionPeriod?: number | undefined;
  PreferredBackupWindow?: string | undefined;
  DBInstanceAutomatedBackupsArn?: string | undefined;
  DBInstanceAutomatedBackupsReplications?: DBInstanceAutomatedBackupsReplication[] | undefined;
  BackupTarget?: string | undefined;
  MultiTenant?: boolean | undefined;
  AwsBackupRecoveryPointArn?: string | undefined;
  TagList?: Tag[] | undefined;
  DedicatedLogVolume?: boolean | undefined;
  AdditionalStorageVolumes?: AdditionalStorageVolume[] | undefined;
}
export interface DeleteDBInstanceAutomatedBackupResult {
  DBInstanceAutomatedBackup?:
    | (DBInstanceAutomatedBackup & {
        AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
      })
    | undefined;
}
export interface DeleteDBParameterGroupMessage {
  DBParameterGroupName?: string | undefined;
}
export interface DeleteDBParameterGroupResponse {}
export interface DeleteDBProxyRequest {
  DBProxyName?: string | undefined;
}
export interface DeleteDBProxyResponse {
  DBProxy?: DBProxy | undefined;
}
export interface DeleteDBProxyEndpointRequest {
  DBProxyEndpointName?: string | undefined;
}
export interface DeleteDBProxyEndpointResponse {
  DBProxyEndpoint?: DBProxyEndpoint | undefined;
}
export interface DeleteDBSecurityGroupMessage {
  DBSecurityGroupName?: string | undefined;
}
export interface DeleteDBSecurityGroupResponse {}
export interface DeleteDBShardGroupMessage {
  DBShardGroupIdentifier?: string | undefined;
}
export interface DeleteDBSnapshotMessage {
  DBSnapshotIdentifier?: string | undefined;
}
export interface DeleteDBSnapshotResult {
  DBSnapshot?:
    | (DBSnapshot & {
        AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
      })
    | undefined;
}
export interface DeleteDBSubnetGroupMessage {
  DBSubnetGroupName?: string | undefined;
}
export interface DeleteDBSubnetGroupResponse {}
export interface DeleteEventSubscriptionMessage {
  SubscriptionName?: string | undefined;
}
export interface DeleteEventSubscriptionResult {
  EventSubscription?: EventSubscription | undefined;
}
export interface DeleteGlobalClusterMessage {
  GlobalClusterIdentifier?: string | undefined;
}
export interface DeleteGlobalClusterResult {
  GlobalCluster?: GlobalCluster | undefined;
}
export type IntegrationIdentifier = string;
export interface DeleteIntegrationMessage {
  IntegrationIdentifier?: string | undefined;
}
export interface DeleteOptionGroupMessage {
  OptionGroupName?: string | undefined;
}
export interface DeleteOptionGroupResponse {}
export interface DeleteTenantDatabaseMessage {
  DBInstanceIdentifier?: string | undefined;
  TenantDBName?: string | undefined;
  SkipFinalSnapshot?: boolean | undefined;
  FinalDBSnapshotIdentifier?: string | undefined;
}
export interface DeleteTenantDatabaseResult {
  TenantDatabase?: TenantDatabase | undefined;
}
export type DBProxyTargetGroupName = string;
export interface DeregisterDBProxyTargetsRequest {
  DBProxyName?: string | undefined;
  TargetGroupName?: string | undefined;
  DBInstanceIdentifiers?: string[] | undefined;
  DBClusterIdentifiers?: string[] | undefined;
}
export interface DeregisterDBProxyTargetsResponse {}
export interface DescribeAccountAttributesMessage {}
export interface AccountQuota {
  AccountQuotaName?: string | undefined;
  Used?: number | undefined;
  Max?: number | undefined;
}
export type AccountQuotaList = AccountQuota[];
export interface AccountAttributesMessage {
  AccountQuotas?: AccountQuota[] | undefined;
}
export type FilterValueList = string[];
export interface Filter {
  Name?: string | undefined;
  Values?: string[] | undefined;
}
export type FilterList = Filter[];
export type MaxRecords = number;
export interface DescribeBlueGreenDeploymentsRequest {
  BlueGreenDeploymentIdentifier?: string | undefined;
  Filters?: Filter[] | undefined;
  Marker?: string | undefined;
  MaxRecords?: number | undefined;
}
export type BlueGreenDeploymentList = BlueGreenDeployment[];
export interface DescribeBlueGreenDeploymentsResponse {
  BlueGreenDeployments?: BlueGreenDeployment[] | undefined;
  Marker?: string | undefined;
}
export type Marker = string;
export interface DescribeBranchesMessage {
  BranchName?: string | undefined;
  DBClusterIdentifier?: string | undefined;
  Filters?: Filter[] | undefined;
  Marker?: string | undefined;
  MaxRecords?: number | undefined;
}
export type BranchList = Branch[];
export interface DescribeBranchesResponse {
  Branches?: Branch[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeCertificatesMessage {
  CertificateIdentifier?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export interface Certificate {
  CertificateIdentifier?: string | undefined;
  CertificateType?: string | undefined;
  Thumbprint?: string | undefined;
  ValidFrom?: Date | undefined;
  ValidTill?: Date | undefined;
  CertificateArn?: string | undefined;
  CustomerOverride?: boolean | undefined;
  CustomerOverrideValidTill?: Date | undefined;
}
export type CertificateList = Certificate[];
export interface CertificateMessage {
  DefaultCertificateForNewLaunches?: string | undefined;
  Certificates?: Certificate[] | undefined;
  Marker?: string | undefined;
}
export type DBClusterAutomatedBackupsArn = string;
export interface DescribeDataGroupRestoreWindowsMessage {
  DataGroupIdentifier?: string | undefined;
  DBClusterAutomatedBackupsArn?: string | undefined;
  RestoreToTime?: Date | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export type KmsKeyArn = string;
export interface DataGroupRestoreWindow {
  DataGroupIdentifier?: string | undefined;
  DBClusterAutomatedBackupsArn?: string | undefined;
  KmsKeyId?: string | undefined;
  StorageEncryptionType?: StorageEncryptionType | undefined;
  AdditionalEncryptionContext?: { [key: string]: string | undefined } | undefined;
  RestoreWindow?: RestoreWindow | undefined;
}
export type DataGroupRestoreWindowList = DataGroupRestoreWindow[];
export interface DescribeDataGroupRestoreWindowsResponse {
  DataGroupRestoreWindows?: DataGroupRestoreWindow[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeDataGroupsMessage {
  DataGroupIdentifier?: string | undefined;
  DBClusterIdentifier?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export type DataGroupList = DataGroup[];
export interface DescribeDataGroupsResponse {
  DataGroups?: DataGroup[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeDBCapacityReservationsRequest {
  DBCapacityReservationIdentifier?: string | undefined;
  Marker?: string | undefined;
  MaxRecords?: number | undefined;
  Filters?: Filter[] | undefined;
}
export type DBCapacityReservationList = DBCapacityReservation[];
export interface DescribeDBCapacityReservationsResponse {
  DBCapacityReservations?: DBCapacityReservation[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeDBClusterAutomatedBackupsMessage {
  DbClusterResourceId?: string | undefined;
  DBClusterIdentifier?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export type DBClusterAutomatedBackupList = DBClusterAutomatedBackup[];
export interface DBClusterAutomatedBackupMessage {
  Marker?: string | undefined;
  DBClusterAutomatedBackups?: DBClusterAutomatedBackup[] | undefined;
}
export interface DescribeDBClusterBacktracksMessage {
  DBClusterIdentifier?: string | undefined;
  BacktrackIdentifier?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export type DBClusterBacktrackList = DBClusterBacktrack[];
export interface DBClusterBacktrackMessage {
  Marker?: string | undefined;
  DBClusterBacktracks?: DBClusterBacktrack[] | undefined;
}
export interface DescribeDBClusterEndpointsMessage {
  DBClusterIdentifier?: string | undefined;
  DBClusterEndpointIdentifier?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export type DBClusterEndpointList = DBClusterEndpoint[];
export interface DBClusterEndpointMessage {
  Marker?: string | undefined;
  DBClusterEndpoints?: DBClusterEndpoint[] | undefined;
}
export type DBClusterGroupMaxRecords = number;
export type DBClusterGroupMarker = string;
export interface DescribeDBClusterGroupAutomatedBackupMembersMessage {
  DBClusterGroupIdentifier?: string | undefined;
  DBClusterGroupResourceId?: string | undefined;
  DBClusterResourceId?: string | undefined;
  RestoreToTime?: Date | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export interface MembershipInterval {
  Start?: Date | undefined;
  End?: Date | undefined;
}
export interface DBClusterGroupAutomatedBackupMember {
  DBClusterIdentifier?: string | undefined;
  DBClusterResourceId?: string | undefined;
  KmsKeyId?: string | undefined;
  StorageEncryptionType?: StorageEncryptionType | undefined;
  EnableIAMDatabaseAuthentication?: boolean | undefined;
  EngineVersion?: string | undefined;
  MembershipInterval?: MembershipInterval | undefined;
}
export type DBClusterGroupAutomatedBackupMemberList = DBClusterGroupAutomatedBackupMember[];
export interface DescribeDBClusterGroupAutomatedBackupMembersResponse {
  DBClusterGroupAutomatedBackupMembers?: DBClusterGroupAutomatedBackupMember[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeDBClusterGroupAutomatedBackupsMessage {
  DBClusterGroupIdentifier?: string | undefined;
  DBClusterGroupResourceId?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export type DBClusterGroupAutomatedBackupList = DBClusterGroupAutomatedBackup[];
export interface DescribeDBClusterGroupAutomatedBackupsResponse {
  DBClusterGroupAutomatedBackups?: DBClusterGroupAutomatedBackup[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeDBClusterGroupsMessage {
  DBClusterGroupIdentifier?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export type DBClusterGroupList = DBClusterGroup[];
export interface DescribeDBClusterGroupsResponse {
  DBClusterGroups?: DBClusterGroup[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeDBClusterGroupSnapshotsMessage {
  DBClusterGroupIdentifier?: string | undefined;
  DBClusterGroupSnapshotIdentifier?: string | undefined;
  SnapshotType?: DBClusterGroupSnapshotType | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
  Filters?: Filter[] | undefined;
}
export type DBClusterGroupSnapshotList = DBClusterGroupSnapshot[];
export interface DescribeDBClusterGroupSnapshotsResponse {
  DBClusterGroupSnapshots?: DBClusterGroupSnapshot[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeDBClusterParameterGroupsMessage {
  DBClusterParameterGroupName?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export type DBClusterParameterGroupList = DBClusterParameterGroup[];
export interface DBClusterParameterGroupsMessage {
  Marker?: string | undefined;
  DBClusterParameterGroups?: DBClusterParameterGroup[] | undefined;
}
export interface DescribeDBClusterParametersMessage {
  DBClusterParameterGroupName?: string | undefined;
  Source?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export type PotentiallySensitiveParameterValue = string;
export type ApplyMethod = "immediate" | "pending-reboot" | (string & {});
export interface Parameter {
  ParameterName?: string | undefined;
  ParameterValue?: string | undefined;
  Description?: string | undefined;
  Source?: string | undefined;
  ApplyType?: string | undefined;
  DataType?: string | undefined;
  AllowedValues?: string | undefined;
  IsModifiable?: boolean | undefined;
  MinimumEngineVersion?: string | undefined;
  ApplyMethod?: ApplyMethod | undefined;
  SupportedEngineModes?: string[] | undefined;
}
export type ParametersList = Parameter[];
export interface DBClusterParameterGroupDetails {
  Parameters?: Parameter[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeDBClustersMessage {
  DBClusterIdentifier?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
  IncludeShared?: boolean | undefined;
}
export type DBClusterList = DBCluster[];
export interface DBClusterMessage {
  Marker?: string | undefined;
  DBClusters?: DBCluster[] | undefined;
}
export interface DescribeDBClusterSnapshotAttributesMessage {
  DBClusterSnapshotIdentifier?: string | undefined;
}
export type AttributeValueList = string[];
export interface DBClusterSnapshotAttribute {
  AttributeName?: string | undefined;
  AttributeValues?: string[] | undefined;
}
export type DBClusterSnapshotAttributeList = DBClusterSnapshotAttribute[];
export interface DBClusterSnapshotAttributesResult {
  DBClusterSnapshotIdentifier?: string | undefined;
  DBClusterSnapshotAttributes?: DBClusterSnapshotAttribute[] | undefined;
}
export interface DescribeDBClusterSnapshotAttributesResult {
  DBClusterSnapshotAttributesResult?: DBClusterSnapshotAttributesResult | undefined;
}
export interface DescribeDBClusterSnapshotDataGroupsMessage {
  DBClusterSnapshotIdentifier?: string | undefined;
  DataGroupIdentifier?: string | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export interface DBClusterSnapshotDataGroup {
  DBClusterSnapshotIdentifier?: string | undefined;
  DBClusterIdentifier?: string | undefined;
  DataGroupName?: string | undefined;
  DataGroupIdentifier?: string | undefined;
  DBClusterSnapshotCreateTime?: Date | undefined;
  KmsKeyId?: string | undefined;
  AdditionalEncryptionContext?: { [key: string]: string | undefined } | undefined;
  StorageEncryptionType?: StorageEncryptionType | undefined;
}
export type DBClusterSnapshotDataGroupsList = DBClusterSnapshotDataGroup[];
export interface DescribeDBClusterSnapshotDataGroupsResponse {
  DBClusterSnapshotDataGroups?: DBClusterSnapshotDataGroup[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeDBClusterSnapshotsMessage {
  DBClusterIdentifier?: string | undefined;
  DBClusterSnapshotIdentifier?: string | undefined;
  SnapshotType?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
  IncludeShared?: boolean | undefined;
  IncludePublic?: boolean | undefined;
  DbClusterResourceId?: string | undefined;
}
export type DBClusterSnapshotList = DBClusterSnapshot[];
export interface DBClusterSnapshotMessage {
  Marker?: string | undefined;
  DBClusterSnapshots?: DBClusterSnapshot[] | undefined;
}
export interface DescribeDBEngineVersionsMessage {
  Engine?: string | undefined;
  EngineVersion?: string | undefined;
  DBParameterGroupFamily?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
  DefaultOnly?: boolean | undefined;
  ListSupportedCharacterSets?: boolean | undefined;
  ListSupportedTimezones?: boolean | undefined;
  IncludeAll?: boolean | undefined;
}
export type DBEngineVersionList = DBEngineVersion[];
export interface DBEngineVersionMessage {
  Marker?: string | undefined;
  DBEngineVersions?: DBEngineVersion[] | undefined;
}
export interface DescribeDBInstanceAutomatedBackupsMessage {
  DbiResourceId?: string | undefined;
  DBInstanceIdentifier?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
  DBInstanceAutomatedBackupsArn?: string | undefined;
}
export type DBInstanceAutomatedBackupList = DBInstanceAutomatedBackup[];
export interface DBInstanceAutomatedBackupMessage {
  Marker?: string | undefined;
  DBInstanceAutomatedBackups?:
    | (DBInstanceAutomatedBackup & {
        AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
      })[]
    | undefined;
}
export interface DescribeDBInstancesMessage {
  DBInstanceIdentifier?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export type DBInstanceList = DBInstance[];
export interface DBInstanceMessage {
  Marker?: string | undefined;
  DBInstances?:
    | (DBInstance & {
        PendingModifiedValues: PendingModifiedValues & {
          AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
        };
      })[]
    | undefined;
}
export interface DescribeDBLogFilesMessage {
  DBInstanceIdentifier?: string | undefined;
  FilenameContains?: string | undefined;
  FileLastWritten?: number | undefined;
  FileSize?: number | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export interface DescribeDBLogFilesDetails {
  LogFileName?: string | undefined;
  LastWritten?: number | undefined;
  Size?: number | undefined;
}
export type DescribeDBLogFilesList = DescribeDBLogFilesDetails[];
export interface DescribeDBLogFilesResponse {
  DescribeDBLogFiles?: DescribeDBLogFilesDetails[] | undefined;
  Marker?: string | undefined;
}
export type Engine = string;
export type MajorEngineVersion = string;
export interface DescribeDBMajorEngineVersionsRequest {
  Engine?: string | undefined;
  MajorEngineVersion?: string | undefined;
  Marker?: string | undefined;
  MaxRecords?: number | undefined;
}
export type LifecycleSupportName =
  | "open-source-rds-standard-support"
  | "open-source-rds-extended-support"
  | (string & {});
export interface SupportedEngineLifecycle {
  LifecycleSupportName?: LifecycleSupportName | undefined;
  LifecycleSupportStartDate?: Date | undefined;
  LifecycleSupportEndDate?: Date | undefined;
}
export type SupportedEngineLifecycleList = SupportedEngineLifecycle[];
export interface DBMajorEngineVersion {
  Engine?: string | undefined;
  MajorEngineVersion?: string | undefined;
  SupportedEngineLifecycles?: SupportedEngineLifecycle[] | undefined;
}
export type DBMajorEngineVersionsList = DBMajorEngineVersion[];
export interface DescribeDBMajorEngineVersionsResponse {
  DBMajorEngineVersions?:
    | (DBMajorEngineVersion & {
        SupportedEngineLifecycles: (SupportedEngineLifecycle & {
          LifecycleSupportName: LifecycleSupportName;
          LifecycleSupportStartDate: Date;
          LifecycleSupportEndDate: Date;
        })[];
      })[]
    | undefined;
  Marker?: string | undefined;
}
export interface DescribeDBParameterGroupsMessage {
  DBParameterGroupName?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export type DBParameterGroupList = DBParameterGroup[];
export interface DBParameterGroupsMessage {
  Marker?: string | undefined;
  DBParameterGroups?: DBParameterGroup[] | undefined;
}
export interface DescribeDBParametersMessage {
  DBParameterGroupName?: string | undefined;
  Source?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export interface DBParameterGroupDetails {
  Parameters?: Parameter[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeDBProxiesRequest {
  DBProxyName?: string | undefined;
  Filters?: Filter[] | undefined;
  Marker?: string | undefined;
  MaxRecords?: number | undefined;
}
export type DBProxyList = DBProxy[];
export interface DescribeDBProxiesResponse {
  DBProxies?: DBProxy[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeDBProxyEndpointsRequest {
  DBProxyName?: string | undefined;
  DBProxyEndpointName?: string | undefined;
  Filters?: Filter[] | undefined;
  Marker?: string | undefined;
  MaxRecords?: number | undefined;
}
export type DBProxyEndpointList = DBProxyEndpoint[];
export interface DescribeDBProxyEndpointsResponse {
  DBProxyEndpoints?: DBProxyEndpoint[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeDBProxyTargetGroupsRequest {
  DBProxyName?: string | undefined;
  TargetGroupName?: string | undefined;
  Filters?: Filter[] | undefined;
  Marker?: string | undefined;
  MaxRecords?: number | undefined;
}
export type OperatorSensitiveString = string | redacted.Redacted<string>;
export interface ConnectionPoolConfigurationInfo {
  MaxConnectionsPercent?: number | undefined;
  MaxIdleConnectionsPercent?: number | undefined;
  ConnectionBorrowTimeout?: number | undefined;
  SessionPinningFilters?: string[] | undefined;
  InitQuery?: string | redacted.Redacted<string> | undefined;
}
export interface DBProxyTargetGroup {
  DBProxyName?: string | undefined;
  TargetGroupName?: string | undefined;
  TargetGroupArn?: string | undefined;
  IsDefault?: boolean | undefined;
  Status?: string | undefined;
  ConnectionPoolConfig?: ConnectionPoolConfigurationInfo | undefined;
  CreatedDate?: Date | undefined;
  UpdatedDate?: Date | undefined;
}
export type TargetGroupList = DBProxyTargetGroup[];
export interface DescribeDBProxyTargetGroupsResponse {
  TargetGroups?: DBProxyTargetGroup[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeDBProxyTargetsRequest {
  DBProxyName?: string | undefined;
  TargetGroupName?: string | undefined;
  Filters?: Filter[] | undefined;
  Marker?: string | undefined;
  MaxRecords?: number | undefined;
}
export type TargetType =
  | "RDS_INSTANCE"
  | "RDS_SERVERLESS_ENDPOINT"
  | "TRACKED_CLUSTER"
  | (string & {});
export type TargetRole = "READ_WRITE" | "READ_ONLY" | "UNKNOWN" | (string & {});
export type TargetState = "REGISTERING" | "AVAILABLE" | "UNAVAILABLE" | "UNUSED" | (string & {});
export type TargetHealthReason =
  | "UNREACHABLE"
  | "CONNECTION_FAILED"
  | "AUTH_FAILURE"
  | "PENDING_PROXY_CAPACITY"
  | "INVALID_REPLICATION_STATE"
  | "PROMOTED"
  | (string & {});
export interface TargetHealth {
  State?: TargetState | undefined;
  Reason?: TargetHealthReason | undefined;
  Description?: string | undefined;
}
export interface DBProxyTarget {
  TargetArn?: string | undefined;
  Endpoint?: string | undefined;
  TrackedClusterId?: string | undefined;
  RdsResourceId?: string | undefined;
  Port?: number | undefined;
  Type?: TargetType | undefined;
  Role?: TargetRole | undefined;
  TargetHealth?: TargetHealth | undefined;
}
export type TargetList = DBProxyTarget[];
export interface DescribeDBProxyTargetsResponse {
  Targets?: DBProxyTarget[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeDBRecommendationsMessage {
  LastUpdatedAfter?: Date | undefined;
  LastUpdatedBefore?: Date | undefined;
  Locale?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export interface RecommendedActionParameter {
  Key?: string | undefined;
  Value?: string | undefined;
}
export type RecommendedActionParameterList = RecommendedActionParameter[];
export interface ScalarReferenceDetails {
  Value?: number | undefined;
}
export interface ReferenceDetails {
  ScalarReferenceDetails?: ScalarReferenceDetails | undefined;
}
export interface MetricReference {
  Name?: string | undefined;
  ReferenceDetails?: ReferenceDetails | undefined;
}
export type MetricReferenceList = MetricReference[];
export interface PerformanceInsightsMetricDimensionGroup {
  Dimensions?: string[] | undefined;
  Group?: string | undefined;
  Limit?: number | undefined;
}
export interface PerformanceInsightsMetricQuery {
  GroupBy?: PerformanceInsightsMetricDimensionGroup | undefined;
  Metric?: string | undefined;
}
export interface MetricQuery {
  PerformanceInsightsMetricQuery?: PerformanceInsightsMetricQuery | undefined;
}
export interface Metric {
  Name?: string | undefined;
  References?: MetricReference[] | undefined;
  StatisticsDetails?: string | undefined;
  MetricQuery?: MetricQuery | undefined;
}
export type MetricList = Metric[];
export interface PerformanceIssueDetails {
  StartTime?: Date | undefined;
  EndTime?: Date | undefined;
  Metrics?: Metric[] | undefined;
  Analysis?: string | undefined;
}
export interface IssueDetails {
  PerformanceIssueDetails?: PerformanceIssueDetails | undefined;
}
export interface ContextAttribute {
  Key?: string | undefined;
  Value?: string | undefined;
}
export type ContextAttributeList = ContextAttribute[];
export interface RecommendedAction {
  ActionId?: string | undefined;
  Title?: string | undefined;
  Description?: string | undefined;
  Operation?: string | undefined;
  Parameters?: RecommendedActionParameter[] | undefined;
  ApplyModes?: string[] | undefined;
  Status?: string | undefined;
  IssueDetails?: IssueDetails | undefined;
  ContextAttributes?: ContextAttribute[] | undefined;
}
export type RecommendedActionList = RecommendedAction[];
export interface DocLink {
  Text?: string | undefined;
  Url?: string | undefined;
}
export type DocLinkList = DocLink[];
export interface DBRecommendation {
  RecommendationId?: string | undefined;
  TypeId?: string | undefined;
  Severity?: string | undefined;
  ResourceArn?: string | undefined;
  Status?: string | undefined;
  CreatedTime?: Date | undefined;
  UpdatedTime?: Date | undefined;
  Detection?: string | undefined;
  Recommendation?: string | undefined;
  Description?: string | undefined;
  Reason?: string | undefined;
  RecommendedActions?: RecommendedAction[] | undefined;
  Category?: string | undefined;
  Source?: string | undefined;
  TypeDetection?: string | undefined;
  TypeRecommendation?: string | undefined;
  Impact?: string | undefined;
  AdditionalInfo?: string | undefined;
  Links?: DocLink[] | undefined;
  IssueDetails?: IssueDetails | undefined;
}
export type DBRecommendationList = DBRecommendation[];
export interface DBRecommendationsMessage {
  DBRecommendations?: DBRecommendation[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeDBSecurityGroupsMessage {
  DBSecurityGroupName?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export type DBSecurityGroups = DBSecurityGroup[];
export interface DBSecurityGroupMessage {
  Marker?: string | undefined;
  DBSecurityGroups?: DBSecurityGroup[] | undefined;
}
export interface DescribeDBShardGroupsMessage {
  DBShardGroupIdentifier?: string | undefined;
  Filters?: Filter[] | undefined;
  Marker?: string | undefined;
  MaxRecords?: number | undefined;
}
export type DBShardGroupsList = DBShardGroup[];
export interface DescribeDBShardGroupsResponse {
  DBShardGroups?: DBShardGroup[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeDBSnapshotAttributesMessage {
  DBSnapshotIdentifier?: string | undefined;
}
export interface DBSnapshotAttribute {
  AttributeName?: string | undefined;
  AttributeValues?: string[] | undefined;
}
export type DBSnapshotAttributeList = DBSnapshotAttribute[];
export interface DBSnapshotAttributesResult {
  DBSnapshotIdentifier?: string | undefined;
  DBSnapshotAttributes?: DBSnapshotAttribute[] | undefined;
}
export interface DescribeDBSnapshotAttributesResult {
  DBSnapshotAttributesResult?: DBSnapshotAttributesResult | undefined;
}
export interface DescribeDBSnapshotsMessage {
  DBInstanceIdentifier?: string | undefined;
  DBSnapshotIdentifier?: string | undefined;
  SnapshotType?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
  IncludeShared?: boolean | undefined;
  IncludePublic?: boolean | undefined;
  DbiResourceId?: string | undefined;
}
export type DBSnapshotList = DBSnapshot[];
export interface DBSnapshotMessage {
  Marker?: string | undefined;
  DBSnapshots?:
    | (DBSnapshot & {
        AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
      })[]
    | undefined;
}
export interface DescribeDBSnapshotTenantDatabasesMessage {
  DBInstanceIdentifier?: string | undefined;
  DBSnapshotIdentifier?: string | undefined;
  SnapshotType?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
  DbiResourceId?: string | undefined;
}
export interface DBSnapshotTenantDatabase {
  DBSnapshotIdentifier?: string | undefined;
  DBInstanceIdentifier?: string | undefined;
  DbiResourceId?: string | undefined;
  EngineName?: string | undefined;
  SnapshotType?: string | undefined;
  TenantDatabaseCreateTime?: Date | undefined;
  TenantDBName?: string | undefined;
  MasterUsername?: string | undefined;
  TenantDatabaseResourceId?: string | undefined;
  CharacterSetName?: string | undefined;
  DBSnapshotTenantDatabaseARN?: string | undefined;
  NcharCharacterSetName?: string | undefined;
  TagList?: Tag[] | undefined;
}
export type DBSnapshotTenantDatabasesList = DBSnapshotTenantDatabase[];
export interface DBSnapshotTenantDatabasesMessage {
  Marker?: string | undefined;
  DBSnapshotTenantDatabases?: DBSnapshotTenantDatabase[] | undefined;
}
export interface DescribeDBSubnetGroupsMessage {
  DBSubnetGroupName?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export type DBSubnetGroups = DBSubnetGroup[];
export interface DBSubnetGroupMessage {
  Marker?: string | undefined;
  DBSubnetGroups?: DBSubnetGroup[] | undefined;
}
export interface DescribeEngineDefaultClusterParametersMessage {
  DBParameterGroupFamily?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export interface EngineDefaults {
  DBParameterGroupFamily?: string | undefined;
  Marker?: string | undefined;
  Parameters?: Parameter[] | undefined;
}
export interface DescribeEngineDefaultClusterParametersResult {
  EngineDefaults?: EngineDefaults | undefined;
}
export interface DescribeEngineDefaultParametersMessage {
  DBParameterGroupFamily?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export interface DescribeEngineDefaultParametersResult {
  EngineDefaults?: EngineDefaults | undefined;
}
export interface DescribeEventCategoriesMessage {
  SourceType?: string | undefined;
  Filters?: Filter[] | undefined;
}
export interface EventCategoriesMap {
  SourceType?: string | undefined;
  EventCategories?: string[] | undefined;
}
export type EventCategoriesMapList = EventCategoriesMap[];
export interface EventCategoriesMessage {
  EventCategoriesMapList?: EventCategoriesMap[] | undefined;
}
export type SourceType =
  | "db-instance"
  | "db-parameter-group"
  | "db-security-group"
  | "db-snapshot"
  | "db-cluster"
  | "db-cluster-snapshot"
  | "custom-engine-version"
  | "db-proxy"
  | "blue-green-deployment"
  | "db-shard-group"
  | "zero-etl"
  | "db-cluster-group"
  | "integration-s3tables"
  | "db-cluster-group-snapshot"
  | "data-group"
  | (string & {});
export interface DescribeEventsMessage {
  SourceIdentifier?: string | undefined;
  SourceType?: SourceType | undefined;
  StartTime?: Date | undefined;
  EndTime?: Date | undefined;
  Duration?: number | undefined;
  EventCategories?: string[] | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export interface Event {
  SourceIdentifier?: string | undefined;
  SourceType?: SourceType | undefined;
  Message?: string | undefined;
  EventCategories?: string[] | undefined;
  Date?: Date | undefined;
  SourceArn?: string | undefined;
}
export type EventList = Event[];
export interface EventsMessage {
  Marker?: string | undefined;
  Events?: Event[] | undefined;
}
export interface DescribeEventSubscriptionsMessage {
  SubscriptionName?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export type EventSubscriptionsList = EventSubscription[];
export interface EventSubscriptionsMessage {
  Marker?: string | undefined;
  EventSubscriptionsList?: EventSubscription[] | undefined;
}
export interface DescribeExportTasksMessage {
  ExportTaskIdentifier?: string | undefined;
  SourceArn?: string | undefined;
  Filters?: Filter[] | undefined;
  Marker?: string | undefined;
  MaxRecords?: number | undefined;
  SourceType?: ExportSourceType | undefined;
}
export type ExportTasksList = ExportTask[];
export interface ExportTasksMessage {
  Marker?: string | undefined;
  ExportTasks?: ExportTask[] | undefined;
}
export interface DescribeGlobalClustersMessage {
  GlobalClusterIdentifier?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export type GlobalClusterList = GlobalCluster[];
export interface GlobalClustersMessage {
  Marker?: string | undefined;
  GlobalClusters?: GlobalCluster[] | undefined;
}
export interface DescribeIntegrationsMessage {
  IntegrationIdentifier?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export type IntegrationList = Integration[];
export interface DescribeIntegrationsResponse {
  Marker?: string | undefined;
  Integrations?:
    | (Integration & { Errors: (IntegrationError & { ErrorCode: string })[] })[]
    | undefined;
}
export interface DescribeOptionGroupOptionsMessage {
  EngineName?: string | undefined;
  MajorEngineVersion?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export type OptionsDependedOn = string[];
export type OptionsConflictsWith = string[];
export interface MinimumEngineVersionPerAllowedValue {
  AllowedValue?: string | undefined;
  MinimumEngineVersion?: string | undefined;
}
export type MinimumEngineVersionPerAllowedValueList = MinimumEngineVersionPerAllowedValue[];
export interface OptionGroupOptionSetting {
  SettingName?: string | undefined;
  SettingDescription?: string | undefined;
  DefaultValue?: string | undefined;
  ApplyType?: string | undefined;
  AllowedValues?: string | undefined;
  IsModifiable?: boolean | undefined;
  IsRequired?: boolean | undefined;
  MinimumEngineVersionPerAllowedValue?: MinimumEngineVersionPerAllowedValue[] | undefined;
}
export type OptionGroupOptionSettingsList = OptionGroupOptionSetting[];
export interface OptionVersion {
  Version?: string | undefined;
  IsDefault?: boolean | undefined;
}
export type OptionGroupOptionVersionsList = OptionVersion[];
export interface OptionGroupOption {
  Name?: string | undefined;
  Description?: string | undefined;
  EngineName?: string | undefined;
  MajorEngineVersion?: string | undefined;
  MinimumRequiredMinorEngineVersion?: string | undefined;
  PortRequired?: boolean | undefined;
  DefaultPort?: number | undefined;
  OptionsDependedOn?: string[] | undefined;
  OptionsConflictsWith?: string[] | undefined;
  Persistent?: boolean | undefined;
  Permanent?: boolean | undefined;
  RequiresAutoMinorEngineVersionUpgrade?: boolean | undefined;
  VpcOnly?: boolean | undefined;
  SupportsOptionVersionDowngrade?: boolean | undefined;
  OptionGroupOptionSettings?: OptionGroupOptionSetting[] | undefined;
  OptionGroupOptionVersions?: OptionVersion[] | undefined;
  CopyableCrossAccount?: boolean | undefined;
  CopyableCrossRegion?: boolean | undefined;
}
export type OptionGroupOptionsList = OptionGroupOption[];
export interface OptionGroupOptionsMessage {
  OptionGroupOptions?: OptionGroupOption[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeOptionGroupsMessage {
  OptionGroupName?: string | undefined;
  Filters?: Filter[] | undefined;
  Marker?: string | undefined;
  MaxRecords?: number | undefined;
  EngineName?: string | undefined;
  MajorEngineVersion?: string | undefined;
}
export type OptionGroupsList = OptionGroup[];
export interface OptionGroups {
  OptionGroupsList?: OptionGroup[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeOrderableDBInstanceOptionsMessage {
  Engine?: string | undefined;
  EngineVersion?: string | undefined;
  DBInstanceClass?: string | undefined;
  LicenseModel?: string | undefined;
  AvailabilityZoneGroup?: string | undefined;
  Vpc?: boolean | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export type AvailabilityZoneList = AvailabilityZone[];
export interface AvailableProcessorFeature {
  Name?: string | undefined;
  DefaultValue?: string | undefined;
  AllowedValues?: string | undefined;
}
export type AvailableProcessorFeatureList = AvailableProcessorFeature[];
export type ActivityStreamModeList = string[];
export interface AvailableAdditionalStorageVolumesOption {
  SupportsStorageAutoscaling?: boolean | undefined;
  SupportsStorageThroughput?: boolean | undefined;
  SupportsIops?: boolean | undefined;
  StorageType?: string | undefined;
  MinStorageSize?: number | undefined;
  MaxStorageSize?: number | undefined;
  MinIops?: number | undefined;
  MaxIops?: number | undefined;
  MinIopsPerGib?: number | undefined;
  MaxIopsPerGib?: number | undefined;
  MinStorageThroughput?: number | undefined;
  MaxStorageThroughput?: number | undefined;
}
export type AvailableAdditionalStorageVolumesOptionList = AvailableAdditionalStorageVolumesOption[];
export interface OrderableDBInstanceOption {
  Engine?: string | undefined;
  EngineVersion?: string | undefined;
  DBInstanceClass?: string | undefined;
  LicenseModel?: string | undefined;
  AvailabilityZoneGroup?: string | undefined;
  AvailabilityZones?: AvailabilityZone[] | undefined;
  MultiAZCapable?: boolean | undefined;
  ReadReplicaCapable?: boolean | undefined;
  Vpc?: boolean | undefined;
  SupportsStorageEncryption?: boolean | undefined;
  StorageType?: string | undefined;
  SupportsIops?: boolean | undefined;
  SupportsStorageThroughput?: boolean | undefined;
  SupportsEnhancedMonitoring?: boolean | undefined;
  SupportsIAMDatabaseAuthentication?: boolean | undefined;
  SupportsPerformanceInsights?: boolean | undefined;
  MinStorageSize?: number | undefined;
  MaxStorageSize?: number | undefined;
  MinIopsPerDbInstance?: number | undefined;
  MaxIopsPerDbInstance?: number | undefined;
  MinIopsPerGib?: number | undefined;
  MaxIopsPerGib?: number | undefined;
  MinStorageThroughputPerDbInstance?: number | undefined;
  MaxStorageThroughputPerDbInstance?: number | undefined;
  MinStorageThroughputPerIops?: number | undefined;
  MaxStorageThroughputPerIops?: number | undefined;
  AvailableProcessorFeatures?: AvailableProcessorFeature[] | undefined;
  SupportedEngineModes?: string[] | undefined;
  SupportsStorageAutoscaling?: boolean | undefined;
  SupportsKerberosAuthentication?: boolean | undefined;
  OutpostCapable?: boolean | undefined;
  SupportedActivityStreamModes?: string[] | undefined;
  SupportsGlobalDatabases?: boolean | undefined;
  SupportedNetworkTypes?: string[] | undefined;
  SupportsClusters?: boolean | undefined;
  SupportsDedicatedLogVolume?: boolean | undefined;
  SupportsAdditionalStorageVolumes?: boolean | undefined;
  SupportsHttpEndpoint?: boolean | undefined;
  AvailableAdditionalStorageVolumesOptions?: AvailableAdditionalStorageVolumesOption[] | undefined;
  SupportsDBClusterGroup?: boolean | undefined;
}
export type OrderableDBInstanceOptionsList = OrderableDBInstanceOption[];
export interface OrderableDBInstanceOptionsMessage {
  OrderableDBInstanceOptions?: OrderableDBInstanceOption[] | undefined;
  Marker?: string | undefined;
}
export interface DescribePendingMaintenanceActionsMessage {
  ResourceIdentifier?: string | undefined;
  Filters?: Filter[] | undefined;
  Marker?: string | undefined;
  MaxRecords?: number | undefined;
}
export type PendingMaintenanceActions = ResourcePendingMaintenanceActions[];
export interface PendingMaintenanceActionsMessage {
  PendingMaintenanceActions?: ResourcePendingMaintenanceActions[] | undefined;
  Marker?: string | undefined;
}
export interface DescribeReservedDBInstancesMessage {
  ReservedDBInstanceId?: string | undefined;
  ReservedDBInstancesOfferingId?: string | undefined;
  DBInstanceClass?: string | undefined;
  Duration?: string | undefined;
  ProductDescription?: string | undefined;
  OfferingType?: string | undefined;
  MultiAZ?: boolean | undefined;
  LeaseId?: string | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export interface RecurringCharge {
  RecurringChargeAmount?: number | undefined;
  RecurringChargeFrequency?: string | undefined;
}
export type RecurringChargeList = RecurringCharge[];
export interface ReservedDBInstance {
  ReservedDBInstanceId?: string | undefined;
  ReservedDBInstancesOfferingId?: string | undefined;
  DBInstanceClass?: string | undefined;
  StartTime?: Date | undefined;
  Duration?: number | undefined;
  FixedPrice?: number | undefined;
  UsagePrice?: number | undefined;
  CurrencyCode?: string | undefined;
  DBInstanceCount?: number | undefined;
  ProductDescription?: string | undefined;
  OfferingType?: string | undefined;
  MultiAZ?: boolean | undefined;
  State?: string | undefined;
  RecurringCharges?: RecurringCharge[] | undefined;
  ReservedDBInstanceArn?: string | undefined;
  LeaseId?: string | undefined;
}
export type ReservedDBInstanceList = ReservedDBInstance[];
export interface ReservedDBInstanceMessage {
  Marker?: string | undefined;
  ReservedDBInstances?: ReservedDBInstance[] | undefined;
}
export interface DescribeReservedDBInstancesOfferingsMessage {
  ReservedDBInstancesOfferingId?: string | undefined;
  DBInstanceClass?: string | undefined;
  Duration?: string | undefined;
  ProductDescription?: string | undefined;
  OfferingType?: string | undefined;
  MultiAZ?: boolean | undefined;
  Filters?: Filter[] | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export interface ReservedDBInstancesOffering {
  ReservedDBInstancesOfferingId?: string | undefined;
  DBInstanceClass?: string | undefined;
  Duration?: number | undefined;
  FixedPrice?: number | undefined;
  UsagePrice?: number | undefined;
  CurrencyCode?: string | undefined;
  ProductDescription?: string | undefined;
  OfferingType?: string | undefined;
  MultiAZ?: boolean | undefined;
  RecurringCharges?: RecurringCharge[] | undefined;
}
export type ReservedDBInstancesOfferingList = ReservedDBInstancesOffering[];
export interface ReservedDBInstancesOfferingMessage {
  Marker?: string | undefined;
  ReservedDBInstancesOfferings?: ReservedDBInstancesOffering[] | undefined;
}
export interface DescribeServerlessV2PlatformVersionsMessage {
  ServerlessV2PlatformVersion?: string | undefined;
  Engine?: string | undefined;
  Filters?: Filter[] | undefined;
  DefaultOnly?: boolean | undefined;
  IncludeAll?: boolean | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
}
export interface ServerlessV2PlatformVersionInfo {
  ServerlessV2PlatformVersion?: string | undefined;
  ServerlessV2PlatformVersionDescription?: string | undefined;
  Engine?: string | undefined;
  ServerlessV2FeaturesSupport?: ServerlessV2FeaturesSupport | undefined;
  Status?: string | undefined;
  IsDefault?: boolean | undefined;
}
export type ServerlessV2PlatformVersionList = ServerlessV2PlatformVersionInfo[];
export interface ServerlessV2PlatformVersionsMessage {
  Marker?: string | undefined;
  ServerlessV2PlatformVersions?: ServerlessV2PlatformVersionInfo[] | undefined;
}
export interface DescribeSourceRegionsMessage {
  RegionName?: string | undefined;
  MaxRecords?: number | undefined;
  Marker?: string | undefined;
  Filters?: Filter[] | undefined;
}
export interface SourceRegion {
  RegionName?: string | undefined;
  Endpoint?: string | undefined;
  Status?: string | undefined;
  SupportsDBInstanceAutomatedBackupsReplication?: boolean | undefined;
}
export type SourceRegionList = SourceRegion[];
export interface SourceRegionMessage {
  Marker?: string | undefined;
  SourceRegions?: SourceRegion[] | undefined;
}
export interface DescribeTenantDatabasesMessage {
  DBInstanceIdentifier?: string | undefined;
  TenantDBName?: string | undefined;
  Filters?: Filter[] | undefined;
  Marker?: string | undefined;
  MaxRecords?: number | undefined;
}
export type TenantDatabasesList = TenantDatabase[];
export interface TenantDatabasesMessage {
  Marker?: string | undefined;
  TenantDatabases?: TenantDatabase[] | undefined;
}
export interface DescribeValidDBInstanceModificationsMessage {
  DBInstanceIdentifier?: string | undefined;
}
export interface Range {
  From?: number | undefined;
  To?: number | undefined;
  Step?: number | undefined;
}
export type RangeList = Range[];
export interface DoubleRange {
  From?: number | undefined;
  To?: number | undefined;
}
export type DoubleRangeList = DoubleRange[];
export interface ValidStorageOptions {
  StorageType?: string | undefined;
  StorageSize?: Range[] | undefined;
  ProvisionedIops?: Range[] | undefined;
  IopsToStorageRatio?: DoubleRange[] | undefined;
  ProvisionedStorageThroughput?: Range[] | undefined;
  StorageThroughputToIopsRatio?: DoubleRange[] | undefined;
  SupportsStorageAutoscaling?: boolean | undefined;
}
export type ValidStorageOptionsList = ValidStorageOptions[];
export interface ValidVolumeOptions {
  VolumeName?: string | undefined;
  Storage?: ValidStorageOptions[] | undefined;
}
export type ValidVolumeOptionsList = ValidVolumeOptions[];
export interface ValidAdditionalStorageOptions {
  SupportsAdditionalStorageVolumes?: boolean | undefined;
  Volumes?: ValidVolumeOptions[] | undefined;
}
export interface ValidDBInstanceModificationsMessage {
  Storage?: ValidStorageOptions[] | undefined;
  ValidProcessorFeatures?: AvailableProcessorFeature[] | undefined;
  SupportsDedicatedLogVolume?: boolean | undefined;
  AdditionalStorage?: ValidAdditionalStorageOptions | undefined;
}
export interface DescribeValidDBInstanceModificationsResult {
  ValidDBInstanceModificationsMessage?: ValidDBInstanceModificationsMessage | undefined;
}
export interface DisableHttpEndpointRequest {
  ResourceArn?: string | undefined;
}
export interface DisableHttpEndpointResponse {
  ResourceArn?: string | undefined;
  HttpEndpointEnabled?: boolean | undefined;
}
export interface DownloadDBLogFilePortionMessage {
  DBInstanceIdentifier?: string | undefined;
  LogFileName?: string | undefined;
  Marker?: string | undefined;
  NumberOfLines?: number | undefined;
}
export interface DownloadDBLogFilePortionDetails {
  LogFileData?: string | redacted.Redacted<string> | undefined;
  Marker?: string | undefined;
  AdditionalDataPending?: boolean | undefined;
}
export interface EnableHttpEndpointRequest {
  ResourceArn?: string | undefined;
}
export interface EnableHttpEndpointResponse {
  ResourceArn?: string | undefined;
  HttpEndpointEnabled?: boolean | undefined;
}
export interface FailoverDBClusterMessage {
  DBClusterIdentifier?: string | undefined;
  TargetDBInstanceIdentifier?: string | undefined;
}
export interface FailoverDBClusterResult {
  DBCluster?: DBCluster | undefined;
}
export interface FailoverGlobalClusterMessage {
  GlobalClusterIdentifier?: string | undefined;
  TargetDbClusterIdentifier?: string | undefined;
  AllowDataLoss?: boolean | undefined;
  Switchover?: boolean | undefined;
}
export interface FailoverGlobalClusterResult {
  GlobalCluster?: GlobalCluster | undefined;
}
export interface ListTagsForResourceMessage {
  ResourceName?: string | undefined;
  Filters?: Filter[] | undefined;
}
export interface TagListMessage {
  TagList?: Tag[] | undefined;
}
export type AuditPolicyState = "locked" | "unlocked" | (string & {});
export interface ModifyActivityStreamRequest {
  ResourceArn?: string | undefined;
  AuditPolicyState?: AuditPolicyState | undefined;
}
export interface ModifyActivityStreamResponse {
  KmsKeyId?: string | undefined;
  KinesisStreamName?: string | undefined;
  Status?: ActivityStreamStatus | undefined;
  Mode?: ActivityStreamMode | undefined;
  EngineNativeAuditFieldsIncluded?: boolean | undefined;
  PolicyStatus?: ActivityStreamPolicyStatus | undefined;
}
export interface ModifyCertificatesMessage {
  CertificateIdentifier?: string | undefined;
  RemoveCustomerOverride?: boolean | undefined;
}
export interface ModifyCertificatesResult {
  Certificate?: Certificate | undefined;
}
export interface ModifyCurrentDBClusterCapacityMessage {
  DBClusterIdentifier?: string | undefined;
  Capacity?: number | undefined;
  SecondsBeforeTimeout?: number | undefined;
  TimeoutAction?: string | undefined;
}
export interface DBClusterCapacityInfo {
  DBClusterIdentifier?: string | undefined;
  PendingCapacity?: number | undefined;
  CurrentCapacity?: number | undefined;
  SecondsBeforeTimeout?: number | undefined;
  TimeoutAction?: string | undefined;
}
export type CustomEngineVersionStatus =
  | "available"
  | "inactive"
  | "inactive-except-restore"
  | (string & {});
export interface ModifyCustomDBEngineVersionMessage {
  Engine?: string | undefined;
  EngineVersion?: string | undefined;
  Description?: string | undefined;
  Status?: CustomEngineVersionStatus | undefined;
}
export interface ModifyDataGroupMessage {
  DataGroupIdentifier?: string | undefined;
  EnableEndpoint?: boolean | undefined;
  DataGroupEndpointName?: string | undefined;
}
export interface ModifyDataGroupResult {
  DataGroup?: DataGroup | undefined;
}
export type EndDateType = "unlimited" | "limited" | (string & {});
export interface ModifyDBCapacityReservationRequest {
  DBCapacityReservationIdentifier?: string | undefined;
  CapacityPerAvailabilityZone?: number | undefined;
  EndDateType?: EndDateType | undefined;
  EndDate?: Date | undefined;
}
export interface ModifyDBCapacityReservationResponse {
  DBCapacityReservation?: DBCapacityReservation | undefined;
}
export interface CloudwatchLogsExportConfiguration {
  EnableLogTypes?: string[] | undefined;
  DisableLogTypes?: string[] | undefined;
}
export type AwsBackupRecoveryPointArn = string;
export interface ModifyDBClusterMessage {
  DBClusterIdentifier?: string | undefined;
  NewDBClusterIdentifier?: string | undefined;
  ApplyImmediately?: boolean | undefined;
  BackupRetentionPeriod?: number | undefined;
  DBClusterParameterGroupName?: string | undefined;
  VpcSecurityGroupIds?: string[] | undefined;
  Port?: number | undefined;
  MasterUserPassword?: string | redacted.Redacted<string> | undefined;
  OptionGroupName?: string | undefined;
  PreferredBackupWindow?: string | undefined;
  PreferredMaintenanceWindow?: string | undefined;
  EnableIAMDatabaseAuthentication?: boolean | undefined;
  BacktrackWindow?: number | undefined;
  CloudwatchLogsExportConfiguration?: CloudwatchLogsExportConfiguration | undefined;
  EngineVersion?: string | undefined;
  AllowMajorVersionUpgrade?: boolean | undefined;
  DBInstanceParameterGroupName?: string | undefined;
  Domain?: string | undefined;
  DomainIAMRoleName?: string | undefined;
  ScalingConfiguration?: ScalingConfiguration | undefined;
  DeletionProtection?: boolean | undefined;
  EnableHttpEndpoint?: boolean | undefined;
  CopyTagsToSnapshot?: boolean | undefined;
  EnableGlobalWriteForwarding?: boolean | undefined;
  DBClusterInstanceClass?: string | undefined;
  AllocatedStorage?: number | undefined;
  StorageType?: string | undefined;
  Iops?: number | undefined;
  AutoMinorVersionUpgrade?: boolean | undefined;
  NetworkType?: string | undefined;
  ServerlessV2ScalingConfiguration?: ServerlessV2ScalingConfiguration | undefined;
  MonitoringInterval?: number | undefined;
  MonitoringRoleArn?: string | undefined;
  DatabaseInsightsMode?: DatabaseInsightsMode | undefined;
  EnablePerformanceInsights?: boolean | undefined;
  PerformanceInsightsKMSKeyId?: string | undefined;
  PerformanceInsightsRetentionPeriod?: number | undefined;
  ManageMasterUserPassword?: boolean | undefined;
  RotateMasterUserPassword?: boolean | undefined;
  EnableLocalWriteForwarding?: boolean | undefined;
  MasterUserSecretKmsKeyId?: string | undefined;
  EngineMode?: string | undefined;
  AllowEngineModeChange?: boolean | undefined;
  AwsBackupRecoveryPointArn?: string | undefined;
  EnableLimitlessDatabase?: boolean | undefined;
  CACertificateIdentifier?: string | undefined;
  MasterUserAuthenticationType?: MasterUserAuthenticationType | undefined;
  EngineLifecycleSupport?: string | undefined;
  EnableInternetAccessGateway?: boolean | undefined;
  EnableVPCNetworking?: boolean | undefined;
  DBSubnetGroupName?: string | undefined;
  DBClusterGroupUpgradeWave?: number | undefined;
}
export interface ModifyDBClusterResult {
  DBCluster?: DBCluster | undefined;
}
export interface ModifyDBClusterEndpointMessage {
  DBClusterEndpointIdentifier?: string | undefined;
  EndpointType?: string | undefined;
  StaticMembers?: string[] | undefined;
  ExcludedMembers?: string[] | undefined;
}
export interface ModifyDBClusterGroupMessage {
  DBClusterGroupIdentifier: string;
  PreferredMaintenanceWindow?: string | undefined;
  PreferredBackupWindow?: string | undefined;
  BackupRetentionPeriod?: number | undefined;
  CopyTagsToSnapshot?: boolean | undefined;
  DeletionProtection?: boolean | undefined;
  EnableRouting?: boolean | undefined;
  RoutingEndpointConfiguration?: RoutingEndpointConfiguration | undefined;
  EngineVersion?: string | undefined;
  ApplyImmediately?: boolean | undefined;
  AdminUsername?: string | undefined;
  AdminUserPassword?: string | redacted.Redacted<string> | undefined;
}
export interface ModifyDBClusterGroupResult {
  DBClusterGroup?: DBClusterGroup | undefined;
}
export interface ModifyDBClusterParameterGroupMessage {
  DBClusterParameterGroupName?: string | undefined;
  Parameters?: Parameter[] | undefined;
}
export interface DBClusterParameterGroupNameMessage {
  DBClusterParameterGroupName?: string | undefined;
}
export interface ModifyDBClusterSnapshotAttributeMessage {
  DBClusterSnapshotIdentifier?: string | undefined;
  AttributeName?: string | undefined;
  ValuesToAdd?: string[] | undefined;
  ValuesToRemove?: string[] | undefined;
}
export interface ModifyDBClusterSnapshotAttributeResult {
  DBClusterSnapshotAttributesResult?: DBClusterSnapshotAttributesResult | undefined;
}
export interface ModifyAdditionalStorageVolume {
  VolumeName?: string | undefined;
  AllocatedStorage?: number | undefined;
  IOPS?: number | undefined;
  MaxAllocatedStorage?: number | undefined;
  StorageThroughput?: number | undefined;
  StorageType?: string | undefined;
  SetForDelete?: boolean | undefined;
}
export type ModifyAdditionalStorageVolumesList = ModifyAdditionalStorageVolume[];
export interface ModifyDBInstanceMessage {
  DBInstanceIdentifier?: string | undefined;
  AllocatedStorage?: number | undefined;
  DBInstanceClass?: string | undefined;
  DBSubnetGroupName?: string | undefined;
  DBSecurityGroups?: string[] | undefined;
  VpcSecurityGroupIds?: string[] | undefined;
  ApplyImmediately?: boolean | undefined;
  MasterUserPassword?: string | redacted.Redacted<string> | undefined;
  DBParameterGroupName?: string | undefined;
  BackupRetentionPeriod?: number | undefined;
  PreferredBackupWindow?: string | undefined;
  PreferredMaintenanceWindow?: string | undefined;
  MultiAZ?: boolean | undefined;
  EngineVersion?: string | undefined;
  AllowMajorVersionUpgrade?: boolean | undefined;
  AutoMinorVersionUpgrade?: boolean | undefined;
  LicenseModel?: string | undefined;
  Iops?: number | undefined;
  StorageThroughput?: number | undefined;
  OptionGroupName?: string | undefined;
  NewDBInstanceIdentifier?: string | undefined;
  StorageType?: string | undefined;
  TdeCredentialArn?: string | undefined;
  TdeCredentialPassword?: string | redacted.Redacted<string> | undefined;
  CACertificateIdentifier?: string | undefined;
  Domain?: string | undefined;
  DomainFqdn?: string | undefined;
  DomainOu?: string | undefined;
  DomainAuthSecretArn?: string | undefined;
  DomainDnsIps?: string[] | undefined;
  DisableDomain?: boolean | undefined;
  CopyTagsToSnapshot?: boolean | undefined;
  MonitoringInterval?: number | undefined;
  DBPortNumber?: number | undefined;
  PubliclyAccessible?: boolean | undefined;
  MonitoringRoleArn?: string | undefined;
  DomainIAMRoleName?: string | undefined;
  PromotionTier?: number | undefined;
  EnableIAMDatabaseAuthentication?: boolean | undefined;
  DatabaseInsightsMode?: DatabaseInsightsMode | undefined;
  EnablePerformanceInsights?: boolean | undefined;
  PerformanceInsightsKMSKeyId?: string | undefined;
  PerformanceInsightsRetentionPeriod?: number | undefined;
  CloudwatchLogsExportConfiguration?: CloudwatchLogsExportConfiguration | undefined;
  ProcessorFeatures?: ProcessorFeature[] | undefined;
  UseDefaultProcessorFeatures?: boolean | undefined;
  DeletionProtection?: boolean | undefined;
  MaxAllocatedStorage?: number | undefined;
  CertificateRotationRestart?: boolean | undefined;
  ReplicaMode?: ReplicaMode | undefined;
  AutomationMode?: AutomationMode | undefined;
  ResumeFullAutomationModeMinutes?: number | undefined;
  EnableCustomerOwnedIp?: boolean | undefined;
  NetworkType?: string | undefined;
  AwsBackupRecoveryPointArn?: string | undefined;
  ManageMasterUserPassword?: boolean | undefined;
  RotateMasterUserPassword?: boolean | undefined;
  MasterUserSecretKmsKeyId?: string | undefined;
  MultiTenant?: boolean | undefined;
  DedicatedLogVolume?: boolean | undefined;
  Engine?: string | undefined;
  AdditionalStorageVolumes?: ModifyAdditionalStorageVolume[] | undefined;
  DBCapacityReservationIdentifier?: string | undefined;
  TagSpecifications?: TagSpecification[] | undefined;
  MasterUserAuthenticationType?: MasterUserAuthenticationType | undefined;
  EngineLifecycleSupport?: string | undefined;
}
export interface ModifyDBInstanceResult {
  DBInstance?:
    | (DBInstance & {
        PendingModifiedValues: PendingModifiedValues & {
          AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
        };
      })
    | undefined;
}
export interface ModifyDBParameterGroupMessage {
  DBParameterGroupName?: string | undefined;
  Parameters?: Parameter[] | undefined;
}
export interface DBParameterGroupNameMessage {
  DBParameterGroupName?: string | undefined;
}
export interface ModifyDBProxyRequest {
  DBProxyName?: string | undefined;
  NewDBProxyName?: string | undefined;
  DefaultAuthScheme?: DefaultAuthScheme | undefined;
  Auth?: UserAuthConfig[] | undefined;
  RequireTLS?: boolean | undefined;
  IdleClientTimeout?: number | undefined;
  DebugLogging?: boolean | undefined;
  RoleArn?: string | undefined;
  SecurityGroups?: string[] | undefined;
}
export interface ModifyDBProxyResponse {
  DBProxy?: DBProxy | undefined;
}
export interface ModifyDBProxyEndpointRequest {
  DBProxyEndpointName?: string | undefined;
  NewDBProxyEndpointName?: string | undefined;
  VpcSecurityGroupIds?: string[] | undefined;
}
export interface ModifyDBProxyEndpointResponse {
  DBProxyEndpoint?: DBProxyEndpoint | undefined;
}
export interface ConnectionPoolConfiguration {
  MaxConnectionsPercent?: number | undefined;
  MaxIdleConnectionsPercent?: number | undefined;
  ConnectionBorrowTimeout?: number | undefined;
  SessionPinningFilters?: string[] | undefined;
  InitQuery?: string | redacted.Redacted<string> | undefined;
}
export interface ModifyDBProxyTargetGroupRequest {
  TargetGroupName?: string | undefined;
  DBProxyName?: string | undefined;
  ConnectionPoolConfig?: ConnectionPoolConfiguration | undefined;
  NewName?: string | undefined;
}
export interface ModifyDBProxyTargetGroupResponse {
  DBProxyTargetGroup?: DBProxyTargetGroup | undefined;
}
export interface RecommendedActionUpdate {
  ActionId?: string | undefined;
  Status?: string | undefined;
}
export type RecommendedActionUpdateList = RecommendedActionUpdate[];
export interface ModifyDBRecommendationMessage {
  RecommendationId?: string | undefined;
  Locale?: string | undefined;
  Status?: string | undefined;
  RecommendedActionUpdates?: RecommendedActionUpdate[] | undefined;
}
export interface DBRecommendationMessage {
  DBRecommendation?: DBRecommendation | undefined;
}
export interface ModifyDBShardGroupMessage {
  DBShardGroupIdentifier?: string | undefined;
  MaxACU?: number | undefined;
  MinACU?: number | undefined;
  ComputeRedundancy?: number | undefined;
}
export interface ModifyDBSnapshotMessage {
  DBSnapshotIdentifier?: string | undefined;
  EngineVersion?: string | undefined;
  OptionGroupName?: string | undefined;
}
export interface ModifyDBSnapshotResult {
  DBSnapshot?:
    | (DBSnapshot & {
        AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
      })
    | undefined;
}
export interface ModifyDBSnapshotAttributeMessage {
  DBSnapshotIdentifier?: string | undefined;
  AttributeName?: string | undefined;
  ValuesToAdd?: string[] | undefined;
  ValuesToRemove?: string[] | undefined;
}
export interface ModifyDBSnapshotAttributeResult {
  DBSnapshotAttributesResult?: DBSnapshotAttributesResult | undefined;
}
export interface ModifyDBSubnetGroupMessage {
  DBSubnetGroupName?: string | undefined;
  DBSubnetGroupDescription?: string | undefined;
  SubnetIds?: string[] | undefined;
}
export interface ModifyDBSubnetGroupResult {
  DBSubnetGroup?: DBSubnetGroup | undefined;
}
export interface ModifyEventSubscriptionMessage {
  SubscriptionName?: string | undefined;
  SnsTopicArn?: string | undefined;
  SourceType?: string | undefined;
  EventCategories?: string[] | undefined;
  Enabled?: boolean | undefined;
}
export interface ModifyEventSubscriptionResult {
  EventSubscription?: EventSubscription | undefined;
}
export interface ModifyGlobalClusterMessage {
  GlobalClusterIdentifier?: string | undefined;
  NewGlobalClusterIdentifier?: string | undefined;
  DeletionProtection?: boolean | undefined;
  EngineVersion?: string | undefined;
  AllowMajorVersionUpgrade?: boolean | undefined;
}
export interface ModifyGlobalClusterResult {
  GlobalCluster?: GlobalCluster | undefined;
}
export interface ModifyIntegrationMessage {
  IntegrationIdentifier?: string | undefined;
  IntegrationName?: string | undefined;
  DataFilter?: string | undefined;
  Description?: string | undefined;
  DataRules?: string | undefined;
}
export type OptionSettingsList = OptionSetting[];
export interface OptionConfiguration {
  OptionName?: string | undefined;
  Port?: number | undefined;
  OptionVersion?: string | undefined;
  DBSecurityGroupMemberships?: string[] | undefined;
  VpcSecurityGroupMemberships?: string[] | undefined;
  OptionSettings?: OptionSetting[] | undefined;
}
export type OptionConfigurationList = OptionConfiguration[];
export type OptionNamesList = string[];
export interface ModifyOptionGroupMessage {
  OptionGroupName?: string | undefined;
  OptionsToInclude?: OptionConfiguration[] | undefined;
  OptionsToRemove?: string[] | undefined;
  ApplyImmediately?: boolean | undefined;
}
export interface ModifyOptionGroupResult {
  OptionGroup?: OptionGroup | undefined;
}
export interface ModifyTenantDatabaseMessage {
  DBInstanceIdentifier?: string | undefined;
  TenantDBName?: string | undefined;
  MasterUserPassword?: string | redacted.Redacted<string> | undefined;
  NewTenantDBName?: string | undefined;
  ManageMasterUserPassword?: boolean | undefined;
  RotateMasterUserPassword?: boolean | undefined;
  MasterUserSecretKmsKeyId?: string | undefined;
}
export interface ModifyTenantDatabaseResult {
  TenantDatabase?: TenantDatabase | undefined;
}
export type MoveDataGroupOperation =
  | "prepare-move"
  | "execute-move"
  | "cancel-move"
  | (string & {});
export interface MoveDataGroupMessage {
  DataGroupIdentifier: string;
  MoveOperation: MoveDataGroupOperation;
  TargetDBClusterIdentifier?: string | undefined;
}
export interface MoveDataGroupResult {
  DataGroup?: DataGroup | undefined;
}
export interface PromoteReadReplicaMessage {
  DBInstanceIdentifier?: string | undefined;
  BackupRetentionPeriod?: number | undefined;
  PreferredBackupWindow?: string | undefined;
  TagSpecifications?: TagSpecification[] | undefined;
}
export interface PromoteReadReplicaResult {
  DBInstance?:
    | (DBInstance & {
        PendingModifiedValues: PendingModifiedValues & {
          AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
        };
      })
    | undefined;
}
export interface PromoteReadReplicaDBClusterMessage {
  DBClusterIdentifier?: string | undefined;
}
export interface PromoteReadReplicaDBClusterResult {
  DBCluster?: DBCluster | undefined;
}
export interface PurchaseReservedDBInstancesOfferingMessage {
  ReservedDBInstancesOfferingId?: string | undefined;
  ReservedDBInstanceId?: string | undefined;
  DBInstanceCount?: number | undefined;
  Tags?: Tag[] | undefined;
}
export interface PurchaseReservedDBInstancesOfferingResult {
  ReservedDBInstance?: ReservedDBInstance | undefined;
}
export interface RebootDBClusterMessage {
  DBClusterIdentifier?: string | undefined;
}
export interface RebootDBClusterResult {
  DBCluster?: DBCluster | undefined;
}
export interface RebootDBInstanceMessage {
  DBInstanceIdentifier?: string | undefined;
  ForceFailover?: boolean | undefined;
}
export interface RebootDBInstanceResult {
  DBInstance?:
    | (DBInstance & {
        PendingModifiedValues: PendingModifiedValues & {
          AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
        };
      })
    | undefined;
}
export interface RebootDBShardGroupMessage {
  DBShardGroupIdentifier?: string | undefined;
}
export interface RegisterDBProxyTargetsRequest {
  DBProxyName?: string | undefined;
  TargetGroupName?: string | undefined;
  DBInstanceIdentifiers?: string[] | undefined;
  DBClusterIdentifiers?: string[] | undefined;
}
export interface RegisterDBProxyTargetsResponse {
  DBProxyTargets?: DBProxyTarget[] | undefined;
}
export interface RemoveDBClusterFromDBClusterGroupMessage {
  DBClusterGroupIdentifier: string;
  DBClusterIdentifier: string;
}
export interface RemoveDBClusterFromDBClusterGroupResponse {}
export interface RemoveFromGlobalClusterMessage {
  GlobalClusterIdentifier?: string | undefined;
  DbClusterIdentifier?: string | undefined;
}
export interface RemoveFromGlobalClusterResult {
  GlobalCluster?: GlobalCluster | undefined;
}
export interface RemoveRoleFromDBClusterMessage {
  DBClusterIdentifier?: string | undefined;
  RoleArn?: string | undefined;
  FeatureName?: string | undefined;
}
export interface RemoveRoleFromDBClusterResponse {}
export interface RemoveRoleFromDBInstanceMessage {
  DBInstanceIdentifier?: string | undefined;
  RoleArn?: string | undefined;
  FeatureName?: string | undefined;
}
export interface RemoveRoleFromDBInstanceResponse {}
export interface RemoveSourceIdentifierFromSubscriptionMessage {
  SubscriptionName?: string | undefined;
  SourceIdentifier?: string | undefined;
}
export interface RemoveSourceIdentifierFromSubscriptionResult {
  EventSubscription?: EventSubscription | undefined;
}
export type KeyList = string[];
export interface RemoveTagsFromResourceMessage {
  ResourceName?: string | undefined;
  TagKeys?: string[] | undefined;
}
export interface RemoveTagsFromResourceResponse {}
export interface ResetDBClusterParameterGroupMessage {
  DBClusterParameterGroupName?: string | undefined;
  ResetAllParameters?: boolean | undefined;
  Parameters?: Parameter[] | undefined;
}
export interface ResetDBParameterGroupMessage {
  DBParameterGroupName?: string | undefined;
  ResetAllParameters?: boolean | undefined;
  Parameters?: Parameter[] | undefined;
}
export interface RestoreDBClusterFromS3Message {
  AvailabilityZones?: string[] | undefined;
  BackupRetentionPeriod?: number | undefined;
  CharacterSetName?: string | undefined;
  DatabaseName?: string | undefined;
  DBClusterIdentifier?: string | undefined;
  DBClusterParameterGroupName?: string | undefined;
  VpcSecurityGroupIds?: string[] | undefined;
  DBSubnetGroupName?: string | undefined;
  Engine?: string | undefined;
  EngineVersion?: string | undefined;
  Port?: number | undefined;
  MasterUsername?: string | undefined;
  MasterUserPassword?: string | redacted.Redacted<string> | undefined;
  OptionGroupName?: string | undefined;
  PreferredBackupWindow?: string | undefined;
  PreferredMaintenanceWindow?: string | undefined;
  Tags?: Tag[] | undefined;
  StorageEncrypted?: boolean | undefined;
  KmsKeyId?: string | undefined;
  EnableIAMDatabaseAuthentication?: boolean | undefined;
  SourceEngine?: string | undefined;
  SourceEngineVersion?: string | undefined;
  S3BucketName?: string | undefined;
  S3Prefix?: string | undefined;
  S3IngestionRoleArn?: string | undefined;
  BacktrackWindow?: number | undefined;
  EnableCloudwatchLogsExports?: string[] | undefined;
  DeletionProtection?: boolean | undefined;
  CopyTagsToSnapshot?: boolean | undefined;
  Domain?: string | undefined;
  DomainIAMRoleName?: string | undefined;
  StorageType?: string | undefined;
  NetworkType?: string | undefined;
  ServerlessV2ScalingConfiguration?: ServerlessV2ScalingConfiguration | undefined;
  ManageMasterUserPassword?: boolean | undefined;
  MasterUserSecretKmsKeyId?: string | undefined;
  EngineLifecycleSupport?: string | undefined;
  TagSpecifications?: TagSpecification[] | undefined;
  AssociatedRoles?: DBClusterAssociatedRole[] | undefined;
}
export interface RestoreDBClusterFromS3Result {
  DBCluster?: DBCluster | undefined;
}
export interface DataGroupRestoreConfiguration {
  DataGroupIdentifier: string;
  AdditionalEncryptionContext?: { [key: string]: string | undefined } | undefined;
  KmsKeyId?: string | undefined;
}
export type DataGroupRestoreConfigurationList = DataGroupRestoreConfiguration[];
export interface RestoreDBClusterFromSnapshotMessage {
  AvailabilityZones?: string[] | undefined;
  DBClusterIdentifier?: string | undefined;
  SnapshotIdentifier?: string | undefined;
  Engine?: string | undefined;
  EngineVersion?: string | undefined;
  Port?: number | undefined;
  DBSubnetGroupName?: string | undefined;
  DatabaseName?: string | undefined;
  OptionGroupName?: string | undefined;
  VpcSecurityGroupIds?: string[] | undefined;
  Tags?: Tag[] | undefined;
  KmsKeyId?: string | undefined;
  EnableIAMDatabaseAuthentication?: boolean | undefined;
  BacktrackWindow?: number | undefined;
  EnableCloudwatchLogsExports?: string[] | undefined;
  EngineMode?: string | undefined;
  ScalingConfiguration?: ScalingConfiguration | undefined;
  DBClusterParameterGroupName?: string | undefined;
  DeletionProtection?: boolean | undefined;
  CopyTagsToSnapshot?: boolean | undefined;
  Domain?: string | undefined;
  DomainIAMRoleName?: string | undefined;
  DBClusterInstanceClass?: string | undefined;
  StorageType?: string | undefined;
  Iops?: number | undefined;
  PubliclyAccessible?: boolean | undefined;
  NetworkType?: string | undefined;
  ServerlessV2ScalingConfiguration?: ServerlessV2ScalingConfiguration | undefined;
  RdsCustomClusterConfiguration?: RdsCustomClusterConfiguration | undefined;
  MonitoringInterval?: number | undefined;
  MonitoringRoleArn?: string | undefined;
  EnablePerformanceInsights?: boolean | undefined;
  PerformanceInsightsKMSKeyId?: string | undefined;
  PerformanceInsightsRetentionPeriod?: number | undefined;
  BackupRetentionPeriod?: number | undefined;
  PreferredBackupWindow?: string | undefined;
  EngineLifecycleSupport?: string | undefined;
  TagSpecifications?: TagSpecification[] | undefined;
  EnableVPCNetworking?: boolean | undefined;
  EnableInternetAccessGateway?: boolean | undefined;
  AssociatedRoles?: DBClusterAssociatedRole[] | undefined;
  DataGroupRestoreConfigurations?: DataGroupRestoreConfiguration[] | undefined;
}
export interface RestoreDBClusterFromSnapshotResult {
  DBCluster?: DBCluster | undefined;
}
export type SubnetGroupName = string;
export interface MemberClusterProvisioningConfiguration {
  CopyTagsToSnapshot?: boolean | undefined;
  DBSubnetGroupName?: string | undefined;
  DeletionProtection?: boolean | undefined;
  EngineLifecycleSupport?: string | undefined;
  KmsKeyId?: string | undefined;
  Tags?: Tag[] | undefined;
  TagSpecifications?: TagSpecification[] | undefined;
}
export interface MemberClusterOverride {
  SourceDBClusterResourceId: string;
  DBClusterIdentifier?: string | undefined;
  ProvisioningConfiguration?: MemberClusterProvisioningConfiguration | undefined;
}
export type MemberClusterOverrideList = MemberClusterOverride[];
export type MaintenanceWindow = string;
export interface RestoreDBClusterGroupFromSnapshotMessage {
  DBClusterGroupIdentifier: string;
  MemberClusterProvisioningConfiguration?: MemberClusterProvisioningConfiguration | undefined;
  MemberClusterOverrides?: MemberClusterOverride[] | undefined;
  PreferredMaintenanceWindow?: string | undefined;
  CopyTagsToSnapshot?: boolean | undefined;
  PreferredBackupWindow?: string | undefined;
  BackupRetentionPeriod?: number | undefined;
  DeletionProtection?: boolean | undefined;
  EnableRouting?: boolean | undefined;
  RoutingEndpointConfiguration?: RoutingEndpointConfiguration | undefined;
  Tags?: Tag[] | undefined;
  TagSpecifications?: TagSpecification[] | undefined;
  AdminUsername?: string | undefined;
  AdminUserPassword?: string | redacted.Redacted<string> | undefined;
  DBClusterGroupSnapshotIdentifier: string;
}
export interface RestoreDBClusterGroupFromSnapshotResult {
  DBClusterGroup?: DBClusterGroup | undefined;
}
export interface RestoreDBClusterGroupToPointInTimeMessage {
  DBClusterGroupIdentifier: string;
  MemberClusterProvisioningConfiguration?: MemberClusterProvisioningConfiguration | undefined;
  MemberClusterOverrides?: MemberClusterOverride[] | undefined;
  PreferredMaintenanceWindow?: string | undefined;
  CopyTagsToSnapshot?: boolean | undefined;
  PreferredBackupWindow?: string | undefined;
  BackupRetentionPeriod?: number | undefined;
  DeletionProtection?: boolean | undefined;
  EnableRouting?: boolean | undefined;
  RoutingEndpointConfiguration?: RoutingEndpointConfiguration | undefined;
  Tags?: Tag[] | undefined;
  TagSpecifications?: TagSpecification[] | undefined;
  AdminUsername?: string | undefined;
  AdminUserPassword?: string | redacted.Redacted<string> | undefined;
  SourceDBClusterGroupIdentifier?: string | undefined;
  SourceDBClusterGroupResourceId?: string | undefined;
  RestoreToTime?: Date | undefined;
  UseLatestRestorableTime?: boolean | undefined;
}
export interface RestoreDBClusterGroupToPointInTimeResult {
  DBClusterGroup?: DBClusterGroup | undefined;
}
export interface RestoreDBClusterToPointInTimeMessage {
  DBClusterIdentifier?: string | undefined;
  RestoreType?: string | undefined;
  SourceDBClusterIdentifier?: string | undefined;
  RestoreToTime?: Date | undefined;
  UseLatestRestorableTime?: boolean | undefined;
  Port?: number | undefined;
  DBSubnetGroupName?: string | undefined;
  OptionGroupName?: string | undefined;
  VpcSecurityGroupIds?: string[] | undefined;
  Tags?: Tag[] | undefined;
  KmsKeyId?: string | undefined;
  EnableIAMDatabaseAuthentication?: boolean | undefined;
  BacktrackWindow?: number | undefined;
  EnableCloudwatchLogsExports?: string[] | undefined;
  DBClusterParameterGroupName?: string | undefined;
  DeletionProtection?: boolean | undefined;
  CopyTagsToSnapshot?: boolean | undefined;
  Domain?: string | undefined;
  DomainIAMRoleName?: string | undefined;
  DBClusterInstanceClass?: string | undefined;
  StorageType?: string | undefined;
  PubliclyAccessible?: boolean | undefined;
  Iops?: number | undefined;
  NetworkType?: string | undefined;
  SourceDbClusterResourceId?: string | undefined;
  ServerlessV2ScalingConfiguration?: ServerlessV2ScalingConfiguration | undefined;
  ScalingConfiguration?: ScalingConfiguration | undefined;
  EngineMode?: string | undefined;
  RdsCustomClusterConfiguration?: RdsCustomClusterConfiguration | undefined;
  MonitoringInterval?: number | undefined;
  MonitoringRoleArn?: string | undefined;
  EnablePerformanceInsights?: boolean | undefined;
  PerformanceInsightsKMSKeyId?: string | undefined;
  PerformanceInsightsRetentionPeriod?: number | undefined;
  BackupRetentionPeriod?: number | undefined;
  PreferredBackupWindow?: string | undefined;
  EngineLifecycleSupport?: string | undefined;
  TagSpecifications?: TagSpecification[] | undefined;
  EnableVPCNetworking?: boolean | undefined;
  EnableInternetAccessGateway?: boolean | undefined;
  AssociatedRoles?: DBClusterAssociatedRole[] | undefined;
  DataGroupRestoreConfigurations?: DataGroupRestoreConfiguration[] | undefined;
}
export interface RestoreDBClusterToPointInTimeResult {
  DBCluster?: DBCluster | undefined;
}
export interface RestoreDBInstanceFromDBSnapshotMessage {
  DBInstanceIdentifier?: string | undefined;
  DBSnapshotIdentifier?: string | undefined;
  DBInstanceClass?: string | undefined;
  Port?: number | undefined;
  AvailabilityZone?: string | undefined;
  DBSubnetGroupName?: string | undefined;
  MultiAZ?: boolean | undefined;
  PubliclyAccessible?: boolean | undefined;
  AutoMinorVersionUpgrade?: boolean | undefined;
  LicenseModel?: string | undefined;
  DBName?: string | undefined;
  Engine?: string | undefined;
  Iops?: number | undefined;
  StorageThroughput?: number | undefined;
  OptionGroupName?: string | undefined;
  Tags?: Tag[] | undefined;
  StorageType?: string | undefined;
  TdeCredentialArn?: string | undefined;
  TdeCredentialPassword?: string | redacted.Redacted<string> | undefined;
  VpcSecurityGroupIds?: string[] | undefined;
  Domain?: string | undefined;
  DomainFqdn?: string | undefined;
  DomainOu?: string | undefined;
  DomainAuthSecretArn?: string | undefined;
  DomainDnsIps?: string[] | undefined;
  CopyTagsToSnapshot?: boolean | undefined;
  DomainIAMRoleName?: string | undefined;
  EnableIAMDatabaseAuthentication?: boolean | undefined;
  EnableCloudwatchLogsExports?: string[] | undefined;
  ProcessorFeatures?: ProcessorFeature[] | undefined;
  UseDefaultProcessorFeatures?: boolean | undefined;
  DBParameterGroupName?: string | undefined;
  DeletionProtection?: boolean | undefined;
  EnableCustomerOwnedIp?: boolean | undefined;
  NetworkType?: string | undefined;
  BackupTarget?: string | undefined;
  CustomIamInstanceProfile?: string | undefined;
  AllocatedStorage?: number | undefined;
  DBClusterSnapshotIdentifier?: string | undefined;
  BackupRetentionPeriod?: number | undefined;
  PreferredBackupWindow?: string | undefined;
  DBCapacityReservationIdentifier?: string | undefined;
  DedicatedLogVolume?: boolean | undefined;
  CACertificateIdentifier?: string | undefined;
  EngineLifecycleSupport?: string | undefined;
  AdditionalStorageVolumes?: AdditionalStorageVolume[] | undefined;
  TagSpecifications?: TagSpecification[] | undefined;
  ManageMasterUserPassword?: boolean | undefined;
  MasterUserSecretKmsKeyId?: string | undefined;
}
export interface RestoreDBInstanceFromDBSnapshotResult {
  DBInstance?:
    | (DBInstance & {
        PendingModifiedValues: PendingModifiedValues & {
          AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
        };
      })
    | undefined;
}
export interface RestoreDBInstanceFromS3Message {
  DBName?: string | undefined;
  DBInstanceIdentifier?: string | undefined;
  AllocatedStorage?: number | undefined;
  DBInstanceClass?: string | undefined;
  Engine?: string | undefined;
  MasterUsername?: string | undefined;
  MasterUserPassword?: string | redacted.Redacted<string> | undefined;
  DBSecurityGroups?: string[] | undefined;
  VpcSecurityGroupIds?: string[] | undefined;
  AvailabilityZone?: string | undefined;
  DBSubnetGroupName?: string | undefined;
  PreferredMaintenanceWindow?: string | undefined;
  DBParameterGroupName?: string | undefined;
  BackupRetentionPeriod?: number | undefined;
  PreferredBackupWindow?: string | undefined;
  Port?: number | undefined;
  MultiAZ?: boolean | undefined;
  EngineVersion?: string | undefined;
  AutoMinorVersionUpgrade?: boolean | undefined;
  LicenseModel?: string | undefined;
  Iops?: number | undefined;
  StorageThroughput?: number | undefined;
  OptionGroupName?: string | undefined;
  PubliclyAccessible?: boolean | undefined;
  Tags?: Tag[] | undefined;
  StorageType?: string | undefined;
  StorageEncrypted?: boolean | undefined;
  KmsKeyId?: string | undefined;
  CopyTagsToSnapshot?: boolean | undefined;
  MonitoringInterval?: number | undefined;
  MonitoringRoleArn?: string | undefined;
  EnableIAMDatabaseAuthentication?: boolean | undefined;
  SourceEngine?: string | undefined;
  SourceEngineVersion?: string | undefined;
  S3BucketName?: string | undefined;
  S3Prefix?: string | undefined;
  S3IngestionRoleArn?: string | undefined;
  DatabaseInsightsMode?: DatabaseInsightsMode | undefined;
  EnablePerformanceInsights?: boolean | undefined;
  PerformanceInsightsKMSKeyId?: string | undefined;
  PerformanceInsightsRetentionPeriod?: number | undefined;
  EnableCloudwatchLogsExports?: string[] | undefined;
  ProcessorFeatures?: ProcessorFeature[] | undefined;
  UseDefaultProcessorFeatures?: boolean | undefined;
  DeletionProtection?: boolean | undefined;
  MaxAllocatedStorage?: number | undefined;
  NetworkType?: string | undefined;
  ManageMasterUserPassword?: boolean | undefined;
  MasterUserSecretKmsKeyId?: string | undefined;
  DBCapacityReservationIdentifier?: string | undefined;
  DedicatedLogVolume?: boolean | undefined;
  CACertificateIdentifier?: string | undefined;
  EngineLifecycleSupport?: string | undefined;
  AdditionalStorageVolumes?: AdditionalStorageVolume[] | undefined;
  TagSpecifications?: TagSpecification[] | undefined;
}
export interface RestoreDBInstanceFromS3Result {
  DBInstance?:
    | (DBInstance & {
        PendingModifiedValues: PendingModifiedValues & {
          AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
        };
      })
    | undefined;
}
export interface RestoreDBInstanceToPointInTimeMessage {
  SourceDBInstanceIdentifier?: string | undefined;
  TargetDBInstanceIdentifier?: string | undefined;
  RestoreTime?: Date | undefined;
  UseLatestRestorableTime?: boolean | undefined;
  DBInstanceClass?: string | undefined;
  Port?: number | undefined;
  AvailabilityZone?: string | undefined;
  DBSubnetGroupName?: string | undefined;
  MultiAZ?: boolean | undefined;
  PubliclyAccessible?: boolean | undefined;
  AutoMinorVersionUpgrade?: boolean | undefined;
  LicenseModel?: string | undefined;
  DBName?: string | undefined;
  Engine?: string | undefined;
  Iops?: number | undefined;
  StorageThroughput?: number | undefined;
  OptionGroupName?: string | undefined;
  CopyTagsToSnapshot?: boolean | undefined;
  Tags?: Tag[] | undefined;
  StorageType?: string | undefined;
  TdeCredentialArn?: string | undefined;
  TdeCredentialPassword?: string | redacted.Redacted<string> | undefined;
  VpcSecurityGroupIds?: string[] | undefined;
  Domain?: string | undefined;
  DomainIAMRoleName?: string | undefined;
  DomainFqdn?: string | undefined;
  DomainOu?: string | undefined;
  DomainAuthSecretArn?: string | undefined;
  DomainDnsIps?: string[] | undefined;
  EnableIAMDatabaseAuthentication?: boolean | undefined;
  EnableCloudwatchLogsExports?: string[] | undefined;
  ProcessorFeatures?: ProcessorFeature[] | undefined;
  UseDefaultProcessorFeatures?: boolean | undefined;
  DBParameterGroupName?: string | undefined;
  DeletionProtection?: boolean | undefined;
  SourceDbiResourceId?: string | undefined;
  MaxAllocatedStorage?: number | undefined;
  EnableCustomerOwnedIp?: boolean | undefined;
  NetworkType?: string | undefined;
  SourceDBInstanceAutomatedBackupsArn?: string | undefined;
  BackupTarget?: string | undefined;
  CustomIamInstanceProfile?: string | undefined;
  AllocatedStorage?: number | undefined;
  BackupRetentionPeriod?: number | undefined;
  PreferredBackupWindow?: string | undefined;
  DBCapacityReservationIdentifier?: string | undefined;
  DedicatedLogVolume?: boolean | undefined;
  CACertificateIdentifier?: string | undefined;
  EngineLifecycleSupport?: string | undefined;
  AdditionalStorageVolumes?: AdditionalStorageVolume[] | undefined;
  TagSpecifications?: TagSpecification[] | undefined;
  ManageMasterUserPassword?: boolean | undefined;
  MasterUserSecretKmsKeyId?: string | undefined;
}
export interface RestoreDBInstanceToPointInTimeResult {
  DBInstance?:
    | (DBInstance & {
        PendingModifiedValues: PendingModifiedValues & {
          AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
        };
      })
    | undefined;
}
export type TableIdentifier = string;
export type TableIdentifierList = string[];
export interface ResyncIntegrationMessage {
  IntegrationIdentifier: string;
  Tables?: string[] | undefined;
  FullResync?: boolean | undefined;
}
export interface RevokeDBSecurityGroupIngressMessage {
  DBSecurityGroupName?: string | undefined;
  CIDRIP?: string | undefined;
  EC2SecurityGroupName?: string | undefined;
  EC2SecurityGroupId?: string | undefined;
  EC2SecurityGroupOwnerId?: string | undefined;
}
export interface RevokeDBSecurityGroupIngressResult {
  DBSecurityGroup?: DBSecurityGroup | undefined;
}
export interface StartActivityStreamRequest {
  ResourceArn?: string | undefined;
  Mode?: ActivityStreamMode | undefined;
  KmsKeyId?: string | undefined;
  ApplyImmediately?: boolean | undefined;
  EngineNativeAuditFieldsIncluded?: boolean | undefined;
}
export interface StartActivityStreamResponse {
  KmsKeyId?: string | undefined;
  KinesisStreamName?: string | undefined;
  Status?: ActivityStreamStatus | undefined;
  Mode?: ActivityStreamMode | undefined;
  EngineNativeAuditFieldsIncluded?: boolean | undefined;
  ApplyImmediately?: boolean | undefined;
}
export interface StartDBClusterMessage {
  DBClusterIdentifier?: string | undefined;
}
export interface StartDBClusterResult {
  DBCluster?: DBCluster | undefined;
}
export interface StartDBInstanceMessage {
  DBInstanceIdentifier?: string | undefined;
  DBCapacityReservationIdentifier?: string | undefined;
}
export interface StartDBInstanceResult {
  DBInstance?:
    | (DBInstance & {
        PendingModifiedValues: PendingModifiedValues & {
          AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
        };
      })
    | undefined;
}
export interface StartDBInstanceAutomatedBackupsReplicationMessage {
  SourceDBInstanceArn?: string | undefined;
  BackupRetentionPeriod?: number | undefined;
  KmsKeyId?: string | undefined;
  PreSignedUrl?: string | redacted.Redacted<string> | undefined;
  Tags?: Tag[] | undefined;
}
export interface StartDBInstanceAutomatedBackupsReplicationResult {
  DBInstanceAutomatedBackup?:
    | (DBInstanceAutomatedBackup & {
        AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
      })
    | undefined;
}
export interface StartExportTaskMessage {
  ExportTaskIdentifier?: string | undefined;
  SourceArn?: string | undefined;
  S3BucketName?: string | undefined;
  IamRoleArn?: string | undefined;
  KmsKeyId?: string | undefined;
  S3Prefix?: string | undefined;
  ExportOnly?: string[] | undefined;
}
export interface StopActivityStreamRequest {
  ResourceArn?: string | undefined;
  ApplyImmediately?: boolean | undefined;
}
export interface StopActivityStreamResponse {
  KmsKeyId?: string | undefined;
  KinesisStreamName?: string | undefined;
  Status?: ActivityStreamStatus | undefined;
}
export interface StopDBClusterMessage {
  DBClusterIdentifier?: string | undefined;
}
export interface StopDBClusterResult {
  DBCluster?: DBCluster | undefined;
}
export interface StopDBInstanceMessage {
  DBInstanceIdentifier?: string | undefined;
  DBSnapshotIdentifier?: string | undefined;
  DetachFromDBCapacityReservation?: boolean | undefined;
}
export interface StopDBInstanceResult {
  DBInstance?:
    | (DBInstance & {
        PendingModifiedValues: PendingModifiedValues & {
          AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
        };
      })
    | undefined;
}
export interface StopDBInstanceAutomatedBackupsReplicationMessage {
  SourceDBInstanceArn?: string | undefined;
}
export interface StopDBInstanceAutomatedBackupsReplicationResult {
  DBInstanceAutomatedBackup?:
    | (DBInstanceAutomatedBackup & {
        AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
      })
    | undefined;
}
export type SwitchoverTimeout = number;
export interface SwitchoverBlueGreenDeploymentRequest {
  BlueGreenDeploymentIdentifier?: string | undefined;
  SwitchoverTimeout?: number | undefined;
}
export interface SwitchoverBlueGreenDeploymentResponse {
  BlueGreenDeployment?: BlueGreenDeployment | undefined;
}
export interface SwitchoverGlobalClusterMessage {
  GlobalClusterIdentifier?: string | undefined;
  TargetDbClusterIdentifier?: string | undefined;
}
export interface SwitchoverGlobalClusterResult {
  GlobalCluster?: GlobalCluster | undefined;
}
export interface SwitchoverReadReplicaMessage {
  DBInstanceIdentifier?: string | undefined;
}
export interface SwitchoverReadReplicaResult {
  DBInstance?:
    | (DBInstance & {
        PendingModifiedValues: PendingModifiedValues & {
          AdditionalStorageVolumes: (AdditionalStorageVolume & { VolumeName: string })[];
        };
      })
    | undefined;
}
export type ExceptionMessage = string;
export type AddDBClusterToDBClusterGroupError =
  | DBClusterGroupMemberQuotaExceededFault
  | DBClusterGroupNotFoundFault
  | DBClusterNotFoundFault
  | InvalidDBClusterGroupStateFault
  | InvalidDBClusterStateFault
  | CommonErrors;
/**
 * Adds an Aurora DB cluster to a DB cluster group.
 *
 * The DB cluster must use the same database engine as the DB cluster group. The DB cluster's maintenance window can't overlap the backup window of the DB cluster group, and its backup retention period must be at least the backup retention period of the DB cluster group.
 */
export const addDBClusterToDBClusterGroup: API.OperationMethod<
  AddDBClusterToDBClusterGroupMessage & RegionInput,
  AddDBClusterToDBClusterGroupResponse,
  AddDBClusterToDBClusterGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<AddDBClusterToDBClusterGroupMessage>,
  output: __S(1, __c0, 1) as any as S.Schema<AddDBClusterToDBClusterGroupResponse>,
  errors: [
    DBClusterGroupMemberQuotaExceededFault,
    DBClusterGroupNotFoundFault,
    DBClusterNotFoundFault,
    InvalidDBClusterGroupStateFault,
    InvalidDBClusterStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddDBClusterToDBClusterGroup",
  telemetry: TELEMETRY,
  span: "AddDBClusterToDBClusterGroup",
}));

export type AddRoleToDBClusterError =
  | DBClusterNotFoundFault
  | DBClusterRoleAlreadyExistsFault
  | DBClusterRoleQuotaExceededFault
  | InvalidDBClusterStateFault
  | CommonErrors;
/**
 * Associates an Identity and Access Management (IAM) role with a DB cluster.
 */
export const addRoleToDBCluster: API.OperationMethod<
  AddRoleToDBClusterMessage & RegionInput,
  AddRoleToDBClusterResponse,
  AddRoleToDBClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c2, 0) as any as S.Schema<AddRoleToDBClusterMessage>,
  output: __S(65, __c2, 1) as any as S.Schema<AddRoleToDBClusterResponse>,
  errors: [
    DBClusterNotFoundFault,
    DBClusterRoleAlreadyExistsFault,
    DBClusterRoleQuotaExceededFault,
    InvalidDBClusterStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddRoleToDBCluster",
  telemetry: TELEMETRY,
  span: "AddRoleToDBCluster",
}));

export type AddRoleToDBInstanceError =
  | DBInstanceNotFoundFault
  | DBInstanceRoleAlreadyExistsFault
  | DBInstanceRoleQuotaExceededFault
  | InvalidDBInstanceStateFault
  | CommonErrors;
/**
 * Associates an Amazon Web Services Identity and Access Management (IAM) role with a DB instance.
 *
 * To add a role to a DB instance, the status of the DB instance must be `available`.
 *
 * This command doesn't apply to RDS Custom.
 */
export const addRoleToDBInstance: API.OperationMethod<
  AddRoleToDBInstanceMessage & RegionInput,
  AddRoleToDBInstanceResponse,
  AddRoleToDBInstanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c3, 0) as any as S.Schema<AddRoleToDBInstanceMessage>,
  output: __S(97, __c3, 1) as any as S.Schema<AddRoleToDBInstanceResponse>,
  errors: [
    DBInstanceNotFoundFault,
    DBInstanceRoleAlreadyExistsFault,
    DBInstanceRoleQuotaExceededFault,
    InvalidDBInstanceStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddRoleToDBInstance",
  telemetry: TELEMETRY,
  span: "AddRoleToDBInstance",
}));

export type AddSourceIdentifierToSubscriptionError =
  | SourceNotFoundFault
  | SubscriptionNotFoundFault
  | CommonErrors;
/**
 * Adds a source identifier to an existing RDS event notification subscription.
 */
export const addSourceIdentifierToSubscription: API.OperationMethod<
  AddSourceIdentifierToSubscriptionMessage & RegionInput,
  AddSourceIdentifierToSubscriptionResult,
  AddSourceIdentifierToSubscriptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c4, 0) as any as S.Schema<AddSourceIdentifierToSubscriptionMessage>,
  output: __S(129, __c4, 1) as any as S.Schema<AddSourceIdentifierToSubscriptionResult>,
  errors: [SourceNotFoundFault, SubscriptionNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddSourceIdentifierToSubscription",
  telemetry: TELEMETRY,
  span: "AddSourceIdentifierToSubscription",
}));

export type AddTagsToResourceError =
  | BlueGreenDeploymentNotFoundFault
  | BranchNotFoundFault
  | DataGroupNotFoundFault
  | DBCapacityReservationNotFoundFault
  | DBClusterGroupAutomatedBackupNotFoundFault
  | DBClusterGroupNotFoundFault
  | DBClusterGroupSnapshotNotFoundFault
  | DBClusterNotFoundFault
  | DBInstanceNotFoundFault
  | DBProxyEndpointNotFoundFault
  | DBProxyNotFoundFault
  | DBProxyTargetGroupNotFoundFault
  | DBShardGroupNotFoundFault
  | DBSnapshotNotFoundFault
  | DBSnapshotTenantDatabaseNotFoundFault
  | IntegrationNotFoundFault
  | InvalidDBClusterEndpointStateFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | TenantDatabaseNotFoundFault
  | CommonErrors;
/**
 * Adds metadata tags to an Amazon RDS resource. These tags can also be used with cost allocation reporting to track cost associated with Amazon RDS resources, or used in a Condition statement in an IAM policy for Amazon RDS.
 *
 * For an overview on tagging your relational database resources, see Tagging Amazon RDS Resources or Tagging Amazon Aurora and Amazon RDS Resources.
 */
export const addTagsToResource: API.OperationMethod<
  AddTagsToResourceMessage & RegionInput,
  AddTagsToResourceResponse,
  AddTagsToResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c7, 0) as any as S.Schema<AddTagsToResourceMessage>,
  output: __S(225, __c7, 1) as any as S.Schema<AddTagsToResourceResponse>,
  errors: [
    BlueGreenDeploymentNotFoundFault,
    BranchNotFoundFault,
    DataGroupNotFoundFault,
    DBCapacityReservationNotFoundFault,
    DBClusterGroupAutomatedBackupNotFoundFault,
    DBClusterGroupNotFoundFault,
    DBClusterGroupSnapshotNotFoundFault,
    DBClusterNotFoundFault,
    DBInstanceNotFoundFault,
    DBProxyEndpointNotFoundFault,
    DBProxyNotFoundFault,
    DBProxyTargetGroupNotFoundFault,
    DBShardGroupNotFoundFault,
    DBSnapshotNotFoundFault,
    DBSnapshotTenantDatabaseNotFoundFault,
    IntegrationNotFoundFault,
    InvalidDBClusterEndpointStateFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
    TenantDatabaseNotFoundFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AddTagsToResource",
  telemetry: TELEMETRY,
  span: "AddTagsToResource",
}));

export type ApplyPendingMaintenanceActionError =
  | InvalidDBClusterGroupStateFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | ResourceNotFoundFault
  | CommonErrors;
/**
 * Applies a pending maintenance action to a resource (for example, to a DB instance).
 */
export const applyPendingMaintenanceAction: API.OperationMethod<
  ApplyPendingMaintenanceActionMessage & RegionInput,
  ApplyPendingMaintenanceActionResult,
  ApplyPendingMaintenanceActionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(288, __c9, 0) as any as S.Schema<ApplyPendingMaintenanceActionMessage>,
  output: __S(289, __c9, 1) as any as S.Schema<ApplyPendingMaintenanceActionResult>,
  errors: [
    InvalidDBClusterGroupStateFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
    ResourceNotFoundFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ApplyPendingMaintenanceAction",
  telemetry: TELEMETRY,
  span: "ApplyPendingMaintenanceAction",
}));

export type AuthorizeDBSecurityGroupIngressError =
  | AuthorizationAlreadyExistsFault
  | AuthorizationQuotaExceededFault
  | DBSecurityGroupNotFoundFault
  | InvalidDBSecurityGroupStateFault
  | CommonErrors;
/**
 * Enables ingress to a DBSecurityGroup using one of two forms of authorization. First, EC2 or VPC security groups can be added to the DBSecurityGroup if the application using the database is running on EC2 or VPC instances. Second, IP ranges are available if the application accessing your database is running on the internet. Required parameters for this API are one of CIDR range, EC2SecurityGroupId for VPC, or (EC2SecurityGroupOwnerId and either EC2SecurityGroupName or EC2SecurityGroupId for non-VPC).
 *
 * You can't authorize ingress from an EC2 security group in one Amazon Web Services Region to an Amazon RDS DB instance in another. You can't authorize ingress from a VPC security group in one VPC to an Amazon RDS DB instance in another.
 *
 * For an overview of CIDR ranges, go to the Wikipedia Tutorial.
 *
 * EC2-Classic was retired on August 15, 2022. If you haven't migrated from EC2-Classic to a VPC, we recommend that you migrate as soon as possible. For more information, see Migrate from EC2-Classic to a VPC in the *Amazon EC2 User Guide*, the blog EC2-Classic Networking is Retiring - Here's How to Prepare, and Moving a DB instance not in a VPC into a VPC in the *Amazon RDS User Guide*.
 */
export const authorizeDBSecurityGroupIngress: API.OperationMethod<
  AuthorizeDBSecurityGroupIngressMessage & RegionInput,
  AuthorizeDBSecurityGroupIngressResult,
  AuthorizeDBSecurityGroupIngressError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c11, 0) as any as S.Schema<AuthorizeDBSecurityGroupIngressMessage>,
  output: __S(353, __c11, 1) as any as S.Schema<AuthorizeDBSecurityGroupIngressResult>,
  errors: [
    AuthorizationAlreadyExistsFault,
    AuthorizationQuotaExceededFault,
    DBSecurityGroupNotFoundFault,
    InvalidDBSecurityGroupStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AuthorizeDBSecurityGroupIngress",
  telemetry: TELEMETRY,
  span: "AuthorizeDBSecurityGroupIngress",
}));

export type BacktrackDBClusterError =
  | DBClusterNotFoundFault
  | InvalidDBClusterStateFault
  | CommonErrors;
/**
 * Backtracks a DB cluster to a specific time, without creating a new DB cluster.
 *
 * For more information on backtracking, see Backtracking an Aurora DB Cluster in the *Amazon Aurora User Guide*.
 *
 * This action applies only to Aurora MySQL DB clusters.
 */
export const backtrackDBCluster: API.OperationMethod<
  BacktrackDBClusterMessage & RegionInput,
  DBClusterBacktrack,
  BacktrackDBClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c13, 0) as any as S.Schema<BacktrackDBClusterMessage>,
  output: __S(448, __c14, 0) as any as S.Schema<DBClusterBacktrack>,
  errors: [DBClusterNotFoundFault, InvalidDBClusterStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BacktrackDBCluster",
  telemetry: TELEMETRY,
  span: "BacktrackDBCluster",
}));

export type CancelDBCapacityReservationError =
  | DBCapacityReservationNotFoundFault
  | InvalidDBCapacityReservationStateFault
  | CommonErrors;
/**
 * Cancels a DB capacity reservation. Amazon RDS changes the state of the reservation to `cancelled` and stops reporting available capacity for it. Amazon RDS then releases the reserved capacity.
 *
 * A DB instance that uses the reservation keeps running. It continues on unreserved capacity, and Amazon RDS doesn't stop it or modify it. However, Amazon RDS no longer reserves capacity for the DB instance. If Amazon RDS later moves the DB instance to different hardware, for example during hardware maintenance, that move can fail when the Amazon Web Services Region has insufficient capacity for the DB instance class.
 *
 * You can't cancel a reservation in the `active` state during a capacity commitment. The response of `DescribeDBCapacityReservations` reports the end of the commitment in `CommitmentInfo`.
 *
 * Constraints:
 *
 * - The reservation must be in the `active`, `assessing`, or `delayed` state.
 *
 * - The reservation must not be past its end date.
 */
export const cancelDBCapacityReservation: API.OperationMethod<
  CancelDBCapacityReservationRequest & RegionInput,
  CancelDBCapacityReservationResponse,
  CancelDBCapacityReservationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c15, 0) as any as S.Schema<CancelDBCapacityReservationRequest>,
  output: __S(481, __c15, 1) as any as S.Schema<CancelDBCapacityReservationResponse>,
  errors: [DBCapacityReservationNotFoundFault, InvalidDBCapacityReservationStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelDBCapacityReservation",
  telemetry: TELEMETRY,
  span: "CancelDBCapacityReservation",
}));

export type CancelExportTaskError =
  | ExportTaskNotFoundFault
  | InvalidExportTaskStateFault
  | CommonErrors;
/**
 * Cancels an export task in progress that is exporting a snapshot or cluster to Amazon S3. Any data that has already been written to the S3 bucket isn't removed.
 */
export const cancelExportTask: API.OperationMethod<
  CancelExportTaskMessage & RegionInput,
  ExportTask,
  CancelExportTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c17, 0) as any as S.Schema<CancelExportTaskMessage>,
  output: __S(608, __c19, 0) as any as S.Schema<ExportTask>,
  errors: [ExportTaskNotFoundFault, InvalidExportTaskStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelExportTask",
  telemetry: TELEMETRY,
  span: "CancelExportTask",
}));

export type CopyDBClusterParameterGroupError =
  | DBParameterGroupAlreadyExistsFault
  | DBParameterGroupNotFoundFault
  | DBParameterGroupQuotaExceededFault
  | CommonErrors;
/**
 * Copies the specified DB cluster parameter group.
 *
 * You can't copy a default DB cluster parameter group. Instead, create a new custom DB cluster parameter group, which copies the default parameters and values for the specified DB cluster parameter group family.
 */
export const copyDBClusterParameterGroup: API.OperationMethod<
  CopyDBClusterParameterGroupMessage & RegionInput,
  CopyDBClusterParameterGroupResult,
  CopyDBClusterParameterGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(640, __c20, 0) as any as S.Schema<CopyDBClusterParameterGroupMessage>,
  output: __S(641, __c20, 1) as any as S.Schema<CopyDBClusterParameterGroupResult>,
  errors: [
    DBParameterGroupAlreadyExistsFault,
    DBParameterGroupNotFoundFault,
    DBParameterGroupQuotaExceededFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CopyDBClusterParameterGroup",
  telemetry: TELEMETRY,
  span: "CopyDBClusterParameterGroup",
}));

export type CopyDBClusterSnapshotError =
  | DBClusterSnapshotAlreadyExistsFault
  | DBClusterSnapshotNotFoundFault
  | InvalidDBClusterSnapshotStateFault
  | InvalidDBClusterStateFault
  | KMSKeyNotAccessibleFault
  | SnapshotQuotaExceededFault
  | CommonErrors;
/**
 * Copies a snapshot of a DB cluster.
 *
 * To copy a DB cluster snapshot from a shared manual DB cluster snapshot, `SourceDBClusterSnapshotIdentifier` must be the Amazon Resource Name (ARN) of the shared DB cluster snapshot.
 *
 * You can copy an encrypted DB cluster snapshot from another Amazon Web Services Region. In that case, the Amazon Web Services Region where you call the `CopyDBClusterSnapshot` operation is the destination Amazon Web Services Region for the encrypted DB cluster snapshot to be copied to. To copy an encrypted DB cluster snapshot from another Amazon Web Services Region, you must provide the following values:
 *
 * - `KmsKeyId` - The Amazon Web Services Key Management System (Amazon Web Services KMS) key identifier for the key to use to encrypt the copy of the DB cluster snapshot in the destination Amazon Web Services Region.
 *
 * - `TargetDBClusterSnapshotIdentifier` - The identifier for the new copy of the DB cluster snapshot in the destination Amazon Web Services Region.
 *
 * - `SourceDBClusterSnapshotIdentifier` - The DB cluster snapshot identifier for the encrypted DB cluster snapshot to be copied. This identifier must be in the ARN format for the source Amazon Web Services Region and is the same value as the `SourceDBClusterSnapshotIdentifier` in the presigned URL.
 *
 * To cancel the copy operation once it is in progress, delete the target DB cluster snapshot identified by `TargetDBClusterSnapshotIdentifier` while that DB cluster snapshot is in "copying" status.
 *
 * For more information on copying encrypted Amazon Aurora DB cluster snapshots from one Amazon Web Services Region to another, see Copying a Snapshot in the *Amazon Aurora User Guide*.
 *
 * For more information on Amazon Aurora DB clusters, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * For more information on Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide*.
 */
export const copyDBClusterSnapshot: API.OperationMethod<
  CopyDBClusterSnapshotMessage & RegionInput,
  CopyDBClusterSnapshotResult,
  CopyDBClusterSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(704, __c22, 0) as any as S.Schema<CopyDBClusterSnapshotMessage>,
  output: __S(705, __c22, 1) as any as S.Schema<CopyDBClusterSnapshotResult>,
  errors: [
    DBClusterSnapshotAlreadyExistsFault,
    DBClusterSnapshotNotFoundFault,
    InvalidDBClusterSnapshotStateFault,
    InvalidDBClusterStateFault,
    KMSKeyNotAccessibleFault,
    SnapshotQuotaExceededFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CopyDBClusterSnapshot",
  telemetry: TELEMETRY,
  span: "CopyDBClusterSnapshot",
}));

export type CopyDBParameterGroupError =
  | DBParameterGroupAlreadyExistsFault
  | DBParameterGroupNotFoundFault
  | DBParameterGroupQuotaExceededFault
  | CommonErrors;
/**
 * Copies the specified DB parameter group.
 *
 * You can't copy a default DB parameter group. Instead, create a new custom DB parameter group, which copies the default parameters and values for the specified DB parameter group family.
 */
export const copyDBParameterGroup: API.OperationMethod<
  CopyDBParameterGroupMessage & RegionInput,
  CopyDBParameterGroupResult,
  CopyDBParameterGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c25, 0) as any as S.Schema<CopyDBParameterGroupMessage>,
  output: __S(801, __c25, 1) as any as S.Schema<CopyDBParameterGroupResult>,
  errors: [
    DBParameterGroupAlreadyExistsFault,
    DBParameterGroupNotFoundFault,
    DBParameterGroupQuotaExceededFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CopyDBParameterGroup",
  telemetry: TELEMETRY,
  span: "CopyDBParameterGroup",
}));

export type CopyDBSnapshotError =
  | CustomAvailabilityZoneNotFoundFault
  | DBSnapshotAlreadyExistsFault
  | DBSnapshotNotFoundFault
  | InvalidDBSnapshotStateFault
  | KMSKeyNotAccessibleFault
  | SnapshotQuotaExceededFault
  | CommonErrors;
/**
 * Copies the specified DB snapshot. The source DB snapshot must be in the `available` state.
 *
 * You can copy a snapshot from one Amazon Web Services Region to another. In that case, the Amazon Web Services Region where you call the `CopyDBSnapshot` operation is the destination Amazon Web Services Region for the DB snapshot copy.
 *
 * This command doesn't apply to RDS Custom.
 *
 * For more information about copying snapshots, see Copying a DB Snapshot in the *Amazon RDS User Guide*.
 */
export const copyDBSnapshot: API.OperationMethod<
  CopyDBSnapshotMessage & RegionInput,
  CopyDBSnapshotResult,
  CopyDBSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(864, __c27, 0) as any as S.Schema<CopyDBSnapshotMessage>,
  output: __S(865, __c27, 1) as any as S.Schema<CopyDBSnapshotResult>,
  errors: [
    CustomAvailabilityZoneNotFoundFault,
    DBSnapshotAlreadyExistsFault,
    DBSnapshotNotFoundFault,
    InvalidDBSnapshotStateFault,
    KMSKeyNotAccessibleFault,
    SnapshotQuotaExceededFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CopyDBSnapshot",
  telemetry: TELEMETRY,
  span: "CopyDBSnapshot",
}));

export type CopyOptionGroupError =
  | OptionGroupAlreadyExistsFault
  | OptionGroupNotFoundFault
  | OptionGroupQuotaExceededFault
  | CommonErrors;
/**
 * Copies the specified option group.
 */
export const copyOptionGroup: API.OperationMethod<
  CopyOptionGroupMessage & RegionInput,
  CopyOptionGroupResult,
  CopyOptionGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1024, __c32, 0) as any as S.Schema<CopyOptionGroupMessage>,
  output: __S(1025, __c32, 1) as any as S.Schema<CopyOptionGroupResult>,
  errors: [OptionGroupAlreadyExistsFault, OptionGroupNotFoundFault, OptionGroupQuotaExceededFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CopyOptionGroup",
  telemetry: TELEMETRY,
  span: "CopyOptionGroup",
}));

export type CreateBlueGreenDeploymentError =
  | BlueGreenDeploymentAlreadyExistsFault
  | DBClusterNotFoundFault
  | DBClusterParameterGroupNotFoundFault
  | DBClusterQuotaExceededFault
  | DBInstanceNotFoundFault
  | DBParameterGroupNotFoundFault
  | InstanceQuotaExceededFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | SourceClusterNotSupportedFault
  | SourceDatabaseNotSupportedFault
  | StorageQuotaExceededFault
  | CommonErrors;
/**
 * Creates a blue/green deployment.
 *
 * A blue/green deployment creates a staging environment that copies the production environment. In a blue/green deployment, the blue environment is the current production environment. The green environment is the staging environment, and it stays in sync with the current production environment.
 *
 * You can make changes to the databases in the green environment without affecting production workloads. For example, you can upgrade the major or minor DB engine version, change database parameters, or make schema changes in the staging environment. You can thoroughly test changes in the green environment. When ready, you can switch over the environments to promote the green environment to be the new production environment. The switchover typically takes under a minute.
 *
 * For more information, see Using Amazon RDS Blue/Green Deployments for database updates in the *Amazon RDS User Guide* and Using Amazon RDS Blue/Green Deployments for database updates in the *Amazon Aurora User Guide*.
 */
export const createBlueGreenDeployment: API.OperationMethod<
  CreateBlueGreenDeploymentRequest & RegionInput,
  CreateBlueGreenDeploymentResponse,
  CreateBlueGreenDeploymentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1154, __c36, 2) as any as S.Schema<CreateBlueGreenDeploymentRequest>,
  output: __S(1155, __c36, 3) as any as S.Schema<CreateBlueGreenDeploymentResponse>,
  errors: [
    BlueGreenDeploymentAlreadyExistsFault,
    DBClusterNotFoundFault,
    DBClusterParameterGroupNotFoundFault,
    DBClusterQuotaExceededFault,
    DBInstanceNotFoundFault,
    DBParameterGroupNotFoundFault,
    InstanceQuotaExceededFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
    SourceClusterNotSupportedFault,
    SourceDatabaseNotSupportedFault,
    StorageQuotaExceededFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateBlueGreenDeployment",
  telemetry: TELEMETRY,
  span: "CreateBlueGreenDeployment",
}));

export type CreateBranchError =
  | BranchAlreadyExistsFault
  | BranchNotFoundFault
  | BranchQuotaExceededFault
  | DBClusterNotFoundFault
  | InsufficientCapacityFault
  | InvalidBranchSourceFault
  | InvalidBranchStateFault
  | InvalidDBClusterStateFault
  | InvalidVPCNetworkStateFault
  | BranchSourceHasNoWriter
  | BranchSourceDataApiEnabled
  | CommonErrors;
/**
 * Creates a branch of an Amazon Aurora PostgreSQL DB cluster, called the root DB cluster of the branch. Amazon Relational Database Service (Amazon RDS) creates the branch as an isolated, writable copy of the DB cluster with its own endpoint, for development and testing.
 *
 * Every branch has a time to live (TTL). When the TTL ends, Amazon RDS deletes the branch.
 *
 * A DB cluster can have up to 50 branches, or up to 10 branches for a free plan account. Branches that are being deleted count toward this quota. For the quota on branches per account, see Quotas for Amazon Aurora in the *Amazon Aurora User Guide*.
 *
 * CreateBranch returns the branch with the status `creating`.
 */
export const createBranch: API.OperationMethod<
  CreateBranchMessage & RegionInput,
  CreateBranchResult,
  CreateBranchError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1216, __c38, 0) as any as S.Schema<CreateBranchMessage>,
  output: __S(1217, __c38, 1) as any as S.Schema<CreateBranchResult>,
  errors: [
    BranchAlreadyExistsFault,
    BranchNotFoundFault,
    BranchQuotaExceededFault,
    DBClusterNotFoundFault,
    InsufficientCapacityFault,
    InvalidBranchSourceFault,
    InvalidBranchStateFault,
    InvalidDBClusterStateFault,
    InvalidVPCNetworkStateFault,
    BranchSourceHasNoWriter,
    BranchSourceDataApiEnabled,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateBranch",
  telemetry: TELEMETRY,
  span: "CreateBranch",
}));

export type CreateCustomDBEngineVersionError =
  | CreateCustomDBEngineVersionFault
  | CustomDBEngineVersionAlreadyExistsFault
  | CustomDBEngineVersionNotFoundFault
  | CustomDBEngineVersionQuotaExceededFault
  | Ec2ImagePropertiesNotSupportedFault
  | InvalidCustomDBEngineVersionStateFault
  | KMSKeyNotAccessibleFault
  | CommonErrors;
/**
 * Creates a custom DB engine version (CEV).
 */
export const createCustomDBEngineVersion: API.OperationMethod<
  CreateCustomDBEngineVersionMessage & RegionInput,
  DBEngineVersion,
  CreateCustomDBEngineVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1280, __c40, 0) as any as S.Schema<CreateCustomDBEngineVersionMessage>,
  output: __S(1417, __c44, 9) as any as S.Schema<DBEngineVersion>,
  errors: [
    CreateCustomDBEngineVersionFault,
    CustomDBEngineVersionAlreadyExistsFault,
    CustomDBEngineVersionNotFoundFault,
    CustomDBEngineVersionQuotaExceededFault,
    Ec2ImagePropertiesNotSupportedFault,
    InvalidCustomDBEngineVersionStateFault,
    KMSKeyNotAccessibleFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateCustomDBEngineVersion",
  telemetry: TELEMETRY,
  span: "CreateCustomDBEngineVersion",
}));

export type CreateDataGroupError =
  | DataGroupEndpointAlreadyExistsFault
  | DataGroupEndpointNameRequiredFault
  | DataGroupEndpointQuotaExceededFault
  | DataGroupNameInUseFault
  | DataGroupQuotaExceededFault
  | DBClusterNotFoundFault
  | InvalidDBClusterStateFault
  | KMSKeyNotAccessibleFault
  | CommonErrors;
/**
 * Creates a data group in an Aurora DB cluster. A data group is a container for one or more databases in an Aurora DB cluster that you manage as a single unit.
 *
 * Creating a data group is asynchronous. The data group has the status `creating` until it becomes `active`.
 */
export const createDataGroup: API.OperationMethod<
  CreateDataGroupMessage & RegionInput,
  CreateDataGroupResult,
  CreateDataGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1440, __c45, 0) as any as S.Schema<CreateDataGroupMessage>,
  output: __S(1441, __c45, 1) as any as S.Schema<CreateDataGroupResult>,
  errors: [
    DataGroupEndpointAlreadyExistsFault,
    DataGroupEndpointNameRequiredFault,
    DataGroupEndpointQuotaExceededFault,
    DataGroupNameInUseFault,
    DataGroupQuotaExceededFault,
    DBClusterNotFoundFault,
    InvalidDBClusterStateFault,
    KMSKeyNotAccessibleFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDataGroup",
  telemetry: TELEMETRY,
  span: "CreateDataGroup",
}));

export type CreateDBCapacityReservationError =
  | DBCapacityReservationAlreadyExistsFault
  | DBCapacityReservationUnsupportedFault
  | InstanceQuotaExceededFault
  | InsufficientDBInstanceCapacityFault
  | CommonErrors;
/**
 * Creates a DB capacity reservation. A DB capacity reservation reserves compute and memory capacity for DB instances of one DB instance class and one database engine. Amazon RDS reserves that capacity in each Availability Zone that you specify.
 *
 * Amazon RDS reserves the same amount of capacity in every Availability Zone in the request. You set that amount with `CapacityPerAvailabilityZone`, and you set the Availability Zones with `AvailabilityZones`. The total reserved capacity is `CapacityPerAvailabilityZone` multiplied by the number of Availability Zones.
 *
 * Specify `StartDate` and `CommitmentDuration` together to create a future-dated reservation. A future-dated reservation reserves capacity for a period that starts later. Amazon RDS holds that capacity for the length of the commitment.
 *
 * A future-dated reservation has the following additional constraints:
 *
 * - `DBInstanceClass` must be a `db.c`, `db.m`, `db.r`, `db.t`, or `db.x` DB instance class. The letter after `db.` gives the DB instance class family. For example, `db.x2g.xlarge` qualifies, and `db.z1d.xlarge` doesn't.
 *
 * - If `DBInstanceClass` is a `db.m` or `db.r` DB instance class, it must be from generation 7 or later. The digit after the family letter gives the generation. For example, `db.m7g.xlarge` qualifies, and `db.m5.xlarge` doesn't. A `db.c`, `db.t`, or `db.x` DB instance class has no generation requirement.
 *
 * - The reserved capacity must total at least 32 vCPUs in each Availability Zone. Multiply `CapacityPerAvailabilityZone` by the number of vCPUs of the DB instance class. The product must be 32 or more.
 *
 * - `CommitmentDuration` must be at least 14 days. For a `db.x` DB instance class, it must be at least 84 days.
 *
 * - `StartDate` must be from 5 to 120 days in the future.
 *
 * Therefore, a DB instance class with 2 vCPUs needs a `CapacityPerAvailabilityZone` of 16 or more, a class with 4 vCPUs needs 8 or more, a class with 8 vCPUs needs 4 or more, and a class with 16 vCPUs needs 2 or more. For the number of vCPUs of each DB instance class, see DB instance classes in the *Amazon RDS User Guide*.
 *
 * You can't modify a future-dated reservation before it starts. You can't cancel a future-dated reservation in the `scheduled` state. You can't cancel a reservation in the `active` state during its capacity commitment. Therefore, you can't cancel a future-dated reservation from the time that Amazon RDS schedules it until the commitment ends.
 */
export const createDBCapacityReservation: API.OperationMethod<
  CreateDBCapacityReservationRequest & RegionInput,
  CreateDBCapacityReservationResponse,
  CreateDBCapacityReservationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1536, __c48, 0) as any as S.Schema<CreateDBCapacityReservationRequest>,
  output: __S(1537, __c48, 1) as any as S.Schema<CreateDBCapacityReservationResponse>,
  errors: [
    DBCapacityReservationAlreadyExistsFault,
    DBCapacityReservationUnsupportedFault,
    InstanceQuotaExceededFault,
    InsufficientDBInstanceCapacityFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDBCapacityReservation",
  telemetry: TELEMETRY,
  span: "CreateDBCapacityReservation",
}));

export type CreateDBClusterError =
  | DBClusterAlreadyExistsFault
  | DBClusterNotFoundFault
  | DBClusterParameterGroupNotFoundFault
  | DBClusterQuotaExceededFault
  | DBClusterRoleQuotaExceededFault
  | DBInstanceNotFoundFault
  | DBSubnetGroupDoesNotCoverEnoughAZs
  | DBSubnetGroupNotFoundFault
  | DomainNotFoundFault
  | GlobalClusterNotFoundFault
  | InsufficientDBInstanceCapacityFault
  | InsufficientStorageClusterCapacityFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | InvalidDBSubnetGroupFault
  | InvalidDBSubnetGroupStateFault
  | InvalidGlobalClusterStateFault
  | InvalidSubnet
  | InvalidVPCNetworkStateFault
  | KMSKeyNotAccessibleFault
  | NetworkTypeNotSupported
  | OptionGroupNotFoundFault
  | StorageQuotaExceededFault
  | StorageTypeNotSupportedFault
  | VpcEncryptionControlViolationException
  | InvalidParameterCombination
  | InvalidParameterValue
  | CommonErrors;
/**
 * Creates a new Amazon Aurora DB cluster or Multi-AZ DB cluster.
 *
 * If you create an Aurora DB cluster, the request creates an empty cluster. You must explicitly create the writer instance for your DB cluster using the CreateDBInstance operation. If you create a Multi-AZ DB cluster, the request creates a writer and two reader DB instances for you, each in a different Availability Zone.
 *
 * You can use the `ReplicationSourceIdentifier` parameter to create an Amazon Aurora DB cluster as a read replica of another DB cluster or Amazon RDS for MySQL or PostgreSQL DB instance. For more information about Amazon Aurora, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * You can also use the `ReplicationSourceIdentifier` parameter to create a Multi-AZ DB cluster read replica with an RDS for MySQL or PostgreSQL DB instance as the source. For more information about Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide*.
 *
 * You can use the `WithExpressConfiguration` parameter to create an Aurora DB Cluster with express configuration and create cluster in seconds. Express configuration provides a cluster with a writer instance and feature specific values set to all other input parameters of this API.
 *
 * To create an Aurora PostgreSQL DB cluster without VPC networking, see `EnableVPCNetworking`.
 *
 * You can use the `AssociatedRoles` parameter to associate one or more Amazon Web Services Identity and Access Management (IAM) roles with an Aurora DB cluster. Each associated role lets the DB cluster access other Amazon Web Services on your behalf, such as Amazon S3 for data import and export, or Amazon Web Services Lambda for invoking functions.
 */
export const createDBCluster: API.OperationMethod<
  CreateDBClusterMessage & RegionInput,
  CreateDBClusterResult,
  CreateDBClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1568, __c49, 0) as any as S.Schema<CreateDBClusterMessage>,
  output: __S(1569, __c49, 1) as any as S.Schema<CreateDBClusterResult>,
  errors: [
    DBClusterAlreadyExistsFault,
    DBClusterNotFoundFault,
    DBClusterParameterGroupNotFoundFault,
    DBClusterQuotaExceededFault,
    DBClusterRoleQuotaExceededFault,
    DBInstanceNotFoundFault,
    DBSubnetGroupDoesNotCoverEnoughAZs,
    DBSubnetGroupNotFoundFault,
    DomainNotFoundFault,
    GlobalClusterNotFoundFault,
    InsufficientDBInstanceCapacityFault,
    InsufficientStorageClusterCapacityFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
    InvalidDBSubnetGroupFault,
    InvalidDBSubnetGroupStateFault,
    InvalidGlobalClusterStateFault,
    InvalidSubnet,
    InvalidVPCNetworkStateFault,
    KMSKeyNotAccessibleFault,
    NetworkTypeNotSupported,
    OptionGroupNotFoundFault,
    StorageQuotaExceededFault,
    StorageTypeNotSupportedFault,
    VpcEncryptionControlViolationException,
    InvalidParameterCombination,
    InvalidParameterValue,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDBCluster",
  telemetry: TELEMETRY,
  span: "CreateDBCluster",
}));

export type CreateDBClusterEndpointError =
  | DBClusterEndpointAlreadyExistsFault
  | DBClusterEndpointQuotaExceededFault
  | DBClusterNotFoundFault
  | DBInstanceNotFoundFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | CommonErrors;
/**
 * Creates a new custom endpoint and associates it with an Amazon Aurora DB cluster.
 *
 * This action applies only to Aurora DB clusters.
 */
export const createDBClusterEndpoint: API.OperationMethod<
  CreateDBClusterEndpointMessage & RegionInput,
  DBClusterEndpoint,
  CreateDBClusterEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1824, __c57, 0) as any as S.Schema<CreateDBClusterEndpointMessage>,
  output: __S(1856, __c58, 0) as any as S.Schema<DBClusterEndpoint>,
  errors: [
    DBClusterEndpointAlreadyExistsFault,
    DBClusterEndpointQuotaExceededFault,
    DBClusterNotFoundFault,
    DBInstanceNotFoundFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDBClusterEndpoint",
  telemetry: TELEMETRY,
  span: "CreateDBClusterEndpoint",
}));

export type CreateDBClusterGroupError =
  | DBClusterGroupAlreadyExistsFault
  | DBClusterGroupQuotaExceededFault
  | InsufficientAvailableIPsInSubnetFault
  | InvalidSubnet
  | CommonErrors;
/**
 * Creates a DB cluster group. A DB cluster group is a set of Aurora DB clusters that Amazon RDS backs up, restores, and upgrades together. After you create a DB cluster group, use `AddDBClusterToDBClusterGroup` to add DB clusters to it.
 */
export const createDBClusterGroup: API.OperationMethod<
  CreateDBClusterGroupMessage & RegionInput,
  CreateDBClusterGroupResult,
  CreateDBClusterGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1888, __c59, 0) as any as S.Schema<CreateDBClusterGroupMessage>,
  output: __S(1889, __c59, 1) as any as S.Schema<CreateDBClusterGroupResult>,
  errors: [
    DBClusterGroupAlreadyExistsFault,
    DBClusterGroupQuotaExceededFault,
    InsufficientAvailableIPsInSubnetFault,
    InvalidSubnet,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDBClusterGroup",
  telemetry: TELEMETRY,
  span: "CreateDBClusterGroup",
}));

export type CreateDBClusterGroupSnapshotError =
  | DBClusterGroupNotFoundFault
  | DBClusterGroupSnapshotAlreadyExistsFault
  | DBClusterGroupSnapshotQuotaExceededFault
  | InvalidDBClusterGroupStateFault
  | CommonErrors;
/**
 * Creates a snapshot of a DB cluster group. The snapshot contains a consistent snapshot of each member DB cluster.
 */
export const createDBClusterGroupSnapshot: API.OperationMethod<
  CreateDBClusterGroupSnapshotMessage & RegionInput,
  CreateDBClusterGroupSnapshotResult,
  CreateDBClusterGroupSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2016, __c63, 0) as any as S.Schema<CreateDBClusterGroupSnapshotMessage>,
  output: __S(2017, __c63, 1) as any as S.Schema<CreateDBClusterGroupSnapshotResult>,
  errors: [
    DBClusterGroupNotFoundFault,
    DBClusterGroupSnapshotAlreadyExistsFault,
    DBClusterGroupSnapshotQuotaExceededFault,
    InvalidDBClusterGroupStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDBClusterGroupSnapshot",
  telemetry: TELEMETRY,
  span: "CreateDBClusterGroupSnapshot",
}));

export type CreateDBClusterParameterGroupError =
  | DBParameterGroupAlreadyExistsFault
  | DBParameterGroupQuotaExceededFault
  | CommonErrors;
/**
 * Creates a new DB cluster parameter group.
 *
 * Parameters in a DB cluster parameter group apply to all of the instances in a DB cluster.
 *
 * A DB cluster parameter group is initially created with the default parameters for the database engine used by instances in the DB cluster. To provide custom values for any of the parameters, you must modify the group after creating it using `ModifyDBClusterParameterGroup`. Once you've created a DB cluster parameter group, you need to associate it with your DB cluster using `ModifyDBCluster`.
 *
 * When you associate a new DB cluster parameter group with a running Aurora DB cluster, reboot the DB instances in the DB cluster without failover for the new DB cluster parameter group and associated settings to take effect.
 *
 * When you associate a new DB cluster parameter group with a running Multi-AZ DB cluster, reboot the DB cluster without failover for the new DB cluster parameter group and associated settings to take effect.
 *
 * After you create a DB cluster parameter group, you should wait at least 5 minutes before creating your first DB cluster that uses that DB cluster parameter group as the default parameter group. This allows Amazon RDS to fully complete the create action before the DB cluster parameter group is used as the default for a new DB cluster. This is especially important for parameters that are critical when creating the default database for a DB cluster, such as the character set for the default database defined by the `character_set_database` parameter. You can use the *Parameter Groups* option of the Amazon RDS console or the `DescribeDBClusterParameters` operation to verify that your DB cluster parameter group has been created or modified.
 *
 * For more information on Amazon Aurora, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * For more information on Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide*.
 */
export const createDBClusterParameterGroup: API.OperationMethod<
  CreateDBClusterParameterGroupMessage & RegionInput,
  CreateDBClusterParameterGroupResult,
  CreateDBClusterParameterGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2080, __c65, 0) as any as S.Schema<CreateDBClusterParameterGroupMessage>,
  output: __S(2081, __c65, 1) as any as S.Schema<CreateDBClusterParameterGroupResult>,
  errors: [DBParameterGroupAlreadyExistsFault, DBParameterGroupQuotaExceededFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDBClusterParameterGroup",
  telemetry: TELEMETRY,
  span: "CreateDBClusterParameterGroup",
}));

export type CreateDBClusterSnapshotError =
  | DBClusterNotFoundFault
  | DBClusterSnapshotAlreadyExistsFault
  | InvalidDBClusterSnapshotStateFault
  | InvalidDBClusterStateFault
  | SnapshotQuotaExceededFault
  | CommonErrors;
/**
 * Creates a snapshot of a DB cluster.
 *
 * For more information on Amazon Aurora, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * For more information on Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide*.
 */
export const createDBClusterSnapshot: API.OperationMethod<
  CreateDBClusterSnapshotMessage & RegionInput,
  CreateDBClusterSnapshotResult,
  CreateDBClusterSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2112, __c66, 0) as any as S.Schema<CreateDBClusterSnapshotMessage>,
  output: __S(2113, __c66, 1) as any as S.Schema<CreateDBClusterSnapshotResult>,
  errors: [
    DBClusterNotFoundFault,
    DBClusterSnapshotAlreadyExistsFault,
    InvalidDBClusterSnapshotStateFault,
    InvalidDBClusterStateFault,
    SnapshotQuotaExceededFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDBClusterSnapshot",
  telemetry: TELEMETRY,
  span: "CreateDBClusterSnapshot",
}));

export type CreateDBInstanceError =
  | AuthorizationNotFoundFault
  | BackupPolicyNotFoundFault
  | CertificateNotFoundFault
  | DBCapacityReservationNotFoundFault
  | DBClusterNotFoundFault
  | DBInstanceAlreadyExistsFault
  | DBParameterGroupNotFoundFault
  | DBSecurityGroupNotFoundFault
  | DBSubnetGroupDoesNotCoverEnoughAZs
  | DBSubnetGroupNotFoundFault
  | DomainNotFoundFault
  | InstanceQuotaExceededFault
  | InsufficientDBInstanceCapacityFault
  | InvalidDBCapacityReservationStateFault
  | InvalidDBClusterStateFault
  | InvalidSubnet
  | InvalidVPCNetworkStateFault
  | KMSKeyNotAccessibleFault
  | NetworkTypeNotSupported
  | OptionGroupNotFoundFault
  | ProvisionedIopsNotAvailableInAZFault
  | StorageQuotaExceededFault
  | StorageTypeNotSupportedFault
  | TenantDatabaseQuotaExceededFault
  | VpcEncryptionControlViolationException
  | InvalidParameterCombination
  | InvalidParameterValue
  | CommonErrors;
/**
 * Creates a new DB instance.
 *
 * The new DB instance can be an RDS DB instance, or it can be a DB instance in an Aurora DB cluster. For an Aurora DB cluster, you can call this operation multiple times to add more than one DB instance to the cluster.
 *
 * For more information about creating an RDS DB instance, see Creating an Amazon RDS DB instance in the *Amazon RDS User Guide*.
 *
 * For more information about creating a DB instance in an Aurora DB cluster, see Creating an Amazon Aurora DB cluster in the *Amazon Aurora User Guide*.
 */
export const createDBInstance: API.OperationMethod<
  CreateDBInstanceMessage & RegionInput,
  CreateDBInstanceResult,
  CreateDBInstanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2144, __c67, 0) as any as S.Schema<CreateDBInstanceMessage>,
  output: __S(2145, __c67, 1) as any as S.Schema<CreateDBInstanceResult>,
  errors: [
    AuthorizationNotFoundFault,
    BackupPolicyNotFoundFault,
    CertificateNotFoundFault,
    DBCapacityReservationNotFoundFault,
    DBClusterNotFoundFault,
    DBInstanceAlreadyExistsFault,
    DBParameterGroupNotFoundFault,
    DBSecurityGroupNotFoundFault,
    DBSubnetGroupDoesNotCoverEnoughAZs,
    DBSubnetGroupNotFoundFault,
    DomainNotFoundFault,
    InstanceQuotaExceededFault,
    InsufficientDBInstanceCapacityFault,
    InvalidDBCapacityReservationStateFault,
    InvalidDBClusterStateFault,
    InvalidSubnet,
    InvalidVPCNetworkStateFault,
    KMSKeyNotAccessibleFault,
    NetworkTypeNotSupported,
    OptionGroupNotFoundFault,
    ProvisionedIopsNotAvailableInAZFault,
    StorageQuotaExceededFault,
    StorageTypeNotSupportedFault,
    TenantDatabaseQuotaExceededFault,
    VpcEncryptionControlViolationException,
    InvalidParameterCombination,
    InvalidParameterValue,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDBInstance",
  telemetry: TELEMETRY,
  span: "CreateDBInstance",
}));

export type CreateDBInstanceReadReplicaError =
  | CertificateNotFoundFault
  | DBCapacityReservationNotFoundFault
  | DBClusterNotFoundFault
  | DBInstanceAlreadyExistsFault
  | DBInstanceNotFoundFault
  | DBParameterGroupNotFoundFault
  | DBSecurityGroupNotFoundFault
  | DBSubnetGroupDoesNotCoverEnoughAZs
  | DBSubnetGroupNotAllowedFault
  | DBSubnetGroupNotFoundFault
  | DomainNotFoundFault
  | InstanceQuotaExceededFault
  | InsufficientDBInstanceCapacityFault
  | InvalidDBCapacityReservationStateFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | InvalidDBSubnetGroupFault
  | InvalidSubnet
  | InvalidVPCNetworkStateFault
  | KMSKeyNotAccessibleFault
  | NetworkTypeNotSupported
  | OptionGroupNotFoundFault
  | ProvisionedIopsNotAvailableInAZFault
  | StorageQuotaExceededFault
  | StorageTypeNotSupportedFault
  | TenantDatabaseQuotaExceededFault
  | VpcEncryptionControlViolationException
  | CommonErrors;
/**
 * Creates a new DB instance that acts as a read replica for an existing source DB instance or Multi-AZ DB cluster. You can create a read replica for a DB instance running Db2, MariaDB, MySQL, Oracle, PostgreSQL, or SQL Server. You can create a read replica for a Multi-AZ DB cluster running MySQL or PostgreSQL. For more information, see Working with read replicas and Migrating from a Multi-AZ DB cluster to a DB instance using a read replica in the *Amazon RDS User Guide*.
 *
 * Amazon Aurora doesn't support this operation. To create a DB instance for an Aurora DB cluster, use the `CreateDBInstance` operation.
 *
 * RDS creates read replicas with backups disabled. All other attributes (including DB security groups and DB parameter groups) are inherited from the source DB instance or cluster, except as specified.
 *
 * Your source DB instance or cluster must have backup retention enabled.
 */
export const createDBInstanceReadReplica: API.OperationMethod<
  CreateDBInstanceReadReplicaMessage & RegionInput,
  CreateDBInstanceReadReplicaResult,
  CreateDBInstanceReadReplicaError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2336, __c73, 0) as any as S.Schema<CreateDBInstanceReadReplicaMessage>,
  output: __S(2337, __c73, 1) as any as S.Schema<CreateDBInstanceReadReplicaResult>,
  errors: [
    CertificateNotFoundFault,
    DBCapacityReservationNotFoundFault,
    DBClusterNotFoundFault,
    DBInstanceAlreadyExistsFault,
    DBInstanceNotFoundFault,
    DBParameterGroupNotFoundFault,
    DBSecurityGroupNotFoundFault,
    DBSubnetGroupDoesNotCoverEnoughAZs,
    DBSubnetGroupNotAllowedFault,
    DBSubnetGroupNotFoundFault,
    DomainNotFoundFault,
    InstanceQuotaExceededFault,
    InsufficientDBInstanceCapacityFault,
    InvalidDBCapacityReservationStateFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
    InvalidDBSubnetGroupFault,
    InvalidSubnet,
    InvalidVPCNetworkStateFault,
    KMSKeyNotAccessibleFault,
    NetworkTypeNotSupported,
    OptionGroupNotFoundFault,
    ProvisionedIopsNotAvailableInAZFault,
    StorageQuotaExceededFault,
    StorageTypeNotSupportedFault,
    TenantDatabaseQuotaExceededFault,
    VpcEncryptionControlViolationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDBInstanceReadReplica",
  telemetry: TELEMETRY,
  span: "CreateDBInstanceReadReplica",
}));

export type CreateDBParameterGroupError =
  | DBParameterGroupAlreadyExistsFault
  | DBParameterGroupQuotaExceededFault
  | CommonErrors;
/**
 * Creates a new DB parameter group.
 *
 * A DB parameter group is initially created with the default parameters for the database engine used by the DB instance. To provide custom values for any of the parameters, you must modify the group after creating it using `ModifyDBParameterGroup`. Once you've created a DB parameter group, you need to associate it with your DB instance using `ModifyDBInstance`. When you associate a new DB parameter group with a running DB instance, you need to reboot the DB instance without failover for the new DB parameter group and associated settings to take effect.
 *
 * This command doesn't apply to RDS Custom.
 */
export const createDBParameterGroup: API.OperationMethod<
  CreateDBParameterGroupMessage & RegionInput,
  CreateDBParameterGroupResult,
  CreateDBParameterGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2368, __c74, 0) as any as S.Schema<CreateDBParameterGroupMessage>,
  output: __S(2369, __c74, 1) as any as S.Schema<CreateDBParameterGroupResult>,
  errors: [DBParameterGroupAlreadyExistsFault, DBParameterGroupQuotaExceededFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDBParameterGroup",
  telemetry: TELEMETRY,
  span: "CreateDBParameterGroup",
}));

export type CreateDBProxyError =
  | DBProxyAlreadyExistsFault
  | DBProxyQuotaExceededFault
  | InvalidSubnet
  | CommonErrors;
/**
 * Creates a new DB proxy.
 */
export const createDBProxy: API.OperationMethod<
  CreateDBProxyRequest & RegionInput,
  CreateDBProxyResponse,
  CreateDBProxyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2400, __c75, 0) as any as S.Schema<CreateDBProxyRequest>,
  output: __S(2401, __c75, 1) as any as S.Schema<CreateDBProxyResponse>,
  errors: [DBProxyAlreadyExistsFault, DBProxyQuotaExceededFault, InvalidSubnet],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDBProxy",
  telemetry: TELEMETRY,
  span: "CreateDBProxy",
}));

export type CreateDBProxyEndpointError =
  | DBProxyEndpointAlreadyExistsFault
  | DBProxyEndpointQuotaExceededFault
  | DBProxyNotFoundFault
  | InvalidDBProxyStateFault
  | InvalidSubnet
  | CommonErrors;
/**
 * Creates a `DBProxyEndpoint`. Only applies to proxies that are associated with Aurora DB clusters. You can use DB proxy endpoints to specify read/write or read-only access to the DB cluster. You can also use DB proxy endpoints to access a DB proxy through a different VPC than the proxy's default VPC.
 */
export const createDBProxyEndpoint: API.OperationMethod<
  CreateDBProxyEndpointRequest & RegionInput,
  CreateDBProxyEndpointResponse,
  CreateDBProxyEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2496, __c78, 0) as any as S.Schema<CreateDBProxyEndpointRequest>,
  output: __S(2497, __c78, 1) as any as S.Schema<CreateDBProxyEndpointResponse>,
  errors: [
    DBProxyEndpointAlreadyExistsFault,
    DBProxyEndpointQuotaExceededFault,
    DBProxyNotFoundFault,
    InvalidDBProxyStateFault,
    InvalidSubnet,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDBProxyEndpoint",
  telemetry: TELEMETRY,
  span: "CreateDBProxyEndpoint",
}));

export type CreateDBSecurityGroupError =
  | DBSecurityGroupAlreadyExistsFault
  | DBSecurityGroupNotSupportedFault
  | DBSecurityGroupQuotaExceededFault
  | CommonErrors;
/**
 * Creates a new DB security group. DB security groups control access to a DB instance.
 *
 * A DB security group controls access to EC2-Classic DB instances that are not in a VPC.
 *
 * EC2-Classic was retired on August 15, 2022. If you haven't migrated from EC2-Classic to a VPC, we recommend that you migrate as soon as possible. For more information, see Migrate from EC2-Classic to a VPC in the *Amazon EC2 User Guide*, the blog EC2-Classic Networking is Retiring - Here's How to Prepare, and Moving a DB instance not in a VPC into a VPC in the *Amazon RDS User Guide*.
 */
export const createDBSecurityGroup: API.OperationMethod<
  CreateDBSecurityGroupMessage & RegionInput,
  CreateDBSecurityGroupResult,
  CreateDBSecurityGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2560, __c80, 0) as any as S.Schema<CreateDBSecurityGroupMessage>,
  output: __S(2561, __c80, 1) as any as S.Schema<CreateDBSecurityGroupResult>,
  errors: [
    DBSecurityGroupAlreadyExistsFault,
    DBSecurityGroupNotSupportedFault,
    DBSecurityGroupQuotaExceededFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDBSecurityGroup",
  telemetry: TELEMETRY,
  span: "CreateDBSecurityGroup",
}));

export type CreateDBShardGroupError =
  | DBClusterNotFoundFault
  | DBShardGroupAlreadyExistsFault
  | InvalidDBClusterStateFault
  | InvalidVPCNetworkStateFault
  | MaxDBShardGroupLimitReached
  | NetworkTypeNotSupported
  | UnsupportedDBEngineVersionFault
  | CommonErrors;
/**
 * Creates a new DB shard group for Aurora Limitless Database. You must enable Aurora Limitless Database to create a DB shard group.
 *
 * Valid for: Aurora DB clusters only
 */
export const createDBShardGroup: API.OperationMethod<
  CreateDBShardGroupMessage & RegionInput,
  DBShardGroup,
  CreateDBShardGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2592, __c81, 0) as any as S.Schema<CreateDBShardGroupMessage>,
  output: __S(2624, __c82, 0) as any as S.Schema<DBShardGroup>,
  errors: [
    DBClusterNotFoundFault,
    DBShardGroupAlreadyExistsFault,
    InvalidDBClusterStateFault,
    InvalidVPCNetworkStateFault,
    MaxDBShardGroupLimitReached,
    NetworkTypeNotSupported,
    UnsupportedDBEngineVersionFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDBShardGroup",
  telemetry: TELEMETRY,
  span: "CreateDBShardGroup",
}));

export type CreateDBSnapshotError =
  | DBInstanceNotFoundFault
  | DBSnapshotAlreadyExistsFault
  | InvalidDBInstanceStateFault
  | SnapshotQuotaExceededFault
  | CommonErrors;
/**
 * Creates a snapshot of a DB instance. The source DB instance must be in the `available` or `storage-optimization` state.
 */
export const createDBSnapshot: API.OperationMethod<
  CreateDBSnapshotMessage & RegionInput,
  CreateDBSnapshotResult,
  CreateDBSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2656, __c83, 0) as any as S.Schema<CreateDBSnapshotMessage>,
  output: __S(2657, __c83, 1) as any as S.Schema<CreateDBSnapshotResult>,
  errors: [
    DBInstanceNotFoundFault,
    DBSnapshotAlreadyExistsFault,
    InvalidDBInstanceStateFault,
    SnapshotQuotaExceededFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDBSnapshot",
  telemetry: TELEMETRY,
  span: "CreateDBSnapshot",
}));

export type CreateDBSubnetGroupError =
  | DBSubnetGroupAlreadyExistsFault
  | DBSubnetGroupDoesNotCoverEnoughAZs
  | DBSubnetGroupQuotaExceededFault
  | DBSubnetQuotaExceededFault
  | InvalidSubnet
  | CommonErrors;
/**
 * Creates a new DB subnet group. DB subnet groups must contain at least one subnet in at least two AZs in the Amazon Web Services Region.
 */
export const createDBSubnetGroup: API.OperationMethod<
  CreateDBSubnetGroupMessage & RegionInput,
  CreateDBSubnetGroupResult,
  CreateDBSubnetGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2688, __c84, 0) as any as S.Schema<CreateDBSubnetGroupMessage>,
  output: __S(2689, __c84, 1) as any as S.Schema<CreateDBSubnetGroupResult>,
  errors: [
    DBSubnetGroupAlreadyExistsFault,
    DBSubnetGroupDoesNotCoverEnoughAZs,
    DBSubnetGroupQuotaExceededFault,
    DBSubnetQuotaExceededFault,
    InvalidSubnet,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDBSubnetGroup",
  telemetry: TELEMETRY,
  span: "CreateDBSubnetGroup",
}));

export type CreateEventSubscriptionError =
  | EventSubscriptionQuotaExceededFault
  | SNSInvalidTopicFault
  | SNSNoAuthorizationFault
  | SNSTopicArnNotFoundFault
  | SourceNotFoundFault
  | SubscriptionAlreadyExistFault
  | SubscriptionCategoryNotFoundFault
  | CommonErrors;
/**
 * Creates an RDS event notification subscription. This operation requires a topic Amazon Resource Name (ARN) created by either the RDS console, the SNS console, or the SNS API. To obtain an ARN with SNS, you must create a topic in Amazon SNS and subscribe to the topic. The ARN is displayed in the SNS console.
 *
 * You can specify the type of source (`SourceType`) that you want to be notified of and provide a list of RDS sources (`SourceIds`) that triggers the events. You can also provide a list of event categories (`EventCategories`) for events that you want to be notified of. For example, you can specify `SourceType` = `db-instance`, `SourceIds` = `mydbinstance1`, `mydbinstance2` and `EventCategories` = `Availability`, `Backup`.
 *
 * If you specify both the `SourceType` and `SourceIds`, such as `SourceType` = `db-instance` and `SourceIds` = `myDBInstance1`, you are notified of all the `db-instance` events for the specified source. If you specify a `SourceType` but do not specify `SourceIds`, you receive notice of the events for that source type for all your RDS sources. If you don't specify either the SourceType or the `SourceIds`, you are notified of events generated from all RDS sources belonging to your customer account.
 *
 * For more information about subscribing to an event for RDS DB engines, see Subscribing to Amazon RDS event notification in the *Amazon RDS User Guide*.
 *
 * For more information about subscribing to an event for Aurora DB engines, see Subscribing to Amazon RDS event notification in the *Amazon Aurora User Guide*.
 */
export const createEventSubscription: API.OperationMethod<
  CreateEventSubscriptionMessage & RegionInput,
  CreateEventSubscriptionResult,
  CreateEventSubscriptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2720, __c85, 0) as any as S.Schema<CreateEventSubscriptionMessage>,
  output: __S(2721, __c85, 1) as any as S.Schema<CreateEventSubscriptionResult>,
  errors: [
    EventSubscriptionQuotaExceededFault,
    SNSInvalidTopicFault,
    SNSNoAuthorizationFault,
    SNSTopicArnNotFoundFault,
    SourceNotFoundFault,
    SubscriptionAlreadyExistFault,
    SubscriptionCategoryNotFoundFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateEventSubscription",
  telemetry: TELEMETRY,
  span: "CreateEventSubscription",
}));

export type CreateGlobalClusterError =
  | DBClusterNotFoundFault
  | GlobalClusterAlreadyExistsFault
  | GlobalClusterQuotaExceededFault
  | InvalidDBClusterStateFault
  | InvalidDBShardGroupStateFault
  | ResourceNotFoundFault
  | CommonErrors;
/**
 * Creates an Aurora global database spread across multiple Amazon Web Services Regions. The global database contains a single primary cluster with read-write capability, and a read-only secondary cluster that receives data from the primary cluster through high-speed replication performed by the Aurora storage subsystem.
 *
 * You can create a global database that is initially empty, and then create the primary and secondary DB clusters in the global database. Or you can specify an existing Aurora cluster during the create operation, and this cluster becomes the primary cluster of the global database.
 *
 * This operation applies only to Aurora DB clusters.
 */
export const createGlobalCluster: API.OperationMethod<
  CreateGlobalClusterMessage & RegionInput,
  CreateGlobalClusterResult,
  CreateGlobalClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2752, __c86, 0) as any as S.Schema<CreateGlobalClusterMessage>,
  output: __S(2753, __c86, 1) as any as S.Schema<CreateGlobalClusterResult>,
  errors: [
    DBClusterNotFoundFault,
    GlobalClusterAlreadyExistsFault,
    GlobalClusterQuotaExceededFault,
    InvalidDBClusterStateFault,
    InvalidDBShardGroupStateFault,
    ResourceNotFoundFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateGlobalCluster",
  telemetry: TELEMETRY,
  span: "CreateGlobalCluster",
}));

export type CreateIntegrationError =
  | DBClusterNotFoundFault
  | DBInstanceNotFoundFault
  | IntegrationAlreadyExistsFault
  | IntegrationConflictOperationFault
  | IntegrationQuotaExceededFault
  | KMSKeyNotAccessibleFault
  | CommonErrors;
/**
 * Creates a zero-ETL integration with Amazon Redshift.
 */
export const createIntegration: API.OperationMethod<
  CreateIntegrationMessage & RegionInput,
  Integration,
  CreateIntegrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2816, __c88, 0) as any as S.Schema<CreateIntegrationMessage>,
  output: __S(2851, __c89, 3) as any as S.Schema<Integration>,
  errors: [
    DBClusterNotFoundFault,
    DBInstanceNotFoundFault,
    IntegrationAlreadyExistsFault,
    IntegrationConflictOperationFault,
    IntegrationQuotaExceededFault,
    KMSKeyNotAccessibleFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateIntegration",
  telemetry: TELEMETRY,
  span: "CreateIntegration",
}));

export type CreateOptionGroupError =
  | OptionGroupAlreadyExistsFault
  | OptionGroupQuotaExceededFault
  | CommonErrors;
/**
 * Creates a new option group. You can create up to 20 option groups.
 *
 * This command doesn't apply to RDS Custom.
 */
export const createOptionGroup: API.OperationMethod<
  CreateOptionGroupMessage & RegionInput,
  CreateOptionGroupResult,
  CreateOptionGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2880, __c90, 0) as any as S.Schema<CreateOptionGroupMessage>,
  output: __S(2881, __c90, 1) as any as S.Schema<CreateOptionGroupResult>,
  errors: [OptionGroupAlreadyExistsFault, OptionGroupQuotaExceededFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateOptionGroup",
  telemetry: TELEMETRY,
  span: "CreateOptionGroup",
}));

export type CreateTenantDatabaseError =
  | DBInstanceNotFoundFault
  | InvalidDBInstanceStateFault
  | KMSKeyNotAccessibleFault
  | TenantDatabaseAlreadyExistsFault
  | TenantDatabaseQuotaExceededFault
  | CommonErrors;
/**
 * Creates a tenant database in a DB instance that uses the multi-tenant configuration. Only RDS for Oracle container database (CDB) instances are supported.
 */
export const createTenantDatabase: API.OperationMethod<
  CreateTenantDatabaseMessage & RegionInput,
  CreateTenantDatabaseResult,
  CreateTenantDatabaseError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2912, __c91, 0) as any as S.Schema<CreateTenantDatabaseMessage>,
  output: __S(2913, __c91, 1) as any as S.Schema<CreateTenantDatabaseResult>,
  errors: [
    DBInstanceNotFoundFault,
    InvalidDBInstanceStateFault,
    KMSKeyNotAccessibleFault,
    TenantDatabaseAlreadyExistsFault,
    TenantDatabaseQuotaExceededFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateTenantDatabase",
  telemetry: TELEMETRY,
  span: "CreateTenantDatabase",
}));

export type DeleteBlueGreenDeploymentError =
  | BlueGreenDeploymentNotFoundFault
  | InvalidBlueGreenDeploymentStateFault
  | CommonErrors;
/**
 * Deletes a blue/green deployment.
 *
 * For more information, see Using Amazon RDS Blue/Green Deployments for database updates in the *Amazon RDS User Guide* and Using Amazon RDS Blue/Green Deployments for database updates in the *Amazon Aurora User Guide*.
 */
export const deleteBlueGreenDeployment: API.OperationMethod<
  DeleteBlueGreenDeploymentRequest & RegionInput,
  DeleteBlueGreenDeploymentResponse,
  DeleteBlueGreenDeploymentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2976, __c93, 0) as any as S.Schema<DeleteBlueGreenDeploymentRequest>,
  output: __S(2977, __c93, 1) as any as S.Schema<DeleteBlueGreenDeploymentResponse>,
  errors: [BlueGreenDeploymentNotFoundFault, InvalidBlueGreenDeploymentStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteBlueGreenDeployment",
  telemetry: TELEMETRY,
  span: "DeleteBlueGreenDeployment",
}));

export type DeleteBranchError =
  | BranchNotFoundFault
  | DBClusterNotFoundFault
  | InvalidBranchStateFault
  | CommonErrors;
/**
 * Deletes a branch. Amazon RDS sets the status of the branch to `deleting` and deletes it asynchronously.
 *
 * You can't delete a branch that other branches were created from. Delete those branches first.
 */
export const deleteBranch: API.OperationMethod<
  DeleteBranchMessage & RegionInput,
  DeleteBranchResult,
  DeleteBranchError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3008, __c94, 0) as any as S.Schema<DeleteBranchMessage>,
  output: __S(3009, __c94, 1) as any as S.Schema<DeleteBranchResult>,
  errors: [BranchNotFoundFault, DBClusterNotFoundFault, InvalidBranchStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteBranch",
  telemetry: TELEMETRY,
  span: "DeleteBranch",
}));

export type DeleteCustomDBEngineVersionError =
  | CustomDBEngineVersionNotFoundFault
  | InvalidCustomDBEngineVersionStateFault
  | CommonErrors;
/**
 * Deletes a custom engine version. To run this command, make sure you meet the following prerequisites:
 *
 * - The CEV must not be the default for RDS Custom. If it is, change the default before running this command.
 *
 * - The CEV must not be associated with an RDS Custom DB instance, RDS Custom instance snapshot, or automated backup of your RDS Custom instance.
 *
 * Typically, deletion takes a few minutes.
 *
 * The MediaImport service that imports files from Amazon S3 to create CEVs isn't integrated with Amazon Web Services CloudTrail. If you turn on data logging for Amazon RDS in CloudTrail, calls to the `DeleteCustomDbEngineVersion` event aren't logged. However, you might see calls from the API gateway that accesses your Amazon S3 bucket. These calls originate from the MediaImport service for the `DeleteCustomDbEngineVersion` event.
 *
 * For more information, see Deleting a CEV in the *Amazon RDS User Guide*.
 */
export const deleteCustomDBEngineVersion: API.OperationMethod<
  DeleteCustomDBEngineVersionMessage & RegionInput,
  DBEngineVersion,
  DeleteCustomDBEngineVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3040, __c95, 0) as any as S.Schema<DeleteCustomDBEngineVersionMessage>,
  output: __S(1417, __c44, 9) as any as S.Schema<DBEngineVersion>,
  errors: [CustomDBEngineVersionNotFoundFault, InvalidCustomDBEngineVersionStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteCustomDBEngineVersion",
  telemetry: TELEMETRY,
  span: "DeleteCustomDBEngineVersion",
}));

export type DeleteDataGroupError =
  | DataGroupNotFoundFault
  | InvalidDataGroupStateFault
  | InvalidDBClusterStateFault
  | CommonErrors;
/**
 * Deletes a data group. Before you delete a data group, drop the databases in it.
 *
 * You can delete a data group only when its status is `active`, `create-failed`, or `inaccessible-encryption-credentials`.
 */
export const deleteDataGroup: API.OperationMethod<
  DeleteDataGroupMessage & RegionInput,
  DeleteDataGroupResult,
  DeleteDataGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3072, __c96, 0) as any as S.Schema<DeleteDataGroupMessage>,
  output: __S(3073, __c96, 1) as any as S.Schema<DeleteDataGroupResult>,
  errors: [DataGroupNotFoundFault, InvalidDataGroupStateFault, InvalidDBClusterStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDataGroup",
  telemetry: TELEMETRY,
  span: "DeleteDataGroup",
}));

export type DeleteDBClusterError =
  | DBClusterAutomatedBackupQuotaExceededFault
  | DBClusterNotFoundFault
  | DBClusterSnapshotAlreadyExistsFault
  | InvalidDBClusterSnapshotStateFault
  | InvalidDBClusterStateFault
  | InvalidGlobalClusterStateFault
  | KMSKeyNotAccessibleFault
  | SnapshotQuotaExceededFault
  | DBClusterDeletionProtected
  | CommonErrors;
/**
 * The DeleteDBCluster action deletes a previously provisioned DB cluster. When you delete a DB cluster, all automated backups for that DB cluster are deleted and can't be recovered. Manual DB cluster snapshots of the specified DB cluster are not deleted.
 *
 * If you're deleting a Multi-AZ DB cluster with read replicas, all cluster members are terminated and read replicas are promoted to standalone instances.
 *
 * To delete an Amazon Aurora DB cluster and all of its DB instances in a single call, set `DeleteDBInstances` to `true`. Otherwise, delete each DB instance in the DB cluster before you delete the DB cluster.
 *
 * For more information on Amazon Aurora, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * For more information on Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide*.
 */
export const deleteDBCluster: API.OperationMethod<
  DeleteDBClusterMessage & RegionInput,
  DeleteDBClusterResult,
  DeleteDBClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3104, __c97, 0) as any as S.Schema<DeleteDBClusterMessage>,
  output: __S(3105, __c97, 1) as any as S.Schema<DeleteDBClusterResult>,
  errors: [
    DBClusterAutomatedBackupQuotaExceededFault,
    DBClusterNotFoundFault,
    DBClusterSnapshotAlreadyExistsFault,
    InvalidDBClusterSnapshotStateFault,
    InvalidDBClusterStateFault,
    InvalidGlobalClusterStateFault,
    KMSKeyNotAccessibleFault,
    SnapshotQuotaExceededFault,
    DBClusterDeletionProtected,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDBCluster",
  telemetry: TELEMETRY,
  span: "DeleteDBCluster",
}));

export type DeleteDBClusterAutomatedBackupError =
  | DBClusterAutomatedBackupNotFoundFault
  | InvalidDBClusterAutomatedBackupStateFault
  | CommonErrors;
/**
 * Deletes automated backups using the `DbClusterResourceId` value of the source DB cluster or the Amazon Resource Name (ARN) of the automated backups.
 */
export const deleteDBClusterAutomatedBackup: API.OperationMethod<
  DeleteDBClusterAutomatedBackupMessage & RegionInput,
  DeleteDBClusterAutomatedBackupResult,
  DeleteDBClusterAutomatedBackupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3136, __c98, 0) as any as S.Schema<DeleteDBClusterAutomatedBackupMessage>,
  output: __S(3137, __c98, 1) as any as S.Schema<DeleteDBClusterAutomatedBackupResult>,
  errors: [DBClusterAutomatedBackupNotFoundFault, InvalidDBClusterAutomatedBackupStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDBClusterAutomatedBackup",
  telemetry: TELEMETRY,
  span: "DeleteDBClusterAutomatedBackup",
}));

export type DeleteDBClusterEndpointError =
  | DBClusterEndpointNotFoundFault
  | InvalidDBClusterEndpointStateFault
  | InvalidDBClusterStateFault
  | CommonErrors;
/**
 * Deletes a custom endpoint and removes it from an Amazon Aurora DB cluster.
 *
 * This action only applies to Aurora DB clusters.
 */
export const deleteDBClusterEndpoint: API.OperationMethod<
  DeleteDBClusterEndpointMessage & RegionInput,
  DBClusterEndpoint,
  DeleteDBClusterEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3232, __c101, 0) as any as S.Schema<DeleteDBClusterEndpointMessage>,
  output: __S(1856, __c58, 0) as any as S.Schema<DBClusterEndpoint>,
  errors: [
    DBClusterEndpointNotFoundFault,
    InvalidDBClusterEndpointStateFault,
    InvalidDBClusterStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDBClusterEndpoint",
  telemetry: TELEMETRY,
  span: "DeleteDBClusterEndpoint",
}));

export type DeleteDBClusterGroupError =
  | DBClusterGroupNotFoundFault
  | InvalidDBClusterGroupStateFault
  | CommonErrors;
/**
 * Deletes a DB cluster group. You can't delete a DB cluster group that has deletion protection enabled.
 *
 * Remove all DB clusters from the DB cluster group with `RemoveDBClusterFromDBClusterGroup` before you delete it.
 */
export const deleteDBClusterGroup: API.OperationMethod<
  DeleteDBClusterGroupMessage & RegionInput,
  DeleteDBClusterGroupResult,
  DeleteDBClusterGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3264, __c102, 0) as any as S.Schema<DeleteDBClusterGroupMessage>,
  output: __S(3265, __c102, 1) as any as S.Schema<DeleteDBClusterGroupResult>,
  errors: [DBClusterGroupNotFoundFault, InvalidDBClusterGroupStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDBClusterGroup",
  telemetry: TELEMETRY,
  span: "DeleteDBClusterGroup",
}));

export type DeleteDBClusterGroupAutomatedBackupError =
  | DBClusterGroupAutomatedBackupNotFoundFault
  | InvalidDBClusterGroupAutomatedBackupStateFault
  | CommonErrors;
/**
 * Deletes the automated backups of a DB cluster group.
 */
export const deleteDBClusterGroupAutomatedBackup: API.OperationMethod<
  DeleteDBClusterGroupAutomatedBackupMessage & RegionInput,
  DeleteDBClusterGroupAutomatedBackupResult,
  DeleteDBClusterGroupAutomatedBackupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3296, __c103, 0) as any as S.Schema<DeleteDBClusterGroupAutomatedBackupMessage>,
  output: __S(3297, __c103, 1) as any as S.Schema<DeleteDBClusterGroupAutomatedBackupResult>,
  errors: [
    DBClusterGroupAutomatedBackupNotFoundFault,
    InvalidDBClusterGroupAutomatedBackupStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDBClusterGroupAutomatedBackup",
  telemetry: TELEMETRY,
  span: "DeleteDBClusterGroupAutomatedBackup",
}));

export type DeleteDBClusterGroupSnapshotError =
  | DBClusterGroupSnapshotNotFoundFault
  | InvalidDBClusterGroupSnapshotStateFault
  | CommonErrors;
/**
 * Deletes a DB cluster group snapshot.
 */
export const deleteDBClusterGroupSnapshot: API.OperationMethod<
  DeleteDBClusterGroupSnapshotMessage & RegionInput,
  DeleteDBClusterGroupSnapshotResult,
  DeleteDBClusterGroupSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3360, __c105, 0) as any as S.Schema<DeleteDBClusterGroupSnapshotMessage>,
  output: __S(3361, __c105, 1) as any as S.Schema<DeleteDBClusterGroupSnapshotResult>,
  errors: [DBClusterGroupSnapshotNotFoundFault, InvalidDBClusterGroupSnapshotStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDBClusterGroupSnapshot",
  telemetry: TELEMETRY,
  span: "DeleteDBClusterGroupSnapshot",
}));

export type DeleteDBClusterParameterGroupError =
  | DBParameterGroupNotFoundFault
  | InvalidDBParameterGroupStateFault
  | CommonErrors;
/**
 * Deletes a specified DB cluster parameter group. The DB cluster parameter group to be deleted can't be associated with any DB clusters.
 *
 * For more information on Amazon Aurora, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * For more information on Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide*.
 */
export const deleteDBClusterParameterGroup: API.OperationMethod<
  DeleteDBClusterParameterGroupMessage & RegionInput,
  DeleteDBClusterParameterGroupResponse,
  DeleteDBClusterParameterGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3392, __c106, 0) as any as S.Schema<DeleteDBClusterParameterGroupMessage>,
  output: __S(3393, __c106, 1) as any as S.Schema<DeleteDBClusterParameterGroupResponse>,
  errors: [DBParameterGroupNotFoundFault, InvalidDBParameterGroupStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDBClusterParameterGroup",
  telemetry: TELEMETRY,
  span: "DeleteDBClusterParameterGroup",
}));

export type DeleteDBClusterSnapshotError =
  | DBClusterSnapshotNotFoundFault
  | InvalidDBClusterSnapshotStateFault
  | CommonErrors;
/**
 * Deletes a DB cluster snapshot. If the snapshot is being copied, the copy operation is terminated.
 *
 * The DB cluster snapshot must be in the `available` state to be deleted.
 *
 * For more information on Amazon Aurora, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * For more information on Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide*.
 */
export const deleteDBClusterSnapshot: API.OperationMethod<
  DeleteDBClusterSnapshotMessage & RegionInput,
  DeleteDBClusterSnapshotResult,
  DeleteDBClusterSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3424, __c107, 0) as any as S.Schema<DeleteDBClusterSnapshotMessage>,
  output: __S(3425, __c107, 1) as any as S.Schema<DeleteDBClusterSnapshotResult>,
  errors: [DBClusterSnapshotNotFoundFault, InvalidDBClusterSnapshotStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDBClusterSnapshot",
  telemetry: TELEMETRY,
  span: "DeleteDBClusterSnapshot",
}));

export type DeleteDBInstanceError =
  | DBInstanceAutomatedBackupQuotaExceededFault
  | DBInstanceNotFoundFault
  | DBSnapshotAlreadyExistsFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | KMSKeyNotAccessibleFault
  | SnapshotQuotaExceededFault
  | DBInstanceDeletionProtected
  | CommonErrors;
/**
 * Deletes a previously provisioned DB instance. When you delete a DB instance, all automated backups for that instance are deleted and can't be recovered. However, manual DB snapshots of the DB instance aren't deleted.
 *
 * If you request a final DB snapshot, the status of the Amazon RDS DB instance is `deleting` until the DB snapshot is created. This operation can't be canceled or reverted after it begins. To monitor the status of this operation, use `DescribeDBInstance`.
 *
 * When a DB instance is in a failure state and has a status of `failed`, `incompatible-restore`, or `incompatible-network`, you can only delete it when you skip creation of the final snapshot with the `SkipFinalSnapshot` parameter.
 *
 * If the specified DB instance is part of an Amazon Aurora DB cluster, you can't delete the DB instance if both of the following conditions are true:
 *
 * - The DB cluster is a read replica of another Amazon Aurora DB cluster.
 *
 * - The DB instance is the only instance in the DB cluster.
 *
 * To delete a DB instance in this case, first use the `PromoteReadReplicaDBCluster` operation to promote the DB cluster so that it's no longer a read replica. After the promotion completes, use the `DeleteDBInstance` operation to delete the final instance in the DB cluster.
 *
 * For RDS Custom DB instances, deleting the DB instance permanently deletes the EC2 instance and the associated EBS volumes. Make sure that you don't terminate or delete these resources before you delete the DB instance. Otherwise, deleting the DB instance and creation of the final snapshot might fail.
 */
export const deleteDBInstance: API.OperationMethod<
  DeleteDBInstanceMessage & RegionInput,
  DeleteDBInstanceResult,
  DeleteDBInstanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3456, __c108, 0) as any as S.Schema<DeleteDBInstanceMessage>,
  output: __S(3457, __c108, 1) as any as S.Schema<DeleteDBInstanceResult>,
  errors: [
    DBInstanceAutomatedBackupQuotaExceededFault,
    DBInstanceNotFoundFault,
    DBSnapshotAlreadyExistsFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
    KMSKeyNotAccessibleFault,
    SnapshotQuotaExceededFault,
    DBInstanceDeletionProtected,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDBInstance",
  telemetry: TELEMETRY,
  span: "DeleteDBInstance",
}));

export type DeleteDBInstanceAutomatedBackupError =
  | DBInstanceAutomatedBackupNotFoundFault
  | InvalidDBInstanceAutomatedBackupStateFault
  | CommonErrors;
/**
 * Deletes automated backups using the `DbiResourceId` value of the source DB instance or the Amazon Resource Name (ARN) of the automated backups.
 */
export const deleteDBInstanceAutomatedBackup: API.OperationMethod<
  DeleteDBInstanceAutomatedBackupMessage & RegionInput,
  DeleteDBInstanceAutomatedBackupResult,
  DeleteDBInstanceAutomatedBackupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3488, __c109, 0) as any as S.Schema<DeleteDBInstanceAutomatedBackupMessage>,
  output: __S(3489, __c109, 1) as any as S.Schema<DeleteDBInstanceAutomatedBackupResult>,
  errors: [DBInstanceAutomatedBackupNotFoundFault, InvalidDBInstanceAutomatedBackupStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDBInstanceAutomatedBackup",
  telemetry: TELEMETRY,
  span: "DeleteDBInstanceAutomatedBackup",
}));

export type DeleteDBParameterGroupError =
  | DBParameterGroupNotFoundFault
  | InvalidDBParameterGroupStateFault
  | CommonErrors;
/**
 * Deletes a specified DB parameter group. The DB parameter group to be deleted can't be associated with any DB instances.
 */
export const deleteDBParameterGroup: API.OperationMethod<
  DeleteDBParameterGroupMessage & RegionInput,
  DeleteDBParameterGroupResponse,
  DeleteDBParameterGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3552, __c111, 0) as any as S.Schema<DeleteDBParameterGroupMessage>,
  output: __S(3553, __c111, 1) as any as S.Schema<DeleteDBParameterGroupResponse>,
  errors: [DBParameterGroupNotFoundFault, InvalidDBParameterGroupStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDBParameterGroup",
  telemetry: TELEMETRY,
  span: "DeleteDBParameterGroup",
}));

export type DeleteDBProxyError = DBProxyNotFoundFault | InvalidDBProxyStateFault | CommonErrors;
/**
 * Deletes an existing DB proxy.
 */
export const deleteDBProxy: API.OperationMethod<
  DeleteDBProxyRequest & RegionInput,
  DeleteDBProxyResponse,
  DeleteDBProxyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3584, __c112, 0) as any as S.Schema<DeleteDBProxyRequest>,
  output: __S(3585, __c112, 1) as any as S.Schema<DeleteDBProxyResponse>,
  errors: [DBProxyNotFoundFault, InvalidDBProxyStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDBProxy",
  telemetry: TELEMETRY,
  span: "DeleteDBProxy",
}));

export type DeleteDBProxyEndpointError =
  | DBProxyEndpointNotFoundFault
  | InvalidDBProxyEndpointStateFault
  | CommonErrors;
/**
 * Deletes a `DBProxyEndpoint`. Doing so removes the ability to access the DB proxy using the endpoint that you defined. The endpoint that you delete might have provided capabilities such as read/write or read-only operations, or using a different VPC than the DB proxy's default VPC.
 */
export const deleteDBProxyEndpoint: API.OperationMethod<
  DeleteDBProxyEndpointRequest & RegionInput,
  DeleteDBProxyEndpointResponse,
  DeleteDBProxyEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3616, __c113, 0) as any as S.Schema<DeleteDBProxyEndpointRequest>,
  output: __S(3617, __c113, 1) as any as S.Schema<DeleteDBProxyEndpointResponse>,
  errors: [DBProxyEndpointNotFoundFault, InvalidDBProxyEndpointStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDBProxyEndpoint",
  telemetry: TELEMETRY,
  span: "DeleteDBProxyEndpoint",
}));

export type DeleteDBSecurityGroupError =
  | DBSecurityGroupNotFoundFault
  | InvalidDBSecurityGroupStateFault
  | CommonErrors;
/**
 * Deletes a DB security group.
 *
 * The specified DB security group must not be associated with any DB instances.
 *
 * EC2-Classic was retired on August 15, 2022. If you haven't migrated from EC2-Classic to a VPC, we recommend that you migrate as soon as possible. For more information, see Migrate from EC2-Classic to a VPC in the *Amazon EC2 User Guide*, the blog EC2-Classic Networking is Retiring - Here's How to Prepare, and Moving a DB instance not in a VPC into a VPC in the *Amazon RDS User Guide*.
 */
export const deleteDBSecurityGroup: API.OperationMethod<
  DeleteDBSecurityGroupMessage & RegionInput,
  DeleteDBSecurityGroupResponse,
  DeleteDBSecurityGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3648, __c114, 0) as any as S.Schema<DeleteDBSecurityGroupMessage>,
  output: __S(3649, __c114, 1) as any as S.Schema<DeleteDBSecurityGroupResponse>,
  errors: [DBSecurityGroupNotFoundFault, InvalidDBSecurityGroupStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDBSecurityGroup",
  telemetry: TELEMETRY,
  span: "DeleteDBSecurityGroup",
}));

export type DeleteDBShardGroupError =
  | DBShardGroupNotFoundFault
  | InvalidDBClusterStateFault
  | InvalidDBShardGroupStateFault
  | CommonErrors;
/**
 * Deletes an Aurora Limitless Database DB shard group.
 */
export const deleteDBShardGroup: API.OperationMethod<
  DeleteDBShardGroupMessage & RegionInput,
  DBShardGroup,
  DeleteDBShardGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3680, __c115, 0) as any as S.Schema<DeleteDBShardGroupMessage>,
  output: __S(2624, __c82, 0) as any as S.Schema<DBShardGroup>,
  errors: [DBShardGroupNotFoundFault, InvalidDBClusterStateFault, InvalidDBShardGroupStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDBShardGroup",
  telemetry: TELEMETRY,
  span: "DeleteDBShardGroup",
}));

export type DeleteDBSnapshotError =
  | DBSnapshotNotFoundFault
  | InvalidDBSnapshotStateFault
  | CommonErrors;
/**
 * Deletes a DB snapshot. If the snapshot is being copied, the copy operation is terminated.
 *
 * The DB snapshot must be in the `available` state to be deleted.
 */
export const deleteDBSnapshot: API.OperationMethod<
  DeleteDBSnapshotMessage & RegionInput,
  DeleteDBSnapshotResult,
  DeleteDBSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3712, __c116, 0) as any as S.Schema<DeleteDBSnapshotMessage>,
  output: __S(3713, __c116, 1) as any as S.Schema<DeleteDBSnapshotResult>,
  errors: [DBSnapshotNotFoundFault, InvalidDBSnapshotStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDBSnapshot",
  telemetry: TELEMETRY,
  span: "DeleteDBSnapshot",
}));

export type DeleteDBSubnetGroupError =
  | DBSubnetGroupNotFoundFault
  | InvalidDBSubnetGroupStateFault
  | InvalidDBSubnetStateFault
  | CommonErrors;
/**
 * Deletes a DB subnet group.
 *
 * The specified database subnet group must not be associated with any DB instances.
 */
export const deleteDBSubnetGroup: API.OperationMethod<
  DeleteDBSubnetGroupMessage & RegionInput,
  DeleteDBSubnetGroupResponse,
  DeleteDBSubnetGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3744, __c117, 0) as any as S.Schema<DeleteDBSubnetGroupMessage>,
  output: __S(3745, __c117, 1) as any as S.Schema<DeleteDBSubnetGroupResponse>,
  errors: [DBSubnetGroupNotFoundFault, InvalidDBSubnetGroupStateFault, InvalidDBSubnetStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDBSubnetGroup",
  telemetry: TELEMETRY,
  span: "DeleteDBSubnetGroup",
}));

export type DeleteEventSubscriptionError =
  | InvalidEventSubscriptionStateFault
  | SubscriptionNotFoundFault
  | CommonErrors;
/**
 * Deletes an RDS event notification subscription.
 */
export const deleteEventSubscription: API.OperationMethod<
  DeleteEventSubscriptionMessage & RegionInput,
  DeleteEventSubscriptionResult,
  DeleteEventSubscriptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3776, __c118, 0) as any as S.Schema<DeleteEventSubscriptionMessage>,
  output: __S(3777, __c118, 1) as any as S.Schema<DeleteEventSubscriptionResult>,
  errors: [InvalidEventSubscriptionStateFault, SubscriptionNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteEventSubscription",
  telemetry: TELEMETRY,
  span: "DeleteEventSubscription",
}));

export type DeleteGlobalClusterError =
  | GlobalClusterNotFoundFault
  | InvalidGlobalClusterStateFault
  | CommonErrors;
/**
 * Deletes a global database cluster. The primary and secondary clusters must already be detached or destroyed first.
 *
 * This action only applies to Aurora DB clusters.
 */
export const deleteGlobalCluster: API.OperationMethod<
  DeleteGlobalClusterMessage & RegionInput,
  DeleteGlobalClusterResult,
  DeleteGlobalClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3808, __c119, 0) as any as S.Schema<DeleteGlobalClusterMessage>,
  output: __S(3809, __c119, 1) as any as S.Schema<DeleteGlobalClusterResult>,
  errors: [GlobalClusterNotFoundFault, InvalidGlobalClusterStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteGlobalCluster",
  telemetry: TELEMETRY,
  span: "DeleteGlobalCluster",
}));

export type DeleteIntegrationError =
  | IntegrationConflictOperationFault
  | IntegrationNotFoundFault
  | InvalidIntegrationStateFault
  | CommonErrors;
/**
 * Deletes a zero-ETL integration with Amazon Redshift.
 */
export const deleteIntegration: API.OperationMethod<
  DeleteIntegrationMessage & RegionInput,
  Integration,
  DeleteIntegrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3840, __c120, 0) as any as S.Schema<DeleteIntegrationMessage>,
  output: __S(2851, __c89, 3) as any as S.Schema<Integration>,
  errors: [
    IntegrationConflictOperationFault,
    IntegrationNotFoundFault,
    InvalidIntegrationStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteIntegration",
  telemetry: TELEMETRY,
  span: "DeleteIntegration",
}));

export type DeleteOptionGroupError =
  | InvalidOptionGroupStateFault
  | OptionGroupNotFoundFault
  | CommonErrors;
/**
 * Deletes an existing option group.
 */
export const deleteOptionGroup: API.OperationMethod<
  DeleteOptionGroupMessage & RegionInput,
  DeleteOptionGroupResponse,
  DeleteOptionGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3872, __c121, 0) as any as S.Schema<DeleteOptionGroupMessage>,
  output: __S(3873, __c121, 1) as any as S.Schema<DeleteOptionGroupResponse>,
  errors: [InvalidOptionGroupStateFault, OptionGroupNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteOptionGroup",
  telemetry: TELEMETRY,
  span: "DeleteOptionGroup",
}));

export type DeleteTenantDatabaseError =
  | DBInstanceNotFoundFault
  | DBSnapshotAlreadyExistsFault
  | InvalidDBInstanceStateFault
  | TenantDatabaseNotFoundFault
  | CommonErrors;
/**
 * Deletes a tenant database from your DB instance. This command only applies to RDS for Oracle container database (CDB) instances.
 *
 * You can't delete a tenant database when it is the only tenant in the DB instance.
 */
export const deleteTenantDatabase: API.OperationMethod<
  DeleteTenantDatabaseMessage & RegionInput,
  DeleteTenantDatabaseResult,
  DeleteTenantDatabaseError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3904, __c122, 0) as any as S.Schema<DeleteTenantDatabaseMessage>,
  output: __S(3905, __c122, 1) as any as S.Schema<DeleteTenantDatabaseResult>,
  errors: [
    DBInstanceNotFoundFault,
    DBSnapshotAlreadyExistsFault,
    InvalidDBInstanceStateFault,
    TenantDatabaseNotFoundFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteTenantDatabase",
  telemetry: TELEMETRY,
  span: "DeleteTenantDatabase",
}));

export type DeregisterDBProxyTargetsError =
  | DBProxyNotFoundFault
  | DBProxyTargetGroupNotFoundFault
  | DBProxyTargetNotFoundFault
  | InvalidDBProxyStateFault
  | CommonErrors;
/**
 * Remove the association between one or more `DBProxyTarget` data structures and a `DBProxyTargetGroup`.
 */
export const deregisterDBProxyTargets: API.OperationMethod<
  DeregisterDBProxyTargetsRequest & RegionInput,
  DeregisterDBProxyTargetsResponse,
  DeregisterDBProxyTargetsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3936, __c123, 0) as any as S.Schema<DeregisterDBProxyTargetsRequest>,
  output: __S(3937, __c123, 1) as any as S.Schema<DeregisterDBProxyTargetsResponse>,
  errors: [
    DBProxyNotFoundFault,
    DBProxyTargetGroupNotFoundFault,
    DBProxyTargetNotFoundFault,
    InvalidDBProxyStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeregisterDBProxyTargets",
  telemetry: TELEMETRY,
  span: "DeregisterDBProxyTargets",
}));

export type DescribeAccountAttributesError = CommonErrors;
/**
 * Lists all of the attributes for a customer account. The attributes include Amazon RDS quotas for the account, such as the number of DB instances allowed. The description for a quota includes the quota name, current usage toward that quota, and the quota's maximum value.
 *
 * This command doesn't take any parameters.
 */
export const describeAccountAttributes: API.OperationMethod<
  DescribeAccountAttributesMessage & RegionInput,
  AccountAttributesMessage,
  DescribeAccountAttributesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3968, __c124, 0) as any as S.Schema<DescribeAccountAttributesMessage>,
  output: __S(3971, __c124, 3) as any as S.Schema<AccountAttributesMessage>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeAccountAttributes",
  telemetry: TELEMETRY,
  span: "DescribeAccountAttributes",
}));

export type DescribeBlueGreenDeploymentsError = BlueGreenDeploymentNotFoundFault | CommonErrors;
/**
 * Describes one or more blue/green deployments.
 *
 * For more information, see Using Amazon RDS Blue/Green Deployments for database updates in the *Amazon RDS User Guide* and Using Amazon RDS Blue/Green Deployments for database updates in the *Amazon Aurora User Guide*.
 */
export const describeBlueGreenDeployments: API.PaginatedOperationMethod<
  DescribeBlueGreenDeploymentsRequest & RegionInput,
  DescribeBlueGreenDeploymentsResponse,
  DescribeBlueGreenDeploymentsError,
  Credentials | HttpClient.HttpClient,
  BlueGreenDeployment
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4000, __c125, 0) as any as S.Schema<DescribeBlueGreenDeploymentsRequest>,
  output: __S(4002, __c125, 2) as any as S.Schema<DescribeBlueGreenDeploymentsResponse>,
  errors: [BlueGreenDeploymentNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeBlueGreenDeployments",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "BlueGreenDeployments",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeBlueGreenDeployments",
})) as any;

export type DescribeBranchesError =
  | BranchNotFoundFault
  | DBClusterNotFoundFault
  | InvalidBranchName
  | CommonErrors;
/**
 * Describes branches. You can describe one branch, the branches of a DB cluster, or all of your branches in the Amazon Web Services Region.
 *
 * Results are paginated. If more results are available, the response includes a `Marker`. To get the next page, call `DescribeBranches` again with that `Marker`.
 */
export const describeBranches: API.PaginatedOperationMethod<
  DescribeBranchesMessage & RegionInput,
  DescribeBranchesResponse,
  DescribeBranchesError,
  Credentials | HttpClient.HttpClient,
  Branch
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4064, __c127, 0) as any as S.Schema<DescribeBranchesMessage>,
  output: __S(4066, __c127, 2) as any as S.Schema<DescribeBranchesResponse>,
  errors: [BranchNotFoundFault, DBClusterNotFoundFault, InvalidBranchName],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeBranches",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Branches",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeBranches",
})) as any;

export type DescribeCertificatesError = CertificateNotFoundFault | CommonErrors;
/**
 * Lists the set of certificate authority (CA) certificates provided by Amazon RDS for this Amazon Web Services account.
 *
 * For more information, see Using SSL/TLS to encrypt a connection to a DB instance in the *Amazon RDS User Guide* and Using SSL/TLS to encrypt a connection to a DB cluster in the *Amazon Aurora User Guide*.
 */
export const describeCertificates: API.PaginatedOperationMethod<
  DescribeCertificatesMessage & RegionInput,
  CertificateMessage,
  DescribeCertificatesError,
  Credentials | HttpClient.HttpClient,
  Certificate
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4096, __c128, 0) as any as S.Schema<DescribeCertificatesMessage>,
  output: __S(4098, __c128, 2) as any as S.Schema<CertificateMessage>,
  errors: [CertificateNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeCertificates",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Certificates",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeCertificates",
})) as any;

export type DescribeDataGroupRestoreWindowsError =
  | DataGroupRestoreWindowNotFoundFault
  | DBClusterAutomatedBackupNotFoundFault
  | CommonErrors;
/**
 * Returns the times to which you can restore a data group.
 *
 * Specify `DataGroupIdentifier` to return the restore windows of a data group. To return only the restore window that contains a specific time, also specify `RestoreToTime`. Or specify `DBClusterAutomatedBackupsArn` and `RestoreToTime` to return the data groups that an automated backup contains at that time.
 */
export const describeDataGroupRestoreWindows: API.PaginatedOperationMethod<
  DescribeDataGroupRestoreWindowsMessage & RegionInput,
  DescribeDataGroupRestoreWindowsResponse,
  DescribeDataGroupRestoreWindowsError,
  Credentials | HttpClient.HttpClient,
  DataGroupRestoreWindow
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4160, __c130, 0) as any as S.Schema<DescribeDataGroupRestoreWindowsMessage>,
  output: __S(4163, __c130, 3) as any as S.Schema<DescribeDataGroupRestoreWindowsResponse>,
  errors: [DataGroupRestoreWindowNotFoundFault, DBClusterAutomatedBackupNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDataGroupRestoreWindows",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DataGroupRestoreWindows",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDataGroupRestoreWindows",
})) as any;

export type DescribeDataGroupsError =
  | DataGroupNotFoundFault
  | DBClusterNotFoundFault
  | CommonErrors;
/**
 * Returns information about data groups.
 */
export const describeDataGroups: API.PaginatedOperationMethod<
  DescribeDataGroupsMessage & RegionInput,
  DescribeDataGroupsResponse,
  DescribeDataGroupsError,
  Credentials | HttpClient.HttpClient,
  DataGroup
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4192, __c131, 0) as any as S.Schema<DescribeDataGroupsMessage>,
  output: __S(4194, __c131, 2) as any as S.Schema<DescribeDataGroupsResponse>,
  errors: [DataGroupNotFoundFault, DBClusterNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDataGroups",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DataGroups",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDataGroups",
})) as any;

export type DescribeDBCapacityReservationsError = DBCapacityReservationNotFoundFault | CommonErrors;
/**
 * Describes one or more DB capacity reservations. A DB capacity reservation reserves capacity for Amazon RDS DB instances in one or more Availability Zones.
 *
 * If you don't specify a `DBCapacityReservationIdentifier`, this operation returns information about all DB capacity reservations for your Amazon Web Services account.
 *
 * This operation supports pagination.
 */
export const describeDBCapacityReservations: API.PaginatedOperationMethod<
  DescribeDBCapacityReservationsRequest & RegionInput,
  DescribeDBCapacityReservationsResponse,
  DescribeDBCapacityReservationsError,
  Credentials | HttpClient.HttpClient,
  DBCapacityReservation
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4224, __c132, 0) as any as S.Schema<DescribeDBCapacityReservationsRequest>,
  output: __S(4226, __c132, 2) as any as S.Schema<DescribeDBCapacityReservationsResponse>,
  errors: [DBCapacityReservationNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBCapacityReservations",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBCapacityReservations",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBCapacityReservations",
})) as any;

export type DescribeDBClusterAutomatedBackupsError =
  | DBClusterAutomatedBackupNotFoundFault
  | CommonErrors;
/**
 * Displays backups for both current and deleted DB clusters. For example, use this operation to find details about automated backups for previously deleted clusters. Current clusters are returned for both the `DescribeDBClusterAutomatedBackups` and `DescribeDBClusters` operations.
 *
 * All parameters are optional.
 */
export const describeDBClusterAutomatedBackups: API.PaginatedOperationMethod<
  DescribeDBClusterAutomatedBackupsMessage & RegionInput,
  DBClusterAutomatedBackupMessage,
  DescribeDBClusterAutomatedBackupsError,
  Credentials | HttpClient.HttpClient,
  DBClusterAutomatedBackup
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4256, __c133, 0) as any as S.Schema<DescribeDBClusterAutomatedBackupsMessage>,
  output: __S(4258, __c133, 2) as any as S.Schema<DBClusterAutomatedBackupMessage>,
  errors: [DBClusterAutomatedBackupNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBClusterAutomatedBackups",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBClusterAutomatedBackups",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBClusterAutomatedBackups",
})) as any;

export type DescribeDBClusterBacktracksError =
  | DBClusterBacktrackNotFoundFault
  | DBClusterNotFoundFault
  | CommonErrors;
/**
 * Returns information about backtracks for a DB cluster.
 *
 * For more information on Amazon Aurora, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * This action only applies to Aurora MySQL DB clusters.
 */
export const describeDBClusterBacktracks: API.PaginatedOperationMethod<
  DescribeDBClusterBacktracksMessage & RegionInput,
  DBClusterBacktrackMessage,
  DescribeDBClusterBacktracksError,
  Credentials | HttpClient.HttpClient,
  DBClusterBacktrack
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4288, __c134, 0) as any as S.Schema<DescribeDBClusterBacktracksMessage>,
  output: __S(4290, __c134, 2) as any as S.Schema<DBClusterBacktrackMessage>,
  errors: [DBClusterBacktrackNotFoundFault, DBClusterNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBClusterBacktracks",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBClusterBacktracks",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBClusterBacktracks",
})) as any;

export type DescribeDBClusterEndpointsError = DBClusterNotFoundFault | CommonErrors;
/**
 * Returns information about endpoints for an Amazon Aurora DB cluster.
 *
 * This action only applies to Aurora DB clusters.
 */
export const describeDBClusterEndpoints: API.PaginatedOperationMethod<
  DescribeDBClusterEndpointsMessage & RegionInput,
  DBClusterEndpointMessage,
  DescribeDBClusterEndpointsError,
  Credentials | HttpClient.HttpClient,
  DBClusterEndpoint
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4320, __c135, 0) as any as S.Schema<DescribeDBClusterEndpointsMessage>,
  output: __S(4322, __c135, 2) as any as S.Schema<DBClusterEndpointMessage>,
  errors: [DBClusterNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBClusterEndpoints",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBClusterEndpoints",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBClusterEndpoints",
})) as any;

export type DescribeDBClusterGroupAutomatedBackupMembersError =
  | DBClusterGroupAutomatedBackupNotFoundFault
  | CommonErrors;
/**
 * Returns the DB clusters that were members of a DB cluster group at a specified point in time, from the automated backups of the DB cluster group, and the time interval during which each DB cluster was a member. Use this operation to find the DB clusters that you can restore to that point in time.
 *
 * You must specify `RestoreToTime`, and either `DBClusterGroupIdentifier` or `DBClusterGroupResourceId`.
 */
export const describeDBClusterGroupAutomatedBackupMembers: API.PaginatedOperationMethod<
  DescribeDBClusterGroupAutomatedBackupMembersMessage & RegionInput,
  DescribeDBClusterGroupAutomatedBackupMembersResponse,
  DescribeDBClusterGroupAutomatedBackupMembersError,
  Credentials | HttpClient.HttpClient,
  DBClusterGroupAutomatedBackupMember
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(
    4352,
    __c136,
    0,
  ) as any as S.Schema<DescribeDBClusterGroupAutomatedBackupMembersMessage>,
  output: __S(
    4356,
    __c136,
    4,
  ) as any as S.Schema<DescribeDBClusterGroupAutomatedBackupMembersResponse>,
  errors: [DBClusterGroupAutomatedBackupNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBClusterGroupAutomatedBackupMembers",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBClusterGroupAutomatedBackupMembers",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBClusterGroupAutomatedBackupMembers",
})) as any;

export type DescribeDBClusterGroupAutomatedBackupsError =
  | DBClusterGroupAutomatedBackupNotFoundFault
  | CommonErrors;
/**
 * Returns the automated backups of DB cluster groups, including retained automated backups of deleted DB cluster groups.
 */
export const describeDBClusterGroupAutomatedBackups: API.PaginatedOperationMethod<
  DescribeDBClusterGroupAutomatedBackupsMessage & RegionInput,
  DescribeDBClusterGroupAutomatedBackupsResponse,
  DescribeDBClusterGroupAutomatedBackupsError,
  Credentials | HttpClient.HttpClient,
  DBClusterGroupAutomatedBackup
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4384, __c137, 0) as any as S.Schema<DescribeDBClusterGroupAutomatedBackupsMessage>,
  output: __S(4386, __c137, 2) as any as S.Schema<DescribeDBClusterGroupAutomatedBackupsResponse>,
  errors: [DBClusterGroupAutomatedBackupNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBClusterGroupAutomatedBackups",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBClusterGroupAutomatedBackups",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBClusterGroupAutomatedBackups",
})) as any;

export type DescribeDBClusterGroupsError = DBClusterGroupNotFoundFault | CommonErrors;
/**
 * Returns information about DB cluster groups.
 */
export const describeDBClusterGroups: API.PaginatedOperationMethod<
  DescribeDBClusterGroupsMessage & RegionInput,
  DescribeDBClusterGroupsResponse,
  DescribeDBClusterGroupsError,
  Credentials | HttpClient.HttpClient,
  DBClusterGroup
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4416, __c138, 0) as any as S.Schema<DescribeDBClusterGroupsMessage>,
  output: __S(4418, __c138, 2) as any as S.Schema<DescribeDBClusterGroupsResponse>,
  errors: [DBClusterGroupNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBClusterGroups",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBClusterGroups",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBClusterGroups",
})) as any;

export type DescribeDBClusterGroupSnapshotsError =
  | DBClusterGroupSnapshotNotFoundFault
  | CommonErrors;
/**
 * Returns information about DB cluster group snapshots.
 */
export const describeDBClusterGroupSnapshots: API.PaginatedOperationMethod<
  DescribeDBClusterGroupSnapshotsMessage & RegionInput,
  DescribeDBClusterGroupSnapshotsResponse,
  DescribeDBClusterGroupSnapshotsError,
  Credentials | HttpClient.HttpClient,
  DBClusterGroupSnapshot
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4448, __c139, 0) as any as S.Schema<DescribeDBClusterGroupSnapshotsMessage>,
  output: __S(4450, __c139, 2) as any as S.Schema<DescribeDBClusterGroupSnapshotsResponse>,
  errors: [DBClusterGroupSnapshotNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBClusterGroupSnapshots",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBClusterGroupSnapshots",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBClusterGroupSnapshots",
})) as any;

export type DescribeDBClusterParameterGroupsError = DBParameterGroupNotFoundFault | CommonErrors;
/**
 * Returns a list of `DBClusterParameterGroup` descriptions. If a `DBClusterParameterGroupName` parameter is specified, the list will contain only the description of the specified DB cluster parameter group.
 *
 * For more information on Amazon Aurora, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * For more information on Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide*.
 */
export const describeDBClusterParameterGroups: API.PaginatedOperationMethod<
  DescribeDBClusterParameterGroupsMessage & RegionInput,
  DBClusterParameterGroupsMessage,
  DescribeDBClusterParameterGroupsError,
  Credentials | HttpClient.HttpClient,
  DBClusterParameterGroup
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4480, __c140, 0) as any as S.Schema<DescribeDBClusterParameterGroupsMessage>,
  output: __S(4482, __c140, 2) as any as S.Schema<DBClusterParameterGroupsMessage>,
  errors: [DBParameterGroupNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBClusterParameterGroups",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBClusterParameterGroups",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBClusterParameterGroups",
})) as any;

export type DescribeDBClusterParametersError = DBParameterGroupNotFoundFault | CommonErrors;
/**
 * Returns the detailed parameter list for a particular DB cluster parameter group.
 *
 * For more information on Amazon Aurora, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * For more information on Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide*.
 */
export const describeDBClusterParameters: API.PaginatedOperationMethod<
  DescribeDBClusterParametersMessage & RegionInput,
  DBClusterParameterGroupDetails,
  DescribeDBClusterParametersError,
  Credentials | HttpClient.HttpClient,
  Parameter
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4512, __c141, 0) as any as S.Schema<DescribeDBClusterParametersMessage>,
  output: __S(4513, __c141, 1) as any as S.Schema<DBClusterParameterGroupDetails>,
  errors: [DBParameterGroupNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBClusterParameters",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Parameters",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBClusterParameters",
})) as any;

export type DescribeDBClustersError = DBClusterNotFoundFault | CommonErrors;
/**
 * Describes existing Amazon Aurora DB clusters and Multi-AZ DB clusters. This API supports pagination.
 *
 * For more information on Amazon Aurora DB clusters, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * For more information on Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide*.
 *
 * This operation can also return information for Amazon Neptune DB instances and Amazon DocumentDB instances.
 */
export const describeDBClusters: API.PaginatedOperationMethod<
  DescribeDBClustersMessage & RegionInput,
  DBClusterMessage,
  DescribeDBClustersError,
  Credentials | HttpClient.HttpClient,
  DBCluster
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4576, __c143, 0) as any as S.Schema<DescribeDBClustersMessage>,
  output: __S(4578, __c143, 2) as any as S.Schema<DBClusterMessage>,
  errors: [DBClusterNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBClusters",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBClusters",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBClusters",
})) as any;

export type DescribeDBClusterSnapshotAttributesError =
  | DBClusterSnapshotNotFoundFault
  | CommonErrors;
/**
 * Returns a list of DB cluster snapshot attribute names and values for a manual DB cluster snapshot.
 *
 * When sharing snapshots with other Amazon Web Services accounts, `DescribeDBClusterSnapshotAttributes` returns the `restore` attribute and a list of IDs for the Amazon Web Services accounts that are authorized to copy or restore the manual DB cluster snapshot. If `all` is included in the list of values for the `restore` attribute, then the manual DB cluster snapshot is public and can be copied or restored by all Amazon Web Services accounts.
 *
 * To add or remove access for an Amazon Web Services account to copy or restore a manual DB cluster snapshot, or to make the manual DB cluster snapshot public or private, use the `ModifyDBClusterSnapshotAttribute` API action.
 */
export const describeDBClusterSnapshotAttributes: API.OperationMethod<
  DescribeDBClusterSnapshotAttributesMessage & RegionInput,
  DescribeDBClusterSnapshotAttributesResult,
  DescribeDBClusterSnapshotAttributesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4608, __c144, 0) as any as S.Schema<DescribeDBClusterSnapshotAttributesMessage>,
  output: __S(4609, __c144, 1) as any as S.Schema<DescribeDBClusterSnapshotAttributesResult>,
  errors: [DBClusterSnapshotNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBClusterSnapshotAttributes",
  telemetry: TELEMETRY,
  span: "DescribeDBClusterSnapshotAttributes",
}));

export type DescribeDBClusterSnapshotDataGroupsError =
  | DBClusterSnapshotDataGroupNotFoundFault
  | DBClusterSnapshotNotFoundFault
  | CommonErrors;
/**
 * Returns information about the data groups in DB cluster snapshots.
 */
export const describeDBClusterSnapshotDataGroups: API.PaginatedOperationMethod<
  DescribeDBClusterSnapshotDataGroupsMessage & RegionInput,
  DescribeDBClusterSnapshotDataGroupsResponse,
  DescribeDBClusterSnapshotDataGroupsError,
  Credentials | HttpClient.HttpClient,
  DBClusterSnapshotDataGroup
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4704, __c147, 0) as any as S.Schema<DescribeDBClusterSnapshotDataGroupsMessage>,
  output: __S(4707, __c147, 3) as any as S.Schema<DescribeDBClusterSnapshotDataGroupsResponse>,
  errors: [DBClusterSnapshotDataGroupNotFoundFault, DBClusterSnapshotNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBClusterSnapshotDataGroups",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBClusterSnapshotDataGroups",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBClusterSnapshotDataGroups",
})) as any;

export type DescribeDBClusterSnapshotsError = DBClusterSnapshotNotFoundFault | CommonErrors;
/**
 * Returns information about DB cluster snapshots. This API action supports pagination.
 *
 * For more information on Amazon Aurora DB clusters, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * For more information on Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide*.
 */
export const describeDBClusterSnapshots: API.PaginatedOperationMethod<
  DescribeDBClusterSnapshotsMessage & RegionInput,
  DBClusterSnapshotMessage,
  DescribeDBClusterSnapshotsError,
  Credentials | HttpClient.HttpClient,
  DBClusterSnapshot
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4736, __c148, 0) as any as S.Schema<DescribeDBClusterSnapshotsMessage>,
  output: __S(4738, __c148, 2) as any as S.Schema<DBClusterSnapshotMessage>,
  errors: [DBClusterSnapshotNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBClusterSnapshots",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBClusterSnapshots",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBClusterSnapshots",
})) as any;

export type DescribeDBEngineVersionsError = InvalidParameterCombination | CommonErrors;
/**
 * Describes the properties of specific versions of DB engines.
 */
export const describeDBEngineVersions: API.PaginatedOperationMethod<
  DescribeDBEngineVersionsMessage & RegionInput,
  DBEngineVersionMessage,
  DescribeDBEngineVersionsError,
  Credentials | HttpClient.HttpClient,
  DBEngineVersion
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4768, __c149, 0) as any as S.Schema<DescribeDBEngineVersionsMessage>,
  output: __S(4770, __c149, 2) as any as S.Schema<DBEngineVersionMessage>,
  errors: [InvalidParameterCombination],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBEngineVersions",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBEngineVersions",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBEngineVersions",
})) as any;

export type DescribeDBInstanceAutomatedBackupsError =
  | DBInstanceAutomatedBackupNotFoundFault
  | CommonErrors;
/**
 * Displays backups for both current and deleted instances. For example, use this operation to find details about automated backups for previously deleted instances. Current instances with retention periods greater than zero (0) are returned for both the `DescribeDBInstanceAutomatedBackups` and `DescribeDBInstances` operations.
 *
 * All parameters are optional.
 */
export const describeDBInstanceAutomatedBackups: API.PaginatedOperationMethod<
  DescribeDBInstanceAutomatedBackupsMessage & RegionInput,
  DBInstanceAutomatedBackupMessage,
  DescribeDBInstanceAutomatedBackupsError,
  Credentials | HttpClient.HttpClient,
  DBInstanceAutomatedBackup
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4800, __c150, 0) as any as S.Schema<DescribeDBInstanceAutomatedBackupsMessage>,
  output: __S(4802, __c150, 2) as any as S.Schema<DBInstanceAutomatedBackupMessage>,
  errors: [DBInstanceAutomatedBackupNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBInstanceAutomatedBackups",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBInstanceAutomatedBackups",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBInstanceAutomatedBackups",
})) as any;

export type DescribeDBInstancesError = DBInstanceNotFoundFault | CommonErrors;
/**
 * Describes provisioned RDS instances. This API supports pagination.
 *
 * This operation can also return information for Amazon Neptune DB instances and Amazon DocumentDB instances.
 */
export const describeDBInstances: API.PaginatedOperationMethod<
  DescribeDBInstancesMessage & RegionInput,
  DBInstanceMessage,
  DescribeDBInstancesError,
  Credentials | HttpClient.HttpClient,
  DBInstance
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4832, __c151, 0) as any as S.Schema<DescribeDBInstancesMessage>,
  output: __S(4834, __c151, 2) as any as S.Schema<DBInstanceMessage>,
  errors: [DBInstanceNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBInstances",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBInstances",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBInstances",
})) as any;

export type DescribeDBLogFilesError =
  | DBInstanceNotFoundFault
  | DBInstanceNotReadyFault
  | CommonErrors;
/**
 * Returns a list of DB log files for the DB instance.
 *
 * This command doesn't apply to RDS Custom.
 */
export const describeDBLogFiles: API.PaginatedOperationMethod<
  DescribeDBLogFilesMessage & RegionInput,
  DescribeDBLogFilesResponse,
  DescribeDBLogFilesError,
  Credentials | HttpClient.HttpClient,
  DescribeDBLogFilesDetails
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4864, __c152, 0) as any as S.Schema<DescribeDBLogFilesMessage>,
  output: __S(4867, __c152, 3) as any as S.Schema<DescribeDBLogFilesResponse>,
  errors: [DBInstanceNotFoundFault, DBInstanceNotReadyFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBLogFiles",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DescribeDBLogFiles",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBLogFiles",
})) as any;

export type DescribeDBMajorEngineVersionsError = CommonErrors;
/**
 * Describes the properties of specific major versions of DB engines.
 */
export const describeDBMajorEngineVersions: API.PaginatedOperationMethod<
  DescribeDBMajorEngineVersionsRequest & RegionInput,
  DescribeDBMajorEngineVersionsResponse,
  DescribeDBMajorEngineVersionsError,
  Credentials | HttpClient.HttpClient,
  DBMajorEngineVersion
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4896, __c153, 0) as any as S.Schema<DescribeDBMajorEngineVersionsRequest>,
  output: __S(4901, __c153, 5) as any as S.Schema<DescribeDBMajorEngineVersionsResponse>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBMajorEngineVersions",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBMajorEngineVersions",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBMajorEngineVersions",
})) as any;

export type DescribeDBParameterGroupsError = DBParameterGroupNotFoundFault | CommonErrors;
/**
 * Returns a list of `DBParameterGroup` descriptions. If a `DBParameterGroupName` is specified, the list will contain only the description of the specified DB parameter group.
 */
export const describeDBParameterGroups: API.PaginatedOperationMethod<
  DescribeDBParameterGroupsMessage & RegionInput,
  DBParameterGroupsMessage,
  DescribeDBParameterGroupsError,
  Credentials | HttpClient.HttpClient,
  DBParameterGroup
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4928, __c154, 0) as any as S.Schema<DescribeDBParameterGroupsMessage>,
  output: __S(4930, __c154, 2) as any as S.Schema<DBParameterGroupsMessage>,
  errors: [DBParameterGroupNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBParameterGroups",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBParameterGroups",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBParameterGroups",
})) as any;

export type DescribeDBParametersError = DBParameterGroupNotFoundFault | CommonErrors;
/**
 * Returns the detailed parameter list for a particular DB parameter group.
 */
export const describeDBParameters: API.PaginatedOperationMethod<
  DescribeDBParametersMessage & RegionInput,
  DBParameterGroupDetails,
  DescribeDBParametersError,
  Credentials | HttpClient.HttpClient,
  Parameter
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4960, __c155, 0) as any as S.Schema<DescribeDBParametersMessage>,
  output: __S(4961, __c155, 1) as any as S.Schema<DBParameterGroupDetails>,
  errors: [DBParameterGroupNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBParameters",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Parameters",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBParameters",
})) as any;

export type DescribeDBProxiesError = DBProxyNotFoundFault | CommonErrors;
/**
 * Returns information about DB proxies.
 */
export const describeDBProxies: API.PaginatedOperationMethod<
  DescribeDBProxiesRequest & RegionInput,
  DescribeDBProxiesResponse,
  DescribeDBProxiesError,
  Credentials | HttpClient.HttpClient,
  DBProxy
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4992, __c156, 0) as any as S.Schema<DescribeDBProxiesRequest>,
  output: __S(4994, __c156, 2) as any as S.Schema<DescribeDBProxiesResponse>,
  errors: [DBProxyNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBProxies",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBProxies",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBProxies",
})) as any;

export type DescribeDBProxyEndpointsError =
  | DBProxyEndpointNotFoundFault
  | DBProxyNotFoundFault
  | CommonErrors;
/**
 * Returns information about DB proxy endpoints.
 */
export const describeDBProxyEndpoints: API.PaginatedOperationMethod<
  DescribeDBProxyEndpointsRequest & RegionInput,
  DescribeDBProxyEndpointsResponse,
  DescribeDBProxyEndpointsError,
  Credentials | HttpClient.HttpClient,
  DBProxyEndpoint
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5024, __c157, 0) as any as S.Schema<DescribeDBProxyEndpointsRequest>,
  output: __S(5026, __c157, 2) as any as S.Schema<DescribeDBProxyEndpointsResponse>,
  errors: [DBProxyEndpointNotFoundFault, DBProxyNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBProxyEndpoints",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBProxyEndpoints",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBProxyEndpoints",
})) as any;

export type DescribeDBProxyTargetGroupsError =
  | DBProxyNotFoundFault
  | DBProxyTargetGroupNotFoundFault
  | InvalidDBProxyStateFault
  | CommonErrors;
/**
 * Returns information about DB proxy target groups, represented by `DBProxyTargetGroup` data structures.
 */
export const describeDBProxyTargetGroups: API.PaginatedOperationMethod<
  DescribeDBProxyTargetGroupsRequest & RegionInput,
  DescribeDBProxyTargetGroupsResponse,
  DescribeDBProxyTargetGroupsError,
  Credentials | HttpClient.HttpClient,
  DBProxyTargetGroup
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5056, __c158, 0) as any as S.Schema<DescribeDBProxyTargetGroupsRequest>,
  output: __S(5058, __c158, 2) as any as S.Schema<DescribeDBProxyTargetGroupsResponse>,
  errors: [DBProxyNotFoundFault, DBProxyTargetGroupNotFoundFault, InvalidDBProxyStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBProxyTargetGroups",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "TargetGroups",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBProxyTargetGroups",
})) as any;

export type DescribeDBProxyTargetsError =
  | DBProxyNotFoundFault
  | DBProxyTargetGroupNotFoundFault
  | DBProxyTargetNotFoundFault
  | InvalidDBProxyStateFault
  | CommonErrors;
/**
 * Returns information about `DBProxyTarget` objects. This API supports pagination.
 */
export const describeDBProxyTargets: API.PaginatedOperationMethod<
  DescribeDBProxyTargetsRequest & RegionInput,
  DescribeDBProxyTargetsResponse,
  DescribeDBProxyTargetsError,
  Credentials | HttpClient.HttpClient,
  DBProxyTarget
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5120, __c160, 0) as any as S.Schema<DescribeDBProxyTargetsRequest>,
  output: __S(5121, __c160, 1) as any as S.Schema<DescribeDBProxyTargetsResponse>,
  errors: [
    DBProxyNotFoundFault,
    DBProxyTargetGroupNotFoundFault,
    DBProxyTargetNotFoundFault,
    InvalidDBProxyStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBProxyTargets",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Targets",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBProxyTargets",
})) as any;

export type DescribeDBRecommendationsError = CommonErrors;
/**
 * Describes the recommendations to resolve the issues for your DB instances, DB clusters, and DB parameter groups.
 */
export const describeDBRecommendations: API.PaginatedOperationMethod<
  DescribeDBRecommendationsMessage & RegionInput,
  DBRecommendationsMessage,
  DescribeDBRecommendationsError,
  Credentials | HttpClient.HttpClient,
  DBRecommendation
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5184, __c162, 0) as any as S.Schema<DescribeDBRecommendationsMessage>,
  output: __S(5186, __c162, 2) as any as S.Schema<DBRecommendationsMessage>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBRecommendations",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBRecommendations",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBRecommendations",
})) as any;

export type DescribeDBSecurityGroupsError = DBSecurityGroupNotFoundFault | CommonErrors;
/**
 * Returns a list of `DBSecurityGroup` descriptions. If a `DBSecurityGroupName` is specified, the list will contain only the descriptions of the specified DB security group.
 *
 * EC2-Classic was retired on August 15, 2022. If you haven't migrated from EC2-Classic to a VPC, we recommend that you migrate as soon as possible. For more information, see Migrate from EC2-Classic to a VPC in the *Amazon EC2 User Guide*, the blog EC2-Classic Networking is Retiring - Here's How to Prepare, and Moving a DB instance not in a VPC into a VPC in the *Amazon RDS User Guide*.
 */
export const describeDBSecurityGroups: API.PaginatedOperationMethod<
  DescribeDBSecurityGroupsMessage & RegionInput,
  DBSecurityGroupMessage,
  DescribeDBSecurityGroupsError,
  Credentials | HttpClient.HttpClient,
  DBSecurityGroup
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5248, __c164, 0) as any as S.Schema<DescribeDBSecurityGroupsMessage>,
  output: __S(5250, __c164, 2) as any as S.Schema<DBSecurityGroupMessage>,
  errors: [DBSecurityGroupNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBSecurityGroups",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBSecurityGroups",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBSecurityGroups",
})) as any;

export type DescribeDBShardGroupsError =
  | DBClusterNotFoundFault
  | DBShardGroupNotFoundFault
  | CommonErrors;
/**
 * Describes existing Aurora Limitless Database DB shard groups.
 */
export const describeDBShardGroups: API.OperationMethod<
  DescribeDBShardGroupsMessage & RegionInput,
  DescribeDBShardGroupsResponse,
  DescribeDBShardGroupsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5280, __c165, 0) as any as S.Schema<DescribeDBShardGroupsMessage>,
  output: __S(5282, __c165, 2) as any as S.Schema<DescribeDBShardGroupsResponse>,
  errors: [DBClusterNotFoundFault, DBShardGroupNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBShardGroups",
  telemetry: TELEMETRY,
  span: "DescribeDBShardGroups",
}));

export type DescribeDBSnapshotAttributesError = DBSnapshotNotFoundFault | CommonErrors;
/**
 * Returns a list of DB snapshot attribute names and values for a manual DB snapshot.
 *
 * When sharing snapshots with other Amazon Web Services accounts, `DescribeDBSnapshotAttributes` returns the `restore` attribute and a list of IDs for the Amazon Web Services accounts that are authorized to copy or restore the manual DB snapshot. If `all` is included in the list of values for the `restore` attribute, then the manual DB snapshot is public and can be copied or restored by all Amazon Web Services accounts.
 *
 * To add or remove access for an Amazon Web Services account to copy or restore a manual DB snapshot, or to make the manual DB snapshot public or private, use the `ModifyDBSnapshotAttribute` API action.
 */
export const describeDBSnapshotAttributes: API.OperationMethod<
  DescribeDBSnapshotAttributesMessage & RegionInput,
  DescribeDBSnapshotAttributesResult,
  DescribeDBSnapshotAttributesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5312, __c166, 0) as any as S.Schema<DescribeDBSnapshotAttributesMessage>,
  output: __S(5313, __c166, 1) as any as S.Schema<DescribeDBSnapshotAttributesResult>,
  errors: [DBSnapshotNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBSnapshotAttributes",
  telemetry: TELEMETRY,
  span: "DescribeDBSnapshotAttributes",
}));

export type DescribeDBSnapshotsError = DBSnapshotNotFoundFault | CommonErrors;
/**
 * Returns information about DB snapshots. This API action supports pagination.
 */
export const describeDBSnapshots: API.PaginatedOperationMethod<
  DescribeDBSnapshotsMessage & RegionInput,
  DBSnapshotMessage,
  DescribeDBSnapshotsError,
  Credentials | HttpClient.HttpClient,
  DBSnapshot
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5376, __c168, 0) as any as S.Schema<DescribeDBSnapshotsMessage>,
  output: __S(5378, __c168, 2) as any as S.Schema<DBSnapshotMessage>,
  errors: [DBSnapshotNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBSnapshots",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBSnapshots",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBSnapshots",
})) as any;

export type DescribeDBSnapshotTenantDatabasesError = DBSnapshotNotFoundFault | CommonErrors;
/**
 * Describes the tenant databases that exist in a DB snapshot. This command only applies to RDS for Oracle DB instances in the multi-tenant configuration.
 *
 * You can use this command to inspect the tenant databases within a snapshot before restoring it. You can't directly interact with the tenant databases in a DB snapshot. If you restore a snapshot that was taken from DB instance using the multi-tenant configuration, you restore all its tenant databases.
 */
export const describeDBSnapshotTenantDatabases: API.PaginatedOperationMethod<
  DescribeDBSnapshotTenantDatabasesMessage & RegionInput,
  DBSnapshotTenantDatabasesMessage,
  DescribeDBSnapshotTenantDatabasesError,
  Credentials | HttpClient.HttpClient,
  DBSnapshotTenantDatabase
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5408, __c169, 0) as any as S.Schema<DescribeDBSnapshotTenantDatabasesMessage>,
  output: __S(5411, __c169, 3) as any as S.Schema<DBSnapshotTenantDatabasesMessage>,
  errors: [DBSnapshotNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBSnapshotTenantDatabases",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBSnapshotTenantDatabases",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBSnapshotTenantDatabases",
})) as any;

export type DescribeDBSubnetGroupsError = DBSubnetGroupNotFoundFault | CommonErrors;
/**
 * Returns a list of DBSubnetGroup descriptions. If a DBSubnetGroupName is specified, the list will contain only the descriptions of the specified DBSubnetGroup.
 *
 * For an overview of CIDR ranges, go to the Wikipedia Tutorial.
 */
export const describeDBSubnetGroups: API.PaginatedOperationMethod<
  DescribeDBSubnetGroupsMessage & RegionInput,
  DBSubnetGroupMessage,
  DescribeDBSubnetGroupsError,
  Credentials | HttpClient.HttpClient,
  DBSubnetGroup
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5440, __c170, 0) as any as S.Schema<DescribeDBSubnetGroupsMessage>,
  output: __S(5442, __c170, 2) as any as S.Schema<DBSubnetGroupMessage>,
  errors: [DBSubnetGroupNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDBSubnetGroups",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "DBSubnetGroups",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeDBSubnetGroups",
})) as any;

export type DescribeEngineDefaultClusterParametersError = CommonErrors;
/**
 * Returns the default engine and system parameter information for the cluster database engine.
 *
 * For more information on Amazon Aurora, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 */
export const describeEngineDefaultClusterParameters: API.PaginatedOperationMethod<
  DescribeEngineDefaultClusterParametersMessage & RegionInput,
  DescribeEngineDefaultClusterParametersResult,
  DescribeEngineDefaultClusterParametersError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5472, __c171, 0) as any as S.Schema<DescribeEngineDefaultClusterParametersMessage>,
  output: __S(5473, __c171, 1) as any as S.Schema<DescribeEngineDefaultClusterParametersResult>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeEngineDefaultClusterParameters",
  pagination: {
    inputToken: "Marker",
    outputToken: "EngineDefaults.Marker",
    items: "EngineDefaults.Parameters",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeEngineDefaultClusterParameters",
})) as any;

export type DescribeEngineDefaultParametersError = CommonErrors;
/**
 * Returns the default engine and system parameter information for the specified database engine.
 */
export const describeEngineDefaultParameters: API.PaginatedOperationMethod<
  DescribeEngineDefaultParametersMessage & RegionInput,
  DescribeEngineDefaultParametersResult,
  DescribeEngineDefaultParametersError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5536, __c173, 0) as any as S.Schema<DescribeEngineDefaultParametersMessage>,
  output: __S(5537, __c173, 1) as any as S.Schema<DescribeEngineDefaultParametersResult>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeEngineDefaultParameters",
  pagination: {
    inputToken: "Marker",
    outputToken: "EngineDefaults.Marker",
    items: "EngineDefaults.Parameters",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeEngineDefaultParameters",
})) as any;

export type DescribeEventCategoriesError = CommonErrors;
/**
 * Displays a list of categories for all event source types, or, if specified, for a specified source type. You can also see this list in the "Amazon RDS event categories and event messages" section of the *Amazon RDS User Guide* or the *Amazon Aurora User Guide* .
 */
export const describeEventCategories: API.OperationMethod<
  DescribeEventCategoriesMessage & RegionInput,
  EventCategoriesMessage,
  DescribeEventCategoriesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5568, __c174, 0) as any as S.Schema<DescribeEventCategoriesMessage>,
  output: __S(5571, __c174, 3) as any as S.Schema<EventCategoriesMessage>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeEventCategories",
  telemetry: TELEMETRY,
  span: "DescribeEventCategories",
}));

export type DescribeEventsError = CommonErrors;
/**
 * Returns events related to DB instances, DB clusters, DB parameter groups, DB security groups, DB snapshots, DB cluster snapshots, and RDS Proxies for the past 14 days. Events specific to a particular DB instance, DB cluster, DB parameter group, DB security group, DB snapshot, DB cluster snapshot group, or RDS Proxy can be obtained by providing the name as a parameter.
 *
 * For more information on working with events, see Monitoring Amazon RDS events in the *Amazon RDS User Guide* and Monitoring Amazon Aurora events in the *Amazon Aurora User Guide*.
 *
 * By default, RDS returns events that were generated in the past hour.
 */
export const describeEvents: API.PaginatedOperationMethod<
  DescribeEventsMessage & RegionInput,
  EventsMessage,
  DescribeEventsError,
  Credentials | HttpClient.HttpClient,
  Event
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5600, __c175, 0) as any as S.Schema<DescribeEventsMessage>,
  output: __S(5603, __c175, 3) as any as S.Schema<EventsMessage>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeEvents",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Events",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeEvents",
})) as any;

export type DescribeEventSubscriptionsError = SubscriptionNotFoundFault | CommonErrors;
/**
 * Lists all the subscription descriptions for a customer account. The description for a subscription includes `SubscriptionName`, `SNSTopicARN`, `CustomerID`, `SourceType`, `SourceID`, `CreationTime`, and `Status`.
 *
 * If you specify a `SubscriptionName`, lists the description for that subscription.
 */
export const describeEventSubscriptions: API.PaginatedOperationMethod<
  DescribeEventSubscriptionsMessage & RegionInput,
  EventSubscriptionsMessage,
  DescribeEventSubscriptionsError,
  Credentials | HttpClient.HttpClient,
  EventSubscription
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5632, __c176, 0) as any as S.Schema<DescribeEventSubscriptionsMessage>,
  output: __S(5634, __c176, 2) as any as S.Schema<EventSubscriptionsMessage>,
  errors: [SubscriptionNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeEventSubscriptions",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "EventSubscriptionsList",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeEventSubscriptions",
})) as any;

export type DescribeExportTasksError = ExportTaskNotFoundFault | CommonErrors;
/**
 * Returns information about a snapshot or cluster export to Amazon S3. This API operation supports pagination.
 */
export const describeExportTasks: API.PaginatedOperationMethod<
  DescribeExportTasksMessage & RegionInput,
  ExportTasksMessage,
  DescribeExportTasksError,
  Credentials | HttpClient.HttpClient,
  ExportTask
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5664, __c177, 0) as any as S.Schema<DescribeExportTasksMessage>,
  output: __S(5666, __c177, 2) as any as S.Schema<ExportTasksMessage>,
  errors: [ExportTaskNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeExportTasks",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "ExportTasks",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeExportTasks",
})) as any;

export type DescribeGlobalClustersError = GlobalClusterNotFoundFault | CommonErrors;
/**
 * Returns information about Aurora global database clusters. This API supports pagination.
 *
 * For more information on Amazon Aurora, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * This action only applies to Aurora DB clusters.
 */
export const describeGlobalClusters: API.PaginatedOperationMethod<
  DescribeGlobalClustersMessage & RegionInput,
  GlobalClustersMessage,
  DescribeGlobalClustersError,
  Credentials | HttpClient.HttpClient,
  GlobalCluster
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5696, __c178, 0) as any as S.Schema<DescribeGlobalClustersMessage>,
  output: __S(5698, __c178, 2) as any as S.Schema<GlobalClustersMessage>,
  errors: [GlobalClusterNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeGlobalClusters",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "GlobalClusters",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeGlobalClusters",
})) as any;

export type DescribeIntegrationsError = IntegrationNotFoundFault | CommonErrors;
/**
 * Describe one or more zero-ETL integrations with Amazon Redshift.
 */
export const describeIntegrations: API.PaginatedOperationMethod<
  DescribeIntegrationsMessage & RegionInput,
  DescribeIntegrationsResponse,
  DescribeIntegrationsError,
  Credentials | HttpClient.HttpClient,
  Integration
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5728, __c179, 0) as any as S.Schema<DescribeIntegrationsMessage>,
  output: __S(5730, __c179, 2) as any as S.Schema<DescribeIntegrationsResponse>,
  errors: [IntegrationNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeIntegrations",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "Integrations",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeIntegrations",
})) as any;

export type DescribeOptionGroupOptionsError = CommonErrors;
/**
 * Describes all available options for the specified engine.
 */
export const describeOptionGroupOptions: API.PaginatedOperationMethod<
  DescribeOptionGroupOptionsMessage & RegionInput,
  OptionGroupOptionsMessage,
  DescribeOptionGroupOptionsError,
  Credentials | HttpClient.HttpClient,
  OptionGroupOption
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5760, __c180, 0) as any as S.Schema<DescribeOptionGroupOptionsMessage>,
  output: __S(5771, __c180, 11) as any as S.Schema<OptionGroupOptionsMessage>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeOptionGroupOptions",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "OptionGroupOptions",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeOptionGroupOptions",
})) as any;

export type DescribeOptionGroupsError = OptionGroupNotFoundFault | CommonErrors;
/**
 * Describes the available option groups.
 */
export const describeOptionGroups: API.PaginatedOperationMethod<
  DescribeOptionGroupsMessage & RegionInput,
  OptionGroups,
  DescribeOptionGroupsError,
  Credentials | HttpClient.HttpClient,
  OptionGroup
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5792, __c181, 0) as any as S.Schema<DescribeOptionGroupsMessage>,
  output: __S(5794, __c181, 2) as any as S.Schema<OptionGroups>,
  errors: [OptionGroupNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeOptionGroups",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "OptionGroupsList",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeOptionGroups",
})) as any;

export type DescribeOrderableDBInstanceOptionsError = CommonErrors;
/**
 * Describes the orderable DB instance options for a specified DB engine.
 */
export const describeOrderableDBInstanceOptions: API.PaginatedOperationMethod<
  DescribeOrderableDBInstanceOptionsMessage & RegionInput,
  OrderableDBInstanceOptionsMessage,
  DescribeOrderableDBInstanceOptionsError,
  Credentials | HttpClient.HttpClient,
  OrderableDBInstanceOption
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5824, __c182, 0) as any as S.Schema<DescribeOrderableDBInstanceOptionsMessage>,
  output: __S(5831, __c182, 7) as any as S.Schema<OrderableDBInstanceOptionsMessage>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeOrderableDBInstanceOptions",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "OrderableDBInstanceOptions",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeOrderableDBInstanceOptions",
})) as any;

export type DescribePendingMaintenanceActionsError = ResourceNotFoundFault | CommonErrors;
/**
 * Returns a list of resources (for example, DB instances) that have at least one pending maintenance action.
 *
 * This API follows an eventual consistency model. This means that the result of the `DescribePendingMaintenanceActions` command might not be immediately visible to all subsequent RDS commands. Keep this in mind when you use `DescribePendingMaintenanceActions` immediately after using a previous API command such as `ApplyPendingMaintenanceActions`.
 */
export const describePendingMaintenanceActions: API.PaginatedOperationMethod<
  DescribePendingMaintenanceActionsMessage & RegionInput,
  PendingMaintenanceActionsMessage,
  DescribePendingMaintenanceActionsError,
  Credentials | HttpClient.HttpClient,
  ResourcePendingMaintenanceActions
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5888, __c184, 0) as any as S.Schema<DescribePendingMaintenanceActionsMessage>,
  output: __S(5890, __c184, 2) as any as S.Schema<PendingMaintenanceActionsMessage>,
  errors: [ResourceNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribePendingMaintenanceActions",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "PendingMaintenanceActions",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribePendingMaintenanceActions",
})) as any;

export type DescribeReservedDBInstancesError = ReservedDBInstanceNotFoundFault | CommonErrors;
/**
 * Returns information about reserved DB instances for this account, or about a specified reserved DB instance.
 */
export const describeReservedDBInstances: API.PaginatedOperationMethod<
  DescribeReservedDBInstancesMessage & RegionInput,
  ReservedDBInstanceMessage,
  DescribeReservedDBInstancesError,
  Credentials | HttpClient.HttpClient,
  ReservedDBInstance
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(5920, __c185, 0) as any as S.Schema<DescribeReservedDBInstancesMessage>,
  output: __S(5922, __c185, 2) as any as S.Schema<ReservedDBInstanceMessage>,
  errors: [ReservedDBInstanceNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeReservedDBInstances",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "ReservedDBInstances",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeReservedDBInstances",
})) as any;

export type DescribeReservedDBInstancesOfferingsError =
  | ReservedDBInstancesOfferingNotFoundFault
  | CommonErrors;
/**
 * Lists available reserved DB instance offerings.
 */
export const describeReservedDBInstancesOfferings: API.PaginatedOperationMethod<
  DescribeReservedDBInstancesOfferingsMessage & RegionInput,
  ReservedDBInstancesOfferingMessage,
  DescribeReservedDBInstancesOfferingsError,
  Credentials | HttpClient.HttpClient,
  ReservedDBInstancesOffering
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(6016, __c188, 0) as any as S.Schema<DescribeReservedDBInstancesOfferingsMessage>,
  output: __S(6019, __c188, 3) as any as S.Schema<ReservedDBInstancesOfferingMessage>,
  errors: [ReservedDBInstancesOfferingNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeReservedDBInstancesOfferings",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "ReservedDBInstancesOfferings",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeReservedDBInstancesOfferings",
})) as any;

export type DescribeServerlessV2PlatformVersionsError = CommonErrors;
/**
 * Describes the properties of specific platform versions for Aurora Serverless v2.
 */
export const describeServerlessV2PlatformVersions: API.PaginatedOperationMethod<
  DescribeServerlessV2PlatformVersionsMessage & RegionInput,
  ServerlessV2PlatformVersionsMessage,
  DescribeServerlessV2PlatformVersionsError,
  Credentials | HttpClient.HttpClient,
  ServerlessV2PlatformVersionInfo
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(6048, __c189, 0) as any as S.Schema<DescribeServerlessV2PlatformVersionsMessage>,
  output: __S(6051, __c189, 3) as any as S.Schema<ServerlessV2PlatformVersionsMessage>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeServerlessV2PlatformVersions",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "ServerlessV2PlatformVersions",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeServerlessV2PlatformVersions",
})) as any;

export type DescribeSourceRegionsError = CommonErrors;
/**
 * Returns a list of the source Amazon Web Services Regions where the current Amazon Web Services Region can create a read replica, copy a DB snapshot from, or replicate automated backups from.
 *
 * Use this operation to determine whether cross-Region features are supported between other Regions and your current Region. This operation supports pagination.
 *
 * To return information about the Regions that are enabled for your account, or all Regions, use the EC2 operation `DescribeRegions`. For more information, see DescribeRegions in the *Amazon EC2 API Reference*.
 */
export const describeSourceRegions: API.PaginatedOperationMethod<
  DescribeSourceRegionsMessage & RegionInput,
  SourceRegionMessage,
  DescribeSourceRegionsError,
  Credentials | HttpClient.HttpClient,
  SourceRegion
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(6080, __c190, 0) as any as S.Schema<DescribeSourceRegionsMessage>,
  output: __S(6083, __c190, 3) as any as S.Schema<SourceRegionMessage>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeSourceRegions",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "SourceRegions",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeSourceRegions",
})) as any;

export type DescribeTenantDatabasesError = DBInstanceNotFoundFault | CommonErrors;
/**
 * Describes the tenant databases in a DB instance that uses the multi-tenant configuration. Only RDS for Oracle CDB instances are supported.
 */
export const describeTenantDatabases: API.PaginatedOperationMethod<
  DescribeTenantDatabasesMessage & RegionInput,
  TenantDatabasesMessage,
  DescribeTenantDatabasesError,
  Credentials | HttpClient.HttpClient,
  TenantDatabase
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(6112, __c191, 0) as any as S.Schema<DescribeTenantDatabasesMessage>,
  output: __S(6114, __c191, 2) as any as S.Schema<TenantDatabasesMessage>,
  errors: [DBInstanceNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeTenantDatabases",
  pagination: {
    inputToken: "Marker",
    outputToken: "Marker",
    items: "TenantDatabases",
    pageSize: "MaxRecords",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeTenantDatabases",
})) as any;

export type DescribeValidDBInstanceModificationsError =
  | DBInstanceNotFoundFault
  | InvalidDBInstanceStateFault
  | CommonErrors;
/**
 * You can call `DescribeValidDBInstanceModifications` to learn what modifications you can make to your DB instance. You can use this information when you call `ModifyDBInstance`.
 *
 * This command doesn't apply to RDS Custom.
 */
export const describeValidDBInstanceModifications: API.OperationMethod<
  DescribeValidDBInstanceModificationsMessage & RegionInput,
  DescribeValidDBInstanceModificationsResult,
  DescribeValidDBInstanceModificationsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6144, __c192, 0) as any as S.Schema<DescribeValidDBInstanceModificationsMessage>,
  output: __S(6155, __c192, 11) as any as S.Schema<DescribeValidDBInstanceModificationsResult>,
  errors: [DBInstanceNotFoundFault, InvalidDBInstanceStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeValidDBInstanceModifications",
  telemetry: TELEMETRY,
  span: "DescribeValidDBInstanceModifications",
}));

export type DisableHttpEndpointError =
  | InvalidResourceStateFault
  | ResourceNotFoundFault
  | CommonErrors;
/**
 * Disables the HTTP endpoint for the specified DB cluster. Disabling this endpoint disables RDS Data API.
 *
 * For more information, see Using RDS Data API in the *Amazon Aurora User Guide*.
 *
 * This operation applies only to Aurora Serverless v2 and provisioned DB clusters. To disable the HTTP endpoint for Aurora Serverless v1 DB clusters, use the `EnableHttpEndpoint` parameter of the `ModifyDBCluster` operation.
 */
export const disableHttpEndpoint: API.OperationMethod<
  DisableHttpEndpointRequest & RegionInput,
  DisableHttpEndpointResponse,
  DisableHttpEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6176, __c193, 0) as any as S.Schema<DisableHttpEndpointRequest>,
  output: __S(6177, __c193, 1) as any as S.Schema<DisableHttpEndpointResponse>,
  errors: [InvalidResourceStateFault, ResourceNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisableHttpEndpoint",
  telemetry: TELEMETRY,
  span: "DisableHttpEndpoint",
}));

export type DownloadDBLogFilePortionError =
  | DBInstanceNotFoundFault
  | DBInstanceNotReadyFault
  | DBLogFileNotFoundFault
  | CommonErrors;
/**
 * Downloads all or a portion of the specified log file, up to 1 MB in size.
 *
 * This command doesn't apply to RDS Custom.
 *
 * This operation uses resources on database instances. Because of this, we recommend publishing database logs to CloudWatch and then using the GetLogEvents operation. For more information, see GetLogEvents in the *Amazon CloudWatch Logs API Reference*.
 */
export const downloadDBLogFilePortion: API.PaginatedOperationMethod<
  DownloadDBLogFilePortionMessage & RegionInput,
  DownloadDBLogFilePortionDetails,
  DownloadDBLogFilePortionError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(6208, __c194, 0) as any as S.Schema<DownloadDBLogFilePortionMessage>,
  output: __S(6209, __c194, 1) as any as S.Schema<DownloadDBLogFilePortionDetails>,
  errors: [DBInstanceNotFoundFault, DBInstanceNotReadyFault, DBLogFileNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DownloadDBLogFilePortion",
  pagination: { inputToken: "Marker", outputToken: "Marker", pageSize: "NumberOfLines" } as const,
  telemetry: TELEMETRY,
  span: "DownloadDBLogFilePortion",
})) as any;

export type EnableHttpEndpointError =
  | InvalidResourceStateFault
  | ResourceNotFoundFault
  | CommonErrors;
/**
 * Enables the HTTP endpoint for the DB cluster. By default, the HTTP endpoint isn't enabled.
 *
 * When enabled, this endpoint provides a connectionless web service API (RDS Data API) for running SQL queries on the Aurora DB cluster. You can also query your database from inside the RDS console with the RDS query editor.
 *
 * For more information, see Using RDS Data API in the *Amazon Aurora User Guide*.
 *
 * This operation applies only to Aurora Serverless v2 and provisioned DB clusters. To enable the HTTP endpoint for Aurora Serverless v1 DB clusters, use the `EnableHttpEndpoint` parameter of the `ModifyDBCluster` operation.
 */
export const enableHttpEndpoint: API.OperationMethod<
  EnableHttpEndpointRequest & RegionInput,
  EnableHttpEndpointResponse,
  EnableHttpEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6240, __c195, 0) as any as S.Schema<EnableHttpEndpointRequest>,
  output: __S(6241, __c195, 1) as any as S.Schema<EnableHttpEndpointResponse>,
  errors: [InvalidResourceStateFault, ResourceNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "EnableHttpEndpoint",
  telemetry: TELEMETRY,
  span: "EnableHttpEndpoint",
}));

export type FailoverDBClusterError =
  | DBClusterNotFoundFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | CommonErrors;
/**
 * Forces a failover for a DB cluster.
 *
 * For an Aurora DB cluster, failover for a DB cluster promotes one of the Aurora Replicas (read-only instances) in the DB cluster to be the primary DB instance (the cluster writer).
 *
 * For a Multi-AZ DB cluster, after RDS terminates the primary DB instance, the internal monitoring system detects that the primary DB instance is unhealthy and promotes a readable standby (read-only instances) in the DB cluster to be the primary DB instance (the cluster writer). Failover times are typically less than 35 seconds.
 *
 * An Amazon Aurora DB cluster automatically fails over to an Aurora Replica, if one exists, when the primary DB instance fails. A Multi-AZ DB cluster automatically fails over to a readable standby DB instance when the primary DB instance fails.
 *
 * To simulate a failure of a primary instance for testing, you can force a failover. Because each instance in a DB cluster has its own endpoint address, make sure to clean up and re-establish any existing connections that use those endpoint addresses when the failover is complete.
 *
 * For more information on Amazon Aurora DB clusters, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * For more information on Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide*.
 */
export const failoverDBCluster: API.OperationMethod<
  FailoverDBClusterMessage & RegionInput,
  FailoverDBClusterResult,
  FailoverDBClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6272, __c196, 0) as any as S.Schema<FailoverDBClusterMessage>,
  output: __S(6273, __c196, 1) as any as S.Schema<FailoverDBClusterResult>,
  errors: [DBClusterNotFoundFault, InvalidDBClusterStateFault, InvalidDBInstanceStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "FailoverDBCluster",
  telemetry: TELEMETRY,
  span: "FailoverDBCluster",
}));

export type FailoverGlobalClusterError =
  | DBClusterNotFoundFault
  | GlobalClusterNotFoundFault
  | InvalidDBClusterStateFault
  | InvalidGlobalClusterStateFault
  | CommonErrors;
/**
 * Promotes the specified secondary DB cluster to be the primary DB cluster in the global database cluster to fail over or switch over a global database. Switchover operations were previously called "managed planned failovers."
 *
 * Although this operation can be used either to fail over or to switch over a global database cluster, its intended use is for global database failover. To switch over a global database cluster, we recommend that you use the SwitchoverGlobalCluster operation instead.
 *
 * How you use this operation depends on whether you are failing over or switching over your global database cluster:
 *
 * - Failing over - Specify the `AllowDataLoss` parameter and don't specify the `Switchover` parameter.
 *
 * - Switching over - Specify the `Switchover` parameter or omit it, but don't specify the `AllowDataLoss` parameter.
 *
 * **About failing over and switching over**
 *
 * While failing over and switching over a global database cluster both change the primary DB cluster, you use these operations for different reasons:
 *
 * - *Failing over* - Use this operation to respond to an unplanned event, such as a Regional disaster in the primary Region. Failing over can result in a loss of write transaction data that wasn't replicated to the chosen secondary before the failover event occurred. However, the recovery process that promotes a DB instance on the chosen seconday DB cluster to be the primary writer DB instance guarantees that the data is in a transactionally consistent state.
 *
 * For more information about failing over an Amazon Aurora global database, see Performing managed failovers for Aurora global databases in the *Amazon Aurora User Guide*.
 *
 * - *Switching over* - Use this operation on a healthy global database cluster for planned events, such as Regional rotation or to fail back to the original primary DB cluster after a failover operation. With this operation, there is no data loss.
 *
 * For more information about switching over an Amazon Aurora global database, see Performing switchovers for Aurora global databases in the *Amazon Aurora User Guide*.
 */
export const failoverGlobalCluster: API.OperationMethod<
  FailoverGlobalClusterMessage & RegionInput,
  FailoverGlobalClusterResult,
  FailoverGlobalClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6304, __c197, 0) as any as S.Schema<FailoverGlobalClusterMessage>,
  output: __S(6305, __c197, 1) as any as S.Schema<FailoverGlobalClusterResult>,
  errors: [
    DBClusterNotFoundFault,
    GlobalClusterNotFoundFault,
    InvalidDBClusterStateFault,
    InvalidGlobalClusterStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "FailoverGlobalCluster",
  telemetry: TELEMETRY,
  span: "FailoverGlobalCluster",
}));

export type ListTagsForResourceError =
  | BlueGreenDeploymentNotFoundFault
  | BranchNotFoundFault
  | DataGroupNotFoundFault
  | DBCapacityReservationNotFoundFault
  | DBClusterGroupAutomatedBackupNotFoundFault
  | DBClusterGroupNotFoundFault
  | DBClusterGroupSnapshotNotFoundFault
  | DBClusterNotFoundFault
  | DBInstanceNotFoundFault
  | DBProxyEndpointNotFoundFault
  | DBProxyNotFoundFault
  | DBProxyTargetGroupNotFoundFault
  | DBShardGroupNotFoundFault
  | DBSnapshotNotFoundFault
  | DBSnapshotTenantDatabaseNotFoundFault
  | IntegrationNotFoundFault
  | TenantDatabaseNotFoundFault
  | CommonErrors;
/**
 * Lists all tags on an Amazon RDS resource.
 *
 * For an overview on tagging an Amazon RDS resource, see Tagging Amazon RDS Resources in the *Amazon RDS User Guide* or Tagging Amazon Aurora and Amazon RDS Resources in the *Amazon Aurora User Guide*.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceMessage & RegionInput,
  TagListMessage,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6336, __c198, 0) as any as S.Schema<ListTagsForResourceMessage>,
  output: __S(6337, __c198, 1) as any as S.Schema<TagListMessage>,
  errors: [
    BlueGreenDeploymentNotFoundFault,
    BranchNotFoundFault,
    DataGroupNotFoundFault,
    DBCapacityReservationNotFoundFault,
    DBClusterGroupAutomatedBackupNotFoundFault,
    DBClusterGroupNotFoundFault,
    DBClusterGroupSnapshotNotFoundFault,
    DBClusterNotFoundFault,
    DBInstanceNotFoundFault,
    DBProxyEndpointNotFoundFault,
    DBProxyNotFoundFault,
    DBProxyTargetGroupNotFoundFault,
    DBShardGroupNotFoundFault,
    DBSnapshotNotFoundFault,
    DBSnapshotTenantDatabaseNotFoundFault,
    IntegrationNotFoundFault,
    TenantDatabaseNotFoundFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type ModifyActivityStreamError =
  | DBInstanceNotFoundFault
  | InvalidDBInstanceStateFault
  | ResourceNotFoundFault
  | CommonErrors;
/**
 * Changes the audit policy state of a database activity stream to either locked (default) or unlocked. A locked policy is read-only, whereas an unlocked policy is read/write. If your activity stream is started and locked, you can unlock it, customize your audit policy, and then lock your activity stream. Restarting the activity stream isn't required. For more information, see Modifying a database activity stream in the *Amazon RDS User Guide*.
 *
 * This operation is supported for RDS for Oracle and Microsoft SQL Server.
 */
export const modifyActivityStream: API.OperationMethod<
  ModifyActivityStreamRequest & RegionInput,
  ModifyActivityStreamResponse,
  ModifyActivityStreamError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6368, __c199, 0) as any as S.Schema<ModifyActivityStreamRequest>,
  output: __S(6369, __c199, 1) as any as S.Schema<ModifyActivityStreamResponse>,
  errors: [DBInstanceNotFoundFault, InvalidDBInstanceStateFault, ResourceNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyActivityStream",
  telemetry: TELEMETRY,
  span: "ModifyActivityStream",
}));

export type ModifyCertificatesError = CertificateNotFoundFault | CommonErrors;
/**
 * Override the system-default Secure Sockets Layer/Transport Layer Security (SSL/TLS) certificate for Amazon RDS for new DB instances, or remove the override.
 *
 * By using this operation, you can specify an RDS-approved SSL/TLS certificate for new DB instances that is different from the default certificate provided by RDS. You can also use this operation to remove the override, so that new DB instances use the default certificate provided by RDS.
 *
 * You might need to override the default certificate in the following situations:
 *
 * - You already migrated your applications to support the latest certificate authority (CA) certificate, but the new CA certificate is not yet the RDS default CA certificate for the specified Amazon Web Services Region.
 *
 * - RDS has already moved to a new default CA certificate for the specified Amazon Web Services Region, but you are still in the process of supporting the new CA certificate. In this case, you temporarily need additional time to finish your application changes.
 *
 * For more information about rotating your SSL/TLS certificate for RDS DB engines, see Rotating Your SSL/TLS Certificate in the *Amazon RDS User Guide*.
 *
 * For more information about rotating your SSL/TLS certificate for Aurora DB engines, see Rotating Your SSL/TLS Certificate in the *Amazon Aurora User Guide*.
 */
export const modifyCertificates: API.OperationMethod<
  ModifyCertificatesMessage & RegionInput,
  ModifyCertificatesResult,
  ModifyCertificatesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6400, __c200, 0) as any as S.Schema<ModifyCertificatesMessage>,
  output: __S(6401, __c200, 1) as any as S.Schema<ModifyCertificatesResult>,
  errors: [CertificateNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyCertificates",
  telemetry: TELEMETRY,
  span: "ModifyCertificates",
}));

export type ModifyCurrentDBClusterCapacityError =
  | DBClusterNotFoundFault
  | InvalidDBClusterCapacityFault
  | InvalidDBClusterStateFault
  | CommonErrors;
/**
 * Set the capacity of an Aurora Serverless v1 DB cluster to a specific value.
 *
 * Aurora Serverless v1 scales seamlessly based on the workload on the DB cluster. In some cases, the capacity might not scale fast enough to meet a sudden change in workload, such as a large number of new transactions. Call `ModifyCurrentDBClusterCapacity` to set the capacity explicitly.
 *
 * After this call sets the DB cluster capacity, Aurora Serverless v1 can automatically scale the DB cluster based on the cooldown period for scaling up and the cooldown period for scaling down.
 *
 * For more information about Aurora Serverless v1, see Using Amazon Aurora Serverless v1 in the *Amazon Aurora User Guide*.
 *
 * If you call `ModifyCurrentDBClusterCapacity` with the default `TimeoutAction`, connections that prevent Aurora Serverless v1 from finding a scaling point might be dropped. For more information about scaling points, see Autoscaling for Aurora Serverless v1 in the *Amazon Aurora User Guide*.
 *
 * This operation only applies to Aurora Serverless v1 DB clusters.
 */
export const modifyCurrentDBClusterCapacity: API.OperationMethod<
  ModifyCurrentDBClusterCapacityMessage & RegionInput,
  DBClusterCapacityInfo,
  ModifyCurrentDBClusterCapacityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6432, __c201, 0) as any as S.Schema<ModifyCurrentDBClusterCapacityMessage>,
  output: __S(6433, __c201, 1) as any as S.Schema<DBClusterCapacityInfo>,
  errors: [DBClusterNotFoundFault, InvalidDBClusterCapacityFault, InvalidDBClusterStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyCurrentDBClusterCapacity",
  telemetry: TELEMETRY,
  span: "ModifyCurrentDBClusterCapacity",
}));

export type ModifyCustomDBEngineVersionError =
  | CustomDBEngineVersionNotFoundFault
  | InvalidCustomDBEngineVersionStateFault
  | CommonErrors;
/**
 * Modifies the status of a custom engine version (CEV). You can find CEVs to modify by calling `DescribeDBEngineVersions`.
 *
 * The MediaImport service that imports files from Amazon S3 to create CEVs isn't integrated with Amazon Web Services CloudTrail. If you turn on data logging for Amazon RDS in CloudTrail, calls to the `ModifyCustomDbEngineVersion` event aren't logged. However, you might see calls from the API gateway that accesses your Amazon S3 bucket. These calls originate from the MediaImport service for the `ModifyCustomDbEngineVersion` event.
 *
 * For more information, see Modifying CEV status in the *Amazon RDS User Guide*.
 */
export const modifyCustomDBEngineVersion: API.OperationMethod<
  ModifyCustomDBEngineVersionMessage & RegionInput,
  DBEngineVersion,
  ModifyCustomDBEngineVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6464, __c202, 0) as any as S.Schema<ModifyCustomDBEngineVersionMessage>,
  output: __S(1417, __c44, 9) as any as S.Schema<DBEngineVersion>,
  errors: [CustomDBEngineVersionNotFoundFault, InvalidCustomDBEngineVersionStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyCustomDBEngineVersion",
  telemetry: TELEMETRY,
  span: "ModifyCustomDBEngineVersion",
}));

export type ModifyDataGroupError =
  | DataGroupEndpointAlreadyExistsFault
  | DataGroupEndpointNameRequiredFault
  | DataGroupEndpointQuotaExceededFault
  | DataGroupNotFoundFault
  | DBClusterNotFoundFault
  | InvalidDataGroupStateFault
  | InvalidDBClusterStateFault
  | CommonErrors;
/**
 * Modifies the settings of a data group. You can enable the data group endpoint, rename it, or disable it.
 *
 * You can modify a data group only when its status is `active`. To move a data group to another DB cluster, use `MoveDataGroup`.
 */
export const modifyDataGroup: API.OperationMethod<
  ModifyDataGroupMessage & RegionInput,
  ModifyDataGroupResult,
  ModifyDataGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6496, __c203, 0) as any as S.Schema<ModifyDataGroupMessage>,
  output: __S(6497, __c203, 1) as any as S.Schema<ModifyDataGroupResult>,
  errors: [
    DataGroupEndpointAlreadyExistsFault,
    DataGroupEndpointNameRequiredFault,
    DataGroupEndpointQuotaExceededFault,
    DataGroupNotFoundFault,
    DBClusterNotFoundFault,
    InvalidDataGroupStateFault,
    InvalidDBClusterStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyDataGroup",
  telemetry: TELEMETRY,
  span: "ModifyDataGroup",
}));

export type ModifyDBCapacityReservationError =
  | DBCapacityReservationNotFoundFault
  | InstanceQuotaExceededFault
  | InsufficientDBInstanceCapacityFault
  | InvalidDBCapacityReservationStateFault
  | CommonErrors;
/**
 * Modifies a DB capacity reservation. You can change the reserved capacity in each Availability Zone of the reservation, and you can change the end date of the reservation. You can't change the Availability Zones of an existing reservation.
 *
 * The reservation must be in the `active` state. A future-dated reservation that hasn't started isn't modifiable, and neither is a reservation that Amazon RDS is already modifying.
 *
 * You must specify `CapacityPerAvailabilityZone`, `EndDateType`, or `EndDate`. A request that specifies none of the three changes nothing, and Amazon RDS rejects it.
 */
export const modifyDBCapacityReservation: API.OperationMethod<
  ModifyDBCapacityReservationRequest & RegionInput,
  ModifyDBCapacityReservationResponse,
  ModifyDBCapacityReservationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6528, __c204, 0) as any as S.Schema<ModifyDBCapacityReservationRequest>,
  output: __S(6529, __c204, 1) as any as S.Schema<ModifyDBCapacityReservationResponse>,
  errors: [
    DBCapacityReservationNotFoundFault,
    InstanceQuotaExceededFault,
    InsufficientDBInstanceCapacityFault,
    InvalidDBCapacityReservationStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyDBCapacityReservation",
  telemetry: TELEMETRY,
  span: "ModifyDBCapacityReservation",
}));

export type ModifyDBClusterError =
  | DBClusterAlreadyExistsFault
  | DBClusterNotFoundFault
  | DBClusterParameterGroupNotFoundFault
  | DBInstanceAlreadyExistsFault
  | DBParameterGroupNotFoundFault
  | DBSubnetGroupNotFoundFault
  | DomainNotFoundFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | InvalidDBSecurityGroupStateFault
  | InvalidDBSubnetGroupStateFault
  | InvalidGlobalClusterStateFault
  | InvalidSubnet
  | InvalidVPCNetworkStateFault
  | KMSKeyNotAccessibleFault
  | NetworkTypeNotSupported
  | OptionGroupNotFoundFault
  | StorageQuotaExceededFault
  | StorageTypeNotAvailableFault
  | StorageTypeNotSupportedFault
  | VpcEncryptionControlViolationException
  | InvalidParameterCombination
  | InvalidParameterValue
  | CommonErrors;
/**
 * Modifies the settings of an Amazon Aurora DB cluster or a Multi-AZ DB cluster. You can change one or more settings by specifying these parameters and the new values in the request.
 *
 * To change the VPC networking configuration of an Aurora PostgreSQL DB cluster, see `EnableVPCNetworking`. To move an Aurora MySQL or Aurora PostgreSQL DB cluster to a different DB subnet group, in the same VPC or a different VPC, see `DBSubnetGroupName`.
 *
 * For more information on Amazon Aurora DB clusters, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * For more information on Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide*.
 */
export const modifyDBCluster: API.OperationMethod<
  ModifyDBClusterMessage & RegionInput,
  ModifyDBClusterResult,
  ModifyDBClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6560, __c205, 0) as any as S.Schema<ModifyDBClusterMessage>,
  output: __S(6561, __c205, 1) as any as S.Schema<ModifyDBClusterResult>,
  errors: [
    DBClusterAlreadyExistsFault,
    DBClusterNotFoundFault,
    DBClusterParameterGroupNotFoundFault,
    DBInstanceAlreadyExistsFault,
    DBParameterGroupNotFoundFault,
    DBSubnetGroupNotFoundFault,
    DomainNotFoundFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
    InvalidDBSecurityGroupStateFault,
    InvalidDBSubnetGroupStateFault,
    InvalidGlobalClusterStateFault,
    InvalidSubnet,
    InvalidVPCNetworkStateFault,
    KMSKeyNotAccessibleFault,
    NetworkTypeNotSupported,
    OptionGroupNotFoundFault,
    StorageQuotaExceededFault,
    StorageTypeNotAvailableFault,
    StorageTypeNotSupportedFault,
    VpcEncryptionControlViolationException,
    InvalidParameterCombination,
    InvalidParameterValue,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyDBCluster",
  telemetry: TELEMETRY,
  span: "ModifyDBCluster",
}));

export type ModifyDBClusterEndpointError =
  | DBClusterEndpointNotFoundFault
  | DBInstanceNotFoundFault
  | InvalidDBClusterEndpointStateFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | CommonErrors;
/**
 * Modifies the properties of an endpoint in an Amazon Aurora DB cluster.
 *
 * This operation only applies to Aurora DB clusters.
 */
export const modifyDBClusterEndpoint: API.OperationMethod<
  ModifyDBClusterEndpointMessage & RegionInput,
  DBClusterEndpoint,
  ModifyDBClusterEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6624, __c207, 0) as any as S.Schema<ModifyDBClusterEndpointMessage>,
  output: __S(1856, __c58, 0) as any as S.Schema<DBClusterEndpoint>,
  errors: [
    DBClusterEndpointNotFoundFault,
    DBInstanceNotFoundFault,
    InvalidDBClusterEndpointStateFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyDBClusterEndpoint",
  telemetry: TELEMETRY,
  span: "ModifyDBClusterEndpoint",
}));

export type ModifyDBClusterGroupError =
  | DBClusterGroupAlreadyExistsFault
  | DBClusterGroupNotFoundFault
  | InsufficientAvailableIPsInSubnetFault
  | InvalidDBClusterGroupStateFault
  | InvalidSubnet
  | CommonErrors;
/**
 * Modifies the settings of a DB cluster group.
 */
export const modifyDBClusterGroup: API.OperationMethod<
  ModifyDBClusterGroupMessage & RegionInput,
  ModifyDBClusterGroupResult,
  ModifyDBClusterGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6656, __c208, 0) as any as S.Schema<ModifyDBClusterGroupMessage>,
  output: __S(6657, __c208, 1) as any as S.Schema<ModifyDBClusterGroupResult>,
  errors: [
    DBClusterGroupAlreadyExistsFault,
    DBClusterGroupNotFoundFault,
    InsufficientAvailableIPsInSubnetFault,
    InvalidDBClusterGroupStateFault,
    InvalidSubnet,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyDBClusterGroup",
  telemetry: TELEMETRY,
  span: "ModifyDBClusterGroup",
}));

export type ModifyDBClusterParameterGroupError =
  | DBParameterGroupNotFoundFault
  | InvalidDBParameterGroupStateFault
  | CommonErrors;
/**
 * Modifies the parameters of a DB cluster parameter group. To modify more than one parameter, submit a list of the following: `ParameterName`, `ParameterValue`, and `ApplyMethod`. A maximum of 20 parameters can be modified in a single request.
 *
 * There are two types of parameters - dynamic parameters and static parameters. Changes to dynamic parameters are applied to the DB cluster immediately without a reboot. Changes to static parameters are applied only after the DB cluster is rebooted, which can be done using `RebootDBCluster` operation. You can use the *Parameter Groups* option of the Amazon RDS console or the `DescribeDBClusterParameters` operation to verify that your DB cluster parameter group has been created or modified.
 *
 * For more information on Amazon Aurora DB clusters, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * For more information on Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide.*
 */
export const modifyDBClusterParameterGroup: API.OperationMethod<
  ModifyDBClusterParameterGroupMessage & RegionInput,
  DBClusterParameterGroupNameMessage,
  ModifyDBClusterParameterGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6688, __c209, 0) as any as S.Schema<ModifyDBClusterParameterGroupMessage>,
  output: __S(6720, __c210, 0) as any as S.Schema<DBClusterParameterGroupNameMessage>,
  errors: [DBParameterGroupNotFoundFault, InvalidDBParameterGroupStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyDBClusterParameterGroup",
  telemetry: TELEMETRY,
  span: "ModifyDBClusterParameterGroup",
}));

export type ModifyDBClusterSnapshotAttributeError =
  | DBClusterSnapshotNotFoundFault
  | InvalidDBClusterSnapshotStateFault
  | SharedSnapshotQuotaExceededFault
  | CommonErrors;
/**
 * Adds an attribute and values to, or removes an attribute and values from, a manual DB cluster snapshot.
 *
 * To share a manual DB cluster snapshot with other Amazon Web Services accounts, specify `restore` as the `AttributeName` and use the `ValuesToAdd` parameter to add a list of IDs of the Amazon Web Services accounts that are authorized to restore the manual DB cluster snapshot. Use the value `all` to make the manual DB cluster snapshot public, which means that it can be copied or restored by all Amazon Web Services accounts.
 *
 * Don't add the `all` value for any manual DB cluster snapshots that contain private information that you don't want available to all Amazon Web Services accounts.
 *
 * If a manual DB cluster snapshot is encrypted, it can be shared, but only by specifying a list of authorized Amazon Web Services account IDs for the `ValuesToAdd` parameter. You can't use `all` as a value for that parameter in this case.
 *
 * To view which Amazon Web Services accounts have access to copy or restore a manual DB cluster snapshot, or whether a manual DB cluster snapshot is public or private, use the DescribeDBClusterSnapshotAttributes API operation. The accounts are returned as values for the `restore` attribute.
 */
export const modifyDBClusterSnapshotAttribute: API.OperationMethod<
  ModifyDBClusterSnapshotAttributeMessage & RegionInput,
  ModifyDBClusterSnapshotAttributeResult,
  ModifyDBClusterSnapshotAttributeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6752, __c211, 0) as any as S.Schema<ModifyDBClusterSnapshotAttributeMessage>,
  output: __S(6753, __c211, 1) as any as S.Schema<ModifyDBClusterSnapshotAttributeResult>,
  errors: [
    DBClusterSnapshotNotFoundFault,
    InvalidDBClusterSnapshotStateFault,
    SharedSnapshotQuotaExceededFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyDBClusterSnapshotAttribute",
  telemetry: TELEMETRY,
  span: "ModifyDBClusterSnapshotAttribute",
}));

export type ModifyDBInstanceError =
  | AuthorizationNotFoundFault
  | BackupPolicyNotFoundFault
  | CertificateNotFoundFault
  | DBCapacityReservationNotFoundFault
  | DBInstanceAlreadyExistsFault
  | DBInstanceNotFoundFault
  | DBParameterGroupNotFoundFault
  | DBSecurityGroupNotFoundFault
  | DBUpgradeDependencyFailureFault
  | DomainNotFoundFault
  | InsufficientDBInstanceCapacityFault
  | InvalidDBCapacityReservationStateFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | InvalidDBSecurityGroupStateFault
  | InvalidVPCNetworkStateFault
  | KMSKeyNotAccessibleFault
  | NetworkTypeNotSupported
  | OptionGroupNotFoundFault
  | ProvisionedIopsNotAvailableInAZFault
  | StorageQuotaExceededFault
  | StorageTypeNotSupportedFault
  | TenantDatabaseQuotaExceededFault
  | VpcEncryptionControlViolationException
  | InvalidParameterCombination
  | InvalidParameterValue
  | CommonErrors;
/**
 * Modifies settings for a DB instance. You can change one or more database configuration parameters by specifying these parameters and the new values in the request. To learn what modifications you can make to your DB instance, call `DescribeValidDBInstanceModifications` before you call `ModifyDBInstance`.
 */
export const modifyDBInstance: API.OperationMethod<
  ModifyDBInstanceMessage & RegionInput,
  ModifyDBInstanceResult,
  ModifyDBInstanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6786, __c212, 2) as any as S.Schema<ModifyDBInstanceMessage>,
  output: __S(6787, __c212, 3) as any as S.Schema<ModifyDBInstanceResult>,
  errors: [
    AuthorizationNotFoundFault,
    BackupPolicyNotFoundFault,
    CertificateNotFoundFault,
    DBCapacityReservationNotFoundFault,
    DBInstanceAlreadyExistsFault,
    DBInstanceNotFoundFault,
    DBParameterGroupNotFoundFault,
    DBSecurityGroupNotFoundFault,
    DBUpgradeDependencyFailureFault,
    DomainNotFoundFault,
    InsufficientDBInstanceCapacityFault,
    InvalidDBCapacityReservationStateFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
    InvalidDBSecurityGroupStateFault,
    InvalidVPCNetworkStateFault,
    KMSKeyNotAccessibleFault,
    NetworkTypeNotSupported,
    OptionGroupNotFoundFault,
    ProvisionedIopsNotAvailableInAZFault,
    StorageQuotaExceededFault,
    StorageTypeNotSupportedFault,
    TenantDatabaseQuotaExceededFault,
    VpcEncryptionControlViolationException,
    InvalidParameterCombination,
    InvalidParameterValue,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyDBInstance",
  telemetry: TELEMETRY,
  span: "ModifyDBInstance",
}));

export type ModifyDBParameterGroupError =
  | DBParameterGroupNotFoundFault
  | InvalidDBParameterGroupStateFault
  | CommonErrors;
/**
 * Modifies the parameters of a DB parameter group. To modify more than one parameter, submit a list of the following: `ParameterName`, `ParameterValue`, and `ApplyMethod`. A maximum of 20 parameters can be modified in a single request.
 *
 * After you modify a DB parameter group, you should wait at least 5 minutes before creating your first DB instance that uses that DB parameter group as the default parameter group. This allows Amazon RDS to fully complete the modify operation before the parameter group is used as the default for a new DB instance. This is especially important for parameters that are critical when creating the default database for a DB instance, such as the character set for the default database defined by the `character_set_database` parameter. You can use the *Parameter Groups* option of the Amazon RDS console or the *DescribeDBParameters* command to verify that your DB parameter group has been created or modified.
 */
export const modifyDBParameterGroup: API.OperationMethod<
  ModifyDBParameterGroupMessage & RegionInput,
  DBParameterGroupNameMessage,
  ModifyDBParameterGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6816, __c213, 0) as any as S.Schema<ModifyDBParameterGroupMessage>,
  output: __S(6848, __c214, 0) as any as S.Schema<DBParameterGroupNameMessage>,
  errors: [DBParameterGroupNotFoundFault, InvalidDBParameterGroupStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyDBParameterGroup",
  telemetry: TELEMETRY,
  span: "ModifyDBParameterGroup",
}));

export type ModifyDBProxyError =
  | DBProxyAlreadyExistsFault
  | DBProxyNotFoundFault
  | InvalidDBProxyStateFault
  | CommonErrors;
/**
 * Changes the settings for an existing DB proxy.
 */
export const modifyDBProxy: API.OperationMethod<
  ModifyDBProxyRequest & RegionInput,
  ModifyDBProxyResponse,
  ModifyDBProxyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6880, __c215, 0) as any as S.Schema<ModifyDBProxyRequest>,
  output: __S(6881, __c215, 1) as any as S.Schema<ModifyDBProxyResponse>,
  errors: [DBProxyAlreadyExistsFault, DBProxyNotFoundFault, InvalidDBProxyStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyDBProxy",
  telemetry: TELEMETRY,
  span: "ModifyDBProxy",
}));

export type ModifyDBProxyEndpointError =
  | DBProxyEndpointAlreadyExistsFault
  | DBProxyEndpointNotFoundFault
  | InvalidDBProxyEndpointStateFault
  | InvalidDBProxyStateFault
  | CommonErrors;
/**
 * Changes the settings for an existing DB proxy endpoint.
 */
export const modifyDBProxyEndpoint: API.OperationMethod<
  ModifyDBProxyEndpointRequest & RegionInput,
  ModifyDBProxyEndpointResponse,
  ModifyDBProxyEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6912, __c216, 0) as any as S.Schema<ModifyDBProxyEndpointRequest>,
  output: __S(6913, __c216, 1) as any as S.Schema<ModifyDBProxyEndpointResponse>,
  errors: [
    DBProxyEndpointAlreadyExistsFault,
    DBProxyEndpointNotFoundFault,
    InvalidDBProxyEndpointStateFault,
    InvalidDBProxyStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyDBProxyEndpoint",
  telemetry: TELEMETRY,
  span: "ModifyDBProxyEndpoint",
}));

export type ModifyDBProxyTargetGroupError =
  | DBProxyNotFoundFault
  | DBProxyTargetGroupNotFoundFault
  | InvalidDBProxyStateFault
  | CommonErrors;
/**
 * Modifies the properties of a `DBProxyTargetGroup`.
 */
export const modifyDBProxyTargetGroup: API.OperationMethod<
  ModifyDBProxyTargetGroupRequest & RegionInput,
  ModifyDBProxyTargetGroupResponse,
  ModifyDBProxyTargetGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6945, __c217, 1) as any as S.Schema<ModifyDBProxyTargetGroupRequest>,
  output: __S(6946, __c217, 2) as any as S.Schema<ModifyDBProxyTargetGroupResponse>,
  errors: [DBProxyNotFoundFault, DBProxyTargetGroupNotFoundFault, InvalidDBProxyStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyDBProxyTargetGroup",
  telemetry: TELEMETRY,
  span: "ModifyDBProxyTargetGroup",
}));

export type ModifyDBRecommendationError = CommonErrors;
/**
 * Updates the recommendation status and recommended action status for the specified recommendation.
 */
export const modifyDBRecommendation: API.OperationMethod<
  ModifyDBRecommendationMessage & RegionInput,
  DBRecommendationMessage,
  ModifyDBRecommendationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6978, __c218, 2) as any as S.Schema<ModifyDBRecommendationMessage>,
  output: __S(6979, __c218, 3) as any as S.Schema<DBRecommendationMessage>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyDBRecommendation",
  telemetry: TELEMETRY,
  span: "ModifyDBRecommendation",
}));

export type ModifyDBShardGroupError =
  | DBShardGroupAlreadyExistsFault
  | DBShardGroupNotFoundFault
  | InvalidDBClusterStateFault
  | CommonErrors;
/**
 * Modifies the settings of an Aurora Limitless Database DB shard group. You can change one or more settings by specifying these parameters and the new values in the request.
 */
export const modifyDBShardGroup: API.OperationMethod<
  ModifyDBShardGroupMessage & RegionInput,
  DBShardGroup,
  ModifyDBShardGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7008, __c219, 0) as any as S.Schema<ModifyDBShardGroupMessage>,
  output: __S(2624, __c82, 0) as any as S.Schema<DBShardGroup>,
  errors: [DBShardGroupAlreadyExistsFault, DBShardGroupNotFoundFault, InvalidDBClusterStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyDBShardGroup",
  telemetry: TELEMETRY,
  span: "ModifyDBShardGroup",
}));

export type ModifyDBSnapshotError =
  | DBSnapshotNotFoundFault
  | InvalidDBSnapshotStateFault
  | KMSKeyNotAccessibleFault
  | CommonErrors;
/**
 * Updates a manual DB snapshot with a new engine version. The snapshot can be encrypted or unencrypted, but not shared or public.
 *
 * Amazon RDS supports upgrading DB snapshots for MariaDB, MySQL, PostgreSQL, and Oracle. This operation doesn't apply to RDS Custom or RDS for Db2.
 */
export const modifyDBSnapshot: API.OperationMethod<
  ModifyDBSnapshotMessage & RegionInput,
  ModifyDBSnapshotResult,
  ModifyDBSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7040, __c220, 0) as any as S.Schema<ModifyDBSnapshotMessage>,
  output: __S(7041, __c220, 1) as any as S.Schema<ModifyDBSnapshotResult>,
  errors: [DBSnapshotNotFoundFault, InvalidDBSnapshotStateFault, KMSKeyNotAccessibleFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyDBSnapshot",
  telemetry: TELEMETRY,
  span: "ModifyDBSnapshot",
}));

export type ModifyDBSnapshotAttributeError =
  | DBSnapshotNotFoundFault
  | InvalidDBSnapshotStateFault
  | SharedSnapshotQuotaExceededFault
  | CommonErrors;
/**
 * Adds an attribute and values to, or removes an attribute and values from, a manual DB snapshot.
 *
 * To share a manual DB snapshot with other Amazon Web Services accounts, specify `restore` as the `AttributeName` and use the `ValuesToAdd` parameter to add a list of IDs of the Amazon Web Services accounts that are authorized to restore the manual DB snapshot. Uses the value `all` to make the manual DB snapshot public, which means it can be copied or restored by all Amazon Web Services accounts.
 *
 * Don't add the `all` value for any manual DB snapshots that contain private information that you don't want available to all Amazon Web Services accounts.
 *
 * If the manual DB snapshot is encrypted, it can be shared, but only by specifying a list of authorized Amazon Web Services account IDs for the `ValuesToAdd` parameter. You can't use `all` as a value for that parameter in this case.
 *
 * To view which Amazon Web Services accounts have access to copy or restore a manual DB snapshot, or whether a manual DB snapshot public or private, use the DescribeDBSnapshotAttributes API operation. The accounts are returned as values for the `restore` attribute.
 */
export const modifyDBSnapshotAttribute: API.OperationMethod<
  ModifyDBSnapshotAttributeMessage & RegionInput,
  ModifyDBSnapshotAttributeResult,
  ModifyDBSnapshotAttributeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7072, __c221, 0) as any as S.Schema<ModifyDBSnapshotAttributeMessage>,
  output: __S(7073, __c221, 1) as any as S.Schema<ModifyDBSnapshotAttributeResult>,
  errors: [DBSnapshotNotFoundFault, InvalidDBSnapshotStateFault, SharedSnapshotQuotaExceededFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyDBSnapshotAttribute",
  telemetry: TELEMETRY,
  span: "ModifyDBSnapshotAttribute",
}));

export type ModifyDBSubnetGroupError =
  | DBSubnetGroupDoesNotCoverEnoughAZs
  | DBSubnetGroupNotFoundFault
  | DBSubnetQuotaExceededFault
  | InvalidDBSubnetGroupStateFault
  | InvalidSubnet
  | SubnetAlreadyInUse
  | CommonErrors;
/**
 * Modifies an existing DB subnet group. DB subnet groups must contain at least one subnet in at least two AZs in the Amazon Web Services Region.
 */
export const modifyDBSubnetGroup: API.OperationMethod<
  ModifyDBSubnetGroupMessage & RegionInput,
  ModifyDBSubnetGroupResult,
  ModifyDBSubnetGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7104, __c222, 0) as any as S.Schema<ModifyDBSubnetGroupMessage>,
  output: __S(7105, __c222, 1) as any as S.Schema<ModifyDBSubnetGroupResult>,
  errors: [
    DBSubnetGroupDoesNotCoverEnoughAZs,
    DBSubnetGroupNotFoundFault,
    DBSubnetQuotaExceededFault,
    InvalidDBSubnetGroupStateFault,
    InvalidSubnet,
    SubnetAlreadyInUse,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyDBSubnetGroup",
  telemetry: TELEMETRY,
  span: "ModifyDBSubnetGroup",
}));

export type ModifyEventSubscriptionError =
  | EventSubscriptionQuotaExceededFault
  | SNSInvalidTopicFault
  | SNSNoAuthorizationFault
  | SNSTopicArnNotFoundFault
  | SubscriptionCategoryNotFoundFault
  | SubscriptionNotFoundFault
  | CommonErrors;
/**
 * Modifies an existing RDS event notification subscription. You can't modify the source identifiers using this call. To change source identifiers for a subscription, use the `AddSourceIdentifierToSubscription` and `RemoveSourceIdentifierFromSubscription` calls.
 *
 * You can see a list of the event categories for a given source type (`SourceType`) in Events in the *Amazon RDS User Guide* or by using the `DescribeEventCategories` operation.
 */
export const modifyEventSubscription: API.OperationMethod<
  ModifyEventSubscriptionMessage & RegionInput,
  ModifyEventSubscriptionResult,
  ModifyEventSubscriptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7136, __c223, 0) as any as S.Schema<ModifyEventSubscriptionMessage>,
  output: __S(7137, __c223, 1) as any as S.Schema<ModifyEventSubscriptionResult>,
  errors: [
    EventSubscriptionQuotaExceededFault,
    SNSInvalidTopicFault,
    SNSNoAuthorizationFault,
    SNSTopicArnNotFoundFault,
    SubscriptionCategoryNotFoundFault,
    SubscriptionNotFoundFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyEventSubscription",
  telemetry: TELEMETRY,
  span: "ModifyEventSubscription",
}));

export type ModifyGlobalClusterError =
  | GlobalClusterAlreadyExistsFault
  | GlobalClusterNotFoundFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | InvalidGlobalClusterStateFault
  | CommonErrors;
/**
 * Modifies a setting for an Amazon Aurora global database cluster. You can change one or more database configuration parameters by specifying these parameters and the new values in the request. For more information on Amazon Aurora, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * This operation only applies to Aurora global database clusters.
 */
export const modifyGlobalCluster: API.OperationMethod<
  ModifyGlobalClusterMessage & RegionInput,
  ModifyGlobalClusterResult,
  ModifyGlobalClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7168, __c224, 0) as any as S.Schema<ModifyGlobalClusterMessage>,
  output: __S(7169, __c224, 1) as any as S.Schema<ModifyGlobalClusterResult>,
  errors: [
    GlobalClusterAlreadyExistsFault,
    GlobalClusterNotFoundFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
    InvalidGlobalClusterStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyGlobalCluster",
  telemetry: TELEMETRY,
  span: "ModifyGlobalCluster",
}));

export type ModifyIntegrationError =
  | IntegrationConflictOperationFault
  | IntegrationNotFoundFault
  | InvalidIntegrationStateFault
  | CommonErrors;
/**
 * Modifies a zero-ETL integration with Amazon Redshift.
 */
export const modifyIntegration: API.OperationMethod<
  ModifyIntegrationMessage & RegionInput,
  Integration,
  ModifyIntegrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7200, __c225, 0) as any as S.Schema<ModifyIntegrationMessage>,
  output: __S(2851, __c89, 3) as any as S.Schema<Integration>,
  errors: [
    IntegrationConflictOperationFault,
    IntegrationNotFoundFault,
    InvalidIntegrationStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyIntegration",
  telemetry: TELEMETRY,
  span: "ModifyIntegration",
}));

export type ModifyOptionGroupError =
  | InvalidOptionGroupStateFault
  | OptionGroupNotFoundFault
  | CommonErrors;
/**
 * Modifies an existing option group.
 */
export const modifyOptionGroup: API.OperationMethod<
  ModifyOptionGroupMessage & RegionInput,
  ModifyOptionGroupResult,
  ModifyOptionGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7236, __c226, 4) as any as S.Schema<ModifyOptionGroupMessage>,
  output: __S(7237, __c226, 5) as any as S.Schema<ModifyOptionGroupResult>,
  errors: [InvalidOptionGroupStateFault, OptionGroupNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyOptionGroup",
  telemetry: TELEMETRY,
  span: "ModifyOptionGroup",
}));

export type ModifyTenantDatabaseError =
  | DBInstanceNotFoundFault
  | InvalidDBInstanceStateFault
  | KMSKeyNotAccessibleFault
  | TenantDatabaseAlreadyExistsFault
  | TenantDatabaseNotFoundFault
  | CommonErrors;
/**
 * Modifies an existing tenant database in a DB instance. You can change the tenant database name or the master user password. This operation is supported only for RDS for Oracle CDB instances using the multi-tenant configuration.
 */
export const modifyTenantDatabase: API.OperationMethod<
  ModifyTenantDatabaseMessage & RegionInput,
  ModifyTenantDatabaseResult,
  ModifyTenantDatabaseError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7264, __c227, 0) as any as S.Schema<ModifyTenantDatabaseMessage>,
  output: __S(7265, __c227, 1) as any as S.Schema<ModifyTenantDatabaseResult>,
  errors: [
    DBInstanceNotFoundFault,
    InvalidDBInstanceStateFault,
    KMSKeyNotAccessibleFault,
    TenantDatabaseAlreadyExistsFault,
    TenantDatabaseNotFoundFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ModifyTenantDatabase",
  telemetry: TELEMETRY,
  span: "ModifyTenantDatabase",
}));

export type MoveDataGroupError =
  | DataGroupEndpointQuotaExceededFault
  | DataGroupNameInUseFault
  | DataGroupNotFoundFault
  | DataGroupQuotaExceededFault
  | DBClusterNotFoundFault
  | InvalidDataGroupStateFault
  | InvalidDBClusterStateFault
  | KMSKeyNotAccessibleFault
  | CommonErrors;
/**
 * Runs one step of moving a data group from its DB cluster to another Aurora DB cluster in the same Amazon Web Services account and Amazon Web Services Region.
 *
 * A move has two steps. First, run `prepare-move`. When the data group status is `ready-to-move`, run `execute-move` with the same target DB cluster to complete the move. To cancel a move before you execute it, run `cancel-move`.
 */
export const moveDataGroup: API.OperationMethod<
  MoveDataGroupMessage & RegionInput,
  MoveDataGroupResult,
  MoveDataGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7296, __c228, 0) as any as S.Schema<MoveDataGroupMessage>,
  output: __S(7297, __c228, 1) as any as S.Schema<MoveDataGroupResult>,
  errors: [
    DataGroupEndpointQuotaExceededFault,
    DataGroupNameInUseFault,
    DataGroupNotFoundFault,
    DataGroupQuotaExceededFault,
    DBClusterNotFoundFault,
    InvalidDataGroupStateFault,
    InvalidDBClusterStateFault,
    KMSKeyNotAccessibleFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "MoveDataGroup",
  telemetry: TELEMETRY,
  span: "MoveDataGroup",
}));

export type PromoteReadReplicaError =
  | DBInstanceNotFoundFault
  | InvalidDBInstanceStateFault
  | CommonErrors;
/**
 * Promotes a read replica DB instance to a standalone DB instance.
 *
 * - Backup duration is a function of the amount of changes to the database since the previous backup. If you plan to promote a read replica to a standalone instance, we recommend that you enable backups and complete at least one backup prior to promotion. In addition, a read replica cannot be promoted to a standalone instance when it is in the `backing-up` status. If you have enabled backups on your read replica, configure the automated backup window so that daily backups do not interfere with read replica promotion.
 *
 * - This command doesn't apply to Aurora MySQL, Aurora PostgreSQL, or RDS Custom.
 */
export const promoteReadReplica: API.OperationMethod<
  PromoteReadReplicaMessage & RegionInput,
  PromoteReadReplicaResult,
  PromoteReadReplicaError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7328, __c229, 0) as any as S.Schema<PromoteReadReplicaMessage>,
  output: __S(7329, __c229, 1) as any as S.Schema<PromoteReadReplicaResult>,
  errors: [DBInstanceNotFoundFault, InvalidDBInstanceStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PromoteReadReplica",
  telemetry: TELEMETRY,
  span: "PromoteReadReplica",
}));

export type PromoteReadReplicaDBClusterError =
  | DBClusterNotFoundFault
  | InvalidDBClusterStateFault
  | CommonErrors;
/**
 * Promotes a read replica DB cluster to a standalone DB cluster.
 */
export const promoteReadReplicaDBCluster: API.OperationMethod<
  PromoteReadReplicaDBClusterMessage & RegionInput,
  PromoteReadReplicaDBClusterResult,
  PromoteReadReplicaDBClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7360, __c230, 0) as any as S.Schema<PromoteReadReplicaDBClusterMessage>,
  output: __S(7361, __c230, 1) as any as S.Schema<PromoteReadReplicaDBClusterResult>,
  errors: [DBClusterNotFoundFault, InvalidDBClusterStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PromoteReadReplicaDBCluster",
  telemetry: TELEMETRY,
  span: "PromoteReadReplicaDBCluster",
}));

export type PurchaseReservedDBInstancesOfferingError =
  | ReservedDBInstanceAlreadyExistsFault
  | ReservedDBInstanceQuotaExceededFault
  | ReservedDBInstancesOfferingNotFoundFault
  | CommonErrors;
/**
 * Purchases a reserved DB instance offering.
 */
export const purchaseReservedDBInstancesOffering: API.OperationMethod<
  PurchaseReservedDBInstancesOfferingMessage & RegionInput,
  PurchaseReservedDBInstancesOfferingResult,
  PurchaseReservedDBInstancesOfferingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7392, __c231, 0) as any as S.Schema<PurchaseReservedDBInstancesOfferingMessage>,
  output: __S(7393, __c231, 1) as any as S.Schema<PurchaseReservedDBInstancesOfferingResult>,
  errors: [
    ReservedDBInstanceAlreadyExistsFault,
    ReservedDBInstanceQuotaExceededFault,
    ReservedDBInstancesOfferingNotFoundFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PurchaseReservedDBInstancesOffering",
  telemetry: TELEMETRY,
  span: "PurchaseReservedDBInstancesOffering",
}));

export type RebootDBClusterError =
  | DBClusterNotFoundFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | CommonErrors;
/**
 * You might need to reboot your DB cluster, usually for maintenance reasons. For example, if you make certain modifications, or if you change the DB cluster parameter group associated with the DB cluster, reboot the DB cluster for the changes to take effect.
 *
 * Rebooting a DB cluster restarts the database engine service. Rebooting a DB cluster results in a momentary outage, during which the DB cluster status is set to rebooting.
 *
 * Use this operation only for a non-Aurora Multi-AZ DB cluster.
 *
 * For more information on Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide.*
 */
export const rebootDBCluster: API.OperationMethod<
  RebootDBClusterMessage & RegionInput,
  RebootDBClusterResult,
  RebootDBClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7424, __c232, 0) as any as S.Schema<RebootDBClusterMessage>,
  output: __S(7425, __c232, 1) as any as S.Schema<RebootDBClusterResult>,
  errors: [DBClusterNotFoundFault, InvalidDBClusterStateFault, InvalidDBInstanceStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RebootDBCluster",
  telemetry: TELEMETRY,
  span: "RebootDBCluster",
}));

export type RebootDBInstanceError =
  | DBInstanceNotFoundFault
  | InvalidDBInstanceStateFault
  | KMSKeyNotAccessibleFault
  | CommonErrors;
/**
 * You might need to reboot your DB instance, usually for maintenance reasons. For example, if you make certain modifications, or if you change the DB parameter group associated with the DB instance, you must reboot the instance for the changes to take effect.
 *
 * Rebooting a DB instance restarts the database engine service. Rebooting a DB instance results in a momentary outage, during which the DB instance status is set to rebooting.
 *
 * For more information about rebooting, see Rebooting a DB Instance in the *Amazon RDS User Guide.*
 *
 * This command doesn't apply to RDS Custom.
 *
 * If your DB instance is part of a Multi-AZ DB cluster, you can reboot the DB cluster with the `RebootDBCluster` operation.
 */
export const rebootDBInstance: API.OperationMethod<
  RebootDBInstanceMessage & RegionInput,
  RebootDBInstanceResult,
  RebootDBInstanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7456, __c233, 0) as any as S.Schema<RebootDBInstanceMessage>,
  output: __S(7457, __c233, 1) as any as S.Schema<RebootDBInstanceResult>,
  errors: [DBInstanceNotFoundFault, InvalidDBInstanceStateFault, KMSKeyNotAccessibleFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RebootDBInstance",
  telemetry: TELEMETRY,
  span: "RebootDBInstance",
}));

export type RebootDBShardGroupError =
  | DBShardGroupNotFoundFault
  | InvalidDBShardGroupStateFault
  | CommonErrors;
/**
 * You might need to reboot your DB shard group, usually for maintenance reasons. For example, if you make certain modifications, reboot the DB shard group for the changes to take effect.
 *
 * This operation applies only to Aurora Limitless Database DBb shard groups.
 */
export const rebootDBShardGroup: API.OperationMethod<
  RebootDBShardGroupMessage & RegionInput,
  DBShardGroup,
  RebootDBShardGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7488, __c234, 0) as any as S.Schema<RebootDBShardGroupMessage>,
  output: __S(2624, __c82, 0) as any as S.Schema<DBShardGroup>,
  errors: [DBShardGroupNotFoundFault, InvalidDBShardGroupStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RebootDBShardGroup",
  telemetry: TELEMETRY,
  span: "RebootDBShardGroup",
}));

export type RegisterDBProxyTargetsError =
  | DBClusterNotFoundFault
  | DBInstanceNotFoundFault
  | DBProxyNotFoundFault
  | DBProxyTargetAlreadyRegisteredFault
  | DBProxyTargetGroupNotFoundFault
  | InsufficientAvailableIPsInSubnetFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | InvalidDBProxyStateFault
  | CommonErrors;
/**
 * Associate one or more `DBProxyTarget` data structures with a `DBProxyTargetGroup`.
 */
export const registerDBProxyTargets: API.OperationMethod<
  RegisterDBProxyTargetsRequest & RegionInput,
  RegisterDBProxyTargetsResponse,
  RegisterDBProxyTargetsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7520, __c235, 0) as any as S.Schema<RegisterDBProxyTargetsRequest>,
  output: __S(7521, __c235, 1) as any as S.Schema<RegisterDBProxyTargetsResponse>,
  errors: [
    DBClusterNotFoundFault,
    DBInstanceNotFoundFault,
    DBProxyNotFoundFault,
    DBProxyTargetAlreadyRegisteredFault,
    DBProxyTargetGroupNotFoundFault,
    InsufficientAvailableIPsInSubnetFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
    InvalidDBProxyStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RegisterDBProxyTargets",
  telemetry: TELEMETRY,
  span: "RegisterDBProxyTargets",
}));

export type RemoveDBClusterFromDBClusterGroupError =
  | DBClusterGroupNotFoundFault
  | DBClusterNotFoundFault
  | InvalidDBClusterGroupStateFault
  | InvalidDBClusterStateFault
  | CommonErrors;
/**
 * Removes a DB cluster from a DB cluster group. The DB cluster continues to run as a standalone DB cluster.
 */
export const removeDBClusterFromDBClusterGroup: API.OperationMethod<
  RemoveDBClusterFromDBClusterGroupMessage & RegionInput,
  RemoveDBClusterFromDBClusterGroupResponse,
  RemoveDBClusterFromDBClusterGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7552, __c236, 0) as any as S.Schema<RemoveDBClusterFromDBClusterGroupMessage>,
  output: __S(7553, __c236, 1) as any as S.Schema<RemoveDBClusterFromDBClusterGroupResponse>,
  errors: [
    DBClusterGroupNotFoundFault,
    DBClusterNotFoundFault,
    InvalidDBClusterGroupStateFault,
    InvalidDBClusterStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveDBClusterFromDBClusterGroup",
  telemetry: TELEMETRY,
  span: "RemoveDBClusterFromDBClusterGroup",
}));

export type RemoveFromGlobalClusterError =
  | DBClusterNotFoundFault
  | GlobalClusterNotFoundFault
  | InvalidDBClusterStateFault
  | InvalidGlobalClusterStateFault
  | CommonErrors;
/**
 * Detaches an Aurora secondary cluster from an Aurora global database cluster. The cluster becomes a standalone cluster with read-write capability instead of being read-only and receiving data from a primary cluster in a different Region.
 *
 * This operation only applies to Aurora DB clusters.
 */
export const removeFromGlobalCluster: API.OperationMethod<
  RemoveFromGlobalClusterMessage & RegionInput,
  RemoveFromGlobalClusterResult,
  RemoveFromGlobalClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7584, __c237, 0) as any as S.Schema<RemoveFromGlobalClusterMessage>,
  output: __S(7585, __c237, 1) as any as S.Schema<RemoveFromGlobalClusterResult>,
  errors: [
    DBClusterNotFoundFault,
    GlobalClusterNotFoundFault,
    InvalidDBClusterStateFault,
    InvalidGlobalClusterStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveFromGlobalCluster",
  telemetry: TELEMETRY,
  span: "RemoveFromGlobalCluster",
}));

export type RemoveRoleFromDBClusterError =
  | DBClusterNotFoundFault
  | DBClusterRoleNotFoundFault
  | InvalidDBClusterStateFault
  | CommonErrors;
/**
 * Removes the asssociation of an Amazon Web Services Identity and Access Management (IAM) role from a DB cluster.
 *
 * For more information on Amazon Aurora DB clusters, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * For more information on Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide.*
 */
export const removeRoleFromDBCluster: API.OperationMethod<
  RemoveRoleFromDBClusterMessage & RegionInput,
  RemoveRoleFromDBClusterResponse,
  RemoveRoleFromDBClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7616, __c238, 0) as any as S.Schema<RemoveRoleFromDBClusterMessage>,
  output: __S(7617, __c238, 1) as any as S.Schema<RemoveRoleFromDBClusterResponse>,
  errors: [DBClusterNotFoundFault, DBClusterRoleNotFoundFault, InvalidDBClusterStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveRoleFromDBCluster",
  telemetry: TELEMETRY,
  span: "RemoveRoleFromDBCluster",
}));

export type RemoveRoleFromDBInstanceError =
  | DBInstanceNotFoundFault
  | DBInstanceRoleNotFoundFault
  | InvalidDBInstanceStateFault
  | CommonErrors;
/**
 * Disassociates an Amazon Web Services Identity and Access Management (IAM) role from a DB instance.
 */
export const removeRoleFromDBInstance: API.OperationMethod<
  RemoveRoleFromDBInstanceMessage & RegionInput,
  RemoveRoleFromDBInstanceResponse,
  RemoveRoleFromDBInstanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7648, __c239, 0) as any as S.Schema<RemoveRoleFromDBInstanceMessage>,
  output: __S(7649, __c239, 1) as any as S.Schema<RemoveRoleFromDBInstanceResponse>,
  errors: [DBInstanceNotFoundFault, DBInstanceRoleNotFoundFault, InvalidDBInstanceStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveRoleFromDBInstance",
  telemetry: TELEMETRY,
  span: "RemoveRoleFromDBInstance",
}));

export type RemoveSourceIdentifierFromSubscriptionError =
  | SourceNotFoundFault
  | SubscriptionNotFoundFault
  | CommonErrors;
/**
 * Removes a source identifier from an existing RDS event notification subscription.
 */
export const removeSourceIdentifierFromSubscription: API.OperationMethod<
  RemoveSourceIdentifierFromSubscriptionMessage & RegionInput,
  RemoveSourceIdentifierFromSubscriptionResult,
  RemoveSourceIdentifierFromSubscriptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7680, __c240, 0) as any as S.Schema<RemoveSourceIdentifierFromSubscriptionMessage>,
  output: __S(7681, __c240, 1) as any as S.Schema<RemoveSourceIdentifierFromSubscriptionResult>,
  errors: [SourceNotFoundFault, SubscriptionNotFoundFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveSourceIdentifierFromSubscription",
  telemetry: TELEMETRY,
  span: "RemoveSourceIdentifierFromSubscription",
}));

export type RemoveTagsFromResourceError =
  | BlueGreenDeploymentNotFoundFault
  | BranchNotFoundFault
  | DataGroupNotFoundFault
  | DBCapacityReservationNotFoundFault
  | DBClusterGroupAutomatedBackupNotFoundFault
  | DBClusterGroupNotFoundFault
  | DBClusterGroupSnapshotNotFoundFault
  | DBClusterNotFoundFault
  | DBInstanceNotFoundFault
  | DBProxyEndpointNotFoundFault
  | DBProxyNotFoundFault
  | DBProxyTargetGroupNotFoundFault
  | DBShardGroupNotFoundFault
  | DBSnapshotNotFoundFault
  | DBSnapshotTenantDatabaseNotFoundFault
  | IntegrationNotFoundFault
  | InvalidDBClusterEndpointStateFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | TenantDatabaseNotFoundFault
  | CommonErrors;
/**
 * Removes metadata tags from an Amazon RDS resource.
 *
 * For an overview on tagging an Amazon RDS resource, see Tagging Amazon RDS Resources in the *Amazon RDS User Guide* or Tagging Amazon Aurora and Amazon RDS Resources in the *Amazon Aurora User Guide*.
 */
export const removeTagsFromResource: API.OperationMethod<
  RemoveTagsFromResourceMessage & RegionInput,
  RemoveTagsFromResourceResponse,
  RemoveTagsFromResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7713, __c241, 1) as any as S.Schema<RemoveTagsFromResourceMessage>,
  output: __S(7714, __c241, 2) as any as S.Schema<RemoveTagsFromResourceResponse>,
  errors: [
    BlueGreenDeploymentNotFoundFault,
    BranchNotFoundFault,
    DataGroupNotFoundFault,
    DBCapacityReservationNotFoundFault,
    DBClusterGroupAutomatedBackupNotFoundFault,
    DBClusterGroupNotFoundFault,
    DBClusterGroupSnapshotNotFoundFault,
    DBClusterNotFoundFault,
    DBInstanceNotFoundFault,
    DBProxyEndpointNotFoundFault,
    DBProxyNotFoundFault,
    DBProxyTargetGroupNotFoundFault,
    DBShardGroupNotFoundFault,
    DBSnapshotNotFoundFault,
    DBSnapshotTenantDatabaseNotFoundFault,
    IntegrationNotFoundFault,
    InvalidDBClusterEndpointStateFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
    TenantDatabaseNotFoundFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveTagsFromResource",
  telemetry: TELEMETRY,
  span: "RemoveTagsFromResource",
}));

export type ResetDBClusterParameterGroupError =
  | DBParameterGroupNotFoundFault
  | InvalidDBParameterGroupStateFault
  | CommonErrors;
/**
 * Modifies the parameters of a DB cluster parameter group to the default value. To reset specific parameters submit a list of the following: `ParameterName` and `ApplyMethod`. To reset the entire DB cluster parameter group, specify the `DBClusterParameterGroupName` and `ResetAllParameters` parameters.
 *
 * When resetting the entire group, dynamic parameters are updated immediately and static parameters are set to `pending-reboot` to take effect on the next DB instance restart or `RebootDBInstance` request. You must call `RebootDBInstance` for every DB instance in your DB cluster that you want the updated static parameter to apply to.
 *
 * For more information on Amazon Aurora DB clusters, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * For more information on Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide.*
 */
export const resetDBClusterParameterGroup: API.OperationMethod<
  ResetDBClusterParameterGroupMessage & RegionInput,
  DBClusterParameterGroupNameMessage,
  ResetDBClusterParameterGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7744, __c242, 0) as any as S.Schema<ResetDBClusterParameterGroupMessage>,
  output: __S(6720, __c210, 0) as any as S.Schema<DBClusterParameterGroupNameMessage>,
  errors: [DBParameterGroupNotFoundFault, InvalidDBParameterGroupStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ResetDBClusterParameterGroup",
  telemetry: TELEMETRY,
  span: "ResetDBClusterParameterGroup",
}));

export type ResetDBParameterGroupError =
  | DBParameterGroupNotFoundFault
  | InvalidDBParameterGroupStateFault
  | CommonErrors;
/**
 * Modifies the parameters of a DB parameter group to the engine/system default value. To reset specific parameters, provide a list of the following: `ParameterName` and `ApplyMethod`. To reset the entire DB parameter group, specify the `DBParameterGroup` name and `ResetAllParameters` parameters. When resetting the entire group, dynamic parameters are updated immediately and static parameters are set to `pending-reboot` to take effect on the next DB instance restart or `RebootDBInstance` request.
 */
export const resetDBParameterGroup: API.OperationMethod<
  ResetDBParameterGroupMessage & RegionInput,
  DBParameterGroupNameMessage,
  ResetDBParameterGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7776, __c243, 0) as any as S.Schema<ResetDBParameterGroupMessage>,
  output: __S(6848, __c214, 0) as any as S.Schema<DBParameterGroupNameMessage>,
  errors: [DBParameterGroupNotFoundFault, InvalidDBParameterGroupStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ResetDBParameterGroup",
  telemetry: TELEMETRY,
  span: "ResetDBParameterGroup",
}));

export type RestoreDBClusterFromS3Error =
  | DBClusterAlreadyExistsFault
  | DBClusterNotFoundFault
  | DBClusterParameterGroupNotFoundFault
  | DBClusterQuotaExceededFault
  | DBClusterRoleQuotaExceededFault
  | DBSubnetGroupNotFoundFault
  | DomainNotFoundFault
  | InsufficientStorageClusterCapacityFault
  | InvalidDBClusterStateFault
  | InvalidDBSubnetGroupStateFault
  | InvalidS3BucketFault
  | InvalidSubnet
  | InvalidVPCNetworkStateFault
  | KMSKeyNotAccessibleFault
  | NetworkTypeNotSupported
  | StorageQuotaExceededFault
  | StorageTypeNotSupportedFault
  | CommonErrors;
/**
 * Creates an Amazon Aurora DB cluster from MySQL data stored in an Amazon S3 bucket. Amazon RDS must be authorized to access the Amazon S3 bucket and the data must be created using the Percona XtraBackup utility as described in Migrating Data from MySQL by Using an Amazon S3 Bucket in the *Amazon Aurora User Guide*.
 *
 * This operation only restores the DB cluster, not the DB instances for that DB cluster. You must invoke the `CreateDBInstance` operation to create DB instances for the restored DB cluster, specifying the identifier of the restored DB cluster in `DBClusterIdentifier`. You can create DB instances only after the `RestoreDBClusterFromS3` operation has completed and the DB cluster is available.
 *
 * For more information on Amazon Aurora, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * This operation only applies to Aurora DB clusters. The source DB engine must be MySQL.
 *
 * You can use the `AssociatedRoles` parameter to associate one or more Amazon Web Services Identity and Access Management (IAM) roles with the Aurora DB cluster when you restore it from Amazon S3.
 */
export const restoreDBClusterFromS3: API.OperationMethod<
  RestoreDBClusterFromS3Message & RegionInput,
  RestoreDBClusterFromS3Result,
  RestoreDBClusterFromS3Error,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7808, __c244, 0) as any as S.Schema<RestoreDBClusterFromS3Message>,
  output: __S(7809, __c244, 1) as any as S.Schema<RestoreDBClusterFromS3Result>,
  errors: [
    DBClusterAlreadyExistsFault,
    DBClusterNotFoundFault,
    DBClusterParameterGroupNotFoundFault,
    DBClusterQuotaExceededFault,
    DBClusterRoleQuotaExceededFault,
    DBSubnetGroupNotFoundFault,
    DomainNotFoundFault,
    InsufficientStorageClusterCapacityFault,
    InvalidDBClusterStateFault,
    InvalidDBSubnetGroupStateFault,
    InvalidS3BucketFault,
    InvalidSubnet,
    InvalidVPCNetworkStateFault,
    KMSKeyNotAccessibleFault,
    NetworkTypeNotSupported,
    StorageQuotaExceededFault,
    StorageTypeNotSupportedFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RestoreDBClusterFromS3",
  telemetry: TELEMETRY,
  span: "RestoreDBClusterFromS3",
}));

export type RestoreDBClusterFromSnapshotError =
  | DBClusterAlreadyExistsFault
  | DBClusterParameterGroupNotFoundFault
  | DBClusterQuotaExceededFault
  | DBClusterRoleQuotaExceededFault
  | DBClusterSnapshotNotFoundFault
  | DBSnapshotNotFoundFault
  | DBSubnetGroupDoesNotCoverEnoughAZs
  | DBSubnetGroupNotFoundFault
  | DomainNotFoundFault
  | InsufficientDBClusterCapacityFault
  | InsufficientDBInstanceCapacityFault
  | InsufficientStorageClusterCapacityFault
  | InvalidDBClusterSnapshotStateFault
  | InvalidDBInstanceStateFault
  | InvalidDBSnapshotStateFault
  | InvalidRestoreFault
  | InvalidSubnet
  | InvalidVPCNetworkStateFault
  | KMSKeyNotAccessibleFault
  | NetworkTypeNotSupported
  | OptionGroupNotFoundFault
  | StorageQuotaExceededFault
  | StorageTypeNotSupportedFault
  | VpcEncryptionControlViolationException
  | CommonErrors;
/**
 * Creates a new DB cluster from a DB snapshot or DB cluster snapshot.
 *
 * The target DB cluster is created from the source snapshot with a default configuration. If you don't specify a security group, the new DB cluster is associated with the default security group.
 *
 * You can use the `EnableVPCNetworking` and `EnableInternetAccessGateway` parameters together to restore an Aurora PostgreSQL cluster without VPC networking and with internet-based connectivity. These two parameters must always be specified together. Set `EnableVPCNetworking` to `false` to disable the VPC network interface (ENI) for the cluster. `EnableInternetAccessGateway` enables internet-based connectivity through an internet access gateway. IAM database authentication is required and must be enabled using `EnableIAMDatabaseAuthentication`. Once the cluster is restored, you need to modify the DB cluster to update `MasterUserAuthenticationType` to `iam-db-auth`.
 *
 * You can use the `AssociatedRoles` parameter to associate one or more Amazon Web Services Identity and Access Management (IAM) roles with an Aurora DB cluster when you restore it from a snapshot.
 *
 * This operation only restores the DB cluster, not the DB instances for that DB cluster. You must invoke the `CreateDBInstance` operation to create DB instances for the restored DB cluster, specifying the identifier of the restored DB cluster in `DBClusterIdentifier`. You can create DB instances only after the `RestoreDBClusterFromSnapshot` operation has completed and the DB cluster is available.
 *
 * For more information on Amazon Aurora DB clusters, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * For more information on Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide.*
 */
export const restoreDBClusterFromSnapshot: API.OperationMethod<
  RestoreDBClusterFromSnapshotMessage & RegionInput,
  RestoreDBClusterFromSnapshotResult,
  RestoreDBClusterFromSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7840, __c245, 0) as any as S.Schema<RestoreDBClusterFromSnapshotMessage>,
  output: __S(7841, __c245, 1) as any as S.Schema<RestoreDBClusterFromSnapshotResult>,
  errors: [
    DBClusterAlreadyExistsFault,
    DBClusterParameterGroupNotFoundFault,
    DBClusterQuotaExceededFault,
    DBClusterRoleQuotaExceededFault,
    DBClusterSnapshotNotFoundFault,
    DBSnapshotNotFoundFault,
    DBSubnetGroupDoesNotCoverEnoughAZs,
    DBSubnetGroupNotFoundFault,
    DomainNotFoundFault,
    InsufficientDBClusterCapacityFault,
    InsufficientDBInstanceCapacityFault,
    InsufficientStorageClusterCapacityFault,
    InvalidDBClusterSnapshotStateFault,
    InvalidDBInstanceStateFault,
    InvalidDBSnapshotStateFault,
    InvalidRestoreFault,
    InvalidSubnet,
    InvalidVPCNetworkStateFault,
    KMSKeyNotAccessibleFault,
    NetworkTypeNotSupported,
    OptionGroupNotFoundFault,
    StorageQuotaExceededFault,
    StorageTypeNotSupportedFault,
    VpcEncryptionControlViolationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RestoreDBClusterFromSnapshot",
  telemetry: TELEMETRY,
  span: "RestoreDBClusterFromSnapshot",
}));

export type RestoreDBClusterGroupFromSnapshotError =
  | DBClusterAlreadyExistsFault
  | DBClusterGroupAlreadyExistsFault
  | DBClusterGroupQuotaExceededFault
  | DBClusterGroupSnapshotNotFoundFault
  | DBClusterQuotaExceededFault
  | DBSubnetGroupNotFoundFault
  | InsufficientAvailableIPsInSubnetFault
  | InvalidDBClusterGroupSnapshotStateFault
  | InvalidSubnet
  | InvalidVPCNetworkStateFault
  | KMSKeyNotAccessibleFault
  | CommonErrors;
/**
 * Creates a new DB cluster group from a DB cluster group snapshot. Amazon RDS creates a DB cluster for each member DB cluster in the snapshot. The restored DB clusters have no DB instances. Add DB instances to them with `CreateDBInstance`.
 */
export const restoreDBClusterGroupFromSnapshot: API.OperationMethod<
  RestoreDBClusterGroupFromSnapshotMessage & RegionInput,
  RestoreDBClusterGroupFromSnapshotResult,
  RestoreDBClusterGroupFromSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7904, __c247, 0) as any as S.Schema<RestoreDBClusterGroupFromSnapshotMessage>,
  output: __S(7905, __c247, 1) as any as S.Schema<RestoreDBClusterGroupFromSnapshotResult>,
  errors: [
    DBClusterAlreadyExistsFault,
    DBClusterGroupAlreadyExistsFault,
    DBClusterGroupQuotaExceededFault,
    DBClusterGroupSnapshotNotFoundFault,
    DBClusterQuotaExceededFault,
    DBSubnetGroupNotFoundFault,
    InsufficientAvailableIPsInSubnetFault,
    InvalidDBClusterGroupSnapshotStateFault,
    InvalidSubnet,
    InvalidVPCNetworkStateFault,
    KMSKeyNotAccessibleFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RestoreDBClusterGroupFromSnapshot",
  telemetry: TELEMETRY,
  span: "RestoreDBClusterGroupFromSnapshot",
}));

export type RestoreDBClusterGroupToPointInTimeError =
  | DBClusterAlreadyExistsFault
  | DBClusterGroupAlreadyExistsFault
  | DBClusterGroupAutomatedBackupNotFoundFault
  | DBClusterGroupNotFoundFault
  | DBClusterGroupQuotaExceededFault
  | DBClusterQuotaExceededFault
  | DBSubnetGroupNotFoundFault
  | InsufficientAvailableIPsInSubnetFault
  | InvalidDBClusterGroupStateFault
  | InvalidSubnet
  | InvalidVPCNetworkStateFault
  | KMSKeyNotAccessibleFault
  | CommonErrors;
/**
 * Restores a DB cluster group to a specified point in time. Amazon RDS creates a new DB cluster group and a new DB cluster for each DB cluster that was a member of the source DB cluster group at that time. The source DB cluster group is not affected. The restored DB clusters have no DB instances. Add DB instances to them with `CreateDBInstance`.
 */
export const restoreDBClusterGroupToPointInTime: API.OperationMethod<
  RestoreDBClusterGroupToPointInTimeMessage & RegionInput,
  RestoreDBClusterGroupToPointInTimeResult,
  RestoreDBClusterGroupToPointInTimeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7968, __c249, 0) as any as S.Schema<RestoreDBClusterGroupToPointInTimeMessage>,
  output: __S(7969, __c249, 1) as any as S.Schema<RestoreDBClusterGroupToPointInTimeResult>,
  errors: [
    DBClusterAlreadyExistsFault,
    DBClusterGroupAlreadyExistsFault,
    DBClusterGroupAutomatedBackupNotFoundFault,
    DBClusterGroupNotFoundFault,
    DBClusterGroupQuotaExceededFault,
    DBClusterQuotaExceededFault,
    DBSubnetGroupNotFoundFault,
    InsufficientAvailableIPsInSubnetFault,
    InvalidDBClusterGroupStateFault,
    InvalidSubnet,
    InvalidVPCNetworkStateFault,
    KMSKeyNotAccessibleFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RestoreDBClusterGroupToPointInTime",
  telemetry: TELEMETRY,
  span: "RestoreDBClusterGroupToPointInTime",
}));

export type RestoreDBClusterToPointInTimeError =
  | DBClusterAlreadyExistsFault
  | DBClusterAutomatedBackupNotFoundFault
  | DBClusterNotFoundFault
  | DBClusterParameterGroupNotFoundFault
  | DBClusterQuotaExceededFault
  | DBClusterRoleQuotaExceededFault
  | DBClusterSnapshotNotFoundFault
  | DBSubnetGroupNotFoundFault
  | DomainNotFoundFault
  | InsufficientDBClusterCapacityFault
  | InsufficientDBInstanceCapacityFault
  | InsufficientStorageClusterCapacityFault
  | InvalidDBClusterSnapshotStateFault
  | InvalidDBClusterStateFault
  | InvalidDBSnapshotStateFault
  | InvalidRestoreFault
  | InvalidSubnet
  | InvalidVPCNetworkStateFault
  | KMSKeyNotAccessibleFault
  | NetworkTypeNotSupported
  | OptionGroupNotFoundFault
  | StorageQuotaExceededFault
  | StorageTypeNotSupportedFault
  | VpcEncryptionControlViolationException
  | CommonErrors;
/**
 * Restores a DB cluster to an arbitrary point in time. Users can restore to any point in time before `LatestRestorableTime` for up to `BackupRetentionPeriod` days. The target DB cluster is created from the source DB cluster with the same configuration as the original DB cluster, except that the new DB cluster is created with the default DB security group. Unless the `RestoreType` is set to `copy-on-write`, the restore may occur in a different Availability Zone (AZ) from the original DB cluster. The AZ where RDS restores the DB cluster depends on the AZs in the specified subnet group.
 *
 * You can use the `EnableVPCNetworking` and `EnableInternetAccessGateway` parameters together to restore an Aurora PostgreSQL cluster without VPC networking and with internet-based connectivity. These two parameters must always be specified together. Set `EnableVPCNetworking` to `false` to disable the VPC network interface (ENI) for the cluster. `EnableInternetAccessGateway` enables internet-based connectivity through an internet access gateway. IAM database authentication is required and must be enabled using `EnableIAMDatabaseAuthentication`. Once the cluster is restored, you need to modify the DB cluster to update `MasterUserAuthenticationType` to `iam-db-auth`.
 *
 * You can use the `AssociatedRoles` parameter to associate one or more Amazon Web Services Identity and Access Management (IAM) roles with an Aurora DB cluster when you restore it to a point in time.
 *
 * For Aurora, this operation only restores the DB cluster, not the DB instances for that DB cluster. You must invoke the `CreateDBInstance` operation to create DB instances for the restored DB cluster, specifying the identifier of the restored DB cluster in `DBClusterIdentifier`. You can create DB instances only after the `RestoreDBClusterToPointInTime` operation has completed and the DB cluster is available.
 *
 * For more information on Amazon Aurora DB clusters, see What is Amazon Aurora? in the *Amazon Aurora User Guide*.
 *
 * For more information on Multi-AZ DB clusters, see Multi-AZ DB cluster deployments in the *Amazon RDS User Guide.*
 */
export const restoreDBClusterToPointInTime: API.OperationMethod<
  RestoreDBClusterToPointInTimeMessage & RegionInput,
  RestoreDBClusterToPointInTimeResult,
  RestoreDBClusterToPointInTimeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8000, __c250, 0) as any as S.Schema<RestoreDBClusterToPointInTimeMessage>,
  output: __S(8001, __c250, 1) as any as S.Schema<RestoreDBClusterToPointInTimeResult>,
  errors: [
    DBClusterAlreadyExistsFault,
    DBClusterAutomatedBackupNotFoundFault,
    DBClusterNotFoundFault,
    DBClusterParameterGroupNotFoundFault,
    DBClusterQuotaExceededFault,
    DBClusterRoleQuotaExceededFault,
    DBClusterSnapshotNotFoundFault,
    DBSubnetGroupNotFoundFault,
    DomainNotFoundFault,
    InsufficientDBClusterCapacityFault,
    InsufficientDBInstanceCapacityFault,
    InsufficientStorageClusterCapacityFault,
    InvalidDBClusterSnapshotStateFault,
    InvalidDBClusterStateFault,
    InvalidDBSnapshotStateFault,
    InvalidRestoreFault,
    InvalidSubnet,
    InvalidVPCNetworkStateFault,
    KMSKeyNotAccessibleFault,
    NetworkTypeNotSupported,
    OptionGroupNotFoundFault,
    StorageQuotaExceededFault,
    StorageTypeNotSupportedFault,
    VpcEncryptionControlViolationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RestoreDBClusterToPointInTime",
  telemetry: TELEMETRY,
  span: "RestoreDBClusterToPointInTime",
}));

export type RestoreDBInstanceFromDBSnapshotError =
  | AuthorizationNotFoundFault
  | BackupPolicyNotFoundFault
  | CertificateNotFoundFault
  | DBCapacityReservationNotFoundFault
  | DBClusterSnapshotNotFoundFault
  | DBInstanceAlreadyExistsFault
  | DBParameterGroupNotFoundFault
  | DBSecurityGroupNotFoundFault
  | DBSnapshotNotFoundFault
  | DBSubnetGroupDoesNotCoverEnoughAZs
  | DBSubnetGroupNotFoundFault
  | DomainNotFoundFault
  | InstanceQuotaExceededFault
  | InsufficientDBInstanceCapacityFault
  | InvalidDBCapacityReservationStateFault
  | InvalidDBSnapshotStateFault
  | InvalidRestoreFault
  | InvalidSubnet
  | InvalidVPCNetworkStateFault
  | KMSKeyNotAccessibleFault
  | NetworkTypeNotSupported
  | OptionGroupNotFoundFault
  | ProvisionedIopsNotAvailableInAZFault
  | StorageQuotaExceededFault
  | StorageTypeNotSupportedFault
  | TenantDatabaseQuotaExceededFault
  | VpcEncryptionControlViolationException
  | CommonErrors;
/**
 * Creates a new DB instance from a DB snapshot. The target database is created from the source database restore point with most of the source's original configuration, including the default security group and DB parameter group. By default, the new DB instance is created as a Single-AZ deployment, except when the instance is a SQL Server instance that has an option group associated with mirroring. In this case, the instance becomes a Multi-AZ deployment, not a Single-AZ deployment.
 *
 * If you want to replace your original DB instance with the new, restored DB instance, then rename your original DB instance before you call the `RestoreDBInstanceFromDBSnapshot` operation. RDS doesn't allow two DB instances with the same name. After you have renamed your original DB instance with a different identifier, then you can pass the original name of the DB instance as the `DBInstanceIdentifier` in the call to the `RestoreDBInstanceFromDBSnapshot` operation. The result is that you replace the original DB instance with the DB instance created from the snapshot.
 *
 * If you are restoring from a shared manual DB snapshot, the `DBSnapshotIdentifier` must be the ARN of the shared DB snapshot.
 *
 * To restore from a DB snapshot with an unsupported engine version, you must first upgrade the engine version of the snapshot. For more information about upgrading a RDS for MySQL DB snapshot engine version, see Upgrading a MySQL DB snapshot engine version. For more information about upgrading a RDS for PostgreSQL DB snapshot engine version, Upgrading a PostgreSQL DB snapshot engine version.
 *
 * This command doesn't apply to Aurora MySQL and Aurora PostgreSQL. For Aurora, use `RestoreDBClusterFromSnapshot`.
 */
export const restoreDBInstanceFromDBSnapshot: API.OperationMethod<
  RestoreDBInstanceFromDBSnapshotMessage & RegionInput,
  RestoreDBInstanceFromDBSnapshotResult,
  RestoreDBInstanceFromDBSnapshotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8032, __c251, 0) as any as S.Schema<RestoreDBInstanceFromDBSnapshotMessage>,
  output: __S(8033, __c251, 1) as any as S.Schema<RestoreDBInstanceFromDBSnapshotResult>,
  errors: [
    AuthorizationNotFoundFault,
    BackupPolicyNotFoundFault,
    CertificateNotFoundFault,
    DBCapacityReservationNotFoundFault,
    DBClusterSnapshotNotFoundFault,
    DBInstanceAlreadyExistsFault,
    DBParameterGroupNotFoundFault,
    DBSecurityGroupNotFoundFault,
    DBSnapshotNotFoundFault,
    DBSubnetGroupDoesNotCoverEnoughAZs,
    DBSubnetGroupNotFoundFault,
    DomainNotFoundFault,
    InstanceQuotaExceededFault,
    InsufficientDBInstanceCapacityFault,
    InvalidDBCapacityReservationStateFault,
    InvalidDBSnapshotStateFault,
    InvalidRestoreFault,
    InvalidSubnet,
    InvalidVPCNetworkStateFault,
    KMSKeyNotAccessibleFault,
    NetworkTypeNotSupported,
    OptionGroupNotFoundFault,
    ProvisionedIopsNotAvailableInAZFault,
    StorageQuotaExceededFault,
    StorageTypeNotSupportedFault,
    TenantDatabaseQuotaExceededFault,
    VpcEncryptionControlViolationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RestoreDBInstanceFromDBSnapshot",
  telemetry: TELEMETRY,
  span: "RestoreDBInstanceFromDBSnapshot",
}));

export type RestoreDBInstanceFromS3Error =
  | AuthorizationNotFoundFault
  | BackupPolicyNotFoundFault
  | CertificateNotFoundFault
  | DBCapacityReservationNotFoundFault
  | DBInstanceAlreadyExistsFault
  | DBParameterGroupNotFoundFault
  | DBSecurityGroupNotFoundFault
  | DBSubnetGroupDoesNotCoverEnoughAZs
  | DBSubnetGroupNotFoundFault
  | InstanceQuotaExceededFault
  | InsufficientDBInstanceCapacityFault
  | InvalidDBCapacityReservationStateFault
  | InvalidS3BucketFault
  | InvalidSubnet
  | InvalidVPCNetworkStateFault
  | KMSKeyNotAccessibleFault
  | NetworkTypeNotSupported
  | OptionGroupNotFoundFault
  | ProvisionedIopsNotAvailableInAZFault
  | StorageQuotaExceededFault
  | StorageTypeNotSupportedFault
  | VpcEncryptionControlViolationException
  | CommonErrors;
/**
 * Amazon Relational Database Service (Amazon RDS) supports importing MySQL databases by using backup files. You can create a backup of your on-premises database, store it on Amazon Simple Storage Service (Amazon S3), and then restore the backup file onto a new Amazon RDS DB instance running MySQL. For more information, see Restoring a backup into an Amazon RDS for MySQL DB instance in the *Amazon RDS User Guide.*
 *
 * This operation doesn't apply to RDS Custom.
 */
export const restoreDBInstanceFromS3: API.OperationMethod<
  RestoreDBInstanceFromS3Message & RegionInput,
  RestoreDBInstanceFromS3Result,
  RestoreDBInstanceFromS3Error,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8064, __c252, 0) as any as S.Schema<RestoreDBInstanceFromS3Message>,
  output: __S(8065, __c252, 1) as any as S.Schema<RestoreDBInstanceFromS3Result>,
  errors: [
    AuthorizationNotFoundFault,
    BackupPolicyNotFoundFault,
    CertificateNotFoundFault,
    DBCapacityReservationNotFoundFault,
    DBInstanceAlreadyExistsFault,
    DBParameterGroupNotFoundFault,
    DBSecurityGroupNotFoundFault,
    DBSubnetGroupDoesNotCoverEnoughAZs,
    DBSubnetGroupNotFoundFault,
    InstanceQuotaExceededFault,
    InsufficientDBInstanceCapacityFault,
    InvalidDBCapacityReservationStateFault,
    InvalidS3BucketFault,
    InvalidSubnet,
    InvalidVPCNetworkStateFault,
    KMSKeyNotAccessibleFault,
    NetworkTypeNotSupported,
    OptionGroupNotFoundFault,
    ProvisionedIopsNotAvailableInAZFault,
    StorageQuotaExceededFault,
    StorageTypeNotSupportedFault,
    VpcEncryptionControlViolationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RestoreDBInstanceFromS3",
  telemetry: TELEMETRY,
  span: "RestoreDBInstanceFromS3",
}));

export type RestoreDBInstanceToPointInTimeError =
  | AuthorizationNotFoundFault
  | BackupPolicyNotFoundFault
  | CertificateNotFoundFault
  | DBCapacityReservationNotFoundFault
  | DBInstanceAlreadyExistsFault
  | DBInstanceAutomatedBackupNotFoundFault
  | DBInstanceNotFoundFault
  | DBParameterGroupNotFoundFault
  | DBSecurityGroupNotFoundFault
  | DBSubnetGroupDoesNotCoverEnoughAZs
  | DBSubnetGroupNotFoundFault
  | DomainNotFoundFault
  | InstanceQuotaExceededFault
  | InsufficientDBInstanceCapacityFault
  | InvalidDBCapacityReservationStateFault
  | InvalidDBInstanceStateFault
  | InvalidRestoreFault
  | InvalidSubnet
  | InvalidVPCNetworkStateFault
  | KMSKeyNotAccessibleFault
  | NetworkTypeNotSupported
  | OptionGroupNotFoundFault
  | PointInTimeRestoreNotEnabledFault
  | ProvisionedIopsNotAvailableInAZFault
  | StorageQuotaExceededFault
  | StorageTypeNotSupportedFault
  | TenantDatabaseQuotaExceededFault
  | VpcEncryptionControlViolationException
  | CommonErrors;
/**
 * Restores a DB instance to an arbitrary point in time. You can restore to any point in time before the time identified by the `LatestRestorableTime` property. You can restore to a point up to the number of days specified by the `BackupRetentionPeriod` property.
 *
 * The target database is created with most of the original configuration, but in a system-selected Availability Zone, with the default security group, the default subnet group, and the default DB parameter group. By default, the new DB instance is created as a single-AZ deployment except when the instance is a SQL Server instance that has an option group that is associated with mirroring; in this case, the instance becomes a mirrored deployment and not a single-AZ deployment.
 *
 * This operation doesn't apply to Aurora MySQL and Aurora PostgreSQL. For Aurora, use `RestoreDBClusterToPointInTime`.
 */
export const restoreDBInstanceToPointInTime: API.OperationMethod<
  RestoreDBInstanceToPointInTimeMessage & RegionInput,
  RestoreDBInstanceToPointInTimeResult,
  RestoreDBInstanceToPointInTimeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8096, __c253, 0) as any as S.Schema<RestoreDBInstanceToPointInTimeMessage>,
  output: __S(8097, __c253, 1) as any as S.Schema<RestoreDBInstanceToPointInTimeResult>,
  errors: [
    AuthorizationNotFoundFault,
    BackupPolicyNotFoundFault,
    CertificateNotFoundFault,
    DBCapacityReservationNotFoundFault,
    DBInstanceAlreadyExistsFault,
    DBInstanceAutomatedBackupNotFoundFault,
    DBInstanceNotFoundFault,
    DBParameterGroupNotFoundFault,
    DBSecurityGroupNotFoundFault,
    DBSubnetGroupDoesNotCoverEnoughAZs,
    DBSubnetGroupNotFoundFault,
    DomainNotFoundFault,
    InstanceQuotaExceededFault,
    InsufficientDBInstanceCapacityFault,
    InvalidDBCapacityReservationStateFault,
    InvalidDBInstanceStateFault,
    InvalidRestoreFault,
    InvalidSubnet,
    InvalidVPCNetworkStateFault,
    KMSKeyNotAccessibleFault,
    NetworkTypeNotSupported,
    OptionGroupNotFoundFault,
    PointInTimeRestoreNotEnabledFault,
    ProvisionedIopsNotAvailableInAZFault,
    StorageQuotaExceededFault,
    StorageTypeNotSupportedFault,
    TenantDatabaseQuotaExceededFault,
    VpcEncryptionControlViolationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RestoreDBInstanceToPointInTime",
  telemetry: TELEMETRY,
  span: "RestoreDBInstanceToPointInTime",
}));

export type ResyncIntegrationError =
  | IntegrationConflictOperationFault
  | IntegrationNotFoundFault
  | InvalidIntegrationStateFault
  | CommonErrors;
/**
 * Resynchronizes the data in an integration with an Amazon S3 Tables target. You can resynchronize all tables in the integration, or specify individual tables to resynchronize.
 */
export const resyncIntegration: API.OperationMethod<
  ResyncIntegrationMessage & RegionInput,
  Integration,
  ResyncIntegrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8129, __c254, 1) as any as S.Schema<ResyncIntegrationMessage>,
  output: __S(2851, __c89, 3) as any as S.Schema<Integration>,
  errors: [
    IntegrationConflictOperationFault,
    IntegrationNotFoundFault,
    InvalidIntegrationStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ResyncIntegration",
  telemetry: TELEMETRY,
  span: "ResyncIntegration",
}));

export type RevokeDBSecurityGroupIngressError =
  | AuthorizationNotFoundFault
  | DBSecurityGroupNotFoundFault
  | InvalidDBSecurityGroupStateFault
  | CommonErrors;
/**
 * Revokes ingress from a DBSecurityGroup for previously authorized IP ranges or EC2 or VPC security groups. Required parameters for this API are one of CIDRIP, EC2SecurityGroupId for VPC, or (EC2SecurityGroupOwnerId and either EC2SecurityGroupName or EC2SecurityGroupId).
 *
 * EC2-Classic was retired on August 15, 2022. If you haven't migrated from EC2-Classic to a VPC, we recommend that you migrate as soon as possible. For more information, see Migrate from EC2-Classic to a VPC in the *Amazon EC2 User Guide*, the blog EC2-Classic Networking is Retiring - Here's How to Prepare, and Moving a DB instance not in a VPC into a VPC in the *Amazon RDS User Guide*.
 */
export const revokeDBSecurityGroupIngress: API.OperationMethod<
  RevokeDBSecurityGroupIngressMessage & RegionInput,
  RevokeDBSecurityGroupIngressResult,
  RevokeDBSecurityGroupIngressError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8160, __c255, 0) as any as S.Schema<RevokeDBSecurityGroupIngressMessage>,
  output: __S(8161, __c255, 1) as any as S.Schema<RevokeDBSecurityGroupIngressResult>,
  errors: [
    AuthorizationNotFoundFault,
    DBSecurityGroupNotFoundFault,
    InvalidDBSecurityGroupStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RevokeDBSecurityGroupIngress",
  telemetry: TELEMETRY,
  span: "RevokeDBSecurityGroupIngress",
}));

export type StartActivityStreamError =
  | DBClusterNotFoundFault
  | DBInstanceNotFoundFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | KMSKeyNotAccessibleFault
  | ResourceNotFoundFault
  | CommonErrors;
/**
 * Starts a database activity stream to monitor activity on the database. For more information, see Monitoring Amazon Aurora with Database Activity Streams in the *Amazon Aurora User Guide* or Monitoring Amazon RDS with Database Activity Streams in the *Amazon RDS User Guide*.
 */
export const startActivityStream: API.OperationMethod<
  StartActivityStreamRequest & RegionInput,
  StartActivityStreamResponse,
  StartActivityStreamError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8192, __c256, 0) as any as S.Schema<StartActivityStreamRequest>,
  output: __S(8193, __c256, 1) as any as S.Schema<StartActivityStreamResponse>,
  errors: [
    DBClusterNotFoundFault,
    DBInstanceNotFoundFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
    KMSKeyNotAccessibleFault,
    ResourceNotFoundFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartActivityStream",
  telemetry: TELEMETRY,
  span: "StartActivityStream",
}));

export type StartDBClusterError =
  | DBClusterNotFoundFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | InvalidDBShardGroupStateFault
  | KMSKeyNotAccessibleFault
  | VpcEncryptionControlViolationException
  | CommonErrors;
/**
 * Starts an Amazon Aurora DB cluster that was stopped using the Amazon Web Services console, the stop-db-cluster CLI command, or the `StopDBCluster` operation.
 *
 * For more information, see Stopping and Starting an Aurora Cluster in the *Amazon Aurora User Guide*.
 *
 * This operation only applies to Aurora DB clusters.
 */
export const startDBCluster: API.OperationMethod<
  StartDBClusterMessage & RegionInput,
  StartDBClusterResult,
  StartDBClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8224, __c257, 0) as any as S.Schema<StartDBClusterMessage>,
  output: __S(8225, __c257, 1) as any as S.Schema<StartDBClusterResult>,
  errors: [
    DBClusterNotFoundFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
    InvalidDBShardGroupStateFault,
    KMSKeyNotAccessibleFault,
    VpcEncryptionControlViolationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartDBCluster",
  telemetry: TELEMETRY,
  span: "StartDBCluster",
}));

export type StartDBInstanceError =
  | AuthorizationNotFoundFault
  | DBCapacityReservationNotFoundFault
  | DBClusterNotFoundFault
  | DBInstanceNotFoundFault
  | DBSubnetGroupDoesNotCoverEnoughAZs
  | DBSubnetGroupNotFoundFault
  | InsufficientDBInstanceCapacityFault
  | InvalidDBCapacityReservationStateFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | InvalidSubnet
  | InvalidVPCNetworkStateFault
  | KMSKeyNotAccessibleFault
  | VpcEncryptionControlViolationException
  | CommonErrors;
/**
 * Starts an Amazon RDS DB instance that was stopped using the Amazon Web Services console, the stop-db-instance CLI command, or the `StopDBInstance` operation.
 *
 * For more information, see Starting an Amazon RDS DB instance That Was Previously Stopped in the *Amazon RDS User Guide.*
 *
 * This command doesn't apply to RDS Custom, Aurora MySQL, and Aurora PostgreSQL. For Aurora DB clusters, use `StartDBCluster` instead.
 */
export const startDBInstance: API.OperationMethod<
  StartDBInstanceMessage & RegionInput,
  StartDBInstanceResult,
  StartDBInstanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8256, __c258, 0) as any as S.Schema<StartDBInstanceMessage>,
  output: __S(8257, __c258, 1) as any as S.Schema<StartDBInstanceResult>,
  errors: [
    AuthorizationNotFoundFault,
    DBCapacityReservationNotFoundFault,
    DBClusterNotFoundFault,
    DBInstanceNotFoundFault,
    DBSubnetGroupDoesNotCoverEnoughAZs,
    DBSubnetGroupNotFoundFault,
    InsufficientDBInstanceCapacityFault,
    InvalidDBCapacityReservationStateFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
    InvalidSubnet,
    InvalidVPCNetworkStateFault,
    KMSKeyNotAccessibleFault,
    VpcEncryptionControlViolationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartDBInstance",
  telemetry: TELEMETRY,
  span: "StartDBInstance",
}));

export type StartDBInstanceAutomatedBackupsReplicationError =
  | DBInstanceAutomatedBackupQuotaExceededFault
  | DBInstanceNotFoundFault
  | InvalidDBInstanceAutomatedBackupStateFault
  | InvalidDBInstanceStateFault
  | KMSKeyNotAccessibleFault
  | StorageTypeNotSupportedFault
  | CommonErrors;
/**
 * Enables replication of automated backups to a different Amazon Web Services Region.
 *
 * This command doesn't apply to RDS Custom.
 *
 * For more information, see Replicating Automated Backups to Another Amazon Web Services Region in the *Amazon RDS User Guide.*
 */
export const startDBInstanceAutomatedBackupsReplication: API.OperationMethod<
  StartDBInstanceAutomatedBackupsReplicationMessage & RegionInput,
  StartDBInstanceAutomatedBackupsReplicationResult,
  StartDBInstanceAutomatedBackupsReplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8288, __c259, 0) as any as S.Schema<StartDBInstanceAutomatedBackupsReplicationMessage>,
  output: __S(8289, __c259, 1) as any as S.Schema<StartDBInstanceAutomatedBackupsReplicationResult>,
  errors: [
    DBInstanceAutomatedBackupQuotaExceededFault,
    DBInstanceNotFoundFault,
    InvalidDBInstanceAutomatedBackupStateFault,
    InvalidDBInstanceStateFault,
    KMSKeyNotAccessibleFault,
    StorageTypeNotSupportedFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartDBInstanceAutomatedBackupsReplication",
  telemetry: TELEMETRY,
  span: "StartDBInstanceAutomatedBackupsReplication",
}));

export type StartExportTaskError =
  | DBClusterNotFoundFault
  | DBClusterSnapshotNotFoundFault
  | DBSnapshotNotFoundFault
  | ExportTaskAlreadyExistsFault
  | IamRoleMissingPermissionsFault
  | IamRoleNotFoundFault
  | InvalidExportOnlyFault
  | InvalidExportSourceStateFault
  | InvalidS3BucketFault
  | KMSKeyNotAccessibleFault
  | CommonErrors;
/**
 * Starts an export of DB snapshot or DB cluster data to Amazon S3. The provided IAM role must have access to the S3 bucket.
 *
 * You can't export snapshot data from RDS Custom DB instances. For more information, see Supported Regions and DB engines for exporting snapshots to S3 in Amazon RDS.
 *
 * For more information on exporting DB snapshot data, see Exporting DB snapshot data to Amazon S3 in the *Amazon RDS User Guide* or Exporting DB cluster snapshot data to Amazon S3 in the *Amazon Aurora User Guide*.
 *
 * For more information on exporting DB cluster data, see Exporting DB cluster data to Amazon S3 in the *Amazon Aurora User Guide*.
 */
export const startExportTask: API.OperationMethod<
  StartExportTaskMessage & RegionInput,
  ExportTask,
  StartExportTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8320, __c260, 0) as any as S.Schema<StartExportTaskMessage>,
  output: __S(608, __c19, 0) as any as S.Schema<ExportTask>,
  errors: [
    DBClusterNotFoundFault,
    DBClusterSnapshotNotFoundFault,
    DBSnapshotNotFoundFault,
    ExportTaskAlreadyExistsFault,
    IamRoleMissingPermissionsFault,
    IamRoleNotFoundFault,
    InvalidExportOnlyFault,
    InvalidExportSourceStateFault,
    InvalidS3BucketFault,
    KMSKeyNotAccessibleFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartExportTask",
  telemetry: TELEMETRY,
  span: "StartExportTask",
}));

export type StopActivityStreamError =
  | DBClusterNotFoundFault
  | DBInstanceNotFoundFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | ResourceNotFoundFault
  | CommonErrors;
/**
 * Stops a database activity stream that was started using the Amazon Web Services console, the `start-activity-stream` CLI command, or the `StartActivityStream` operation.
 *
 * For more information, see Monitoring Amazon Aurora with Database Activity Streams in the *Amazon Aurora User Guide* or Monitoring Amazon RDS with Database Activity Streams in the *Amazon RDS User Guide*.
 */
export const stopActivityStream: API.OperationMethod<
  StopActivityStreamRequest & RegionInput,
  StopActivityStreamResponse,
  StopActivityStreamError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8352, __c261, 0) as any as S.Schema<StopActivityStreamRequest>,
  output: __S(8353, __c261, 1) as any as S.Schema<StopActivityStreamResponse>,
  errors: [
    DBClusterNotFoundFault,
    DBInstanceNotFoundFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
    ResourceNotFoundFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopActivityStream",
  telemetry: TELEMETRY,
  span: "StopActivityStream",
}));

export type StopDBClusterError =
  | DBClusterNotFoundFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | InvalidDBShardGroupStateFault
  | CommonErrors;
/**
 * Stops an Amazon Aurora DB cluster. When you stop a DB cluster, Aurora retains the DB cluster's metadata, including its endpoints and DB parameter groups. Aurora also retains the transaction logs so you can do a point-in-time restore if necessary.
 *
 * For more information, see Stopping and Starting an Aurora Cluster in the *Amazon Aurora User Guide*.
 *
 * This operation only applies to Aurora DB clusters.
 */
export const stopDBCluster: API.OperationMethod<
  StopDBClusterMessage & RegionInput,
  StopDBClusterResult,
  StopDBClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8384, __c262, 0) as any as S.Schema<StopDBClusterMessage>,
  output: __S(8385, __c262, 1) as any as S.Schema<StopDBClusterResult>,
  errors: [
    DBClusterNotFoundFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
    InvalidDBShardGroupStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopDBCluster",
  telemetry: TELEMETRY,
  span: "StopDBCluster",
}));

export type StopDBInstanceError =
  | DBInstanceNotFoundFault
  | DBSnapshotAlreadyExistsFault
  | InvalidDBCapacityReservationStateFault
  | InvalidDBClusterStateFault
  | InvalidDBInstanceStateFault
  | SnapshotQuotaExceededFault
  | CommonErrors;
/**
 * Stops an Amazon RDS DB instance temporarily. When you stop a DB instance, Amazon RDS retains the DB instance's metadata, including its endpoint, DB parameter group, and option group membership. Amazon RDS also retains the transaction logs so you can do a point-in-time restore if necessary. The instance restarts automatically after 7 days.
 *
 * For more information, see Stopping an Amazon RDS DB Instance Temporarily in the *Amazon RDS User Guide.*
 *
 * This command doesn't apply to RDS Custom, Aurora MySQL, and Aurora PostgreSQL. For Aurora clusters, use `StopDBCluster` instead.
 */
export const stopDBInstance: API.OperationMethod<
  StopDBInstanceMessage & RegionInput,
  StopDBInstanceResult,
  StopDBInstanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8416, __c263, 0) as any as S.Schema<StopDBInstanceMessage>,
  output: __S(8417, __c263, 1) as any as S.Schema<StopDBInstanceResult>,
  errors: [
    DBInstanceNotFoundFault,
    DBSnapshotAlreadyExistsFault,
    InvalidDBCapacityReservationStateFault,
    InvalidDBClusterStateFault,
    InvalidDBInstanceStateFault,
    SnapshotQuotaExceededFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopDBInstance",
  telemetry: TELEMETRY,
  span: "StopDBInstance",
}));

export type StopDBInstanceAutomatedBackupsReplicationError =
  | DBInstanceNotFoundFault
  | InvalidDBInstanceStateFault
  | CommonErrors;
/**
 * Stops automated backup replication for a DB instance.
 *
 * This command doesn't apply to RDS Custom, Aurora MySQL, and Aurora PostgreSQL.
 *
 * For more information, see Replicating Automated Backups to Another Amazon Web Services Region in the *Amazon RDS User Guide.*
 */
export const stopDBInstanceAutomatedBackupsReplication: API.OperationMethod<
  StopDBInstanceAutomatedBackupsReplicationMessage & RegionInput,
  StopDBInstanceAutomatedBackupsReplicationResult,
  StopDBInstanceAutomatedBackupsReplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8448, __c264, 0) as any as S.Schema<StopDBInstanceAutomatedBackupsReplicationMessage>,
  output: __S(8449, __c264, 1) as any as S.Schema<StopDBInstanceAutomatedBackupsReplicationResult>,
  errors: [DBInstanceNotFoundFault, InvalidDBInstanceStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopDBInstanceAutomatedBackupsReplication",
  telemetry: TELEMETRY,
  span: "StopDBInstanceAutomatedBackupsReplication",
}));

export type SwitchoverBlueGreenDeploymentError =
  | BlueGreenDeploymentNotFoundFault
  | InvalidBlueGreenDeploymentStateFault
  | CommonErrors;
/**
 * Switches over a blue/green deployment.
 *
 * Before you switch over, production traffic is routed to the databases in the blue environment. After you switch over, production traffic is routed to the databases in the green environment.
 *
 * For more information, see Using Amazon RDS Blue/Green Deployments for database updates in the *Amazon RDS User Guide* and Using Amazon RDS Blue/Green Deployments for database updates in the *Amazon Aurora User Guide*.
 */
export const switchoverBlueGreenDeployment: API.OperationMethod<
  SwitchoverBlueGreenDeploymentRequest & RegionInput,
  SwitchoverBlueGreenDeploymentResponse,
  SwitchoverBlueGreenDeploymentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8480, __c265, 0) as any as S.Schema<SwitchoverBlueGreenDeploymentRequest>,
  output: __S(8481, __c265, 1) as any as S.Schema<SwitchoverBlueGreenDeploymentResponse>,
  errors: [BlueGreenDeploymentNotFoundFault, InvalidBlueGreenDeploymentStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SwitchoverBlueGreenDeployment",
  telemetry: TELEMETRY,
  span: "SwitchoverBlueGreenDeployment",
}));

export type SwitchoverGlobalClusterError =
  | DBClusterNotFoundFault
  | GlobalClusterNotFoundFault
  | InvalidDBClusterStateFault
  | InvalidGlobalClusterStateFault
  | CommonErrors;
/**
 * Switches over the specified secondary DB cluster to be the new primary DB cluster in the global database cluster. Switchover operations were previously called "managed planned failovers."
 *
 * Aurora promotes the specified secondary cluster to assume full read/write capabilities and demotes the current primary cluster to a secondary (read-only) cluster, maintaining the orginal replication topology. All secondary clusters are synchronized with the primary at the beginning of the process so the new primary continues operations for the Aurora global database without losing any data. Your database is unavailable for a short time while the primary and selected secondary clusters are assuming their new roles. For more information about switching over an Aurora global database, see Performing switchovers for Amazon Aurora global databases in the *Amazon Aurora User Guide*.
 *
 * This operation is intended for controlled environments, for operations such as "regional rotation" or to fall back to the original primary after a global database failover.
 */
export const switchoverGlobalCluster: API.OperationMethod<
  SwitchoverGlobalClusterMessage & RegionInput,
  SwitchoverGlobalClusterResult,
  SwitchoverGlobalClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8512, __c266, 0) as any as S.Schema<SwitchoverGlobalClusterMessage>,
  output: __S(8513, __c266, 1) as any as S.Schema<SwitchoverGlobalClusterResult>,
  errors: [
    DBClusterNotFoundFault,
    GlobalClusterNotFoundFault,
    InvalidDBClusterStateFault,
    InvalidGlobalClusterStateFault,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SwitchoverGlobalCluster",
  telemetry: TELEMETRY,
  span: "SwitchoverGlobalCluster",
}));

export type SwitchoverReadReplicaError =
  | DBInstanceNotFoundFault
  | InvalidDBInstanceStateFault
  | CommonErrors;
/**
 * Switches over an Oracle standby database in an Oracle Data Guard environment, making it the new primary database. Issue this command in the Region that hosts the current standby database.
 */
export const switchoverReadReplica: API.OperationMethod<
  SwitchoverReadReplicaMessage & RegionInput,
  SwitchoverReadReplicaResult,
  SwitchoverReadReplicaError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8544, __c267, 0) as any as S.Schema<SwitchoverReadReplicaMessage>,
  output: __S(8545, __c267, 1) as any as S.Schema<SwitchoverReadReplicaResult>,
  errors: [DBInstanceNotFoundFault, InvalidDBInstanceStateFault],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SwitchoverReadReplica",
  telemetry: TELEMETRY,
  span: "SwitchoverReadReplica",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterGroupIdentifier: S.String,
          DBClusterIdentifier: S.String,
          DBClusterGroupUpgradeWave: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AddDBClusterToDBClusterGroupMessage" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "AddDBClusterToDBClusterGroupResponse",
      });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Address: S.optional(S.String),
          Port: S.optional(S.Number),
          HostedZoneId: S.optional(S.String),
        }),
      ).annotate({ identifier: "Endpoint" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          RoleArn: S.optional(S.String),
          FeatureName: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AddRoleToDBClusterMessage" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "AddRoleToDBClusterResponse",
      });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          RoleArn: S.optional(S.String),
          FeatureName: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AddRoleToDBInstanceMessage" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "AddRoleToDBInstanceResponse",
      });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SubscriptionName: S.optional(S.String),
          SourceIdentifier: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AddSourceIdentifierToSubscriptionMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ EventSubscription: S.optional(__S(193, __c6, 1)) }).pipe(ns),
      ).annotate({ identifier: "AddSourceIdentifierToSubscriptionResult" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.Array(/*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.XmlName("EventCategory")));
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.Array(/*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.XmlName("SourceId")));
    case 1:
      return S.suspend(() =>
        S.Struct({
          CustomerAwsId: S.optional(S.String),
          CustSubscriptionId: S.optional(S.String),
          SnsTopicArn: S.optional(S.String),
          Status: S.optional(S.String),
          SubscriptionCreationTime: S.optional(S.String),
          SourceType: S.optional(S.String),
          SourceIdsList: S.optional(__S(192, __c6, 0)),
          EventCategoriesList: S.optional(__S(160, __c5, 0)),
          Enabled: S.optional(S.Boolean),
          EventSubscriptionArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "EventSubscription" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceName: S.optional(S.String), Tags: S.optional(__S(257, __c8, 1)) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AddTagsToResourceMessage" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "AddTagsToResourceResponse",
      });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Key: S.optional(S.String), Value: S.optional(S.String) }),
      ).annotate({ identifier: "Tag" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(256, __c8, 0)
          .pipe(/*@__PURE__*/ T.XmlName("Tag"))
          .annotate({ identifier: "Tag" }),
      );
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceIdentifier: S.optional(S.String),
          ApplyAction: S.optional(S.String),
          OptInType: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ApplyPendingMaintenanceActionMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ResourcePendingMaintenanceActions: S.optional(__S(322, __c10, 2)) }).pipe(ns),
      ).annotate({ identifier: "ApplyPendingMaintenanceActionResult" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Action: S.optional(S.String),
          AutoAppliedAfterDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ForcedApplyDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          OptInStatus: S.optional(S.String),
          CurrentApplyDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Description: S.optional(S.String),
        }),
      ).annotate({ identifier: "PendingMaintenanceAction" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(320, __c10, 0)
          .pipe(/*@__PURE__*/ T.XmlName("PendingMaintenanceAction"))
          .annotate({ identifier: "PendingMaintenanceAction" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          ResourceIdentifier: S.optional(S.String),
          PendingMaintenanceActionDetails: S.optional(__S(321, __c10, 1)),
        }),
      ).annotate({ identifier: "ResourcePendingMaintenanceActions" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBSecurityGroupName: S.optional(S.String),
          CIDRIP: S.optional(S.String),
          EC2SecurityGroupName: S.optional(S.String),
          EC2SecurityGroupId: S.optional(S.String),
          EC2SecurityGroupOwnerId: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AuthorizeDBSecurityGroupIngressMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBSecurityGroup: S.optional(__S(388, __c12, 4)) }).pipe(ns),
      ).annotate({ identifier: "AuthorizeDBSecurityGroupIngressResult" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Status: S.optional(S.String),
          EC2SecurityGroupName: S.optional(S.String),
          EC2SecurityGroupId: S.optional(S.String),
          EC2SecurityGroupOwnerId: S.optional(S.String),
        }),
      ).annotate({ identifier: "EC2SecurityGroup" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(384, __c12, 0)
          .pipe(/*@__PURE__*/ T.XmlName("EC2SecurityGroup"))
          .annotate({ identifier: "EC2SecurityGroup" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({ Status: S.optional(S.String), CIDRIP: S.optional(S.String) }),
      ).annotate({ identifier: "IPRange" });
    case 3:
      return S.Array(
        /*@__PURE__*/ __S(386, __c12, 2)
          .pipe(/*@__PURE__*/ T.XmlName("IPRange"))
          .annotate({ identifier: "IPRange" }),
      );
    case 4:
      return S.suspend(() =>
        S.Struct({
          OwnerId: S.optional(S.String),
          DBSecurityGroupName: S.optional(S.String),
          DBSecurityGroupDescription: S.optional(S.String),
          VpcId: S.optional(S.String),
          EC2SecurityGroups: S.optional(__S(385, __c12, 1)),
          IPRanges: S.optional(__S(387, __c12, 3)),
          DBSecurityGroupArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "DBSecurityGroup" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          BacktrackTo: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Force: S.optional(S.Boolean),
          UseEarliestTimeOnPointInTimeUnavailable: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "BacktrackDBClusterMessage" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          BacktrackIdentifier: S.optional(S.String),
          BacktrackTo: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          BacktrackedFrom: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          BacktrackRequestCreationTime: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
          Status: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DBClusterBacktrack" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBCapacityReservationIdentifier: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CancelDBCapacityReservationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBCapacityReservation: S.optional(__S(515, __c16, 3)) }).pipe(ns),
      ).annotate({ identifier: "CancelDBCapacityReservationResponse" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AvailabilityZone: S.optional(S.String),
          AvailableCapacity: S.optional(S.Number),
        }),
      ).annotate({ identifier: "AvailableCapacityPerAvailabilityZone" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(512, __c16, 0)
          .pipe(/*@__PURE__*/ T.XmlName("AvailableCapacityPerAvailabilityZone"))
          .annotate({ identifier: "AvailableCapacityPerAvailabilityZone" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          CommittedCapacityPerAvailabilityZone: S.optional(S.Number),
          CommitmentEndDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "DBCapacityReservationCommitmentInfo" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          DBCapacityReservationName: S.optional(S.String),
          DBInstanceClass: S.optional(S.String),
          Engine: S.optional(S.String),
          LicenseModel: S.optional(S.String),
          ReservedCapacityPerAvailabilityZone: S.optional(S.Number),
          AvailableCapacityPerAvailabilityZoneList: S.optional(__S(513, __c16, 1)),
          EndDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          CreateDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          StartDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          CommitmentInfo: S.optional(__S(514, __c16, 2)),
          State: S.optional(S.String),
          DBCapacityReservationArn: S.optional(S.String),
          DBCapacityReservationIdentifier: S.optional(S.String),
          TagList: S.optional(__S(257, __c8, 1)),
        }),
      ).annotate({ identifier: "DBCapacityReservation" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ExportTaskIdentifier: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CancelExportTaskMessage" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ExportTaskIdentifier: S.optional(S.String),
          SourceArn: S.optional(S.String),
          ExportOnly: S.optional(__S(576, __c18, 0)),
          SnapshotTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          TaskStartTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          TaskEndTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          S3Bucket: S.optional(S.String),
          S3Prefix: S.optional(S.String),
          IamRoleArn: S.optional(S.String),
          KmsKeyId: S.optional(S.String),
          Status: S.optional(S.String),
          PercentProgress: S.optional(S.Number),
          TotalExtractedDataInGB: S.optional(S.Number),
          FailureCause: S.optional(S.String),
          WarningMessage: S.optional(S.String),
          SourceType: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ExportTask" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SourceDBClusterParameterGroupIdentifier: S.optional(S.String),
          TargetDBClusterParameterGroupIdentifier: S.optional(S.String),
          TargetDBClusterParameterGroupDescription: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CopyDBClusterParameterGroupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBClusterParameterGroup: S.optional(__S(672, __c21, 0)) }).pipe(ns),
      ).annotate({ identifier: "CopyDBClusterParameterGroupResult" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterParameterGroupName: S.optional(S.String),
          DBParameterGroupFamily: S.optional(S.String),
          Description: S.optional(S.String),
          DBClusterParameterGroupArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "DBClusterParameterGroup" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SourceDBClusterSnapshotIdentifier: S.optional(S.String),
          TargetDBClusterSnapshotIdentifier: S.optional(S.String),
          KmsKeyId: S.optional(S.String),
          PreSignedUrl: S.optional(SensitiveString),
          CopyTags: S.optional(S.Boolean),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CopyDBClusterSnapshotMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBClusterSnapshot: S.optional(__S(768, __c24, 0)) }).pipe(ns),
      ).annotate({ identifier: "CopyDBClusterSnapshotResult" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.Array(/*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.XmlName("AvailabilityZone")));
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AvailabilityZones: S.optional(__S(736, __c23, 0)),
          DBClusterSnapshotIdentifier: S.optional(S.String),
          DBClusterIdentifier: S.optional(S.String),
          SnapshotCreateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Engine: S.optional(S.String),
          EngineMode: S.optional(S.String),
          AllocatedStorage: S.optional(S.Number),
          Status: S.optional(S.String),
          Port: S.optional(S.Number),
          VpcId: S.optional(S.String),
          ClusterCreateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          MasterUsername: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          LicenseModel: S.optional(S.String),
          SnapshotType: S.optional(S.String),
          PercentProgress: S.optional(S.Number),
          StorageEncrypted: S.optional(S.Boolean),
          StorageEncryptionType: S.optional(S.String),
          BackupRetentionPeriod: S.optional(S.Number),
          PreferredBackupWindow: S.optional(S.String),
          KmsKeyId: S.optional(S.String),
          DBClusterSnapshotArn: S.optional(S.String),
          SourceDBClusterSnapshotArn: S.optional(S.String),
          IAMDatabaseAuthenticationEnabled: S.optional(S.Boolean),
          TagList: S.optional(__S(257, __c8, 1)),
          StorageType: S.optional(S.String),
          StorageThroughput: S.optional(S.Number),
          DbClusterResourceId: S.optional(S.String),
          DBSystemId: S.optional(S.String),
          CustomDataGroupPresent: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "DBClusterSnapshot" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SourceDBParameterGroupIdentifier: S.optional(S.String),
          TargetDBParameterGroupIdentifier: S.optional(S.String),
          TargetDBParameterGroupDescription: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CopyDBParameterGroupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBParameterGroup: S.optional(__S(832, __c26, 0)) }).pipe(ns),
      ).annotate({ identifier: "CopyDBParameterGroupResult" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBParameterGroupName: S.optional(S.String),
          DBParameterGroupFamily: S.optional(S.String),
          Description: S.optional(S.String),
          DBParameterGroupArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "DBParameterGroup" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SourceDBSnapshotIdentifier: S.optional(S.String),
          TargetDBSnapshotIdentifier: S.optional(S.String),
          KmsKeyId: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
          CopyTags: S.optional(S.Boolean),
          PreSignedUrl: S.optional(SensitiveString),
          OptionGroupName: S.optional(S.String),
          TargetCustomAvailabilityZone: S.optional(S.String),
          SnapshotTarget: S.optional(S.String),
          CopyOptionGroup: S.optional(S.Boolean),
          SnapshotAvailabilityZone: S.optional(S.String),
          TagSpecifications: S.optional(__S(897, __c28, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CopyDBSnapshotMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBSnapshot: S.optional(__S(992, __c31, 0)) }).pipe(ns),
      ).annotate({ identifier: "CopyDBSnapshotResult" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceType: S.optional(S.String), Tags: S.optional(__S(257, __c8, 1)) }),
      ).annotate({ identifier: "TagSpecification" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(896, __c28, 0)
          .pipe(/*@__PURE__*/ T.XmlName("item"))
          .annotate({ identifier: "TagSpecification" }),
      );
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          VolumeName: S.optional(S.String),
          AllocatedStorage: S.optional(S.Number),
          IOPS: S.optional(S.Number),
          MaxAllocatedStorage: S.optional(S.Number),
          StorageThroughput: S.optional(S.Number),
          StorageType: S.optional(S.String),
        }),
      ).annotate({ identifier: "AdditionalStorageVolume" });
    case 1:
      return S.Array(__S(928, __c29, 0));
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), Value: S.optional(S.String) }),
      ).annotate({ identifier: "ProcessorFeature" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(960, __c30, 0)
          .pipe(/*@__PURE__*/ T.XmlName("ProcessorFeature"))
          .annotate({ identifier: "ProcessorFeature" }),
      );
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBSnapshotIdentifier: S.optional(S.String),
          DBInstanceIdentifier: S.optional(S.String),
          SnapshotCreateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Engine: S.optional(S.String),
          AllocatedStorage: S.optional(S.Number),
          Status: S.optional(S.String),
          Port: S.optional(S.Number),
          AvailabilityZone: S.optional(S.String),
          VpcId: S.optional(S.String),
          InstanceCreateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          MasterUsername: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          LicenseModel: S.optional(S.String),
          SnapshotType: S.optional(S.String),
          Iops: S.optional(S.Number),
          StorageThroughput: S.optional(S.Number),
          OptionGroupName: S.optional(S.String),
          PercentProgress: S.optional(S.Number),
          SourceRegion: S.optional(S.String),
          SourceDBSnapshotIdentifier: S.optional(S.String),
          StorageType: S.optional(S.String),
          TdeCredentialArn: S.optional(S.String),
          Encrypted: S.optional(S.Boolean),
          StorageEncryptionType: S.optional(S.String),
          BackupRetentionPeriod: S.optional(S.Number),
          PreferredBackupWindow: S.optional(S.String),
          KmsKeyId: S.optional(S.String),
          DBSnapshotArn: S.optional(S.String),
          Timezone: S.optional(S.String),
          IAMDatabaseAuthenticationEnabled: S.optional(S.Boolean),
          ProcessorFeatures: S.optional(__S(961, __c30, 1)),
          DbiResourceId: S.optional(S.String),
          TagList: S.optional(__S(257, __c8, 1)),
          SnapshotTarget: S.optional(S.String),
          OriginalSnapshotCreateTime: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
          SnapshotDatabaseTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          DBSystemId: S.optional(S.String),
          MultiTenant: S.optional(S.Boolean),
          DedicatedLogVolume: S.optional(S.Boolean),
          AdditionalStorageVolumes: S.optional(__S(929, __c29, 1)),
          SnapshotAvailabilityZone: S.optional(S.String),
          FullSnapshotSizeInBytes: S.optional(S.Number),
        }),
      ).annotate({ identifier: "DBSnapshot" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SourceOptionGroupIdentifier: S.optional(S.String),
          TargetOptionGroupIdentifier: S.optional(S.String),
          TargetOptionGroupDescription: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CopyOptionGroupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ OptionGroup: S.optional(__S(1124, __c35, 4)) }).pipe(ns),
      ).annotate({ identifier: "CopyOptionGroupResult" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ VpcSecurityGroupId: S.optional(S.String), Status: S.optional(S.String) }),
      ).annotate({ identifier: "VpcSecurityGroupMembership" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(1056, __c33, 0)
          .pipe(/*@__PURE__*/ T.XmlName("VpcSecurityGroupMembership"))
          .annotate({ identifier: "VpcSecurityGroupMembership" }),
      );
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBSecurityGroupName: S.optional(S.String), Status: S.optional(S.String) }),
      ).annotate({ identifier: "DBSecurityGroupMembership" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(1088, __c34, 0)
          .pipe(/*@__PURE__*/ T.XmlName("DBSecurityGroup"))
          .annotate({ identifier: "DBSecurityGroupMembership" }),
      );
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          Value: S.optional(SensitiveString),
          DefaultValue: S.optional(S.String),
          Description: S.optional(S.String),
          ApplyType: S.optional(S.String),
          DataType: S.optional(S.String),
          AllowedValues: S.optional(S.String),
          IsModifiable: S.optional(S.Boolean),
          IsCollection: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "OptionSetting" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(1120, __c35, 0)
          .pipe(/*@__PURE__*/ T.XmlName("OptionSetting"))
          .annotate({ identifier: "OptionSetting" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          OptionName: S.optional(S.String),
          OptionDescription: S.optional(S.String),
          Persistent: S.optional(S.Boolean),
          Permanent: S.optional(S.Boolean),
          Port: S.optional(S.Number),
          OptionVersion: S.optional(S.String),
          OptionSettings: S.optional(__S(1121, __c35, 1)),
          DBSecurityGroupMemberships: S.optional(__S(1089, __c34, 1)),
          VpcSecurityGroupMemberships: S.optional(__S(1057, __c33, 1)),
        }),
      ).annotate({ identifier: "Option" });
    case 3:
      return S.Array(
        /*@__PURE__*/ __S(1122, __c35, 2)
          .pipe(/*@__PURE__*/ T.XmlName("Option"))
          .annotate({ identifier: "Option" }),
      );
    case 4:
      return S.suspend(() =>
        S.Struct({
          OptionGroupName: S.optional(S.String),
          OptionGroupDescription: S.optional(S.String),
          EngineName: S.optional(S.String),
          MajorEngineVersion: S.optional(S.String),
          Options: S.optional(__S(1123, __c35, 3)),
          AllowsVpcAndNonVpcInstanceMemberships: S.optional(S.Boolean),
          VpcId: S.optional(S.String),
          OptionGroupArn: S.optional(S.String),
          SourceOptionGroup: S.optional(S.String),
          SourceAccountId: S.optional(S.String),
          CopyTimestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          SourceRegion: S.optional(S.String),
        }),
      ).annotate({ identifier: "OptionGroup" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SourceArn: S.String, TargetKmsKeyId: S.optional(S.String) }),
      ).annotate({ identifier: "TargetResourceConfiguration" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(1152, __c36, 0)
          .pipe(/*@__PURE__*/ T.XmlName("TargetResourceConfiguration"))
          .annotate({ identifier: "TargetResourceConfiguration" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          BlueGreenDeploymentName: S.optional(S.String),
          Source: S.optional(S.String),
          TargetEngineVersion: S.optional(S.String),
          TargetDBParameterGroupName: S.optional(S.String),
          TargetDBClusterParameterGroupName: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
          TargetDBInstanceClass: S.optional(S.String),
          UpgradeTargetStorageConfig: S.optional(S.Boolean),
          TargetIops: S.optional(S.Number),
          TargetStorageType: S.optional(S.String),
          TargetAllocatedStorage: S.optional(S.Number),
          TargetStorageThroughput: S.optional(S.Number),
          TargetResourceConfigurations: S.optional(__S(1153, __c36, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateBlueGreenDeploymentRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({ BlueGreenDeployment: S.optional(__S(1188, __c37, 4)) }).pipe(ns),
      ).annotate({ identifier: "CreateBlueGreenDeploymentResponse" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SourceMember: S.optional(S.String),
          TargetMember: S.optional(S.String),
          Status: S.optional(S.String),
        }),
      ).annotate({ identifier: "SwitchoverDetail" });
    case 1:
      return S.Array(__S(1184, __c37, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), Status: S.optional(S.String) }),
      ).annotate({ identifier: "BlueGreenDeploymentTask" });
    case 3:
      return S.Array(__S(1186, __c37, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          BlueGreenDeploymentIdentifier: S.optional(S.String),
          BlueGreenDeploymentName: S.optional(S.String),
          Source: S.optional(S.String),
          Target: S.optional(S.String),
          SwitchoverDetails: S.optional(__S(1185, __c37, 1)),
          Tasks: S.optional(__S(1187, __c37, 3)),
          Status: S.optional(S.String),
          StatusDetails: S.optional(S.String),
          CreateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          DeleteTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          TagList: S.optional(__S(257, __c8, 1)),
        }),
      ).annotate({ identifier: "BlueGreenDeployment" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          BranchName: S.String,
          ScalingConfiguration: S.optional(__S(1248, __c39, 0)),
          SourceBranchName: S.optional(S.String),
          SourceDBClusterIdentifier: S.String,
          Tags: S.optional(__S(257, __c8, 1)),
          TtlSeconds: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateBranchMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Branch: S.optional(__S(1249, __c39, 1)) }).pipe(ns),
      ).annotate({ identifier: "CreateBranchResult" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxCapacity: S.optional(S.Number),
          SecondsUntilAutoPause: S.optional(S.Number),
        }),
      ).annotate({ identifier: "BranchScalingConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          BranchArn: S.optional(S.String),
          BranchCreateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          BranchExpiryTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          BranchName: S.optional(S.String),
          BranchResourceId: S.optional(S.String),
          DBClusterParameterGroup: S.optional(S.String),
          DBSubnetGroup: S.optional(S.String),
          Endpoint: S.optional(S.String),
          Engine: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          HttpEndpointEnabled: S.optional(S.Boolean),
          IAMDatabaseAuthenticationEnabled: S.optional(S.Boolean),
          InternetAccessGatewayEnabled: S.optional(S.Boolean),
          Port: S.optional(S.Number),
          RootArn: S.optional(S.String),
          ScalingConfiguration: S.optional(__S(1248, __c39, 0)),
          SourceArn: S.optional(S.String),
          Status: S.optional(S.String),
          TagList: S.optional(__S(257, __c8, 1)),
          TtlSeconds: S.optional(S.Number),
          VpcSecurityGroups: S.optional(__S(1057, __c33, 1)),
        }),
      ).annotate({ identifier: "Branch" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Engine: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          DatabaseInstallationFilesS3BucketName: S.optional(S.String),
          DatabaseInstallationFilesS3Prefix: S.optional(S.String),
          DatabaseInstallationFiles: S.optional(__S(576, __c18, 0)),
          ImageId: S.optional(S.String),
          KMSKeyId: S.optional(S.String),
          SourceCustomDbEngineVersionIdentifier: S.optional(S.String),
          UseAwsProvidedLatestImage: S.optional(S.Boolean),
          Description: S.optional(S.String),
          Manifest: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateCustomDBEngineVersionMessage" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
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
        S.Struct({ MinCapacity: S.optional(S.Number), MaxCapacity: S.optional(S.Number) }),
      ).annotate({ identifier: "ServerlessV2FeaturesSupport" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CharacterSetName: S.optional(S.String),
          CharacterSetDescription: S.optional(S.String),
        }),
      ).annotate({ identifier: "CharacterSet" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ImageId: S.optional(S.String), Status: S.optional(S.String) }),
      ).annotate({ identifier: "CustomDBEngineVersionAMI" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(1408, __c44, 0)
          .pipe(/*@__PURE__*/ T.XmlName("CharacterSet"))
          .annotate({ identifier: "CharacterSet" }),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({
          Engine: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          Description: S.optional(S.String),
          AutoUpgrade: S.optional(S.Boolean),
          IsMajorVersionUpgrade: S.optional(S.Boolean),
          SupportedEngineModes: S.optional(__S(1344, __c42, 0)),
          SupportsParallelQuery: S.optional(S.Boolean),
          SupportsGlobalDatabases: S.optional(S.Boolean),
          SupportsBabelfish: S.optional(S.Boolean),
          SupportsLimitlessDatabase: S.optional(S.Boolean),
          SupportsLocalWriteForwarding: S.optional(S.Boolean),
          SupportsIntegrations: S.optional(S.Boolean),
          SupportsDataGroups: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "UpgradeTarget" });
    case 4:
      return S.Array(
        /*@__PURE__*/ __S(1411, __c44, 3)
          .pipe(/*@__PURE__*/ T.XmlName("UpgradeTarget"))
          .annotate({ identifier: "UpgradeTarget" }),
      );
    case 5:
      return S.suspend(() => S.Struct({ TimezoneName: S.optional(S.String) })).annotate({
        identifier: "Timezone",
      });
    case 6:
      return S.Array(
        /*@__PURE__*/ __S(1413, __c44, 5)
          .pipe(/*@__PURE__*/ T.XmlName("Timezone"))
          .annotate({ identifier: "Timezone" }),
      );
    case 7:
      return S.Array(S.String);
    case 8:
      return S.Array(S.String);
    case 9:
      return S.suspend(() =>
        S.Struct({
          Engine: S.optional(S.String),
          MajorEngineVersion: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          DatabaseInstallationFilesS3BucketName: S.optional(S.String),
          DatabaseInstallationFilesS3Prefix: S.optional(S.String),
          DatabaseInstallationFiles: S.optional(__S(576, __c18, 0)),
          CustomDBEngineVersionManifest: S.optional(S.String),
          DBParameterGroupFamily: S.optional(S.String),
          DBEngineDescription: S.optional(S.String),
          DBEngineVersionArn: S.optional(S.String),
          DBEngineVersionDescription: S.optional(S.String),
          DefaultCharacterSet: S.optional(__S(1408, __c44, 0)),
          FailureReason: S.optional(S.String),
          Image: S.optional(__S(1409, __c44, 1)),
          DBEngineMediaType: S.optional(S.String),
          KMSKeyId: S.optional(S.String),
          CreateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          SupportedCharacterSets: S.optional(__S(1410, __c44, 2)),
          SupportedNcharCharacterSets: S.optional(__S(1410, __c44, 2)),
          ValidUpgradeTarget: S.optional(__S(1412, __c44, 4)),
          SupportedTimezones: S.optional(__S(1414, __c44, 6)),
          ExportableLogTypes: S.optional(__S(1312, __c41, 0)),
          SupportsLogExportsToCloudwatchLogs: S.optional(S.Boolean),
          SupportsReadReplica: S.optional(S.Boolean),
          SupportedEngineModes: S.optional(__S(1344, __c42, 0)),
          SupportedFeatureNames: S.optional(__S(1415, __c44, 7)),
          Status: S.optional(S.String),
          SupportsParallelQuery: S.optional(S.Boolean),
          SupportsGlobalDatabases: S.optional(S.Boolean),
          TagList: S.optional(__S(257, __c8, 1)),
          SupportsBabelfish: S.optional(S.Boolean),
          SupportsLimitlessDatabase: S.optional(S.Boolean),
          SupportsCertificateRotationWithoutRestart: S.optional(S.Boolean),
          SupportedCACertificateIdentifiers: S.optional(__S(1416, __c44, 8)),
          SupportsLocalWriteForwarding: S.optional(S.Boolean),
          SupportsIntegrations: S.optional(S.Boolean),
          SupportsDataGroups: S.optional(S.Boolean),
          ServerlessV2FeaturesSupport: S.optional(__S(1376, __c43, 0)),
          SupportsDBClusterGroup: S.optional(S.Boolean),
        }).pipe(ns),
      ).annotate({ identifier: "DBEngineVersion" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          DataGroupName: S.optional(S.String),
          KmsKeyId: S.optional(S.String),
          AdditionalEncryptionContext: S.optional(__S(1472, __c46, 0)),
          EnableEndpoint: S.optional(S.Boolean),
          DataGroupEndpointName: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDataGroupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DataGroup: S.optional(__S(1504, __c47, 0)) }).pipe(ns),
      ).annotate({ identifier: "CreateDataGroupResult" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          TargetDBClusterIdentifier: S.optional(S.String),
          DataGroupName: S.optional(S.String),
          DataGroupIdentifier: S.optional(S.String),
          DataGroupArn: S.optional(S.String),
          KmsKeyId: S.optional(S.String),
          AdditionalEncryptionContext: S.optional(__S(1472, __c46, 0)),
          Status: S.optional(S.String),
          Endpoint: S.optional(S.String),
          ReaderEndpoint: S.optional(S.String),
          HostedZoneId: S.optional(S.String),
          TagList: S.optional(__S(257, __c8, 1)),
          DataGroupCreateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          StorageEncryptionType: S.optional(S.String),
        }),
      ).annotate({ identifier: "DataGroup" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBCapacityReservationName: S.optional(S.String),
          DBInstanceClass: S.optional(S.String),
          Engine: S.optional(S.String),
          CapacityPerAvailabilityZone: S.optional(S.Number),
          AvailabilityZones: S.optional(__S(736, __c23, 0)),
          EndDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          StartDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          CommitmentDuration: S.optional(S.Number),
          LicenseModel: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDBCapacityReservationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBCapacityReservation: S.optional(__S(515, __c16, 3)) }).pipe(ns),
      ).annotate({ identifier: "CreateDBCapacityReservationResponse" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AvailabilityZones: S.optional(__S(736, __c23, 0)),
          BackupRetentionPeriod: S.optional(S.Number),
          CharacterSetName: S.optional(S.String),
          DatabaseName: S.optional(S.String),
          DBClusterIdentifier: S.optional(S.String),
          DBClusterParameterGroupName: S.optional(S.String),
          VpcSecurityGroupIds: S.optional(__S(1600, __c50, 0)),
          DBSubnetGroupName: S.optional(S.String),
          Engine: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          Port: S.optional(S.Number),
          MasterUsername: S.optional(S.String),
          MasterUserPassword: S.optional(SensitiveString),
          OptionGroupName: S.optional(S.String),
          PreferredBackupWindow: S.optional(S.String),
          PreferredMaintenanceWindow: S.optional(S.String),
          ReplicationSourceIdentifier: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
          StorageEncrypted: S.optional(S.Boolean),
          KmsKeyId: S.optional(S.String),
          PreSignedUrl: S.optional(SensitiveString),
          EnableIAMDatabaseAuthentication: S.optional(S.Boolean),
          BacktrackWindow: S.optional(S.Number),
          EnableCloudwatchLogsExports: S.optional(__S(1312, __c41, 0)),
          EngineMode: S.optional(S.String),
          ScalingConfiguration: S.optional(__S(1760, __c55, 0)),
          RdsCustomClusterConfiguration: S.optional(__S(1696, __c53, 0)),
          DBClusterInstanceClass: S.optional(S.String),
          AllocatedStorage: S.optional(S.Number),
          StorageType: S.optional(S.String),
          Iops: S.optional(S.Number),
          PubliclyAccessible: S.optional(S.Boolean),
          AutoMinorVersionUpgrade: S.optional(S.Boolean),
          DeletionProtection: S.optional(S.Boolean),
          GlobalClusterIdentifier: S.optional(S.String),
          EnableHttpEndpoint: S.optional(S.Boolean),
          CopyTagsToSnapshot: S.optional(S.Boolean),
          Domain: S.optional(S.String),
          DomainIAMRoleName: S.optional(S.String),
          EnableGlobalWriteForwarding: S.optional(S.Boolean),
          NetworkType: S.optional(S.String),
          ServerlessV2ScalingConfiguration: S.optional(__S(1728, __c54, 0)),
          MonitoringInterval: S.optional(S.Number),
          MonitoringRoleArn: S.optional(S.String),
          DatabaseInsightsMode: S.optional(S.String),
          EnablePerformanceInsights: S.optional(S.Boolean),
          PerformanceInsightsKMSKeyId: S.optional(S.String),
          PerformanceInsightsRetentionPeriod: S.optional(S.Number),
          EnableLimitlessDatabase: S.optional(S.Boolean),
          ClusterScalabilityType: S.optional(S.String),
          DBSystemId: S.optional(S.String),
          ManageMasterUserPassword: S.optional(S.Boolean),
          EnableLocalWriteForwarding: S.optional(S.Boolean),
          MasterUserSecretKmsKeyId: S.optional(S.String),
          CACertificateIdentifier: S.optional(S.String),
          EngineLifecycleSupport: S.optional(S.String),
          TagSpecifications: S.optional(__S(897, __c28, 1)),
          MasterUserAuthenticationType: S.optional(S.String),
          EnableVPCNetworking: S.optional(S.Boolean),
          WithExpressConfiguration: S.optional(S.Boolean),
          EnableInternetAccessGateway: S.optional(S.Boolean),
          AssociatedRoles: S.optional(__S(1793, __c56, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDBClusterMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBCluster: S.optional(__S(1710, __c53, 14)) }).pipe(ns),
      ).annotate({ identifier: "CreateDBClusterResult" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.Array(/*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.XmlName("VpcSecurityGroupId")));
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SecretArn: S.optional(S.String),
          SecretStatus: S.optional(S.String),
          KmsKeyId: S.optional(S.String),
        }),
      ).annotate({ identifier: "MasterUserSecret" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          LogTypesToEnable: S.optional(__S(1312, __c41, 0)),
          LogTypesToDisable: S.optional(__S(1312, __c41, 0)),
        }),
      ).annotate({ identifier: "PendingCloudwatchLogsExports" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CAIdentifier: S.optional(S.String),
          ValidTill: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "CertificateDetails" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          Domain: S.optional(S.String),
          Status: S.optional(S.String),
          FQDN: S.optional(S.String),
          IAMRoleName: S.optional(S.String),
          OU: S.optional(S.String),
          AuthSecretArn: S.optional(S.String),
          DnsIps: S.optional(__S(576, __c18, 0)),
        }),
      ).annotate({ identifier: "DomainMembership" });
    case 3:
      return S.Array(
        /*@__PURE__*/ __S(1666, __c52, 2)
          .pipe(/*@__PURE__*/ T.XmlName("DomainMembership"))
          .annotate({ identifier: "DomainMembership" }),
      );
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          InterconnectSubnetId: S.optional(S.String),
          TransitGatewayMulticastDomainId: S.optional(S.String),
          ReplicaMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "RdsCustomClusterConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBClusterOptionGroupName: S.optional(S.String), Status: S.optional(S.String) }),
      ).annotate({ identifier: "DBClusterOptionGroupStatus" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(1697, __c53, 1)
          .pipe(/*@__PURE__*/ T.XmlName("DBClusterOptionGroup"))
          .annotate({ identifier: "DBClusterOptionGroupStatus" }),
      );
    case 3:
      return S.Array(/*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.XmlName("ReadReplicaIdentifier")));
    case 4:
      return S.suspend(() =>
        S.Struct({
          StatusType: S.optional(S.String),
          Normal: S.optional(S.Boolean),
          Status: S.optional(S.String),
          Message: S.optional(S.String),
        }),
      ).annotate({ identifier: "DBClusterStatusInfo" });
    case 5:
      return S.Array(
        /*@__PURE__*/ __S(1700, __c53, 4)
          .pipe(/*@__PURE__*/ T.XmlName("DBClusterStatusInfo"))
          .annotate({ identifier: "DBClusterStatusInfo" }),
      );
    case 6:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          IsClusterWriter: S.optional(S.Boolean),
          DBClusterParameterGroupStatus: S.optional(S.String),
          PromotionTier: S.optional(S.Number),
        }),
      ).annotate({ identifier: "DBClusterMember" });
    case 7:
      return S.Array(
        /*@__PURE__*/ __S(1702, __c53, 6)
          .pipe(/*@__PURE__*/ T.XmlName("DBClusterMember"))
          .annotate({ identifier: "DBClusterMember" }),
      );
    case 8:
      return S.suspend(() =>
        S.Struct({
          RoleArn: S.optional(S.String),
          Status: S.optional(S.String),
          FeatureName: S.optional(S.String),
        }),
      ).annotate({ identifier: "DBClusterRole" });
    case 9:
      return S.Array(
        /*@__PURE__*/ __S(1704, __c53, 8)
          .pipe(/*@__PURE__*/ T.XmlName("DBClusterRole"))
          .annotate({ identifier: "DBClusterRole" }),
      );
    case 10:
      return S.suspend(() =>
        S.Struct({
          PendingCloudwatchLogsExports: S.optional(__S(1664, __c52, 0)),
          DBClusterIdentifier: S.optional(S.String),
          MasterUserPassword: S.optional(SensitiveString),
          IAMDatabaseAuthenticationEnabled: S.optional(S.Boolean),
          EngineVersion: S.optional(S.String),
          BackupRetentionPeriod: S.optional(S.Number),
          StorageType: S.optional(S.String),
          AllocatedStorage: S.optional(S.Number),
          RdsCustomClusterConfiguration: S.optional(__S(1696, __c53, 0)),
          Iops: S.optional(S.Number),
          CertificateDetails: S.optional(__S(1665, __c52, 1)),
          VPCNetworkingEnabled: S.optional(S.Boolean),
          InternetAccessGatewayEnabled: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "ClusterPendingModifiedValues" });
    case 11:
      return S.suspend(() =>
        S.Struct({
          MinCapacity: S.optional(S.Number),
          MaxCapacity: S.optional(S.Number),
          AutoPause: S.optional(S.Boolean),
          SecondsUntilAutoPause: S.optional(S.Number),
          TimeoutAction: S.optional(S.String),
          SecondsBeforeTimeout: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ScalingConfigurationInfo" });
    case 12:
      return S.suspend(() =>
        S.Struct({
          MinCapacity: S.optional(S.Number),
          MaxCapacity: S.optional(S.Number),
          SecondsUntilAutoPause: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ServerlessV2ScalingConfigurationInfo" });
    case 13:
      return S.suspend(() =>
        S.Struct({ Status: S.optional(S.String), MinRequiredACU: S.optional(S.Number) }),
      ).annotate({ identifier: "LimitlessDatabase" });
    case 14:
      return S.suspend(() =>
        S.Struct({
          AllocatedStorage: S.optional(S.Number),
          AvailabilityZones: S.optional(__S(736, __c23, 0)),
          BackupRetentionPeriod: S.optional(S.Number),
          CharacterSetName: S.optional(S.String),
          DatabaseName: S.optional(S.String),
          DBClusterIdentifier: S.optional(S.String),
          DBClusterParameterGroup: S.optional(S.String),
          DBSubnetGroup: S.optional(S.String),
          Status: S.optional(S.String),
          PercentProgress: S.optional(S.String),
          EarliestRestorableTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Endpoint: S.optional(S.String),
          ReaderEndpoint: S.optional(S.String),
          CustomEndpoints: S.optional(__S(576, __c18, 0)),
          MultiAZ: S.optional(S.Boolean),
          Engine: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          LatestRestorableTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Port: S.optional(S.Number),
          MasterUsername: S.optional(S.String),
          DBClusterOptionGroupMemberships: S.optional(__S(1698, __c53, 2)),
          PreferredBackupWindow: S.optional(S.String),
          PreferredMaintenanceWindow: S.optional(S.String),
          UpgradeRolloutOrder: S.optional(S.String),
          ReplicationSourceIdentifier: S.optional(S.String),
          ReadReplicaIdentifiers: S.optional(__S(1699, __c53, 3)),
          StatusInfos: S.optional(__S(1701, __c53, 5)),
          DBClusterMembers: S.optional(__S(1703, __c53, 7)),
          VpcSecurityGroups: S.optional(__S(1057, __c33, 1)),
          HostedZoneId: S.optional(S.String),
          StorageEncrypted: S.optional(S.Boolean),
          StorageEncryptionType: S.optional(S.String),
          KmsKeyId: S.optional(S.String),
          DbClusterResourceId: S.optional(S.String),
          DBClusterArn: S.optional(S.String),
          AssociatedRoles: S.optional(__S(1705, __c53, 9)),
          IAMDatabaseAuthenticationEnabled: S.optional(S.Boolean),
          CloneGroupId: S.optional(S.String),
          ClusterCreateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          EarliestBacktrackTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          BacktrackWindow: S.optional(S.Number),
          BacktrackConsumedChangeRecords: S.optional(S.Number),
          EnabledCloudwatchLogsExports: S.optional(__S(1312, __c41, 0)),
          Capacity: S.optional(S.Number),
          PendingModifiedValues: S.optional(__S(1706, __c53, 10)),
          EngineMode: S.optional(S.String),
          ScalingConfigurationInfo: S.optional(__S(1707, __c53, 11)),
          RdsCustomClusterConfiguration: S.optional(__S(1696, __c53, 0)),
          DBClusterInstanceClass: S.optional(S.String),
          StorageType: S.optional(S.String),
          Iops: S.optional(S.Number),
          StorageThroughput: S.optional(S.Number),
          IOOptimizedNextAllowedModificationTime: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
          PubliclyAccessible: S.optional(S.Boolean),
          AutoMinorVersionUpgrade: S.optional(S.Boolean),
          DeletionProtection: S.optional(S.Boolean),
          HttpEndpointEnabled: S.optional(S.Boolean),
          ActivityStreamMode: S.optional(S.String),
          ActivityStreamStatus: S.optional(S.String),
          ActivityStreamKmsKeyId: S.optional(S.String),
          ActivityStreamKinesisStreamName: S.optional(S.String),
          CopyTagsToSnapshot: S.optional(S.Boolean),
          CrossAccountClone: S.optional(S.Boolean),
          DomainMemberships: S.optional(__S(1667, __c52, 3)),
          TagList: S.optional(__S(257, __c8, 1)),
          GlobalClusterIdentifier: S.optional(S.String),
          GlobalWriteForwardingStatus: S.optional(S.String),
          GlobalWriteForwardingRequested: S.optional(S.Boolean),
          NetworkType: S.optional(S.String),
          AutomaticRestartTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ServerlessV2ScalingConfiguration: S.optional(__S(1708, __c53, 12)),
          ServerlessV2PlatformVersion: S.optional(S.String),
          MonitoringInterval: S.optional(S.Number),
          MonitoringRoleArn: S.optional(S.String),
          DatabaseInsightsMode: S.optional(S.String),
          PerformanceInsightsEnabled: S.optional(S.Boolean),
          PerformanceInsightsKMSKeyId: S.optional(S.String),
          PerformanceInsightsRetentionPeriod: S.optional(S.Number),
          DBSystemId: S.optional(S.String),
          MasterUserSecret: S.optional(__S(1632, __c51, 0)),
          LocalWriteForwardingStatus: S.optional(S.String),
          AwsBackupRecoveryPointArn: S.optional(S.String),
          LimitlessDatabase: S.optional(__S(1709, __c53, 13)),
          ClusterScalabilityType: S.optional(S.String),
          CertificateDetails: S.optional(__S(1665, __c52, 1)),
          EngineLifecycleSupport: S.optional(S.String),
          VPCNetworkingEnabled: S.optional(S.Boolean),
          InternetAccessGatewayEnabled: S.optional(S.Boolean),
          DBClusterGroupIdentifier: S.optional(S.String),
          DBClusterGroupUpgradeWave: S.optional(S.Number),
          CustomDataGroupPresent: S.optional(S.Boolean),
          DataGroupDomainIdentifier: S.optional(S.String),
        }),
      ).annotate({ identifier: "DBCluster" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MinCapacity: S.optional(S.Number),
          MaxCapacity: S.optional(S.Number),
          SecondsUntilAutoPause: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ServerlessV2ScalingConfiguration" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MinCapacity: S.optional(S.Number),
          MaxCapacity: S.optional(S.Number),
          AutoPause: S.optional(S.Boolean),
          SecondsUntilAutoPause: S.optional(S.Number),
          TimeoutAction: S.optional(S.String),
          SecondsBeforeTimeout: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ScalingConfiguration" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RoleArn: S.String, FeatureName: S.optional(S.String) }),
      ).annotate({ identifier: "DBClusterAssociatedRole" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(1792, __c56, 0)
          .pipe(/*@__PURE__*/ T.XmlName("DBClusterAssociatedRole"))
          .annotate({ identifier: "DBClusterAssociatedRole" }),
      );
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          DBClusterEndpointIdentifier: S.optional(S.String),
          EndpointType: S.optional(S.String),
          StaticMembers: S.optional(__S(576, __c18, 0)),
          ExcludedMembers: S.optional(__S(576, __c18, 0)),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDBClusterEndpointMessage" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterEndpointIdentifier: S.optional(S.String),
          DBClusterIdentifier: S.optional(S.String),
          DBClusterEndpointResourceIdentifier: S.optional(S.String),
          Endpoint: S.optional(S.String),
          Status: S.optional(S.String),
          EndpointType: S.optional(S.String),
          CustomEndpointType: S.optional(S.String),
          StaticMembers: S.optional(__S(576, __c18, 0)),
          ExcludedMembers: S.optional(__S(576, __c18, 0)),
          DBClusterEndpointArn: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DBClusterEndpoint" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterGroupIdentifier: S.String,
          Engine: S.String,
          PreferredMaintenanceWindow: S.optional(S.String),
          CopyTagsToSnapshot: S.optional(S.Boolean),
          PreferredBackupWindow: S.optional(S.String),
          BackupRetentionPeriod: S.optional(S.Number),
          DeletionProtection: S.optional(S.Boolean),
          EnableRouting: S.optional(S.Boolean),
          RoutingEndpointConfiguration: S.optional(__S(1984, __c62, 0)),
          Tags: S.optional(__S(257, __c8, 1)),
          TagSpecifications: S.optional(__S(897, __c28, 1)),
          AdminUsername: S.optional(S.String),
          AdminUserPassword: S.optional(SensitiveString),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDBClusterGroupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBClusterGroup: S.optional(__S(1957, __c61, 5)) }).pipe(ns),
      ).annotate({ identifier: "CreateDBClusterGroupResult" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.Array(/*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.XmlName("SubnetIdentifier")));
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
    case 1:
      return S.suspend(() => S.Struct({ EngineVersion: S.optional(S.String) })).annotate({
        identifier: "DBClusterGroupPendingModifiedValues",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          VpcSubnetIds: S.optional(__S(1920, __c60, 0)),
          VpcSecurityGroupIds: S.optional(__S(1600, __c50, 0)),
          NetworkType: S.optional(S.String),
          Status: S.optional(S.String),
          Endpoint: S.optional(S.String),
          ReaderEndpoint: S.optional(S.String),
          Port: S.optional(S.Number),
          VpcId: S.optional(S.String),
          Parameters: S.optional(__S(1952, __c61, 0)),
        }),
      ).annotate({ identifier: "RoutingEndpointConfigurationInfo" });
    case 3:
      return S.suspend(() => S.Struct({ DBClusterArn: S.optional(S.String) })).annotate({
        identifier: "DBClusterGroupMember",
      });
    case 4:
      return S.Array(
        /*@__PURE__*/ __S(1955, __c61, 3)
          .pipe(/*@__PURE__*/ T.XmlName("DBClusterGroupMember"))
          .annotate({ identifier: "DBClusterGroupMember" }),
      );
    case 5:
      return S.suspend(() =>
        S.Struct({
          DBClusterGroupIdentifier: S.optional(S.String),
          DBClusterGroupResourceId: S.optional(S.String),
          DBClusterGroupArn: S.optional(S.String),
          Status: S.optional(S.String),
          Engine: S.optional(S.String),
          MinEngineVersion: S.optional(S.String),
          MaxEngineVersion: S.optional(S.String),
          PendingModifiedValues: S.optional(__S(1953, __c61, 1)),
          PreferredMaintenanceWindow: S.optional(S.String),
          CopyTagsToSnapshot: S.optional(S.Boolean),
          PreferredBackupWindow: S.optional(S.String),
          BackupRetentionPeriod: S.optional(S.Number),
          EarliestRestorableTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          LatestRestorableTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          DBClusterGroupCreateTime: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
          DeletionProtection: S.optional(S.Boolean),
          RoutingEnabled: S.optional(S.Boolean),
          RoutingEndpointConfigurationInfo: S.optional(__S(1954, __c61, 2)),
          TagList: S.optional(__S(257, __c8, 1)),
          DBClusterGroupMembers: S.optional(__S(1956, __c61, 4)),
          AdminUsername: S.optional(S.String),
        }),
      ).annotate({ identifier: "DBClusterGroup" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          VpcSubnetIds: S.optional(__S(1920, __c60, 0)),
          VpcSecurityGroupIds: S.optional(__S(1600, __c50, 0)),
          NetworkType: S.optional(S.String),
          Parameters: S.optional(__S(1952, __c61, 0)),
        }),
      ).annotate({ identifier: "RoutingEndpointConfiguration" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterGroupIdentifier: S.String,
          DBClusterGroupSnapshotIdentifier: S.String,
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDBClusterGroupSnapshotMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBClusterGroupSnapshot: S.optional(__S(2050, __c64, 2)) }).pipe(ns),
      ).annotate({ identifier: "CreateDBClusterGroupSnapshotResult" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          DBClusterResourceId: S.optional(S.String),
          KmsKeyId: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          StorageEncryptionType: S.optional(S.String),
        }),
      ).annotate({ identifier: "DBClusterGroupMemberSnapshot" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(2048, __c64, 0)
          .pipe(/*@__PURE__*/ T.XmlName("DBClusterGroupMemberSnapshot"))
          .annotate({ identifier: "DBClusterGroupMemberSnapshot" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          DBClusterGroupSnapshotIdentifier: S.optional(S.String),
          DBClusterGroupIdentifier: S.optional(S.String),
          DBClusterGroupResourceId: S.optional(S.String),
          DBClusterGroupSnapshotArn: S.optional(S.String),
          SnapshotType: S.optional(S.String),
          SnapshotCreateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Engine: S.optional(S.String),
          Status: S.optional(S.String),
          SnapshotDatabaseTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          DBClusterGroupMemberSnapshots: S.optional(__S(2049, __c64, 1)),
          BackupRetentionPeriod: S.optional(S.Number),
          PreferredBackupWindow: S.optional(S.String),
          AdminUsername: S.optional(S.String),
          TagList: S.optional(__S(257, __c8, 1)),
        }),
      ).annotate({ identifier: "DBClusterGroupSnapshot" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterParameterGroupName: S.optional(S.String),
          DBParameterGroupFamily: S.optional(S.String),
          Description: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDBClusterParameterGroupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBClusterParameterGroup: S.optional(__S(672, __c21, 0)) }).pipe(ns),
      ).annotate({ identifier: "CreateDBClusterParameterGroupResult" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterSnapshotIdentifier: S.optional(S.String),
          DBClusterIdentifier: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDBClusterSnapshotMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBClusterSnapshot: S.optional(__S(768, __c24, 0)) }).pipe(ns),
      ).annotate({ identifier: "CreateDBClusterSnapshotResult" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBName: S.optional(S.String),
          DBInstanceIdentifier: S.optional(S.String),
          AllocatedStorage: S.optional(S.Number),
          DBInstanceClass: S.optional(S.String),
          Engine: S.optional(S.String),
          MasterUsername: S.optional(S.String),
          MasterUserPassword: S.optional(SensitiveString),
          DBSecurityGroups: S.optional(__S(2304, __c72, 0)),
          VpcSecurityGroupIds: S.optional(__S(1600, __c50, 0)),
          AvailabilityZone: S.optional(S.String),
          DBSubnetGroupName: S.optional(S.String),
          PreferredMaintenanceWindow: S.optional(S.String),
          DBParameterGroupName: S.optional(S.String),
          BackupRetentionPeriod: S.optional(S.Number),
          PreferredBackupWindow: S.optional(S.String),
          Port: S.optional(S.Number),
          MultiAZ: S.optional(S.Boolean),
          EngineVersion: S.optional(S.String),
          AutoMinorVersionUpgrade: S.optional(S.Boolean),
          LicenseModel: S.optional(S.String),
          Iops: S.optional(S.Number),
          StorageThroughput: S.optional(S.Number),
          OptionGroupName: S.optional(S.String),
          CharacterSetName: S.optional(S.String),
          NcharCharacterSetName: S.optional(S.String),
          PubliclyAccessible: S.optional(S.Boolean),
          Tags: S.optional(__S(257, __c8, 1)),
          DBClusterIdentifier: S.optional(S.String),
          StorageType: S.optional(S.String),
          TdeCredentialArn: S.optional(S.String),
          TdeCredentialPassword: S.optional(SensitiveString),
          StorageEncrypted: S.optional(S.Boolean),
          KmsKeyId: S.optional(S.String),
          Domain: S.optional(S.String),
          DomainFqdn: S.optional(S.String),
          DomainOu: S.optional(S.String),
          DomainAuthSecretArn: S.optional(S.String),
          DomainDnsIps: S.optional(__S(576, __c18, 0)),
          CopyTagsToSnapshot: S.optional(S.Boolean),
          MonitoringInterval: S.optional(S.Number),
          MonitoringRoleArn: S.optional(S.String),
          DomainIAMRoleName: S.optional(S.String),
          PromotionTier: S.optional(S.Number),
          Timezone: S.optional(S.String),
          EnableIAMDatabaseAuthentication: S.optional(S.Boolean),
          DatabaseInsightsMode: S.optional(S.String),
          EnablePerformanceInsights: S.optional(S.Boolean),
          PerformanceInsightsKMSKeyId: S.optional(S.String),
          PerformanceInsightsRetentionPeriod: S.optional(S.Number),
          EnableCloudwatchLogsExports: S.optional(__S(1312, __c41, 0)),
          ProcessorFeatures: S.optional(__S(961, __c30, 1)),
          DeletionProtection: S.optional(S.Boolean),
          MaxAllocatedStorage: S.optional(S.Number),
          EnableCustomerOwnedIp: S.optional(S.Boolean),
          NetworkType: S.optional(S.String),
          BackupTarget: S.optional(S.String),
          CustomIamInstanceProfile: S.optional(S.String),
          DBSystemId: S.optional(S.String),
          CACertificateIdentifier: S.optional(S.String),
          ManageMasterUserPassword: S.optional(S.Boolean),
          MasterUserSecretKmsKeyId: S.optional(S.String),
          MultiTenant: S.optional(S.Boolean),
          DedicatedLogVolume: S.optional(S.Boolean),
          EngineLifecycleSupport: S.optional(S.String),
          AdditionalStorageVolumes: S.optional(__S(929, __c29, 1)),
          TagSpecifications: S.optional(__S(897, __c28, 1)),
          DBCapacityReservationIdentifier: S.optional(S.String),
          MasterUserAuthenticationType: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDBInstanceMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBInstance: S.optional(__S(2286, __c71, 14)) }).pipe(ns),
      ).annotate({ identifier: "CreateDBInstanceResult" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Name: S.optional(S.String) })).annotate({
        identifier: "AvailabilityZone",
      });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Arn: S.optional(S.String) })).annotate({
        identifier: "Outpost",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SubnetIdentifier: S.optional(S.String),
          SubnetAvailabilityZone: S.optional(__S(2176, __c68, 0)),
          SubnetOutpost: S.optional(__S(2208, __c69, 0)),
          SubnetStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "Subnet" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(2209, __c69, 1)
          .pipe(/*@__PURE__*/ T.XmlName("Subnet"))
          .annotate({ identifier: "Subnet" }),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({
          DBSubnetGroupName: S.optional(S.String),
          DBSubnetGroupDescription: S.optional(S.String),
          VpcId: S.optional(S.String),
          SubnetGroupStatus: S.optional(S.String),
          Subnets: S.optional(__S(2210, __c69, 2)),
          DBSubnetGroupArn: S.optional(S.String),
          SupportedNetworkTypes: S.optional(__S(576, __c18, 0)),
        }),
      ).annotate({ identifier: "DBSubnetGroup" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBInstanceAutomatedBackupsArn: S.optional(S.String) }),
      ).annotate({ identifier: "DBInstanceAutomatedBackupsReplication" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(2240, __c70, 0)
          .pipe(/*@__PURE__*/ T.XmlName("DBInstanceAutomatedBackupsReplication"))
          .annotate({ identifier: "DBInstanceAutomatedBackupsReplication" }),
      );
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Address: S.optional(S.String), HostedZoneId: S.optional(S.String) }),
      ).annotate({ identifier: "PrimaryEndpoint" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DBParameterGroupName: S.optional(S.String),
          ParameterApplyStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "DBParameterGroupStatus" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(2273, __c71, 1)
          .pipe(/*@__PURE__*/ T.XmlName("DBParameterGroup"))
          .annotate({ identifier: "DBParameterGroupStatus" }),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({
          DBInstanceClass: S.optional(S.String),
          AllocatedStorage: S.optional(S.Number),
          MasterUserPassword: S.optional(SensitiveString),
          Port: S.optional(S.Number),
          BackupRetentionPeriod: S.optional(S.Number),
          MultiAZ: S.optional(S.Boolean),
          EngineVersion: S.optional(S.String),
          LicenseModel: S.optional(S.String),
          Iops: S.optional(S.Number),
          StorageThroughput: S.optional(S.Number),
          DBInstanceIdentifier: S.optional(S.String),
          StorageType: S.optional(S.String),
          CACertificateIdentifier: S.optional(S.String),
          DBSubnetGroupName: S.optional(S.String),
          PendingCloudwatchLogsExports: S.optional(__S(1664, __c52, 0)),
          ProcessorFeatures: S.optional(__S(961, __c30, 1)),
          AutomationMode: S.optional(S.String),
          ResumeFullAutomationModeTime: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
          MultiTenant: S.optional(S.Boolean),
          IAMDatabaseAuthenticationEnabled: S.optional(S.Boolean),
          DedicatedLogVolume: S.optional(S.Boolean),
          Engine: S.optional(S.String),
          AdditionalStorageVolumes: S.optional(__S(929, __c29, 1)),
          DBCapacityReservationIdentifier: S.optional(S.String),
        }),
      ).annotate({ identifier: "PendingModifiedValues" });
    case 4:
      return S.Array(
        /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.XmlName("ReadReplicaDBInstanceIdentifier")),
      );
    case 5:
      return S.Array(
        /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.XmlName("ReadReplicaDBClusterIdentifier")),
      );
    case 6:
      return S.suspend(() =>
        S.Struct({ OptionGroupName: S.optional(S.String), Status: S.optional(S.String) }),
      ).annotate({ identifier: "OptionGroupMembership" });
    case 7:
      return S.Array(
        /*@__PURE__*/ __S(2278, __c71, 6)
          .pipe(/*@__PURE__*/ T.XmlName("OptionGroupMembership"))
          .annotate({ identifier: "OptionGroupMembership" }),
      );
    case 8:
      return S.suspend(() =>
        S.Struct({
          StatusType: S.optional(S.String),
          Normal: S.optional(S.Boolean),
          Status: S.optional(S.String),
          Message: S.optional(S.String),
        }),
      ).annotate({ identifier: "DBInstanceStatusInfo" });
    case 9:
      return S.Array(
        /*@__PURE__*/ __S(2280, __c71, 8)
          .pipe(/*@__PURE__*/ T.XmlName("DBInstanceStatusInfo"))
          .annotate({ identifier: "DBInstanceStatusInfo" }),
      );
    case 10:
      return S.suspend(() =>
        S.Struct({
          RoleArn: S.optional(S.String),
          FeatureName: S.optional(S.String),
          Status: S.optional(S.String),
        }),
      ).annotate({ identifier: "DBInstanceRole" });
    case 11:
      return S.Array(
        /*@__PURE__*/ __S(2282, __c71, 10)
          .pipe(/*@__PURE__*/ T.XmlName("DBInstanceRole"))
          .annotate({ identifier: "DBInstanceRole" }),
      );
    case 12:
      return S.suspend(() =>
        S.Struct({
          VolumeName: S.optional(S.String),
          StorageVolumeStatus: S.optional(S.String),
          StorageOperationStatus: S.optional(S.String),
          StorageOperationPercentProgress: S.optional(S.Number),
          AllocatedStorage: S.optional(S.Number),
          IOPS: S.optional(S.Number),
          MaxAllocatedStorage: S.optional(S.Number),
          StorageThroughput: S.optional(S.Number),
          StorageType: S.optional(S.String),
        }),
      ).annotate({ identifier: "AdditionalStorageVolumeOutput" });
    case 13:
      return S.Array(__S(2284, __c71, 12));
    case 14:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          DBInstanceClass: S.optional(S.String),
          Engine: S.optional(S.String),
          DBInstanceStatus: S.optional(S.String),
          MasterUsername: S.optional(S.String),
          DBName: S.optional(S.String),
          Endpoint: S.optional(Endpoint),
          PrimaryEndpoint: S.optional(__S(2272, __c71, 0)),
          AllocatedStorage: S.optional(S.Number),
          InstanceCreateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          PreferredBackupWindow: S.optional(S.String),
          BackupRetentionPeriod: S.optional(S.Number),
          DBSecurityGroups: S.optional(__S(1089, __c34, 1)),
          VpcSecurityGroups: S.optional(__S(1057, __c33, 1)),
          DBParameterGroups: S.optional(__S(2274, __c71, 2)),
          AvailabilityZone: S.optional(S.String),
          DBSubnetGroup: S.optional(__S(2211, __c69, 3)),
          PreferredMaintenanceWindow: S.optional(S.String),
          UpgradeRolloutOrder: S.optional(S.String),
          PendingModifiedValues: S.optional(__S(2275, __c71, 3)),
          LatestRestorableTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          MultiAZ: S.optional(S.Boolean),
          EngineVersion: S.optional(S.String),
          AutoMinorVersionUpgrade: S.optional(S.Boolean),
          ReadReplicaSourceDBInstanceIdentifier: S.optional(S.String),
          ReadReplicaDBInstanceIdentifiers: S.optional(__S(2276, __c71, 4)),
          ReadReplicaDBClusterIdentifiers: S.optional(__S(2277, __c71, 5)),
          ReplicaMode: S.optional(S.String),
          LicenseModel: S.optional(S.String),
          Iops: S.optional(S.Number),
          StorageThroughput: S.optional(S.Number),
          OptionGroupMemberships: S.optional(__S(2279, __c71, 7)),
          CharacterSetName: S.optional(S.String),
          NcharCharacterSetName: S.optional(S.String),
          SecondaryAvailabilityZone: S.optional(S.String),
          PubliclyAccessible: S.optional(S.Boolean),
          StatusInfos: S.optional(__S(2281, __c71, 9)),
          StorageType: S.optional(S.String),
          StorageEncryptionType: S.optional(S.String),
          TdeCredentialArn: S.optional(S.String),
          DbInstancePort: S.optional(S.Number),
          DBClusterIdentifier: S.optional(S.String),
          StorageEncrypted: S.optional(S.Boolean),
          KmsKeyId: S.optional(S.String),
          DbiResourceId: S.optional(S.String),
          CACertificateIdentifier: S.optional(S.String),
          DomainMemberships: S.optional(__S(1667, __c52, 3)),
          CopyTagsToSnapshot: S.optional(S.Boolean),
          MonitoringInterval: S.optional(S.Number),
          EnhancedMonitoringResourceArn: S.optional(S.String),
          MonitoringRoleArn: S.optional(S.String),
          PromotionTier: S.optional(S.Number),
          DBInstanceArn: S.optional(S.String),
          Timezone: S.optional(S.String),
          IAMDatabaseAuthenticationEnabled: S.optional(S.Boolean),
          DatabaseInsightsMode: S.optional(S.String),
          PerformanceInsightsEnabled: S.optional(S.Boolean),
          PerformanceInsightsKMSKeyId: S.optional(S.String),
          PerformanceInsightsRetentionPeriod: S.optional(S.Number),
          EnabledCloudwatchLogsExports: S.optional(__S(1312, __c41, 0)),
          ProcessorFeatures: S.optional(__S(961, __c30, 1)),
          DeletionProtection: S.optional(S.Boolean),
          AssociatedRoles: S.optional(__S(2283, __c71, 11)),
          ListenerEndpoint: S.optional(Endpoint),
          MaxAllocatedStorage: S.optional(S.Number),
          TagList: S.optional(__S(257, __c8, 1)),
          AutomationMode: S.optional(S.String),
          ResumeFullAutomationModeTime: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
          CustomerOwnedIpEnabled: S.optional(S.Boolean),
          NetworkType: S.optional(S.String),
          ActivityStreamStatus: S.optional(S.String),
          ActivityStreamKmsKeyId: S.optional(S.String),
          ActivityStreamKinesisStreamName: S.optional(S.String),
          ActivityStreamMode: S.optional(S.String),
          ActivityStreamEngineNativeAuditFieldsIncluded: S.optional(S.Boolean),
          AwsBackupRecoveryPointArn: S.optional(S.String),
          DBInstanceAutomatedBackupsReplications: S.optional(__S(2241, __c70, 1)),
          BackupTarget: S.optional(S.String),
          AutomaticRestartTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          CustomIamInstanceProfile: S.optional(S.String),
          ActivityStreamPolicyStatus: S.optional(S.String),
          CertificateDetails: S.optional(__S(1665, __c52, 1)),
          DBSystemId: S.optional(S.String),
          MasterUserSecret: S.optional(__S(1632, __c51, 0)),
          ReadReplicaSourceDBClusterIdentifier: S.optional(S.String),
          PercentProgress: S.optional(S.String),
          MultiTenant: S.optional(S.Boolean),
          DedicatedLogVolume: S.optional(S.Boolean),
          IsStorageConfigUpgradeAvailable: S.optional(S.Boolean),
          EngineLifecycleSupport: S.optional(S.String),
          AdditionalStorageVolumes: S.optional(__S(2285, __c71, 13)),
          StorageVolumeStatus: S.optional(S.String),
          StorageOperationStatus: S.optional(S.String),
          StorageOperationPercentProgress: S.optional(S.Number),
          DBCapacityReservationIdentifier: S.optional(S.String),
          VPCNetworkingEnabled: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "DBInstance" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.Array(/*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.XmlName("DBSecurityGroupName")));
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          SourceDBInstanceIdentifier: S.optional(S.String),
          DBInstanceClass: S.optional(S.String),
          AvailabilityZone: S.optional(S.String),
          Port: S.optional(S.Number),
          MultiAZ: S.optional(S.Boolean),
          AutoMinorVersionUpgrade: S.optional(S.Boolean),
          Iops: S.optional(S.Number),
          StorageThroughput: S.optional(S.Number),
          OptionGroupName: S.optional(S.String),
          DBParameterGroupName: S.optional(S.String),
          PubliclyAccessible: S.optional(S.Boolean),
          Tags: S.optional(__S(257, __c8, 1)),
          DBSubnetGroupName: S.optional(S.String),
          VpcSecurityGroupIds: S.optional(__S(1600, __c50, 0)),
          StorageType: S.optional(S.String),
          CopyTagsToSnapshot: S.optional(S.Boolean),
          MonitoringInterval: S.optional(S.Number),
          MonitoringRoleArn: S.optional(S.String),
          KmsKeyId: S.optional(S.String),
          PreSignedUrl: S.optional(SensitiveString),
          EnableIAMDatabaseAuthentication: S.optional(S.Boolean),
          DatabaseInsightsMode: S.optional(S.String),
          EnablePerformanceInsights: S.optional(S.Boolean),
          PerformanceInsightsKMSKeyId: S.optional(S.String),
          PerformanceInsightsRetentionPeriod: S.optional(S.Number),
          EnableCloudwatchLogsExports: S.optional(__S(1312, __c41, 0)),
          ProcessorFeatures: S.optional(__S(961, __c30, 1)),
          UseDefaultProcessorFeatures: S.optional(S.Boolean),
          DeletionProtection: S.optional(S.Boolean),
          Domain: S.optional(S.String),
          DomainIAMRoleName: S.optional(S.String),
          DomainFqdn: S.optional(S.String),
          DomainOu: S.optional(S.String),
          DomainAuthSecretArn: S.optional(S.String),
          DomainDnsIps: S.optional(__S(576, __c18, 0)),
          ReplicaMode: S.optional(S.String),
          EnableCustomerOwnedIp: S.optional(S.Boolean),
          NetworkType: S.optional(S.String),
          MaxAllocatedStorage: S.optional(S.Number),
          BackupTarget: S.optional(S.String),
          CustomIamInstanceProfile: S.optional(S.String),
          AllocatedStorage: S.optional(S.Number),
          SourceDBClusterIdentifier: S.optional(S.String),
          DedicatedLogVolume: S.optional(S.Boolean),
          UpgradeStorageConfig: S.optional(S.Boolean),
          CACertificateIdentifier: S.optional(S.String),
          AdditionalStorageVolumes: S.optional(__S(929, __c29, 1)),
          TagSpecifications: S.optional(__S(897, __c28, 1)),
          DBCapacityReservationIdentifier: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDBInstanceReadReplicaMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBInstance: S.optional(__S(2286, __c71, 14)) }).pipe(ns),
      ).annotate({ identifier: "CreateDBInstanceReadReplicaResult" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBParameterGroupName: S.optional(S.String),
          DBParameterGroupFamily: S.optional(S.String),
          Description: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDBParameterGroupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBParameterGroup: S.optional(__S(832, __c26, 0)) }).pipe(ns),
      ).annotate({ identifier: "CreateDBParameterGroupResult" });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBProxyName: S.optional(S.String),
          EngineFamily: S.optional(S.String),
          DefaultAuthScheme: S.optional(S.String),
          Auth: S.optional(__S(2465, __c77, 1)),
          RoleArn: S.optional(S.String),
          VpcSubnetIds: S.optional(__S(576, __c18, 0)),
          VpcSecurityGroupIds: S.optional(__S(576, __c18, 0)),
          RequireTLS: S.optional(S.Boolean),
          IdleClientTimeout: S.optional(S.Number),
          DebugLogging: S.optional(S.Boolean),
          Tags: S.optional(__S(257, __c8, 1)),
          EndpointNetworkType: S.optional(S.String),
          TargetConnectionNetworkType: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDBProxyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBProxy: S.optional(__S(2434, __c76, 2)) }).pipe(ns),
      ).annotate({ identifier: "CreateDBProxyResponse" });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Description: S.optional(S.String),
          UserName: S.optional(S.String),
          AuthScheme: S.optional(S.String),
          SecretArn: S.optional(S.String),
          IAMAuth: S.optional(S.String),
          ClientPasswordAuthType: S.optional(S.String),
        }),
      ).annotate({ identifier: "UserAuthConfigInfo" });
    case 1:
      return S.Array(__S(2432, __c76, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          DBProxyName: S.optional(S.String),
          DBProxyArn: S.optional(S.String),
          Status: S.optional(S.String),
          EngineFamily: S.optional(S.String),
          VpcId: S.optional(S.String),
          VpcSecurityGroupIds: S.optional(__S(576, __c18, 0)),
          VpcSubnetIds: S.optional(__S(576, __c18, 0)),
          DefaultAuthScheme: S.optional(S.String),
          Auth: S.optional(__S(2433, __c76, 1)),
          RoleArn: S.optional(S.String),
          Endpoint: S.optional(S.String),
          RequireTLS: S.optional(S.Boolean),
          IdleClientTimeout: S.optional(S.Number),
          DebugLogging: S.optional(S.Boolean),
          CreatedDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          UpdatedDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          EndpointNetworkType: S.optional(S.String),
          TargetConnectionNetworkType: S.optional(S.String),
        }),
      ).annotate({ identifier: "DBProxy" });
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Description: S.optional(S.String),
          UserName: S.optional(S.String),
          AuthScheme: S.optional(S.String),
          SecretArn: S.optional(S.String),
          IAMAuth: S.optional(S.String),
          ClientPasswordAuthType: S.optional(S.String),
        }),
      ).annotate({ identifier: "UserAuthConfig" });
    case 1:
      return S.Array(__S(2464, __c77, 0));
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBProxyName: S.optional(S.String),
          DBProxyEndpointName: S.optional(S.String),
          VpcSubnetIds: S.optional(__S(576, __c18, 0)),
          VpcSecurityGroupIds: S.optional(__S(576, __c18, 0)),
          TargetRole: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
          EndpointNetworkType: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDBProxyEndpointRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBProxyEndpoint: S.optional(__S(2528, __c79, 0)) }).pipe(ns),
      ).annotate({ identifier: "CreateDBProxyEndpointResponse" });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBProxyEndpointName: S.optional(S.String),
          DBProxyEndpointArn: S.optional(S.String),
          DBProxyName: S.optional(S.String),
          Status: S.optional(S.String),
          VpcId: S.optional(S.String),
          VpcSecurityGroupIds: S.optional(__S(576, __c18, 0)),
          VpcSubnetIds: S.optional(__S(576, __c18, 0)),
          Endpoint: S.optional(S.String),
          CreatedDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          TargetRole: S.optional(S.String),
          IsDefault: S.optional(S.Boolean),
          EndpointNetworkType: S.optional(S.String),
        }),
      ).annotate({ identifier: "DBProxyEndpoint" });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBSecurityGroupName: S.optional(S.String),
          DBSecurityGroupDescription: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDBSecurityGroupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBSecurityGroup: S.optional(__S(388, __c12, 4)) }).pipe(ns),
      ).annotate({ identifier: "CreateDBSecurityGroupResult" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBShardGroupIdentifier: S.optional(S.String),
          DBClusterIdentifier: S.optional(S.String),
          ComputeRedundancy: S.optional(S.Number),
          MaxACU: S.optional(S.Number),
          MinACU: S.optional(S.Number),
          PubliclyAccessible: S.optional(S.Boolean),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDBShardGroupMessage" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBShardGroupResourceId: S.optional(S.String),
          DBShardGroupIdentifier: S.optional(S.String),
          DBClusterIdentifier: S.optional(S.String),
          MaxACU: S.optional(S.Number),
          MinACU: S.optional(S.Number),
          ComputeRedundancy: S.optional(S.Number),
          Status: S.optional(S.String),
          PubliclyAccessible: S.optional(S.Boolean),
          Endpoint: S.optional(S.String),
          DBShardGroupArn: S.optional(S.String),
          TagList: S.optional(__S(257, __c8, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DBShardGroup" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBSnapshotIdentifier: S.optional(S.String),
          DBInstanceIdentifier: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDBSnapshotMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBSnapshot: S.optional(__S(992, __c31, 0)) }).pipe(ns),
      ).annotate({ identifier: "CreateDBSnapshotResult" });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBSubnetGroupName: S.optional(S.String),
          DBSubnetGroupDescription: S.optional(S.String),
          SubnetIds: S.optional(__S(1920, __c60, 0)),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDBSubnetGroupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBSubnetGroup: S.optional(__S(2211, __c69, 3)) }).pipe(ns),
      ).annotate({ identifier: "CreateDBSubnetGroupResult" });
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SubscriptionName: S.optional(S.String),
          SnsTopicArn: S.optional(S.String),
          SourceType: S.optional(S.String),
          EventCategories: S.optional(__S(160, __c5, 0)),
          SourceIds: S.optional(__S(192, __c6, 0)),
          Enabled: S.optional(S.Boolean),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateEventSubscriptionMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ EventSubscription: S.optional(__S(193, __c6, 1)) }).pipe(ns),
      ).annotate({ identifier: "CreateEventSubscriptionResult" });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalClusterIdentifier: S.optional(S.String),
          SourceDBClusterIdentifier: S.optional(S.String),
          Engine: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          EngineLifecycleSupport: S.optional(S.String),
          DeletionProtection: S.optional(S.Boolean),
          DatabaseName: S.optional(S.String),
          StorageEncrypted: S.optional(S.Boolean),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateGlobalClusterMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ GlobalCluster: S.optional(__S(2788, __c87, 4)) }).pipe(ns),
      ).annotate({ identifier: "CreateGlobalClusterResult" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          DBClusterArn: S.optional(S.String),
          Readers: S.optional(__S(2784, __c87, 0)),
          IsWriter: S.optional(S.Boolean),
          GlobalWriteForwardingStatus: S.optional(S.String),
          SynchronizationStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "GlobalClusterMember" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(2785, __c87, 1)
          .pipe(/*@__PURE__*/ T.XmlName("GlobalClusterMember"))
          .annotate({ identifier: "GlobalClusterMember" }),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({
          Status: S.optional(S.String),
          FromDbClusterArn: S.optional(S.String),
          ToDbClusterArn: S.optional(S.String),
          IsDataLossAllowed: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "FailoverState" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          GlobalClusterIdentifier: S.optional(S.String),
          GlobalClusterResourceId: S.optional(S.String),
          GlobalClusterArn: S.optional(S.String),
          Status: S.optional(S.String),
          Engine: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          EngineLifecycleSupport: S.optional(S.String),
          DatabaseName: S.optional(S.String),
          StorageEncrypted: S.optional(S.Boolean),
          StorageEncryptionType: S.optional(S.String),
          DeletionProtection: S.optional(S.Boolean),
          GlobalClusterMembers: S.optional(__S(2786, __c87, 2)),
          Endpoint: S.optional(S.String),
          FailoverState: S.optional(__S(2787, __c87, 3)),
          TagList: S.optional(__S(257, __c8, 1)),
        }),
      ).annotate({ identifier: "GlobalCluster" });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SourceArn: S.optional(S.String),
          TargetArn: S.optional(S.String),
          IntegrationName: S.optional(S.String),
          KMSKeyId: S.optional(S.String),
          AdditionalEncryptionContext: S.optional(__S(1472, __c46, 0)),
          Tags: S.optional(__S(257, __c8, 1)),
          DataFilter: S.optional(S.String),
          Description: S.optional(S.String),
          DataRules: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateIntegrationMessage" });
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ErrorCode: S.optional(S.String), ErrorMessage: S.optional(S.String) }),
      ).annotate({ identifier: "IntegrationError" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(2848, __c89, 0)
          .pipe(/*@__PURE__*/ T.XmlName("IntegrationError"))
          .annotate({ identifier: "IntegrationError" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          ReplicationLagMilliseconds: S.optional(S.Number),
          TablesReplicating: S.optional(S.Number),
          TablesErrored: S.optional(S.Number),
          TablesDropped: S.optional(S.Number),
        }),
      ).annotate({ identifier: "IntegrationStatistics" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          SourceArn: S.optional(S.String),
          TargetArn: S.optional(S.String),
          IntegrationName: S.optional(S.String),
          IntegrationArn: S.optional(S.String),
          KMSKeyId: S.optional(S.String),
          AdditionalEncryptionContext: S.optional(__S(1472, __c46, 0)),
          Status: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
          ErrorMessage: S.optional(S.String),
          IntegrationCreateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          DataFilter: S.optional(S.String),
          Description: S.optional(S.String),
          DataRules: S.optional(S.String),
          CreateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Errors: S.optional(__S(2849, __c89, 1)),
          Statistics: S.optional(__S(2850, __c89, 2)),
        }).pipe(ns),
      ).annotate({ identifier: "Integration" });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OptionGroupName: S.optional(S.String),
          EngineName: S.optional(S.String),
          MajorEngineVersion: S.optional(S.String),
          OptionGroupDescription: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateOptionGroupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ OptionGroup: S.optional(__S(1124, __c35, 4)) }).pipe(ns),
      ).annotate({ identifier: "CreateOptionGroupResult" });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          TenantDBName: S.optional(S.String),
          MasterUsername: S.optional(S.String),
          MasterUserPassword: S.optional(SensitiveString),
          CharacterSetName: S.optional(S.String),
          NcharCharacterSetName: S.optional(S.String),
          ManageMasterUserPassword: S.optional(S.Boolean),
          MasterUserSecretKmsKeyId: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateTenantDatabaseMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ TenantDatabase: S.optional(__S(2945, __c92, 1)) }).pipe(ns),
      ).annotate({ identifier: "CreateTenantDatabaseResult" });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MasterUserPassword: S.optional(SensitiveString),
          TenantDBName: S.optional(S.String),
        }),
      ).annotate({ identifier: "TenantDatabasePendingModifiedValues" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          TenantDatabaseCreateTime: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
          DBInstanceIdentifier: S.optional(S.String),
          TenantDBName: S.optional(S.String),
          Status: S.optional(S.String),
          MasterUsername: S.optional(S.String),
          DbiResourceId: S.optional(S.String),
          TenantDatabaseResourceId: S.optional(S.String),
          TenantDatabaseARN: S.optional(S.String),
          CharacterSetName: S.optional(S.String),
          NcharCharacterSetName: S.optional(S.String),
          DeletionProtection: S.optional(S.Boolean),
          PendingModifiedValues: S.optional(__S(2944, __c92, 0)),
          MasterUserSecret: S.optional(__S(1632, __c51, 0)),
          TagList: S.optional(__S(257, __c8, 1)),
        }),
      ).annotate({ identifier: "TenantDatabase" });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          BlueGreenDeploymentIdentifier: S.optional(S.String),
          DeleteTarget: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteBlueGreenDeploymentRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ BlueGreenDeployment: S.optional(__S(1188, __c37, 4)) }).pipe(ns),
      ).annotate({ identifier: "DeleteBlueGreenDeploymentResponse" });
  }
}
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ BranchName: S.String, DBClusterIdentifier: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteBranchMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Branch: S.optional(__S(1249, __c39, 1)) }).pipe(ns),
      ).annotate({ identifier: "DeleteBranchResult" });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Engine: S.optional(S.String), EngineVersion: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteCustomDBEngineVersionMessage" });
  }
}
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DataGroupIdentifier: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDataGroupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DataGroup: S.optional(__S(1504, __c47, 0)) }).pipe(ns),
      ).annotate({ identifier: "DeleteDataGroupResult" });
  }
}
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          SkipFinalSnapshot: S.optional(S.Boolean),
          FinalDBSnapshotIdentifier: S.optional(S.String),
          DeleteAutomatedBackups: S.optional(S.Boolean),
          DeleteDBInstances: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteDBClusterMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBCluster: S.optional(__S(1710, __c53, 14)) }).pipe(ns),
      ).annotate({ identifier: "DeleteDBClusterResult" });
  }
}
function __c98(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DbClusterResourceId: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDBClusterAutomatedBackupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBClusterAutomatedBackup: S.optional(__S(3200, __c100, 0)) }).pipe(ns),
      ).annotate({ identifier: "DeleteDBClusterAutomatedBackupResult" });
  }
}
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          EarliestTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          LatestTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "RestoreWindow" });
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Engine: S.optional(S.String),
          VpcId: S.optional(S.String),
          DBClusterAutomatedBackupsArn: S.optional(S.String),
          DBClusterIdentifier: S.optional(S.String),
          RestoreWindow: S.optional(__S(3168, __c99, 0)),
          MasterUsername: S.optional(S.String),
          DbClusterResourceId: S.optional(S.String),
          Region: S.optional(S.String),
          LicenseModel: S.optional(S.String),
          Status: S.optional(S.String),
          IAMDatabaseAuthenticationEnabled: S.optional(S.Boolean),
          ClusterCreateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          StorageEncrypted: S.optional(S.Boolean),
          StorageEncryptionType: S.optional(S.String),
          AllocatedStorage: S.optional(S.Number),
          EngineVersion: S.optional(S.String),
          DBClusterArn: S.optional(S.String),
          BackupRetentionPeriod: S.optional(S.Number),
          PreferredBackupWindow: S.optional(S.String),
          EngineMode: S.optional(S.String),
          AvailabilityZones: S.optional(__S(736, __c23, 0)),
          Port: S.optional(S.Number),
          KmsKeyId: S.optional(S.String),
          StorageType: S.optional(S.String),
          Iops: S.optional(S.Number),
          StorageThroughput: S.optional(S.Number),
          AwsBackupRecoveryPointArn: S.optional(S.String),
          TagList: S.optional(__S(257, __c8, 1)),
          CustomDataGroupPresent: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "DBClusterAutomatedBackup" });
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBClusterEndpointIdentifier: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDBClusterEndpointMessage" });
  }
}
function __c102(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterGroupIdentifier: S.String,
          DeleteAutomatedBackups: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteDBClusterGroupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBClusterGroup: S.optional(__S(1957, __c61, 5)) }).pipe(ns),
      ).annotate({ identifier: "DeleteDBClusterGroupResult" });
  }
}
function __c103(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBClusterGroupResourceId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDBClusterGroupAutomatedBackupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBClusterGroupAutomatedBackup: S.optional(__S(3328, __c104, 0)) }).pipe(ns),
      ).annotate({ identifier: "DeleteDBClusterGroupAutomatedBackupResult" });
  }
}
function __c104(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Engine: S.optional(S.String),
          DBClusterGroupAutomatedBackupArn: S.optional(S.String),
          DBClusterGroupArn: S.optional(S.String),
          DBClusterGroupIdentifier: S.optional(S.String),
          DBClusterGroupResourceId: S.optional(S.String),
          RestoreWindow: S.optional(__S(3168, __c99, 0)),
          Region: S.optional(S.String),
          Status: S.optional(S.String),
          BackupRetentionPeriod: S.optional(S.Number),
          PreferredBackupWindow: S.optional(S.String),
          DBClusterGroupCreateTime: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
          TagList: S.optional(__S(257, __c8, 1)),
        }),
      ).annotate({ identifier: "DBClusterGroupAutomatedBackup" });
  }
}
function __c105(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBClusterGroupSnapshotIdentifier: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDBClusterGroupSnapshotMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBClusterGroupSnapshot: S.optional(__S(2050, __c64, 2)) }).pipe(ns),
      ).annotate({ identifier: "DeleteDBClusterGroupSnapshotResult" });
  }
}
function __c106(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBClusterParameterGroupName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDBClusterParameterGroupMessage" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteDBClusterParameterGroupResponse",
      });
  }
}
function __c107(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBClusterSnapshotIdentifier: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDBClusterSnapshotMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBClusterSnapshot: S.optional(__S(768, __c24, 0)) }).pipe(ns),
      ).annotate({ identifier: "DeleteDBClusterSnapshotResult" });
  }
}
function __c108(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          SkipFinalSnapshot: S.optional(S.Boolean),
          FinalDBSnapshotIdentifier: S.optional(S.String),
          DeleteAutomatedBackups: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteDBInstanceMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBInstance: S.optional(__S(2286, __c71, 14)) }).pipe(ns),
      ).annotate({ identifier: "DeleteDBInstanceResult" });
  }
}
function __c109(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DbiResourceId: S.optional(S.String),
          DBInstanceAutomatedBackupsArn: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteDBInstanceAutomatedBackupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBInstanceAutomatedBackup: S.optional(__S(3520, __c110, 0)) }).pipe(ns),
      ).annotate({ identifier: "DeleteDBInstanceAutomatedBackupResult" });
  }
}
function __c110(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceArn: S.optional(S.String),
          DbiResourceId: S.optional(S.String),
          Region: S.optional(S.String),
          DBInstanceIdentifier: S.optional(S.String),
          RestoreWindow: S.optional(__S(3168, __c99, 0)),
          AllocatedStorage: S.optional(S.Number),
          Status: S.optional(S.String),
          Port: S.optional(S.Number),
          AvailabilityZone: S.optional(S.String),
          VpcId: S.optional(S.String),
          InstanceCreateTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          MasterUsername: S.optional(S.String),
          Engine: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          LicenseModel: S.optional(S.String),
          Iops: S.optional(S.Number),
          StorageThroughput: S.optional(S.Number),
          OptionGroupName: S.optional(S.String),
          TdeCredentialArn: S.optional(S.String),
          Encrypted: S.optional(S.Boolean),
          StorageEncryptionType: S.optional(S.String),
          StorageType: S.optional(S.String),
          KmsKeyId: S.optional(S.String),
          Timezone: S.optional(S.String),
          IAMDatabaseAuthenticationEnabled: S.optional(S.Boolean),
          BackupRetentionPeriod: S.optional(S.Number),
          PreferredBackupWindow: S.optional(S.String),
          DBInstanceAutomatedBackupsArn: S.optional(S.String),
          DBInstanceAutomatedBackupsReplications: S.optional(__S(2241, __c70, 1)),
          BackupTarget: S.optional(S.String),
          MultiTenant: S.optional(S.Boolean),
          AwsBackupRecoveryPointArn: S.optional(S.String),
          TagList: S.optional(__S(257, __c8, 1)),
          DedicatedLogVolume: S.optional(S.Boolean),
          AdditionalStorageVolumes: S.optional(__S(929, __c29, 1)),
        }),
      ).annotate({ identifier: "DBInstanceAutomatedBackup" });
  }
}
function __c111(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBParameterGroupName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDBParameterGroupMessage" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteDBParameterGroupResponse",
      });
  }
}
function __c112(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBProxyName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDBProxyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBProxy: S.optional(__S(2434, __c76, 2)) }).pipe(ns),
      ).annotate({ identifier: "DeleteDBProxyResponse" });
  }
}
function __c113(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBProxyEndpointName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDBProxyEndpointRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBProxyEndpoint: S.optional(__S(2528, __c79, 0)) }).pipe(ns),
      ).annotate({ identifier: "DeleteDBProxyEndpointResponse" });
  }
}
function __c114(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBSecurityGroupName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDBSecurityGroupMessage" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteDBSecurityGroupResponse",
      });
  }
}
function __c115(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBShardGroupIdentifier: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDBShardGroupMessage" });
  }
}
function __c116(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBSnapshotIdentifier: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDBSnapshotMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBSnapshot: S.optional(__S(992, __c31, 0)) }).pipe(ns),
      ).annotate({ identifier: "DeleteDBSnapshotResult" });
  }
}
function __c117(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBSubnetGroupName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDBSubnetGroupMessage" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteDBSubnetGroupResponse",
      });
  }
}
function __c118(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SubscriptionName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteEventSubscriptionMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ EventSubscription: S.optional(__S(193, __c6, 1)) }).pipe(ns),
      ).annotate({ identifier: "DeleteEventSubscriptionResult" });
  }
}
function __c119(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ GlobalClusterIdentifier: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteGlobalClusterMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ GlobalCluster: S.optional(__S(2788, __c87, 4)) }).pipe(ns),
      ).annotate({ identifier: "DeleteGlobalClusterResult" });
  }
}
function __c120(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ IntegrationIdentifier: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteIntegrationMessage" });
  }
}
function __c121(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ OptionGroupName: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteOptionGroupMessage" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeleteOptionGroupResponse",
      });
  }
}
function __c122(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          TenantDBName: S.optional(S.String),
          SkipFinalSnapshot: S.optional(S.Boolean),
          FinalDBSnapshotIdentifier: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteTenantDatabaseMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ TenantDatabase: S.optional(__S(2945, __c92, 1)) }).pipe(ns),
      ).annotate({ identifier: "DeleteTenantDatabaseResult" });
  }
}
function __c123(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBProxyName: S.optional(S.String),
          TargetGroupName: S.optional(S.String),
          DBInstanceIdentifiers: S.optional(__S(576, __c18, 0)),
          DBClusterIdentifiers: S.optional(__S(576, __c18, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeregisterDBProxyTargetsRequest" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "DeregisterDBProxyTargetsResponse",
      });
  }
}
function __c124(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeAccountAttributesMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AccountQuotaName: S.optional(S.String),
          Used: S.optional(S.Number),
          Max: S.optional(S.Number),
        }),
      ).annotate({ identifier: "AccountQuota" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(3969, __c124, 1)
          .pipe(/*@__PURE__*/ T.XmlName("AccountQuota"))
          .annotate({ identifier: "AccountQuota" }),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({ AccountQuotas: S.optional(__S(3970, __c124, 2)) }).pipe(ns),
      ).annotate({ identifier: "AccountAttributesMessage" });
  }
}
function __c125(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          BlueGreenDeploymentIdentifier: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          Marker: S.optional(S.String),
          MaxRecords: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeBlueGreenDeploymentsRequest" });
    case 1:
      return S.Array(__S(1188, __c37, 4));
    case 2:
      return S.suspend(() =>
        S.Struct({
          BlueGreenDeployments: S.optional(__S(4001, __c125, 1)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeBlueGreenDeploymentsResponse" });
  }
}
function __c126(j: number): any {
  switch (j) {
    case 0:
      return S.Array(/*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.XmlName("Value")));
    case 1:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), Values: S.optional(__S(4032, __c126, 0)) }),
      ).annotate({ identifier: "Filter" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(4033, __c126, 1)
          .pipe(/*@__PURE__*/ T.XmlName("Filter"))
          .annotate({ identifier: "Filter" }),
      );
  }
}
function __c127(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          BranchName: S.optional(S.String),
          DBClusterIdentifier: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          Marker: S.optional(S.String),
          MaxRecords: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeBranchesMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(1249, __c39, 1)
          .pipe(/*@__PURE__*/ T.XmlName("Branch"))
          .annotate({ identifier: "Branch" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({ Branches: S.optional(__S(4065, __c127, 1)), Marker: S.optional(S.String) }).pipe(
          ns,
        ),
      ).annotate({ identifier: "DescribeBranchesResponse" });
  }
}
function __c128(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateIdentifier: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeCertificatesMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(4128, __c129, 0)
          .pipe(/*@__PURE__*/ T.XmlName("Certificate"))
          .annotate({ identifier: "Certificate" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          DefaultCertificateForNewLaunches: S.optional(S.String),
          Certificates: S.optional(__S(4097, __c128, 1)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "CertificateMessage" });
  }
}
function __c129(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateIdentifier: S.optional(S.String),
          CertificateType: S.optional(S.String),
          Thumbprint: S.optional(S.String),
          ValidFrom: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ValidTill: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          CertificateArn: S.optional(S.String),
          CustomerOverride: S.optional(S.Boolean),
          CustomerOverrideValidTill: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
        }),
      ).annotate({ identifier: "Certificate" });
  }
}
function __c130(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DataGroupIdentifier: S.optional(S.String),
          DBClusterAutomatedBackupsArn: S.optional(S.String),
          RestoreToTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDataGroupRestoreWindowsMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DataGroupIdentifier: S.optional(S.String),
          DBClusterAutomatedBackupsArn: S.optional(S.String),
          KmsKeyId: S.optional(S.String),
          StorageEncryptionType: S.optional(S.String),
          AdditionalEncryptionContext: S.optional(__S(1472, __c46, 0)),
          RestoreWindow: S.optional(__S(3168, __c99, 0)),
        }),
      ).annotate({ identifier: "DataGroupRestoreWindow" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(4161, __c130, 1)
          .pipe(/*@__PURE__*/ T.XmlName("DataGroupRestoreWindow"))
          .annotate({ identifier: "DataGroupRestoreWindow" }),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({
          DataGroupRestoreWindows: S.optional(__S(4162, __c130, 2)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDataGroupRestoreWindowsResponse" });
  }
}
function __c131(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DataGroupIdentifier: S.optional(S.String),
          DBClusterIdentifier: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDataGroupsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(1504, __c47, 0)
          .pipe(/*@__PURE__*/ T.XmlName("DataGroup"))
          .annotate({ identifier: "DataGroup" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          DataGroups: S.optional(__S(4193, __c131, 1)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDataGroupsResponse" });
  }
}
function __c132(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBCapacityReservationIdentifier: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxRecords: S.optional(S.Number),
          Filters: S.optional(__S(4034, __c126, 2)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBCapacityReservationsRequest" });
    case 1:
      return S.Array(__S(515, __c16, 3));
    case 2:
      return S.suspend(() =>
        S.Struct({
          DBCapacityReservations: S.optional(__S(4225, __c132, 1)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDBCapacityReservationsResponse" });
  }
}
function __c133(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DbClusterResourceId: S.optional(S.String),
          DBClusterIdentifier: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBClusterAutomatedBackupsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(3200, __c100, 0)
          .pipe(/*@__PURE__*/ T.XmlName("DBClusterAutomatedBackup"))
          .annotate({ identifier: "DBClusterAutomatedBackup" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          DBClusterAutomatedBackups: S.optional(__S(4257, __c133, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DBClusterAutomatedBackupMessage" });
  }
}
function __c134(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          BacktrackIdentifier: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBClusterBacktracksMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(448, __c14, 0)
          .pipe(/*@__PURE__*/ T.XmlName("DBClusterBacktrack"))
          .annotate({ identifier: "DBClusterBacktrack" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          DBClusterBacktracks: S.optional(__S(4289, __c134, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DBClusterBacktrackMessage" });
  }
}
function __c135(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          DBClusterEndpointIdentifier: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBClusterEndpointsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(1856, __c58, 0)
          .pipe(/*@__PURE__*/ T.XmlName("DBClusterEndpointList"))
          .annotate({ identifier: "DBClusterEndpoint" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          DBClusterEndpoints: S.optional(__S(4321, __c135, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DBClusterEndpointMessage" });
  }
}
function __c136(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterGroupIdentifier: S.optional(S.String),
          DBClusterGroupResourceId: S.optional(S.String),
          DBClusterResourceId: S.optional(S.String),
          RestoreToTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBClusterGroupAutomatedBackupMembersMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Start: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          End: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "MembershipInterval" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          DBClusterResourceId: S.optional(S.String),
          KmsKeyId: S.optional(S.String),
          StorageEncryptionType: S.optional(S.String),
          EnableIAMDatabaseAuthentication: S.optional(S.Boolean),
          EngineVersion: S.optional(S.String),
          MembershipInterval: S.optional(__S(4353, __c136, 1)),
        }),
      ).annotate({ identifier: "DBClusterGroupAutomatedBackupMember" });
    case 3:
      return S.Array(
        /*@__PURE__*/ __S(4354, __c136, 2)
          .pipe(/*@__PURE__*/ T.XmlName("DBClusterGroupAutomatedBackupMember"))
          .annotate({ identifier: "DBClusterGroupAutomatedBackupMember" }),
      );
    case 4:
      return S.suspend(() =>
        S.Struct({
          DBClusterGroupAutomatedBackupMembers: S.optional(__S(4355, __c136, 3)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDBClusterGroupAutomatedBackupMembersResponse" });
  }
}
function __c137(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterGroupIdentifier: S.optional(S.String),
          DBClusterGroupResourceId: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBClusterGroupAutomatedBackupsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(3328, __c104, 0)
          .pipe(/*@__PURE__*/ T.XmlName("DBClusterGroupAutomatedBackup"))
          .annotate({ identifier: "DBClusterGroupAutomatedBackup" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          DBClusterGroupAutomatedBackups: S.optional(__S(4385, __c137, 1)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDBClusterGroupAutomatedBackupsResponse" });
  }
}
function __c138(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterGroupIdentifier: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBClusterGroupsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(1957, __c61, 5)
          .pipe(/*@__PURE__*/ T.XmlName("DBClusterGroup"))
          .annotate({ identifier: "DBClusterGroup" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          DBClusterGroups: S.optional(__S(4417, __c138, 1)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDBClusterGroupsResponse" });
  }
}
function __c139(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterGroupIdentifier: S.optional(S.String),
          DBClusterGroupSnapshotIdentifier: S.optional(S.String),
          SnapshotType: S.optional(S.String),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBClusterGroupSnapshotsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(2050, __c64, 2)
          .pipe(/*@__PURE__*/ T.XmlName("DBClusterGroupSnapshot"))
          .annotate({ identifier: "DBClusterGroupSnapshot" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          DBClusterGroupSnapshots: S.optional(__S(4449, __c139, 1)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDBClusterGroupSnapshotsResponse" });
  }
}
function __c140(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterParameterGroupName: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBClusterParameterGroupsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(672, __c21, 0)
          .pipe(/*@__PURE__*/ T.XmlName("DBClusterParameterGroup"))
          .annotate({ identifier: "DBClusterParameterGroup" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          DBClusterParameterGroups: S.optional(__S(4481, __c140, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DBClusterParameterGroupsMessage" });
  }
}
function __c141(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterParameterGroupName: S.optional(S.String),
          Source: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBClusterParametersMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Parameters: S.optional(__S(4545, __c142, 1)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DBClusterParameterGroupDetails" });
  }
}
function __c142(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ParameterName: S.optional(S.String),
          ParameterValue: S.optional(S.String),
          Description: S.optional(S.String),
          Source: S.optional(S.String),
          ApplyType: S.optional(S.String),
          DataType: S.optional(S.String),
          AllowedValues: S.optional(S.String),
          IsModifiable: S.optional(S.Boolean),
          MinimumEngineVersion: S.optional(S.String),
          ApplyMethod: S.optional(S.String),
          SupportedEngineModes: S.optional(__S(1344, __c42, 0)),
        }),
      ).annotate({ identifier: "Parameter" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(4544, __c142, 0)
          .pipe(/*@__PURE__*/ T.XmlName("Parameter"))
          .annotate({ identifier: "Parameter" }),
      );
  }
}
function __c143(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
          IncludeShared: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBClustersMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(1710, __c53, 14)
          .pipe(/*@__PURE__*/ T.XmlName("DBCluster"))
          .annotate({ identifier: "DBCluster" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          DBClusters: S.optional(__S(4577, __c143, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DBClusterMessage" });
  }
}
function __c144(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBClusterSnapshotIdentifier: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeDBClusterSnapshotAttributesMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBClusterSnapshotAttributesResult: S.optional(__S(4674, __c146, 2)) }).pipe(ns),
      ).annotate({ identifier: "DescribeDBClusterSnapshotAttributesResult" });
  }
}
function __c145(j: number): any {
  switch (j) {
    case 0:
      return S.Array(/*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.XmlName("AttributeValue")));
  }
}
function __c146(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AttributeName: S.optional(S.String),
          AttributeValues: S.optional(__S(4640, __c145, 0)),
        }),
      ).annotate({ identifier: "DBClusterSnapshotAttribute" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(4672, __c146, 0)
          .pipe(/*@__PURE__*/ T.XmlName("DBClusterSnapshotAttribute"))
          .annotate({ identifier: "DBClusterSnapshotAttribute" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          DBClusterSnapshotIdentifier: S.optional(S.String),
          DBClusterSnapshotAttributes: S.optional(__S(4673, __c146, 1)),
        }),
      ).annotate({ identifier: "DBClusterSnapshotAttributesResult" });
  }
}
function __c147(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterSnapshotIdentifier: S.optional(S.String),
          DataGroupIdentifier: S.optional(S.String),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBClusterSnapshotDataGroupsMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DBClusterSnapshotIdentifier: S.optional(S.String),
          DBClusterIdentifier: S.optional(S.String),
          DataGroupName: S.optional(S.String),
          DataGroupIdentifier: S.optional(S.String),
          DBClusterSnapshotCreateTime: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
          KmsKeyId: S.optional(S.String),
          AdditionalEncryptionContext: S.optional(__S(1472, __c46, 0)),
          StorageEncryptionType: S.optional(S.String),
        }),
      ).annotate({ identifier: "DBClusterSnapshotDataGroup" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(4705, __c147, 1)
          .pipe(/*@__PURE__*/ T.XmlName("DBClusterSnapshotDataGroup"))
          .annotate({ identifier: "DBClusterSnapshotDataGroup" }),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({
          DBClusterSnapshotDataGroups: S.optional(__S(4706, __c147, 2)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDBClusterSnapshotDataGroupsResponse" });
  }
}
function __c148(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          DBClusterSnapshotIdentifier: S.optional(S.String),
          SnapshotType: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
          IncludeShared: S.optional(S.Boolean),
          IncludePublic: S.optional(S.Boolean),
          DbClusterResourceId: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBClusterSnapshotsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(768, __c24, 0)
          .pipe(/*@__PURE__*/ T.XmlName("DBClusterSnapshot"))
          .annotate({ identifier: "DBClusterSnapshot" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          DBClusterSnapshots: S.optional(__S(4737, __c148, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DBClusterSnapshotMessage" });
  }
}
function __c149(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Engine: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          DBParameterGroupFamily: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
          DefaultOnly: S.optional(S.Boolean),
          ListSupportedCharacterSets: S.optional(S.Boolean),
          ListSupportedTimezones: S.optional(S.Boolean),
          IncludeAll: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBEngineVersionsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(1417, __c44, 9)
          .pipe(/*@__PURE__*/ T.XmlName("DBEngineVersion"))
          .annotate({ identifier: "DBEngineVersion" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          DBEngineVersions: S.optional(__S(4769, __c149, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DBEngineVersionMessage" });
  }
}
function __c150(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DbiResourceId: S.optional(S.String),
          DBInstanceIdentifier: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
          DBInstanceAutomatedBackupsArn: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBInstanceAutomatedBackupsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(3520, __c110, 0)
          .pipe(/*@__PURE__*/ T.XmlName("DBInstanceAutomatedBackup"))
          .annotate({ identifier: "DBInstanceAutomatedBackup" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          DBInstanceAutomatedBackups: S.optional(__S(4801, __c150, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DBInstanceAutomatedBackupMessage" });
  }
}
function __c151(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBInstancesMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(2286, __c71, 14)
          .pipe(/*@__PURE__*/ T.XmlName("DBInstance"))
          .annotate({ identifier: "DBInstance" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          DBInstances: S.optional(__S(4833, __c151, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DBInstanceMessage" });
  }
}
function __c152(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          FilenameContains: S.optional(S.String),
          FileLastWritten: S.optional(S.Number),
          FileSize: S.optional(S.Number),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBLogFilesMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          LogFileName: S.optional(S.String),
          LastWritten: S.optional(S.Number),
          Size: S.optional(S.Number),
        }),
      ).annotate({ identifier: "DescribeDBLogFilesDetails" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(4865, __c152, 1)
          .pipe(/*@__PURE__*/ T.XmlName("DescribeDBLogFilesDetails"))
          .annotate({ identifier: "DescribeDBLogFilesDetails" }),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({
          DescribeDBLogFiles: S.optional(__S(4866, __c152, 2)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDBLogFilesResponse" });
  }
}
function __c153(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Engine: S.optional(S.String),
          MajorEngineVersion: S.optional(S.String),
          Marker: S.optional(S.String),
          MaxRecords: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBMajorEngineVersionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          LifecycleSupportName: S.optional(S.String),
          LifecycleSupportStartDate: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
          LifecycleSupportEndDate: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
        }),
      ).annotate({ identifier: "SupportedEngineLifecycle" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(4897, __c153, 1)
          .pipe(/*@__PURE__*/ T.XmlName("SupportedEngineLifecycle"))
          .annotate({ identifier: "SupportedEngineLifecycle" }),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({
          Engine: S.optional(S.String),
          MajorEngineVersion: S.optional(S.String),
          SupportedEngineLifecycles: S.optional(__S(4898, __c153, 2)),
        }),
      ).annotate({ identifier: "DBMajorEngineVersion" });
    case 4:
      return S.Array(
        /*@__PURE__*/ __S(4899, __c153, 3)
          .pipe(/*@__PURE__*/ T.XmlName("DBMajorEngineVersion"))
          .annotate({ identifier: "DBMajorEngineVersion" }),
      );
    case 5:
      return S.suspend(() =>
        S.Struct({
          DBMajorEngineVersions: S.optional(__S(4900, __c153, 4)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDBMajorEngineVersionsResponse" });
  }
}
function __c154(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBParameterGroupName: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBParameterGroupsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(832, __c26, 0)
          .pipe(/*@__PURE__*/ T.XmlName("DBParameterGroup"))
          .annotate({ identifier: "DBParameterGroup" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          DBParameterGroups: S.optional(__S(4929, __c154, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DBParameterGroupsMessage" });
  }
}
function __c155(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBParameterGroupName: S.optional(S.String),
          Source: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBParametersMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Parameters: S.optional(__S(4545, __c142, 1)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DBParameterGroupDetails" });
  }
}
function __c156(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBProxyName: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          Marker: S.optional(S.String),
          MaxRecords: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBProxiesRequest" });
    case 1:
      return S.Array(__S(2434, __c76, 2));
    case 2:
      return S.suspend(() =>
        S.Struct({
          DBProxies: S.optional(__S(4993, __c156, 1)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDBProxiesResponse" });
  }
}
function __c157(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBProxyName: S.optional(S.String),
          DBProxyEndpointName: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          Marker: S.optional(S.String),
          MaxRecords: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBProxyEndpointsRequest" });
    case 1:
      return S.Array(__S(2528, __c79, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          DBProxyEndpoints: S.optional(__S(5025, __c157, 1)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDBProxyEndpointsResponse" });
  }
}
function __c158(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBProxyName: S.optional(S.String),
          TargetGroupName: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          Marker: S.optional(S.String),
          MaxRecords: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBProxyTargetGroupsRequest" });
    case 1:
      return S.Array(__S(5089, __c159, 1));
    case 2:
      return S.suspend(() =>
        S.Struct({
          TargetGroups: S.optional(__S(5057, __c158, 1)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDBProxyTargetGroupsResponse" });
  }
}
function __c159(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxConnectionsPercent: S.optional(S.Number),
          MaxIdleConnectionsPercent: S.optional(S.Number),
          ConnectionBorrowTimeout: S.optional(S.Number),
          SessionPinningFilters: S.optional(__S(576, __c18, 0)),
          InitQuery: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "ConnectionPoolConfigurationInfo" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DBProxyName: S.optional(S.String),
          TargetGroupName: S.optional(S.String),
          TargetGroupArn: S.optional(S.String),
          IsDefault: S.optional(S.Boolean),
          Status: S.optional(S.String),
          ConnectionPoolConfig: S.optional(__S(5088, __c159, 0)),
          CreatedDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          UpdatedDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "DBProxyTargetGroup" });
  }
}
function __c160(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBProxyName: S.optional(S.String),
          TargetGroupName: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          Marker: S.optional(S.String),
          MaxRecords: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBProxyTargetsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Targets: S.optional(__S(5154, __c161, 2)), Marker: S.optional(S.String) }).pipe(
          ns,
        ),
      ).annotate({ identifier: "DescribeDBProxyTargetsResponse" });
  }
}
function __c161(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          State: S.optional(S.String),
          Reason: S.optional(S.String),
          Description: S.optional(S.String),
        }),
      ).annotate({ identifier: "TargetHealth" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          TargetArn: S.optional(S.String),
          Endpoint: S.optional(S.String),
          TrackedClusterId: S.optional(S.String),
          RdsResourceId: S.optional(S.String),
          Port: S.optional(S.Number),
          Type: S.optional(S.String),
          Role: S.optional(S.String),
          TargetHealth: S.optional(__S(5152, __c161, 0)),
        }),
      ).annotate({ identifier: "DBProxyTarget" });
    case 2:
      return S.Array(__S(5153, __c161, 1));
  }
}
function __c162(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          LastUpdatedAfter: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          LastUpdatedBefore: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Locale: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBRecommendationsMessage" });
    case 1:
      return S.Array(__S(5235, __c163, 19));
    case 2:
      return S.suspend(() =>
        S.Struct({
          DBRecommendations: S.optional(__S(5185, __c162, 1)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DBRecommendationsMessage" });
  }
}
function __c163(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Key: S.optional(S.String), Value: S.optional(S.String) }),
      ).annotate({ identifier: "RecommendedActionParameter" });
    case 1:
      return S.Array(__S(5216, __c163, 0));
    case 2:
      return S.suspend(() => S.Struct({ Value: S.optional(S.Number) })).annotate({
        identifier: "ScalarReferenceDetails",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({ ScalarReferenceDetails: S.optional(__S(5218, __c163, 2)) }),
      ).annotate({ identifier: "ReferenceDetails" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          ReferenceDetails: S.optional(__S(5219, __c163, 3)),
        }),
      ).annotate({ identifier: "MetricReference" });
    case 5:
      return S.Array(__S(5220, __c163, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          Dimensions: S.optional(__S(576, __c18, 0)),
          Group: S.optional(S.String),
          Limit: S.optional(S.Number),
        }),
      ).annotate({ identifier: "PerformanceInsightsMetricDimensionGroup" });
    case 7:
      return S.suspend(() =>
        S.Struct({ GroupBy: S.optional(__S(5222, __c163, 6)), Metric: S.optional(S.String) }),
      ).annotate({ identifier: "PerformanceInsightsMetricQuery" });
    case 8:
      return S.suspend(() =>
        S.Struct({ PerformanceInsightsMetricQuery: S.optional(__S(5223, __c163, 7)) }),
      ).annotate({ identifier: "MetricQuery" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          References: S.optional(__S(5221, __c163, 5)),
          StatisticsDetails: S.optional(S.String),
          MetricQuery: S.optional(__S(5224, __c163, 8)),
        }),
      ).annotate({ identifier: "Metric" });
    case 10:
      return S.Array(__S(5225, __c163, 9));
    case 11:
      return S.suspend(() =>
        S.Struct({
          StartTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          EndTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Metrics: S.optional(__S(5226, __c163, 10)),
          Analysis: S.optional(S.String),
        }),
      ).annotate({ identifier: "PerformanceIssueDetails" });
    case 12:
      return S.suspend(() =>
        S.Struct({ PerformanceIssueDetails: S.optional(__S(5227, __c163, 11)) }),
      ).annotate({ identifier: "IssueDetails" });
    case 13:
      return S.suspend(() =>
        S.Struct({ Key: S.optional(S.String), Value: S.optional(S.String) }),
      ).annotate({ identifier: "ContextAttribute" });
    case 14:
      return S.Array(__S(5229, __c163, 13));
    case 15:
      return S.suspend(() =>
        S.Struct({
          ActionId: S.optional(S.String),
          Title: S.optional(S.String),
          Description: S.optional(S.String),
          Operation: S.optional(S.String),
          Parameters: S.optional(__S(5217, __c163, 1)),
          ApplyModes: S.optional(__S(576, __c18, 0)),
          Status: S.optional(S.String),
          IssueDetails: S.optional(__S(5228, __c163, 12)),
          ContextAttributes: S.optional(__S(5230, __c163, 14)),
        }),
      ).annotate({ identifier: "RecommendedAction" });
    case 16:
      return S.Array(__S(5231, __c163, 15));
    case 17:
      return S.suspend(() =>
        S.Struct({ Text: S.optional(S.String), Url: S.optional(S.String) }),
      ).annotate({ identifier: "DocLink" });
    case 18:
      return S.Array(__S(5233, __c163, 17));
    case 19:
      return S.suspend(() =>
        S.Struct({
          RecommendationId: S.optional(S.String),
          TypeId: S.optional(S.String),
          Severity: S.optional(S.String),
          ResourceArn: S.optional(S.String),
          Status: S.optional(S.String),
          CreatedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          UpdatedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Detection: S.optional(S.String),
          Recommendation: S.optional(S.String),
          Description: S.optional(S.String),
          Reason: S.optional(S.String),
          RecommendedActions: S.optional(__S(5232, __c163, 16)),
          Category: S.optional(S.String),
          Source: S.optional(S.String),
          TypeDetection: S.optional(S.String),
          TypeRecommendation: S.optional(S.String),
          Impact: S.optional(S.String),
          AdditionalInfo: S.optional(S.String),
          Links: S.optional(__S(5234, __c163, 18)),
          IssueDetails: S.optional(__S(5228, __c163, 12)),
        }),
      ).annotate({ identifier: "DBRecommendation" });
  }
}
function __c164(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBSecurityGroupName: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBSecurityGroupsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(388, __c12, 4)
          .pipe(/*@__PURE__*/ T.XmlName("DBSecurityGroup"))
          .annotate({ identifier: "DBSecurityGroup" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          DBSecurityGroups: S.optional(__S(5249, __c164, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DBSecurityGroupMessage" });
  }
}
function __c165(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBShardGroupIdentifier: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          Marker: S.optional(S.String),
          MaxRecords: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBShardGroupsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(2624, __c82, 0)
          .pipe(/*@__PURE__*/ T.XmlName("DBShardGroup"))
          .annotate({ identifier: "DBShardGroup" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          DBShardGroups: S.optional(__S(5281, __c165, 1)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDBShardGroupsResponse" });
  }
}
function __c166(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBSnapshotIdentifier: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeDBSnapshotAttributesMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBSnapshotAttributesResult: S.optional(__S(5346, __c167, 2)) }).pipe(ns),
      ).annotate({ identifier: "DescribeDBSnapshotAttributesResult" });
  }
}
function __c167(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AttributeName: S.optional(S.String),
          AttributeValues: S.optional(__S(4640, __c145, 0)),
        }),
      ).annotate({ identifier: "DBSnapshotAttribute" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(5344, __c167, 0)
          .pipe(/*@__PURE__*/ T.XmlName("DBSnapshotAttribute"))
          .annotate({ identifier: "DBSnapshotAttribute" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          DBSnapshotIdentifier: S.optional(S.String),
          DBSnapshotAttributes: S.optional(__S(5345, __c167, 1)),
        }),
      ).annotate({ identifier: "DBSnapshotAttributesResult" });
  }
}
function __c168(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          DBSnapshotIdentifier: S.optional(S.String),
          SnapshotType: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
          IncludeShared: S.optional(S.Boolean),
          IncludePublic: S.optional(S.Boolean),
          DbiResourceId: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBSnapshotsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(992, __c31, 0)
          .pipe(/*@__PURE__*/ T.XmlName("DBSnapshot"))
          .annotate({ identifier: "DBSnapshot" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          DBSnapshots: S.optional(__S(5377, __c168, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DBSnapshotMessage" });
  }
}
function __c169(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          DBSnapshotIdentifier: S.optional(S.String),
          SnapshotType: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
          DbiResourceId: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBSnapshotTenantDatabasesMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DBSnapshotIdentifier: S.optional(S.String),
          DBInstanceIdentifier: S.optional(S.String),
          DbiResourceId: S.optional(S.String),
          EngineName: S.optional(S.String),
          SnapshotType: S.optional(S.String),
          TenantDatabaseCreateTime: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ),
          TenantDBName: S.optional(S.String),
          MasterUsername: S.optional(S.String),
          TenantDatabaseResourceId: S.optional(S.String),
          CharacterSetName: S.optional(S.String),
          DBSnapshotTenantDatabaseARN: S.optional(S.String),
          NcharCharacterSetName: S.optional(S.String),
          TagList: S.optional(__S(257, __c8, 1)),
        }),
      ).annotate({ identifier: "DBSnapshotTenantDatabase" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(5409, __c169, 1)
          .pipe(/*@__PURE__*/ T.XmlName("DBSnapshotTenantDatabase"))
          .annotate({ identifier: "DBSnapshotTenantDatabase" }),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          DBSnapshotTenantDatabases: S.optional(__S(5410, __c169, 2)),
        }).pipe(ns),
      ).annotate({ identifier: "DBSnapshotTenantDatabasesMessage" });
  }
}
function __c170(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBSubnetGroupName: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeDBSubnetGroupsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(2211, __c69, 3)
          .pipe(/*@__PURE__*/ T.XmlName("DBSubnetGroup"))
          .annotate({ identifier: "DBSubnetGroup" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          DBSubnetGroups: S.optional(__S(5441, __c170, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DBSubnetGroupMessage" });
  }
}
function __c171(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBParameterGroupFamily: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeEngineDefaultClusterParametersMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ EngineDefaults: S.optional(__S(5504, __c172, 0)) }).pipe(ns),
      ).annotate({ identifier: "DescribeEngineDefaultClusterParametersResult" });
  }
}
function __c172(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBParameterGroupFamily: S.optional(S.String),
          Marker: S.optional(S.String),
          Parameters: S.optional(__S(4545, __c142, 1)),
        }),
      ).annotate({ identifier: "EngineDefaults" });
  }
}
function __c173(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBParameterGroupFamily: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeEngineDefaultParametersMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ EngineDefaults: S.optional(__S(5504, __c172, 0)) }).pipe(ns),
      ).annotate({ identifier: "DescribeEngineDefaultParametersResult" });
  }
}
function __c174(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SourceType: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeEventCategoriesMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SourceType: S.optional(S.String),
          EventCategories: S.optional(__S(160, __c5, 0)),
        }),
      ).annotate({ identifier: "EventCategoriesMap" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(5569, __c174, 1)
          .pipe(/*@__PURE__*/ T.XmlName("EventCategoriesMap"))
          .annotate({ identifier: "EventCategoriesMap" }),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({ EventCategoriesMapList: S.optional(__S(5570, __c174, 2)) }).pipe(ns),
      ).annotate({ identifier: "EventCategoriesMessage" });
  }
}
function __c175(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SourceIdentifier: S.optional(S.String),
          SourceType: S.optional(S.String),
          StartTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          EndTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Duration: S.optional(S.Number),
          EventCategories: S.optional(__S(160, __c5, 0)),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeEventsMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SourceIdentifier: S.optional(S.String),
          SourceType: S.optional(S.String),
          Message: S.optional(S.String),
          EventCategories: S.optional(__S(160, __c5, 0)),
          Date: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          SourceArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "Event" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(5601, __c175, 1)
          .pipe(/*@__PURE__*/ T.XmlName("Event"))
          .annotate({ identifier: "Event" }),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({ Marker: S.optional(S.String), Events: S.optional(__S(5602, __c175, 2)) }).pipe(
          ns,
        ),
      ).annotate({ identifier: "EventsMessage" });
  }
}
function __c176(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SubscriptionName: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeEventSubscriptionsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(193, __c6, 1)
          .pipe(/*@__PURE__*/ T.XmlName("EventSubscription"))
          .annotate({ identifier: "EventSubscription" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          EventSubscriptionsList: S.optional(__S(5633, __c176, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "EventSubscriptionsMessage" });
  }
}
function __c177(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ExportTaskIdentifier: S.optional(S.String),
          SourceArn: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          Marker: S.optional(S.String),
          MaxRecords: S.optional(S.Number),
          SourceType: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeExportTasksMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(608, __c19, 0)
          .pipe(/*@__PURE__*/ T.XmlName("ExportTask"))
          .annotate({ identifier: "ExportTask" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          ExportTasks: S.optional(__S(5665, __c177, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "ExportTasksMessage" });
  }
}
function __c178(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalClusterIdentifier: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeGlobalClustersMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(2788, __c87, 4)
          .pipe(/*@__PURE__*/ T.XmlName("GlobalClusterMember"))
          .annotate({ identifier: "GlobalCluster" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          GlobalClusters: S.optional(__S(5697, __c178, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "GlobalClustersMessage" });
  }
}
function __c179(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          IntegrationIdentifier: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeIntegrationsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(2851, __c89, 3)
          .pipe(/*@__PURE__*/ T.XmlName("Integration"))
          .annotate({ identifier: "Integration" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          Integrations: S.optional(__S(5729, __c179, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeIntegrationsResponse" });
  }
}
function __c180(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          EngineName: S.optional(S.String),
          MajorEngineVersion: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeOptionGroupOptionsMessage" });
    case 1:
      return S.Array(/*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.XmlName("OptionName")));
    case 2:
      return S.Array(/*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.XmlName("OptionConflictName")));
    case 3:
      return S.suspend(() =>
        S.Struct({
          AllowedValue: S.optional(S.String),
          MinimumEngineVersion: S.optional(S.String),
        }),
      ).annotate({ identifier: "MinimumEngineVersionPerAllowedValue" });
    case 4:
      return S.Array(
        /*@__PURE__*/ __S(5763, __c180, 3)
          .pipe(/*@__PURE__*/ T.XmlName("MinimumEngineVersionPerAllowedValue"))
          .annotate({ identifier: "MinimumEngineVersionPerAllowedValue" }),
      );
    case 5:
      return S.suspend(() =>
        S.Struct({
          SettingName: S.optional(S.String),
          SettingDescription: S.optional(S.String),
          DefaultValue: S.optional(S.String),
          ApplyType: S.optional(S.String),
          AllowedValues: S.optional(S.String),
          IsModifiable: S.optional(S.Boolean),
          IsRequired: S.optional(S.Boolean),
          MinimumEngineVersionPerAllowedValue: S.optional(__S(5764, __c180, 4)),
        }),
      ).annotate({ identifier: "OptionGroupOptionSetting" });
    case 6:
      return S.Array(
        /*@__PURE__*/ __S(5765, __c180, 5)
          .pipe(/*@__PURE__*/ T.XmlName("OptionGroupOptionSetting"))
          .annotate({ identifier: "OptionGroupOptionSetting" }),
      );
    case 7:
      return S.suspend(() =>
        S.Struct({ Version: S.optional(S.String), IsDefault: S.optional(S.Boolean) }),
      ).annotate({ identifier: "OptionVersion" });
    case 8:
      return S.Array(
        /*@__PURE__*/ __S(5767, __c180, 7)
          .pipe(/*@__PURE__*/ T.XmlName("OptionVersion"))
          .annotate({ identifier: "OptionVersion" }),
      );
    case 9:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          Description: S.optional(S.String),
          EngineName: S.optional(S.String),
          MajorEngineVersion: S.optional(S.String),
          MinimumRequiredMinorEngineVersion: S.optional(S.String),
          PortRequired: S.optional(S.Boolean),
          DefaultPort: S.optional(S.Number),
          OptionsDependedOn: S.optional(__S(5761, __c180, 1)),
          OptionsConflictsWith: S.optional(__S(5762, __c180, 2)),
          Persistent: S.optional(S.Boolean),
          Permanent: S.optional(S.Boolean),
          RequiresAutoMinorEngineVersionUpgrade: S.optional(S.Boolean),
          VpcOnly: S.optional(S.Boolean),
          SupportsOptionVersionDowngrade: S.optional(S.Boolean),
          OptionGroupOptionSettings: S.optional(__S(5766, __c180, 6)),
          OptionGroupOptionVersions: S.optional(__S(5768, __c180, 8)),
          CopyableCrossAccount: S.optional(S.Boolean),
          CopyableCrossRegion: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "OptionGroupOption" });
    case 10:
      return S.Array(
        /*@__PURE__*/ __S(5769, __c180, 9)
          .pipe(/*@__PURE__*/ T.XmlName("OptionGroupOption"))
          .annotate({ identifier: "OptionGroupOption" }),
      );
    case 11:
      return S.suspend(() =>
        S.Struct({
          OptionGroupOptions: S.optional(__S(5770, __c180, 10)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "OptionGroupOptionsMessage" });
  }
}
function __c181(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OptionGroupName: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          Marker: S.optional(S.String),
          MaxRecords: S.optional(S.Number),
          EngineName: S.optional(S.String),
          MajorEngineVersion: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeOptionGroupsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(1124, __c35, 4)
          .pipe(/*@__PURE__*/ T.XmlName("OptionGroup"))
          .annotate({ identifier: "OptionGroup" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          OptionGroupsList: S.optional(__S(5793, __c181, 1)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "OptionGroups" });
  }
}
function __c182(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Engine: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          DBInstanceClass: S.optional(S.String),
          LicenseModel: S.optional(S.String),
          AvailabilityZoneGroup: S.optional(S.String),
          Vpc: S.optional(S.Boolean),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeOrderableDBInstanceOptionsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(2176, __c68, 0)
          .pipe(/*@__PURE__*/ T.XmlName("AvailabilityZone"))
          .annotate({ identifier: "AvailabilityZone" }),
      );
    case 2:
      return S.Array(S.String);
    case 3:
      return S.suspend(() =>
        S.Struct({
          SupportsStorageAutoscaling: S.optional(S.Boolean),
          SupportsStorageThroughput: S.optional(S.Boolean),
          SupportsIops: S.optional(S.Boolean),
          StorageType: S.optional(S.String),
          MinStorageSize: S.optional(S.Number),
          MaxStorageSize: S.optional(S.Number),
          MinIops: S.optional(S.Number),
          MaxIops: S.optional(S.Number),
          MinIopsPerGib: S.optional(S.Number),
          MaxIopsPerGib: S.optional(S.Number),
          MinStorageThroughput: S.optional(S.Number),
          MaxStorageThroughput: S.optional(S.Number),
        }),
      ).annotate({ identifier: "AvailableAdditionalStorageVolumesOption" });
    case 4:
      return S.Array(
        /*@__PURE__*/ __S(5827, __c182, 3)
          .pipe(/*@__PURE__*/ T.XmlName("AvailableAdditionalStorageVolumesOption"))
          .annotate({ identifier: "AvailableAdditionalStorageVolumesOption" }),
      );
    case 5:
      return S.suspend(() =>
        S.Struct({
          Engine: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          DBInstanceClass: S.optional(S.String),
          LicenseModel: S.optional(S.String),
          AvailabilityZoneGroup: S.optional(S.String),
          AvailabilityZones: S.optional(__S(5825, __c182, 1)),
          MultiAZCapable: S.optional(S.Boolean),
          ReadReplicaCapable: S.optional(S.Boolean),
          Vpc: S.optional(S.Boolean),
          SupportsStorageEncryption: S.optional(S.Boolean),
          StorageType: S.optional(S.String),
          SupportsIops: S.optional(S.Boolean),
          SupportsStorageThroughput: S.optional(S.Boolean),
          SupportsEnhancedMonitoring: S.optional(S.Boolean),
          SupportsIAMDatabaseAuthentication: S.optional(S.Boolean),
          SupportsPerformanceInsights: S.optional(S.Boolean),
          MinStorageSize: S.optional(S.Number),
          MaxStorageSize: S.optional(S.Number),
          MinIopsPerDbInstance: S.optional(S.Number),
          MaxIopsPerDbInstance: S.optional(S.Number),
          MinIopsPerGib: S.optional(S.Number),
          MaxIopsPerGib: S.optional(S.Number),
          MinStorageThroughputPerDbInstance: S.optional(S.Number),
          MaxStorageThroughputPerDbInstance: S.optional(S.Number),
          MinStorageThroughputPerIops: S.optional(S.Number),
          MaxStorageThroughputPerIops: S.optional(S.Number),
          AvailableProcessorFeatures: S.optional(__S(5857, __c183, 1)),
          SupportedEngineModes: S.optional(__S(1344, __c42, 0)),
          SupportsStorageAutoscaling: S.optional(S.Boolean),
          SupportsKerberosAuthentication: S.optional(S.Boolean),
          OutpostCapable: S.optional(S.Boolean),
          SupportedActivityStreamModes: S.optional(__S(5826, __c182, 2)),
          SupportsGlobalDatabases: S.optional(S.Boolean),
          SupportedNetworkTypes: S.optional(__S(576, __c18, 0)),
          SupportsClusters: S.optional(S.Boolean),
          SupportsDedicatedLogVolume: S.optional(S.Boolean),
          SupportsAdditionalStorageVolumes: S.optional(S.Boolean),
          SupportsHttpEndpoint: S.optional(S.Boolean),
          AvailableAdditionalStorageVolumesOptions: S.optional(__S(5828, __c182, 4)),
          SupportsDBClusterGroup: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "OrderableDBInstanceOption" });
    case 6:
      return S.Array(
        /*@__PURE__*/ __S(5829, __c182, 5)
          .pipe(/*@__PURE__*/ T.XmlName("OrderableDBInstanceOption"))
          .annotate({ identifier: "OrderableDBInstanceOption" }),
      );
    case 7:
      return S.suspend(() =>
        S.Struct({
          OrderableDBInstanceOptions: S.optional(__S(5830, __c182, 6)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "OrderableDBInstanceOptionsMessage" });
  }
}
function __c183(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          DefaultValue: S.optional(S.String),
          AllowedValues: S.optional(S.String),
        }),
      ).annotate({ identifier: "AvailableProcessorFeature" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(5856, __c183, 0)
          .pipe(/*@__PURE__*/ T.XmlName("AvailableProcessorFeature"))
          .annotate({ identifier: "AvailableProcessorFeature" }),
      );
  }
}
function __c184(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceIdentifier: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          Marker: S.optional(S.String),
          MaxRecords: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribePendingMaintenanceActionsMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(322, __c10, 2)
          .pipe(/*@__PURE__*/ T.XmlName("ResourcePendingMaintenanceActions"))
          .annotate({ identifier: "ResourcePendingMaintenanceActions" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          PendingMaintenanceActions: S.optional(__S(5889, __c184, 1)),
          Marker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "PendingMaintenanceActionsMessage" });
  }
}
function __c185(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ReservedDBInstanceId: S.optional(S.String),
          ReservedDBInstancesOfferingId: S.optional(S.String),
          DBInstanceClass: S.optional(S.String),
          Duration: S.optional(S.String),
          ProductDescription: S.optional(S.String),
          OfferingType: S.optional(S.String),
          MultiAZ: S.optional(S.Boolean),
          LeaseId: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeReservedDBInstancesMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(5984, __c187, 0)
          .pipe(/*@__PURE__*/ T.XmlName("ReservedDBInstance"))
          .annotate({ identifier: "ReservedDBInstance" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          ReservedDBInstances: S.optional(__S(5921, __c185, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "ReservedDBInstanceMessage" });
  }
}
function __c186(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RecurringChargeAmount: S.optional(S.Number),
          RecurringChargeFrequency: S.optional(S.String),
        }),
      ).annotate({ identifier: "RecurringCharge" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(5952, __c186, 0)
          .pipe(/*@__PURE__*/ T.XmlName("RecurringCharge"))
          .annotate({ identifier: "RecurringCharge" }),
      );
  }
}
function __c187(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ReservedDBInstanceId: S.optional(S.String),
          ReservedDBInstancesOfferingId: S.optional(S.String),
          DBInstanceClass: S.optional(S.String),
          StartTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Duration: S.optional(S.Number),
          FixedPrice: S.optional(S.Number),
          UsagePrice: S.optional(S.Number),
          CurrencyCode: S.optional(S.String),
          DBInstanceCount: S.optional(S.Number),
          ProductDescription: S.optional(S.String),
          OfferingType: S.optional(S.String),
          MultiAZ: S.optional(S.Boolean),
          State: S.optional(S.String),
          RecurringCharges: S.optional(__S(5953, __c186, 1)),
          ReservedDBInstanceArn: S.optional(S.String),
          LeaseId: S.optional(S.String),
        }),
      ).annotate({ identifier: "ReservedDBInstance" });
  }
}
function __c188(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ReservedDBInstancesOfferingId: S.optional(S.String),
          DBInstanceClass: S.optional(S.String),
          Duration: S.optional(S.String),
          ProductDescription: S.optional(S.String),
          OfferingType: S.optional(S.String),
          MultiAZ: S.optional(S.Boolean),
          Filters: S.optional(__S(4034, __c126, 2)),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeReservedDBInstancesOfferingsMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ReservedDBInstancesOfferingId: S.optional(S.String),
          DBInstanceClass: S.optional(S.String),
          Duration: S.optional(S.Number),
          FixedPrice: S.optional(S.Number),
          UsagePrice: S.optional(S.Number),
          CurrencyCode: S.optional(S.String),
          ProductDescription: S.optional(S.String),
          OfferingType: S.optional(S.String),
          MultiAZ: S.optional(S.Boolean),
          RecurringCharges: S.optional(__S(5953, __c186, 1)),
        }),
      ).annotate({ identifier: "ReservedDBInstancesOffering" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(6017, __c188, 1)
          .pipe(/*@__PURE__*/ T.XmlName("ReservedDBInstancesOffering"))
          .annotate({ identifier: "ReservedDBInstancesOffering" }),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          ReservedDBInstancesOfferings: S.optional(__S(6018, __c188, 2)),
        }).pipe(ns),
      ).annotate({ identifier: "ReservedDBInstancesOfferingMessage" });
  }
}
function __c189(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ServerlessV2PlatformVersion: S.optional(S.String),
          Engine: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          DefaultOnly: S.optional(S.Boolean),
          IncludeAll: S.optional(S.Boolean),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeServerlessV2PlatformVersionsMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ServerlessV2PlatformVersion: S.optional(S.String),
          ServerlessV2PlatformVersionDescription: S.optional(S.String),
          Engine: S.optional(S.String),
          ServerlessV2FeaturesSupport: S.optional(__S(1376, __c43, 0)),
          Status: S.optional(S.String),
          IsDefault: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "ServerlessV2PlatformVersionInfo" });
    case 2:
      return S.Array(__S(6049, __c189, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          ServerlessV2PlatformVersions: S.optional(__S(6050, __c189, 2)),
        }).pipe(ns),
      ).annotate({ identifier: "ServerlessV2PlatformVersionsMessage" });
  }
}
function __c190(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          RegionName: S.optional(S.String),
          MaxRecords: S.optional(S.Number),
          Marker: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeSourceRegionsMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          RegionName: S.optional(S.String),
          Endpoint: S.optional(S.String),
          Status: S.optional(S.String),
          SupportsDBInstanceAutomatedBackupsReplication: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "SourceRegion" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(6081, __c190, 1)
          .pipe(/*@__PURE__*/ T.XmlName("SourceRegion"))
          .annotate({ identifier: "SourceRegion" }),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          SourceRegions: S.optional(__S(6082, __c190, 2)),
        }).pipe(ns),
      ).annotate({ identifier: "SourceRegionMessage" });
  }
}
function __c191(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          TenantDBName: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
          Marker: S.optional(S.String),
          MaxRecords: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeTenantDatabasesMessage" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(2945, __c92, 1)
          .pipe(/*@__PURE__*/ T.XmlName("TenantDatabase"))
          .annotate({ identifier: "TenantDatabase" }),
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          Marker: S.optional(S.String),
          TenantDatabases: S.optional(__S(6113, __c191, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "TenantDatabasesMessage" });
  }
}
function __c192(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBInstanceIdentifier: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeValidDBInstanceModificationsMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          From: S.optional(S.Number),
          To: S.optional(S.Number),
          Step: S.optional(S.Number),
        }),
      ).annotate({ identifier: "Range" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(6145, __c192, 1)
          .pipe(/*@__PURE__*/ T.XmlName("Range"))
          .annotate({ identifier: "Range" }),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({ From: S.optional(S.Number), To: S.optional(S.Number) }),
      ).annotate({ identifier: "DoubleRange" });
    case 4:
      return S.Array(
        /*@__PURE__*/ __S(6147, __c192, 3)
          .pipe(/*@__PURE__*/ T.XmlName("DoubleRange"))
          .annotate({ identifier: "DoubleRange" }),
      );
    case 5:
      return S.suspend(() =>
        S.Struct({
          StorageType: S.optional(S.String),
          StorageSize: S.optional(__S(6146, __c192, 2)),
          ProvisionedIops: S.optional(__S(6146, __c192, 2)),
          IopsToStorageRatio: S.optional(__S(6148, __c192, 4)),
          ProvisionedStorageThroughput: S.optional(__S(6146, __c192, 2)),
          StorageThroughputToIopsRatio: S.optional(__S(6148, __c192, 4)),
          SupportsStorageAutoscaling: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "ValidStorageOptions" });
    case 6:
      return S.Array(
        /*@__PURE__*/ __S(6149, __c192, 5)
          .pipe(/*@__PURE__*/ T.XmlName("ValidStorageOptions"))
          .annotate({ identifier: "ValidStorageOptions" }),
      );
    case 7:
      return S.suspend(() =>
        S.Struct({ VolumeName: S.optional(S.String), Storage: S.optional(__S(6150, __c192, 6)) }),
      ).annotate({ identifier: "ValidVolumeOptions" });
    case 8:
      return S.Array(__S(6151, __c192, 7));
    case 9:
      return S.suspend(() =>
        S.Struct({
          SupportsAdditionalStorageVolumes: S.optional(S.Boolean),
          Volumes: S.optional(__S(6152, __c192, 8)),
        }),
      ).annotate({ identifier: "ValidAdditionalStorageOptions" });
    case 10:
      return S.suspend(() =>
        S.Struct({
          Storage: S.optional(__S(6150, __c192, 6)),
          ValidProcessorFeatures: S.optional(__S(5857, __c183, 1)),
          SupportsDedicatedLogVolume: S.optional(S.Boolean),
          AdditionalStorage: S.optional(__S(6153, __c192, 9)),
        }),
      ).annotate({ identifier: "ValidDBInstanceModificationsMessage" });
    case 11:
      return S.suspend(() =>
        S.Struct({ ValidDBInstanceModificationsMessage: S.optional(__S(6154, __c192, 10)) }).pipe(
          ns,
        ),
      ).annotate({ identifier: "DescribeValidDBInstanceModificationsResult" });
  }
}
function __c193(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisableHttpEndpointRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.optional(S.String),
          HttpEndpointEnabled: S.optional(S.Boolean),
        }).pipe(ns),
      ).annotate({ identifier: "DisableHttpEndpointResponse" });
  }
}
function __c194(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          LogFileName: S.optional(S.String),
          Marker: S.optional(S.String),
          NumberOfLines: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DownloadDBLogFilePortionMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          LogFileData: S.optional(SensitiveString),
          Marker: S.optional(S.String),
          AdditionalDataPending: S.optional(S.Boolean),
        }).pipe(ns),
      ).annotate({ identifier: "DownloadDBLogFilePortionDetails" });
  }
}
function __c195(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "EnableHttpEndpointRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.optional(S.String),
          HttpEndpointEnabled: S.optional(S.Boolean),
        }).pipe(ns),
      ).annotate({ identifier: "EnableHttpEndpointResponse" });
  }
}
function __c196(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          TargetDBInstanceIdentifier: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "FailoverDBClusterMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBCluster: S.optional(__S(1710, __c53, 14)) }).pipe(ns),
      ).annotate({ identifier: "FailoverDBClusterResult" });
  }
}
function __c197(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalClusterIdentifier: S.optional(S.String),
          TargetDbClusterIdentifier: S.optional(S.String),
          AllowDataLoss: S.optional(S.Boolean),
          Switchover: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "FailoverGlobalClusterMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ GlobalCluster: S.optional(__S(2788, __c87, 4)) }).pipe(ns),
      ).annotate({ identifier: "FailoverGlobalClusterResult" });
  }
}
function __c198(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceName: S.optional(S.String),
          Filters: S.optional(__S(4034, __c126, 2)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListTagsForResourceMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ TagList: S.optional(__S(257, __c8, 1)) }).pipe(ns),
      ).annotate({ identifier: "TagListMessage" });
  }
}
function __c199(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.optional(S.String),
          AuditPolicyState: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyActivityStreamRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          KmsKeyId: S.optional(S.String),
          KinesisStreamName: S.optional(S.String),
          Status: S.optional(S.String),
          Mode: S.optional(S.String),
          EngineNativeAuditFieldsIncluded: S.optional(S.Boolean),
          PolicyStatus: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ModifyActivityStreamResponse" });
  }
}
function __c200(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CertificateIdentifier: S.optional(S.String),
          RemoveCustomerOverride: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyCertificatesMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Certificate: S.optional(__S(4128, __c129, 0)) }).pipe(ns),
      ).annotate({ identifier: "ModifyCertificatesResult" });
  }
}
function __c201(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          Capacity: S.optional(S.Number),
          SecondsBeforeTimeout: S.optional(S.Number),
          TimeoutAction: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyCurrentDBClusterCapacityMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          PendingCapacity: S.optional(S.Number),
          CurrentCapacity: S.optional(S.Number),
          SecondsBeforeTimeout: S.optional(S.Number),
          TimeoutAction: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DBClusterCapacityInfo" });
  }
}
function __c202(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Engine: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          Description: S.optional(S.String),
          Status: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyCustomDBEngineVersionMessage" });
  }
}
function __c203(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DataGroupIdentifier: S.optional(S.String),
          EnableEndpoint: S.optional(S.Boolean),
          DataGroupEndpointName: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyDataGroupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DataGroup: S.optional(__S(1504, __c47, 0)) }).pipe(ns),
      ).annotate({ identifier: "ModifyDataGroupResult" });
  }
}
function __c204(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBCapacityReservationIdentifier: S.optional(S.String),
          CapacityPerAvailabilityZone: S.optional(S.Number),
          EndDateType: S.optional(S.String),
          EndDate: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyDBCapacityReservationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBCapacityReservation: S.optional(__S(515, __c16, 3)) }).pipe(ns),
      ).annotate({ identifier: "ModifyDBCapacityReservationResponse" });
  }
}
function __c205(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          NewDBClusterIdentifier: S.optional(S.String),
          ApplyImmediately: S.optional(S.Boolean),
          BackupRetentionPeriod: S.optional(S.Number),
          DBClusterParameterGroupName: S.optional(S.String),
          VpcSecurityGroupIds: S.optional(__S(1600, __c50, 0)),
          Port: S.optional(S.Number),
          MasterUserPassword: S.optional(SensitiveString),
          OptionGroupName: S.optional(S.String),
          PreferredBackupWindow: S.optional(S.String),
          PreferredMaintenanceWindow: S.optional(S.String),
          EnableIAMDatabaseAuthentication: S.optional(S.Boolean),
          BacktrackWindow: S.optional(S.Number),
          CloudwatchLogsExportConfiguration: S.optional(__S(6592, __c206, 0)),
          EngineVersion: S.optional(S.String),
          AllowMajorVersionUpgrade: S.optional(S.Boolean),
          DBInstanceParameterGroupName: S.optional(S.String),
          Domain: S.optional(S.String),
          DomainIAMRoleName: S.optional(S.String),
          ScalingConfiguration: S.optional(__S(1760, __c55, 0)),
          DeletionProtection: S.optional(S.Boolean),
          EnableHttpEndpoint: S.optional(S.Boolean),
          CopyTagsToSnapshot: S.optional(S.Boolean),
          EnableGlobalWriteForwarding: S.optional(S.Boolean),
          DBClusterInstanceClass: S.optional(S.String),
          AllocatedStorage: S.optional(S.Number),
          StorageType: S.optional(S.String),
          Iops: S.optional(S.Number),
          AutoMinorVersionUpgrade: S.optional(S.Boolean),
          NetworkType: S.optional(S.String),
          ServerlessV2ScalingConfiguration: S.optional(__S(1728, __c54, 0)),
          MonitoringInterval: S.optional(S.Number),
          MonitoringRoleArn: S.optional(S.String),
          DatabaseInsightsMode: S.optional(S.String),
          EnablePerformanceInsights: S.optional(S.Boolean),
          PerformanceInsightsKMSKeyId: S.optional(S.String),
          PerformanceInsightsRetentionPeriod: S.optional(S.Number),
          ManageMasterUserPassword: S.optional(S.Boolean),
          RotateMasterUserPassword: S.optional(S.Boolean),
          EnableLocalWriteForwarding: S.optional(S.Boolean),
          MasterUserSecretKmsKeyId: S.optional(S.String),
          EngineMode: S.optional(S.String),
          AllowEngineModeChange: S.optional(S.Boolean),
          AwsBackupRecoveryPointArn: S.optional(S.String),
          EnableLimitlessDatabase: S.optional(S.Boolean),
          CACertificateIdentifier: S.optional(S.String),
          MasterUserAuthenticationType: S.optional(S.String),
          EngineLifecycleSupport: S.optional(S.String),
          EnableInternetAccessGateway: S.optional(S.Boolean),
          EnableVPCNetworking: S.optional(S.Boolean),
          DBSubnetGroupName: S.optional(S.String),
          DBClusterGroupUpgradeWave: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyDBClusterMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBCluster: S.optional(__S(1710, __c53, 14)) }).pipe(ns),
      ).annotate({ identifier: "ModifyDBClusterResult" });
  }
}
function __c206(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          EnableLogTypes: S.optional(__S(1312, __c41, 0)),
          DisableLogTypes: S.optional(__S(1312, __c41, 0)),
        }),
      ).annotate({ identifier: "CloudwatchLogsExportConfiguration" });
  }
}
function __c207(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterEndpointIdentifier: S.optional(S.String),
          EndpointType: S.optional(S.String),
          StaticMembers: S.optional(__S(576, __c18, 0)),
          ExcludedMembers: S.optional(__S(576, __c18, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyDBClusterEndpointMessage" });
  }
}
function __c208(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterGroupIdentifier: S.String,
          PreferredMaintenanceWindow: S.optional(S.String),
          PreferredBackupWindow: S.optional(S.String),
          BackupRetentionPeriod: S.optional(S.Number),
          CopyTagsToSnapshot: S.optional(S.Boolean),
          DeletionProtection: S.optional(S.Boolean),
          EnableRouting: S.optional(S.Boolean),
          RoutingEndpointConfiguration: S.optional(__S(1984, __c62, 0)),
          EngineVersion: S.optional(S.String),
          ApplyImmediately: S.optional(S.Boolean),
          AdminUsername: S.optional(S.String),
          AdminUserPassword: S.optional(SensitiveString),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyDBClusterGroupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBClusterGroup: S.optional(__S(1957, __c61, 5)) }).pipe(ns),
      ).annotate({ identifier: "ModifyDBClusterGroupResult" });
  }
}
function __c209(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterParameterGroupName: S.optional(S.String),
          Parameters: S.optional(__S(4545, __c142, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyDBClusterParameterGroupMessage" });
  }
}
function __c210(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBClusterParameterGroupName: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "DBClusterParameterGroupNameMessage" });
  }
}
function __c211(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterSnapshotIdentifier: S.optional(S.String),
          AttributeName: S.optional(S.String),
          ValuesToAdd: S.optional(__S(4640, __c145, 0)),
          ValuesToRemove: S.optional(__S(4640, __c145, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyDBClusterSnapshotAttributeMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBClusterSnapshotAttributesResult: S.optional(__S(4674, __c146, 2)) }).pipe(ns),
      ).annotate({ identifier: "ModifyDBClusterSnapshotAttributeResult" });
  }
}
function __c212(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          VolumeName: S.optional(S.String),
          AllocatedStorage: S.optional(S.Number),
          IOPS: S.optional(S.Number),
          MaxAllocatedStorage: S.optional(S.Number),
          StorageThroughput: S.optional(S.Number),
          StorageType: S.optional(S.String),
          SetForDelete: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "ModifyAdditionalStorageVolume" });
    case 1:
      return S.Array(__S(6784, __c212, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          AllocatedStorage: S.optional(S.Number),
          DBInstanceClass: S.optional(S.String),
          DBSubnetGroupName: S.optional(S.String),
          DBSecurityGroups: S.optional(__S(2304, __c72, 0)),
          VpcSecurityGroupIds: S.optional(__S(1600, __c50, 0)),
          ApplyImmediately: S.optional(S.Boolean),
          MasterUserPassword: S.optional(SensitiveString),
          DBParameterGroupName: S.optional(S.String),
          BackupRetentionPeriod: S.optional(S.Number),
          PreferredBackupWindow: S.optional(S.String),
          PreferredMaintenanceWindow: S.optional(S.String),
          MultiAZ: S.optional(S.Boolean),
          EngineVersion: S.optional(S.String),
          AllowMajorVersionUpgrade: S.optional(S.Boolean),
          AutoMinorVersionUpgrade: S.optional(S.Boolean),
          LicenseModel: S.optional(S.String),
          Iops: S.optional(S.Number),
          StorageThroughput: S.optional(S.Number),
          OptionGroupName: S.optional(S.String),
          NewDBInstanceIdentifier: S.optional(S.String),
          StorageType: S.optional(S.String),
          TdeCredentialArn: S.optional(S.String),
          TdeCredentialPassword: S.optional(SensitiveString),
          CACertificateIdentifier: S.optional(S.String),
          Domain: S.optional(S.String),
          DomainFqdn: S.optional(S.String),
          DomainOu: S.optional(S.String),
          DomainAuthSecretArn: S.optional(S.String),
          DomainDnsIps: S.optional(__S(576, __c18, 0)),
          DisableDomain: S.optional(S.Boolean),
          CopyTagsToSnapshot: S.optional(S.Boolean),
          MonitoringInterval: S.optional(S.Number),
          DBPortNumber: S.optional(S.Number),
          PubliclyAccessible: S.optional(S.Boolean),
          MonitoringRoleArn: S.optional(S.String),
          DomainIAMRoleName: S.optional(S.String),
          PromotionTier: S.optional(S.Number),
          EnableIAMDatabaseAuthentication: S.optional(S.Boolean),
          DatabaseInsightsMode: S.optional(S.String),
          EnablePerformanceInsights: S.optional(S.Boolean),
          PerformanceInsightsKMSKeyId: S.optional(S.String),
          PerformanceInsightsRetentionPeriod: S.optional(S.Number),
          CloudwatchLogsExportConfiguration: S.optional(__S(6592, __c206, 0)),
          ProcessorFeatures: S.optional(__S(961, __c30, 1)),
          UseDefaultProcessorFeatures: S.optional(S.Boolean),
          DeletionProtection: S.optional(S.Boolean),
          MaxAllocatedStorage: S.optional(S.Number),
          CertificateRotationRestart: S.optional(S.Boolean),
          ReplicaMode: S.optional(S.String),
          AutomationMode: S.optional(S.String),
          ResumeFullAutomationModeMinutes: S.optional(S.Number),
          EnableCustomerOwnedIp: S.optional(S.Boolean),
          NetworkType: S.optional(S.String),
          AwsBackupRecoveryPointArn: S.optional(S.String),
          ManageMasterUserPassword: S.optional(S.Boolean),
          RotateMasterUserPassword: S.optional(S.Boolean),
          MasterUserSecretKmsKeyId: S.optional(S.String),
          MultiTenant: S.optional(S.Boolean),
          DedicatedLogVolume: S.optional(S.Boolean),
          Engine: S.optional(S.String),
          AdditionalStorageVolumes: S.optional(__S(6785, __c212, 1)),
          DBCapacityReservationIdentifier: S.optional(S.String),
          TagSpecifications: S.optional(__S(897, __c28, 1)),
          MasterUserAuthenticationType: S.optional(S.String),
          EngineLifecycleSupport: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyDBInstanceMessage" });
    case 3:
      return S.suspend(() =>
        S.Struct({ DBInstance: S.optional(__S(2286, __c71, 14)) }).pipe(ns),
      ).annotate({ identifier: "ModifyDBInstanceResult" });
  }
}
function __c213(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBParameterGroupName: S.optional(S.String),
          Parameters: S.optional(__S(4545, __c142, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyDBParameterGroupMessage" });
  }
}
function __c214(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBParameterGroupName: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "DBParameterGroupNameMessage" });
  }
}
function __c215(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBProxyName: S.optional(S.String),
          NewDBProxyName: S.optional(S.String),
          DefaultAuthScheme: S.optional(S.String),
          Auth: S.optional(__S(2465, __c77, 1)),
          RequireTLS: S.optional(S.Boolean),
          IdleClientTimeout: S.optional(S.Number),
          DebugLogging: S.optional(S.Boolean),
          RoleArn: S.optional(S.String),
          SecurityGroups: S.optional(__S(576, __c18, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyDBProxyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBProxy: S.optional(__S(2434, __c76, 2)) }).pipe(ns),
      ).annotate({ identifier: "ModifyDBProxyResponse" });
  }
}
function __c216(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBProxyEndpointName: S.optional(S.String),
          NewDBProxyEndpointName: S.optional(S.String),
          VpcSecurityGroupIds: S.optional(__S(576, __c18, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyDBProxyEndpointRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBProxyEndpoint: S.optional(__S(2528, __c79, 0)) }).pipe(ns),
      ).annotate({ identifier: "ModifyDBProxyEndpointResponse" });
  }
}
function __c217(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxConnectionsPercent: S.optional(S.Number),
          MaxIdleConnectionsPercent: S.optional(S.Number),
          ConnectionBorrowTimeout: S.optional(S.Number),
          SessionPinningFilters: S.optional(__S(576, __c18, 0)),
          InitQuery: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "ConnectionPoolConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          TargetGroupName: S.optional(S.String),
          DBProxyName: S.optional(S.String),
          ConnectionPoolConfig: S.optional(__S(6944, __c217, 0)),
          NewName: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyDBProxyTargetGroupRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({ DBProxyTargetGroup: S.optional(__S(5089, __c159, 1)) }).pipe(ns),
      ).annotate({ identifier: "ModifyDBProxyTargetGroupResponse" });
  }
}
function __c218(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ActionId: S.optional(S.String), Status: S.optional(S.String) }),
      ).annotate({ identifier: "RecommendedActionUpdate" });
    case 1:
      return S.Array(__S(6976, __c218, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          RecommendationId: S.optional(S.String),
          Locale: S.optional(S.String),
          Status: S.optional(S.String),
          RecommendedActionUpdates: S.optional(__S(6977, __c218, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyDBRecommendationMessage" });
    case 3:
      return S.suspend(() =>
        S.Struct({ DBRecommendation: S.optional(__S(5235, __c163, 19)) }).pipe(ns),
      ).annotate({ identifier: "DBRecommendationMessage" });
  }
}
function __c219(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBShardGroupIdentifier: S.optional(S.String),
          MaxACU: S.optional(S.Number),
          MinACU: S.optional(S.Number),
          ComputeRedundancy: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyDBShardGroupMessage" });
  }
}
function __c220(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBSnapshotIdentifier: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          OptionGroupName: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyDBSnapshotMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBSnapshot: S.optional(__S(992, __c31, 0)) }).pipe(ns),
      ).annotate({ identifier: "ModifyDBSnapshotResult" });
  }
}
function __c221(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBSnapshotIdentifier: S.optional(S.String),
          AttributeName: S.optional(S.String),
          ValuesToAdd: S.optional(__S(4640, __c145, 0)),
          ValuesToRemove: S.optional(__S(4640, __c145, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyDBSnapshotAttributeMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBSnapshotAttributesResult: S.optional(__S(5346, __c167, 2)) }).pipe(ns),
      ).annotate({ identifier: "ModifyDBSnapshotAttributeResult" });
  }
}
function __c222(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBSubnetGroupName: S.optional(S.String),
          DBSubnetGroupDescription: S.optional(S.String),
          SubnetIds: S.optional(__S(1920, __c60, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyDBSubnetGroupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBSubnetGroup: S.optional(__S(2211, __c69, 3)) }).pipe(ns),
      ).annotate({ identifier: "ModifyDBSubnetGroupResult" });
  }
}
function __c223(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SubscriptionName: S.optional(S.String),
          SnsTopicArn: S.optional(S.String),
          SourceType: S.optional(S.String),
          EventCategories: S.optional(__S(160, __c5, 0)),
          Enabled: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyEventSubscriptionMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ EventSubscription: S.optional(__S(193, __c6, 1)) }).pipe(ns),
      ).annotate({ identifier: "ModifyEventSubscriptionResult" });
  }
}
function __c224(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalClusterIdentifier: S.optional(S.String),
          NewGlobalClusterIdentifier: S.optional(S.String),
          DeletionProtection: S.optional(S.Boolean),
          EngineVersion: S.optional(S.String),
          AllowMajorVersionUpgrade: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyGlobalClusterMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ GlobalCluster: S.optional(__S(2788, __c87, 4)) }).pipe(ns),
      ).annotate({ identifier: "ModifyGlobalClusterResult" });
  }
}
function __c225(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          IntegrationIdentifier: S.optional(S.String),
          IntegrationName: S.optional(S.String),
          DataFilter: S.optional(S.String),
          Description: S.optional(S.String),
          DataRules: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyIntegrationMessage" });
  }
}
function __c226(j: number): any {
  switch (j) {
    case 0:
      return S.Array(
        /*@__PURE__*/ __S(1120, __c35, 0)
          .pipe(/*@__PURE__*/ T.XmlName("OptionSetting"))
          .annotate({ identifier: "OptionSetting" }),
      );
    case 1:
      return S.suspend(() =>
        S.Struct({
          OptionName: S.optional(S.String),
          Port: S.optional(S.Number),
          OptionVersion: S.optional(S.String),
          DBSecurityGroupMemberships: S.optional(__S(2304, __c72, 0)),
          VpcSecurityGroupMemberships: S.optional(__S(1600, __c50, 0)),
          OptionSettings: S.optional(__S(7232, __c226, 0)),
        }),
      ).annotate({ identifier: "OptionConfiguration" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(7233, __c226, 1)
          .pipe(/*@__PURE__*/ T.XmlName("OptionConfiguration"))
          .annotate({ identifier: "OptionConfiguration" }),
      );
    case 3:
      return S.Array(S.String);
    case 4:
      return S.suspend(() =>
        S.Struct({
          OptionGroupName: S.optional(S.String),
          OptionsToInclude: S.optional(__S(7234, __c226, 2)),
          OptionsToRemove: S.optional(__S(7235, __c226, 3)),
          ApplyImmediately: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyOptionGroupMessage" });
    case 5:
      return S.suspend(() =>
        S.Struct({ OptionGroup: S.optional(__S(1124, __c35, 4)) }).pipe(ns),
      ).annotate({ identifier: "ModifyOptionGroupResult" });
  }
}
function __c227(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          TenantDBName: S.optional(S.String),
          MasterUserPassword: S.optional(SensitiveString),
          NewTenantDBName: S.optional(S.String),
          ManageMasterUserPassword: S.optional(S.Boolean),
          RotateMasterUserPassword: S.optional(S.Boolean),
          MasterUserSecretKmsKeyId: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ModifyTenantDatabaseMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ TenantDatabase: S.optional(__S(2945, __c92, 1)) }).pipe(ns),
      ).annotate({ identifier: "ModifyTenantDatabaseResult" });
  }
}
function __c228(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DataGroupIdentifier: S.String,
          MoveOperation: S.String,
          TargetDBClusterIdentifier: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "MoveDataGroupMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DataGroup: S.optional(__S(1504, __c47, 0)) }).pipe(ns),
      ).annotate({ identifier: "MoveDataGroupResult" });
  }
}
function __c229(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          BackupRetentionPeriod: S.optional(S.Number),
          PreferredBackupWindow: S.optional(S.String),
          TagSpecifications: S.optional(__S(897, __c28, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "PromoteReadReplicaMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBInstance: S.optional(__S(2286, __c71, 14)) }).pipe(ns),
      ).annotate({ identifier: "PromoteReadReplicaResult" });
  }
}
function __c230(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBClusterIdentifier: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PromoteReadReplicaDBClusterMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBCluster: S.optional(__S(1710, __c53, 14)) }).pipe(ns),
      ).annotate({ identifier: "PromoteReadReplicaDBClusterResult" });
  }
}
function __c231(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ReservedDBInstancesOfferingId: S.optional(S.String),
          ReservedDBInstanceId: S.optional(S.String),
          DBInstanceCount: S.optional(S.Number),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "PurchaseReservedDBInstancesOfferingMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ReservedDBInstance: S.optional(__S(5984, __c187, 0)) }).pipe(ns),
      ).annotate({ identifier: "PurchaseReservedDBInstancesOfferingResult" });
  }
}
function __c232(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBClusterIdentifier: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "RebootDBClusterMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBCluster: S.optional(__S(1710, __c53, 14)) }).pipe(ns),
      ).annotate({ identifier: "RebootDBClusterResult" });
  }
}
function __c233(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          ForceFailover: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RebootDBInstanceMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBInstance: S.optional(__S(2286, __c71, 14)) }).pipe(ns),
      ).annotate({ identifier: "RebootDBInstanceResult" });
  }
}
function __c234(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBShardGroupIdentifier: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "RebootDBShardGroupMessage" });
  }
}
function __c235(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBProxyName: S.optional(S.String),
          TargetGroupName: S.optional(S.String),
          DBInstanceIdentifiers: S.optional(__S(576, __c18, 0)),
          DBClusterIdentifiers: S.optional(__S(576, __c18, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RegisterDBProxyTargetsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBProxyTargets: S.optional(__S(5154, __c161, 2)) }).pipe(ns),
      ).annotate({ identifier: "RegisterDBProxyTargetsResponse" });
  }
}
function __c236(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBClusterGroupIdentifier: S.String, DBClusterIdentifier: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "RemoveDBClusterFromDBClusterGroupMessage" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "RemoveDBClusterFromDBClusterGroupResponse",
      });
  }
}
function __c237(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalClusterIdentifier: S.optional(S.String),
          DbClusterIdentifier: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RemoveFromGlobalClusterMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ GlobalCluster: S.optional(__S(2788, __c87, 4)) }).pipe(ns),
      ).annotate({ identifier: "RemoveFromGlobalClusterResult" });
  }
}
function __c238(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          RoleArn: S.optional(S.String),
          FeatureName: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RemoveRoleFromDBClusterMessage" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "RemoveRoleFromDBClusterResponse",
      });
  }
}
function __c239(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          RoleArn: S.optional(S.String),
          FeatureName: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RemoveRoleFromDBInstanceMessage" });
    case 1:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "RemoveRoleFromDBInstanceResponse",
      });
  }
}
function __c240(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SubscriptionName: S.optional(S.String),
          SourceIdentifier: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RemoveSourceIdentifierFromSubscriptionMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ EventSubscription: S.optional(__S(193, __c6, 1)) }).pipe(ns),
      ).annotate({ identifier: "RemoveSourceIdentifierFromSubscriptionResult" });
  }
}
function __c241(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          ResourceName: S.optional(S.String),
          TagKeys: S.optional(__S(7712, __c241, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RemoveTagsFromResourceMessage" });
    case 2:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "RemoveTagsFromResourceResponse",
      });
  }
}
function __c242(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterParameterGroupName: S.optional(S.String),
          ResetAllParameters: S.optional(S.Boolean),
          Parameters: S.optional(__S(4545, __c142, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ResetDBClusterParameterGroupMessage" });
  }
}
function __c243(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBParameterGroupName: S.optional(S.String),
          ResetAllParameters: S.optional(S.Boolean),
          Parameters: S.optional(__S(4545, __c142, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ResetDBParameterGroupMessage" });
  }
}
function __c244(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AvailabilityZones: S.optional(__S(736, __c23, 0)),
          BackupRetentionPeriod: S.optional(S.Number),
          CharacterSetName: S.optional(S.String),
          DatabaseName: S.optional(S.String),
          DBClusterIdentifier: S.optional(S.String),
          DBClusterParameterGroupName: S.optional(S.String),
          VpcSecurityGroupIds: S.optional(__S(1600, __c50, 0)),
          DBSubnetGroupName: S.optional(S.String),
          Engine: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          Port: S.optional(S.Number),
          MasterUsername: S.optional(S.String),
          MasterUserPassword: S.optional(SensitiveString),
          OptionGroupName: S.optional(S.String),
          PreferredBackupWindow: S.optional(S.String),
          PreferredMaintenanceWindow: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
          StorageEncrypted: S.optional(S.Boolean),
          KmsKeyId: S.optional(S.String),
          EnableIAMDatabaseAuthentication: S.optional(S.Boolean),
          SourceEngine: S.optional(S.String),
          SourceEngineVersion: S.optional(S.String),
          S3BucketName: S.optional(S.String),
          S3Prefix: S.optional(S.String),
          S3IngestionRoleArn: S.optional(S.String),
          BacktrackWindow: S.optional(S.Number),
          EnableCloudwatchLogsExports: S.optional(__S(1312, __c41, 0)),
          DeletionProtection: S.optional(S.Boolean),
          CopyTagsToSnapshot: S.optional(S.Boolean),
          Domain: S.optional(S.String),
          DomainIAMRoleName: S.optional(S.String),
          StorageType: S.optional(S.String),
          NetworkType: S.optional(S.String),
          ServerlessV2ScalingConfiguration: S.optional(__S(1728, __c54, 0)),
          ManageMasterUserPassword: S.optional(S.Boolean),
          MasterUserSecretKmsKeyId: S.optional(S.String),
          EngineLifecycleSupport: S.optional(S.String),
          TagSpecifications: S.optional(__S(897, __c28, 1)),
          AssociatedRoles: S.optional(__S(1793, __c56, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RestoreDBClusterFromS3Message" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBCluster: S.optional(__S(1710, __c53, 14)) }).pipe(ns),
      ).annotate({ identifier: "RestoreDBClusterFromS3Result" });
  }
}
function __c245(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AvailabilityZones: S.optional(__S(736, __c23, 0)),
          DBClusterIdentifier: S.optional(S.String),
          SnapshotIdentifier: S.optional(S.String),
          Engine: S.optional(S.String),
          EngineVersion: S.optional(S.String),
          Port: S.optional(S.Number),
          DBSubnetGroupName: S.optional(S.String),
          DatabaseName: S.optional(S.String),
          OptionGroupName: S.optional(S.String),
          VpcSecurityGroupIds: S.optional(__S(1600, __c50, 0)),
          Tags: S.optional(__S(257, __c8, 1)),
          KmsKeyId: S.optional(S.String),
          EnableIAMDatabaseAuthentication: S.optional(S.Boolean),
          BacktrackWindow: S.optional(S.Number),
          EnableCloudwatchLogsExports: S.optional(__S(1312, __c41, 0)),
          EngineMode: S.optional(S.String),
          ScalingConfiguration: S.optional(__S(1760, __c55, 0)),
          DBClusterParameterGroupName: S.optional(S.String),
          DeletionProtection: S.optional(S.Boolean),
          CopyTagsToSnapshot: S.optional(S.Boolean),
          Domain: S.optional(S.String),
          DomainIAMRoleName: S.optional(S.String),
          DBClusterInstanceClass: S.optional(S.String),
          StorageType: S.optional(S.String),
          Iops: S.optional(S.Number),
          PubliclyAccessible: S.optional(S.Boolean),
          NetworkType: S.optional(S.String),
          ServerlessV2ScalingConfiguration: S.optional(__S(1728, __c54, 0)),
          RdsCustomClusterConfiguration: S.optional(__S(1696, __c53, 0)),
          MonitoringInterval: S.optional(S.Number),
          MonitoringRoleArn: S.optional(S.String),
          EnablePerformanceInsights: S.optional(S.Boolean),
          PerformanceInsightsKMSKeyId: S.optional(S.String),
          PerformanceInsightsRetentionPeriod: S.optional(S.Number),
          BackupRetentionPeriod: S.optional(S.Number),
          PreferredBackupWindow: S.optional(S.String),
          EngineLifecycleSupport: S.optional(S.String),
          TagSpecifications: S.optional(__S(897, __c28, 1)),
          EnableVPCNetworking: S.optional(S.Boolean),
          EnableInternetAccessGateway: S.optional(S.Boolean),
          AssociatedRoles: S.optional(__S(1793, __c56, 1)),
          DataGroupRestoreConfigurations: S.optional(__S(7873, __c246, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RestoreDBClusterFromSnapshotMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBCluster: S.optional(__S(1710, __c53, 14)) }).pipe(ns),
      ).annotate({ identifier: "RestoreDBClusterFromSnapshotResult" });
  }
}
function __c246(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DataGroupIdentifier: S.String,
          AdditionalEncryptionContext: S.optional(__S(1472, __c46, 0)),
          KmsKeyId: S.optional(S.String),
        }),
      ).annotate({ identifier: "DataGroupRestoreConfiguration" });
    case 1:
      return S.Array(
        /*@__PURE__*/ __S(7872, __c246, 0)
          .pipe(/*@__PURE__*/ T.XmlName("DataGroupRestoreConfiguration"))
          .annotate({ identifier: "DataGroupRestoreConfiguration" }),
      );
  }
}
function __c247(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterGroupIdentifier: S.String,
          MemberClusterProvisioningConfiguration: S.optional(__S(7936, __c248, 0)),
          MemberClusterOverrides: S.optional(__S(7938, __c248, 2)),
          PreferredMaintenanceWindow: S.optional(S.String),
          CopyTagsToSnapshot: S.optional(S.Boolean),
          PreferredBackupWindow: S.optional(S.String),
          BackupRetentionPeriod: S.optional(S.Number),
          DeletionProtection: S.optional(S.Boolean),
          EnableRouting: S.optional(S.Boolean),
          RoutingEndpointConfiguration: S.optional(__S(1984, __c62, 0)),
          Tags: S.optional(__S(257, __c8, 1)),
          TagSpecifications: S.optional(__S(897, __c28, 1)),
          AdminUsername: S.optional(S.String),
          AdminUserPassword: S.optional(SensitiveString),
          DBClusterGroupSnapshotIdentifier: S.String,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RestoreDBClusterGroupFromSnapshotMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBClusterGroup: S.optional(__S(1957, __c61, 5)) }).pipe(ns),
      ).annotate({ identifier: "RestoreDBClusterGroupFromSnapshotResult" });
  }
}
function __c248(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CopyTagsToSnapshot: S.optional(S.Boolean),
          DBSubnetGroupName: S.optional(S.String),
          DeletionProtection: S.optional(S.Boolean),
          EngineLifecycleSupport: S.optional(S.String),
          KmsKeyId: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
          TagSpecifications: S.optional(__S(897, __c28, 1)),
        }),
      ).annotate({ identifier: "MemberClusterProvisioningConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SourceDBClusterResourceId: S.String,
          DBClusterIdentifier: S.optional(S.String),
          ProvisioningConfiguration: S.optional(__S(7936, __c248, 0)),
        }),
      ).annotate({ identifier: "MemberClusterOverride" });
    case 2:
      return S.Array(
        /*@__PURE__*/ __S(7937, __c248, 1)
          .pipe(/*@__PURE__*/ T.XmlName("MemberClusterOverride"))
          .annotate({ identifier: "MemberClusterOverride" }),
      );
  }
}
function __c249(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterGroupIdentifier: S.String,
          MemberClusterProvisioningConfiguration: S.optional(__S(7936, __c248, 0)),
          MemberClusterOverrides: S.optional(__S(7938, __c248, 2)),
          PreferredMaintenanceWindow: S.optional(S.String),
          CopyTagsToSnapshot: S.optional(S.Boolean),
          PreferredBackupWindow: S.optional(S.String),
          BackupRetentionPeriod: S.optional(S.Number),
          DeletionProtection: S.optional(S.Boolean),
          EnableRouting: S.optional(S.Boolean),
          RoutingEndpointConfiguration: S.optional(__S(1984, __c62, 0)),
          Tags: S.optional(__S(257, __c8, 1)),
          TagSpecifications: S.optional(__S(897, __c28, 1)),
          AdminUsername: S.optional(S.String),
          AdminUserPassword: S.optional(SensitiveString),
          SourceDBClusterGroupIdentifier: S.optional(S.String),
          SourceDBClusterGroupResourceId: S.optional(S.String),
          RestoreToTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          UseLatestRestorableTime: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RestoreDBClusterGroupToPointInTimeMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBClusterGroup: S.optional(__S(1957, __c61, 5)) }).pipe(ns),
      ).annotate({ identifier: "RestoreDBClusterGroupToPointInTimeResult" });
  }
}
function __c250(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBClusterIdentifier: S.optional(S.String),
          RestoreType: S.optional(S.String),
          SourceDBClusterIdentifier: S.optional(S.String),
          RestoreToTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          UseLatestRestorableTime: S.optional(S.Boolean),
          Port: S.optional(S.Number),
          DBSubnetGroupName: S.optional(S.String),
          OptionGroupName: S.optional(S.String),
          VpcSecurityGroupIds: S.optional(__S(1600, __c50, 0)),
          Tags: S.optional(__S(257, __c8, 1)),
          KmsKeyId: S.optional(S.String),
          EnableIAMDatabaseAuthentication: S.optional(S.Boolean),
          BacktrackWindow: S.optional(S.Number),
          EnableCloudwatchLogsExports: S.optional(__S(1312, __c41, 0)),
          DBClusterParameterGroupName: S.optional(S.String),
          DeletionProtection: S.optional(S.Boolean),
          CopyTagsToSnapshot: S.optional(S.Boolean),
          Domain: S.optional(S.String),
          DomainIAMRoleName: S.optional(S.String),
          DBClusterInstanceClass: S.optional(S.String),
          StorageType: S.optional(S.String),
          PubliclyAccessible: S.optional(S.Boolean),
          Iops: S.optional(S.Number),
          NetworkType: S.optional(S.String),
          SourceDbClusterResourceId: S.optional(S.String),
          ServerlessV2ScalingConfiguration: S.optional(__S(1728, __c54, 0)),
          ScalingConfiguration: S.optional(__S(1760, __c55, 0)),
          EngineMode: S.optional(S.String),
          RdsCustomClusterConfiguration: S.optional(__S(1696, __c53, 0)),
          MonitoringInterval: S.optional(S.Number),
          MonitoringRoleArn: S.optional(S.String),
          EnablePerformanceInsights: S.optional(S.Boolean),
          PerformanceInsightsKMSKeyId: S.optional(S.String),
          PerformanceInsightsRetentionPeriod: S.optional(S.Number),
          BackupRetentionPeriod: S.optional(S.Number),
          PreferredBackupWindow: S.optional(S.String),
          EngineLifecycleSupport: S.optional(S.String),
          TagSpecifications: S.optional(__S(897, __c28, 1)),
          EnableVPCNetworking: S.optional(S.Boolean),
          EnableInternetAccessGateway: S.optional(S.Boolean),
          AssociatedRoles: S.optional(__S(1793, __c56, 1)),
          DataGroupRestoreConfigurations: S.optional(__S(7873, __c246, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RestoreDBClusterToPointInTimeMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBCluster: S.optional(__S(1710, __c53, 14)) }).pipe(ns),
      ).annotate({ identifier: "RestoreDBClusterToPointInTimeResult" });
  }
}
function __c251(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          DBSnapshotIdentifier: S.optional(S.String),
          DBInstanceClass: S.optional(S.String),
          Port: S.optional(S.Number),
          AvailabilityZone: S.optional(S.String),
          DBSubnetGroupName: S.optional(S.String),
          MultiAZ: S.optional(S.Boolean),
          PubliclyAccessible: S.optional(S.Boolean),
          AutoMinorVersionUpgrade: S.optional(S.Boolean),
          LicenseModel: S.optional(S.String),
          DBName: S.optional(S.String),
          Engine: S.optional(S.String),
          Iops: S.optional(S.Number),
          StorageThroughput: S.optional(S.Number),
          OptionGroupName: S.optional(S.String),
          Tags: S.optional(__S(257, __c8, 1)),
          StorageType: S.optional(S.String),
          TdeCredentialArn: S.optional(S.String),
          TdeCredentialPassword: S.optional(SensitiveString),
          VpcSecurityGroupIds: S.optional(__S(1600, __c50, 0)),
          Domain: S.optional(S.String),
          DomainFqdn: S.optional(S.String),
          DomainOu: S.optional(S.String),
          DomainAuthSecretArn: S.optional(S.String),
          DomainDnsIps: S.optional(__S(576, __c18, 0)),
          CopyTagsToSnapshot: S.optional(S.Boolean),
          DomainIAMRoleName: S.optional(S.String),
          EnableIAMDatabaseAuthentication: S.optional(S.Boolean),
          EnableCloudwatchLogsExports: S.optional(__S(1312, __c41, 0)),
          ProcessorFeatures: S.optional(__S(961, __c30, 1)),
          UseDefaultProcessorFeatures: S.optional(S.Boolean),
          DBParameterGroupName: S.optional(S.String),
          DeletionProtection: S.optional(S.Boolean),
          EnableCustomerOwnedIp: S.optional(S.Boolean),
          NetworkType: S.optional(S.String),
          BackupTarget: S.optional(S.String),
          CustomIamInstanceProfile: S.optional(S.String),
          AllocatedStorage: S.optional(S.Number),
          DBClusterSnapshotIdentifier: S.optional(S.String),
          BackupRetentionPeriod: S.optional(S.Number),
          PreferredBackupWindow: S.optional(S.String),
          DBCapacityReservationIdentifier: S.optional(S.String),
          DedicatedLogVolume: S.optional(S.Boolean),
          CACertificateIdentifier: S.optional(S.String),
          EngineLifecycleSupport: S.optional(S.String),
          AdditionalStorageVolumes: S.optional(__S(929, __c29, 1)),
          TagSpecifications: S.optional(__S(897, __c28, 1)),
          ManageMasterUserPassword: S.optional(S.Boolean),
          MasterUserSecretKmsKeyId: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RestoreDBInstanceFromDBSnapshotMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBInstance: S.optional(__S(2286, __c71, 14)) }).pipe(ns),
      ).annotate({ identifier: "RestoreDBInstanceFromDBSnapshotResult" });
  }
}
function __c252(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBName: S.optional(S.String),
          DBInstanceIdentifier: S.optional(S.String),
          AllocatedStorage: S.optional(S.Number),
          DBInstanceClass: S.optional(S.String),
          Engine: S.optional(S.String),
          MasterUsername: S.optional(S.String),
          MasterUserPassword: S.optional(SensitiveString),
          DBSecurityGroups: S.optional(__S(2304, __c72, 0)),
          VpcSecurityGroupIds: S.optional(__S(1600, __c50, 0)),
          AvailabilityZone: S.optional(S.String),
          DBSubnetGroupName: S.optional(S.String),
          PreferredMaintenanceWindow: S.optional(S.String),
          DBParameterGroupName: S.optional(S.String),
          BackupRetentionPeriod: S.optional(S.Number),
          PreferredBackupWindow: S.optional(S.String),
          Port: S.optional(S.Number),
          MultiAZ: S.optional(S.Boolean),
          EngineVersion: S.optional(S.String),
          AutoMinorVersionUpgrade: S.optional(S.Boolean),
          LicenseModel: S.optional(S.String),
          Iops: S.optional(S.Number),
          StorageThroughput: S.optional(S.Number),
          OptionGroupName: S.optional(S.String),
          PubliclyAccessible: S.optional(S.Boolean),
          Tags: S.optional(__S(257, __c8, 1)),
          StorageType: S.optional(S.String),
          StorageEncrypted: S.optional(S.Boolean),
          KmsKeyId: S.optional(S.String),
          CopyTagsToSnapshot: S.optional(S.Boolean),
          MonitoringInterval: S.optional(S.Number),
          MonitoringRoleArn: S.optional(S.String),
          EnableIAMDatabaseAuthentication: S.optional(S.Boolean),
          SourceEngine: S.optional(S.String),
          SourceEngineVersion: S.optional(S.String),
          S3BucketName: S.optional(S.String),
          S3Prefix: S.optional(S.String),
          S3IngestionRoleArn: S.optional(S.String),
          DatabaseInsightsMode: S.optional(S.String),
          EnablePerformanceInsights: S.optional(S.Boolean),
          PerformanceInsightsKMSKeyId: S.optional(S.String),
          PerformanceInsightsRetentionPeriod: S.optional(S.Number),
          EnableCloudwatchLogsExports: S.optional(__S(1312, __c41, 0)),
          ProcessorFeatures: S.optional(__S(961, __c30, 1)),
          UseDefaultProcessorFeatures: S.optional(S.Boolean),
          DeletionProtection: S.optional(S.Boolean),
          MaxAllocatedStorage: S.optional(S.Number),
          NetworkType: S.optional(S.String),
          ManageMasterUserPassword: S.optional(S.Boolean),
          MasterUserSecretKmsKeyId: S.optional(S.String),
          DBCapacityReservationIdentifier: S.optional(S.String),
          DedicatedLogVolume: S.optional(S.Boolean),
          CACertificateIdentifier: S.optional(S.String),
          EngineLifecycleSupport: S.optional(S.String),
          AdditionalStorageVolumes: S.optional(__S(929, __c29, 1)),
          TagSpecifications: S.optional(__S(897, __c28, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RestoreDBInstanceFromS3Message" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBInstance: S.optional(__S(2286, __c71, 14)) }).pipe(ns),
      ).annotate({ identifier: "RestoreDBInstanceFromS3Result" });
  }
}
function __c253(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SourceDBInstanceIdentifier: S.optional(S.String),
          TargetDBInstanceIdentifier: S.optional(S.String),
          RestoreTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          UseLatestRestorableTime: S.optional(S.Boolean),
          DBInstanceClass: S.optional(S.String),
          Port: S.optional(S.Number),
          AvailabilityZone: S.optional(S.String),
          DBSubnetGroupName: S.optional(S.String),
          MultiAZ: S.optional(S.Boolean),
          PubliclyAccessible: S.optional(S.Boolean),
          AutoMinorVersionUpgrade: S.optional(S.Boolean),
          LicenseModel: S.optional(S.String),
          DBName: S.optional(S.String),
          Engine: S.optional(S.String),
          Iops: S.optional(S.Number),
          StorageThroughput: S.optional(S.Number),
          OptionGroupName: S.optional(S.String),
          CopyTagsToSnapshot: S.optional(S.Boolean),
          Tags: S.optional(__S(257, __c8, 1)),
          StorageType: S.optional(S.String),
          TdeCredentialArn: S.optional(S.String),
          TdeCredentialPassword: S.optional(SensitiveString),
          VpcSecurityGroupIds: S.optional(__S(1600, __c50, 0)),
          Domain: S.optional(S.String),
          DomainIAMRoleName: S.optional(S.String),
          DomainFqdn: S.optional(S.String),
          DomainOu: S.optional(S.String),
          DomainAuthSecretArn: S.optional(S.String),
          DomainDnsIps: S.optional(__S(576, __c18, 0)),
          EnableIAMDatabaseAuthentication: S.optional(S.Boolean),
          EnableCloudwatchLogsExports: S.optional(__S(1312, __c41, 0)),
          ProcessorFeatures: S.optional(__S(961, __c30, 1)),
          UseDefaultProcessorFeatures: S.optional(S.Boolean),
          DBParameterGroupName: S.optional(S.String),
          DeletionProtection: S.optional(S.Boolean),
          SourceDbiResourceId: S.optional(S.String),
          MaxAllocatedStorage: S.optional(S.Number),
          EnableCustomerOwnedIp: S.optional(S.Boolean),
          NetworkType: S.optional(S.String),
          SourceDBInstanceAutomatedBackupsArn: S.optional(S.String),
          BackupTarget: S.optional(S.String),
          CustomIamInstanceProfile: S.optional(S.String),
          AllocatedStorage: S.optional(S.Number),
          BackupRetentionPeriod: S.optional(S.Number),
          PreferredBackupWindow: S.optional(S.String),
          DBCapacityReservationIdentifier: S.optional(S.String),
          DedicatedLogVolume: S.optional(S.Boolean),
          CACertificateIdentifier: S.optional(S.String),
          EngineLifecycleSupport: S.optional(S.String),
          AdditionalStorageVolumes: S.optional(__S(929, __c29, 1)),
          TagSpecifications: S.optional(__S(897, __c28, 1)),
          ManageMasterUserPassword: S.optional(S.Boolean),
          MasterUserSecretKmsKeyId: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RestoreDBInstanceToPointInTimeMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBInstance: S.optional(__S(2286, __c71, 14)) }).pipe(ns),
      ).annotate({ identifier: "RestoreDBInstanceToPointInTimeResult" });
  }
}
function __c254(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          IntegrationIdentifier: S.String,
          Tables: S.optional(__S(8128, __c254, 0)),
          FullResync: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ResyncIntegrationMessage" });
  }
}
function __c255(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBSecurityGroupName: S.optional(S.String),
          CIDRIP: S.optional(S.String),
          EC2SecurityGroupName: S.optional(S.String),
          EC2SecurityGroupId: S.optional(S.String),
          EC2SecurityGroupOwnerId: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RevokeDBSecurityGroupIngressMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBSecurityGroup: S.optional(__S(388, __c12, 4)) }).pipe(ns),
      ).annotate({ identifier: "RevokeDBSecurityGroupIngressResult" });
  }
}
function __c256(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.optional(S.String),
          Mode: S.optional(S.String),
          KmsKeyId: S.optional(S.String),
          ApplyImmediately: S.optional(S.Boolean),
          EngineNativeAuditFieldsIncluded: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StartActivityStreamRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          KmsKeyId: S.optional(S.String),
          KinesisStreamName: S.optional(S.String),
          Status: S.optional(S.String),
          Mode: S.optional(S.String),
          EngineNativeAuditFieldsIncluded: S.optional(S.Boolean),
          ApplyImmediately: S.optional(S.Boolean),
        }).pipe(ns),
      ).annotate({ identifier: "StartActivityStreamResponse" });
  }
}
function __c257(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBClusterIdentifier: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StartDBClusterMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBCluster: S.optional(__S(1710, __c53, 14)) }).pipe(ns),
      ).annotate({ identifier: "StartDBClusterResult" });
  }
}
function __c258(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          DBCapacityReservationIdentifier: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StartDBInstanceMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBInstance: S.optional(__S(2286, __c71, 14)) }).pipe(ns),
      ).annotate({ identifier: "StartDBInstanceResult" });
  }
}
function __c259(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SourceDBInstanceArn: S.optional(S.String),
          BackupRetentionPeriod: S.optional(S.Number),
          KmsKeyId: S.optional(S.String),
          PreSignedUrl: S.optional(SensitiveString),
          Tags: S.optional(__S(257, __c8, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StartDBInstanceAutomatedBackupsReplicationMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBInstanceAutomatedBackup: S.optional(__S(3520, __c110, 0)) }).pipe(ns),
      ).annotate({ identifier: "StartDBInstanceAutomatedBackupsReplicationResult" });
  }
}
function __c260(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ExportTaskIdentifier: S.optional(S.String),
          SourceArn: S.optional(S.String),
          S3BucketName: S.optional(S.String),
          IamRoleArn: S.optional(S.String),
          KmsKeyId: S.optional(S.String),
          S3Prefix: S.optional(S.String),
          ExportOnly: S.optional(__S(576, __c18, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StartExportTaskMessage" });
  }
}
function __c261(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.optional(S.String),
          ApplyImmediately: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StopActivityStreamRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          KmsKeyId: S.optional(S.String),
          KinesisStreamName: S.optional(S.String),
          Status: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "StopActivityStreamResponse" });
  }
}
function __c262(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBClusterIdentifier: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StopDBClusterMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBCluster: S.optional(__S(1710, __c53, 14)) }).pipe(ns),
      ).annotate({ identifier: "StopDBClusterResult" });
  }
}
function __c263(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DBInstanceIdentifier: S.optional(S.String),
          DBSnapshotIdentifier: S.optional(S.String),
          DetachFromDBCapacityReservation: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StopDBInstanceMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBInstance: S.optional(__S(2286, __c71, 14)) }).pipe(ns),
      ).annotate({ identifier: "StopDBInstanceResult" });
  }
}
function __c264(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SourceDBInstanceArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StopDBInstanceAutomatedBackupsReplicationMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBInstanceAutomatedBackup: S.optional(__S(3520, __c110, 0)) }).pipe(ns),
      ).annotate({ identifier: "StopDBInstanceAutomatedBackupsReplicationResult" });
  }
}
function __c265(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          BlueGreenDeploymentIdentifier: S.optional(S.String),
          SwitchoverTimeout: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SwitchoverBlueGreenDeploymentRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ BlueGreenDeployment: S.optional(__S(1188, __c37, 4)) }).pipe(ns),
      ).annotate({ identifier: "SwitchoverBlueGreenDeploymentResponse" });
  }
}
function __c266(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GlobalClusterIdentifier: S.optional(S.String),
          TargetDbClusterIdentifier: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SwitchoverGlobalClusterMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ GlobalCluster: S.optional(__S(2788, __c87, 4)) }).pipe(ns),
      ).annotate({ identifier: "SwitchoverGlobalClusterResult" });
  }
}
function __c267(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ DBInstanceIdentifier: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "SwitchoverReadReplicaMessage" });
    case 1:
      return S.suspend(() =>
        S.Struct({ DBInstance: S.optional(__S(2286, __c71, 14)) }).pipe(ns),
      ).annotate({ identifier: "SwitchoverReadReplicaResult" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
