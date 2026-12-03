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
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()(
    "ConflictException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      conflictType: /*@__PURE__*/ S.optional(S.String),
      resourceId: /*@__PURE__*/ S.optional(S.String),
      resourceType: /*@__PURE__*/ S.optional(S.String),
      errorCode: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      errorCode: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(500), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class PolicyTooLargeException
  extends /*@__PURE__*/ S.TaggedError<PolicyTooLargeException>()(
    "PolicyTooLargeException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      resourceType: /*@__PURE__*/ S.optional(S.String),
      resourceId: /*@__PURE__*/ S.optional(S.String),
      errorCode: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withBadRequestError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(402),
  ).pipe(C.withQuotaError) {}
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
export type SpaceId = string;
export type SloId = string;
export type SloReportIdList = string[];
export interface SloReportBurnRateInput {
  windowMinutes?: number | undefined;
}
export interface BatchGetOmniSloReportInput {
  spaceId: string;
  sloIds: string[];
  burnRate?: SloReportBurnRateInput | undefined;
}
export type SloState = "OK" | "WARNING" | "CRITICAL" | "NODATA" | (string & {});
export type SloNoDataReason = string;
export interface SloReportState {
  value: SloState;
  noDataReason?: string | undefined;
  transitionedAt?: Date | undefined;
}
export interface SloReportBurnRate {
  windowMinutes: number;
  value?: number | undefined;
  estimatedExhaustionTime?: Date | undefined;
}
export interface SloReport {
  sloId: string;
  state: SloReportState;
  measuredAt: Date;
  attainment?: number | undefined;
  errorBudgetConsumedRatio?: number | undefined;
  burnRate?: SloReportBurnRate | undefined;
}
export type SloReportList = SloReport[];
export type SloReportErrorCode = "NOT_FOUND" | (string & {});
export interface SloReportError {
  sloId: string;
  errorCode: SloReportErrorCode;
  message: string;
}
export type SloReportErrorList = SloReportError[];
export interface BatchGetOmniSloReportOutput {
  reports: SloReport[];
  errors: SloReportError[];
}
export type ExperimentId = string;
export type ExperimentRunId = string;
export interface CompleteExperimentRunInput {
  experimentId: string;
  runId: string;
}
export type ExperimentRunSource = "REPORTED" | "HOSTED" | (string & {});
export type ExperimentRunStatus =
  | "RUNNING"
  | "STOPPING"
  | "COMPLETED"
  | "DID_NOT_FINISH"
  | (string & {});
export type ExperimentRunStatusReason =
  | "STOPPED"
  | "RUNNER_FAILED"
  | "RESULTS_WRITE_DENIED"
  | "INTERNAL_ERROR"
  | "RESULTS_WRITE_FAILED"
  | (string & {});
export type DetailText = string | redacted.Redacted<string>;
export type ProducerKind = "SDK" | "CUSTOM" | (string & {});
export interface ExperimentProducer {
  kind: ProducerKind;
  name: string;
  version?: string | undefined;
  externalId?: string | undefined;
}
export type RequestTemplate = string | redacted.Redacted<string>;
export interface AgentCoreRuntimeTarget {
  endpointArn: string;
  requestTemplate?: string | redacted.Redacted<string> | undefined;
  version?: string | undefined;
}
export interface HttpsEndpointTarget {
  url?: string | undefined;
  version?: string | undefined;
}
export interface CustomTarget {
  version?: string | undefined;
  endpoint?: string | undefined;
}
export type TargetConfig =
  | { agentCoreRuntime: AgentCoreRuntimeTarget; httpsEndpoint?: undefined; custom?: undefined }
  | { agentCoreRuntime?: undefined; httpsEndpoint: HttpsEndpointTarget; custom?: undefined }
  | { agentCoreRuntime?: undefined; httpsEndpoint?: undefined; custom: CustomTarget };
export interface LatestPassedFilter {
  endpointArn?: string | undefined;
}
export type ControlSource =
  | { target: TargetConfig; runId?: undefined; latestPassed?: undefined }
  | { target?: undefined; runId: string; latestPassed?: undefined }
  | { target?: undefined; runId?: undefined; latestPassed: LatestPassedFilter };
export type RunRole = "TARGET" | "CONTROL" | (string & {});
export type DatasetSourceType = "AGENTCORE" | "FILE" | "OTHER" | (string & {});
export interface ExperimentRunDataset {
  source: DatasetSourceType;
  id?: string | undefined;
  name?: string | undefined;
  version?: string | undefined;
  caseCount?: number | undefined;
  contentHash?: string | undefined;
}
export type EvaluatorIdentifier = string;
export type RatingScale = "NUMERIC" | "CATEGORICAL" | (string & {});
export type ScoreDirection = "HIGHER_IS_BETTER" | "LOWER_IS_BETTER" | (string & {});
export interface ExperimentEvaluator {
  evaluatorId: string;
  ratingScale?: RatingScale | undefined;
  scoreDirection?: ScoreDirection | undefined;
}
export type ExperimentEvaluatorList = ExperimentEvaluator[];
export type RuleSource = "FILE" | "INLINE" | (string & {});
export type EvaluatorLabel = string | redacted.Redacted<string>;
export type PassLabelList = (string | redacted.Redacted<string>)[];
export type RuleThreshold =
  | { minScore: number; maxScore?: undefined; passLabels?: undefined }
  | { minScore?: undefined; maxScore: number; passLabels?: undefined }
  | {
      minScore?: undefined;
      maxScore?: undefined;
      passLabels: (string | redacted.Redacted<string>)[];
    };
export interface EvaluatorCriterion {
  evaluatorId: string;
  threshold: RuleThreshold;
}
export type CaseCriterion = { evaluator: EvaluatorCriterion };
export type CaseCriterionList = CaseCriterion[];
export interface EvaluatorRef {
  evaluatorId: string;
}
export type RunMetric =
  | {
      passRate: Record<string, never>;
      notScoredRate?: undefined;
      evaluatorAverage?: undefined;
      regressedCases?: undefined;
      fixedCases?: undefined;
      regressedScores?: undefined;
      unpairedCaseRate?: undefined;
    }
  | {
      passRate?: undefined;
      notScoredRate: Record<string, never>;
      evaluatorAverage?: undefined;
      regressedCases?: undefined;
      fixedCases?: undefined;
      regressedScores?: undefined;
      unpairedCaseRate?: undefined;
    }
  | {
      passRate?: undefined;
      notScoredRate?: undefined;
      evaluatorAverage: EvaluatorRef;
      regressedCases?: undefined;
      fixedCases?: undefined;
      regressedScores?: undefined;
      unpairedCaseRate?: undefined;
    }
  | {
      passRate?: undefined;
      notScoredRate?: undefined;
      evaluatorAverage?: undefined;
      regressedCases: Record<string, never>;
      fixedCases?: undefined;
      regressedScores?: undefined;
      unpairedCaseRate?: undefined;
    }
  | {
      passRate?: undefined;
      notScoredRate?: undefined;
      evaluatorAverage?: undefined;
      regressedCases?: undefined;
      fixedCases: Record<string, never>;
      regressedScores?: undefined;
      unpairedCaseRate?: undefined;
    }
  | {
      passRate?: undefined;
      notScoredRate?: undefined;
      evaluatorAverage?: undefined;
      regressedCases?: undefined;
      fixedCases?: undefined;
      regressedScores: Record<string, never>;
      unpairedCaseRate?: undefined;
    }
  | {
      passRate?: undefined;
      notScoredRate?: undefined;
      evaluatorAverage?: undefined;
      regressedCases?: undefined;
      fixedCases?: undefined;
      regressedScores?: undefined;
      unpairedCaseRate: Record<string, never>;
    };
export type DeltaMode = "ABSOLUTE" | "RATIO" | (string & {});
export interface ControlBound {
  minDelta: number;
  mode: DeltaMode;
}
export type GateBound =
  | { min: number; max?: undefined; vsControl?: undefined }
  | { min?: undefined; max: number; vsControl?: undefined }
  | { min?: undefined; max?: undefined; vsControl: ControlBound };
export interface RunGate {
  metric: RunMetric;
  bound?: GateBound | undefined;
}
export type RunGateList = RunGate[];
export interface ExperimentRule {
  source: RuleSource;
  name?: string | undefined;
  caseCriteria?: CaseCriterion[] | undefined;
  gates: RunGate[];
  contentHash?: string | undefined;
}
export type RunMetadataValue = string | redacted.Redacted<string>;
export type RunMetadataMap = { [key: string]: string | redacted.Redacted<string> | undefined };
export type Description = string | redacted.Redacted<string>;
export type TraceStatsStatus = "PENDING" | "AVAILABLE" | "UNAVAILABLE" | (string & {});
export type TraceStatsStatusReason =
  | "NO_TRACES"
  | "SPANS_NOT_FOUND"
  | "ACCESS_DENIED"
  | "SCAN_LIMIT"
  | "QUERY_FAILED"
  | "INTERNAL_ERROR"
  | (string & {});
export type TraceAttributeName = "MODEL" | "TOOL_NAME" | "SYSTEM_INSTRUCTIONS" | (string & {});
export interface TraceAttributeValue {
  value: string;
  cases: number;
}
export type TraceAttributeValueList = TraceAttributeValue[];
export interface TraceAttributeStats {
  name: TraceAttributeName;
  version: number;
  distinct: number;
  valuesHash: string;
  values: TraceAttributeValue[];
}
export type TraceAttributeStatsList = TraceAttributeStats[];
export type TraceMetricName =
  | "MODEL_CALLS"
  | "TOOL_CALLS"
  | "INPUT_TOKENS"
  | "OUTPUT_TOKENS"
  | "TURN_LATENCY_MS"
  | "FAILED"
  | (string & {});
export interface TraceMetricStats {
  name: TraceMetricName;
  version: number;
  count: number;
  mean?: number | undefined;
  p50?: number | undefined;
  p90?: number | undefined;
}
export type TraceMetricStatsList = TraceMetricStats[];
export interface RunTraceStats {
  status: TraceStatsStatus;
  statusReason?: TraceStatsStatusReason | undefined;
  casesRead?: number | undefined;
  sampled?: boolean | undefined;
  casesWithSpans?: number | undefined;
  attributes?: TraceAttributeStats[] | undefined;
  metrics?: TraceMetricStats[] | undefined;
  computedAt?: Date | undefined;
}
export interface BatchEvaluationProgress {
  batchEvaluationArn?: string | undefined;
  totalSessions?: number | undefined;
  sessionsCompleted?: number | undefined;
  sessionsInProgress?: number | undefined;
  sessionsFailed?: number | undefined;
  sessionsIgnored?: number | undefined;
}
export interface ExperimentCaseSummary {
  casesTotal?: number | undefined;
  casesReported?: number | undefined;
  casesDone?: number | undefined;
  passed?: number | undefined;
  failed?: number | undefined;
  completed?: number | undefined;
  targetError?: number | undefined;
  timedOut?: number | undefined;
  notScored?: number | undefined;
  notRun?: number | undefined;
  passRate?: number | undefined;
  notScoredRate?: number | undefined;
}
export type LabelCountMap = { [key: string]: number | undefined };
export interface EvaluatorMetric {
  evaluatorId: string;
  average?: number | undefined;
  min?: number | undefined;
  max?: number | undefined;
  labelCounts?: { [key: string]: number | undefined } | undefined;
  scoredCount?: number | undefined;
  passedCount?: number | undefined;
}
export type EvaluatorMetricList = EvaluatorMetric[];
export type Verdict = "PASSED" | "FAILED" | "DID_NOT_FINISH" | (string & {});
export type VerdictReasonCode =
  | "PASSED"
  | "NOT_SCORED_RATE_ABOVE_MAX"
  | "PASS_RATE_BELOW_MIN"
  | "AVERAGE_BELOW_MIN"
  | "AVERAGE_ABOVE_MAX"
  | "STOPPED"
  | "RUNNER_FAILED"
  | "RESULTS_WRITE_DENIED"
  | "INTERNAL_ERROR"
  | "BELOW_CONTROL"
  | "REGRESSED_CASES_ABOVE_MAX"
  | "FIXED_CASES_BELOW_MIN"
  | "UNPAIRED_CASE_RATE_ABOVE_MAX"
  | "SCORE_REGRESSED"
  | "CONTROL_DID_NOT_FINISH"
  | "RESULTS_WRITE_FAILED"
  | (string & {});
export interface EvaluatorCount {
  evaluatorId: string;
  count: number;
}
export type EvaluatorCountList = EvaluatorCount[];
export interface VerdictCheck {
  metric: RunMetric;
  bound?: GateBound | undefined;
  observed?: number | undefined;
  controlObserved?: number | undefined;
  delta?: number | undefined;
  passed: boolean;
  decisive: boolean;
  observedByEvaluator?: EvaluatorCount[] | undefined;
}
export type VerdictCheckList = VerdictCheck[];
export interface ExperimentRunDetails {
  experimentId: string;
  runId: string;
  source: ExperimentRunSource;
  status: ExperimentRunStatus;
  statusReason?: ExperimentRunStatusReason | undefined;
  statusDetail?: string | redacted.Redacted<string> | undefined;
  producer?: ExperimentProducer | undefined;
  producerPrincipal: string;
  target: TargetConfig;
  control?: ControlSource | undefined;
  controlRunId?: string | undefined;
  role: RunRole;
  targetRunId?: string | undefined;
  dataset?: ExperimentRunDataset | undefined;
  evaluators?: ExperimentEvaluator[] | undefined;
  rule?: ExperimentRule | undefined;
  metadata?: { [key: string]: string | redacted.Redacted<string> | undefined } | undefined;
  description?: string | redacted.Redacted<string> | undefined;
  traceStats?: RunTraceStats | undefined;
  batchEvaluation?: BatchEvaluationProgress | undefined;
  summary?: ExperimentCaseSummary | undefined;
  metrics?: EvaluatorMetric[] | undefined;
  caseRecordsWritten?: number | undefined;
  verdict?: Verdict | undefined;
  verdictReasonCode?: VerdictReasonCode | undefined;
  verdictReason?: string | undefined;
  checks?: VerdictCheck[] | undefined;
  createdAt: Date;
  startedAt?: Date | undefined;
  completedAt?: Date | undefined;
  updatedAt: Date;
}
export interface CompleteExperimentRunOutput {
  run: ExperimentRunDetails;
}
export type DomainId = string;
export type AccessGrantPrincipalType =
  | "IDC_USER"
  | "IDC_GROUP"
  | "IAM_USER"
  | "IAM_ROLE"
  | "IAM_ROOT"
  | "ACCESS_PROFILE"
  | "ALERT"
  | "AGENT"
  | "SLO"
  | (string & {});
export type PrincipalId = string;
export interface AccessGrantPrincipalAttribute {
  key: string;
  value: string;
}
export type AccessGrantPrincipalAttributeList = AccessGrantPrincipalAttribute[];
export interface AccessGrantPrincipal {
  principalType: AccessGrantPrincipalType;
  principalId?: string | undefined;
  principalAttributes?: AccessGrantPrincipalAttribute[] | undefined;
}
export type AccessGrantPermission =
  | "SPACE_ADMIN"
  | "READ"
  | "READ_WRITE_DELETE"
  | "CUSTOM"
  | (string & {});
export type ScopedActionName = string;
export type ScopedActionNameList = string[];
export type ResourceArnList = string[];
export type ResourceScopeTagMap = { [key: string]: string | undefined };
export type SignalType = "LOGS" | "TRACES" | (string & {});
export type SignalTypeList = SignalType[];
export type RowScopeOperator = "IN" | (string & {});
export type RowScopeValue = string;
export type RowScopeValueList = string[];
export interface RowScope {
  field: string;
  operator: RowScopeOperator;
  values: string[];
}
export type RowScopeGroup = RowScope[];
export type RowScopeGroupList = RowScope[][];
export interface ResourceScope {
  resourceType: string;
  resourceArns?: string[] | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  signalTypes?: SignalType[] | undefined;
  rowScopeGroups?: RowScope[][] | undefined;
}
export type ResourceScopeList = ResourceScope[];
export type StringList = string[];
export type ContextConditionsMap = { [key: string]: string[] | undefined };
export interface ScopedActions {
  actions: string[];
  resources?: ResourceScope[] | undefined;
  contextConditions?: { [key: string]: string[] | undefined } | undefined;
}
export type ScopedActionsList = ScopedActions[];
export type TagKey = string;
export type TagValue = string;
export type TagMap = { [key: string]: string | undefined };
export type ClientToken = string;
export interface CreateAccessGrantInput {
  domainId: string;
  spaceId: string;
  name: string;
  principal: AccessGrantPrincipal;
  permission: AccessGrantPermission;
  scopedActions?: ScopedActions[] | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export type GrantId = string;
export type Arn = string;
export type AccountId = string;
export type AccessGrantType = "SERVICE_MANAGED" | "CUSTOMER_MANAGED" | (string & {});
export interface AccessGrant {
  grantId: string;
  grantArn: string;
  name?: string | undefined;
  accountId: string;
  domainId: string;
  principal: AccessGrantPrincipal;
  permission: AccessGrantPermission;
  grantType: AccessGrantType;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  spaceId: string;
  scopedActions?: ScopedActions[] | undefined;
}
export interface CreateAccessGrantOutput {
  accessGrant: AccessGrant;
}
export type AccessProfileName = string;
export interface CreateAccessProfileInput {
  spaceId: string;
  name: string;
  description?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export type ProfileId = string;
export type AssumeStatus = "ALLOWED" | "DENIED" | (string & {});
export type AccessProfileType = "SERVICE_MANAGED" | "CUSTOMER_MANAGED" | (string & {});
export interface AccessProfile {
  profileId: string;
  spaceId: string;
  arn: string;
  name: string;
  description?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
  assumeStatus?: AssumeStatus | undefined;
  profileType?: AccessProfileType | undefined;
}
export interface CreateAccessProfileOutput {
  accessProfile: AccessProfile;
}
export type QueryLanguage = "SQL" | "PROMQL" | (string & {});
export interface AlertRuleQuery {
  language: QueryLanguage;
  expression: string;
}
export type ThresholdMode = "COUNT_OF_RESULTS" | "FIELD_VALUE" | (string & {});
export type Comparator = "GT" | "LT" | "GTE" | "LTE" | (string & {});
export interface AlertCondition {
  thresholdMode?: ThresholdMode | undefined;
  thresholdField?: string | undefined;
  comparator?: Comparator | undefined;
  warningThreshold?: number | undefined;
  criticalThreshold?: number | undefined;
}
export interface AlertEvaluation {
  intervalSeconds: number;
  pendingDurationSeconds?: number | undefined;
  recoveryDurationSeconds?: number | undefined;
}
export type AlertState = "OK" | "WARNING" | "CRITICAL" | "NODATA" | (string & {});
export interface NoData {
  treatAs: AlertState;
}
export interface TelemetryRule {
  query?: AlertRuleQuery | undefined;
  condition?: AlertCondition | undefined;
  evaluation?: AlertEvaluation | undefined;
  noData?: NoData | undefined;
}
export interface SloBurnRateCondition {
  windowMinutes: number;
  shortWindowMinutes?: number | undefined;
  warningThreshold?: number | undefined;
  criticalThreshold?: number | undefined;
}
export interface SloErrorBudgetCondition {
  warningThreshold?: number | undefined;
  criticalThreshold?: number | undefined;
}
export type SloAlertCondition =
  | { burnRate: SloBurnRateCondition; errorBudget?: undefined }
  | { burnRate?: undefined; errorBudget: SloErrorBudgetCondition };
export interface SloRule {
  sloId?: string | undefined;
  condition?: SloAlertCondition | undefined;
  evaluation?: AlertEvaluation | undefined;
  noData?: NoData | undefined;
}
export type Rule =
  | { telemetryRule: TelemetryRule; sloRule?: undefined }
  | { telemetryRule?: undefined; sloRule: SloRule };
export type AlertStateList = AlertState[];
export interface NotificationTrigger {
  stateValues?: AlertState[] | undefined;
}
export type NotificationTargetType =
  | "sns"
  | "slack"
  | "pagerduty"
  | "investigation"
  | (string & {});
export type NotificationTargetMetadata = { [key: string]: string | undefined };
export interface NotificationTarget {
  type: NotificationTargetType;
  arn: string;
  metadata?: { [key: string]: string | undefined } | undefined;
}
export interface NotificationRule {
  trigger: NotificationTrigger;
  target: NotificationTarget;
}
export type NotificationRuleList = NotificationRule[];
export interface CreateAlertInput {
  spaceId: string;
  profileId: string;
  name: string;
  description?: string | undefined;
  rule: Rule;
  notificationsEnabled?: boolean | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  notificationRules?: NotificationRule[] | undefined;
  clientToken?: string | undefined;
}
export type AlertId = string;
export type NotificationStatus = "ENABLED" | "DISABLED" | (string & {});
export interface ContributorSummary {
  warningCount?: number | undefined;
  criticalCount?: number | undefined;
}
export interface AlertStateData {
  thresholdBreached?: number | undefined;
}
export interface AlertStateInfo {
  value: AlertState;
  transitionedAt?: Date | undefined;
  contributorSummary?: ContributorSummary | undefined;
  data?: AlertStateData | undefined;
}
export interface Alert {
  name: string;
  alertId?: string | undefined;
  description?: string | undefined;
  accountId: string;
  spaceId?: string | undefined;
  profileId?: string | undefined;
  rule: Rule;
  notificationStatus?: NotificationStatus | undefined;
  state?: AlertStateInfo | undefined;
  notificationRules?: NotificationRule[] | undefined;
  createdAt: Date;
  updatedAt: Date;
  alertArn: string;
}
export interface CreateAlertOutput {
  alertArn?: string | undefined;
  alert: Alert;
}
export type IdentityProvider = "IAM" | "IDC" | (string & {});
export type IdentityProviderList = IdentityProvider[];
export type IdentityCenterInstanceArn = string;
export interface IdentityCenterCrossRegionConfiguration {
  enabled: boolean;
}
export interface IdentityCenterConfiguration {
  identityCenterInstanceArn?: string | undefined;
  crossRegionConfiguration?: IdentityCenterCrossRegionConfiguration | undefined;
}
export interface IdentityProviderConfiguration {
  identityCenterConfiguration?: IdentityCenterConfiguration | undefined;
}
export interface CreateDomainInput {
  name: string;
  identityProviders: IdentityProvider[];
  identityProviderConfiguration?: IdentityProviderConfiguration | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export type DomainStatus = "ACTIVE" | (string & {});
export interface Domain {
  domainId: string;
  domainArn: string;
  name?: string | undefined;
  identityProviders: IdentityProvider[];
  identityProviderConfiguration?: IdentityProviderConfiguration | undefined;
  domainEndpointUrl: string;
  customEndpointUrls?: string[] | undefined;
  identityCenterApplicationArn?: string | undefined;
  region: string;
  createdAt: Date;
  updatedAt: Date;
  status: DomainStatus;
}
export interface CreateDomainOutput {
  domain: Domain;
}
export type OrganizationGrantPrincipalType =
  | "IDC_USER"
  | "IDC_GROUP"
  | "IAM_USER"
  | "IAM_ROLE"
  | "IAM_ROOT"
  | (string & {});
export type OrganizationPrincipalId = string;
export interface OrganizationAccessGrantPrincipal {
  principalType: OrganizationGrantPrincipalType;
  principalId?: string | undefined;
  principalAttributes?: AccessGrantPrincipalAttribute[] | undefined;
}
export type OrganizationGrantPermission = "ADMIN" | (string & {});
export interface CreateDomainAccessGrantForOrganizationInput {
  domainId: string;
  name: string;
  principal: OrganizationAccessGrantPrincipal;
  permission: OrganizationGrantPermission;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export interface OrganizationAccessGrant {
  grantId: string;
  grantArn: string;
  name?: string | undefined;
  domainId: string;
  principal: OrganizationAccessGrantPrincipal;
  permission: OrganizationGrantPermission;
  grantType: AccessGrantType;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}
export interface CreateDomainAccessGrantForOrganizationOutput {
  accessGrant: OrganizationAccessGrant;
}
export type IamRoleArn = string;
export interface CreateDomainForOrganizationInput {
  name: string;
  identityProviders: IdentityProvider[];
  identityProviderConfiguration?: IdentityProviderConfiguration | undefined;
  domainAccessRoleArn: string;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export interface OrganizationDomain {
  domainId: string;
  domainArn: string;
  name?: string | undefined;
  domainEndpointUrl: string;
  customEndpointUrls?: string[] | undefined;
  organizationId: string;
  ownerAccountId: string;
  identityProviders: IdentityProvider[];
  identityProviderConfiguration?: IdentityProviderConfiguration | undefined;
  identityCenterApplicationArn?: string | undefined;
  region: string;
  status: DomainStatus;
  domainAccessRoleArn?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export interface CreateDomainForOrganizationOutput {
  organizationDomain: OrganizationDomain;
}
export type ExperimentName = string;
export interface AgentCoreRuntimeDefinition {
  runtimeArn: string;
}
export interface HttpsEndpointDefinition {
  baseUrl: string;
}
export type TargetDefinition =
  | { agentCoreRuntime: AgentCoreRuntimeDefinition; httpsEndpoint?: undefined; custom?: undefined }
  | { agentCoreRuntime?: undefined; httpsEndpoint: HttpsEndpointDefinition; custom?: undefined }
  | { agentCoreRuntime?: undefined; httpsEndpoint?: undefined; custom: Record<string, never> };
export interface ExperimentTarget {
  name?: string | undefined;
  serviceName: string;
  environment: string;
  definition: TargetDefinition;
}
export type ExperimentType = "DATASET" | (string & {});
export type ExecutionRoleArn = string;
export type LogGroupName = string;
export type TraceLogGroupList = string[];
export interface DatasetExperimentConfig {
  executionRoleArn: string;
  resultsLogGroup: string;
  traceLogGroups?: string[] | undefined;
  collectTraceStats?: boolean | undefined;
}
export type ExperimentConfig = { dataset: DatasetExperimentConfig };
export interface CreateExperimentInput {
  clientToken?: string | undefined;
  name?: string | undefined;
  description?: string | redacted.Redacted<string> | undefined;
  target: ExperimentTarget;
  experimentType: ExperimentType;
  experimentConfig: ExperimentConfig;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type ExperimentArn = string;
export interface ExperimentRunSummary {
  runId: string;
  source: ExperimentRunSource;
  status: ExperimentRunStatus;
  statusReason?: ExperimentRunStatusReason | undefined;
  producerKind?: ProducerKind | undefined;
  targetVersion?: string | undefined;
  datasetSource?: DatasetSourceType | undefined;
  datasetId?: string | undefined;
  datasetName?: string | undefined;
  datasetVersion?: string | undefined;
  ruleName?: string | undefined;
  ruleContentHash?: string | undefined;
  metadata?: { [key: string]: string | redacted.Redacted<string> | undefined } | undefined;
  description?: string | redacted.Redacted<string> | undefined;
  traceStats?: RunTraceStats | undefined;
  verdict?: Verdict | undefined;
  verdictReasonCode?: VerdictReasonCode | undefined;
  verdictReason?: string | undefined;
  passRate?: number | undefined;
  controlPassRate?: number | undefined;
  role: RunRole;
  controlRunId?: string | undefined;
  casesTotal?: number | undefined;
  passed?: number | undefined;
  createdAt: Date;
  completedAt?: Date | undefined;
}
export interface ExperimentDetails {
  experimentId: string;
  experimentArn: string;
  name?: string | undefined;
  description?: string | redacted.Redacted<string> | undefined;
  target: ExperimentTarget;
  experimentType: ExperimentType;
  experimentConfig: ExperimentConfig;
  runCount: number;
  targetRunCount: number;
  latestRun?: ExperimentRunSummary | undefined;
  baselineRunId?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export interface CreateExperimentOutput {
  experiment: ExperimentDetails;
}
export type IntegrationType =
  | "AWS_CONFIG_SLREC"
  | "AWS_CONFIG_AZURE_SLREC"
  | "GITHUB"
  | "SLACK"
  | "EXTERNAL_AGENT"
  | "AWS_INTEGRATION"
  | "PAGERDUTY"
  | "GITHUB_ENTERPRISE"
  | (string & {});
export interface OAuthCodeCredential {
  authCode: string;
}
export type SensitiveString = string | redacted.Redacted<string>;
export interface OAuthClientCredential {
  clientId: string;
  clientSecret: string | redacted.Redacted<string>;
  providerId?: string | undefined;
}
export interface ApiKeyCredential {
  apiKeyValue: string | redacted.Redacted<string>;
}
export type IntegrationCredential =
  | {
      oauthCodeCredential: OAuthCodeCredential;
      oauthClientCredential?: undefined;
      apiKeyCredential?: undefined;
    }
  | {
      oauthCodeCredential?: undefined;
      oauthClientCredential: OAuthClientCredential;
      apiKeyCredential?: undefined;
    }
  | {
      oauthCodeCredential?: undefined;
      oauthClientCredential?: undefined;
      apiKeyCredential: ApiKeyCredential;
    };
export type StringMap = { [key: string]: string | undefined };
export interface CreateIntegrationInput {
  integrationType: IntegrationType;
  name: string;
  credential?: IntegrationCredential | undefined;
  integrationAttributes?: { [key: string]: string | undefined } | undefined;
  roleArn?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export type IntegrationArn = string;
export type IntegrationStatus =
  | "ACTIVE"
  | "DELETED"
  | "PENDING"
  | "PENDING_OAUTH"
  | "ERROR"
  | "FAILED"
  | (string & {});
export type AuthType = "NONE" | "OAUTH2" | "API_KEY" | (string & {});
export type Scope = "ACCOUNT" | "ORGANIZATION" | (string & {});
export interface Integration {
  integrationId: string;
  integrationArn?: string | undefined;
  integrationType: IntegrationType;
  name: string;
  status: IntegrationStatus;
  authType?: AuthType | undefined;
  credentialArn?: string | undefined;
  roleArn?: string | undefined;
  integrationAttributes?: { [key: string]: string | undefined } | undefined;
  authorizationUrl?: string | undefined;
  errorMessage?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  scope?: Scope | undefined;
}
export interface CreateIntegrationOutput {
  integration: Integration;
}
export type LookupName = string;
export type LookupDescription = string;
export type LookupBody = string | redacted.Redacted<string>;
export type LookupQueryId = string;
export type KmsKeyArn = string;
export interface CreateLookupRequest {
  name: string;
  description?: string | undefined;
  body?: string | redacted.Redacted<string> | undefined;
  queryId?: string | undefined;
  kmsKeyArn?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export interface CreateLookupResponse {
  arn: string;
  createdAt: Date;
}
export interface CreateOmniDashboardInput {
  spaceId: string;
  name: string;
  body: string;
  description?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export type DashboardId = string;
export interface OmniDashboard {
  dashboardId: string;
  arn: string;
  name: string;
  body: string;
  createdBy: string;
  description?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export interface CreateOmniDashboardOutput {
  omniDashboard: OmniDashboard;
}
export type SloName = string;
export type SloDescription = string;
export type SloServiceAttributeValue = string;
export interface SloServiceAttributes {
  serviceName: string;
  serviceNamespace?: string | undefined;
  cloudProvider?: string | undefined;
  cloudAccountId?: string | undefined;
  cloudRegion?: string | undefined;
  deploymentEnvironmentName?: string | undefined;
}
export interface SliEvents {
  bad?: AlertRuleQuery | undefined;
  good?: AlertRuleQuery | undefined;
  total: AlertRuleQuery;
}
export interface SliPeriodCondition {
  comparator: Comparator;
  threshold: number;
}
export interface SliPeriods {
  periodMinutes?: number | undefined;
  query: AlertRuleQuery;
  good?: SliPeriodCondition | undefined;
  bad?: SliPeriodCondition | undefined;
}
export type Sli =
  | { events: SliEvents; periods?: undefined }
  | { events?: undefined; periods: SliPeriods };
export interface SloRollingWindow {
  days: number;
}
export type SloCalendarUnit = "WEEK" | "MONTH" | (string & {});
export type SloWeekDay =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY"
  | (string & {});
export interface SloCalendarWindow {
  unit: SloCalendarUnit;
  weekStartDay?: SloWeekDay | undefined;
  timeZone?: string | undefined;
}
export type SloTimeWindow =
  | { rolling: SloRollingWindow; calendar?: undefined }
  | { rolling?: undefined; calendar: SloCalendarWindow };
export interface SloObjective {
  target: number;
  warningBudgetConsumedRatio?: number | undefined;
  timeWindow: SloTimeWindow;
}
export interface CreateOmniSloInput {
  spaceId: string;
  name: string;
  description?: string | undefined;
  serviceAttributes: SloServiceAttributes;
  sli: Sli;
  objective: SloObjective;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export type SloBudgetUnit = "EVENTS" | "PERIODS" | (string & {});
export interface SloErrorBudget {
  unit: SloBudgetUnit;
  total?: number | undefined;
  consumed?: number | undefined;
}
export interface SloStateTransitionMeasurement {
  attainment?: number | undefined;
  errorBudgetConsumedRatio?: number | undefined;
  errorBudget?: SloErrorBudget | undefined;
}
export interface SloStateInfo {
  value: SloState;
  noDataReason?: string | undefined;
  transitionedAt?: Date | undefined;
  stateTransitionMeasurement?: SloStateTransitionMeasurement | undefined;
}
export interface OmniSlo {
  name: string;
  sloId: string;
  description?: string | undefined;
  accountId: string;
  spaceId: string;
  serviceAttributes?: SloServiceAttributes | undefined;
  sli: Sli;
  objective: SloObjective;
  revision: number;
  state?: SloStateInfo | undefined;
  updatedAt: Date;
  sloArn: string;
}
export interface CreateOmniSloOutput {
  slo: OmniSlo;
}
export interface CreateOneTimeDeepLinkCodeInput {
  domainId: string;
  ttlSeconds?: number | undefined;
  redirectUrl?: string | undefined;
}
export type DeepLinkCode = string | redacted.Redacted<string>;
export type DeepLinkUrl = string | redacted.Redacted<string>;
export interface CreateOneTimeDeepLinkCodeOutput {
  code: string | redacted.Redacted<string>;
  deepLinkUrl: string | redacted.Redacted<string>;
  expiresAt: Date;
}
export type SpaceDataAccessRoleManagedPolicy =
  | "MODEL_INFERENCE"
  | "DEVOPS_AGENT"
  | "AWS_INTEGRATION"
  | (string & {});
export type SpaceDataAccessRoleManagedPolicyList = SpaceDataAccessRoleManagedPolicy[];
export interface SpaceDataAccessRoleConfiguration {
  includePolicies?: SpaceDataAccessRoleManagedPolicy[] | undefined;
}
export interface AgentCoreEvaluationRoleConfiguration {}
export interface CreateProvisioningRolesForOrganizationInput {
  domainId: string;
  targetAccountId: string;
  spaceDataAccessRoleConfiguration?: SpaceDataAccessRoleConfiguration | undefined;
  agentCoreEvaluationRoleConfiguration?: AgentCoreEvaluationRoleConfiguration | undefined;
  clientToken?: string | undefined;
}
export interface ProvisioningRole {
  arn: string;
}
export interface SpaceDataAccessRole {
  arn: string;
}
export interface DatasetIntegrationRole {
  arn: string;
}
export interface AgentCoreEvaluationRole {
  arn: string;
}
export interface CreateProvisioningRolesForOrganizationOutput {
  provisioningRole: ProvisioningRole;
  spaceDataAccessRole: SpaceDataAccessRole;
  datasetIntegrationRole: DatasetIntegrationRole;
  agentCoreEvaluationRole?: AgentCoreEvaluationRole | undefined;
}
export type RegionName = string;
export interface SpaceIdentityCenterConfiguration {
  region: string;
}
export type EncryptionStrategy = "AWS_OWNED" | "CUSTOMER_MANAGED" | (string & {});
export interface EncryptionConfiguration {
  encryptionStrategy: EncryptionStrategy;
  kmsKeyArn?: string | undefined;
}
export interface CreateSpaceInput {
  name: string;
  domainId: string;
  identityCenterConfiguration?: SpaceIdentityCenterConfiguration | undefined;
  dataAccessRoleArn: string;
  agentCoreEvaluationRoleArn?: string | undefined;
  encryptionConfiguration?: EncryptionConfiguration | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export type SpaceStatus = "ACTIVE" | "SUSPENDED" | "MOVING" | (string & {});
export interface Space {
  spaceId: string;
  name: string;
  spaceArn: string;
  domainArn?: string | undefined;
  region: string;
  identityCenterConfiguration?: SpaceIdentityCenterConfiguration | undefined;
  ownerAccountId: string;
  dataAccessRoleArn: string;
  createdAt: Date;
  updatedAt: Date;
  agentCoreEvaluationRoleArn?: string | undefined;
  status: SpaceStatus;
  statusReason?: string | undefined;
  encryptionConfiguration?: EncryptionConfiguration | undefined;
}
export interface CreateSpaceOutput {
  space: Space;
}
export type ViewName = string;
export type ViewDefinition = string;
export type ViewDescription = string;
export interface CreateViewRequest {
  name: string;
  definition: string;
  description?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export type ViewType = "USER" | "MANAGED" | (string & {});
export interface CreateViewResponse {
  name: string;
  type: ViewType;
  description?: string | undefined;
  definition: string;
  createdAt: Date;
  updatedAt: Date;
  arn: string;
}
export interface DeleteAccessGrantInput {
  grantId: string;
}
export interface DeleteAccessGrantOutput {}
export interface DeleteAccessProfileInput {
  spaceId: string;
  profileId: string;
}
export interface DeleteAccessProfileOutput {}
export interface DeleteAlertInput {
  spaceId: string;
  alertId: string;
}
export interface DeleteAlertOutput {}
export interface DeleteDomainInput {
  domainId: string;
}
export interface DeleteDomainOutput {}
export interface DeleteDomainAccessGrantForOrganizationInput {
  grantId: string;
}
export interface DeleteDomainAccessGrantForOrganizationOutput {}
export interface DeleteDomainForOrganizationInput {
  domainId: string;
}
export interface DeleteDomainForOrganizationOutput {}
export interface DeleteExperimentInput {
  experimentId: string;
}
export interface DeleteExperimentOutput {}
export interface DeleteExperimentRunInput {
  experimentId: string;
  runId: string;
}
export interface DeleteExperimentRunOutput {}
export type IntegrationIdentifier =
  | { integrationId: string; integrationArn?: undefined; integrationName?: undefined }
  | { integrationId?: undefined; integrationArn: string; integrationName?: undefined }
  | { integrationId?: undefined; integrationArn?: undefined; integrationName: string };
export interface DeleteIntegrationInput {
  identifier: IntegrationIdentifier;
}
export interface DeleteIntegrationOutput {}
export type LookupIdentifier = string;
export interface DeleteLookupRequest {
  identifier: string;
}
export interface DeleteLookupResponse {}
export interface DeleteOmniDashboardInput {
  spaceId: string;
  dashboardId: string;
}
export interface DeleteOmniDashboardOutput {}
export interface DeleteOmniSloInput {
  spaceId: string;
  sloId: string;
  force?: boolean | undefined;
}
export interface DeleteOmniSloOutput {}
export interface DeleteSpaceInput {
  spaceId: string;
}
export interface DeleteSpaceOutput {}
export interface DeleteViewRequest {
  name: string;
}
export interface DeleteViewResponse {}
export interface GetAccessGrantInput {
  grantId: string;
}
export interface GetAccessGrantOutput {
  accessGrant: AccessGrant;
}
export interface GetAccessProfileInput {
  spaceId: string;
  profileId: string;
}
export interface GetAccessProfileOutput {
  accessProfile: AccessProfile;
}
export interface GetAlertInput {
  spaceId: string;
  alertId: string;
}
export interface GetAlertOutput {
  alert: Alert;
}
export type ContextGraphId = string;
export type NodeType = "SERVICE" | "RESOURCE" | "REMOTE_SERVICE" | (string & {});
export type ContextGraphName = string;
export type KeyFilterKey = string;
export type KeyFilterValue = string;
export type KeyFilterValues = string[];
export interface KeyFilter {
  key: string;
  values?: string[] | undefined;
}
export type KeyFilterList = KeyFilter[];
export type StringSet = string[];
export type NodeCategory =
  | "GEN_AI_AGENT"
  | "GEN_AI_MODEL"
  | "DATABASE"
  | "MESSAGING_QUEUE"
  | "COMPUTE"
  | "STORAGE"
  | "NETWORK"
  | (string & {});
export type NodeCategorySet = NodeCategory[];
export type Source =
  | "VPC_FLOW_LOG"
  | "CLOUDTRAIL"
  | "IAM_POLICY"
  | "CODE_SEMANTICS"
  | "TELEMETRY"
  | "AZURE_VNET_FLOW_LOG"
  | "ELB_ACCESS_LOG"
  | "CLOUDFRONT_ACCESS_LOG"
  | "S3_ACCESS_LOG"
  | "WAF_ACCESS_LOG"
  | "AWS_INTEGRATION"
  | "CONFIG"
  | (string & {});
export type SourceSet = Source[];
export interface NodeFilters {
  nodeId?: string | undefined;
  nodeType?: NodeType | undefined;
  name?: string | undefined;
  tags?: KeyFilter[] | undefined;
  telemetryAttributes?: KeyFilter[] | undefined;
  region?: string[] | undefined;
  cloudProvider?: string[] | undefined;
  sourceAccountId?: string[] | undefined;
  namespace?: string[] | undefined;
  category?: NodeCategory[] | undefined;
  stage?: string[] | undefined;
  sources?: Source[] | undefined;
}
export type EdgeType = "CALLS" | "ACCESSES" | "RUNS_ON" | (string & {});
export interface EdgeFilters {
  edgeId?: string | undefined;
  from?: string | undefined;
  to?: string | undefined;
  edgeType?: EdgeType | undefined;
  operations?: string[] | undefined;
  telemetryAttributes?: KeyFilter[] | undefined;
  sources?: Source[] | undefined;
}
export type PaginationToken = string;
export interface GetContextGraphInput {
  nodeFilters?: NodeFilters | undefined;
  edgeFilters?: EdgeFilters | undefined;
  startTime: Date;
  endTime: Date;
  depth?: number | undefined;
  maxResults?: number | undefined;
  maxEdgesPerNode?: number | undefined;
  includeMetadata?: boolean | undefined;
  nextToken?: string | undefined;
}
export type IntelligenceTagMap = { [key: string]: string | undefined };
export interface NodeProperties {
  region?: string | undefined;
  cloudProvider?: string | undefined;
  sourceAccountId?: string | undefined;
  namespace?: string | undefined;
  category?: NodeCategory | undefined;
  stage?: string | undefined;
}
export type ContextGraphAttributeMap = { [key: string]: string | undefined };
export type OperationName = string;
export type OperationIdentifierKey = string;
export type OperationIdentifierValue = string;
export type OperationIdentifierSet = { [key: string]: string | undefined };
export type OperationIdentifierSets = { [key: string]: string | undefined }[];
export type OperationDetails = {
  [key: string]: { [key: string]: string | undefined }[] | undefined;
};
export type Signal =
  | "LOGS"
  | "METRICS"
  | "TRACES"
  | "CONFIG"
  | "UNKNOWN"
  | "PROFILES"
  | (string & {});
export type SignalSet = Signal[];
export type MetadataAttributeMap = { [key: string]: string | undefined };
export interface MetricSemantics {
  description?: string | undefined;
  unit?: string | undefined;
}
export type MetricAggregationTemporality = "delta" | "cumulative" | (string & {});
export type MetricMonotonicity = "monotonic" | "non_monotonic" | (string & {});
export type MetricOperationList = string[];
export interface MetricMetadata {
  name?: string | undefined;
  preferredStat?: string | undefined;
  metricType?: string | undefined;
  attributes?: { [key: string]: string | undefined } | undefined;
  semantics?: MetricSemantics | undefined;
  aggregationTemporality?: MetricAggregationTemporality | undefined;
  monotonicity?: MetricMonotonicity | undefined;
  operations?: string[] | undefined;
}
export type MetricMetadataList = MetricMetadata[];
export interface NodeSemantics {
  purpose?: string | undefined;
  language?: string | undefined;
  framework?: string | undefined;
  kind?: string | undefined;
  repository?: string | undefined;
}
export type LogMetadataAttributeMap = { [key: string]: string | undefined };
export interface LogMetadata {
  attributes?: { [key: string]: string | undefined } | undefined;
}
export type LogMetadataList = LogMetadata[];
export type TraceMetadataAttributeMap = { [key: string]: string | undefined };
export interface TraceMetadata {
  attributes?: { [key: string]: string | undefined } | undefined;
}
export type TraceMetadataList = TraceMetadata[];
export type ProfileMetadataAttributeName = string;
export type ProfileMetadataAttributeValue = string;
export type ProfileMetadataAttributeMap = { [key: string]: string | undefined };
export interface ProfileMetadata {
  attributes?: { [key: string]: string | undefined } | undefined;
}
export type ProfileMetadataList = ProfileMetadata[];
export interface Metadata {
  metrics?: MetricMetadata[] | undefined;
  semantics?: NodeSemantics | undefined;
  logs?: LogMetadata[] | undefined;
  traces?: TraceMetadata[] | undefined;
  profiles?: ProfileMetadata[] | undefined;
}
export interface EdgeTrafficStats {
  bytes?: number | undefined;
  packets?: number | undefined;
  flows?: number | undefined;
  sentBytes?: number | undefined;
  receivedBytes?: number | undefined;
}
export interface EdgeProperties {
  protocol?: string | undefined;
  sourcePort?: string | undefined;
  destinationPort?: string | undefined;
  blocked?: boolean | undefined;
  errorCode?: string | undefined;
  httpStatusCode?: string | undefined;
  httpMethod?: string | undefined;
  serviceInitiated?: boolean | undefined;
  trafficStats?: EdgeTrafficStats | undefined;
}
export interface Edge {
  edgeId?: string | undefined;
  from?: string | undefined;
  to?: string | undefined;
  edgeType?: EdgeType | undefined;
  operations?: string[] | undefined;
  edgeProperties?: EdgeProperties | undefined;
  telemetryAttributes?: { [key: string]: string | undefined } | undefined;
  signalTypes?: Signal[] | undefined;
  sources?: Source[] | undefined;
  metadata?: Metadata | undefined;
  firstObservedAt?: Date | undefined;
  lastObservedAt?: Date | undefined;
}
export type EdgeList = Edge[];
export interface Node {
  nodeId?: string | undefined;
  nodeType?: NodeType | undefined;
  name?: string | undefined;
  alternateNames?: string[] | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  nodeProperties?: NodeProperties | undefined;
  telemetryAttributes?: { [key: string]: string | undefined } | undefined;
  operationDetails?:
    | { [key: string]: { [key: string]: string | undefined }[] | undefined }
    | undefined;
  signalTypes?: Signal[] | undefined;
  sources?: Source[] | undefined;
  metadata?: Metadata | undefined;
  firstObservedAt?: Date | undefined;
  lastObservedAt?: Date | undefined;
  edges?: Edge[] | undefined;
}
export type NodeList = Node[];
export interface GetContextGraphOutput {
  nodes: Node[];
  nextToken?: string | undefined;
}
export interface GetDomainInput {
  domainId: string;
}
export interface GetDomainOutput {
  domain: Domain;
}
export interface GetDomainAccessGrantForOrganizationInput {
  grantId: string;
}
export interface GetDomainAccessGrantForOrganizationOutput {
  accessGrant: OrganizationAccessGrant;
}
export interface GetDomainForOrganizationInput {
  domainId: string;
}
export interface GetDomainForOrganizationOutput {
  organizationDomain: OrganizationDomain;
}
export interface GetExperimentInput {
  experimentId: string;
}
export interface GetExperimentOutput {
  experiment: ExperimentDetails;
}
export interface GetExperimentRunInput {
  experimentId: string;
  runId: string;
}
export interface GetExperimentRunOutput {
  run: ExperimentRunDetails;
}
export interface GetIntegrationInput {
  identifier: IntegrationIdentifier;
}
export interface GetIntegrationOutput {
  integration: Integration;
}
export interface GetIntelligenceConfigurationInput {}
export type IntelligenceKmsKeyArn = string;
export type IntelligenceNotificationTargetType = "sns" | "slack" | "pagerduty" | (string & {});
export type IntelligenceNotificationTargetMetadata = { [key: string]: string | undefined };
export interface IntelligenceNotificationTarget {
  type: IntelligenceNotificationTargetType;
  arn: string;
  metadata?: { [key: string]: string | undefined } | undefined;
}
export type IntelligenceNotificationServiceName = string;
export type IntelligenceNotificationServiceNameList = string[];
export type ObservationSeverity = "LOW" | "MEDIUM" | "HIGH" | (string & {});
export interface IntelligenceNotificationFilter {
  services?: string[] | undefined;
  minimumSeverity?: ObservationSeverity | undefined;
}
export interface IntelligenceNotificationTargetEntry {
  targetId?: string | undefined;
  target: IntelligenceNotificationTarget;
  filter?: IntelligenceNotificationFilter | undefined;
}
export type IntelligenceNotificationTargetList = IntelligenceNotificationTargetEntry[];
export interface AutoInvestigationEntry {
  integrationArn: string;
  minimumSeverity?: ObservationSeverity | undefined;
}
export type AutoInvestigationEntryList = AutoInvestigationEntry[];
export interface GetIntelligenceConfigurationOutput {
  accountId: string;
  intelligenceEnabled?: boolean | undefined;
  kmsKeyArn?: string | undefined;
  updatedAt: Date;
  createdAt: Date;
  notificationTargets?: IntelligenceNotificationTargetEntry[] | undefined;
  autoInvestigations?: AutoInvestigationEntry[] | undefined;
}
export interface GetLookupRequest {
  identifier: string;
}
export type LookupColumnName = string;
export type LookupColumnList = string[];
export interface GetLookupResponse {
  name: string;
  arn: string;
  description?: string | undefined;
  columns: string[];
  rowCount: number;
  sizeBytes: number;
  kmsKeyArn?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export interface GetLookupDataRequest {
  identifier: string;
}
export interface GetLookupDataResponse {
  rows: string | redacted.Redacted<string>;
}
export interface GetOmniDashboardInput {
  spaceId: string;
  dashboardId: string;
}
export interface GetOmniDashboardOutput {
  omniDashboard: OmniDashboard;
}
export interface GetOmniSloInput {
  spaceId: string;
  sloId: string;
}
export interface GetOmniSloOutput {
  slo: OmniSlo;
}
export interface GetSpaceInput {
  spaceId: string;
}
export interface GetSpaceOutput {
  space: Space;
}
export interface SpaceCredentialRequestContext {
  spaceId?: string | undefined;
  domainId?: string | undefined;
  targetAccountId?: string | undefined;
}
export type OrganizationCredentialType = "SPACE_OPERATION" | "PROVISIONING" | (string & {});
export interface GetSpaceCredentialsForOrganizationInput {
  context: SpaceCredentialRequestContext;
  credentialType: OrganizationCredentialType;
}
export type AccessKeyId = string | redacted.Redacted<string>;
export type SecretAccessKey = string | redacted.Redacted<string>;
export type SessionToken = string | redacted.Redacted<string>;
export interface AwsCredentials {
  accessKeyId: string | redacted.Redacted<string>;
  secretAccessKey: string | redacted.Redacted<string>;
  sessionToken: string | redacted.Redacted<string>;
  expiration: Date;
}
export interface GetSpaceCredentialsForOrganizationOutput {
  credentials: AwsCredentials;
}
export type DataAccessActionName = string;
export type DataAccessActionList = string[];
export interface DataAccessTarget {
  actions: string[];
}
export type DataAccessTargetList = DataAccessTarget[];
export type DataAccessAuditContext = { [key: string]: string | undefined };
export interface GetSpaceDataAccessInput {
  spaceId: string;
  targetScopes: DataAccessTarget[];
  durationSeconds?: number | undefined;
  auditContext?: { [key: string]: string | undefined } | undefined;
}
export interface GetSpaceDataAccessOutput {
  credentials: AwsCredentials;
}
export interface GetTelemetryQueryResultsRequest {
  queryId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type QueryStatus = "Running" | "Failed" | "Complete" | "Cancelled" | (string & {});
export type Row = { [key: string]: string | undefined };
export type RowList = { [key: string]: string | undefined }[];
export interface PartialResults {
  partialResultsDetected?: boolean | undefined;
}
export interface QueryStatistics {
  bytesScanned?: number | undefined;
  percentComplete?: number | undefined;
  recordsScanned?: number | undefined;
  recordsMatched?: number | undefined;
  partialResults?: PartialResults | undefined;
}
export interface GetTelemetryQueryResultsResponse {
  status: QueryStatus;
  rows?: { [key: string]: string | undefined }[] | undefined;
  nextToken?: string | undefined;
  statistics?: QueryStatistics | undefined;
}
export interface GetViewRequest {
  name: string;
}
export interface GetViewResponse {
  name: string;
  type: ViewType;
  description?: string | undefined;
  definition: string;
  createdAt: Date;
  updatedAt: Date;
  arn: string;
}
export type NextToken = string;
export interface ListAccessGrantsInput {
  domainId?: string | undefined;
  spaceId?: string | undefined;
  principalId?: string | undefined;
  principalType?: AccessGrantPrincipalType | undefined;
  permission?: AccessGrantPermission | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface AccessGrantSummary {
  grantId: string;
  grantArn: string;
  name?: string | undefined;
  domainId: string;
  principal: AccessGrantPrincipal;
  permission: AccessGrantPermission;
  grantType: AccessGrantType;
  spaceId: string;
}
export type AccessGrantSummaryList = AccessGrantSummary[];
export interface ListAccessGrantsOutput {
  items: AccessGrantSummary[];
  nextToken?: string | undefined;
}
export interface ListAccessProfilesInput {
  spaceId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface AccessProfileSummary {
  profileId: string;
  arn: string;
  name: string;
  description?: string | undefined;
  profileType?: AccessProfileType | undefined;
}
export type AccessProfileSummaryList = AccessProfileSummary[];
export interface ListAccessProfilesOutput {
  items: AccessProfileSummary[];
  nextToken?: string | undefined;
}
export type AlertNameFilterList = string[];
export type AlertIdFilterList = string[];
export type SloIdFilterList = string[];
export interface AlertFilterCriteria {
  names?: string[] | undefined;
  namePrefix?: string | undefined;
  ids?: string[] | undefined;
  stateValue?: AlertState[] | undefined;
  notificationsEnabled?: boolean | undefined;
  sloIds?: string[] | undefined;
}
export type AlertSortField = "NAME" | "STATE" | (string & {});
export type AlertSortOrder = "ASC" | "DESC" | (string & {});
export interface ListAlertsInput {
  spaceId: string;
  filterCriteria?: AlertFilterCriteria | undefined;
  sortBy?: AlertSortField | undefined;
  sortOrder?: AlertSortOrder | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface AlertSummary {
  name: string;
  alertId?: string | undefined;
  spaceId?: string | undefined;
  sloId?: string | undefined;
  profileId?: string | undefined;
  notificationStatus?: NotificationStatus | undefined;
  state: AlertStateInfo;
  createdAt: Date;
  updatedAt: Date;
  alertArn: string;
}
export type AlertSummaryList = AlertSummary[];
export interface ListAlertsOutput {
  items: AlertSummary[];
  nextToken?: string | undefined;
}
export interface ListDomainAccessGrantsForOrganizationInput {
  domainId?: string | undefined;
  principalId?: string | undefined;
  principalType?: OrganizationGrantPrincipalType | undefined;
  permission?: OrganizationGrantPermission | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface OrganizationAccessGrantSummary {
  grantId: string;
  grantArn: string;
  name?: string | undefined;
  domainId: string;
  principal: OrganizationAccessGrantPrincipal;
  permission: OrganizationGrantPermission;
  grantType: AccessGrantType;
  createdAt: Date;
  updatedAt: Date;
}
export type OrganizationAccessGrantSummaryList = OrganizationAccessGrantSummary[];
export interface ListDomainAccessGrantsForOrganizationOutput {
  items: OrganizationAccessGrantSummary[];
  nextToken?: string | undefined;
}
export interface ListDomainsInput {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface DomainSummary {
  domainId: string;
  domainArn?: string | undefined;
  name?: string | undefined;
  identityCenterInstanceArn?: string | undefined;
  region?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
  status: DomainStatus;
}
export type DomainSummaryList = DomainSummary[];
export interface ListDomainsOutput {
  items: DomainSummary[];
  nextToken?: string | undefined;
}
export interface ListExperimentRunsInput {
  experimentId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type ExperimentRunSummaryList = ExperimentRunSummary[];
export interface ListExperimentRunsOutput {
  items: ExperimentRunSummary[];
  nextToken?: string | undefined;
}
export interface ListExperimentsInput {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  experimentType?: ExperimentType | undefined;
  targetServiceName?: string | undefined;
  createdAfter?: Date | undefined;
  createdBefore?: Date | undefined;
}
export interface ExperimentSummary {
  experimentId: string;
  experimentArn: string;
  name?: string | undefined;
  target: ExperimentTarget;
  experimentType: ExperimentType;
  experimentConfig: ExperimentConfig;
  runCount: number;
  targetRunCount: number;
  latestRun?: ExperimentRunSummary | undefined;
  baselineRunId?: string | undefined;
  createdAt: Date;
}
export type ExperimentSummaryList = ExperimentSummary[];
export interface ListExperimentsOutput {
  items: ExperimentSummary[];
  nextToken?: string | undefined;
}
export interface ListIntegrationsInput {
  integrationType?: IntegrationType | undefined;
  status?: IntegrationStatus | undefined;
  name?: string | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type IntegrationList = Integration[];
export interface ListIntegrationsOutput {
  items: Integration[];
  nextToken?: string | undefined;
}
export interface ListLookupsRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface LookupSummary {
  name: string;
  arn: string;
  description?: string | undefined;
  columns: string[];
  rowCount: number;
  sizeBytes: number;
  createdAt: Date;
  updatedAt: Date;
}
export type LookupSummaryList = LookupSummary[];
export interface ListLookupsResponse {
  items: LookupSummary[];
  nextToken?: string | undefined;
}
export interface ListOmniDashboardsInput {
  spaceId: string;
  namePrefix?: string | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface OmniDashboardSummary {
  dashboardId: string;
  arn: string;
  name: string;
  createdBy: string;
  description?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export type OmniDashboardSummaryList = OmniDashboardSummary[];
export interface ListOmniDashboardsOutput {
  items: OmniDashboardSummary[];
  nextToken?: string | undefined;
}
export type SloNameFilterList = string[];
export type SloStateList = SloState[];
export interface SloFilterCriteria {
  namePrefix?: string | undefined;
  names?: string[] | undefined;
  ids?: string[] | undefined;
  stateValue?: SloState[] | undefined;
}
export type SloSortField = "NAME" | "STATE" | (string & {});
export type SloSortOrder = "ASC" | "DESC" | (string & {});
export interface ListOmniSlosInput {
  spaceId: string;
  filterCriteria?: SloFilterCriteria | undefined;
  sortBy?: SloSortField | undefined;
  sortOrder?: SloSortOrder | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface OmniSloSummary {
  name: string;
  sloId: string;
  spaceId: string;
  serviceAttributes?: SloServiceAttributes | undefined;
  objective?: SloObjective | undefined;
  state?: SloStateInfo | undefined;
  updatedAt: Date;
  sloArn: string;
}
export type OmniSloSummaryList = OmniSloSummary[];
export interface ListOmniSlosOutput {
  items: OmniSloSummary[];
  nextToken?: string | undefined;
}
export interface ListSpacesInput {
  domainId?: string | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface SpaceSummary {
  spaceId: string;
  name: string;
  spaceArn: string;
  domainArn?: string | undefined;
  region: string;
  ownerAccountId: string;
  status: SpaceStatus;
  statusReason?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export type SpaceSummaryList = SpaceSummary[];
export interface ListSpacesOutput {
  items: SpaceSummary[];
  nextToken?: string | undefined;
}
export interface ListSpacesForOrganizationInput {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface ListSpacesForOrganizationOutput {
  items: SpaceSummary[];
  nextToken?: string | undefined;
}
export type TelemetryType = "LOGS" | "TRACES" | (string & {});
export interface ListTelemetryFieldsRequest {
  dataSetName: string;
  telemetryType?: TelemetryType | undefined;
  startTime?: Date | undefined;
  endTime?: Date | undefined;
  nextToken?: string | undefined;
}
export interface Field {
  name: string;
  children?: Field[] | undefined;
}
export type FieldList = Field[];
export interface ListTelemetryFieldsResponse {
  fields: Field[];
  nextToken?: string | undefined;
}
export interface ListTelemetryQuerySessionsRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface SessionSummary {
  sessionId: string;
  createdAt?: Date | undefined;
  lastActivityAt?: Date | undefined;
  sessionName?: string | undefined;
}
export type SessionSummaryList = SessionSummary[];
export interface ListTelemetryQuerySessionsResponse {
  sessions: SessionSummary[];
  nextToken?: string | undefined;
}
export interface ListViewsRequest {
  type?: ViewType | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ViewSummary {
  name: string;
  type: ViewType;
  description?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export type ViewSummaryList = ViewSummary[];
export interface ListViewsResponse {
  items: ViewSummary[];
  nextToken?: string | undefined;
}
export interface ReportedRunInfo {
  producer: ExperimentProducer;
  rule?: ExperimentRule | undefined;
  control?: ControlSource | undefined;
  evaluators?: ExperimentEvaluator[] | undefined;
  target?: TargetConfig | undefined;
  dataset: ExperimentRunDataset;
  metadata?: { [key: string]: string | redacted.Redacted<string> | undefined } | undefined;
  description?: string | redacted.Redacted<string> | undefined;
  startedAt?: Date | undefined;
}
export type CaseId = string;
export type CaseExecutionStatus =
  | "COMPLETED"
  | "TARGET_ERROR"
  | "TIMED_OUT"
  | "NOT_RUN"
  | (string & {});
export type CaseStatusReason =
  | "TARGET_INVOKE_ERROR"
  | "TARGET_RESPONSE_INVALID"
  | "TURN_TIME_LIMIT"
  | "RUN_STOPPED"
  | "SCORING_THROTTLED"
  | "SCORING_ERROR"
  | "EVALUATOR_ERROR"
  | "SPANS_MISSING"
  | (string & {});
export type ExperimentTraceId = string;
export type CaseText = string | redacted.Redacted<string>;
export type TruncatedField = "input" | "output" | (string & {});
export type TruncatedFieldList = TruncatedField[];
export interface CaseTurn {
  traceId?: string | undefined;
  input?: string | redacted.Redacted<string> | undefined;
  output?: string | redacted.Redacted<string> | undefined;
  truncated?: TruncatedField[] | undefined;
}
export type CaseTurnList = CaseTurn[];
export type ScoringErrorCode =
  | "SCORING_THROTTLED"
  | "SCORING_ERROR"
  | "EVALUATOR_ERROR"
  | "SPANS_MISSING"
  | (string & {});
export interface ScoringError {
  code: ScoringErrorCode;
}
export interface CaseEvaluatorResult {
  evaluatorId: string;
  score?: number | undefined;
  label?: string | redacted.Redacted<string> | undefined;
  explanation?: string | redacted.Redacted<string> | undefined;
  explanationTruncated?: boolean | undefined;
  error?: ScoringError | undefined;
}
export type CaseEvaluatorResultList = CaseEvaluatorResult[];
export interface ExperimentCaseResult {
  caseId: string;
  sessionId?: string | undefined;
  executionStatus: CaseExecutionStatus;
  statusReason?: CaseStatusReason | undefined;
  turns?: CaseTurn[] | undefined;
  evaluators?: CaseEvaluatorResult[] | undefined;
}
export type ExperimentCaseResultList = ExperimentCaseResult[];
export interface PutExperimentRunResultsInput {
  experimentId: string;
  runId: string;
  clientToken?: string | undefined;
  run?: ReportedRunInfo | undefined;
  results: ExperimentCaseResult[];
}
export type CaseStatus =
  | "PASSED"
  | "FAILED"
  | "COMPLETED"
  | "TARGET_ERROR"
  | "TIMED_OUT"
  | "NOT_SCORED"
  | "NOT_RUN"
  | (string & {});
export interface CaseWriteResult {
  caseId: string;
  status: CaseStatus;
  statusReason?: CaseStatusReason | undefined;
}
export type CaseWriteResultList = CaseWriteResult[];
export interface PutExperimentRunResultsOutput {
  experimentId: string;
  runId: string;
  caseWrites: CaseWriteResult[];
  runCreated: boolean;
}
export interface PutIntelligenceConfigurationInput {
  intelligenceEnabled?: boolean | undefined;
  kmsKeyArn?: string | undefined;
  removeKmsKey?: boolean | undefined;
  clientToken?: string | undefined;
  notificationTargets?: IntelligenceNotificationTargetEntry[] | undefined;
  autoInvestigations?: AutoInvestigationEntry[] | undefined;
}
export interface PutIntelligenceConfigurationOutput {
  accountId: string;
  intelligenceEnabled?: boolean | undefined;
  kmsKeyArn?: string | undefined;
  updatedAt: Date;
  createdAt: Date;
  notificationTargets?: IntelligenceNotificationTargetEntry[] | undefined;
  autoInvestigations?: AutoInvestigationEntry[] | undefined;
}
export type SearchPrincipalsNextToken = string;
export interface SearchPrincipalsInput {
  domainId: string;
  searchQuery: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type PrincipalType = "USER" | "GROUP" | (string & {});
export interface PrincipalSearchResult {
  principalId: string;
  principalType: PrincipalType;
  displayName: string;
  userName?: string | undefined;
  description?: string | undefined;
}
export type PrincipalSearchResultList = PrincipalSearchResult[];
export interface SearchPrincipalsOutput {
  results: PrincipalSearchResult[];
  nextToken?: string | undefined;
}
export interface StartExperimentRunInput {
  experimentId: string;
  clientToken?: string | undefined;
  rule?: ExperimentRule | undefined;
  evaluators: ExperimentEvaluator[];
  target: TargetConfig;
  dataset: ExperimentRunDataset;
  control?: ControlSource | undefined;
  metadata?: { [key: string]: string | redacted.Redacted<string> | undefined } | undefined;
  description?: string | redacted.Redacted<string> | undefined;
}
export interface StartExperimentRunOutput {
  run: ExperimentRunDetails;
}
export interface StartTelemetryQueryRequest {
  queryString: string;
  sessionId: string;
}
export interface StartTelemetryQueryResponse {
  queryId: string;
  sessionId: string;
}
export interface StartTelemetryQuerySessionRequest {
  sessionName?: string | undefined;
}
export interface StartTelemetryQuerySessionResponse {
  sessionId: string;
}
export interface StopExperimentRunInput {
  experimentId: string;
  runId: string;
  detail?: string | redacted.Redacted<string> | undefined;
}
export interface StopExperimentRunOutput {
  run: ExperimentRunDetails;
}
export interface StopTelemetryQueryRequest {
  queryId: string;
}
export interface StopTelemetryQueryResponse {}
export interface StopTelemetryQuerySessionRequest {
  sessionId: string;
}
export interface StopTelemetryQuerySessionResponse {}
export interface UpdateAccessProfileInput {
  spaceId: string;
  profileId: string;
  name?: string | undefined;
  description?: string | undefined;
}
export interface UpdateAccessProfileOutput {
  accessProfile: AccessProfile;
}
export interface UpdateAlertInput {
  spaceId: string;
  alertId: string;
  profileId?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  rule?: Rule | undefined;
  notificationsEnabled?: boolean | undefined;
  notificationRules?: NotificationRule[] | undefined;
}
export interface UpdateAlertOutput {}
export interface UpdateDomainInput {
  domainId: string;
  name?: string | undefined;
  identityProviders?: IdentityProvider[] | undefined;
  identityProviderConfiguration?: IdentityProviderConfiguration | undefined;
}
export interface UpdateDomainOutput {
  domain: Domain;
}
export interface UpdateDomainForOrganizationInput {
  domainId: string;
  name?: string | undefined;
  identityProviders?: IdentityProvider[] | undefined;
  identityProviderConfiguration?: IdentityProviderConfiguration | undefined;
}
export interface UpdateDomainForOrganizationOutput {
  organizationDomain: OrganizationDomain;
}
export type ExperimentRunIdOrEmpty = string;
export interface UpdateExperimentInput {
  experimentId: string;
  name?: string | undefined;
  description?: string | redacted.Redacted<string> | undefined;
  experimentConfig?: ExperimentConfig | undefined;
  baselineRunId?: string | undefined;
}
export interface UpdateExperimentOutput {
  experiment: ExperimentDetails;
}
export interface UpdateIntegrationInput {
  identifier: IntegrationIdentifier;
  credential?: IntegrationCredential | undefined;
  integrationAttributes?: { [key: string]: string | undefined } | undefined;
  roleArn?: string | undefined;
}
export interface UpdateIntegrationOutput {
  integration?: Integration | undefined;
}
export interface UpdateLookupRequest {
  identifier: string;
  description?: string | undefined;
  body?: string | redacted.Redacted<string> | undefined;
  queryId?: string | undefined;
  kmsKeyArn?: string | undefined;
}
export interface UpdateLookupResponse {
  arn: string;
  updatedAt: Date;
}
export interface UpdateOmniDashboardInput {
  spaceId: string;
  dashboardId: string;
  body?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
}
export interface UpdateOmniDashboardOutput {
  omniDashboard: OmniDashboard;
}
export interface UpdateOmniSloInput {
  spaceId: string;
  sloId: string;
  name?: string | undefined;
  description?: string | undefined;
  serviceAttributes?: SloServiceAttributes | undefined;
  sli?: Sli | undefined;
  objective?: SloObjective | undefined;
}
export interface UpdateOmniSloOutput {}
export interface UpdateSpaceInput {
  spaceId: string;
  identityCenterConfiguration?: SpaceIdentityCenterConfiguration | undefined;
  name?: string | undefined;
  agentCoreEvaluationRoleArn?: string | undefined;
  encryptionConfiguration?: EncryptionConfiguration | undefined;
}
export interface UpdateSpaceOutput {
  space: Space;
}
export interface UpdateViewRequest {
  name: string;
  definition?: string | undefined;
  description?: string | undefined;
}
export interface UpdateViewResponse {
  name: string;
  type: ViewType;
  description?: string | undefined;
  definition: string;
  createdAt: Date;
  updatedAt: Date;
  arn: string;
}
export type BatchGetOmniSloReportError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the current measurements of up to 50 SLOs in one space: state,
 * attainment, error budget consumed, burn rate over one recent window, and the
 * estimated time the budget runs out.
 *
 * GetOmniSlo and ListOmniSlos report the measurement taken when the state last
 * changed; this operation reports it as of now. Each requested SLO appears exactly
 * once, in reports or in errors. An SLO that does not exist in the space is a
 * NOT_FOUND entry in errors, not a failure of the call.
 */
export const batchGetOmniSloReport: API.OperationMethod<
  BatchGetOmniSloReportInput & RegionInput,
  BatchGetOmniSloReportOutput,
  BatchGetOmniSloReportError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3297, __c103, 1) as any as S.Schema<BatchGetOmniSloReportInput>,
  output: __S(3304, __c103, 8) as any as S.Schema<BatchGetOmniSloReportOutput>,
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
  operationName: "BatchGetOmniSloReport",
  telemetry: TELEMETRY,
  span: "BatchGetOmniSloReport",
}));

export type CompleteExperimentRunError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Completes a run that is reported from the caller's code.
 *
 * Call this after reporting the run's cases with PutExperimentRunResults. The run's status
 * becomes COMPLETED, and the service computes its summary and, when it has a rule, its verdict.
 * Cases that were never reported count as not run. The run record is written to the run's log
 * stream in the experiment's results log group.
 *
 * After the run ends, PutExperimentRunResults calls for it fail with a ConflictException
 * (RUN_TERMINAL).
 */
export const completeExperimentRun: API.OperationMethod<
  CompleteExperimentRunInput & RegionInput,
  CompleteExperimentRunOutput,
  CompleteExperimentRunError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3680, __c115, 0) as any as S.Schema<CompleteExperimentRunInput>,
  output: __S(3818, __c119, 10) as any as S.Schema<CompleteExperimentRunOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CompleteExperimentRun",
  telemetry: TELEMETRY,
  span: "CompleteExperimentRun",
}));

export type CreateAccessGrantError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an AccessGrant that authorizes a principal to perform a set of
 * actions on resources in a space.
 *
 * Optionally narrow the grant with scoped actions that limit it to specific
 * resources and fields. Use ListAccessGrants and GetAccessGrant to retrieve
 * grants, and DeleteAccessGrant to remove them.
 */
export const createAccessGrant: API.OperationMethod<
  CreateAccessGrantInput & RegionInput,
  CreateAccessGrantOutput,
  CreateAccessGrantError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<CreateAccessGrantInput>,
  output: __S(137, __c4, 9) as any as S.Schema<CreateAccessGrantOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAccessGrant",
  telemetry: TELEMETRY,
  span: "CreateAccessGrant",
}));

export type CreateAccessProfileError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an access profile in a space.
 *
 * Use GetAccessProfile and ListAccessProfiles to retrieve profiles,
 * and UpdateAccessProfile to modify one.
 */
export const createAccessProfile: API.OperationMethod<
  CreateAccessProfileInput & RegionInput,
  CreateAccessProfileOutput,
  CreateAccessProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c5, 0) as any as S.Schema<CreateAccessProfileInput>,
  output: __S(193, __c6, 1) as any as S.Schema<CreateAccessProfileOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAccessProfile",
  telemetry: TELEMETRY,
  span: "CreateAccessProfile",
}));

export type CreateAlertError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new alert within a space.
 *
 * Use GetAlert and ListAlerts to retrieve alerts, UpdateAlert to modify one,
 * and DeleteAlert to remove it.
 */
export const createAlert: API.OperationMethod<
  CreateAlertInput & RegionInput,
  CreateAlertOutput,
  CreateAlertError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c7, 0) as any as S.Schema<CreateAlertInput>,
  output: __S(225, __c7, 1) as any as S.Schema<CreateAlertOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAlert",
  telemetry: TELEMETRY,
  span: "CreateAlert",
}));

export type CreateDomainError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a domain with identity provider configuration.
 *
 * Use GetDomain to retrieve the domain, UpdateDomain to change its
 * configuration, and CreateSpace to add spaces within it.
 */
export const createDomain: API.OperationMethod<
  CreateDomainInput & RegionInput,
  CreateDomainOutput,
  CreateDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c13, 0) as any as S.Schema<CreateDomainInput>,
  output: __S(481, __c15, 1) as any as S.Schema<CreateDomainOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDomain",
  telemetry: TELEMETRY,
  span: "CreateDomain",
}));

export type CreateDomainAccessGrantForOrganizationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an AccessGrant that authorizes a principal to administer an
 * organization domain.
 */
export const createDomainAccessGrantForOrganization: API.OperationMethod<
  CreateDomainAccessGrantForOrganizationInput & RegionInput,
  CreateDomainAccessGrantForOrganizationOutput,
  CreateDomainAccessGrantForOrganizationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c16, 0) as any as S.Schema<CreateDomainAccessGrantForOrganizationInput>,
  output: __S(545, __c17, 1) as any as S.Schema<CreateDomainAccessGrantForOrganizationOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDomainAccessGrantForOrganization",
  telemetry: TELEMETRY,
  span: "CreateDomainAccessGrantForOrganization",
}));

export type CreateDomainForOrganizationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an organization-scoped domain for the caller's AWS Organization.
 * Only the organization's management account can call this operation.
 */
export const createDomainForOrganization: API.OperationMethod<
  CreateDomainForOrganizationInput & RegionInput,
  CreateDomainForOrganizationOutput,
  CreateDomainForOrganizationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(576, __c18, 0) as any as S.Schema<CreateDomainForOrganizationInput>,
  output: __S(609, __c19, 1) as any as S.Schema<CreateDomainForOrganizationOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDomainForOrganization",
  telemetry: TELEMETRY,
  span: "CreateDomainForOrganization",
}));

export type CreateExperimentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an experiment.
 *
 * An experiment defines the target its runs are tested against and the configuration for its type; each run
 * specifies the dataset it tests and the evaluators it is scored with. The name, description, and configuration
 * can be changed later, but the target and type cannot.
 *
 * Use GetExperiment to retrieve the experiment, ListExperiments to enumerate experiments, UpdateExperiment to
 * modify it, and DeleteExperiment to remove it.
 */
export const createExperiment: API.OperationMethod<
  CreateExperimentInput & RegionInput,
  CreateExperimentOutput,
  CreateExperimentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(640, __c20, 0) as any as S.Schema<CreateExperimentInput>,
  output: __S(737, __c23, 1) as any as S.Schema<CreateExperimentOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateExperiment",
  telemetry: TELEMETRY,
  span: "CreateExperiment",
}));

export type CreateIntegrationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an integration with a third-party provider. Returns the integration
 * identifier and its initial status; when the provider requires interactive
 * consent, an authorization URL is returned for the user to complete setup.
 */
export const createIntegration: API.OperationMethod<
  CreateIntegrationInput & RegionInput,
  CreateIntegrationOutput,
  CreateIntegrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(768, __c24, 0) as any as S.Schema<CreateIntegrationInput>,
  output: __S(800, __c25, 0) as any as S.Schema<CreateIntegrationOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateIntegration",
  telemetry: TELEMETRY,
  span: "CreateIntegration",
}));

