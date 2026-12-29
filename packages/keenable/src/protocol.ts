/**
 * Keenable protocols -- the shared REST protocol, with and without a key.
 *
 *   * {@link KeenableProtocol}: `X-API-Key: <apiKey>`.
 *   * {@link KeenablePublicProtocol}: no key, for the keyless `/public` routes
 *     and the pay-per-request `/x402` ones.
 *
 * A 2xx JSON body is the payload. A failure's `message` and `code` are at the
 * top level of its body.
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
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { Credentials, DEFAULT_API_BASE_URL } from "./credentials.ts";
import { KeenableParseError, UnknownKeenableError, type KeenableServiceError } from "./errors.ts";

/** What every generated Keenable operation fails with besides its own errors. */
export type KeenableOpError =
  | KeenableServiceError
  | ErrorOf<typeof KeenableProtocol | typeof KeenablePublicProtocol>;

/** Context (requirements) of every operation that sends the API key. */
export type KeenableOpContext = Credentials | HttpClient.HttpClient;

/** Context of the keyless and pay-per-request operations. */
export type KeenablePublicOpContext = HttpClient.HttpClient;

const failures = {
  unknownError: (info: RestErrorInfo) => new UnknownKeenableError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new KeenableParseError({ body, cause }),
};

export const KeenableProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({ "X-API-Key": Redacted.value(creds.apiKey) }),
  ...failures,
});

/** The credentials' API origin when a layer provides them, else the default. */
const publicBaseUrl = /*@__PURE__*/ Effect.flatMap(
  /*@__PURE__*/ Effect.serviceOption(Credentials),
  (creds) =>
    Option.isSome(creds)
      ? Effect.map(creds.value, (config) => config.apiBaseUrl)
      : Effect.succeed(DEFAULT_API_BASE_URL),
);

export const KeenablePublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: publicBaseUrl,
  baseUrl: (apiBaseUrl) => apiBaseUrl,
  headers: () => ({}),
  ...failures,
});
