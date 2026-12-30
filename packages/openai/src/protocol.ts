/**
 * OpenAI protocols -- the shared REST protocol with a bearer key.
 *
 *   * {@link OpenAIProtocol}: a project API key.
 *   * {@link OpenAIAdminProtocol}: an admin key.
 *   * The others send a project API key and the `OpenAI-Beta` header their
 *     area requires, as OpenAI's own SDKs do.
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
import { AdminCredentials, type Config, Credentials } from "./credentials.ts";
import { OpenAIParseError, UnknownOpenAIError, type OpenAIServiceError } from "./errors.ts";

/** What every operation called with a project API key fails with besides its own errors. */
export type OpenAIOpError = OpenAIServiceError | ErrorOf<typeof OpenAIProtocol>;

/** Context (requirements) of every operation called with a project API key. */
export type OpenAIOpContext = Credentials | HttpClient.HttpClient;

/** What every `admin` operation fails with besides its own errors. */
export type OpenAIAdminOpError = OpenAIServiceError | ErrorOf<typeof OpenAIAdminProtocol>;

/** Context (requirements) of every `admin` operation. */
export type OpenAIAdminOpContext = AdminCredentials | HttpClient.HttpClient;

/** `{ error: { code, type, message } }`; `code` is null when `type` says it all. */
const errorEnvelope = (body: unknown) => {
  if (typeof body !== "object" || body === null) return undefined;
  const nested = (body as Record<string, unknown>).error;
  const { code, type, message } = (
    typeof nested === "object" && nested !== null ? nested : body
  ) as Record<string, unknown>;
  return {
    code: typeof code === "string" ? code : typeof type === "string" ? type : undefined,
    message: typeof message === "string" ? message : undefined,
  };
};

const shared = {
  baseUrl: (creds: Config) => creds.apiBaseUrl,
  errorEnvelope,
  unknownError: (info: RestErrorInfo) => new UnknownOpenAIError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new OpenAIParseError({ body, cause }),
};

const headersOf = (creds: Config): Record<string, string> => ({
  Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
  ...(creds.organization === undefined ? {} : { "OpenAI-Organization": creds.organization }),
  ...(creds.project === undefined ? {} : { "OpenAI-Project": creds.project }),
});

const withBeta = (beta: string) =>
  restProtocol({
    ...shared,
    credentials: Effect.flatten(Credentials),
    headers: (creds) => ({ ...headersOf(creds), "OpenAI-Beta": beta }),
  });

export const OpenAIProtocol = /*@__PURE__*/ restProtocol({
  ...shared,
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  headers: headersOf,
});

export const OpenAIAdminProtocol = /*@__PURE__*/ restProtocol({
  ...shared,
  credentials: /*@__PURE__*/ Effect.flatten(AdminCredentials),
  headers: headersOf,
});

export const OpenAIAgentsProtocol = /*@__PURE__*/ withBeta("agents=v1");

export const OpenAIChatKitProtocol = /*@__PURE__*/ withBeta("chatkit_beta=v1");

export const OpenAIVectorStoresProtocol = /*@__PURE__*/ withBeta("assistants=v2");
