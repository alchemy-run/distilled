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
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "CODA Access",
  serviceShapeName: "CODAAccess_20261007",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "coda-access" });
const ver = /*@__PURE__*/ T.ServiceVersion("2026-10-07");
const proto = /*@__PURE__*/ T.AwsProtocolsAwsJson1_0();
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
              `https://coda-access-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return e(
            `https://coda-access.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://coda-access.{R}.api.aws","properties":{},"headers":{}}',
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
  prefix: "CODAAccess",
  service: "CODAAccess",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()("AccessDeniedException", {
    message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withAuthError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.Retryable(),
  ).pipe(C.withRetryableError) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.Retryable({ throttling: true }),
  ).pipe(C.withRetryableError, C.withThrottlingError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()("ValidationException", {
    message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export type AccessGroupArn = string;
export type CapabilityGrantArn = string;
export interface IssueGrantContextInput {
  AccessGroupArn: string;
  CapabilityGrantArn: string;
}
export type RoleArn = string;
export type ContextProviderArn = string;
export type ContextAssertion = redacted.Redacted<string>;
export interface ProvidedContext {
  ProviderArn: string;
  ContextAssertion: redacted.Redacted<string>;
}
export type IssueGrantContextRequestId = string;
export interface GrantContext {
  RoleArn: string;
  ProvidedContext: ProvidedContext;
  ExpiresAt: Date;
  RequestId: string;
}
export interface IssueGrantContextOutput {
  GrantContext: GrantContext;
}
export type ErrorMessage = string;
export type IssueGrantContextError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a grant context for a capability grant. To assume the grant's role, call the STS AssumeRole operation with the grant context's `RoleArn` as the role to assume and its `ProvidedContext` as an entry in `ProvidedContexts`. You must have permission for `sts:AssumeRole` and `sts:SetContext` on the role.
 *
 * The access group's resource policy must allow you, and the grant must be associated with the access group. The grant must be `ACTIVE` and of type `DELEGATION_AND_ACCESS`, and its delegation must be `ACCEPTED` and not about to expire. Otherwise, or if the access group or the grant does not exist or is not in your account, the operation fails with `AccessDeniedException`. The session context mapping of your account must set `Operator` and `OperatorEntity`, and both must resolve for the calling principal; otherwise, the operation fails with `ValidationException`.
 *
 * The grant context is valid only for the calling principal and only for the role in its `RoleArn`. The session that you obtain lasts up to 1 hour and ends no later than the delegation's `ExpiresAt`. IAM CODA does not issue credentials, and a grant context does not guarantee that the role's trust policy allows you to assume the role. Each call returns a new grant context, and an unused grant context expires.
 */
export const issueGrantContext: API.OperationMethod<
  IssueGrantContextInput & RegionInput,
  IssueGrantContextOutput,
  IssueGrantContextError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<IssueGrantContextInput>,
  output: __S(3, __c0, 3) as any as S.Schema<IssueGrantContextOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "IssueGrantContext",
  telemetry: TELEMETRY,
  span: "IssueGrantContext",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AccessGroupArn: S.String, CapabilityGrantArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "IssueGrantContextInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ProviderArn: S.String, ContextAssertion: SensitiveString }),
      ).annotate({ identifier: "ProvidedContext" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          RoleArn: S.String,
          ProvidedContext: __S(1, __c0, 1),
          ExpiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          RequestId: S.String,
        }),
      ).annotate({ identifier: "GrantContext" });
    case 3:
      return S.suspend(() => S.Struct({ GrantContext: __S(2, __c0, 2) })).annotate({
        identifier: "IssueGrantContextOutput",
      });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
