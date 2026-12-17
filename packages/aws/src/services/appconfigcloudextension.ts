import * as API from "@distilled.cloud/core/api";
import * as S from "@distilled.cloud/core/schema-lite";
import * as __L from "@distilled.cloud/core/schema-lite";
import * as TxXray from "@distilled.cloud/core/telemetry-xray";
import type * as HttpClient from "effect/http/HttpClient";
import * as C from "../category.ts";
import type { Credentials } from "../credentials.ts";
import type { CommonErrors } from "../errors.ts";
import { awsServiceErrorsWith } from "../errors.ts";
import { AwsProtocol } from "../protocol.ts";
import type { RegionInput } from "../region.ts";
import { Retry } from "../retry.ts";
import * as T from "../traits.ts";
// Schema table, filled on first reach (see __S at the end).
const __s: any[] = [];
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "AppConfigCloudExtension",
  serviceShapeName: "AppConfig",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "appconfig" });
const ver = /*@__PURE__*/ T.ServiceVersion("2024-10-09");
const proto = /*@__PURE__*/ T.AwsProtocolsAwsJson1_1();
const rules = /*@__PURE__*/ T.EndpointResolver((p) => {
  const { Endpoint } = p;
  const e = (u: unknown, p = {}, h = {}): T.EndpointResolverResult => ({
    type: "endpoint" as const,
    endpoint: { url: u as string, properties: p, headers: h },
  });
  if (Endpoint != null) {
    return e(Endpoint);
  }
  return e("http://localhost:5333/appconfig");
}, '{"url":"http://localhost:5333/appconfig","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "AppConfigCloudExtension",
  service: "AppConfigCloudExtension",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({
        identifier: "AccessDeniedReason",
      }),
    },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class BadGatewayException
  extends /*@__PURE__*/ S.TaggedError<BadGatewayException>()(
    "BadGatewayException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({ identifier: "BadGatewayReason" }),
      extension: /*@__PURE__*/ S.optional(S.String),
      version: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(502),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(500), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class LoopDetectedException
  extends /*@__PURE__*/ S.TaggedError<LoopDetectedException>()(
    "LoopDetectedException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(508),
  ).pipe(C.withServerError) {}
export class RequestEntityTooLargeException
  extends /*@__PURE__*/ S.TaggedError<RequestEntityTooLargeException>()(
    "RequestEntityTooLargeException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(413),
  ).pipe(C.withBadRequestError) {}
export class ServiceUnavailableException
  extends /*@__PURE__*/ S.TaggedError<ServiceUnavailableException>()(
    "ServiceUnavailableException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({
        identifier: "ServiceUnavailableReason",
      }),
      extension: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(503), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({ identifier: "ThrottlingReason" }),
      retryAfterSeconds: /*@__PURE__*/ S.optional(S.Number).pipe(
        /*@__PURE__*/ T.HttpHeader("Retry-After"),
      ),
      extension: S.String,
    },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.HttpError(429),
      /*@__PURE__*/ T.Retryable({ throttling: true }),
    ),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class UpgradeRequiredException
  extends /*@__PURE__*/ S.TaggedError<UpgradeRequiredException>()(
    "UpgradeRequiredException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({
        identifier: "UpgradeRequiredReason",
      }),
      extension: S.String,
      version: S.String,
    },
    /*@__PURE__*/ T.HttpError(426),
  ) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({
        identifier: "ValidationExceptionReason",
      }),
      errors: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => __S(26, __c1, 10)).annotate({
          identifier: "ValidationErrors",
        }),
      ),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type Identifier = string;
export type ConfigurationIdentifier = string;
export interface GetConfigurationRequest {
  application: string;
  environment: string;
  configuration: string;
}
export type ConfigurationContent = Uint8Array;
export interface GetConfigurationResponse {
  content: Uint8Array;
  contentType: string;
  revision: string;
  versionLabel?: string | undefined;
}
export type FlagKey = string;
export type RequestContextKey = string;
export type RequestContextValue = string;
export type RequestContext = { [key: string]: string | undefined };
export interface GetFlagRequest {
  application: string;
  environment: string;
  configuration: string;
  flag: string;
  context?: { [key: string]: string | undefined } | undefined;
}
export type FlagAttributeKey = string;
export type FlagAttributeStringList = string[];
export type FlagAttributeNumberList = number[];
export type FlagAttributeValue =
  | {
      string: string;
      number?: undefined;
      boolean?: undefined;
      stringList?: undefined;
      numberList?: undefined;
    }
  | {
      string?: undefined;
      number: number;
      boolean?: undefined;
      stringList?: undefined;
      numberList?: undefined;
    }
  | {
      string?: undefined;
      number?: undefined;
      boolean: boolean;
      stringList?: undefined;
      numberList?: undefined;
    }
  | {
      string?: undefined;
      number?: undefined;
      boolean?: undefined;
      stringList: string[];
      numberList?: undefined;
    }
  | {
      string?: undefined;
      number?: undefined;
      boolean?: undefined;
      stringList?: undefined;
      numberList: number[];
    };
