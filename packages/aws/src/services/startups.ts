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
const svc = /*@__PURE__*/ T.AwsApiService({ sdkId: "Startups", serviceShapeName: "Startups" });
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "startups" });
const ver = /*@__PURE__*/ T.ServiceVersion("2026-05-15");
const proto = /*@__PURE__*/ T.SmithyProtocolsRpcv2Cbor();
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
              `https://startups-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return e(
            `https://startups.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://startups.{R}.api.aws","properties":{},"headers":{}}',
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
  prefix: "Startups",
  service: "Startups",
  templates: false,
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
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      retryAfterSeconds: /*@__PURE__*/ S.optional(S.Number),
    },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(500), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      retryAfterSeconds: /*@__PURE__*/ S.optional(S.Number),
    },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.HttpError(429),
      /*@__PURE__*/ T.Retryable({ throttling: true }),
    ),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export interface GetSpendSummaryRequest {}
export type CurrencyUnit = "USD" | (string & {});
export type Iso8601Date = string;
export type CurrencyAmount = string;
export interface SpendSummaryCreditsResult {
  balance: string;
  estimatedExhaustionDate?: string | undefined;
}
export type SpendSummaryErrorCode =
  | "ACCESS_DENIED"
  | "DATA_UNAVAILABLE"
  | "INTERNAL_ERROR"
  | "THROTTLED"
  | (string & {});
export type SpendSummaryErrorMessage = string;
export interface SpendSummaryError {
  code: SpendSummaryErrorCode;
  message: string;
}
export type SpendSummaryCredits =
  | { result: SpendSummaryCreditsResult; error?: undefined }
  | { result?: undefined; error: SpendSummaryError };
export type SpendSummaryServiceName = string;
export type SpendSummaryCostBreakdownServices = { [key: string]: string | undefined };
export interface SpendSummaryCostBreakdownEntry {
  start: string;
  end: string;
  services: { [key: string]: string | undefined };
}
export type SpendSummaryCostBreakdown = SpendSummaryCostBreakdownEntry[];
export interface SpendSummaryCostResult {
  lastMonth: string;
  lastThirtyDayAverage: string;
  lastThirtyDayServiceBreakdown: { [key: string]: string | undefined };
  monthToDate: string;
  weeklyBreakdown: SpendSummaryCostBreakdownEntry[];
}
export type SpendSummaryCost =
  | { result: SpendSummaryCostResult; error?: undefined }
  | { result?: undefined; error: SpendSummaryError };
export interface SpendSummaryForecastResult {
  currentMonth: string;
  nextMonth: string;
}
export type SpendSummaryForecast =
  | { result: SpendSummaryForecastResult; error?: undefined }
  | { result?: undefined; error: SpendSummaryError };
export interface GetSpendSummaryOutput {
  currencyUnit: CurrencyUnit;
  asOfDate: string;
  credits: SpendSummaryCredits;
  cost: SpendSummaryCost;
  forecast: SpendSummaryForecast;
}
export type GetSpendSummaryError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | CommonErrors;
/**
 * A startup-centric summary of the key spend metrics for your account
 */
export const getSpendSummary: API.OperationMethod<
  GetSpendSummaryRequest & RegionInput,
  GetSpendSummaryOutput,
  GetSpendSummaryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<GetSpendSummaryRequest>,
  output: __S(11, __c0, 11) as any as S.Schema<GetSpendSummaryOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSpendSummary",
  telemetry: TELEMETRY,
  span: "GetSpendSummary",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules, T.UnitInput()),
        ),
      ).annotate({ identifier: "GetSpendSummaryRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ balance: S.String, estimatedExhaustionDate: S.optional(S.String) }),
      ).annotate({ identifier: "SpendSummaryCreditsResult" });
    case 2:
      return S.suspend(() => S.Struct({ code: S.String, message: S.String })).annotate({
        identifier: "SpendSummaryError",
      });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ result: __S(1, __c0, 1) }),
        /*@__PURE__*/ S.Struct({ error: __S(2, __c0, 2) }),
      ]);
    case 4:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
    case 5:
      return S.suspend(() =>
        S.Struct({ start: S.String, end: S.String, services: __S(4, __c0, 4) }),
      ).annotate({ identifier: "SpendSummaryCostBreakdownEntry" });
    case 6:
      return S.Array(__S(5, __c0, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          lastMonth: S.String,
          lastThirtyDayAverage: S.String,
          lastThirtyDayServiceBreakdown: __S(4, __c0, 4),
          monthToDate: S.String,
          weeklyBreakdown: __S(6, __c0, 6),
        }),
      ).annotate({ identifier: "SpendSummaryCostResult" });
    case 8:
      return S.Union([
        /*@__PURE__*/ S.Struct({ result: __S(7, __c0, 7) }),
        /*@__PURE__*/ S.Struct({ error: __S(2, __c0, 2) }),
      ]);
    case 9:
      return S.suspend(() => S.Struct({ currentMonth: S.String, nextMonth: S.String })).annotate({
        identifier: "SpendSummaryForecastResult",
      });
    case 10:
      return S.Union([
        /*@__PURE__*/ S.Struct({ result: __S(9, __c0, 9) }),
        /*@__PURE__*/ S.Struct({ error: __S(2, __c0, 2) }),
      ]);
    case 11:
      return S.suspend(() =>
        S.Struct({
          currencyUnit: S.String,
          asOfDate: S.String,
          credits: __S(3, __c0, 3),
          cost: __S(8, __c0, 8),
          forecast: __S(10, __c0, 10),
        }),
      ).annotate({ identifier: "GetSpendSummaryOutput" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