export type CreateLookupError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a lookup table from CSV content.
 *
 * A lookup table is a named set of rows that telemetry queries can join
 * against. Every column is stored as a string. Lookup table names must be
 * unique within the account and Region.
 */
export const createLookup: API.OperationMethod<
  CreateLookupRequest & RegionInput,
  CreateLookupResponse,
  CreateLookupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(896, __c28, 0) as any as S.Schema<CreateLookupRequest>,
  output: __S(897, __c28, 1) as any as S.Schema<CreateLookupResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateLookup",
  telemetry: TELEMETRY,
  span: "CreateLookup",
}));

export type CreateOmniDashboardError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new dashboard within a space.
 *
 * Use GetOmniDashboard and ListOmniDashboards to retrieve dashboards,
 * UpdateOmniDashboard to modify one, and DeleteOmniDashboard to remove it.
 */
export const createOmniDashboard: API.OperationMethod<
  CreateOmniDashboardInput & RegionInput,
  CreateOmniDashboardOutput,
  CreateOmniDashboardError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(928, __c29, 0) as any as S.Schema<CreateOmniDashboardInput>,
  output: __S(961, __c30, 1) as any as S.Schema<CreateOmniDashboardOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateOmniDashboard",
  telemetry: TELEMETRY,
  span: "CreateOmniDashboard",
}));

