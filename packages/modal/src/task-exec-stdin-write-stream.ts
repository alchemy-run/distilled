/**
 * Streams stdin to a command that `taskExecStart` started in a sandbox, over
 * one call to the task's command router. {@link connect} opens the call, as a
 * layer -- hand-written. The operations on it are generated from
 * `task_command_router.proto`.
 *
 * @example
 * ```ts
 * import * as TaskExecStdinWriteStream from "@distilled.cloud/modal/TaskExecStdinWriteStream";
 *
 * const program = Effect.gen(function* () {
 *   yield* TaskExecStdinWriteStream.write({ start: { taskId, execId, offset: 0n } });
 *   yield* TaskExecStdinWriteStream.write({ data: "aGVsbG8=" }); // base64
 *   yield* TaskExecStdinWriteStream.write({ end: {} }); // closes the command's stdin
 *   yield* TaskExecStdinWriteStream.finish();
 * }).pipe(Effect.provide(TaskExecStdinWriteStream.connect(access)));
 * ```
 */

import * as Layer from "effect/Layer";
import { open, TaskExecStdinWriteStreamConnection } from "./connections.ts";
import { type RouterAccess, withTaskCommandRouter } from "./credentials.ts";
import type { ModalOpError } from "./protocol.ts";

export * from "./services/task_exec_stdin_write_stream.ts";

/**
 * One call to the command router at `access`, from
 * `sandboxGetCommandRouterAccess`. It opens with the layer, and closing the
 * layer's scope cancels it. It needs Node or Bun: the HTTP/2 transport for
 * Workers can't send while it receives.
 */
export const connect = (
  access: RouterAccess,
): Layer.Layer<TaskExecStdinWriteStreamConnection, ModalOpError> =>
  Layer.effect(
    TaskExecStdinWriteStreamConnection,
    open("/modal.task_command_router.TaskCommandRouter/TaskExecStdinWriteStream").pipe(
      withTaskCommandRouter(access),
    ),
  );
