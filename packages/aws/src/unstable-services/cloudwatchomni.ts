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
  sdkId: "CloudWatchOmni",
  serviceShapeName: "CloudWatchOmniFrontend",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "cloudwatch" });
const ver = /*@__PURE__*/ T.ServiceVersion("2025-01-01");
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
              `https://cloudwatch-omni-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return e(
            `https://cloudwatch-omni.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://cloudwatch-omni.{R}.api.aws","properties":{},"headers":{}}',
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
  prefix: "CloudWatchOmni",
  service: "CloudWatchOmni",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      errorCode: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      errorCode: /*@__PURE__*/ S.optional(S.String),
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
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      errorCode: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export interface IntelligenceTimeRange {
  start?: Date | undefined;
  end?: Date | undefined;
}
export type ServiceName = string;
export type IntelligenceServiceNameList = string[];
export type AnomalySignalType = "logs" | "metrics" | "traces" | (string & {});
export type AnomalySignalTypeList = AnomalySignalType[];
export type PaginationToken = string;
export type Severity = "info" | "low" | "medium" | "high" | "critical" | (string & {});
export type SourceAccountIdList = string[];
export type AnomalyId = string;
export type AnomalyIdList = string[];
export interface ListAnomaliesInput {
  timeRange?: IntelligenceTimeRange | undefined;
  services?: string[] | undefined;
  signalTypes?: AnomalySignalType[] | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  severity?: Severity | undefined;
  sourceAccountId?: string[] | undefined;
  anomalyIds?: string[] | undefined;
}
export type AnomalyDescription = redacted.Redacted<string>;
export type AnomalyDetails = { [key: string]: redacted.Redacted<string> | undefined };
export type NodeType = "SERVICE" | "RESOURCE" | "REMOTE_SERVICE" | (string & {});
export type MeasurementQuantity = string;
export type MeasurementStatistic = string;
export type MeasurementUnit = string;
export type MeasurementTransform = string;
export interface EvidenceMeasurement {
  quantity?: string | undefined;
  statistic?: string | undefined;
  unit?: string | undefined;
  transform?: string | undefined;
  currentValue?: number | undefined;
  expectedValue?: number | undefined;
  expectedLower?: number | undefined;
  expectedUpper?: number | undefined;
  threshold?: number | undefined;
  sampleCount?: number | undefined;
  periodMinutes?: number | undefined;
  baselineIsNew?: boolean | undefined;
}
export type EvidenceSource = string;
export type ContributorDimension = string;
export type ContributorName = redacted.Redacted<string>;
export interface TopContributor {
  dimension?: string | undefined;
  name?: redacted.Redacted<string> | undefined;
  share?: number | undefined;
}
export type TopContributorList = TopContributor[];
export type TelemetrySampleText = redacted.Redacted<string>;
export interface TelemetrySample {
  recordedAt?: Date | undefined;
  message: redacted.Redacted<string>;
}
export type TelemetrySampleList = TelemetrySample[];
export interface LogEvidenceDetails {
  statusClass?: redacted.Redacted<string> | undefined;
  statusCodeField?: redacted.Redacted<string> | undefined;
}
export interface MetricSignalLoss {
  lastReportedAt?: Date | undefined;
  missingMinutes?: number | undefined;
  lastValue?: number | undefined;
}
export interface MetricSignalOnset {
  firstValue?: number | undefined;
  absentMinutes?: number | undefined;
}
export interface MetricCountDrop {
  zeroCount?: number | undefined;
  tailProbability?: number | undefined;
}
export interface MetricEvidenceDetails {
  signalLoss?: MetricSignalLoss | undefined;
  signalOnset?: MetricSignalOnset | undefined;
  countDrop?: MetricCountDrop | undefined;
}
export type ToolName = redacted.Redacted<string>;
export type ToolNameList = redacted.Redacted<string>[];
export interface TraceEvidenceDetails {
  errorCount?: number | undefined;
  alarmedTools?: Array<redacted.Redacted<string>> | undefined;
  alarmedToolsOmitted?: number | undefined;
}
export type EvidenceDetails =
  | { log: LogEvidenceDetails; metric?: undefined; trace?: undefined }
  | { log?: undefined; metric: MetricEvidenceDetails; trace?: undefined }
  | { log?: undefined; metric?: undefined; trace: TraceEvidenceDetails };