export type CreateOmniSloError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a service level objective (SLO) within a space.
 *
 * The SLO measures a service against a reliability target over a time window.
 */
export const createOmniSlo: API.OperationMethod<
  CreateOmniSloInput & RegionInput,
  CreateOmniSloOutput,
  CreateOmniSloError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(992, __c31, 0) as any as S.Schema<CreateOmniSloInput>,
  output: __S(1025, __c32, 1) as any as S.Schema<CreateOmniSloOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateOmniSlo",
  telemetry: TELEMETRY,
  span: "CreateOmniSlo",
}));

export type CreateOneTimeDeepLinkCodeError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Generates a one-time code for deep-link authentication.
 *
 * Direct the user's browser to the returned deepLinkUrl before it expires. The code is
 * exchanged for an authenticated, domain-scoped session and can be used only once.
 */
export const createOneTimeDeepLinkCode: API.OperationMethod<
  CreateOneTimeDeepLinkCodeInput & RegionInput,
  CreateOneTimeDeepLinkCodeOutput,
  CreateOneTimeDeepLinkCodeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1152, __c36, 0) as any as S.Schema<CreateOneTimeDeepLinkCodeInput>,
  output: __S(1153, __c36, 1) as any as S.Schema<CreateOneTimeDeepLinkCodeOutput>,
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
  operationName: "CreateOneTimeDeepLinkCode",
  telemetry: TELEMETRY,
  span: "CreateOneTimeDeepLinkCode",
}));

export type CreateProvisioningRolesForOrganizationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates the IAM roles that an organization member account needs before a
 * space can be set up in it: the provisioning role, the space data access role,
 * and the dataset integration role. It also creates an AgentCore evaluation role
 * when `agentCoreEvaluationRoleConfiguration` is set.
 * The provisioning role is reused when it already exists in the target account.
 * The other roles are created once per `clientToken`: retrying with the same
 * token and input returns the same roles.
 *
 * The caller must be the organization's management account or a delegated
 * administrator with an access grant on the organization domain. The target
 * account must be an active member of the same organization as the domain, and
 * must not be the management account.
 *
 * Fails with ServiceQuotaExceededException when the target member account
 * already has the maximum number of roles of a type the call creates, or has
 * reached an IAM quota.
 */
export const createProvisioningRolesForOrganization: API.OperationMethod<
  CreateProvisioningRolesForOrganizationInput & RegionInput,
  CreateProvisioningRolesForOrganizationOutput,
  CreateProvisioningRolesForOrganizationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1185, __c37, 1) as any as S.Schema<CreateProvisioningRolesForOrganizationInput>,
  output: __S(1187, __c37, 3) as any as S.Schema<CreateProvisioningRolesForOrganizationOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateProvisioningRolesForOrganization",
  telemetry: TELEMETRY,
  span: "CreateProvisioningRolesForOrganization",
}));

export type CreateSpaceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a space in a domain.
 *
 * Use GetSpace to retrieve the space, ListSpaces to enumerate spaces,
 * UpdateSpace to modify it, and DeleteSpace to remove it.
 */
export const createSpace: API.OperationMethod<
  CreateSpaceInput & RegionInput,
  CreateSpaceOutput,
  CreateSpaceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1248, __c39, 0) as any as S.Schema<CreateSpaceInput>,
  output: __S(1283, __c40, 3) as any as S.Schema<CreateSpaceOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateSpace",
  telemetry: TELEMETRY,
  span: "CreateSpace",
}));

export type CreateViewError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new SQL view.
 *
 * A view is a named, reusable SQL query that can be referenced from
 * telemetry queries. View names must be unique within the account and
 * region. Only USER views can be created -- MANAGED views are provisioned
 * by AWS.
 */
export const createView: API.OperationMethod<
  CreateViewRequest & RegionInput,
  CreateViewResponse,
  CreateViewError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1312, __c41, 0) as any as S.Schema<CreateViewRequest>,
  output: __S(1344, __c42, 0) as any as S.Schema<CreateViewResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateView",
  telemetry: TELEMETRY,
  span: "CreateView",
}));

export type DeleteAccessGrantError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes an existing AccessGrant, revoking the access it granted.
 *
 * A service-managed grant cannot be deleted.
 */
export const deleteAccessGrant: API.OperationMethod<
  DeleteAccessGrantInput & RegionInput,
  DeleteAccessGrantOutput,
  DeleteAccessGrantError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1376, __c43, 0) as any as S.Schema<DeleteAccessGrantInput>,
  output: __S(1216, __c38, 0) as any as S.Schema<DeleteAccessGrantOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAccessGrant",
  telemetry: TELEMETRY,
  span: "DeleteAccessGrant",
}));

export type DeleteAccessProfileError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes an access profile.
 *
 * An access profile cannot be deleted while access grants reference it.
 */
export const deleteAccessProfile: API.OperationMethod<
  DeleteAccessProfileInput & RegionInput,
  DeleteAccessProfileOutput,
  DeleteAccessProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1408, __c44, 0) as any as S.Schema<DeleteAccessProfileInput>,
  output: __S(1216, __c38, 0) as any as S.Schema<DeleteAccessProfileOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAccessProfile",
  telemetry: TELEMETRY,
  span: "DeleteAccessProfile",
}));

export type DeleteAlertError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an alert by its identifier.
 *
 * Idempotent: deleting an alert that has already been removed succeeds without error.
 */
export const deleteAlert: API.OperationMethod<
  DeleteAlertInput & RegionInput,
  DeleteAlertOutput,
  DeleteAlertError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1440, __c45, 0) as any as S.Schema<DeleteAlertInput>,
  output: __S(1216, __c38, 0) as any as S.Schema<DeleteAlertOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAlert",
  telemetry: TELEMETRY,
  span: "DeleteAlert",
}));

export type DeleteDomainError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes a domain and all of its resources. Call this operation in the Region
 * where the domain was created.
 *
 * A domain cannot be deleted while it contains spaces.
 */
export const deleteDomain: API.OperationMethod<
  DeleteDomainInput & RegionInput,
  DeleteDomainOutput,
  DeleteDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1472, __c46, 0) as any as S.Schema<DeleteDomainInput>,
  output: __S(1216, __c38, 0) as any as S.Schema<DeleteDomainOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDomain",
  telemetry: TELEMETRY,
  span: "DeleteDomain",
}));

export type DeleteDomainAccessGrantForOrganizationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes an existing organization access grant, revoking the access it
 * granted.
 *
 * A service-managed grant cannot be deleted.
 */
export const deleteDomainAccessGrantForOrganization: API.OperationMethod<
  DeleteDomainAccessGrantForOrganizationInput & RegionInput,
  DeleteDomainAccessGrantForOrganizationOutput,
  DeleteDomainAccessGrantForOrganizationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1504, __c47, 0) as any as S.Schema<DeleteDomainAccessGrantForOrganizationInput>,
  output: __S(1216, __c38, 0) as any as S.Schema<DeleteDomainAccessGrantForOrganizationOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDomainAccessGrantForOrganization",
  telemetry: TELEMETRY,
  span: "DeleteDomainAccessGrantForOrganization",
}));

export type DeleteDomainForOrganizationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes an organization domain and all of its resources. Call this operation in the
 * Region where the domain was created.
 *
 * A domain cannot be deleted while it contains spaces.
 */
export const deleteDomainForOrganization: API.OperationMethod<
  DeleteDomainForOrganizationInput & RegionInput,
  DeleteDomainForOrganizationOutput,
  DeleteDomainForOrganizationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1536, __c48, 0) as any as S.Schema<DeleteDomainForOrganizationInput>,
  output: __S(1216, __c38, 0) as any as S.Schema<DeleteDomainForOrganizationOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDomainForOrganization",
  telemetry: TELEMETRY,
  span: "DeleteDomainForOrganization",
}));

export type DeleteExperimentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an experiment and its runs.
 *
 * The runs' stored results and cases are also deleted; records in the caller's log group are kept. Fails with a
 * ConflictException while a run is RUNNING or STOPPING; stop the runs first. Deleting an experiment that does not
 * exist or was already deleted succeeds.
 *
 * A large experiment can take more than one call: while the delete is still in progress, the call fails with a
 * ConflictException (DELETE_IN_PROGRESS), and repeating the call continues it.
 */
export const deleteExperiment: API.OperationMethod<
  DeleteExperimentInput & RegionInput,
  DeleteExperimentOutput,
  DeleteExperimentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1568, __c49, 0) as any as S.Schema<DeleteExperimentInput>,
  output: __S(1216, __c38, 0) as any as S.Schema<DeleteExperimentOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteExperiment",
  telemetry: TELEMETRY,
  span: "DeleteExperiment",
}));

export type DeleteExperimentRunError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a run that has ended.
 *
 * Also deletes the run's stored results and cases, and the live control run of a target run.
 * Records in the experiment's results log group, in the log stream {experimentId}/{runId}, are
 * kept, so a deleted run's ID cannot be reused: PutExperimentRunResults fails with a
 * ConflictException (RUN_ID_DELETED). Deleting a run that does not exist or was already deleted
 * succeeds, but the experiment must exist.
 *
 * Fails with a ConflictException (RUN_ACTIVE) while the run is RUNNING or STOPPING; stop or
 * complete it first. Also fails with RUN_REFERENCED for a live control run while its target run
 * exists, and for the control of a RUNNING or STOPPING run. A run with many cases can need more
 * than one call: DELETE_IN_PROGRESS means the delete is still in progress, and repeating the call
 * continues it.
 */
export const deleteExperimentRun: API.OperationMethod<
  DeleteExperimentRunInput & RegionInput,
  DeleteExperimentRunOutput,
  DeleteExperimentRunError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1600, __c50, 0) as any as S.Schema<DeleteExperimentRunInput>,
  output: __S(1216, __c38, 0) as any as S.Schema<DeleteExperimentRunOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteExperimentRun",
  telemetry: TELEMETRY,
  span: "DeleteExperimentRun",
}));

export type DeleteIntegrationError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an integration. Returns the resulting status.
 */
export const deleteIntegration: API.OperationMethod<
  DeleteIntegrationInput & RegionInput,
  DeleteIntegrationOutput,
  DeleteIntegrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1632, __c51, 0) as any as S.Schema<DeleteIntegrationInput>,
  output: __S(1216, __c38, 0) as any as S.Schema<DeleteIntegrationOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteIntegration",
  telemetry: TELEMETRY,
  span: "DeleteIntegration",
}));

export type DeleteLookupError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the specified lookup table.
 *
 * Queries that join against the lookup table fail after it is deleted.
 */
export const deleteLookup: API.OperationMethod<
  DeleteLookupRequest & RegionInput,
  DeleteLookupResponse,
  DeleteLookupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1696, __c53, 0) as any as S.Schema<DeleteLookupRequest>,
  output: __S(1216, __c38, 0) as any as S.Schema<DeleteLookupResponse>,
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
  operationName: "DeleteLookup",
  telemetry: TELEMETRY,
  span: "DeleteLookup",
}));

export type DeleteOmniDashboardError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes a dashboard from a space.
 */
export const deleteOmniDashboard: API.OperationMethod<
  DeleteOmniDashboardInput & RegionInput,
  DeleteOmniDashboardOutput,
  DeleteOmniDashboardError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1728, __c54, 0) as any as S.Schema<DeleteOmniDashboardInput>,
  output: __S(1216, __c38, 0) as any as S.Schema<DeleteOmniDashboardOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteOmniDashboard",
  telemetry: TELEMETRY,
  span: "DeleteOmniDashboard",
}));

export type DeleteOmniSloError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an SLO by its identifier and stops its evaluation.
 *
 * Idempotent: deleting an SLO that has already been removed succeeds without
 * error.
 *
 * An SLO that alerts reference is refused with a ConflictException
 * (conflictType RESOURCE_IN_USE) unless force is true. The error does not name
 * the alerts; ListAlerts with filterCriteria.sloIds lists them. With force, the
 * alerts are not changed: the SLO's metrics stop being published, so they
 * report their noData state (NODATA by default) until they are deleted or
 * pointed at another SLO.
 */
export const deleteOmniSlo: API.OperationMethod<
  DeleteOmniSloInput & RegionInput,
  DeleteOmniSloOutput,
  DeleteOmniSloError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1760, __c55, 0) as any as S.Schema<DeleteOmniSloInput>,
  output: __S(1216, __c38, 0) as any as S.Schema<DeleteOmniSloOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteOmniSlo",
  telemetry: TELEMETRY,
  span: "DeleteOmniSlo",
}));

export type DeleteSpaceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes a space and all of its resources.
 */
export const deleteSpace: API.OperationMethod<
  DeleteSpaceInput & RegionInput,
  DeleteSpaceOutput,
  DeleteSpaceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1792, __c56, 0) as any as S.Schema<DeleteSpaceInput>,
  output: __S(1216, __c38, 0) as any as S.Schema<DeleteSpaceOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteSpace",
  telemetry: TELEMETRY,
  span: "DeleteSpace",
}));

export type DeleteViewError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the specified view.
 *
 * Queries that reference the view fail after it is deleted. Managed views
 * cannot be deleted.
 */
export const deleteView: API.OperationMethod<
  DeleteViewRequest & RegionInput,
  DeleteViewResponse,
  DeleteViewError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1824, __c57, 0) as any as S.Schema<DeleteViewRequest>,
  output: __S(1216, __c38, 0) as any as S.Schema<DeleteViewResponse>,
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
  operationName: "DeleteView",
  telemetry: TELEMETRY,
  span: "DeleteView",
}));

export type GetAccessGrantError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the full detail of a single AccessGrant by ID.
 */
export const getAccessGrant: API.OperationMethod<
  GetAccessGrantInput & RegionInput,
  GetAccessGrantOutput,
  GetAccessGrantError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1856, __c58, 0) as any as S.Schema<GetAccessGrantInput>,
  output: __S(137, __c4, 9) as any as S.Schema<GetAccessGrantOutput>,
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
  operationName: "GetAccessGrant",
  telemetry: TELEMETRY,
  span: "GetAccessGrant",
}));

export type GetAccessProfileError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves an access profile by ID.
 *
 * The response indicates whether the calling principal is currently allowed to
 * assume the profile.
 */
export const getAccessProfile: API.OperationMethod<
  GetAccessProfileInput & RegionInput,
  GetAccessProfileOutput,
  GetAccessProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1888, __c59, 0) as any as S.Schema<GetAccessProfileInput>,
  output: __S(193, __c6, 1) as any as S.Schema<GetAccessProfileOutput>,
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
  operationName: "GetAccessProfile",
  telemetry: TELEMETRY,
  span: "GetAccessProfile",
}));

export type GetAlertError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a single alert by its identifier.
 *
 * Use ListAlerts to enumerate alerts in the space.
 */
export const getAlert: API.OperationMethod<
  GetAlertInput & RegionInput,
  GetAlertOutput,
  GetAlertError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1920, __c60, 0) as any as S.Schema<GetAlertInput>,
  output: __S(1921, __c60, 1) as any as S.Schema<GetAlertOutput>,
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
  operationName: "GetAlert",
  telemetry: TELEMETRY,
  span: "GetAlert",
}));

export type GetContextGraphError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Queries the context graph with filtering, traversal, and pagination support.
 *
 * Pagination note: nodes and edges are returned together as a coherent
 * subgraph. Pagination cursors advance over nodes (the primary collection);
 * each page includes all edges connecting nodes within that page. Callers
 * should treat nodes as the paginated collection and edges as supplementary
 * relationship data attached to those nodes.
 */
