/**
 * A terminal in a sandbox -- hand-written.
 *
 * {@link create} and {@link connect} open the session's WebSocket, as layers;
 * {@link output}, {@link write}, {@link resize}, {@link kill}, {@link exit}
 * and {@link sessionId} are operations on it. The session keeps running when
 * the connection closes, until it exits or is killed. Like every toolbox
 * call, it needs `sandboxId` (or a resolved `toolboxBaseUrl`) on
 * `Credentials`, and a `Socket.WebSocketConstructor`.
 *
 * @example
 * ```ts
 * import * as Pty from "@distilled.cloud/daytona/Pty";
 *
 * const program = Effect.gen(function* () {
 *   yield* Pty.write({ data: "make test; exit\n" });
 *   return yield* Pty.exit();
 * }).pipe(Effect.provide(Pty.create({ id: "build" })));
 * ```
 */

import { toBase64Url } from "@distilled.cloud/core/base64";
import { encodeLabel, type InvalidInput } from "@distilled.cloud/core/protocol-http";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import type * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import type * as HttpClientError from "effect/http/HttpClientError";
import * as Layer from "effect/Layer";
import * as Queue from "effect/Queue";
import * as Stream from "effect/Stream";
import type { Credentials } from "./credentials.ts";
import { deletePtySession, resizePtySession } from "./services/process.ts";
import {
  bytesOf,
  closeOf,
  isNormalClose,
  open,
  parseJsonObject,
  socketFailure,
  ToolboxSocketError,
  type ToolboxSocketContext,
  type ToolboxSocketOpenError,
} from "./toolbox-socket.ts";

/** The daemon refused a terminal connection, e.g. an unknown session. */
export class PtyConnectionRefused
  extends /*@__PURE__*/ Schema.TaggedError<PtyConnectionRefused>()("PtyConnectionRefused", {
    message: Schema.String,
  }) {}

/** How a terminal session ended. */
export interface PtyExit {
  readonly exitCode: number;
  /** Why it exited, when not cleanly (e.g. `non-zero exit`). */
  readonly reason?: string;
}

/** An open connection to a terminal session; {@link create} or {@link connect} opens it. */
export class PtyConnection
  extends /*@__PURE__*/ Context.Service<
    PtyConnection,
    {
      readonly sessionId: string;
      readonly output: Stream.Stream<Uint8Array, ToolboxSocketError>;
      readonly write: (data: string | Uint8Array) => Effect.Effect<void, ToolboxSocketError>;
      readonly resize: (
        cols: number,
        rows: number,
      ) => Effect.Effect<void, ToolboxSocketOpenError | HttpClientError.HttpClientError>;
      readonly kill: Effect.Effect<void, ToolboxSocketOpenError | HttpClientError.HttpClientError>;
      readonly exit: Effect.Effect<PtyExit, ToolboxSocketError>;
    }
  >()("DaytonaPtyConnection") {}

/** Input for {@link create}. */
export interface CreatePtyRequest {
  /** Session ID. */
  readonly id: string;
  /** Columns. @default 80 */
  readonly cols?: number;
  /** Rows. @default 24 */
  readonly rows?: number;
  /** Working directory. */
  readonly cwd?: string;
  /** Environment variables for the shell. */
  readonly envs?: Record<string, string>;
}

/** Why a terminal connection did not open. */
export type PtyError = ToolboxSocketOpenError | PtyConnectionRefused;

/** Why {@link resize} or {@link kill} failed. */
export type PtyControlError = ToolboxSocketOpenError | HttpClientError.HttpClientError;

const PTY_EXIT_CONTROL = "X-Daytona-Pty-Exit-Control";

interface PtyControl {
  readonly type?: string;
  readonly status?: string;
  readonly exitCode?: number;
  readonly exitReason?: string;
  readonly error?: string;
}

const controlOf = (frame: string): PtyControl | undefined => {
  const value = parseJsonObject(frame) as PtyControl | undefined;
  return value?.type === "control" ? value : undefined;
};

