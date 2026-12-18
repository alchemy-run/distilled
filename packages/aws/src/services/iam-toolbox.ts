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
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "IAM Toolbox",
  serviceShapeName: "AuthRequestService",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "iam" });
const ver = /*@__PURE__*/ T.ServiceVersion("2018-05-10");
const proto = /*@__PURE__*/ T.AwsProtocolsRestJson1();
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
              `https://iam-toolbox-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(
              `https://iam-toolbox-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            );
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(
              `https://iam-toolbox.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://iam-toolbox.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://iam-toolbox.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "IAMToolbox",
  service: "IAMToolbox",
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(500),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withBadRequestError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type AuthorizationId = string;
export interface GetRequestAuthorizationDetailsInput {
  authorizationId: string;
  nextToken?: string | undefined;
}
export type AuthorizationContext = { [key: string]: any | undefined };
export type EvaluatedEffect = "ALLOW" | "EXPLICIT_DENY" | "IMPLICIT_DENY" | (string & {});
export type StatementEffect = "ALLOW" | "DENY" | (string & {});
export interface MatchedStatement {
  sid?: string | undefined;
  evaluatedEffect?: StatementEffect | undefined;
}
export type MatchedStatementList = MatchedStatement[];
export interface MatchedPolicy {
  uri: string;
  matchedStatements?: MatchedStatement[] | undefined;
}
export type MatchedPolicyList = MatchedPolicy[];
export type CheckType =
  | "SERVICE_CONTROL_POLICY"
  | "RESOURCE_CONTROL_POLICY"
  | "VPC_ENDPOINT"
  | "RESOURCE"
  | "PRINCIPAL"
  | "PERMISSIONS_BOUNDARY"
  | "SESSION"
  | (string & {});
export type CheckEffect = "ALLOW" | "NO_IMPACT" | "IMPLICIT_DENY" | "EXPLICIT_DENY" | (string & {});
export type PolicyType =
  | "IDENTITY_BASED_POLICY"
  | "RESOURCE_BASED_POLICY"
  | "PERMISSIONS_BOUNDARY"
  | "SESSION_POLICY"
  | "SERVICE_CONTROL_POLICY"
  | "RESOURCE_CONTROL_POLICY"
  | "VPC_ENDPOINT_POLICY"
  | (string & {});
export type PolicyTypeList = PolicyType[];
export interface Check {
  checkType: CheckType;
  evaluatedEffect: CheckEffect;
  targetArn?: string | undefined;
  relevantPolicyTypes?: PolicyType[] | undefined;
  matchedPolicies?: MatchedPolicy[] | undefined;
}
export type CheckList = Check[];
export interface Evaluation {
  action: string;
  resource: string;
  context?: { [key: string]: any | undefined } | undefined;
  evaluatedEffect?: EvaluatedEffect | undefined;
  matchedPolicies?: MatchedPolicy[] | undefined;
  checks?: Check[] | undefined;
}
export type Evaluations = Evaluation[];
export interface AttachedTo {
  arn?: string | undefined;
}
export type AttachedToList = AttachedTo[];
export type PolicySource = { [key: string]: string | undefined };
export interface PolicyInfo {
  type?: PolicyType | undefined;
  inline?: boolean | undefined;
  uri?: string | undefined;
  attachedTo?: AttachedTo[] | undefined;
  policySource?: { [key: string]: string | undefined } | undefined;
}
export type PolicyInfoList = PolicyInfo[];
export interface GetRequestAuthorizationDetailsOutput {
  requestContext: { [key: string]: any | undefined };
  evaluations: Evaluation[];
  policies: PolicyInfo[];
  nextToken?: string | undefined;
}
export type PolicyUri = string;
export interface GetRequestAuthorizationPolicyInput {
  authorizationId: string;
  policyUri: string;
}
export interface GetRequestAuthorizationPolicyOutput {
  policyDocument: any;
}
export interface PolicyOverride {
  policyUri: string;
  policyDocument: any;
}
export type PolicyOverrideList = PolicyOverride[];
export interface TestRequestAuthorizationPoliciesInput {
  authorizationId: string;
  policyOverrides: PolicyOverride[];
}
export interface TestRequestAuthorizationPoliciesOutput {
  requestContext: { [key: string]: any | undefined };
  evaluations: Evaluation[];
}
export type GetRequestAuthorizationDetailsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the authorization details for a specific access denied request. The details include the request context, the evaluations performed, and the policies that were evaluated.
 *
 * Use this operation to understand why a request was denied. Supported services include an authorization ID in the access denied error message. Pass that ID to this operation to retrieve the details.
 *
 * To retrieve the content for a policy in the `policies` list, call `GetRequestAuthorizationPolicy`.
 *
 * To test how the request would evaluate with one or more replacement policy documents, call `TestRequestAuthorizationPolicies`.
 *
 * Authorization details are available for at least 24 hours after the denial.
 *
 * To use this operation, you must have the `iam:GetRequestAuthorizationDetails` permission.
 */
export const getRequestAuthorizationDetails: API.PaginatedOperationMethod<
  GetRequestAuthorizationDetailsInput & RegionInput,
  GetRequestAuthorizationDetailsOutput,
  GetRequestAuthorizationDetailsError,
  Credentials | HttpClient.HttpClient,
  Evaluation
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<GetRequestAuthorizationDetailsInput>,
  output: __S(6, __c0, 6) as any as S.Schema<GetRequestAuthorizationDetailsOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRequestAuthorizationDetails",
  pagination: { inputToken: "nextToken", outputToken: "nextToken", items: "evaluations" } as const,
  telemetry: TELEMETRY,
  span: "GetRequestAuthorizationDetails",
})) as any;

export type GetRequestAuthorizationPolicyError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a policy that was evaluated for a specific access denied request. The operation returns the structured JSON document of the policy that was captured with the original authorization request. It doesn't retrieve the current version of the policy.
 *
 * For some AWS services and policy types, IAM might internally use an optimized version of the policy. The optimized policy contains only the parts of the policy that are necessary to evaluate the request. The optimization doesn't change the result of the evaluation. The returned policy document can differ from the original policy in the following ways:
 *
 * - Statements that apply to services that aren't involved in the authorization might be missing.
 *
 * - In the statements that remain, the `Action` element might list         only the actions required by the service to authorize your request.
 *
 * - If no statement is necessary to evaluate the request, IAM might replace the entire content of the policy with a single statement that has the `Sid` value `DummyImplicitDeny`. This statement uses `"Effect": "Allow"` with `"NotAction": "*"`, so it allows nothing.
 *
 * A `DummyImplicitDeny` statement doesn't mean that your policy is empty. Don't conclude from an optimized policy that a statement is missing from your policy, and don't use the returned document as a new version of the policy. To see the complete policy, use its source or its current version.
 *
 * Specify the authorization ID from the access denied error message and the policy URI returned by `GetRequestAuthorizationDetails` for the same authorization ID.
 *
 * To call `GetRequestAuthorizationPolicy`, the calling principal must belong to the organization recorded for the principal that made the denied request. If no organization was recorded, the calling principal must belong to the recorded account.
 *
 * To use this operation, you must have the `iam:GetRequestAuthorizationPolicy` permission.
 */
export const getRequestAuthorizationPolicy: API.OperationMethod<
  GetRequestAuthorizationPolicyInput & RegionInput,
  GetRequestAuthorizationPolicyOutput,
  GetRequestAuthorizationPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c2, 0) as any as S.Schema<GetRequestAuthorizationPolicyInput>,
  output: __S(33, __c2, 1) as any as S.Schema<GetRequestAuthorizationPolicyOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRequestAuthorizationPolicy",
  telemetry: TELEMETRY,
  span: "GetRequestAuthorizationPolicy",
}));

export type TestRequestAuthorizationPoliciesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Re-evaluates a copy of a captured authorization request after replacing one or more policies that were evaluated for the request. The operation uses the replacement documents that you provide and the captured versions of policies that you don't replace.
 *
 * This operation doesn't update any policy, change the captured authorization data, or make the original AWS API request.
 *
 * For each replacement, specify a policy URI returned by `GetRequestAuthorizationDetails` for the same authorization ID. For a managed policy, the URI is the policy ARN. For an inline policy, the URI is an identifier generated by AWS. Provide a complete replacement policy document as a JSON object. You can replace up to 10 policies in one request.
 *
 * Returns the request context and the evaluations the service produces with the replacement documents and the captured versions of policies that you don't replace. The response doesn't include the policy list. Call `GetRequestAuthorizationDetails` to retrieve the original policy list.
 *
 * To call `TestRequestAuthorizationPolicies`, the calling principal must belong to the organization recorded for the principal that made the denied request. If no organization was recorded, the calling principal must belong to the recorded account.
 *
 * To use this operation, you must have the `iam:TestRequestAuthorizationPolicies` permission.
 */
export const testRequestAuthorizationPolicies: API.OperationMethod<
  TestRequestAuthorizationPoliciesInput & RegionInput,
  TestRequestAuthorizationPoliciesOutput,
  TestRequestAuthorizationPoliciesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(50, __c3, 2) as any as S.Schema<TestRequestAuthorizationPoliciesInput>,
  output: __S(51, __c3, 3) as any as S.Schema<TestRequestAuthorizationPoliciesOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TestRequestAuthorizationPolicies",
  telemetry: TELEMETRY,
  span: "TestRequestAuthorizationPolicies",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          authorizationId: S.String.pipe(T.HttpLabel("authorizationId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/authorization-details/{authorizationId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRequestAuthorizationDetailsInput" });
    case 1:
      return S.suspend(() => S.Struct({ arn: S.optional(S.String) })).annotate({
        identifier: "AttachedTo",
      });
    case 2:
      return S.Array(__S(1, __c0, 1));
    case 3:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
    case 4:
      return S.suspend(() =>
        S.Struct({
          type: S.optional(S.String),
          inline: S.optional(S.Boolean),
          uri: S.optional(S.String),
          attachedTo: S.optional(__S(2, __c0, 2)),
          policySource: S.optional(__S(3, __c0, 3)),
        }),
      ).annotate({ identifier: "PolicyInfo" });
    case 5:
      return S.Array(__S(4, __c0, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          requestContext: __S(16, __c1, 0),
          evaluations: __S(25, __c1, 9),
          policies: __S(5, __c0, 5),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetRequestAuthorizationDetailsOutput" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.Any.pipe(S.optional));
    case 1:
      return S.suspend(() =>
        S.Struct({ sid: S.optional(S.String), evaluatedEffect: S.optional(S.String) }),
      ).annotate({ identifier: "MatchedStatement" });
    case 2:
      return S.Array(__S(17, __c1, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ uri: S.String, matchedStatements: S.optional(__S(18, __c1, 2)) }),
      ).annotate({ identifier: "MatchedPolicy" });
    case 4:
      return S.Array(__S(19, __c1, 3));
    case 5:
      return S.Array(S.String);
    case 6:
      return S.suspend(() =>
        S.Struct({
          checkType: S.String,
          evaluatedEffect: S.String,
          targetArn: S.optional(S.String),
          relevantPolicyTypes: S.optional(__S(21, __c1, 5)),
          matchedPolicies: S.optional(__S(20, __c1, 4)),
        }),
      ).annotate({ identifier: "Check" });
    case 7:
      return S.Array(__S(22, __c1, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          action: S.String,
          resource: S.String,
          context: S.optional(__S(16, __c1, 0)),
          evaluatedEffect: S.optional(S.String),
          matchedPolicies: S.optional(__S(20, __c1, 4)),
          checks: S.optional(__S(23, __c1, 7)),
        }),
      ).annotate({ identifier: "Evaluation" });
    case 9:
      return S.Array(__S(24, __c1, 8));
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          authorizationId: S.String.pipe(T.HttpLabel("authorizationId")),
          policyUri: S.String.pipe(T.HttpQuery("policyUri")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/authorization-details/{authorizationId}/policy" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRequestAuthorizationPolicyInput" });
    case 1:
      return S.suspend(() => S.Struct({ policyDocument: S.Any })).annotate({
        identifier: "GetRequestAuthorizationPolicyOutput",
      });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ policyUri: S.String, policyDocument: S.Any })).annotate({
        identifier: "PolicyOverride",
      });
    case 1:
      return S.Array(__S(48, __c3, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          authorizationId: S.String.pipe(T.HttpLabel("authorizationId")),
          policyOverrides: __S(49, __c3, 1),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/authorization-details/{authorizationId}/test" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "TestRequestAuthorizationPoliciesInput" });
    case 3:
      return S.suspend(() =>
        S.Struct({ requestContext: __S(16, __c1, 0), evaluations: __S(25, __c1, 9) }),
      ).annotate({ identifier: "TestRequestAuthorizationPoliciesOutput" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
