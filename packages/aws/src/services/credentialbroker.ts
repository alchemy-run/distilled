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
  sdkId: "CredentialBroker",
  serviceShapeName: "AWSTesseraDataPlane",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "credentialbroker" });
const ver = /*@__PURE__*/ T.ServiceVersion("2026-07-01");
const proto = /*@__PURE__*/ T.AwsProtocolsRestJson1();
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
              `https://credentialbroker-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return e(
            `https://credentialbroker.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://credentialbroker.{R}.api.aws","properties":{},"headers":{}}',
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
  prefix: "CredentialBroker",
  service: "CredentialBroker",
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      reason: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => S.String).annotate({ identifier: "AccessDeniedReason" }),
      ),
    },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()(
    "ConflictException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      resourceId: /*@__PURE__*/ S.optional(S.String),
      resourceType: /*@__PURE__*/ S.optional(S.String),
      reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({
        identifier: "ConflictExceptionReason",
      }),
    },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      retryAfterSeconds: /*@__PURE__*/ S.optional(S.Number).pipe(
        /*@__PURE__*/ T.HttpHeader("Retry-After"),
      ),
    },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(500), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      resourceId: /*@__PURE__*/ S.optional(S.String),
      resourceType: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withBadRequestError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      resourceId: /*@__PURE__*/ S.optional(S.String),
      resourceType: /*@__PURE__*/ S.optional(S.String),
      serviceCode: /*@__PURE__*/ S.optional(S.String),
      quotaCode: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(402),
  ).pipe(C.withQuotaError) {}
export class ServiceUnavailableException
  extends /*@__PURE__*/ S.TaggedError<ServiceUnavailableException>()(
    "ServiceUnavailableException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      retryAfterSeconds: /*@__PURE__*/ S.optional(S.Number).pipe(
        /*@__PURE__*/ T.HttpHeader("Retry-After"),
      ),
    },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(503), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      retryAfterSeconds: /*@__PURE__*/ S.optional(S.Number).pipe(
        /*@__PURE__*/ T.HttpHeader("Retry-After"),
      ),
    },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.HttpError(429),
      /*@__PURE__*/ T.Retryable({ throttling: true }),
    ),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({
        identifier: "ValidationExceptionReason",
      }),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type SessionUri = string;
export interface CompleteOAuthSessionBindingRequest {
  sessionUri: string;
}
export interface CompleteOAuthSessionBindingResponse {
  sessionUri: string;
}
export type CredentialProviderArn = string;
export interface GetApiKeyRequest {
  credentialProviderArn: string;
}
export type ApiKey = string | redacted.Redacted<string>;
export interface GetApiKeyResponse {
  apiKey: string | redacted.Redacted<string>;
}
export type GrantType =
  | "CLIENT_CREDENTIALS"
  | "TOKEN_EXCHANGE"
  | "JWT_AUTHORIZATION_GRANT"
  | "AUTHORIZATION_CODE"
  | (string & {});
export type ScopeValue = string;
export type Scopes = string[];
export type ResourceValue = string;
export type Resources = string[];
export type AudienceValue = string;
export type Audiences = string[];
export type CustomParameterKey = string;
export type CustomParameterValue = string | redacted.Redacted<string>;
export type CustomParameters = { [key: string]: string | redacted.Redacted<string> | undefined };
export interface GetOAuthTokenRequest {
  credentialProviderArn: string;
  grantType: GrantType;
  scopes?: string[] | undefined;
  resources?: string[] | undefined;
  audiences?: string[] | undefined;
  customParameters?: { [key: string]: string | redacted.Redacted<string> | undefined } | undefined;
  forceAuthentication?: boolean | undefined;
  sessionUri?: string | undefined;
}
export type AccessToken = string | redacted.Redacted<string>;
export type SessionStatus = "IN_PROGRESS" | "COMPLETED" | "FAILED" | (string & {});
export interface GetOAuthTokenResponse {
  accessToken?: string | redacted.Redacted<string> | undefined;
  expiresAt?: Date | undefined;
  sessionStatus?: SessionStatus | undefined;
}
export type SessionBindingUrl = string;
export type CustomState = string | redacted.Redacted<string>;
export interface StartOAuthSessionRequest {
  credentialProviderArn: string;
  scopes?: string[] | undefined;
  sessionBindingUrl: string;
  resources?: string[] | undefined;
  audiences?: string[] | undefined;
  customParameters?: { [key: string]: string | redacted.Redacted<string> | undefined } | undefined;
  customState?: string | redacted.Redacted<string> | undefined;
}
export type AuthorizationUrl = string;
export interface StartOAuthSessionResponse {
  authorizationUrl?: string | undefined;
  sessionUri?: string | undefined;
  sessionStatus?: SessionStatus | undefined;
  accessToken?: string | redacted.Redacted<string> | undefined;
  expiresAt?: Date | undefined;
}
export type AccessDeniedReason =
  | "SECRET_ACCESS_DENIED"
  | "IDENTITY_CENTER_ACCESS_DENIED"
  | "KMS_KEY_ACCESS_DENIED"
  | "IDENTITY_CENTER_GRANT_MISSING"
  | "IDENTITY_CENTER_SESSION_EXPIRED"
  | "EXTERNAL_IDP_INVALID_REQUEST"
  | "EXTERNAL_IDP_INVALID_CLIENT"
  | "EXTERNAL_IDP_UNAUTHORIZED_CLIENT"
  | "EXTERNAL_IDP_INVALID_GRANT"
  | "EXTERNAL_IDP_UNSUPPORTED_GRANT_TYPE"
  | "EXTERNAL_IDP_INVALID_SCOPE"
  | "EXTERNAL_IDP_INVALID_TARGET"
  | "EXTERNAL_IDP_REQUEST_DENIED"
  | "IDENTITY_CENTER_SESSION_ACCESS_DENIED"
  | "SESSION_BINDING_IDENTITY_MISMATCH"
  | "SUBJECT_TOKEN_MISSING"
  | (string & {});