export const getContextGraph: API.PaginatedOperationMethod<
  GetContextGraphInput & RegionInput,
  GetContextGraphOutput,
  GetContextGraphError,
  Credentials | HttpClient.HttpClient,
  Node
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1956, __c61, 4) as any as S.Schema<GetContextGraphInput>,
  output: __S(1972, __c61, 20) as any as S.Schema<GetContextGraphOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetContextGraph",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "nodes",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetContextGraph",
})) as any;

export type GetDomainError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the details of a domain by ID.
 */
export const getDomain: API.OperationMethod<
  GetDomainInput & RegionInput,
  GetDomainOutput,
  GetDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2016, __c63, 0) as any as S.Schema<GetDomainInput>,
  output: __S(481, __c15, 1) as any as S.Schema<GetDomainOutput>,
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
  operationName: "GetDomain",
  telemetry: TELEMETRY,
  span: "GetDomain",
}));

export type GetDomainAccessGrantForOrganizationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the full detail of a single organization access grant by ID.
 */
export const getDomainAccessGrantForOrganization: API.OperationMethod<
  GetDomainAccessGrantForOrganizationInput & RegionInput,
  GetDomainAccessGrantForOrganizationOutput,
  GetDomainAccessGrantForOrganizationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2048, __c64, 0) as any as S.Schema<GetDomainAccessGrantForOrganizationInput>,
  output: __S(545, __c17, 1) as any as S.Schema<GetDomainAccessGrantForOrganizationOutput>,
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
  operationName: "GetDomainAccessGrantForOrganization",
  telemetry: TELEMETRY,
  span: "GetDomainAccessGrantForOrganization",
}));

export type GetDomainForOrganizationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the details of an organization domain by ID.
 */
export const getDomainForOrganization: API.OperationMethod<
  GetDomainForOrganizationInput & RegionInput,
  GetDomainForOrganizationOutput,
  GetDomainForOrganizationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2080, __c65, 0) as any as S.Schema<GetDomainForOrganizationInput>,
  output: __S(609, __c19, 1) as any as S.Schema<GetDomainForOrganizationOutput>,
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
  operationName: "GetDomainForOrganization",
  telemetry: TELEMETRY,
  span: "GetDomainForOrganization",
}));

export type GetExperimentError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the details of an experiment by ID.
 *
 * The response includes the experiment's target, type, configuration, run count, latest run, and baseline run.
 * To read the experiment's tags, call ListTagsForResource with its ARN. Use ListExperiments to enumerate
 * experiments.
 */
export const getExperiment: API.OperationMethod<
  GetExperimentInput & RegionInput,
  GetExperimentOutput,
  GetExperimentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2112, __c66, 0) as any as S.Schema<GetExperimentInput>,
  output: __S(737, __c23, 1) as any as S.Schema<GetExperimentOutput>,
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
  operationName: "GetExperiment",
  telemetry: TELEMETRY,
  span: "GetExperiment",
}));

export type GetExperimentRunError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the details of a run.
 *
 * The response includes the run's status, progress, case summary, evaluator metrics and, when it
 * has a rule, its verdict and the checks behind it. For a hosted run, it also includes the batch
 * evaluation's progress.
 */
export const getExperimentRun: API.OperationMethod<
  GetExperimentRunInput & RegionInput,
  GetExperimentRunOutput,
  GetExperimentRunError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2144, __c67, 0) as any as S.Schema<GetExperimentRunInput>,
  output: __S(3818, __c119, 10) as any as S.Schema<GetExperimentRunOutput>,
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
  operationName: "GetExperimentRun",
  telemetry: TELEMETRY,
  span: "GetExperimentRun",
}));

export type GetIntegrationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the details of a single integration, identified by its identifier,
 * Amazon Resource Name, or name.
 */
export const getIntegration: API.OperationMethod<
  GetIntegrationInput & RegionInput,
  GetIntegrationOutput,
  GetIntegrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2176, __c68, 0) as any as S.Schema<GetIntegrationInput>,
  output: __S(800, __c25, 0) as any as S.Schema<GetIntegrationOutput>,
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
  operationName: "GetIntegration",
  telemetry: TELEMETRY,
  span: "GetIntegration",
}));

export type GetIntelligenceConfigurationError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the intelligence configuration for the calling account in the current Region. The
 * account is the account of the caller's credentials; the request does not name it. If the
 * account has no configuration yet, the response is the default configuration, with
 * intelligenceEnabled set to false.
 */
export const getIntelligenceConfiguration: API.OperationMethod<
  GetIntelligenceConfigurationInput & RegionInput,
  GetIntelligenceConfigurationOutput,
  GetIntelligenceConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2208, __c69, 0) as any as S.Schema<GetIntelligenceConfigurationInput>,
  output: __S(2245, __c70, 5) as any as S.Schema<GetIntelligenceConfigurationOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetIntelligenceConfiguration",
  telemetry: TELEMETRY,
  span: "GetIntelligenceConfiguration",
}));

export type GetLookupError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the metadata of the specified lookup table.
 */
export const getLookup: API.OperationMethod<
  GetLookupRequest & RegionInput,
  GetLookupResponse,
  GetLookupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2272, __c71, 0) as any as S.Schema<GetLookupRequest>,
  output: __S(2273, __c71, 1) as any as S.Schema<GetLookupResponse>,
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
  operationName: "GetLookup",
  telemetry: TELEMETRY,
  span: "GetLookup",
}));

export type GetLookupDataError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the content of the specified lookup table as CSV.
 */
export const getLookupData: API.OperationMethod<
  GetLookupDataRequest & RegionInput,
  GetLookupDataResponse,
  GetLookupDataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2304, __c72, 0) as any as S.Schema<GetLookupDataRequest>,
  output: __S(2305, __c72, 1) as any as S.Schema<GetLookupDataResponse>,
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
  operationName: "GetLookupData",
  telemetry: TELEMETRY,
  span: "GetLookupData",
}));

export type GetOmniDashboardError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a dashboard by ID within a space.
 */
export const getOmniDashboard: API.OperationMethod<
  GetOmniDashboardInput & RegionInput,
  GetOmniDashboardOutput,
  GetOmniDashboardError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2336, __c73, 0) as any as S.Schema<GetOmniDashboardInput>,
  output: __S(961, __c30, 1) as any as S.Schema<GetOmniDashboardOutput>,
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
  operationName: "GetOmniDashboard",
  telemetry: TELEMETRY,
  span: "GetOmniDashboard",
}));

export type GetOmniSloError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a single service level objective (SLO) by its identifier, including
 * its definition and its current state.
 *
 * The state reports the measurement taken when the state last changed, not a
 * live figure. Use ListOmniSlos to enumerate the SLOs in a space.
 */
export const getOmniSlo: API.OperationMethod<
  GetOmniSloInput & RegionInput,
  GetOmniSloOutput,
  GetOmniSloError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2368, __c74, 0) as any as S.Schema<GetOmniSloInput>,
  output: __S(1025, __c32, 1) as any as S.Schema<GetOmniSloOutput>,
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
  operationName: "GetOmniSlo",
  telemetry: TELEMETRY,
  span: "GetOmniSlo",
}));

export type GetSpaceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the details of a space by ID.
 */
export const getSpace: API.OperationMethod<
  GetSpaceInput & RegionInput,
  GetSpaceOutput,
  GetSpaceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2400, __c75, 0) as any as S.Schema<GetSpaceInput>,
  output: __S(1283, __c40, 3) as any as S.Schema<GetSpaceOutput>,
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
  operationName: "GetSpace",
  telemetry: TELEMETRY,
  span: "GetSpace",
}));

export type GetSpaceCredentialsForOrganizationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns temporary credentials for a space in an organization member account.
 * The credentials are valid for one hour.
 *
 * The caller must be the organization's management account or a delegated
 * administrator with access to the target space. The target account must be an
 * active member of the same organization as the domain, and the space must
 * already exist.
 */
export const getSpaceCredentialsForOrganization: API.OperationMethod<
  GetSpaceCredentialsForOrganizationInput & RegionInput,
  GetSpaceCredentialsForOrganizationOutput,
  GetSpaceCredentialsForOrganizationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2433, __c76, 1) as any as S.Schema<GetSpaceCredentialsForOrganizationInput>,
  output: __S(2465, __c77, 1) as any as S.Schema<GetSpaceCredentialsForOrganizationOutput>,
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
  operationName: "GetSpaceCredentialsForOrganization",
  telemetry: TELEMETRY,
  span: "GetSpaceCredentialsForOrganization",
}));

export type GetSpaceDataAccessError =
  | AccessDeniedException
  | InternalServerException
  | PolicyTooLargeException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns temporary credentials for working with data in a space, limited to the actions
 * you request.
 *
 * The credentials allow only the requested actions that can be granted in the space and
 * that your access grants allow. Requested actions that cannot be conferred are ignored
 * rather than rejected.
 */
export const getSpaceDataAccess: API.OperationMethod<
  GetSpaceDataAccessInput & RegionInput,
  GetSpaceDataAccessOutput,
  GetSpaceDataAccessError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2498, __c78, 2) as any as S.Schema<GetSpaceDataAccessInput>,
  output: __S(2465, __c77, 1) as any as S.Schema<GetSpaceDataAccessOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    PolicyTooLargeException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSpaceDataAccess",
  telemetry: TELEMETRY,
  span: "GetSpaceDataAccess",
}));

export type GetTelemetryQueryResultsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the results for the specified query.
 */
export const getTelemetryQueryResults: API.PaginatedOperationMethod<
  GetTelemetryQueryResultsRequest & RegionInput,
  GetTelemetryQueryResultsResponse,
  GetTelemetryQueryResultsError,
  Credentials | HttpClient.HttpClient,
  { [key: string]: string | undefined }
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2528, __c79, 0) as any as S.Schema<GetTelemetryQueryResultsRequest>,
  output: __S(2531, __c79, 3) as any as S.Schema<GetTelemetryQueryResultsResponse>,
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
  operationName: "GetTelemetryQueryResults",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "rows",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetTelemetryQueryResults",
})) as any;

export type GetViewError =
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the definition and metadata of the specified view.
 */
export const getView: API.OperationMethod<
  GetViewRequest & RegionInput,
  GetViewResponse,
  GetViewError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2560, __c80, 0) as any as S.Schema<GetViewRequest>,
  output: __S(1344, __c42, 0) as any as S.Schema<GetViewResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetView",
  telemetry: TELEMETRY,
  span: "GetView",
}));

export type ListAccessGrantsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns AccessGrants, with optional filtering by domain, space, principal, or
 * permission. A grant is returned only when it matches every filter supplied.
 * With no filters, returns the grants for the current account and Region.
 */
export const listAccessGrants: API.PaginatedOperationMethod<
  ListAccessGrantsInput & RegionInput,
  ListAccessGrantsOutput,
  ListAccessGrantsError,
  Credentials | HttpClient.HttpClient,
  AccessGrantSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2592, __c81, 0) as any as S.Schema<ListAccessGrantsInput>,
  output: __S(2595, __c81, 3) as any as S.Schema<ListAccessGrantsOutput>,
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
  operationName: "ListAccessGrants",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAccessGrants",
})) as any;

export type ListAccessProfilesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the access profiles in a space.
 */
export const listAccessProfiles: API.PaginatedOperationMethod<
  ListAccessProfilesInput & RegionInput,
  ListAccessProfilesOutput,
  ListAccessProfilesError,
  Credentials | HttpClient.HttpClient,
  AccessProfileSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2624, __c82, 0) as any as S.Schema<ListAccessProfilesInput>,
  output: __S(2627, __c82, 3) as any as S.Schema<ListAccessProfilesOutput>,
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
  operationName: "ListAccessProfiles",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAccessProfiles",
})) as any;

export type ListAlertsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists alerts within a space, optionally filtered by exact name(s),
 * a single name prefix, or exact alertId(s), with pagination.
 *
 * Use GetAlert to retrieve a single alert's full detail.
 */
export const listAlerts: API.PaginatedOperationMethod<
  ListAlertsInput & RegionInput,
  ListAlertsOutput,
  ListAlertsError,
  Credentials | HttpClient.HttpClient,
  AlertSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2657, __c83, 1) as any as S.Schema<ListAlertsInput>,
  output: __S(2660, __c83, 4) as any as S.Schema<ListAlertsOutput>,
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
  operationName: "ListAlerts",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAlerts",
})) as any;

export type ListDomainAccessGrantsForOrganizationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns organization-level domain access grants, with optional filtering by
 * domain, principal, or permission. A grant is returned only when it matches
 * every filter supplied. With no filters, returns the grants for the caller's
 * organization.
 */
export const listDomainAccessGrantsForOrganization: API.PaginatedOperationMethod<
  ListDomainAccessGrantsForOrganizationInput & RegionInput,
  ListDomainAccessGrantsForOrganizationOutput,
  ListDomainAccessGrantsForOrganizationError,
  Credentials | HttpClient.HttpClient,
  OrganizationAccessGrantSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2688, __c84, 0) as any as S.Schema<ListDomainAccessGrantsForOrganizationInput>,
  output: __S(2691, __c84, 3) as any as S.Schema<ListDomainAccessGrantsForOrganizationOutput>,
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
  operationName: "ListDomainAccessGrantsForOrganization",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDomainAccessGrantsForOrganization",
})) as any;

export type ListDomainsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the caller's domains: the account-scoped domain and the
 * organization-scoped domain, if either exists. At most two domains are returned.
 */
export const listDomains: API.PaginatedOperationMethod<
  ListDomainsInput & RegionInput,
  ListDomainsOutput,
  ListDomainsError,
  Credentials | HttpClient.HttpClient,
  DomainSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2720, __c85, 0) as any as S.Schema<ListDomainsInput>,
  output: __S(2723, __c85, 3) as any as S.Schema<ListDomainsOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDomains",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDomains",
})) as any;

export type ListExperimentRunsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the runs of an experiment.
 *
 * Returns a summary for each run, newest first. Use GetExperimentRun to retrieve a single run's
 * full details.
 */
export const listExperimentRuns: API.PaginatedOperationMethod<
  ListExperimentRunsInput & RegionInput,
  ListExperimentRunsOutput,
  ListExperimentRunsError,
  Credentials | HttpClient.HttpClient,
  ExperimentRunSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2752, __c86, 0) as any as S.Schema<ListExperimentRunsInput>,
  output: __S(2754, __c86, 2) as any as S.Schema<ListExperimentRunsOutput>,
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
  operationName: "ListExperimentRuns",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListExperimentRuns",
})) as any;

export type ListExperimentsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the experiments in the caller's account.
 *
 * Returns a summary for each experiment, newest first. Results can be filtered by experiment type, target service
 * name, and creation time. An experiment is returned only when it matches every specified filter. Use GetExperiment
 * to retrieve a single experiment's full detail. To find experiments by tag, use the Resource Groups Tagging API.
 */
export const listExperiments: API.PaginatedOperationMethod<
  ListExperimentsInput & RegionInput,
  ListExperimentsOutput,
  ListExperimentsError,
  Credentials | HttpClient.HttpClient,
  ExperimentSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2784, __c87, 0) as any as S.Schema<ListExperimentsInput>,
  output: __S(2787, __c87, 3) as any as S.Schema<ListExperimentsOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListExperiments",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListExperiments",
})) as any;

export type ListIntegrationsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the integrations in the account, optionally filtered by type, status,
 * or name. Results are paginated.
 */
export const listIntegrations: API.PaginatedOperationMethod<
  ListIntegrationsInput & RegionInput,
  ListIntegrationsOutput,
  ListIntegrationsError,
  Credentials | HttpClient.HttpClient,
  Integration
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2816, __c88, 0) as any as S.Schema<ListIntegrationsInput>,
  output: __S(2818, __c88, 2) as any as S.Schema<ListIntegrationsOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListIntegrations",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListIntegrations",
})) as any;

export type ListLookupsError =
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the lookup tables in the caller's account and Region.
 *
 * Returns a summary for each table. Content is not included.
 */
export const listLookups: API.PaginatedOperationMethod<
  ListLookupsRequest & RegionInput,
  ListLookupsResponse,
  ListLookupsError,
  Credentials | HttpClient.HttpClient,
  LookupSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2848, __c89, 0) as any as S.Schema<ListLookupsRequest>,
  output: __S(2851, __c89, 3) as any as S.Schema<ListLookupsResponse>,
  errors: [InternalServerException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListLookups",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListLookups",
})) as any;

export type ListOmniDashboardsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the dashboards in a space, optionally filtered by name prefix.
 */
export const listOmniDashboards: API.PaginatedOperationMethod<
  ListOmniDashboardsInput & RegionInput,
  ListOmniDashboardsOutput,
  ListOmniDashboardsError,
  Credentials | HttpClient.HttpClient,
  OmniDashboardSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2880, __c90, 0) as any as S.Schema<ListOmniDashboardsInput>,
  output: __S(2883, __c90, 3) as any as S.Schema<ListOmniDashboardsOutput>,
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
  operationName: "ListOmniDashboards",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListOmniDashboards",
})) as any;

export type ListOmniSlosError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the SLOs in a space, with their current state, optionally filtered and
 * sorted, with pagination.
 *
 * Each item reports the measurement taken when its state last changed.
 */
export const listOmniSlos: API.PaginatedOperationMethod<
  ListOmniSlosInput & RegionInput,
  ListOmniSlosOutput,
  ListOmniSlosError,
  Credentials | HttpClient.HttpClient,
  OmniSloSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2913, __c91, 1) as any as S.Schema<ListOmniSlosInput>,
  output: __S(2916, __c91, 4) as any as S.Schema<ListOmniSlosOutput>,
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
  operationName: "ListOmniSlos",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListOmniSlos",
})) as any;

export type ListSpacesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the spaces in the account, optionally filtered by domain.
 */
export const listSpaces: API.PaginatedOperationMethod<
  ListSpacesInput & RegionInput,
  ListSpacesOutput,
  ListSpacesError,
  Credentials | HttpClient.HttpClient,
  SpaceSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2944, __c92, 0) as any as S.Schema<ListSpacesInput>,
  output: __S(2978, __c93, 2) as any as S.Schema<ListSpacesOutput>,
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
  operationName: "ListSpaces",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSpaces",
})) as any;

export type ListSpacesForOrganizationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the spaces across all member accounts in the organization.
 */
export const listSpacesForOrganization: API.PaginatedOperationMethod<
  ListSpacesForOrganizationInput & RegionInput,
  ListSpacesForOrganizationOutput,
  ListSpacesForOrganizationError,
  Credentials | HttpClient.HttpClient,
  SpaceSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3008, __c94, 0) as any as S.Schema<ListSpacesForOrganizationInput>,
  output: __S(2978, __c93, 2) as any as S.Schema<ListSpacesForOrganizationOutput>,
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
  operationName: "ListSpacesForOrganization",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSpacesForOrganization",
})) as any;

export type ListTelemetryFieldsError =
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists fields available for telemetry queries.
 *
 * Returns a list of fields included in the specified dataset, granular
 * to telemetry type. Returned field names reflect the exact stored casing
 * and are case-sensitive when referenced in query expressions; the query
 * engine does not normalize identifier case.
 */
export const listTelemetryFields: API.PaginatedOperationMethod<
  ListTelemetryFieldsRequest & RegionInput,
  ListTelemetryFieldsResponse,
  ListTelemetryFieldsError,
  Credentials | HttpClient.HttpClient,
  Field
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3040, __c95, 0) as any as S.Schema<ListTelemetryFieldsRequest>,
  output: __S(3043, __c95, 3) as any as S.Schema<ListTelemetryFieldsResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTelemetryFields",
  pagination: { inputToken: "nextToken", outputToken: "nextToken", items: "fields" } as const,
  telemetry: TELEMETRY,
  span: "ListTelemetryFields",
})) as any;

export type ListTelemetryQuerySessionsError =
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists telemetry query sessions.
 *
 * Returns a list of telemetry query sessions owned by the caller.
 */
export const listTelemetryQuerySessions: API.PaginatedOperationMethod<
  ListTelemetryQuerySessionsRequest & RegionInput,
  ListTelemetryQuerySessionsResponse,
  ListTelemetryQuerySessionsError,
  Credentials | HttpClient.HttpClient,
  SessionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3072, __c96, 0) as any as S.Schema<ListTelemetryQuerySessionsRequest>,
  output: __S(3075, __c96, 3) as any as S.Schema<ListTelemetryQuerySessionsResponse>,
  errors: [InternalServerException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTelemetryQuerySessions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "sessions",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTelemetryQuerySessions",
})) as any;

export type ListViewsError =
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the views in the caller's account and region.
 *
 * Returns a summary for each view, optionally filtered by view type. View
 * definitions are not included -- use GetView to retrieve them.
 */
export const listViews: API.PaginatedOperationMethod<
  ListViewsRequest & RegionInput,
  ListViewsResponse,
  ListViewsError,
  Credentials | HttpClient.HttpClient,
  ViewSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3104, __c97, 0) as any as S.Schema<ListViewsRequest>,
  output: __S(3107, __c97, 3) as any as S.Schema<ListViewsResponse>,
  errors: [InternalServerException, ThrottlingException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListViews",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListViews",
})) as any;

export type PutExperimentRunResultsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Reports a batch of scored cases for a run.
 *
 * Applies to runs reported from the caller's code (REPORTED runs). Each call reports up to 25
 * cases. The first call with a new runId creates the run and must include the run block. Repeat
 * the call to report more cases, then call CompleteExperimentRun to end the run. Fails with a
 * ConflictException (RUN_TERMINAL) for a run that has ended, and (RUN_ID_DELETED) for the runId
 * of a deleted run.
 *
 * The batch is atomic: an invalid item fails the whole request with a ValidationException that
 * names the item and field (for example, results[3].caseId), and nothing is written. A request is
 * at most 1 MB, and each results item at most 256 KB as canonical JSON. A larger item fails with
 * a ValidationException, and a larger request is rejected before it reaches the API.
 */
export const putExperimentRunResults: API.OperationMethod<
  PutExperimentRunResultsInput & RegionInput,
  PutExperimentRunResultsOutput,
  PutExperimentRunResultsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3144, __c98, 8) as any as S.Schema<PutExperimentRunResultsInput>,
  output: __S(3147, __c98, 11) as any as S.Schema<PutExperimentRunResultsOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutExperimentRunResults",
  telemetry: TELEMETRY,
  span: "PutExperimentRunResults",
}));

export type PutIntelligenceConfigurationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates or updates the intelligence configuration for the calling account in the current
 * Region. The account is the account of the caller's credentials; the request does not name it.
 * Set intelligenceEnabled to true to enable Observations, or to false to disable
 * it. A request that sets no setting fails with ValidationException. Each setting that the
 * request sends replaces the stored value, and each setting that it omits stays unchanged.
 * An automatic-investigation entry for the stored integration sent without minimumSeverity
 * keeps the stored minimumSeverity.
 *
 * The service does not check whether the configuration changed after the caller last read it.
 * The request carries no version, so a request based on an earlier
 * GetIntelligenceConfiguration response replaces any change saved after that read, and no
 * error is returned. One exception is a notification target sent with a targetId that is
 * no longer stored, for example because another save removed it, which fails with
 * ValidationException. ConflictException means only that another update was saved while this
 * request was being processed, after the service read the configuration for this request and
 * before it saved the result. The service checks for such a change to the notification targets
 * when the request carries notificationTargets, to the automatic-investigation entries when it
 * carries autoInvestigations, and to the KMS key when it sets a new key or removes the key. A
 * request that adds a notification target or changes its filter also fails with
 * ConflictException if Observations is turned off while the request is being processed. Other
 * updates saved while the request is being processed can also cause ConflictException. When
 * the request fails with ConflictException, nothing is saved. To lower the chance of
 * replacing another caller's change, call GetIntelligenceConfiguration right before saving,
 * and omit each setting that you do not mean to change.
 *
 * The service does not use clientToken to recognize a retry, so a retried request is processed
 * again like a new one (see clientToken).
 */
