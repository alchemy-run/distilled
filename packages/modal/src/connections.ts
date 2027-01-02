/**
 * What the generated operations of Modal's two-way calls share --
 * hand-written: a service for each connection, and how to open one.
 */

import type * as Duplex from "@distilled.cloud/core/duplex";
import * as DuplexGrpc from "@distilled.cloud/core/duplex-grpc";
import * as Context from "effect/Context";
import type * as Effect from "effect/Effect";
import type * as Scope from "effect/Scope";
import { ModalParseError, ModalServiceErrors } from "./errors.ts";
import { type ModalOpContext, type ModalOpError, ModalProtocol } from "./protocol.ts";

export type { ModalOpError, ModalParseError };

type Connection = Duplex.Connection<ModalOpError>;

const parseError = ({ body, cause }: { readonly body: unknown; readonly cause: unknown }) =>
  new ModalParseError({ body, cause });

/** Opens one call of `method` in the ambient scope. */
export const open = (
  method: string,
  events?: ReadonlyArray<Duplex.Event>,
): Effect.Effect<Connection, ModalOpError, ModalOpContext | Scope.Scope> =>
  DuplexGrpc.open<ModalOpError, ModalOpContext>({
    protocol: ModalProtocol,
    method,
    serviceErrors: ModalServiceErrors,
    events,
    parseError,
  });

/** An open `TaskExecStdinWriteStream` call; `TaskExecStdinWriteStream.connect` opens it. */
export class TaskExecStdinWriteStreamConnection
  extends /*@__PURE__*/ Context.Service<TaskExecStdinWriteStreamConnection, Connection>()(
    "@distilled.cloud/modal/TaskExecStdinWriteStreamConnection",
  ) {}
export const TaskExecStdinWriteStreamProtocol = /*@__PURE__*/ DuplexGrpc.protocol<
  TaskExecStdinWriteStreamConnection,
  ModalOpError
>(TaskExecStdinWriteStreamConnection, parseError);
