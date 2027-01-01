import { isRetryableServerStatus, RETRYABLE_HTTP_STATUSES } from "@distilled.cloud/core/errors";
import type { ErrorOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  type RestErrorEnvelope,
  type RestErrorInfo,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import { parseRetryAfter } from "@distilled.cloud/core/retry-after";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Predicate from "effect/Predicate";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import {
  InstaboxParseError,
  InstaboxRequestRejected,
  InstaboxRetryableConflict,
  UnknownInstaboxError,
  type InstaboxServiceError,
} from "./errors.ts";

const errorFields = (body: unknown) =>
  Predicate.isObject(body) && Predicate.isObject(body.error) ? body.error : undefined;

const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  const fields = errorFields(body);
  if (fields === undefined) return undefined;
  const { code, message } = fields;
  return {
    code: typeof code === "string" ? code : undefined,
    message: typeof message === "string" ? message : undefined,
  };
};

/** Do not attach raw command output or an unparsed error frame to the public message. */
const safeError = (info: RestErrorInfo) => {
  const fields = errorFields(info.body);
  return {
    ...unknownErrorProps(info),
    message: "Instabox request failed",
    body: Redacted.make(info.body),
    requestId: typeof fields?.requestId === "string" ? fields.requestId : undefined,
    operationId:
      typeof fields?.operationId === "string" || fields?.operationId === null
        ? fields.operationId
        : undefined,
    retryable: typeof fields?.retryable === "boolean" ? fields.retryable : undefined,
  };
};

/**
 * Instabox's documented retryable flag is authoritative when it contradicts
 * the usual HTTP classification. Do not infer an exceptional retry from an
 * arbitrary body: only the documented conditional 409 conflicts are added.
 * The normal status classes and the core retry schedule remain in force.
 */
const classifyError = (info: RestErrorInfo) => {
  const fields = errorFields(info.body);
  if (typeof fields?.code !== "string" || typeof fields.message !== "string") return undefined;
  const normallyTransient =
    RETRYABLE_HTTP_STATUSES.has(info.status) || isRetryableServerStatus(info.status);
  if (fields.retryable === false && normallyTransient) {
    return new InstaboxRequestRejected(safeError(info));
  }
  if (
    fields.retryable === true &&
    info.status === 409 &&
    ["operation_conflict", "fork_unavailable", "machine_cooldown"].includes(fields.code)
  ) {
    return new InstaboxRetryableConflict({
      ...safeError(info),
      retryAfter: parseRetryAfter(info.headers),
    });
  }
  return undefined;
};

export const InstaboxProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (config) => config.apiBaseUrl,
  headers: (config) => ({ "X-API-Key": Redacted.value(config.apiKey) }),
  errorEnvelope,
  errorFieldsAt: "/error",
  classifyError,
  unknownError: (info) => new UnknownInstaboxError(safeError(info)),
  parseError: ({ body, cause }) =>
    new InstaboxParseError({
      body: Redacted.make(body),
      cause: Redacted.make(cause),
    }),
});

export type InstaboxOpError = InstaboxServiceError | ErrorOf<typeof InstaboxProtocol>;
export type InstaboxOpContext = Credentials | HttpClient.HttpClient;