export const putIntelligenceConfiguration: API.OperationMethod<
  PutIntelligenceConfigurationInput & RegionInput,
  PutIntelligenceConfigurationOutput,
  PutIntelligenceConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3168, __c99, 0) as any as S.Schema<PutIntelligenceConfigurationInput>,
  output: __S(2245, __c70, 5) as any as S.Schema<PutIntelligenceConfigurationOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutIntelligenceConfiguration",
  telemetry: TELEMETRY,
  span: "PutIntelligenceConfiguration",
}));

export type SearchPrincipalsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Searches Identity Center for users and groups in a domain. The domain must be
 * configured with Identity Center.
 *
 * To grant access to a result, pass its principalId to CreateAccessGrant with a
 * principalType of IDC_USER for a user or IDC_GROUP for a group.
 */
export const searchPrincipals: API.PaginatedOperationMethod<
  SearchPrincipalsInput & RegionInput,
  SearchPrincipalsOutput,
  SearchPrincipalsError,
  Credentials | HttpClient.HttpClient,
  PrincipalSearchResult
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3200, __c100, 0) as any as S.Schema<SearchPrincipalsInput>,
  output: __S(3203, __c100, 3) as any as S.Schema<SearchPrincipalsOutput>,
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
  operationName: "SearchPrincipals",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "results",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "SearchPrincipals",
})) as any;

export type StartExperimentRunError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts a hosted run of an experiment.
 *
 * The service runs the dataset's cases against the given version of the experiment's target with
 * an Amazon Bedrock AgentCore batch evaluation and scores them with the given evaluators. The run
 * starts as RUNNING and ends as COMPLETED, or as DID_NOT_FINISH when it is stopped or fails. Use
 * GetExperimentRun to check the run's progress.
 *
 * When the run has a rule, it gets a verdict when it ends. A target control starts a second, live
 * control run alongside this one.
 */
export const startExperimentRun: API.OperationMethod<
  StartExperimentRunInput & RegionInput,
  StartExperimentRunOutput,
  StartExperimentRunError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3232, __c101, 0) as any as S.Schema<StartExperimentRunInput>,
  output: __S(3818, __c119, 10) as any as S.Schema<StartExperimentRunOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartExperimentRun",
  telemetry: TELEMETRY,
  span: "StartExperimentRun",
}));

export type StartTelemetryQueryError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts a telemetry query within a session.
 *
 * Submits the provided query string for execution in the specified
 * session. Use GetTelemetryQueryResults to poll for results and check
 * query status.
 */
export const startTelemetryQuery: API.OperationMethod<
  StartTelemetryQueryRequest & RegionInput,
  StartTelemetryQueryResponse,
  StartTelemetryQueryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3264, __c102, 0) as any as S.Schema<StartTelemetryQueryRequest>,
  output: __S(3265, __c102, 1) as any as S.Schema<StartTelemetryQueryResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartTelemetryQuery",
  telemetry: TELEMETRY,
  span: "StartTelemetryQuery",
}));

export type StartTelemetryQuerySessionError =
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts a new telemetry query session.
 *
 * A session provides a logical grouping for one or more telemetry queries.
 * The returned session ID is required when starting queries via
 * StartTelemetryQuery.
 */
export const startTelemetryQuerySession: API.OperationMethod<
  StartTelemetryQuerySessionRequest & RegionInput,
  StartTelemetryQuerySessionResponse,
  StartTelemetryQuerySessionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3360, __c105, 0) as any as S.Schema<StartTelemetryQuerySessionRequest>,
  output: __S(3361, __c105, 1) as any as S.Schema<StartTelemetryQuerySessionResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartTelemetryQuerySession",
  telemetry: TELEMETRY,
  span: "StartTelemetryQuerySession",
}));

export type StopExperimentRunError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Stops a run.
 *
 * Applies to runs reported from the caller's code and to hosted runs. The run ends as
 * DID_NOT_FINISH with statusReason STOPPED; a hosted run is STOPPING until its batch evaluation
 * has stopped. Stopping a run that is STOPPING or has ended returns its current state.
 *
 * Fails with a ConflictException (RUN_TERMINAL) while a CompleteExperimentRun call is finishing
 * the run; retry CompleteExperimentRun instead.
 */
export const stopExperimentRun: API.OperationMethod<
  StopExperimentRunInput & RegionInput,
  StopExperimentRunOutput,
  StopExperimentRunError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3392, __c106, 0) as any as S.Schema<StopExperimentRunInput>,
  output: __S(3818, __c119, 10) as any as S.Schema<StopExperimentRunOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopExperimentRun",
  telemetry: TELEMETRY,
  span: "StopExperimentRun",
}));

export type StopTelemetryQueryError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Stops a running telemetry query.
 */
export const stopTelemetryQuery: API.OperationMethod<
  StopTelemetryQueryRequest & RegionInput,
  StopTelemetryQueryResponse,
  StopTelemetryQueryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3424, __c107, 0) as any as S.Schema<StopTelemetryQueryRequest>,
  output: __S(1216, __c38, 0) as any as S.Schema<StopTelemetryQueryResponse>,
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
  operationName: "StopTelemetryQuery",
  telemetry: TELEMETRY,
  span: "StopTelemetryQuery",
}));

export type StopTelemetryQuerySessionError =
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Stops a telemetry query session.
 *
 * Terminates the specified session. After a session is stopped it cannot
 * be reused.
 */
export const stopTelemetryQuerySession: API.OperationMethod<
  StopTelemetryQuerySessionRequest & RegionInput,
  StopTelemetryQuerySessionResponse,
  StopTelemetryQuerySessionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3456, __c108, 0) as any as S.Schema<StopTelemetryQuerySessionRequest>,
  output: __S(1216, __c38, 0) as any as S.Schema<StopTelemetryQuerySessionResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopTelemetryQuerySession",
  telemetry: TELEMETRY,
  span: "StopTelemetryQuerySession",
}));

export type UpdateAccessProfileError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the name or description of an access profile.
 *
 * Only the provided fields are changed; omitted fields are left unchanged.
 */
export const updateAccessProfile: API.OperationMethod<
  UpdateAccessProfileInput & RegionInput,
  UpdateAccessProfileOutput,
  UpdateAccessProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3488, __c109, 0) as any as S.Schema<UpdateAccessProfileInput>,
  output: __S(193, __c6, 1) as any as S.Schema<UpdateAccessProfileOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAccessProfile",
  telemetry: TELEMETRY,
  span: "UpdateAccessProfile",
}));

export type UpdateAlertError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing alert.
 *
 * Only non-null fields overwrite existing values.
 */
export const updateAlert: API.OperationMethod<
  UpdateAlertInput & RegionInput,
  UpdateAlertOutput,
  UpdateAlertError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3520, __c110, 0) as any as S.Schema<UpdateAlertInput>,
  output: __S(1216, __c38, 0) as any as S.Schema<UpdateAlertOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAlert",
  telemetry: TELEMETRY,
  span: "UpdateAlert",
}));

export type UpdateDomainError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates a domain's name or identity provider configuration.
 *
 * Only the provided fields are changed; omitted fields are left unchanged.
 * Renaming a domain also changes the endpoint URLs derived from its name.
 */
export const updateDomain: API.OperationMethod<
  UpdateDomainInput & RegionInput,
  UpdateDomainOutput,
  UpdateDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3552, __c111, 0) as any as S.Schema<UpdateDomainInput>,
  output: __S(481, __c15, 1) as any as S.Schema<UpdateDomainOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateDomain",
  telemetry: TELEMETRY,
  span: "UpdateDomain",
}));

export type UpdateDomainForOrganizationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an organization domain's name or identity provider configuration. Call this
 * operation in the Region where the domain was created.
 *
 * Only the provided fields are changed; omitted fields are left unchanged.
 * Renaming a domain also changes the endpoint URLs derived from its name.
 */
export const updateDomainForOrganization: API.OperationMethod<
  UpdateDomainForOrganizationInput & RegionInput,
  UpdateDomainForOrganizationOutput,
  UpdateDomainForOrganizationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3584, __c112, 0) as any as S.Schema<UpdateDomainForOrganizationInput>,
  output: __S(609, __c19, 1) as any as S.Schema<UpdateDomainForOrganizationOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateDomainForOrganization",
  telemetry: TELEMETRY,
  span: "UpdateDomainForOrganization",
}));

export type UpdateExperimentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an experiment.
 *
 * Only the provided fields are changed; omitted fields are left unchanged. A request must set at least one of
 * name, description, experimentConfig, or baselineRunId, and the target and type cannot be changed.
 *
 * Fails with a ConflictException if experimentConfig is changed while a run is RUNNING or STOPPING. Changes to
 * the name, description, or baseline run are always allowed.
 */
export const updateExperiment: API.OperationMethod<
  UpdateExperimentInput & RegionInput,
  UpdateExperimentOutput,
  UpdateExperimentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3616, __c113, 0) as any as S.Schema<UpdateExperimentInput>,
  output: __S(737, __c23, 1) as any as S.Schema<UpdateExperimentOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateExperiment",
  telemetry: TELEMETRY,
  span: "UpdateExperiment",
}));

export type UpdateIntegrationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing integration, identified by its id, ARN, or name. Only the
 * fields you provide are changed.
 */
export const updateIntegration: API.OperationMethod<
  UpdateIntegrationInput & RegionInput,
  UpdateIntegrationOutput,
  UpdateIntegrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3648, __c114, 0) as any as S.Schema<UpdateIntegrationInput>,
  output: __S(3649, __c114, 1) as any as S.Schema<UpdateIntegrationOutput>,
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
  operationName: "UpdateIntegration",
  telemetry: TELEMETRY,
  span: "UpdateIntegration",
}));

export type UpdateLookupError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Replaces a lookup table's content, its description, or both.
 *
 * Only the fields you provide are changed. Replacing the content replaces
 * every row: there is no partial row update.
 */
export const updateLookup: API.OperationMethod<
  UpdateLookupRequest & RegionInput,
  UpdateLookupResponse,
  UpdateLookupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3840, __c120, 0) as any as S.Schema<UpdateLookupRequest>,
  output: __S(3841, __c120, 1) as any as S.Schema<UpdateLookupResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateLookup",
  telemetry: TELEMETRY,
  span: "UpdateLookup",
}));

export type UpdateOmniDashboardError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing dashboard within a space.
 *
 * Only the provided fields are changed; omitted fields are left unchanged.
 */
export const updateOmniDashboard: API.OperationMethod<
  UpdateOmniDashboardInput & RegionInput,
  UpdateOmniDashboardOutput,
  UpdateOmniDashboardError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3872, __c121, 0) as any as S.Schema<UpdateOmniDashboardInput>,
  output: __S(961, __c30, 1) as any as S.Schema<UpdateOmniDashboardOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateOmniDashboard",
  telemetry: TELEMETRY,
  span: "UpdateOmniDashboard",
}));

export type UpdateOmniSloError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing SLO.
 *
 * Omitted members are left unchanged, and a member that is present replaces that
 * block whole, so read the SLO, change it, and write it back. Changing the SLI
 * starts a new revision, which restarts the window totals.
 */
export const updateOmniSlo: API.OperationMethod<
  UpdateOmniSloInput & RegionInput,
  UpdateOmniSloOutput,
  UpdateOmniSloError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3904, __c122, 0) as any as S.Schema<UpdateOmniSloInput>,
  output: __S(1216, __c38, 0) as any as S.Schema<UpdateOmniSloOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateOmniSlo",
  telemetry: TELEMETRY,
  span: "UpdateOmniSlo",
}));

export type UpdateSpaceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates a space.
 *
 * Only the provided fields are changed; omitted fields are left unchanged.
 */
export const updateSpace: API.OperationMethod<
  UpdateSpaceInput & RegionInput,
  UpdateSpaceOutput,
  UpdateSpaceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3936, __c123, 0) as any as S.Schema<UpdateSpaceInput>,
  output: __S(1283, __c40, 3) as any as S.Schema<UpdateSpaceOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateSpace",
  telemetry: TELEMETRY,
  span: "UpdateSpace",
}));

export type UpdateViewError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing view's definition and/or description.
 *
 * Only the fields you provide are changed. Managed views cannot be
 * updated.
 */
