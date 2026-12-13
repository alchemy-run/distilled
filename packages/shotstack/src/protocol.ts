/**
 * Shotstack protocols -- the shared REST protocol, once per Shotstack API
 * (Edit, Serve, Ingest).
 *
 * All three APIs share the `https://api.shotstack.io` host, the `x-api-key`
 * header, and the `{stage}` path segment (`v1` for production, `stage` for
 * sandbox), differing only in their top-level path prefix:
 *
 *   ShotstackEditProtocol    {apiBaseUrl}/edit/{stage}
 *   ShotstackServeProtocol   {apiBaseUrl}/serve/{stage}
 *   ShotstackIngestProtocol  {apiBaseUrl}/ingest/{stage}
 *
 * Non-2xx responses across the three APIs arrive in four envelope shapes:
 *
 *   - Generation endpoints: `{ error: string, code?: string, available?: number }`
 *   - Generation models:    `{ error: { name: string, message: string } }`
 *   - Ingest / Serve APIs:  `{ errors: [{ status, title, detail }] }`
 *   - Edit API:             `{ success: false, message: string, response?: string | { error?: ... } }`
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  unknownErrorProps,
  type RestErrorEnvelope,
} from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import {
  ShotstackParseError,
  UnknownShotstackError,
  type ShotstackServiceError,
} from "./errors.ts";

/** Context (requirements) shared by every generated Shotstack operation. */
export type ShotstackOpContext = Credentials | HttpClient.HttpClient;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

const str = (v: unknown): string | undefined =>
  typeof v === "string" && v.length > 0 ? v : undefined;

const shotstackErrorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (!isRecord(body)) return undefined;

  // JSON:API style (Ingest and Serve APIs): `{ errors: [{ status, title, detail }] }`
  if (Array.isArray(body.errors) && body.errors.length > 0) {
    const items = body.errors.filter(isRecord);
    const first = items[0];
    if (first !== undefined) {
      const code = str(first.title) ?? str(first.code);
      const details = items
        .map((item) => str(item.detail) ?? str(item.message) ?? str(item.title))
        .filter((s): s is string => s !== undefined);
      const message = details.length > 0 ? details.join("; ") : undefined;
      if (code !== undefined || message !== undefined) return { code, message };
    }
  }

  // Generation model error: `{ error: { name, message } }`
  if (isRecord(body.error)) {
    const code = str(body.error.name) ?? str(body.error.code);
    const message = str(body.error.message);
    if (code !== undefined || message !== undefined) return { code, message };
  }

  // Generation error: `{ error: "Insufficient generation credits.", code?: "..." }`
  if (typeof body.error === "string" && body.error.length > 0) {
    return { code: str(body.code), message: body.error };
  }

  // Edit API error: `{ success: false, message: "Bad Request", response: ... }`
  const topMessage = str(body.message);
  if (isRecord(body.response)) {
    const innerError = body.response.error;
    if (isRecord(innerError)) {
      const innerMsg = str(innerError.message);
      const innerCode = str(innerError.name) ?? str(innerError.code);
      if (innerMsg !== undefined || innerCode !== undefined) {
        return { code: innerCode, message: innerMsg ?? topMessage };
      }
    }
    const respMsg = str(body.response.message) ?? str(body.response.error);
    if (respMsg !== undefined) {
      return { code: str(body.code), message: respMsg };
    }
  }
  if (typeof body.response === "string" && body.response.length > 0) {
    return { code: str(body.code), message: body.response };
  }

  const code = str(body.code);
  return code !== undefined || topMessage !== undefined ? { code, message: topMessage } : undefined;
};

const makeProtocol = (apiSegment: "edit" | "serve" | "ingest") =>
  restProtocol({
    credentials: Effect.flatten(Credentials),
    baseUrl: (creds) => `${creds.apiBaseUrl}/${apiSegment}/${creds.stage}`,
    headers: (creds) => ({
      "x-api-key": Redacted.value(creds.apiKey),
      Accept: "application/json",
    }),
    errorEnvelope: shotstackErrorEnvelope,
    unknownError: (info) => new UnknownShotstackError(unknownErrorProps(info)),
    parseError: ({ body, cause }) => new ShotstackParseError({ body, cause }),
  });

/** Protocol for Shotstack Edit API (`{apiBaseUrl}/edit/{stage}`). */
export const ShotstackEditProtocol = /*@__PURE__*/ makeProtocol("edit");

/** Protocol for Shotstack Serve API (`{apiBaseUrl}/serve/{stage}`). */
export const ShotstackServeProtocol = /*@__PURE__*/ makeProtocol("serve");

/** Protocol for Shotstack Ingest API (`{apiBaseUrl}/ingest/{stage}`). */
export const ShotstackIngestProtocol = /*@__PURE__*/ makeProtocol("ingest");

/**
 * What every generated Shotstack operation fails with besides its own errors:
 * the errors declared on the service and the errors declared on the protocols.
 */
export type ShotstackOpError =
  | ShotstackServiceError
  | ErrorOf<typeof ShotstackEditProtocol>
  | ErrorOf<typeof ShotstackServeProtocol>
  | ErrorOf<typeof ShotstackIngestProtocol>;
