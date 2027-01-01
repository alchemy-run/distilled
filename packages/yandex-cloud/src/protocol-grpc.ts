/**
 * YandexCloudGrpcProtocol -- hand-written.
 *
 * The RPCs Yandex Cloud serves only over gRPC (no `google.api.http` rule, or
 * one with a nested path variable) are generated at their gRPC method path
 * (`POST /yandex.cloud.ydb.v1.DatabaseService/ListAccessBindings`). This
 * protocol sends them as binary gRPC to the service's host, with the same IAM
 * token and errors as `YandexCloudProtocol`, encoding with
 * `./descriptors.ts`.
 *
 * gRPC needs HTTP/2, which `fetch` doesn't speak: provide a gRPC transport for
 * these operations, such as `@distilled.cloud/core/grpc-transport-node-http2`'s
 * `layer`.
 *
 * Only generated modules with a gRPC-routed operation import this module, so
 * REST-only modules don't bundle the protobuf codec or the descriptors.
 */

import { grpcProtocol } from "@distilled.cloud/core/protocol-grpc";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import { descriptors } from "./descriptors.ts";
import { failures, operationHost } from "./protocol.ts";

/** The gRPC-only operations: binary gRPC at their method path on the service's host. */
export const YandexCloudGrpcProtocol = /*@__PURE__*/ grpcProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (_creds, target) => operationHost(target),
  headers: (creds) => ({ Authorization: `Bearer ${Redacted.value(creds.iamToken)}` }),
  descriptors,
  ...failures,
});
