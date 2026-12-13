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
const svc = /*@__PURE__*/ T.AwsApiService({ sdkId: "SSO", serviceShapeName: "SWBPortalService" });
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "awsssoportal" });
const ver = /*@__PURE__*/ T.ServiceVersion("2019-06-10");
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
              `https://portal.sso-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            if (_.getAttr(PartitionResult, "name") === "aws-us-gov") {
              return e(`https://portal.sso.${Region}.amazonaws.com`);
            }
            return e(
              `https://portal.sso-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            );
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(
              `https://portal.sso.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://portal.sso.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://portal.sso.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "SSO",
  service: "SSO",
  propagate: TxXray.propagate,
} as const;

export class InvalidRequestException
  extends /*@__PURE__*/ S.TaggedError<InvalidRequestException>()(
    "InvalidRequestException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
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
export type RoleNameType = string;
export type AccountIdType = string;
export type AccessTokenType = string | redacted.Redacted<string>;
export interface GetRoleCredentialsRequest {
  roleName: string;
  accountId: string;
  accessToken: string | redacted.Redacted<string>;
}
export type AccessKeyType = string;
export type SecretAccessKeyType = string | redacted.Redacted<string>;
export type SessionTokenType = string | redacted.Redacted<string>;
export type ExpirationTimestampType = number;
export interface RoleCredentials {
  accessKeyId?: string | undefined;
  secretAccessKey?: string | redacted.Redacted<string> | undefined;
  sessionToken?: string | redacted.Redacted<string> | undefined;
  expiration?: number | undefined;
}
export interface GetRoleCredentialsResponse {
  roleCredentials?: RoleCredentials | undefined;
}
export type NextTokenType = string;
export type MaxResultType = number;
export interface ListAccountRolesRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  accessToken: string | redacted.Redacted<string>;
  accountId: string;
}
export interface RoleInfo {
  roleName?: string | undefined;
  accountId?: string | undefined;
}
export type RoleListType = RoleInfo[];
export interface ListAccountRolesResponse {
  nextToken?: string | undefined;
  roleList?: RoleInfo[] | undefined;
}
export interface ListAccountsRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  accessToken: string | redacted.Redacted<string>;
}
export type AccountNameType = string;
export type EmailAddressType = string;
export interface AccountInfo {
  accountId?: string | undefined;
  accountName?: string | undefined;
  emailAddress?: string | undefined;
}
export type AccountListType = AccountInfo[];
export interface ListAccountsResponse {
  nextToken?: string | undefined;
  accountList?: AccountInfo[] | undefined;
}
export interface LogoutRequest {
  accessToken: string | redacted.Redacted<string>;
}
export interface LogoutResponse {}
export type ErrorDescription = string;
export type GetRoleCredentialsError =
  | InvalidRequestException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UnauthorizedException
  | CommonErrors;
/**
 * Returns the STS short-term credentials for a given role name that is assigned to the
 * user.
 */
export const getRoleCredentials: API.OperationMethod<
  GetRoleCredentialsRequest & RegionInput,
  GetRoleCredentialsResponse,
  GetRoleCredentialsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<GetRoleCredentialsRequest>,
  output: __S(2, __c0, 2) as any as S.Schema<GetRoleCredentialsResponse>,
  errors: [
    InvalidRequestException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UnauthorizedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRoleCredentials",
  telemetry: TELEMETRY,
  span: "GetRoleCredentials",
}));

export type ListAccountRolesError =
  | InvalidRequestException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UnauthorizedException
  | CommonErrors;
/**
 * Lists all roles that are assigned to the user for a given AWS account.
 */
export const listAccountRoles: API.PaginatedOperationMethod<
  ListAccountRolesRequest & RegionInput,
  ListAccountRolesResponse,
  ListAccountRolesError,
  Credentials | HttpClient.HttpClient,
  RoleInfo
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4, __c1, 0) as any as S.Schema<ListAccountRolesRequest>,
  output: __S(7, __c1, 3) as any as S.Schema<ListAccountRolesResponse>,
  errors: [
    InvalidRequestException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UnauthorizedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAccountRoles",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "roleList",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAccountRoles",
})) as any;

export type ListAccountsError =
  | InvalidRequestException
  | ResourceNotFoundException
  | TooManyRequestsException
  | UnauthorizedException
  | CommonErrors;
/**
 * Lists all AWS accounts assigned to the user. These AWS accounts are assigned by the
 * administrator of the account. For more information, see Assign User Access in the *IAM Identity Center User Guide*. This operation
 * returns a paginated response.
 */
