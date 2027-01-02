/**
 * What the generated operations of boxd's two-way calls share -- hand-written:
 * a service for each connection, and how to open one.
 */

import type * as Duplex from "@distilled.cloud/core/duplex";
import * as DuplexGrpc from "@distilled.cloud/core/duplex-grpc";
import * as Context from "effect/Context";
import * as Layer from "effect/Layer";
import { BoxdParseError, BoxdServiceErrors } from "./errors.ts";
import { BoxdConnectionProtocol, type BoxdOpContext, type BoxdOpError } from "./protocol.ts";

export type { BoxdOpError, BoxdParseError };

type Connection = Duplex.Connection<BoxdOpError>;

const parseError = ({ body, cause }: { readonly body: unknown; readonly cause: unknown }) =>
  new BoxdParseError({ body, cause });

/** One call of `rpc`, which closes with the layer's scope. */
export const connection = <Id>(
  service: Context.Key<Id, Connection>,
  rpc: string,
  events?: ReadonlyArray<Duplex.Event>,
): Layer.Layer<Id, BoxdOpError, BoxdOpContext> =>
  Layer.effect(
    service,
    DuplexGrpc.open<BoxdOpError, BoxdOpContext>({
      protocol: BoxdConnectionProtocol,
      method: `/boxd.api.v1.BoxdApi/${rpc}`,
      serviceErrors: BoxdServiceErrors,
      events,
      parseError,
    }),
  );

/** An open `Exec` call; `Exec.connect` opens it. */
export class ExecConnection
  extends /*@__PURE__*/ Context.Service<ExecConnection, Connection>()(
    "@distilled.cloud/boxd/ExecConnection",
  ) {}
export const ExecProtocol = /*@__PURE__*/ DuplexGrpc.protocol<ExecConnection, BoxdOpError>(
  ExecConnection,
  parseError,
);

/** An open `DesktopTunnel` call; `DesktopTunnel.connect` opens it. */
export class DesktopTunnelConnection
  extends /*@__PURE__*/ Context.Service<DesktopTunnelConnection, Connection>()(
    "@distilled.cloud/boxd/DesktopTunnelConnection",
  ) {}
export const DesktopTunnelProtocol = /*@__PURE__*/ DuplexGrpc.protocol<
  DesktopTunnelConnection,
  BoxdOpError
>(DesktopTunnelConnection, parseError);

/** An open `UploadFileStream` call; `UploadFileStream.connect` opens it. */
export class UploadFileStreamConnection
  extends /*@__PURE__*/ Context.Service<UploadFileStreamConnection, Connection>()(
    "@distilled.cloud/boxd/UploadFileStreamConnection",
  ) {}
export const UploadFileStreamProtocol = /*@__PURE__*/ DuplexGrpc.protocol<
  UploadFileStreamConnection,
  BoxdOpError
>(UploadFileStreamConnection, parseError);

/** An open `FsWrite` call; `FsWrite.connect` opens it. */
export class FsWriteConnection
  extends /*@__PURE__*/ Context.Service<FsWriteConnection, Connection>()(
    "@distilled.cloud/boxd/FsWriteConnection",
  ) {}
export const FsWriteProtocol = /*@__PURE__*/ DuplexGrpc.protocol<FsWriteConnection, BoxdOpError>(
  FsWriteConnection,
  parseError,
);
