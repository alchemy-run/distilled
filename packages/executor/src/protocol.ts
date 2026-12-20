import type { ErrorOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  type RestErrorEnvelope,
  type RestErrorInfo,
  type RestParseErrorInfo,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import {
  Credentials,
  type Instance,
  PublicInstance,
  WIRE_REVISION,
  WIRE_REVISION_HEADER,
} from "./credentials.ts";
import { ExecutorParseError, UnknownExecutorError, type ExecutorServiceError } from "./errors.ts";

export type ExecutorOpError =
  | ExecutorServiceError
  | ErrorOf<typeof ExecutorProtocol | typeof ExecutorPublicProtocol>;

export type ExecutorOpContext = Credentials | HttpClient.HttpClient;

export type ExecutorPublicOpContext = HttpClient.HttpClient;

const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined =>
  typeof body === "object" && body !== null
    ? {
        code: "_tag" in body && typeof body._tag === "string" ? body._tag : undefined,
        message: "message" in body && typeof body.message === "string" ? body.message : undefined,
      }
    : undefined;

const configuredHeaders = (instance: Instance) =>
  Object.fromEntries(
    Object.entries(instance.headers).map(([name, value]) => [name, Redacted.value(value)]),
  );

const failures = {
  errorEnvelope,
  unknownError: (info: RestErrorInfo) => new UnknownExecutorError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new ExecutorParseError({ body, cause }),
};

export const ExecutorProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({
    ...configuredHeaders(creds),
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
    [WIRE_REVISION_HEADER]: WIRE_REVISION,
  }),
  ...failures,
});

export const ExecutorPublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(PublicInstance),
  baseUrl: (instance) => instance.apiBaseUrl,
  headers: (instance) => ({
    ...configuredHeaders(instance),
    [WIRE_REVISION_HEADER]: WIRE_REVISION,
  }),
  ...failures,
});
