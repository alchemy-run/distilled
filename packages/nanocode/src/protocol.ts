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
import { Credentials } from "./credentials.ts";
import { NanocodeParseError, UnknownNanocodeError, type NanocodeServiceError } from "./errors.ts";

export type NanocodeOpError = NanocodeServiceError | ErrorOf<typeof NanocodeProtocol>;

export type NanocodeOpContext = Credentials | HttpClient.HttpClient;

export const NanocodeProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds): Record<string, string> =>
    creds.token === undefined ? {} : { Authorization: `Bearer ${Redacted.value(creds.token)}` },
  unknownError: (info: RestErrorInfo) => new UnknownNanocodeError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new NanocodeParseError({ body, cause }),
});
