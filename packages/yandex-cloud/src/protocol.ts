/**
 * YandexCloudProtocol -- hand-written.
 *
 * Yandex Cloud serves every RPC that has a `google.api.http` rule as JSON REST
 * (gRPC-JSON transcoding), each service on its own host:
 *
 *   request:  `https://<server>` + the rule's path, where `server` is the
 *             operation's host (`T.Http({ server: "compute.api.cloud.yandex.net" })`,
 *             from the official endpoint list), and
 *             `Authorization: Bearer <IAM token>` from the credentials.
 *             `createIamToken` mints that token, so it goes through
 *             {@link YandexCloudPublicProtocol}, which sends no credentials
 *
 *   response: 2xx JSON is the message in proto3 JSON (64-bit integers as
 *             strings); a failure is `{ code, message, details }` with the
 *             gRPC code, mapped to the operation's error classes by HTTP
 *             status, then core's status classes, then
 *             {@link UnknownYandexCloudError}.
 *
 * An RPC with no REST route (YDB's access bindings and the other gRPC-only
 * RPCs) is generated at its gRPC method path
 * (`POST /yandex.cloud.ydb.v1.DatabaseService/ListAccessBindings`) and sent by
 * `YandexCloudGrpcProtocol` (`./protocol-grpc.ts`) as binary gRPC to the same
 * host. It lives in its own module so only the modules with such an operation
 * bundle the protobuf codec and the descriptor table.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  type RestErrorInfo,
  type RestParseErrorInfo,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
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
import type { YandexCloudGrpcProtocol } from "./protocol-grpc.ts";

/**
 * What every generated Yandex Cloud operation fails with besides its own
 * errors: the errors declared on the service, and the errors declared on the
 * protocol (its type carries them).
 */
export type YandexCloudOpError =
  | YandexCloudServiceError
  | ErrorOf<
      typeof YandexCloudProtocol | typeof YandexCloudPublicProtocol | typeof YandexCloudGrpcProtocol
    >;

/** Context (requirements) shared by every generated Yandex Cloud operation. */
export type YandexCloudOpContext = Credentials | HttpClient.HttpClient;

/** Context of `createIamToken`, which sends no credentials. */
export type YandexCloudPublicOpContext = HttpClient.HttpClient;

/** `https://<server>` of the operation, shared with `./protocol-grpc.ts`. */
export const operationHost = (target: {
  readonly uri: string;
  readonly method: string;
  readonly server?: string | undefined;
}) =>
  target.server !== undefined
    ? `https://${target.server}`
    : Effect.fail(
        new SdkError({
          message: `Yandex Cloud operation ${target.method} ${target.uri} has no host`,
        }),
      );

/** The unknown and parse errors, shared with `./protocol-grpc.ts`. */
export const failures = {
  unknownError: (info: RestErrorInfo) => new UnknownYandexCloudError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new YandexCloudParseError({ body, cause }),
};

export const YandexCloudProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (_creds, target) => operationHost(target),
  headers: (creds) => ({ Authorization: `Bearer ${Redacted.value(creds.iamToken)}` }),
  ...failures,
});

export const YandexCloudPublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: Effect.void,
  baseUrl: (_none, target) => operationHost(target),
  headers: () => ({}),
  ...failures,
});