export type FlagAttributes = { [key: string]: FlagAttributeValue | undefined };
export interface GetFlagResponse {
  enabled: boolean;
  variant?: string | undefined;
  attributes?: { [key: string]: FlagAttributeValue | undefined } | undefined;
}
export type AccessDeniedReason =
  | "MISSING_AUTHENTICATION"
  | "SIGNATURE_EXPIRED"
  | "UNKNOWN_ACCESS_KEY"
  | "IAM_CREDENTIAL_USED"
  | "SIGNATURE_MISMATCH"
  | "ACCESS_DENIED_BY_REMOTE"
  | (string & {});
export type BadGatewayReason =
  | "PROFILE_NOT_FOUND"
  | "PROFILE_ACCESS_DENIED"
  | "PROFILE_RETRIEVAL_THROTTLED"
  | "PROFILE_RETRIEVAL_FAILED"
  | "PROFILE_UNREADABLE"
  | "EXTENSION_INVALID_RESPONSE"
  | "EXTENSION_CRASHED"
  | "EXTENSION_INITIALIZE_FAILED"
  | "EXTENSION_UNREADABLE"
  | "EXTENSION_LOAD_FAILED"
  | "REMOTE_UNREACHABLE"
  | (string & {});
export type ServiceUnavailableReason =
  | "PROFILE_LOADING"
  | "EXTENSION_LOADING"
  | "EXTENSION_REMOVED"
  | "EXTENSION_RELOADED"
  | "EXTENSION_EXITED"
  | "RUNTIME_SHUTTING_DOWN"
  | "SECRET_KEY_UNAVAILABLE"
  | (string & {});
export type ThrottlingReason = "THROTTLED_BY_RUNTIME" | "THROTTLED_BY_REMOTE" | (string & {});
export type UpgradeRequiredReason =
  | "EXTENSION_REQUIRES_RUNTIME_UPGRADE"
  | "AUTHENTICATION_REQUIRES_RUNTIME_UPGRADE"
  | (string & {});
export type ValidationExceptionReason =
  | "FIELD_VALIDATION_FAILED"
  | "CANNOT_PARSE"
  | "UNKNOWN_OPERATION"
  | (string & {});
export interface TypeConstraint {
  expected: string;
}
export interface LengthConstraint {
  min?: number | undefined;
  max?: number | undefined;
  tested: number;
}
export interface RangeConstraint {
  min?: number | undefined;
  max?: number | undefined;
}
export interface PatternConstraint {
  pattern: string;
}
export type AllowedValues = string[];
export interface EnumConstraint {
  allowed: string[];
}
export type Constraint =
  | {
      required: boolean;
      type?: undefined;
      length?: undefined;
      range?: undefined;
      pattern?: undefined;
      enum?: undefined;
      union?: undefined;
    }
  | {
      required?: undefined;
      type: TypeConstraint;
      length?: undefined;
      range?: undefined;
      pattern?: undefined;
      enum?: undefined;
      union?: undefined;
    }
  | {
      required?: undefined;
      type?: undefined;
      length: LengthConstraint;
      range?: undefined;
      pattern?: undefined;
      enum?: undefined;
      union?: undefined;
    }
  | {
      required?: undefined;
      type?: undefined;
      length?: undefined;
      range: RangeConstraint;
      pattern?: undefined;
      enum?: undefined;
      union?: undefined;
    }
  | {
      required?: undefined;
      type?: undefined;
      length?: undefined;
      range?: undefined;
      pattern: PatternConstraint;
      enum?: undefined;
      union?: undefined;
    }
  | {
      required?: undefined;
      type?: undefined;
      length?: undefined;
      range?: undefined;
      pattern?: undefined;
      enum: EnumConstraint;
      union?: undefined;
    }
  | {
      required?: undefined;
      type?: undefined;
      length?: undefined;
      range?: undefined;
      pattern?: undefined;
      enum?: undefined;
      union: boolean;
    };
export interface FieldConstraint {
  field: string;
  value?: string | undefined;
  constraint: Constraint;
}
export interface SemanticError {
  problem: string;
  item?: string | undefined;
  value?: string | undefined;
}
export type ValidationError =
  | { fieldConstraint: FieldConstraint; semanticError?: undefined }
  | { fieldConstraint?: undefined; semanticError: SemanticError };
export type ValidationErrors = ValidationError[];
export type GetConfigurationError =
  | AccessDeniedException
  | BadGatewayException
  | InternalServerException
  | LoopDetectedException
  | RequestEntityTooLargeException
  | ServiceUnavailableException
  | ThrottlingException
  | UpgradeRequiredException
  | ValidationException
  | CommonErrors;
/**
 * Returns the latest deployed configuration for an application, environment, and configuration
 * profile, served from the Extension's local cache. The Extension keeps the cache current by polling
 * AWS AppConfig in the background, so repeated calls don't call AWS AppConfig.
 */