const attach = Effect.fn(function* (
  sessionId: string,
  path: string,
  options: { query?: Record<string, string | undefined>; protocols?: string[] },
) {
  const services = yield* Effect.context<Credentials | HttpClient.HttpClient>();
  const connection = yield* open(path, {
    query: options.query,
    protocols: [...(options.protocols ?? []), PTY_EXIT_CONTROL],
  });
  const output = yield* Queue.unbounded<Uint8Array, ToolboxSocketError | Cause.Done>();
  const connected = yield* Deferred.make<void, PtyConnectionRefused | ToolboxSocketError>();
  const exited = yield* Deferred.make<PtyExit, ToolboxSocketError>();

  const finish = (exit: PtyExit) =>
    Effect.andThen(Deferred.succeed(exited, exit), Queue.end(output));

  yield* Effect.gen(function* () {
    while (true) {
      const pulled = yield* Effect.result(connection.pull);
      if (pulled._tag === "Failure") {
        const close = closeOf(pulled.failure);
        // The close reason carries the exit when no control frame did.
        const reason = close?.closeReason
          ? (parseJsonObject(close.closeReason) as PtyControl | undefined)
          : undefined;
        if (reason?.exitCode !== undefined) {
          return yield* finish({ exitCode: reason.exitCode, reason: reason.exitReason });
        }
        if (close && isNormalClose(close.code)) return yield* finish({ exitCode: 0 });
        const failure = socketFailure(pulled.failure);
        yield* Deferred.fail(
          connected,
          reason?.error ? new PtyConnectionRefused({ message: reason.error }) : failure,
        );
        yield* Deferred.fail(exited, failure);
        return yield* Queue.fail(output, failure);
      }
      for (const frame of pulled.success) {
        const control = typeof frame === "string" ? controlOf(frame) : undefined;
        if (control?.status === "connected") {
          yield* Deferred.succeed(connected, undefined);
        } else if (control?.status === "exited") {
          yield* Deferred.succeed(connected, undefined);
          return yield* finish({ exitCode: control.exitCode ?? 0, reason: control.exitReason });
        } else if (control?.status === "error") {
          const message = control.error ?? "PTY connection error";
          yield* Deferred.fail(connected, new PtyConnectionRefused({ message }));
          const failure = new ToolboxSocketError({ message });
          yield* Deferred.fail(exited, failure);
          return yield* Queue.fail(output, failure);
        } else {
          yield* Queue.offer(output, bytesOf(frame));
        }
      }
    }
  }).pipe(Effect.forkScoped);

  yield* Deferred.await(connected).pipe(
    Effect.timeoutOrElse({
      duration: "15 seconds",
      orElse: () =>
        Effect.fail(new ToolboxSocketError({ message: "Timed out waiting for the terminal" })),
    }),
  );

  const http = <A, E>(effect: Effect.Effect<A, E, Credentials | HttpClient.HttpClient>) =>
    Effect.provideContext(effect, services);

  return {
    sessionId,
    output: Stream.fromQueue(output),
    write: (data: string | Uint8Array) =>
      connection.write(typeof data === "string" ? new TextEncoder().encode(data) : data),
    resize: (cols: number, rows: number) =>
      http(resizePtySession({ sessionId, cols, rows })).pipe(Effect.asVoid),
    kill: http(deletePtySession({ sessionId })).pipe(Effect.asVoid),
    exit: Deferred.await(exited),
  };
});

/** Create a terminal session and connect to it in one round trip. */
export const create = (
  request: CreatePtyRequest,
): Layer.Layer<PtyConnection, PtyError, ToolboxSocketContext> =>
  Layer.effect(
    PtyConnection,
    attach(request.id, "/process/pty/create-connect", {
      query: {
        id: request.id,
        cols: String(request.cols ?? 80),
        rows: String(request.rows ?? 24),
        cwd: request.cwd,
      },
      // Environment variables travel as a subprotocol token, as Daytona's SDKs send them.
      protocols:
        request.envs && Object.keys(request.envs).length > 0
          ? // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- `envs` is the caller's `Record<string, string>` by its type (`CreatePtyRequest`), which always serializes
            [`X-Daytona-Pty-Envs~${toBase64Url(JSON.stringify(request.envs))}`]
          : [],
    }),
  );

/** Connect to an existing terminal session. */
export const connect = (request: {
  readonly sessionId: string;
}): Layer.Layer<PtyConnection, PtyError | InvalidInput, ToolboxSocketContext> =>
  Layer.effect(
    PtyConnection,
    Effect.flatMap(encodeLabel("sessionId", request.sessionId), (sessionId) =>
      attach(request.sessionId, `/process/pty/${sessionId}/connect`, {}),
    ),
  );

/** The id of the connected session. */
export const sessionId = (): Effect.Effect<string, never, PtyConnection> =>
  PtyConnection.use((pty) => Effect.succeed(pty.sessionId));

/** Terminal output bytes, until the session exits or the connection closes. Consume it once. */
export const output = (): Stream.Stream<Uint8Array, ToolboxSocketError, PtyConnection> =>
  Stream.unwrap(PtyConnection.use((pty) => Effect.succeed(pty.output)));

/** Type into the terminal (keystrokes, commands with `\n`, control bytes). */
export const write = (input: {
  readonly data: string | Uint8Array;
}): Effect.Effect<void, ToolboxSocketError, PtyConnection> =>
  PtyConnection.use((pty) => pty.write(input.data));

/** Resize the terminal. */
export const resize = (input: {
  readonly cols: number;
  readonly rows: number;
}): Effect.Effect<void, PtyControlError, PtyConnection> =>
  PtyConnection.use((pty) => pty.resize(input.cols, input.rows));

/** Kill the session. */
export const kill = (): Effect.Effect<void, PtyControlError, PtyConnection> =>
  PtyConnection.use((pty) => pty.kill);

/** Wait for the session to exit. */
export const exit = (): Effect.Effect<PtyExit, ToolboxSocketError, PtyConnection> =>
  PtyConnection.use((pty) => pty.exit);