export interface Evidence {
  startedAt?: Date | undefined;
  endedAt?: Date | undefined;
  measurement?: EvidenceMeasurement | undefined;
  detector?: redacted.Redacted<string> | undefined;
  source?: redacted.Redacted<string> | undefined;
  sampledFraction?: number | undefined;
  topContributors?: TopContributor[] | undefined;
  omittedContributors?: number | undefined;
  telemetrySamples?: TelemetrySample[] | undefined;
  signalDetails?: EvidenceDetails | undefined;
}
export type EvidenceList = Evidence[];
export interface Anomaly {
  anomalyId: string;
  service: string;
  signalType: AnomalySignalType;
  anomalyType?: string | undefined;
  severity?: Severity | undefined;
  description?: redacted.Redacted<string> | undefined;
  lastSeenAt?: Date | undefined;
  firstSeenAt?: Date | undefined;
  details?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  title?: redacted.Redacted<string> | undefined;
  occurrenceCount?: number | undefined;
  sourceAccountId?: string | undefined;
  sourceRegion?: string | undefined;
  nodeId?: string | undefined;
  nodeType?: NodeType | undefined;
  cloudProvider?: string | undefined;
  evidenceSamples?: Evidence[] | undefined;
}
export type AnomalyList = Anomaly[];
export interface ListAnomaliesOutput {
  items: Anomaly[];
  nextToken?: string | undefined;
}
export type ObservationStatus = "ACTIVE" | "INACTIVE" | (string & {});
export type ObservationStatusList = ObservationStatus[];
export type ObservationSeverity = "LOW" | "MEDIUM" | "HIGH" | (string & {});
export type ObservationSeverityList = ObservationSeverity[];
export interface ObservationFilters {
  status?: ObservationStatus[] | undefined;
  severity?: ObservationSeverity[] | undefined;
  services?: string[] | undefined;
  timeRange?: IntelligenceTimeRange | undefined;
}
export type ObservationId = string;
export type ObservationIdList = string[];
export interface ListObservationsInput {
  filters?: ObservationFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  observationIds?: string[] | undefined;
}
export type AccountId = string;
export type ObservationTitle = redacted.Redacted<string>;
export type ObservationSummaryText = redacted.Redacted<string>;
export type ObservationReasoning = redacted.Redacted<string>;
export type ObservationAnomalyList = redacted.Redacted<string>[];
export interface ObservationNode {
  name: string;
  nodeType: NodeType;
  accountId: string;
  sourceAccountId?: string | undefined;
  region: string;
  cloudProvider: string;
  nodeId?: string | undefined;
}
export type ObservationNodeList = ObservationNode[];
export type RelatedChangeId = string;
export type RelatedChangeType = "DEPLOY" | "CONFIG_CHANGE" | (string & {});
export type RelatedChangeSource = string;
export type RelatedChangeSummary = redacted.Redacted<string>;
export interface RelatedChange {
  changeId: string;
  changedAt: Date;
  type: RelatedChangeType;
  source: string;
  summary: redacted.Redacted<string>;
  node: ObservationNode;
}
export type RelatedChangeList = RelatedChange[];
export interface Observation {
  observationId: string;
  accountId: string;
  title: redacted.Redacted<string>;
  summary: redacted.Redacted<string>;
  severity: ObservationSeverity;
  status: ObservationStatus;
  reasoning: redacted.Redacted<string>;
  anomalies: redacted.Redacted<string>[];
  affectedNodes?: ObservationNode[] | undefined;
  relatedChanges?: RelatedChange[] | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export type ObservationList = Observation[];
export interface ListObservationsOutput {
  items: Observation[];
  nextToken?: string | undefined;
}
export type FeedbackText = redacted.Redacted<string>;
export interface SubmitFeedbackInput {
  text: redacted.Redacted<string>;
}
export interface SubmitFeedbackOutput {}
export type ListAnomaliesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * This operation is part of Observations, which is in preview release for Amazon CloudWatch
 * Omni and is subject to change.
 *
 * Retrieves the anomalies matching the given filters.
 */
export const listAnomalies: API.PaginatedOperationMethod<
  ListAnomaliesInput & RegionInput,
  ListAnomaliesOutput,
  ListAnomaliesError,
  Credentials | HttpClient.HttpClient,
  Anomaly
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<ListAnomaliesInput>,
  output: __S(18, __c0, 18) as any as S.Schema<ListAnomaliesOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAnomalies",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAnomalies",
})) as any;

