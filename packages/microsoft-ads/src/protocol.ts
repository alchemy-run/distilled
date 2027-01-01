/**
 * MicrosoftAdsProtocol -- the shared bearer-REST protocol instantiated for
 * Microsoft Advertising (Bing Ads v13 REST).
 *
 * Microsoft Advertising serves six v13 services across five service-specific
 * hostnames, picked deterministically from each operation's route prefix:
 *   - `/CampaignManagement/...` -> `campaignBaseUrl`
 *   - `/Bulk/...`               -> `bulkBaseUrl`
 *   - `/Reporting/...`          -> `reportingBaseUrl`
 *   - `/AdInsight/...`          -> `adInsightBaseUrl`
 *   - `/CustomerManagement/...` -> `clientCenterBaseUrl`
 *   - `/CustomerBilling/...`    -> `clientCenterBaseUrl`
 *
 * Failures return structured `ApplicationFault` JSON bodies (`AdApiFaultDetail`,
 * `ApiFaultDetail`, `ApiFault`, `ApiBatchFault`, `EditorialApiFaultDetail`,
 * `AdCenter*Fault`). `errorEnvelope` extracts the primary fault code/message +
 * `TrackingId`, and `classifyError` maps documented Microsoft Advertising
 * throttling, auth, authorization, and transient server fault codes onto core's
 * shared HTTP error classes so default retry policies and `catchTag` work
 * idiomatically.
 */

import type { Checked } from "@distilled.cloud/core/config";
import {
  Forbidden,
  InternalServerError,
  TooManyRequests,
  Unauthorized,
} from "@distilled.cloud/core/errors";
import type { ErrorOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  unknownErrorProps,
  type RestErrorEnvelope,
  type RestErrorInfo,
} from "@distilled.cloud/core/protocol-rest";
import { parseRetryAfterForStatus } from "@distilled.cloud/core/retry-after";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials, type Config } from "./credentials.ts";
import {
  MicrosoftAdsParseError,
  UnknownMicrosoftAdsError,
  type MicrosoftAdsServiceError,
} from "./errors.ts";

/**
 * What every generated Microsoft Advertising operation fails with besides its
 * own errors: the service's errors, the protocol's, and what resolving the
 * credentials fails with.
 */
export type MicrosoftAdsOpError = MicrosoftAdsServiceError | ErrorOf<typeof MicrosoftAdsProtocol>;

/** Context (requirements) shared by every generated Microsoft Advertising operation. */
export type MicrosoftAdsOpContext = Credentials | HttpClient.HttpClient;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Pick the host for a Microsoft Advertising v13 route prefix. */
const baseUrlFor = (creds: Checked<Config>, uri: string): string => {
  if (uri.startsWith("/CampaignManagement/")) return creds.campaignBaseUrl;
  if (uri.startsWith("/Bulk/")) return creds.bulkBaseUrl;
  if (uri.startsWith("/Reporting/")) return creds.reportingBaseUrl;
  if (uri.startsWith("/AdInsight/")) return creds.adInsightBaseUrl;
  if (uri.startsWith("/CustomerManagement/") || uri.startsWith("/CustomerBilling/")) {
    return creds.clientCenterBaseUrl;
  }
  return creds.campaignBaseUrl;
};

interface ExtractedFault {
  readonly code?: string | number;
  readonly numericCode?: number;
  readonly errorCode?: string;
  readonly faultType?: string;
  readonly message?: string;
  readonly trackingId?: string;
}

const firstFaultItem = (arr: unknown): Record<string, unknown> | undefined => {
  if (!Array.isArray(arr)) return undefined;
  for (const item of arr) {
    if (isRecord(item)) return item;
  }
  return undefined;
};

const parseNumericCode = (value: unknown): number | undefined => {
  if (typeof value === "number" && Number.isInteger(value)) return value;
  if (typeof value === "string" && /^\d+$/.test(value.trim())) return Number(value.trim());
  return undefined;
};

const withTrackingId = (message: string, trackingId: string | undefined): string =>
  trackingId !== undefined ? `${message} (TrackingId: ${trackingId})` : message;

const extractFault = (body: unknown): ExtractedFault | undefined => {
  if (!isRecord(body)) return undefined;
  const trackingId =
    typeof body.TrackingId === "string" && body.TrackingId !== "" ? body.TrackingId : undefined;
  const faultType = typeof body.Type === "string" && body.Type !== "" ? body.Type : undefined;

  const entry =
    firstFaultItem(body.Errors) ??
    firstFaultItem(body.OperationErrors) ??
    firstFaultItem(body.BatchErrors) ??
    firstFaultItem(body.EditorialErrors);

  if (entry !== undefined) {
    const numericCode = parseNumericCode(entry.Code);
    const errorCode =
      typeof entry.ErrorCode === "string" && entry.ErrorCode !== "" ? entry.ErrorCode : undefined;
    const msg =
      typeof entry.Message === "string" && entry.Message !== "" ? entry.Message : undefined;
    const detail =
      typeof entry.Detail === "string" && entry.Detail !== ""
        ? entry.Detail
        : typeof entry.Details === "string" && entry.Details !== ""
          ? entry.Details
          : undefined;
    const parts = [msg, detail && detail !== msg ? detail : undefined].filter(Boolean);
    const baseMsg = parts.length > 0 ? parts.join(": ") : (errorCode ?? faultType);
    const message =
      baseMsg !== undefined
        ? withTrackingId(baseMsg, trackingId)
        : trackingId !== undefined
          ? `Microsoft Advertising fault (TrackingId: ${trackingId})`
          : undefined;
    return {
      code: errorCode ?? numericCode ?? faultType,
      numericCode,
      errorCode,
      faultType,
      message,
      trackingId,
    };
  }

  // `AdCenter*Fault` shapes carry top-level `ErrorCode` and `ErrorMessage`.
  const topNumericCode = parseNumericCode(body.ErrorCode);
  const topErrorCode =
    typeof body.ErrorCode === "string" && body.ErrorCode !== "" && topNumericCode === undefined
      ? body.ErrorCode
      : undefined;
  const topMessage =
    typeof body.ErrorMessage === "string" && body.ErrorMessage !== ""
      ? body.ErrorMessage
      : undefined;

  if (
    topMessage !== undefined ||
    topErrorCode !== undefined ||
    topNumericCode !== undefined ||
    faultType !== undefined ||
    trackingId !== undefined
  ) {
    const baseMsg = topMessage ?? topErrorCode ?? faultType ?? "Microsoft Advertising fault";
    return {
      code: topErrorCode ?? topNumericCode ?? faultType,
      numericCode: topNumericCode,
      errorCode: topErrorCode,
      faultType,
      trackingId,
      message: withTrackingId(baseMsg, trackingId),
    };
  }
  return undefined;
};