export type ConflictExceptionReason =
  | "RESOURCE_ALREADY_EXISTS"
  | "CONCURRENT_MODIFICATION"
  | "RESOURCE_STATE_CONFLICT"
  | "KEY_TRANSITION_IN_PROGRESS"
  | "SESSION_STATE_CONFLICT"
  | (string & {});
export type ValidationExceptionReason =
  | "MISSING_REQUIRED_FIELD"
  | "INVALID_FIELD_VALUE"
  | "INVALID_SECRET_REFERENCE"
  | "FIELD_COMBINATION_INVALID"
  | "UNSUPPORTED_CONFIGURATION"
  | "IMMUTABLE_FIELD_CHANGE"
  | "IDEMPOTENT_PARAMETER_MISMATCH"
  | "INVALID_IDENTITY_CENTER_INSTANCE_REFERENCE"
  | "KMS_KEY_NOT_FOUND"
  | "KMS_KEY_DISABLED"
  | "KMS_KEY_INVALID_STATE"
  | "KMS_KEY_INVALID_USAGE"
  | "INVALID_DISCOVERY_METADATA"
  | "INVALID_IDP_RESPONSE"
  | "SESSION_BINDING_URL_NOT_ALLOWED"
  | "GRANT_TYPE_NOT_ALLOWED"
  | "EXTERNAL_IDP_UNAVAILABLE"
  | (string & {});
export type CompleteOAuthSessionBindingError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceUnavailableException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Completes a consent session. Call this from the handler at your session-binding URL, over a session carrying the same end-user identity that started the flow. On a match the broker obtains the token and holds it for later retrieval. On a mismatch it fails with AccessDeniedException and reason SESSION_BINDING_IDENTITY_MISMATCH, and no token is kept.
 */
export const completeOAuthSessionBinding: API.OperationMethod<
  CompleteOAuthSessionBindingRequest & RegionInput,
  CompleteOAuthSessionBindingResponse,
  CompleteOAuthSessionBindingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6, __c3, 0) as any as S.Schema<CompleteOAuthSessionBindingRequest>,
  output: __S(7, __c3, 1) as any as S.Schema<CompleteOAuthSessionBindingResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceUnavailableException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CompleteOAuthSessionBinding",
  telemetry: TELEMETRY,
  span: "CompleteOAuthSessionBinding",
}));

export type GetApiKeyError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the API key held by an API key credential provider. The broker reads the key from the AWS Secrets Manager secret the provider was configured with and returns it, so your workload does not need its own access to that secret.
 */
export const getApiKey: API.OperationMethod<
  GetApiKeyRequest & RegionInput,
  GetApiKeyResponse,
  GetApiKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8, __c4, 0) as any as S.Schema<GetApiKeyRequest>,
  output: __S(9, __c4, 1) as any as S.Schema<GetApiKeyResponse>,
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
  operationName: "GetApiKey",
  telemetry: TELEMETRY,
  span: "GetApiKey",
}));

