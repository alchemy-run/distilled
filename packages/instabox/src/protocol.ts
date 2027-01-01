/**
 * The shared REST protocol for Instabox: `Authorization: Bearer <token>`, and
 * failures as `{ error: { code, message } }`, or `{ error, error_description }`
 * on the OAuth routes.
 */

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
import * as Predicate from "effect/Predicate";
import * as Redacted from "effect/Redacted";
import { ApiBaseUrl, Credentials, type Config } from "./credentials.ts";
import { InstaboxParseError, UnknownInstaboxError, type InstaboxServiceError } from "./errors.ts";

/** What every operation fails with besides its own errors. */
export type InstaboxOpError =
  | InstaboxServiceError
  | ErrorOf<typeof InstaboxProtocol | typeof InstaboxPublicProtocol>;
export type InstaboxOpContext = Credentials | HttpClient.HttpClient;
/** Context of the operations that send no credentials. */
export type InstaboxPublicOpContext = HttpClient.HttpClient;

const str = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);

const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (!Predicate.isObject(body)) return undefined;
  const { error } = body;
  return Predicate.isObject(error)
    ? { code: str(error.code), message: str(error.message) }
    : { code: str(error), message: str(body.error_description) ?? str(error) };
};

const failures = {
  errorEnvelope,
  errorFieldsAt: "/error",
  unknownError: (info: RestErrorInfo) => new UnknownInstaboxError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new InstaboxParseError({ body, cause }),
};

export const authHeaders = (config: Config) => ({
  Authorization: `Bearer ${Redacted.value(config.token)}`,
});

export const InstaboxProtocol = /*@__PURE__*/ restProtocol({
  ...failures,
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (config) => config.apiBaseUrl,
  headers: authHeaders,
});

/** For the operations the spec marks as taking no credentials. */
export const InstaboxPublicProtocol = /*@__PURE__*/ restProtocol({
  ...failures,
  credentials: /*@__PURE__*/ Effect.flatten(ApiBaseUrl),
  baseUrl: (baseUrl) => baseUrl,
  headers: () => ({}),
});
