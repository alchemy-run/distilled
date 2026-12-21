/**
 * BraintrustProtocol -- hand-written.
 *
 * Braintrust speaks bearer-authenticated JSON REST (no response envelope), so
 * the whole protocol is one `restProtocol` call from `core/protocol-rest`.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  type RestErrorInfo,
  type RestParseErrorInfo,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { ApiBaseUrl, Credentials } from "./credentials.ts";
import {
  BraintrustParseError,
  DataPlaneRedirectError,
  UnknownBraintrustError,
  type BraintrustServiceError,
} from "./errors.ts";

/** What every generated Braintrust operation fails with besides its own errors. */
export type BraintrustOpError =
  | BraintrustServiceError
  | ErrorOf<typeof BraintrustProtocol | typeof BraintrustPublicProtocol>;

/** Context (requirements) of every Braintrust operation that sends credentials. */
export type BraintrustOpContext = Credentials | HttpClient.HttpClient;

/** Context of the operations the spec marks public, which send no credentials. */
export type BraintrustPublicOpContext = HttpClient.HttpClient;

const extractMessage = (body: unknown, fallback: string): string => {
  if (body && typeof body === "object") {
    const record = body as Record<string, unknown>;
    if (typeof record.Message === "string" && record.Message.length > 0) return record.Message;
    if (typeof record.message === "string" && record.message.length > 0) return record.message;
    if (typeof record.error === "string" && record.error.length > 0) return record.error;
    if (record.error && typeof record.error === "object") {
      const errObj = record.error as Record<string, unknown>;
      if (typeof errObj.message === "string" && errObj.message.length > 0) return errObj.message;
    }
  }
  return typeof body === "string" && body.length > 0 ? body : fallback;
};

const failures = {
  errorEnvelope: (body: unknown) => ({ message: extractMessage(body, "") || undefined }),
  classifyError: ({ status, body, message }: RestErrorInfo) => {
    const record = body && typeof body === "object" ? (body as Record<string, unknown>) : undefined;

    if (status === 421) {
      return new DataPlaneRedirectError({
        message,
        redirectUrl: typeof record?.RedirectUrl === "string" ? record.RedirectUrl : undefined,
        orgName: typeof record?.OrgName === "string" ? record.OrgName : undefined,
      });
    }

    return undefined;
  },
  unknownError: (info: RestErrorInfo) => new UnknownBraintrustError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new BraintrustParseError({ body, cause }),
};

export const BraintrustProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
  }),
  ...failures,
});

export const BraintrustPublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(ApiBaseUrl),
  baseUrl: (apiBaseUrl) => apiBaseUrl,
  headers: () => ({}),
  ...failures,
});