export const listAccounts: API.PaginatedOperationMethod<
  ListAccountsRequest & RegionInput,
  ListAccountsResponse,
  ListAccountsError,
  Credentials | HttpClient.HttpClient,
  AccountInfo
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(8, __c2, 0) as any as S.Schema<ListAccountsRequest>,
  output: __S(11, __c2, 3) as any as S.Schema<ListAccountsResponse>,
  errors: [
    InvalidRequestException,
    ResourceNotFoundException,
    TooManyRequestsException,
    UnauthorizedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAccounts",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "accountList",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAccounts",
})) as any;

export type LogoutError =
  | InvalidRequestException
  | TooManyRequestsException
  | UnauthorizedException
  | CommonErrors;
/**
 * Removes the locally stored SSO tokens from the client-side cache and sends an API call to
 * the IAM Identity Center service to invalidate the corresponding server-side IAM Identity Center sign in
 * session.
 *
 * If a user uses IAM Identity Center to access the AWS CLI, the user's IAM Identity Center sign in session is
 * used to obtain an IAM session, as specified in the corresponding IAM Identity Center permission set.
 * More specifically, IAM Identity Center assumes an IAM role in the target account on behalf of the user,
 * and the corresponding temporary AWS credentials are returned to the client.
 *
 * After user logout, any existing IAM role sessions that were created by using IAM Identity Center
 * permission sets continue based on the duration configured in the permission set.
 * For more information, see User
 * authentications in the IAM Identity Center User
 * Guide.
 */
export const logout: API.OperationMethod<
  LogoutRequest & RegionInput,
  LogoutResponse,
  LogoutError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(12, __c3, 0) as any as S.Schema<LogoutRequest>,
  output: __S(13, __c3, 1) as any as S.Schema<LogoutResponse>,
  errors: [InvalidRequestException, TooManyRequestsException, UnauthorizedException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "Logout",
  telemetry: TELEMETRY,
  span: "Logout",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          roleName: S.String.pipe(T.HttpQuery("role_name")),
          accountId: S.String.pipe(T.HttpQuery("account_id")),
          accessToken: SensitiveString.pipe(T.HttpHeader("x-amz-sso_bearer_token")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/federation/credentials" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.NoAuth(),
          ),
        ),
      ).annotate({ identifier: "GetRoleCredentialsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          accessKeyId: S.optional(S.String),
          secretAccessKey: S.optional(SensitiveString),
          sessionToken: S.optional(SensitiveString),
          expiration: S.optional(S.Number),
        }),
      ).annotate({ identifier: "RoleCredentials" });
    case 2:
      return S.suspend(() => S.Struct({ roleCredentials: S.optional(__S(1, __c0, 1)) })).annotate({
        identifier: "GetRoleCredentialsResponse",
      });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("next_token")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("max_result")),
          accessToken: SensitiveString.pipe(T.HttpHeader("x-amz-sso_bearer_token")),
          accountId: S.String.pipe(T.HttpQuery("account_id")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/assignment/roles" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.NoAuth(),
          ),
        ),
      ).annotate({ identifier: "ListAccountRolesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ roleName: S.optional(S.String), accountId: S.optional(S.String) }),
      ).annotate({ identifier: "RoleInfo" });
    case 2:
      return S.Array(__S(5, __c1, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), roleList: S.optional(__S(6, __c1, 2)) }),
      ).annotate({ identifier: "ListAccountRolesResponse" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("next_token")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("max_result")),
          accessToken: SensitiveString.pipe(T.HttpHeader("x-amz-sso_bearer_token")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/assignment/accounts" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.NoAuth(),
          ),
        ),
      ).annotate({ identifier: "ListAccountsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          accountId: S.optional(S.String),
          accountName: S.optional(S.String),
          emailAddress: S.optional(S.String),
        }),
      ).annotate({ identifier: "AccountInfo" });
    case 2:
      return S.Array(__S(9, __c2, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), accountList: S.optional(__S(10, __c2, 2)) }),
      ).annotate({ identifier: "ListAccountsResponse" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          accessToken: SensitiveString.pipe(T.HttpHeader("x-amz-sso_bearer_token")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/logout" }),
            svc,
            auth,
            proto,
            ver,
            rules,
            T.NoAuth(),
          ),
        ),
      ).annotate({ identifier: "LogoutRequest" });
    case 1:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "LogoutResponse" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