export const getConfiguration: API.OperationMethod<
  GetConfigurationRequest & RegionInput,
  GetConfigurationResponse,
  GetConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c2, 0) as any as S.Schema<GetConfigurationRequest>,
  output: __S(33, __c2, 1) as any as S.Schema<GetConfigurationResponse>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    BadGatewayException,
    InternalServerException,
    LoopDetectedException,
    RequestEntityTooLargeException,
    ServiceUnavailableException,
    ThrottlingException,
    UpgradeRequiredException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetConfiguration",
  telemetry: TELEMETRY,
  span: "GetConfiguration",
}));

export type GetFlagError =
  | AccessDeniedException
  | BadGatewayException
  | InternalServerException
  | LoopDetectedException
  | RequestEntityTooLargeException
  | ServiceUnavailableException
  | ThrottlingException
  | UpgradeRequiredException
  | ValidationException
  | CommonErrors;
/**
 * Returns one flag of a feature flag configuration profile from the Extension's local cache. For a
 * profile with variants, the flag's rules are evaluated locally against the request context.
 */
export const getFlag: API.OperationMethod<
  GetFlagRequest & RegionInput,
  GetFlagResponse,
  GetFlagError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1, __c0, 1) as any as S.Schema<GetFlagRequest>,
  output: __S(5, __c0, 5) as any as S.Schema<GetFlagResponse>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    BadGatewayException,
    InternalServerException,
    LoopDetectedException,
    RequestEntityTooLargeException,
    ServiceUnavailableException,
    ThrottlingException,
    UpgradeRequiredException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetFlag",
  telemetry: TELEMETRY,
  span: "GetFlag",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
    case 1:
      return S.suspend(() =>
        S.Struct({
          application: S.String,
          environment: S.String,
          configuration: S.String,
          flag: S.String,
          context: S.optional(__S(0, __c0, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetFlagRequest" });
    case 2:
      return S.Array(S.Number);
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ string: S.String }),
        /*@__PURE__*/ S.Struct({ number: S.Number }),
        /*@__PURE__*/ S.Struct({ boolean: S.Boolean }),
        /*@__PURE__*/ S.Struct({ stringList: __S(16, __c1, 0) }),
        /*@__PURE__*/ S.Struct({ numberList: __S(2, __c0, 2) }),
      ]);
    case 4:
      return S.Record(S.String, /*@__PURE__*/ __S(3, __c0, 3).pipe(S.optional));
    case 5:
      return S.suspend(() =>
        S.Struct({
          enabled: S.Boolean,
          variant: S.optional(S.String),
          attributes: S.optional(__S(4, __c0, 4)),
        }),
      ).annotate({ identifier: "GetFlagResponse" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() => S.Struct({ expected: S.String })).annotate({
        identifier: "TypeConstraint",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({ min: S.optional(S.Number), max: S.optional(S.Number), tested: S.Number }),
      ).annotate({ identifier: "LengthConstraint" });
    case 3:
      return S.suspend(() =>
        S.Struct({ min: S.optional(S.Number), max: S.optional(S.Number) }),
      ).annotate({ identifier: "RangeConstraint" });
    case 4:
      return S.suspend(() => S.Struct({ pattern: S.String })).annotate({
        identifier: "PatternConstraint",
      });
    case 5:
      return S.suspend(() => S.Struct({ allowed: __S(16, __c1, 0) })).annotate({
        identifier: "EnumConstraint",
      });
    case 6:
      return S.Union([
        /*@__PURE__*/ S.Struct({ required: S.Boolean }),
        /*@__PURE__*/ S.Struct({ type: __S(17, __c1, 1) }),
        /*@__PURE__*/ S.Struct({ length: __S(18, __c1, 2) }),
        /*@__PURE__*/ S.Struct({ range: __S(19, __c1, 3) }),
        /*@__PURE__*/ S.Struct({ pattern: __S(20, __c1, 4) }),
        /*@__PURE__*/ S.Struct({ enum: __S(21, __c1, 5) }),
        /*@__PURE__*/ S.Struct({ union: S.Boolean }),
      ]);
    case 7:
      return S.suspend(() =>
        S.Struct({ field: S.String, value: S.optional(S.String), constraint: __S(22, __c1, 6) }),
      ).annotate({ identifier: "FieldConstraint" });
    case 8:
      return S.suspend(() =>
        S.Struct({ problem: S.String, item: S.optional(S.String), value: S.optional(S.String) }),
      ).annotate({ identifier: "SemanticError" });
    case 9:
      return S.Union([
        /*@__PURE__*/ S.Struct({ fieldConstraint: __S(23, __c1, 7) }),
        /*@__PURE__*/ S.Struct({ semanticError: __S(24, __c1, 8) }),
      ]);
    case 10:
      return S.Array(__S(25, __c1, 9));
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ application: S.String, environment: S.String, configuration: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetConfigurationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          content: T.Blob,
          contentType: S.String,
          revision: S.String,
          versionLabel: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetConfigurationResponse" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