export type ListObservationsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * This operation is part of Observations, which is in preview release for Amazon CloudWatch
 * Omni and is subject to change.
 *
 * Lists observations matching the given filters.
 */
export const listObservations: API.PaginatedOperationMethod<
  ListObservationsInput & RegionInput,
  ListObservationsOutput,
  ListObservationsError,
  Credentials | HttpClient.HttpClient,
  Observation
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(66, __c2, 2) as any as S.Schema<ListObservationsInput>,
  output: __S(73, __c2, 9) as any as S.Schema<ListObservationsOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListObservations",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListObservations",
})) as any;

export type SubmitFeedbackError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * This operation is in preview release for Amazon CloudWatch Omni and is subject to change.
 *
 * Sends feedback about the CloudWatch Omni observability experience. Describe what was
 * helpful, wrong, or missing in the `text` member. The feedback is recorded against the
 * calling account, which is taken from the caller's identity rather than from the request.
 */
export const submitFeedback: API.OperationMethod<
  SubmitFeedbackInput & RegionInput,
  SubmitFeedbackOutput,
  SubmitFeedbackError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c3, 0) as any as S.Schema<SubmitFeedbackInput>,
  output: __S(97, __c3, 1) as any as S.Schema<SubmitFeedbackOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SubmitFeedback",
  telemetry: TELEMETRY,
  span: "SubmitFeedback",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          timeRange: S.optional(__S(32, __c1, 0)),
          services: S.optional(__S(33, __c1, 1)),
          signalTypes: S.optional(__S(34, __c1, 2)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          severity: S.optional(S.String),
          sourceAccountId: S.optional(__S(33, __c1, 1)),
          anomalyIds: S.optional(__S(33, __c1, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAnomaliesInput" });
    case 1:
      return S.Record(S.String, /*@__PURE__*/ SensitiveString.pipe(S.optional));
    case 2:
      return S.suspend(() =>
        S.Struct({
          quantity: S.optional(S.String),
          statistic: S.optional(S.String),
          unit: S.optional(S.String),
          transform: S.optional(S.String),
          currentValue: S.optional(S.Number),
          expectedValue: S.optional(S.Number),
          expectedLower: S.optional(S.Number),
          expectedUpper: S.optional(S.Number),
          threshold: S.optional(S.Number),
          sampleCount: S.optional(S.Number),
          periodMinutes: S.optional(S.Number),
          baselineIsNew: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "EvidenceMeasurement" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          dimension: S.optional(S.String),
          name: S.optional(SensitiveString),
          share: S.optional(S.Number),
        }),
      ).annotate({ identifier: "TopContributor" });
    case 4:
      return S.Array(__S(3, __c0, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          recordedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          message: SensitiveString,
        }),
      ).annotate({ identifier: "TelemetrySample" });
    case 6:
      return S.Array(__S(5, __c0, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          statusClass: S.optional(SensitiveString),
          statusCodeField: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "LogEvidenceDetails" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          lastReportedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          missingMinutes: S.optional(S.Number),
          lastValue: S.optional(S.Number),
        }),
      ).annotate({ identifier: "MetricSignalLoss" });
    case 9:
      return S.suspend(() =>
        S.Struct({ firstValue: S.optional(S.Number), absentMinutes: S.optional(S.Number) }),
      ).annotate({ identifier: "MetricSignalOnset" });
    case 10:
      return S.suspend(() =>
        S.Struct({ zeroCount: S.optional(S.Number), tailProbability: S.optional(S.Number) }),
      ).annotate({ identifier: "MetricCountDrop" });
    case 11:
      return S.suspend(() =>
        S.Struct({
          signalLoss: S.optional(__S(8, __c0, 8)),
          signalOnset: S.optional(__S(9, __c0, 9)),
          countDrop: S.optional(__S(10, __c0, 10)),
        }),
      ).annotate({ identifier: "MetricEvidenceDetails" });
    case 12:
      return S.suspend(() =>
        S.Struct({
          errorCount: S.optional(S.Number),
          alarmedTools: S.optional(S.Array(SensitiveString)),
          alarmedToolsOmitted: S.optional(S.Number),
        }),
      ).annotate({ identifier: "TraceEvidenceDetails" });
    case 13:
      return S.Union([
        /*@__PURE__*/ S.Struct({ log: __S(7, __c0, 7) }),
        /*@__PURE__*/ S.Struct({ metric: __S(11, __c0, 11) }),
        /*@__PURE__*/ S.Struct({ trace: __S(12, __c0, 12) }),
      ]);
    case 14:
      return S.suspend(() =>
        S.Struct({
          startedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          endedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          measurement: S.optional(__S(2, __c0, 2)),
          detector: S.optional(SensitiveString),
          source: S.optional(SensitiveString),
          sampledFraction: S.optional(S.Number),
          topContributors: S.optional(__S(4, __c0, 4)),
          omittedContributors: S.optional(S.Number),
          telemetrySamples: S.optional(__S(6, __c0, 6)),
          signalDetails: S.optional(__S(13, __c0, 13)),
        }),
      ).annotate({ identifier: "Evidence" });
    case 15:
      return S.Array(__S(14, __c0, 14));
    case 16:
      return S.suspend(() =>
        S.Struct({
          anomalyId: S.String,
          service: S.String,
          signalType: S.String,
          anomalyType: S.optional(S.String),
          severity: S.optional(S.String),
          description: S.optional(SensitiveString),
          lastSeenAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          firstSeenAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          details: S.optional(__S(1, __c0, 1)),
          title: S.optional(SensitiveString),
          occurrenceCount: S.optional(S.Number),
          sourceAccountId: S.optional(S.String),
          sourceRegion: S.optional(S.String),
          nodeId: S.optional(S.String),
          nodeType: S.optional(S.String),
          cloudProvider: S.optional(S.String),
          evidenceSamples: S.optional(__S(15, __c0, 15)),
        }),
      ).annotate({ identifier: "Anomaly" });
    case 17:
      return S.Array(__S(16, __c0, 16));
    case 18:
      return S.suspend(() =>
        S.Struct({ items: __S(17, __c0, 17), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAnomaliesOutput" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          start: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          end: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "IntelligenceTimeRange" });
    case 1:
      return S.Array(S.String);
    case 2:
      return S.Array(S.String);
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.Array(SensitiveString);
    case 1:
      return S.suspend(() =>
        S.Struct({
          status: S.optional(__S(34, __c1, 2)),
          severity: S.optional(__S(34, __c1, 2)),
          services: S.optional(__S(33, __c1, 1)),
          timeRange: S.optional(__S(32, __c1, 0)),
        }),
      ).annotate({ identifier: "ObservationFilters" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          filters: S.optional(__S(65, __c2, 1)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          observationIds: S.optional(__S(33, __c1, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListObservationsInput" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          nodeType: S.String,
          accountId: S.String,
          sourceAccountId: S.optional(S.String),
          region: S.String,
          cloudProvider: S.String,
          nodeId: S.optional(S.String),
        }),
      ).annotate({ identifier: "ObservationNode" });
    case 4:
      return S.Array(__S(67, __c2, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          changeId: S.String,
          changedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          type: S.String,
          source: S.String,
          summary: SensitiveString,
          node: __S(67, __c2, 3),
        }),
      ).annotate({ identifier: "RelatedChange" });
    case 6:
      return S.Array(__S(69, __c2, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          observationId: S.String,
          accountId: S.String,
          title: SensitiveString,
          summary: SensitiveString,
          severity: S.String,
          status: S.String,
          reasoning: SensitiveString,
          anomalies: __S(64, __c2, 0),
          affectedNodes: S.optional(__S(68, __c2, 4)),
          relatedChanges: S.optional(__S(70, __c2, 6)),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "Observation" });
    case 8:
      return S.Array(__S(71, __c2, 7));
    case 9:
      return S.suspend(() =>
        S.Struct({ items: __S(72, __c2, 8), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListObservationsOutput" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ text: SensitiveString }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "SubmitFeedbackInput" });
    case 1:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "SubmitFeedbackOutput" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
