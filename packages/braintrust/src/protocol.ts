import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
/**
 * BraintrustProtocol -- hand-written.
 *
 * Braintrust speaks bearer-authenticated JSON REST (no response envelope), so
 * the whole protocol is one `restProtocol` call from `core/protocol-rest`.
 */
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import {
  BraintrustParseError,
  DataPlaneRedirectError,
  PaymentRequired,
  ResourceNotFound,
  UnknownBraintrustError,
  type BraintrustServiceError,
} from "./errors.ts";

/** What every generated Braintrust operation fails with besides its own errors. */
export type BraintrustOpError = BraintrustServiceError | ErrorOf<typeof BraintrustProtocol>;

/** Context (requirements) shared by every generated Braintrust operation. */
export type BraintrustOpContext = Credentials | HttpClient.HttpClient;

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

export const BraintrustProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
  }),
  classifyError: ({ status, body, message: fallback }) => {
    const message = extractMessage(body, fallback);
    const record = body && typeof body === "object" ? (body as Record<string, unknown>) : undefined;

    if (status === 421) {
      return new DataPlaneRedirectError({
        message,
        redirectUrl: typeof record?.RedirectUrl === "string" ? record.RedirectUrl : undefined,
        orgName: typeof record?.OrgName === "string" ? record.OrgName : undefined,
      });
    }

    if (
      status === 402 ||
      (status === 403 &&
        (message.includes("subroute=billing") ||
          message.includes("not available on your current plan")))
    ) {
      return new PaymentRequired({ message });
    }

    if (
      (status === 400 || status === 403 || status === 404) &&
      message.includes("does not exist")
    ) {
      return new ResourceNotFound({ message });
    }

    return undefined;
  },
  unknownError: (info) => new UnknownBraintrustError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new BraintrustParseError({ body, cause }),
});
