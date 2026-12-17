import * as JsonRpc from "@distilled.cloud/core/jsonrpc";
import type { ErrorOf } from "@distilled.cloud/core/protocol";
import * as Context from "effect/Context";
import {
  AcpParseError,
  UnknownAcpError,
  type AcpV1ServiceError,
  type AcpV1UnstableServiceError,
  type AcpV2ServiceError,
  type AcpV2UnstableServiceError,
} from "./errors.ts";

/** The connection every ACP operation runs on. */
export class AcpConnection
  extends /*@__PURE__*/ Context.Service<AcpConnection, JsonRpc.Connection>()(
    "@distilled.cloud/acp/AcpConnection",
  ) {}

const requestIdOf = (params: unknown): JsonRpc.RequestId | undefined => {
  if (typeof params !== "object" || params === null || !("requestId" in params)) return undefined;
  const id = params.requestId;
  return typeof id === "string" || typeof id === "number" ? id : undefined;
};

/** `$/cancel_request`: the receiver answers the cancelled request with -32800. */
export const cancellation: JsonRpc.Cancellation = {
  method: "$/cancel_request",
  params: (requestId) => ({ requestId }),
  requestId: requestIdOf,
  error: { code: -32800, message: "Request cancelled" },
};

export const AcpProtocol = /*@__PURE__*/ JsonRpc.jsonRpcProtocol({
  connection: AcpConnection,
  cancellation,
  unknownError: (info) => new UnknownAcpError(info),
  parseError: (info) => new AcpParseError(info),
});

export type AcpProtocolError = ErrorOf<typeof AcpProtocol>;
export type AcpNotificationError = ErrorOf<typeof AcpProtocol.notification>;

export type AcpV1OpError = AcpV1ServiceError | AcpProtocolError;
export type AcpV2OpError = AcpV2ServiceError | AcpProtocolError;
export type AcpV1UnstableOpError = AcpV1UnstableServiceError | AcpProtocolError;
export type AcpV2UnstableOpError = AcpV2UnstableServiceError | AcpProtocolError;

/**
 * What a v1 request handler may fail with: any wire error, or whatever a v1
 * call it makes can fail with. An error without a wire code is answered -32603.
 */
export type AcpV1HandlerError = AcpV1OpError | AcpNotificationError | JsonRpc.ErrorResponse;
export type AcpV2HandlerError = AcpV2OpError | AcpNotificationError | JsonRpc.ErrorResponse;
export type AcpV1UnstableHandlerError =
  | AcpV1UnstableOpError
  | AcpNotificationError
  | JsonRpc.ErrorResponse;
export type AcpV2UnstableHandlerError =
  | AcpV2UnstableOpError
  | AcpNotificationError
  | JsonRpc.ErrorResponse;
