/**
 * The shared REST protocol for Cubicle: `Authorization: Bearer <token>`, and
 * failures as `{ error: { code, message, reason?, errno?, retryAfterSeconds? } }`.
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
import { ApiBaseUrl, Credentials } from "./credentials.ts";
import { CubicleParseError, UnknownCubicleError, type CubicleServiceError } from "./errors.ts";

/** What every operation fails with besides its own errors. */
export type CubicleOpError =
  | CubicleServiceError
  | ErrorOf<typeof CubicleProtocol | typeof CubiclePublicProtocol>;
export type CubicleOpContext = Credentials | HttpClient.HttpClient;
/** Context of the operations that send no credentials. */
export type CubiclePublicOpContext = HttpClient.HttpClient;

const str = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);

const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  const error = Predicate.isObject(body) ? body.error : undefined;
  return Predicate.isObject(error)
    ? { code: str(error.code), message: str(error.message) }
    : undefined;
};

const failures = {
  errorEnvelope,
  errorFieldsAt: "/error",
  unknownError: (info: RestErrorInfo) => new UnknownCubicleError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new CubicleParseError({ body, cause }),
};

export const CubicleProtocol = /*@__PURE__*/ restProtocol({
  ...failures,
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (config) => config.apiBaseUrl,
  headers: (config) => ({ Authorization: `Bearer ${Redacted.value(config.token)}` }),
});

/** For the operations the spec marks as taking no credentials. */
export const CubiclePublicProtocol = /*@__PURE__*/ restProtocol({
  ...failures,
  credentials: /*@__PURE__*/ Effect.flatten(ApiBaseUrl),
  baseUrl: (baseUrl) => baseUrl,
  headers: () => ({}),
});