export type GetOAuthTokenError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ServiceUnavailableException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves an OAuth access token from a credential provider. The broker authenticates to the provider's authorization server with the client credentials configured on the provider, obtains a token, and returns it -- so your workload never handles the provider's client secret.
 *
 * The broker caches the access token it obtains until that token expires, or for up to one hour when the token's own lifetime is longer than an hour. A call made while a cached token is still valid returns that token instead of requesting a new one; set `forceAuthentication` to bypass the cache and force a fresh request to the authorization server.
 *
 * The grant type you name must be one the provider allows. CLIENT_CREDENTIALS returns a token representing the workload itself; TOKEN_EXCHANGE returns a token that preserves the identity of the caller the workload is acting for; AUTHORIZATION_CODE returns a token representing an end user who granted consent, and requires a consent session that user has already completed, named in `sessionUri`; JWT_AUTHORIZATION_GRANT presents a signed JWT as the grant, so no client secret is sent on the token request. Of the supported vendors, only Microsoft Entra ID accepts this grant today: Entra implements on-behalf-of delegation with the RFC 7523 JWT bearer grant (`urn:ietf:params:oauth:grant-type:jwt-bearer`), where other authorization servers use RFC 8693 token exchange.
 */
export const getOAuthToken: API.OperationMethod<
  GetOAuthTokenRequest & RegionInput,
  GetOAuthTokenResponse,
  GetOAuthTokenError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<GetOAuthTokenRequest>,
  output: __S(1, __c0, 1) as any as S.Schema<GetOAuthTokenResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ServiceUnavailableException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOAuthToken",
  telemetry: TELEMETRY,
  span: "GetOAuthToken",
}));

export type StartOAuthSessionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceUnavailableException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts a consent session so an end user can authorize the broker to obtain tokens on their behalf. Returns a URL to send the user's browser to, and a handle identifying the session.
 *
 * Call this when GetOAuthToken returns no token for a provider that requires user consent. When a valid token is already available, this returns it directly and no consent is needed.
 *
 * The operation is not idempotent and takes no idempotency token: it is an OAuth consent-flow step rather than durable resource creation. A replayed session is rejected by `CompleteOAuthSessionBinding` with `SESSION_STATE_CONFLICT`.
 */
export const startOAuthSession: API.OperationMethod<
  StartOAuthSessionRequest & RegionInput,
  StartOAuthSessionResponse,
  StartOAuthSessionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4, __c2, 0) as any as S.Schema<StartOAuthSessionRequest>,
  output: __S(5, __c2, 1) as any as S.Schema<StartOAuthSessionResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceUnavailableException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartOAuthSession",
  telemetry: TELEMETRY,
  span: "StartOAuthSession",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          credentialProviderArn: S.String,
          grantType: S.String,
          scopes: S.optional(__S(2, __c1, 0)),
          resources: S.optional(__S(2, __c1, 0)),
          audiences: S.optional(__S(2, __c1, 0)),
          customParameters: S.optional(__S(3, __c1, 1)),
          forceAuthentication: S.optional(S.Boolean),
          sessionUri: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/oauth2/token" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetOAuthTokenRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          accessToken: S.optional(SensitiveString),
          expiresAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          sessionStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetOAuthTokenResponse" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.Record(S.String, /*@__PURE__*/ SensitiveString.pipe(S.optional));
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          credentialProviderArn: S.String,
          scopes: S.optional(__S(2, __c1, 0)),
          sessionBindingUrl: S.String,
          resources: S.optional(__S(2, __c1, 0)),
          audiences: S.optional(__S(2, __c1, 0)),
          customParameters: S.optional(__S(3, __c1, 1)),
          customState: S.optional(SensitiveString),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/StartOAuthSession" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartOAuthSessionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          authorizationUrl: S.optional(S.String),
          sessionUri: S.optional(S.String),
          sessionStatus: S.optional(S.String),
          accessToken: S.optional(SensitiveString),
          expiresAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "StartOAuthSessionResponse" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sessionUri: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/CompleteOAuthSessionBinding" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CompleteOAuthSessionBindingRequest" });
    case 1:
      return S.suspend(() => S.Struct({ sessionUri: S.String })).annotate({
        identifier: "CompleteOAuthSessionBindingResponse",
      });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ credentialProviderArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/GetApiKey" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetApiKeyRequest" });
    case 1:
      return S.suspend(() => S.Struct({ apiKey: SensitiveString })).annotate({
        identifier: "GetApiKeyResponse",
      });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