const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  const fault = extractFault(body);
  if (fault === undefined) return undefined;
  return {
    ...(fault.code !== undefined ? { code: fault.code } : {}),
    ...(fault.message !== undefined ? { message: fault.message } : {}),
  };
};

/**
 * Documented Microsoft Advertising v13 fault codes mapped to semantic HTTP
 * classes (see Microsoft Advertising Services Protocol & Operation Error Codes
 * guides). Code 207 is intentionally matched only by symbolic `ErrorCode`
 * (`ConcurrentRequestOverLimit`) because numeric 207 is reused for unrelated
 * validation errors such as invalid Address Line3.
 */
const THROTTLED_NUMERIC_CODES = /*@__PURE__*/ new Set([117, 4204]);
const THROTTLED_ERROR_CODES = /*@__PURE__*/ new Set([
  "CallRateExceeded",
  "ConcurrentRequestOverLimit",
]);
const AUTH_NUMERIC_CODES = /*@__PURE__*/ new Set([105, 109]);
const AUTH_ERROR_CODES = /*@__PURE__*/ new Set([
  "InvalidCredentials",
  "AuthenticationTokenExpired",
]);
const FORBIDDEN_NUMERIC_CODES = /*@__PURE__*/ new Set([106]);
const FORBIDDEN_ERROR_CODES = /*@__PURE__*/ new Set(["UserIsNotAuthorized"]);
const SERVER_FAULT_TYPES = /*@__PURE__*/ new Set([
  "AdCenterSystemFault",
  "AdCenterInternalErrorFault",
]);

const classifyError = (
  info: RestErrorInfo,
): TooManyRequests | Unauthorized | Forbidden | InternalServerError | undefined => {
  const fault = extractFault(info.body);
  if (fault === undefined) return undefined;

  if (
    (fault.numericCode !== undefined && THROTTLED_NUMERIC_CODES.has(fault.numericCode)) ||
    (fault.errorCode !== undefined && THROTTLED_ERROR_CODES.has(fault.errorCode))
  ) {
    return new TooManyRequests({
      message: info.message,
      body: info.body,
      retryAfter: parseRetryAfterForStatus(429, info.headers),
    });
  }

  if (
    fault.faultType === "AdCenterAuthenticationFault" ||
    (fault.numericCode !== undefined && AUTH_NUMERIC_CODES.has(fault.numericCode)) ||
    (fault.errorCode !== undefined && AUTH_ERROR_CODES.has(fault.errorCode))
  ) {
    return new Unauthorized({ message: info.message, body: info.body });
  }

  if (
    fault.faultType === "AdCenterAuthorizationFault" ||
    (fault.numericCode !== undefined && FORBIDDEN_NUMERIC_CODES.has(fault.numericCode)) ||
    (fault.errorCode !== undefined && FORBIDDEN_ERROR_CODES.has(fault.errorCode))
  ) {
    return new Forbidden({ message: info.message, body: info.body });
  }

  if (
    (fault.faultType !== undefined && SERVER_FAULT_TYPES.has(fault.faultType)) ||
    fault.numericCode === 0 ||
    fault.errorCode === "InternalError"
  ) {
    return new InternalServerError({
      message: info.message,
      body: info.body,
      ...(fault.numericCode !== undefined ? { code: fault.numericCode } : {}),
      retryAfter: parseRetryAfterForStatus(503, info.headers),
    });
  }

  return undefined;
};

export const MicrosoftAdsProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds, target) => baseUrlFor(creds, target.uri),
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.accessToken)}`,
    DeveloperToken: Redacted.value(creds.developerToken),
    ...(creds.customerId !== undefined ? { CustomerId: creds.customerId } : {}),
    ...(creds.customerAccountId !== undefined
      ? { CustomerAccountId: creds.customerAccountId }
      : {}),
  }),
  // Seven v13 POST endpoints (e.g. GetCurrentUser, GetKeywordIdeaCategories)
  // take an empty JSON object `{}` with `Content-Type: application/json`.
  emptyJsonBody: true,
  errorEnvelope,
  classifyError,
  unknownError: (info) => new UnknownMicrosoftAdsError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new MicrosoftAdsParseError({ body, cause }),
});
