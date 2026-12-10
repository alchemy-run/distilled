/**
 * YandexCloudProtocol -- hand-written.
 *
 * Yandex Cloud serves every RPC that has a `google.api.http` rule as JSON REST
 * (gRPC-JSON transcoding), each service on its own host:
 *
 *   request:  `https://<server>` + the rule's path, where `server` is the
 *             operation's host (`T.Http({ server: "compute.api.cloud.yandex.net" })`,
 *             from the official endpoint list), and
 *             `Authorization: Bearer <IAM token>` from the credentials
 *
 *   response: 2xx JSON is the message in proto3 JSON (64-bit integers as
 *             strings); a failure is `{ code, message, details }` with the
 *             gRPC code, mapped to the operation's error classes by HTTP
 *             status, then core's status classes, then
 *             {@link UnknownYandexCloudError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import { SdkError } from "@distilled.cloud/core/sdk-error";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import {
  UnknownYandexCloudError,
  YandexCloudParseError,
  type YandexCloudServiceError,
} from "./errors.ts";

/**
 * What every generated Yandex Cloud operation fails with besides its own
 * errors: the errors declared on the service, and the errors declared on the
 * protocol (its type carries them).
 */
export type YandexCloudOpError = YandexCloudServiceError | ErrorOf<typeof YandexCloudProtocol>;

/** Context (requirements) shared by every generated Yandex Cloud operation. */
export type YandexCloudOpContext = Credentials | HttpClient.HttpClient;

export const YandexCloudProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (_creds, target) =>
    target.server !== undefined
      ? `https://${target.server}`
      : Effect.fail(
          new SdkError({
            message: `Yandex Cloud operation ${target.method} ${target.uri} has no host`,
          }),
        ),
  headers: (creds) => ({ Authorization: `Bearer ${Redacted.value(creds.iamToken)}` }),
  unknownError: (info) => new UnknownYandexCloudError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new YandexCloudParseError({ body, cause }),
});