export const updateView: API.OperationMethod<
  UpdateViewRequest & RegionInput,
  UpdateViewResponse,
  UpdateViewError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3968, __c124, 0) as any as S.Schema<UpdateViewRequest>,
  output: __S(1344, __c42, 0) as any as S.Schema<UpdateViewResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateView",
  telemetry: TELEMETRY,
  span: "UpdateView",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String,
          spaceId: S.String,
          name: S.String,
          principal: __S(98, __c3, 2),
          permission: S.String,
          scopedActions: S.optional(__S(135, __c4, 7)),
          tags: S.optional(__S(32, __c1, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateAccessGrantInput" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ key: S.String, value: S.String })).annotate({
        identifier: "AccessGrantPrincipalAttribute",
      });
    case 1:
      return S.Array(__S(96, __c3, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          principalType: S.String,
          principalId: S.optional(S.String),
          principalAttributes: S.optional(__S(97, __c3, 1)),
        }),
      ).annotate({ identifier: "AccessGrantPrincipal" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ field: S.String, operator: S.String, values: __S(3328, __c104, 0) }),
      ).annotate({ identifier: "RowScope" });
    case 1:
      return S.Array(__S(128, __c4, 0));
    case 2:
      return S.Array(__S(129, __c4, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          resourceType: S.String,
          resourceArns: S.optional(__S(3328, __c104, 0)),
          tags: S.optional(__S(32, __c1, 0)),
          signalTypes: S.optional(__S(64, __c2, 0)),
          rowScopeGroups: S.optional(__S(130, __c4, 2)),
        }),
      ).annotate({ identifier: "ResourceScope" });
    case 4:
      return S.Array(__S(131, __c4, 3));
    case 5:
      return S.Record(S.String, /*@__PURE__*/ __S(3328, __c104, 0).pipe(S.optional));
    case 6:
      return S.suspend(() =>
        S.Struct({
          actions: __S(3328, __c104, 0),
          resources: S.optional(__S(132, __c4, 4)),
          contextConditions: S.optional(__S(133, __c4, 5)),
        }),
      ).annotate({ identifier: "ScopedActions" });
    case 7:
      return S.Array(__S(134, __c4, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          grantId: S.String,
          grantArn: S.String,
          name: S.optional(S.String),
          accountId: S.String,
          domainId: S.String,
          principal: __S(98, __c3, 2),
          permission: S.String,
          grantType: S.String,
          createdBy: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          spaceId: S.String,
          scopedActions: S.optional(__S(135, __c4, 7)),
        }),
      ).annotate({ identifier: "AccessGrant" });
    case 9:
      return S.suspend(() => S.Struct({ accessGrant: __S(136, __c4, 8) })).annotate({
        identifier: "CreateAccessGrantOutput",
      });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          spaceId: S.String,
          name: S.String,
          description: S.optional(S.String),
          tags: S.optional(__S(32, __c1, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateAccessProfileInput" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          profileId: S.String,
          spaceId: S.String,
          arn: S.String,
          name: S.String,
          description: S.optional(S.String),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          assumeStatus: S.optional(S.String),
          profileType: S.optional(S.String),
        }),
      ).annotate({ identifier: "AccessProfile" });
    case 1:
      return S.suspend(() => S.Struct({ accessProfile: __S(192, __c6, 0) })).annotate({
        identifier: "CreateAccessProfileOutput",
      });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          spaceId: S.String,
          profileId: S.String,
          name: S.String,
          description: S.optional(S.String),
          rule: __S(392, __c12, 8),
          notificationsEnabled: S.optional(S.Boolean),
          tags: S.optional(__S(32, __c1, 0)),
          notificationRules: S.optional(__S(395, __c12, 11)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateAlertInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ alertArn: S.optional(S.String), alert: __S(288, __c9, 0) }),
      ).annotate({ identifier: "CreateAlertOutput" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ language: S.String, expression: S.String })).annotate({
        identifier: "AlertRuleQuery",
      });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          alertId: S.optional(S.String),
          description: S.optional(S.String),
          accountId: S.String,
          spaceId: S.optional(S.String),
          profileId: S.optional(S.String),
          rule: __S(392, __c12, 8),
          notificationStatus: S.optional(S.String),
          state: S.optional(__S(354, __c11, 2)),
          notificationRules: S.optional(__S(395, __c12, 11)),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          alertArn: S.String,
        }),
      ).annotate({ identifier: "Alert" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ type: S.String, arn: S.String, metadata: S.optional(__S(32, __c1, 0)) }),
      ).annotate({ identifier: "NotificationTarget" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ warningCount: S.optional(S.Number), criticalCount: S.optional(S.Number) }),
      ).annotate({ identifier: "ContributorSummary" });
    case 1:
      return S.suspend(() => S.Struct({ thresholdBreached: S.optional(S.Number) })).annotate({
        identifier: "AlertStateData",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          value: S.String,
          transitionedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          contributorSummary: S.optional(__S(352, __c11, 0)),
          data: S.optional(__S(353, __c11, 1)),
        }),
      ).annotate({ identifier: "AlertStateInfo" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          thresholdMode: S.optional(S.String),
          thresholdField: S.optional(S.String),
          comparator: S.optional(S.String),
          warningThreshold: S.optional(S.Number),
          criticalThreshold: S.optional(S.Number),
        }),
      ).annotate({ identifier: "AlertCondition" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          intervalSeconds: S.Number,
          pendingDurationSeconds: S.optional(S.Number),
          recoveryDurationSeconds: S.optional(S.Number),
        }),
      ).annotate({ identifier: "AlertEvaluation" });
    case 2:
      return S.suspend(() => S.Struct({ treatAs: S.String })).annotate({ identifier: "NoData" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          query: S.optional(__S(256, __c8, 0)),
          condition: S.optional(__S(384, __c12, 0)),
          evaluation: S.optional(__S(385, __c12, 1)),
          noData: S.optional(__S(386, __c12, 2)),
        }),
      ).annotate({ identifier: "TelemetryRule" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          windowMinutes: S.Number,
          shortWindowMinutes: S.optional(S.Number),
          warningThreshold: S.optional(S.Number),
          criticalThreshold: S.optional(S.Number),
        }),
      ).annotate({ identifier: "SloBurnRateCondition" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          warningThreshold: S.optional(S.Number),
          criticalThreshold: S.optional(S.Number),
        }),
      ).annotate({ identifier: "SloErrorBudgetCondition" });
    case 6:
      return S.Union([
        /*@__PURE__*/ S.Struct({ burnRate: __S(388, __c12, 4) }),
        /*@__PURE__*/ S.Struct({ errorBudget: __S(389, __c12, 5) }),
      ]);
    case 7:
      return S.suspend(() =>
        S.Struct({
          sloId: S.optional(S.String),
          condition: S.optional(__S(390, __c12, 6)),
          evaluation: S.optional(__S(385, __c12, 1)),
          noData: S.optional(__S(386, __c12, 2)),
        }),
      ).annotate({ identifier: "SloRule" });
    case 8:
      return S.Union([
        /*@__PURE__*/ S.Struct({ telemetryRule: __S(387, __c12, 3) }),
        /*@__PURE__*/ S.Struct({ sloRule: __S(391, __c12, 7) }),
      ]);
    case 9:
      return S.suspend(() => S.Struct({ stateValues: S.optional(__S(64, __c2, 0)) })).annotate({
        identifier: "NotificationTrigger",
      });
    case 10:
      return S.suspend(() =>
        S.Struct({ trigger: __S(393, __c12, 9), target: __S(320, __c10, 0) }),
      ).annotate({ identifier: "NotificationRule" });
    case 11:
      return S.Array(__S(394, __c12, 10));
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          identityProviders: __S(64, __c2, 0),
          identityProviderConfiguration: S.optional(__S(450, __c14, 2)),
          tags: S.optional(__S(32, __c1, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDomainInput" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ enabled: S.Boolean })).annotate({
        identifier: "IdentityCenterCrossRegionConfiguration",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          identityCenterInstanceArn: S.optional(S.String),
          crossRegionConfiguration: S.optional(__S(448, __c14, 0)),
        }),
      ).annotate({ identifier: "IdentityCenterConfiguration" });
    case 2:
      return S.suspend(() =>
        S.Struct({ identityCenterConfiguration: S.optional(__S(449, __c14, 1)) }),
      ).annotate({ identifier: "IdentityProviderConfiguration" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String,
          domainArn: S.String,
          name: S.optional(S.String),
          identityProviders: __S(64, __c2, 0),
          identityProviderConfiguration: S.optional(__S(450, __c14, 2)),
          domainEndpointUrl: S.String,
          customEndpointUrls: S.optional(__S(3328, __c104, 0)),
          identityCenterApplicationArn: S.optional(S.String),
          region: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          status: S.String,
        }),
      ).annotate({ identifier: "Domain" });
    case 1:
      return S.suspend(() => S.Struct({ domain: __S(480, __c15, 0) })).annotate({
        identifier: "CreateDomainOutput",
      });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String,
          name: S.String,
          principal: __S(98, __c3, 2),
          permission: S.String,
          tags: S.optional(__S(32, __c1, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDomainAccessGrantForOrganizationInput" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          grantId: S.String,
          grantArn: S.String,
          name: S.optional(S.String),
          domainId: S.String,
          principal: __S(98, __c3, 2),
          permission: S.String,
          grantType: S.String,
          createdBy: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "OrganizationAccessGrant" });
    case 1:
      return S.suspend(() => S.Struct({ accessGrant: __S(544, __c17, 0) })).annotate({
        identifier: "CreateDomainAccessGrantForOrganizationOutput",
      });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          identityProviders: __S(64, __c2, 0),
          identityProviderConfiguration: S.optional(__S(450, __c14, 2)),
          domainAccessRoleArn: S.String,
          tags: S.optional(__S(32, __c1, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDomainForOrganizationInput" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String,
          domainArn: S.String,
          name: S.optional(S.String),
          domainEndpointUrl: S.String,
          customEndpointUrls: S.optional(__S(3328, __c104, 0)),
          organizationId: S.String,
          ownerAccountId: S.String,
          identityProviders: __S(64, __c2, 0),
          identityProviderConfiguration: S.optional(__S(450, __c14, 2)),
          identityCenterApplicationArn: S.optional(S.String),
          region: S.String,
          status: S.String,
          domainAccessRoleArn: S.optional(S.String),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "OrganizationDomain" });
    case 1:
      return S.suspend(() => S.Struct({ organizationDomain: __S(608, __c19, 0) })).annotate({
        identifier: "CreateDomainForOrganizationOutput",
      });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          name: S.optional(S.String),
          description: S.optional(SensitiveString),
          target: __S(707, __c22, 3),
          experimentType: S.String,
          experimentConfig: __S(709, __c22, 5),
          tags: S.optional(__S(32, __c1, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateExperimentInput" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          runId: S.String,
          source: S.String,
          status: S.String,
          statusReason: S.optional(S.String),
          producerKind: S.optional(S.String),
          targetVersion: S.optional(S.String),
          datasetSource: S.optional(S.String),
          datasetId: S.optional(S.String),
          datasetName: S.optional(S.String),
          datasetVersion: S.optional(S.String),
          ruleName: S.optional(S.String),
          ruleContentHash: S.optional(S.String),
          metadata: S.optional(__S(3712, __c116, 0)),
          description: S.optional(SensitiveString),
          traceStats: S.optional(__S(3750, __c117, 6)),
          verdict: S.optional(S.String),
          verdictReasonCode: S.optional(S.String),
          verdictReason: S.optional(S.String),
          passRate: S.optional(S.Number),
          controlPassRate: S.optional(S.Number),
          role: S.String,
          controlRunId: S.optional(S.String),
          casesTotal: S.optional(S.Number),
          passed: S.optional(S.Number),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          completedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ExperimentRunSummary" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ runtimeArn: S.String })).annotate({
        identifier: "AgentCoreRuntimeDefinition",
      });
    case 1:
      return S.suspend(() => S.Struct({ baseUrl: S.String })).annotate({
        identifier: "HttpsEndpointDefinition",
      });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ agentCoreRuntime: __S(704, __c22, 0) }),
        /*@__PURE__*/ S.Struct({ httpsEndpoint: __S(705, __c22, 1) }),
        /*@__PURE__*/ S.Struct({ custom: /*@__PURE__*/ S.Struct({}) }),
      ]);
    case 3:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          serviceName: S.String,
          environment: S.String,
          definition: __S(706, __c22, 2),
        }),
      ).annotate({ identifier: "ExperimentTarget" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          executionRoleArn: S.String,
          resultsLogGroup: S.String,
          traceLogGroups: S.optional(__S(3328, __c104, 0)),
          collectTraceStats: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "DatasetExperimentConfig" });
    case 5:
      return S.Union([/*@__PURE__*/ S.Struct({ dataset: __S(708, __c22, 4) })]);
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          experimentId: S.String,
          experimentArn: S.String,
          name: S.optional(S.String),
          description: S.optional(SensitiveString),
          target: __S(707, __c22, 3),
          experimentType: S.String,
          experimentConfig: __S(709, __c22, 5),
          runCount: S.Number,
          targetRunCount: S.Number,
          latestRun: S.optional(__S(672, __c21, 0)),
          baselineRunId: S.optional(S.String),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "ExperimentDetails" });
    case 1:
      return S.suspend(() => S.Struct({ experiment: __S(736, __c23, 0) })).annotate({
        identifier: "CreateExperimentOutput",
      });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          integrationType: S.String,
          name: S.String,
          credential: S.optional(__S(867, __c27, 3)),
          integrationAttributes: S.optional(__S(32, __c1, 0)),
          roleArn: S.optional(S.String),
          tags: S.optional(__S(32, __c1, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateIntegrationInput" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ integration: __S(832, __c26, 0) })).annotate({
        identifier: "CreateIntegrationOutput",
      });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          integrationId: S.String,
          integrationArn: S.optional(S.String),
          integrationType: S.String,
          name: S.String,
          status: S.String,
          authType: S.optional(S.String),
          credentialArn: S.optional(S.String),
          roleArn: S.optional(S.String),
          integrationAttributes: S.optional(__S(32, __c1, 0)),
          authorizationUrl: S.optional(S.String),
          errorMessage: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          scope: S.optional(S.String),
        }),
      ).annotate({ identifier: "Integration" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ authCode: S.String })).annotate({
        identifier: "OAuthCodeCredential",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          clientId: S.String,
          clientSecret: SensitiveString,
          providerId: S.optional(S.String),
        }),
      ).annotate({ identifier: "OAuthClientCredential" });
    case 2:
      return S.suspend(() => S.Struct({ apiKeyValue: SensitiveString })).annotate({
        identifier: "ApiKeyCredential",
      });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ oauthCodeCredential: __S(864, __c27, 0) }),
        /*@__PURE__*/ S.Struct({ oauthClientCredential: __S(865, __c27, 1) }),
        /*@__PURE__*/ S.Struct({ apiKeyCredential: __S(866, __c27, 2) }),
      ]);
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          body: S.optional(SensitiveString),
          queryId: S.optional(S.String),
          kmsKeyArn: S.optional(S.String),
          tags: S.optional(__S(32, __c1, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateLookupRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ arn: S.String, createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")) }),
      ).annotate({ identifier: "CreateLookupResponse" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          spaceId: S.String,
          name: S.String,
          body: S.String,
          description: S.optional(S.String),
          tags: S.optional(__S(32, __c1, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateOmniDashboardInput" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          dashboardId: S.String,
          arn: S.String,
          name: S.String,
          body: S.String,
          createdBy: S.String,
          description: S.optional(S.String),
          tags: S.optional(__S(32, __c1, 0)),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "OmniDashboard" });
    case 1:
      return S.suspend(() => S.Struct({ omniDashboard: __S(960, __c30, 0) })).annotate({
        identifier: "CreateOmniDashboardOutput",
      });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          spaceId: S.String,
          name: S.String,
          description: S.optional(S.String),
          serviceAttributes: __S(1088, __c34, 0),
          sli: __S(1123, __c35, 3),
          objective: __S(1092, __c34, 4),
          tags: S.optional(__S(32, __c1, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateOmniSloInput" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          sloId: S.String,
          description: S.optional(S.String),
          accountId: S.String,
          spaceId: S.String,
          serviceAttributes: S.optional(__S(1088, __c34, 0)),
          sli: __S(1123, __c35, 3),
          objective: __S(1092, __c34, 4),
          revision: S.Number,
          state: S.optional(__S(1058, __c33, 2)),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          sloArn: S.String,
        }),
      ).annotate({ identifier: "OmniSlo" });
    case 1:
      return S.suspend(() => S.Struct({ slo: __S(1024, __c32, 0) })).annotate({
        identifier: "CreateOmniSloOutput",
      });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ unit: S.String, total: S.optional(S.Number), consumed: S.optional(S.Number) }),
      ).annotate({ identifier: "SloErrorBudget" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          attainment: S.optional(S.Number),
          errorBudgetConsumedRatio: S.optional(S.Number),
          errorBudget: S.optional(__S(1056, __c33, 0)),
        }),
      ).annotate({ identifier: "SloStateTransitionMeasurement" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          value: S.String,
          noDataReason: S.optional(S.String),
          transitionedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          stateTransitionMeasurement: S.optional(__S(1057, __c33, 1)),
        }),
      ).annotate({ identifier: "SloStateInfo" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceName: S.String,
          serviceNamespace: S.optional(S.String),
          cloudProvider: S.optional(S.String),
          cloudAccountId: S.optional(S.String),
          cloudRegion: S.optional(S.String),
          deploymentEnvironmentName: S.optional(S.String),
        }),
      ).annotate({ identifier: "SloServiceAttributes" });
    case 1:
      return S.suspend(() => S.Struct({ days: S.Number })).annotate({
        identifier: "SloRollingWindow",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          unit: S.String,
          weekStartDay: S.optional(S.String),
          timeZone: S.optional(S.String),
        }),
      ).annotate({ identifier: "SloCalendarWindow" });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ rolling: __S(1089, __c34, 1) }),
        /*@__PURE__*/ S.Struct({ calendar: __S(1090, __c34, 2) }),
      ]);
    case 4:
      return S.suspend(() =>
        S.Struct({
          target: S.Number,
          warningBudgetConsumedRatio: S.optional(S.Number),
          timeWindow: __S(1091, __c34, 3),
        }),
      ).annotate({ identifier: "SloObjective" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          bad: S.optional(__S(256, __c8, 0)),
          good: S.optional(__S(256, __c8, 0)),
          total: __S(256, __c8, 0),
        }),
      ).annotate({ identifier: "SliEvents" });
    case 1:
      return S.suspend(() => S.Struct({ comparator: S.String, threshold: S.Number })).annotate({
        identifier: "SliPeriodCondition",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          periodMinutes: S.optional(S.Number),
          query: __S(256, __c8, 0),
          good: S.optional(__S(1121, __c35, 1)),
          bad: S.optional(__S(1121, __c35, 1)),
        }),
      ).annotate({ identifier: "SliPeriods" });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ events: __S(1120, __c35, 0) }),
        /*@__PURE__*/ S.Struct({ periods: __S(1122, __c35, 2) }),
      ]);
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String,
          ttlSeconds: S.optional(S.Number),
          redirectUrl: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateOneTimeDeepLinkCodeInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          code: SensitiveString,
          deepLinkUrl: SensitiveString,
          expiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "CreateOneTimeDeepLinkCodeOutput" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ includePolicies: S.optional(__S(64, __c2, 0)) })).annotate({
        identifier: "SpaceDataAccessRoleConfiguration",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String,
          targetAccountId: S.String,
          spaceDataAccessRoleConfiguration: S.optional(__S(1184, __c37, 0)),
          agentCoreEvaluationRoleConfiguration: S.optional(__S(1216, __c38, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateProvisioningRolesForOrganizationInput" });
    case 2:
      return S.suspend(() => S.Struct({ arn: S.String })).annotate({
        identifier: "ProvisioningRole",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({
          provisioningRole: __S(1186, __c37, 2),
          spaceDataAccessRole: __S(1186, __c37, 2),
          datasetIntegrationRole: __S(1186, __c37, 2),
          agentCoreEvaluationRole: S.optional(__S(1186, __c37, 2)),
        }),
      ).annotate({ identifier: "CreateProvisioningRolesForOrganizationOutput" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({
        identifier: "AgentCoreEvaluationRoleConfiguration",
      });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          domainId: S.String,
          identityCenterConfiguration: S.optional(__S(1280, __c40, 0)),
          dataAccessRoleArn: S.String,
          agentCoreEvaluationRoleArn: S.optional(S.String),
          encryptionConfiguration: S.optional(__S(1281, __c40, 1)),
          tags: S.optional(__S(32, __c1, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateSpaceInput" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ region: S.String })).annotate({
        identifier: "SpaceIdentityCenterConfiguration",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({ encryptionStrategy: S.String, kmsKeyArn: S.optional(S.String) }),
      ).annotate({ identifier: "EncryptionConfiguration" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          spaceId: S.String,
          name: S.String,
          spaceArn: S.String,
          domainArn: S.optional(S.String),
          region: S.String,
          identityCenterConfiguration: S.optional(__S(1280, __c40, 0)),
          ownerAccountId: S.String,
          dataAccessRoleArn: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          agentCoreEvaluationRoleArn: S.optional(S.String),
          status: S.String,
          statusReason: S.optional(S.String),
          encryptionConfiguration: S.optional(__S(1281, __c40, 1)),
        }),
      ).annotate({ identifier: "Space" });
    case 3:
      return S.suspend(() => S.Struct({ space: __S(1282, __c40, 2) })).annotate({
        identifier: "CreateSpaceOutput",
      });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          definition: S.String,
          description: S.optional(S.String),
          tags: S.optional(__S(32, __c1, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateViewRequest" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          type: S.String,
          description: S.optional(S.String),
          definition: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          arn: S.String,
        }),
      ).annotate({ identifier: "CreateViewResponse" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ grantId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteAccessGrantInput" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ spaceId: S.String, profileId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteAccessProfileInput" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ spaceId: S.String, alertId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteAlertInput" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ domainId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDomainInput" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ grantId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDomainAccessGrantForOrganizationInput" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ domainId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDomainForOrganizationInput" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ experimentId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteExperimentInput" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ experimentId: S.String, runId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteExperimentRunInput" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ identifier: __S(1664, __c52, 0) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteIntegrationInput" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ integrationId: S.String }),
        /*@__PURE__*/ S.Struct({ integrationArn: S.String }),
        /*@__PURE__*/ S.Struct({ integrationName: S.String }),
      ]);
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ identifier: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteLookupRequest" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ spaceId: S.String, dashboardId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteOmniDashboardInput" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ spaceId: S.String, sloId: S.String, force: S.optional(S.Boolean) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteOmniSloInput" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ spaceId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteSpaceInput" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteViewRequest" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ grantId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAccessGrantInput" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ spaceId: S.String, profileId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAccessProfileInput" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ spaceId: S.String, alertId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAlertInput" });
    case 1:
      return S.suspend(() => S.Struct({ alert: __S(288, __c9, 0) })).annotate({
        identifier: "GetAlertOutput",
      });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ key: S.String, values: S.optional(__S(3328, __c104, 0)) }),
      ).annotate({ identifier: "KeyFilter" });
    case 1:
      return S.Array(__S(1952, __c61, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          nodeId: S.optional(S.String),
          nodeType: S.optional(S.String),
          name: S.optional(S.String),
          tags: S.optional(__S(1953, __c61, 1)),
          telemetryAttributes: S.optional(__S(1953, __c61, 1)),
          region: S.optional(__S(3328, __c104, 0)),
          cloudProvider: S.optional(__S(3328, __c104, 0)),
          sourceAccountId: S.optional(__S(3328, __c104, 0)),
          namespace: S.optional(__S(3328, __c104, 0)),
          category: S.optional(__S(64, __c2, 0)),
          stage: S.optional(__S(3328, __c104, 0)),
          sources: S.optional(__S(64, __c2, 0)),
        }),
      ).annotate({ identifier: "NodeFilters" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          edgeId: S.optional(S.String),
          from: S.optional(S.String),
          to: S.optional(S.String),
          edgeType: S.optional(S.String),
          operations: S.optional(__S(3328, __c104, 0)),
          telemetryAttributes: S.optional(__S(1953, __c61, 1)),
          sources: S.optional(__S(64, __c2, 0)),
        }),
      ).annotate({ identifier: "EdgeFilters" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          nodeFilters: S.optional(__S(1954, __c61, 2)),
          edgeFilters: S.optional(__S(1955, __c61, 3)),
          startTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          endTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          depth: S.optional(S.Number),
          maxResults: S.optional(S.Number),
          maxEdgesPerNode: S.optional(S.Number),
          includeMetadata: S.optional(S.Boolean),
          nextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetContextGraphInput" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          region: S.optional(S.String),
          cloudProvider: S.optional(S.String),
          sourceAccountId: S.optional(S.String),
          namespace: S.optional(S.String),
          category: S.optional(S.String),
          stage: S.optional(S.String),
        }),
      ).annotate({ identifier: "NodeProperties" });
    case 6:
      return S.Record(S.String, /*@__PURE__*/ __S(1984, __c62, 0).pipe(S.optional));
    case 7:
      return S.suspend(() =>
        S.Struct({ description: S.optional(S.String), unit: S.optional(S.String) }),
      ).annotate({ identifier: "MetricSemantics" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          preferredStat: S.optional(S.String),
          metricType: S.optional(S.String),
          attributes: S.optional(__S(32, __c1, 0)),
          semantics: S.optional(__S(1959, __c61, 7)),
          aggregationTemporality: S.optional(S.String),
          monotonicity: S.optional(S.String),
          operations: S.optional(__S(3328, __c104, 0)),
        }),
      ).annotate({ identifier: "MetricMetadata" });
    case 9:
      return S.Array(__S(1960, __c61, 8));
    case 10:
      return S.suspend(() =>
        S.Struct({
          purpose: S.optional(S.String),
          language: S.optional(S.String),
          framework: S.optional(S.String),
          kind: S.optional(S.String),
          repository: S.optional(S.String),
        }),
      ).annotate({ identifier: "NodeSemantics" });
    case 11:
      return S.suspend(() => S.Struct({ attributes: S.optional(__S(32, __c1, 0)) })).annotate({
        identifier: "LogMetadata",
      });
    case 12:
      return S.Array(__S(1963, __c61, 11));
    case 13:
      return S.suspend(() =>
        S.Struct({
          metrics: S.optional(__S(1961, __c61, 9)),
          semantics: S.optional(__S(1962, __c61, 10)),
          logs: S.optional(__S(1964, __c61, 12)),
          traces: S.optional(__S(1964, __c61, 12)),
          profiles: S.optional(__S(1964, __c61, 12)),
        }),
      ).annotate({ identifier: "Metadata" });
    case 14:
      return S.suspend(() =>
        S.Struct({
          bytes: S.optional(S.Number),
          packets: S.optional(S.Number),
          flows: S.optional(S.Number),
          sentBytes: S.optional(S.Number),
          receivedBytes: S.optional(S.Number),
        }),
      ).annotate({ identifier: "EdgeTrafficStats" });
    case 15:
      return S.suspend(() =>
        S.Struct({
          protocol: S.optional(S.String),
          sourcePort: S.optional(S.String),
          destinationPort: S.optional(S.String),
          blocked: S.optional(S.Boolean),
          errorCode: S.optional(S.String),
          httpStatusCode: S.optional(S.String),
          httpMethod: S.optional(S.String),
          serviceInitiated: S.optional(S.Boolean),
          trafficStats: S.optional(__S(1966, __c61, 14)),
        }),
      ).annotate({ identifier: "EdgeProperties" });
    case 16:
      return S.suspend(() =>
        S.Struct({
          edgeId: S.optional(S.String),
          from: S.optional(S.String),
          to: S.optional(S.String),
          edgeType: S.optional(S.String),
          operations: S.optional(__S(3328, __c104, 0)),
          edgeProperties: S.optional(__S(1967, __c61, 15)),
          telemetryAttributes: S.optional(__S(32, __c1, 0)),
          signalTypes: S.optional(__S(64, __c2, 0)),
          sources: S.optional(__S(64, __c2, 0)),
          metadata: S.optional(__S(1965, __c61, 13)),
          firstObservedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          lastObservedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "Edge" });
    case 17:
      return S.Array(__S(1968, __c61, 16));
    case 18:
      return S.suspend(() =>
        S.Struct({
          nodeId: S.optional(S.String),
          nodeType: S.optional(S.String),
          name: S.optional(S.String),
          alternateNames: S.optional(__S(3328, __c104, 0)),
          tags: S.optional(__S(32, __c1, 0)),
          nodeProperties: S.optional(__S(1957, __c61, 5)),
          telemetryAttributes: S.optional(__S(32, __c1, 0)),
          operationDetails: S.optional(__S(1958, __c61, 6)),
          signalTypes: S.optional(__S(64, __c2, 0)),
          sources: S.optional(__S(64, __c2, 0)),
          metadata: S.optional(__S(1965, __c61, 13)),
          firstObservedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          lastObservedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          edges: S.optional(__S(1969, __c61, 17)),
        }),
      ).annotate({ identifier: "Node" });
    case 19:
      return S.Array(__S(1970, __c61, 18));
    case 20:
      return S.suspend(() =>
        S.Struct({ nodes: __S(1971, __c61, 19), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "GetContextGraphOutput" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(32, __c1, 0));
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ domainId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetDomainInput" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ grantId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetDomainAccessGrantForOrganizationInput" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ domainId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetDomainForOrganizationInput" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ experimentId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetExperimentInput" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ experimentId: S.String, runId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetExperimentRunInput" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ identifier: __S(1664, __c52, 0) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetIntegrationInput" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetIntelligenceConfigurationInput" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          services: S.optional(__S(3328, __c104, 0)),
          minimumSeverity: S.optional(S.String),
        }),
      ).annotate({ identifier: "IntelligenceNotificationFilter" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          targetId: S.optional(S.String),
          target: __S(320, __c10, 0),
          filter: S.optional(__S(2240, __c70, 0)),
        }),
      ).annotate({ identifier: "IntelligenceNotificationTargetEntry" });
    case 2:
      return S.Array(__S(2241, __c70, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ integrationArn: S.String, minimumSeverity: S.optional(S.String) }),
      ).annotate({ identifier: "AutoInvestigationEntry" });
    case 4:
      return S.Array(__S(2243, __c70, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          accountId: S.String,
          intelligenceEnabled: S.optional(S.Boolean),
          kmsKeyArn: S.optional(S.String),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          notificationTargets: S.optional(__S(2242, __c70, 2)),
          autoInvestigations: S.optional(__S(2244, __c70, 4)),
        }),
      ).annotate({ identifier: "GetIntelligenceConfigurationOutput" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ identifier: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetLookupRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          arn: S.String,
          description: S.optional(S.String),
          columns: __S(3328, __c104, 0),
          rowCount: S.Number,
          sizeBytes: S.Number,
          kmsKeyArn: S.optional(S.String),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "GetLookupResponse" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ identifier: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetLookupDataRequest" });
    case 1:
      return S.suspend(() => S.Struct({ rows: SensitiveString })).annotate({
        identifier: "GetLookupDataResponse",
      });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ spaceId: S.String, dashboardId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetOmniDashboardInput" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ spaceId: S.String, sloId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetOmniSloInput" });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ spaceId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetSpaceInput" });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          spaceId: S.optional(S.String),
          domainId: S.optional(S.String),
          targetAccountId: S.optional(S.String),
        }),
      ).annotate({ identifier: "SpaceCredentialRequestContext" });
    case 1:
      return S.suspend(() =>
        S.Struct({ context: __S(2432, __c76, 0), credentialType: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetSpaceCredentialsForOrganizationInput" });
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          accessKeyId: SensitiveString,
          secretAccessKey: SensitiveString,
          sessionToken: SensitiveString,
          expiration: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "AwsCredentials" });
    case 1:
      return S.suspend(() => S.Struct({ credentials: __S(2464, __c77, 0) })).annotate({
        identifier: "GetSpaceCredentialsForOrganizationOutput",
      });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ actions: __S(3328, __c104, 0) })).annotate({
        identifier: "DataAccessTarget",
      });
    case 1:
      return S.Array(__S(2496, __c78, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          spaceId: S.String,
          targetScopes: __S(2497, __c78, 1),
          durationSeconds: S.optional(S.Number),
          auditContext: S.optional(__S(32, __c1, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetSpaceDataAccessInput" });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          queryId: S.String,
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetTelemetryQueryResultsRequest" });
    case 1:
      return S.suspend(() => S.Struct({ partialResultsDetected: S.optional(S.Boolean) })).annotate({
        identifier: "PartialResults",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          bytesScanned: S.optional(S.Number),
          percentComplete: S.optional(S.Number),
          recordsScanned: S.optional(S.Number),
          recordsMatched: S.optional(S.Number),
          partialResults: S.optional(__S(2529, __c79, 1)),
        }),
      ).annotate({ identifier: "QueryStatistics" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          status: S.String,
          rows: S.optional(__S(1984, __c62, 0)),
          nextToken: S.optional(S.String),
          statistics: S.optional(__S(2530, __c79, 2)),
        }),
      ).annotate({ identifier: "GetTelemetryQueryResultsResponse" });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetViewRequest" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.optional(S.String),
          spaceId: S.optional(S.String),
          principalId: S.optional(S.String),
          principalType: S.optional(S.String),
          permission: S.optional(S.String),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAccessGrantsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          grantId: S.String,
          grantArn: S.String,
          name: S.optional(S.String),
          domainId: S.String,
          principal: __S(98, __c3, 2),
          permission: S.String,
          grantType: S.String,
          spaceId: S.String,
        }),
      ).annotate({ identifier: "AccessGrantSummary" });
    case 2:
      return S.Array(__S(2593, __c81, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(2594, __c81, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAccessGrantsOutput" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          spaceId: S.String,
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAccessProfilesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          profileId: S.String,
          arn: S.String,
          name: S.String,
          description: S.optional(S.String),
          profileType: S.optional(S.String),
        }),
      ).annotate({ identifier: "AccessProfileSummary" });
    case 2:
      return S.Array(__S(2625, __c82, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(2626, __c82, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAccessProfilesOutput" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          names: S.optional(__S(3328, __c104, 0)),
          namePrefix: S.optional(S.String),
          ids: S.optional(__S(3328, __c104, 0)),
          stateValue: S.optional(__S(64, __c2, 0)),
          notificationsEnabled: S.optional(S.Boolean),
          sloIds: S.optional(__S(3328, __c104, 0)),
        }),
      ).annotate({ identifier: "AlertFilterCriteria" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          spaceId: S.String,
          filterCriteria: S.optional(__S(2656, __c83, 0)),
          sortBy: S.optional(S.String),
          sortOrder: S.optional(S.String),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAlertsInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          alertId: S.optional(S.String),
          spaceId: S.optional(S.String),
          sloId: S.optional(S.String),
          profileId: S.optional(S.String),
          notificationStatus: S.optional(S.String),
          state: __S(354, __c11, 2),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          alertArn: S.String,
        }),
      ).annotate({ identifier: "AlertSummary" });
    case 3:
      return S.Array(__S(2658, __c83, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ items: __S(2659, __c83, 3), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAlertsOutput" });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.optional(S.String),
          principalId: S.optional(S.String),
          principalType: S.optional(S.String),
          permission: S.optional(S.String),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListDomainAccessGrantsForOrganizationInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          grantId: S.String,
          grantArn: S.String,
          name: S.optional(S.String),
          domainId: S.String,
          principal: __S(98, __c3, 2),
          permission: S.String,
          grantType: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "OrganizationAccessGrantSummary" });
    case 2:
      return S.Array(__S(2689, __c84, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(2690, __c84, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListDomainAccessGrantsForOrganizationOutput" });
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), maxResults: S.optional(S.Number) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListDomainsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String,
          domainArn: S.optional(S.String),
          name: S.optional(S.String),
          identityCenterInstanceArn: S.optional(S.String),
          region: S.optional(S.String),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          status: S.String,
        }),
      ).annotate({ identifier: "DomainSummary" });
    case 2:
      return S.Array(__S(2721, __c85, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(2722, __c85, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListDomainsOutput" });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          experimentId: S.String,
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListExperimentRunsInput" });
    case 1:
      return S.Array(__S(672, __c21, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ items: __S(2753, __c86, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListExperimentRunsOutput" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          experimentType: S.optional(S.String),
          targetServiceName: S.optional(S.String),
          createdAfter: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          createdBefore: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListExperimentsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          experimentId: S.String,
          experimentArn: S.String,
          name: S.optional(S.String),
          target: __S(707, __c22, 3),
          experimentType: S.String,
          experimentConfig: __S(709, __c22, 5),
          runCount: S.Number,
          targetRunCount: S.Number,
          latestRun: S.optional(__S(672, __c21, 0)),
          baselineRunId: S.optional(S.String),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "ExperimentSummary" });
    case 2:
      return S.Array(__S(2785, __c87, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(2786, __c87, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListExperimentsOutput" });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          integrationType: S.optional(S.String),
          status: S.optional(S.String),
          name: S.optional(S.String),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListIntegrationsInput" });
    case 1:
      return S.Array(__S(832, __c26, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ items: __S(2817, __c88, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListIntegrationsOutput" });
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ maxResults: S.optional(S.Number), nextToken: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListLookupsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          arn: S.String,
          description: S.optional(S.String),
          columns: __S(3328, __c104, 0),
          rowCount: S.Number,
          sizeBytes: S.Number,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "LookupSummary" });
    case 2:
      return S.Array(__S(2849, __c89, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(2850, __c89, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListLookupsResponse" });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          spaceId: S.String,
          namePrefix: S.optional(S.String),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListOmniDashboardsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          dashboardId: S.String,
          arn: S.String,
          name: S.String,
          createdBy: S.String,
          description: S.optional(S.String),
          tags: S.optional(__S(32, __c1, 0)),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "OmniDashboardSummary" });
    case 2:
      return S.Array(__S(2881, __c90, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(2882, __c90, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListOmniDashboardsOutput" });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          namePrefix: S.optional(S.String),
          names: S.optional(__S(3328, __c104, 0)),
          ids: S.optional(__S(3328, __c104, 0)),
          stateValue: S.optional(__S(64, __c2, 0)),
        }),
      ).annotate({ identifier: "SloFilterCriteria" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          spaceId: S.String,
          filterCriteria: S.optional(__S(2912, __c91, 0)),
          sortBy: S.optional(S.String),
          sortOrder: S.optional(S.String),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListOmniSlosInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          sloId: S.String,
          spaceId: S.String,
          serviceAttributes: S.optional(__S(1088, __c34, 0)),
          objective: S.optional(__S(1092, __c34, 4)),
          state: S.optional(__S(1058, __c33, 2)),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          sloArn: S.String,
        }),
      ).annotate({ identifier: "OmniSloSummary" });
    case 3:
      return S.Array(__S(2914, __c91, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ items: __S(2915, __c91, 3), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListOmniSlosOutput" });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.optional(S.String),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListSpacesInput" });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          spaceId: S.String,
          name: S.String,
          spaceArn: S.String,
          domainArn: S.optional(S.String),
          region: S.String,
          ownerAccountId: S.String,
          status: S.String,
          statusReason: S.optional(S.String),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "SpaceSummary" });
    case 1:
      return S.Array(__S(2976, __c93, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ items: __S(2977, __c93, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListSpacesOutput" });
  }
}
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), maxResults: S.optional(S.Number) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListSpacesForOrganizationInput" });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          dataSetName: S.String,
          telemetryType: S.optional(S.String),
          startTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          endTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          nextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListTelemetryFieldsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          children: S.optional(
            S.suspend(() => __S(3042, __c95, 2)).annotate({ identifier: "FieldList" }),
          ),
        }),
      ).annotate({ identifier: "Field" });
    case 2:
      return S.Array(
        /*@__PURE__*/ S.suspend((): S.Schema<Field> => __S(3041, __c95, 1)).annotate({
          identifier: "Field",
        }),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({ fields: __S(3042, __c95, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListTelemetryFieldsResponse" });
  }
}
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), maxResults: S.optional(S.Number) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListTelemetryQuerySessionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          sessionId: S.String,
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          lastActivityAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          sessionName: S.optional(S.String),
        }),
      ).annotate({ identifier: "SessionSummary" });
    case 2:
      return S.Array(__S(3073, __c96, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ sessions: __S(3074, __c96, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListTelemetryQuerySessionsResponse" });
  }
}
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          type: S.optional(S.String),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListViewsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          type: S.String,
          description: S.optional(S.String),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "ViewSummary" });
    case 2:
      return S.Array(__S(3105, __c97, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(3106, __c97, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListViewsResponse" });
  }
}
function __c98(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          producer: __S(3776, __c118, 0),
          rule: S.optional(__S(3797, __c118, 21)),
          control: S.optional(__S(3782, __c118, 6)),
          evaluators: S.optional(__S(3785, __c118, 9)),
          target: S.optional(__S(3780, __c118, 4)),
          dataset: __S(3783, __c118, 7),
          metadata: S.optional(__S(3712, __c116, 0)),
          description: S.optional(SensitiveString),
          startedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ReportedRunInfo" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          traceId: S.optional(S.String),
          input: S.optional(SensitiveString),
          output: S.optional(SensitiveString),
          truncated: S.optional(__S(64, __c2, 0)),
        }),
      ).annotate({ identifier: "CaseTurn" });
    case 2:
      return S.Array(__S(3137, __c98, 1));
    case 3:
      return S.suspend(() => S.Struct({ code: S.String })).annotate({ identifier: "ScoringError" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          evaluatorId: S.String,
          score: S.optional(S.Number),
          label: S.optional(SensitiveString),
          explanation: S.optional(SensitiveString),
          explanationTruncated: S.optional(S.Boolean),
          error: S.optional(__S(3139, __c98, 3)),
        }),
      ).annotate({ identifier: "CaseEvaluatorResult" });
    case 5:
      return S.Array(__S(3140, __c98, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          caseId: S.String,
          sessionId: S.optional(S.String),
          executionStatus: S.String,
          statusReason: S.optional(S.String),
          turns: S.optional(__S(3138, __c98, 2)),
          evaluators: S.optional(__S(3141, __c98, 5)),
        }),
      ).annotate({ identifier: "ExperimentCaseResult" });
    case 7:
      return S.Array(__S(3142, __c98, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          experimentId: S.String,
          runId: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          run: S.optional(__S(3136, __c98, 0)),
          results: __S(3143, __c98, 7),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "PutExperimentRunResultsInput" });
    case 9:
      return S.suspend(() =>
        S.Struct({ caseId: S.String, status: S.String, statusReason: S.optional(S.String) }),
      ).annotate({ identifier: "CaseWriteResult" });
    case 10:
      return S.Array(__S(3145, __c98, 9));
    case 11:
      return S.suspend(() =>
        S.Struct({
          experimentId: S.String,
          runId: S.String,
          caseWrites: __S(3146, __c98, 10),
          runCreated: S.Boolean,
        }),
      ).annotate({ identifier: "PutExperimentRunResultsOutput" });
  }
}
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          intelligenceEnabled: S.optional(S.Boolean),
          kmsKeyArn: S.optional(S.String),
          removeKmsKey: S.optional(S.Boolean),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          notificationTargets: S.optional(__S(2242, __c70, 2)),
          autoInvestigations: S.optional(__S(2244, __c70, 4)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "PutIntelligenceConfigurationInput" });
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String,
          searchQuery: S.String,
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SearchPrincipalsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          principalId: S.String,
          principalType: S.String,
          displayName: S.String,
          userName: S.optional(S.String),
          description: S.optional(S.String),
        }),
      ).annotate({ identifier: "PrincipalSearchResult" });
    case 2:
      return S.Array(__S(3201, __c100, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ results: __S(3202, __c100, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "SearchPrincipalsOutput" });
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          experimentId: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          rule: S.optional(__S(3797, __c118, 21)),
          evaluators: __S(3785, __c118, 9),
          target: __S(3780, __c118, 4),
          dataset: __S(3783, __c118, 7),
          control: S.optional(__S(3782, __c118, 6)),
          metadata: S.optional(__S(3712, __c116, 0)),
          description: S.optional(SensitiveString),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StartExperimentRunInput" });
  }
}
function __c102(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ queryString: S.String, sessionId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StartTelemetryQueryRequest" });
    case 1:
      return S.suspend(() => S.Struct({ queryId: S.String, sessionId: S.String })).annotate({
        identifier: "StartTelemetryQueryResponse",
      });
  }
}
function __c103(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ windowMinutes: S.optional(S.Number) })).annotate({
        identifier: "SloReportBurnRateInput",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          spaceId: S.String,
          sloIds: __S(3328, __c104, 0),
          burnRate: S.optional(__S(3296, __c103, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "BatchGetOmniSloReportInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          value: S.String,
          noDataReason: S.optional(S.String),
          transitionedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "SloReportState" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          windowMinutes: S.Number,
          value: S.optional(S.Number),
          estimatedExhaustionTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "SloReportBurnRate" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          sloId: S.String,
          state: __S(3298, __c103, 2),
          measuredAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          attainment: S.optional(S.Number),
          errorBudgetConsumedRatio: S.optional(S.Number),
          burnRate: S.optional(__S(3299, __c103, 3)),
        }),
      ).annotate({ identifier: "SloReport" });
    case 5:
      return S.Array(__S(3300, __c103, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({ sloId: S.String, errorCode: S.String, message: S.String }),
      ).annotate({ identifier: "SloReportError" });
    case 7:
      return S.Array(__S(3302, __c103, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({ reports: __S(3301, __c103, 5), errors: __S(3303, __c103, 7) }),
      ).annotate({ identifier: "BatchGetOmniSloReportOutput" });
  }
}
function __c104(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c105(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sessionName: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StartTelemetryQuerySessionRequest" });
    case 1:
      return S.suspend(() => S.Struct({ sessionId: S.String })).annotate({
        identifier: "StartTelemetryQuerySessionResponse",
      });
  }
}
function __c106(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          experimentId: S.String,
          runId: S.String,
          detail: S.optional(SensitiveString),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StopExperimentRunInput" });
  }
}
function __c107(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ queryId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StopTelemetryQueryRequest" });
  }
}
function __c108(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sessionId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StopTelemetryQuerySessionRequest" });
  }
}
function __c109(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          spaceId: S.String,
          profileId: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateAccessProfileInput" });
  }
}
function __c110(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          spaceId: S.String,
          alertId: S.String,
          profileId: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
          rule: S.optional(__S(392, __c12, 8)),
          notificationsEnabled: S.optional(S.Boolean),
          notificationRules: S.optional(__S(395, __c12, 11)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateAlertInput" });
  }
}
function __c111(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String,
          name: S.optional(S.String),
          identityProviders: S.optional(__S(64, __c2, 0)),
          identityProviderConfiguration: S.optional(__S(450, __c14, 2)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateDomainInput" });
  }
}
function __c112(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String,
          name: S.optional(S.String),
          identityProviders: S.optional(__S(64, __c2, 0)),
          identityProviderConfiguration: S.optional(__S(450, __c14, 2)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateDomainForOrganizationInput" });
  }
}
function __c113(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          experimentId: S.String,
          name: S.optional(S.String),
          description: S.optional(SensitiveString),
          experimentConfig: S.optional(__S(709, __c22, 5)),
          baselineRunId: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateExperimentInput" });
  }
}
function __c114(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          identifier: __S(1664, __c52, 0),
          credential: S.optional(__S(867, __c27, 3)),
          integrationAttributes: S.optional(__S(32, __c1, 0)),
          roleArn: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateIntegrationInput" });
    case 1:
      return S.suspend(() => S.Struct({ integration: S.optional(__S(832, __c26, 0)) })).annotate({
        identifier: "UpdateIntegrationOutput",
      });
  }
}
function __c115(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ experimentId: S.String, runId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CompleteExperimentRunInput" });
  }
}
function __c116(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ SensitiveString.pipe(S.optional));
  }
}
function __c117(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ value: S.String, cases: S.Number })).annotate({
        identifier: "TraceAttributeValue",
      });
    case 1:
      return S.Array(__S(3744, __c117, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          version: S.Number,
          distinct: S.Number,
          valuesHash: S.String,
          values: __S(3745, __c117, 1),
        }),
      ).annotate({ identifier: "TraceAttributeStats" });
    case 3:
      return S.Array(__S(3746, __c117, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          version: S.Number,
          count: S.Number,
          mean: S.optional(S.Number),
          p50: S.optional(S.Number),
          p90: S.optional(S.Number),
        }),
      ).annotate({ identifier: "TraceMetricStats" });
    case 5:
      return S.Array(__S(3748, __c117, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          status: S.String,
          statusReason: S.optional(S.String),
          casesRead: S.optional(S.Number),
          sampled: S.optional(S.Boolean),
          casesWithSpans: S.optional(S.Number),
          attributes: S.optional(__S(3747, __c117, 3)),
          metrics: S.optional(__S(3749, __c117, 5)),
          computedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "RunTraceStats" });
  }
}
function __c118(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          kind: S.String,
          name: S.String,
          version: S.optional(S.String),
          externalId: S.optional(S.String),
        }),
      ).annotate({ identifier: "ExperimentProducer" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          endpointArn: S.String,
          requestTemplate: S.optional(SensitiveString),
          version: S.optional(S.String),
        }),
      ).annotate({ identifier: "AgentCoreRuntimeTarget" });
    case 2:
      return S.suspend(() =>
        S.Struct({ url: S.optional(S.String), version: S.optional(S.String) }),
      ).annotate({ identifier: "HttpsEndpointTarget" });
    case 3:
      return S.suspend(() =>
        S.Struct({ version: S.optional(S.String), endpoint: S.optional(S.String) }),
      ).annotate({ identifier: "CustomTarget" });
    case 4:
      return S.Union([
        /*@__PURE__*/ S.Struct({ agentCoreRuntime: __S(3777, __c118, 1) }),
        /*@__PURE__*/ S.Struct({ httpsEndpoint: __S(3778, __c118, 2) }),
        /*@__PURE__*/ S.Struct({ custom: __S(3779, __c118, 3) }),
      ]);
    case 5:
      return S.suspend(() => S.Struct({ endpointArn: S.optional(S.String) })).annotate({
        identifier: "LatestPassedFilter",
      });
    case 6:
      return S.Union([
        /*@__PURE__*/ S.Struct({ target: __S(3780, __c118, 4) }),
        /*@__PURE__*/ S.Struct({ runId: S.String }),
        /*@__PURE__*/ S.Struct({ latestPassed: __S(3781, __c118, 5) }),
      ]);
    case 7:
      return S.suspend(() =>
        S.Struct({
          source: S.String,
          id: S.optional(S.String),
          name: S.optional(S.String),
          version: S.optional(S.String),
          caseCount: S.optional(S.Number),
          contentHash: S.optional(S.String),
        }),
      ).annotate({ identifier: "ExperimentRunDataset" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          evaluatorId: S.String,
          ratingScale: S.optional(S.String),
          scoreDirection: S.optional(S.String),
        }),
      ).annotate({ identifier: "ExperimentEvaluator" });
    case 9:
      return S.Array(__S(3784, __c118, 8));
    case 10:
      return S.Array(SensitiveString);
    case 11:
      return S.Union([
        /*@__PURE__*/ S.Struct({ minScore: S.Number }),
        /*@__PURE__*/ S.Struct({ maxScore: S.Number }),
        /*@__PURE__*/ S.Struct({ passLabels: __S(3786, __c118, 10) }),
      ]);
    case 12:
      return S.suspend(() =>
        S.Struct({ evaluatorId: S.String, threshold: __S(3787, __c118, 11) }),
      ).annotate({ identifier: "EvaluatorCriterion" });
    case 13:
      return S.Union([/*@__PURE__*/ S.Struct({ evaluator: __S(3788, __c118, 12) })]);
    case 14:
      return S.Array(__S(3789, __c118, 13));
    case 15:
      return S.suspend(() => S.Struct({ evaluatorId: S.String })).annotate({
        identifier: "EvaluatorRef",
      });
    case 16:
      return S.Union([
        /*@__PURE__*/ S.Struct({ passRate: /*@__PURE__*/ S.Struct({}) }),
        /*@__PURE__*/ S.Struct({ notScoredRate: /*@__PURE__*/ S.Struct({}) }),
        /*@__PURE__*/ S.Struct({ evaluatorAverage: __S(3791, __c118, 15) }),
        /*@__PURE__*/ S.Struct({ regressedCases: /*@__PURE__*/ S.Struct({}) }),
        /*@__PURE__*/ S.Struct({ fixedCases: /*@__PURE__*/ S.Struct({}) }),
        /*@__PURE__*/ S.Struct({ regressedScores: /*@__PURE__*/ S.Struct({}) }),
        /*@__PURE__*/ S.Struct({ unpairedCaseRate: /*@__PURE__*/ S.Struct({}) }),
      ]);
    case 17:
      return S.suspend(() => S.Struct({ minDelta: S.Number, mode: S.String })).annotate({
        identifier: "ControlBound",
      });
    case 18:
      return S.Union([
        /*@__PURE__*/ S.Struct({ min: S.Number }),
        /*@__PURE__*/ S.Struct({ max: S.Number }),
        /*@__PURE__*/ S.Struct({ vsControl: __S(3793, __c118, 17) }),
      ]);
    case 19:
      return S.suspend(() =>
        S.Struct({ metric: __S(3792, __c118, 16), bound: S.optional(__S(3794, __c118, 18)) }),
      ).annotate({ identifier: "RunGate" });
    case 20:
      return S.Array(__S(3795, __c118, 19));
    case 21:
      return S.suspend(() =>
        S.Struct({
          source: S.String,
          name: S.optional(S.String),
          caseCriteria: S.optional(__S(3790, __c118, 14)),
          gates: __S(3796, __c118, 20),
          contentHash: S.optional(S.String),
        }),
      ).annotate({ identifier: "ExperimentRule" });
  }
}
function __c119(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          batchEvaluationArn: S.optional(S.String),
          totalSessions: S.optional(S.Number),
          sessionsCompleted: S.optional(S.Number),
          sessionsInProgress: S.optional(S.Number),
          sessionsFailed: S.optional(S.Number),
          sessionsIgnored: S.optional(S.Number),
        }),
      ).annotate({ identifier: "BatchEvaluationProgress" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          casesTotal: S.optional(S.Number),
          casesReported: S.optional(S.Number),
          casesDone: S.optional(S.Number),
          passed: S.optional(S.Number),
          failed: S.optional(S.Number),
          completed: S.optional(S.Number),
          targetError: S.optional(S.Number),
          timedOut: S.optional(S.Number),
          notScored: S.optional(S.Number),
          notRun: S.optional(S.Number),
          passRate: S.optional(S.Number),
          notScoredRate: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ExperimentCaseSummary" });
    case 2:
      return S.Record(S.String, /*@__PURE__*/ S.Number.pipe(S.optional));
    case 3:
      return S.suspend(() =>
        S.Struct({
          evaluatorId: S.String,
          average: S.optional(S.Number),
          min: S.optional(S.Number),
          max: S.optional(S.Number),
          labelCounts: S.optional(__S(3810, __c119, 2)),
          scoredCount: S.optional(S.Number),
          passedCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "EvaluatorMetric" });
    case 4:
      return S.Array(__S(3811, __c119, 3));
    case 5:
      return S.suspend(() => S.Struct({ evaluatorId: S.String, count: S.Number })).annotate({
        identifier: "EvaluatorCount",
      });
    case 6:
      return S.Array(__S(3813, __c119, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          metric: __S(3792, __c118, 16),
          bound: S.optional(__S(3794, __c118, 18)),
          observed: S.optional(S.Number),
          controlObserved: S.optional(S.Number),
          delta: S.optional(S.Number),
          passed: S.Boolean,
          decisive: S.Boolean,
          observedByEvaluator: S.optional(__S(3814, __c119, 6)),
        }),
      ).annotate({ identifier: "VerdictCheck" });
    case 8:
      return S.Array(__S(3815, __c119, 7));
    case 9:
      return S.suspend(() =>
        S.Struct({
          experimentId: S.String,
          runId: S.String,
          source: S.String,
          status: S.String,
          statusReason: S.optional(S.String),
          statusDetail: S.optional(SensitiveString),
          producer: S.optional(__S(3776, __c118, 0)),
          producerPrincipal: S.String,
          target: __S(3780, __c118, 4),
          control: S.optional(__S(3782, __c118, 6)),
          controlRunId: S.optional(S.String),
          role: S.String,
          targetRunId: S.optional(S.String),
          dataset: S.optional(__S(3783, __c118, 7)),
          evaluators: S.optional(__S(3785, __c118, 9)),
          rule: S.optional(__S(3797, __c118, 21)),
          metadata: S.optional(__S(3712, __c116, 0)),
          description: S.optional(SensitiveString),
          traceStats: S.optional(__S(3750, __c117, 6)),
          batchEvaluation: S.optional(__S(3808, __c119, 0)),
          summary: S.optional(__S(3809, __c119, 1)),
          metrics: S.optional(__S(3812, __c119, 4)),
          caseRecordsWritten: S.optional(S.Number),
          verdict: S.optional(S.String),
          verdictReasonCode: S.optional(S.String),
          verdictReason: S.optional(S.String),
          checks: S.optional(__S(3816, __c119, 8)),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          startedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          completedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "ExperimentRunDetails" });
    case 10:
      return S.suspend(() => S.Struct({ run: __S(3817, __c119, 9) })).annotate({
        identifier: "CompleteExperimentRunOutput",
      });
  }
}
function __c120(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          identifier: S.String,
          description: S.optional(S.String),
          body: S.optional(SensitiveString),
          queryId: S.optional(S.String),
          kmsKeyArn: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateLookupRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ arn: S.String, updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")) }),
      ).annotate({ identifier: "UpdateLookupResponse" });
  }
}
function __c121(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          spaceId: S.String,
          dashboardId: S.String,
          body: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateOmniDashboardInput" });
  }
}
function __c122(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          spaceId: S.String,
          sloId: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
          serviceAttributes: S.optional(__S(1088, __c34, 0)),
          sli: S.optional(__S(1123, __c35, 3)),
          objective: S.optional(__S(1092, __c34, 4)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateOmniSloInput" });
  }
}
function __c123(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          spaceId: S.String,
          identityCenterConfiguration: S.optional(__S(1280, __c40, 0)),
          name: S.optional(S.String),
          agentCoreEvaluationRoleArn: S.optional(S.String),
          encryptionConfiguration: S.optional(__S(1281, __c40, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateSpaceInput" });
  }
}
function __c124(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          definition: S.optional(S.String),
          description: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateViewRequest" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
