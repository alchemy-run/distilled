/**
 * Archil sandbox processes. The messages are generated from
 * `manual-specs/process.messages.json` and the patches in `patches/process/`;
 * the connection is hand-written.
 *
 * `createSandboxConnection` mints a short-lived WebSocket URL; the process
 * protocol runs over that socket (the same protocol the official `disk` SDK
 * speaks):
 *
 *   - first text frame in   -- `{type:"start", command, cwd, env, terminal, timeout_seconds}`
 *                             or `{type:"attach", process_id, offset}`
 *   - text frames out        -- `{type:"started"|"attached", process_id}`,
 *                             `{type:"exit", status, exit_code, exit_reason, cursor}`,
 *                             `{type:"error", error, message}`
 *   - binary frames out      -- `[1 byte stream (1 stdout, 2 stderr)][8 byte BE offset][payload]`
 *   - binary frames in       -- stdin bytes; `{type:"close_stdin"}` closes stdin
 *   - control (new socket)   -- `{type:"kill"|"resize", process_id, cols?, rows?}`
 *                             answered by `{type:"killed"|"resized"}`
 *
 * Offsets are positions in the process's combined output, so a reconnect
 * with `attach` at an offset resumes without duplicating output. Processes
 * keep running when a socket closes.
 *
 * {@link run} and {@link attach} open a process's socket, as layers;
 * {@link output}, {@link exit}, {@link write}, {@link closeStdin} and
 * {@link id} are operations on the process provided to them.
 *
 * @example
 * ```ts
 * import * as Process from "@distilled.cloud/archil/Process";
 *
 * const program = Effect.gen(function* () {
 *   yield* Process.write({ data: "hello\n" });
 *   yield* Process.closeStdin();
 *   return yield* Process.exit();
 * }).pipe(Effect.provide(Process.run(sandbox.sid, "cat")));
 * ```
 */

import * as Duplex from "@distilled.cloud/core/duplex";
import { openWebSocket } from "@distilled.cloud/core/websocket";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import { ProcessConnection, ProcessError } from "./process-protocol.ts";
import { createSandboxConnection } from "./services/archil.ts";
import {
  attachProcess,
  closeProcessStdin,
  EVENTS,
  killProcess,
  processFrames,
  resizeProcess,
  startProcess,
  type ProcessExited,
  type ProcessFrame,
} from "./services/process.ts";

export { ProcessError };

export interface RunOptions {
  /** Working directory inside the sandbox. */
  readonly cwd?: string;
  /** Environment for the process. */
  readonly env?: Record<string, string>;
  /** Allocate a pseudo-terminal (optionally with its size). */
  readonly terminal?: boolean | { readonly cols?: number; readonly rows?: number };
  /** Kill the process after this many seconds. */
  readonly timeoutSeconds?: number;
}

/** A chunk of process output, at its offset in the combined output. */
export interface ProcessOutput {
  readonly stream: "stdout" | "stderr";
  readonly offset: number;
  readonly data: Uint8Array;
}

/** How a process ended. */
export interface ProcessExit {
  readonly status: string;
  readonly exitCode: number | undefined;
  readonly exitReason: string | undefined;
  /** Output offset at exit, for a later `attach`. */
  readonly cursor: number;
}

/** A finished process with its collected output. */
export interface ProcessResult extends ProcessExit {
  readonly stdout: string;
  readonly stderr: string;
}

/**
 * A process attached over one socket; {@link run} or {@link attach} opens it.
 * The socket closes with the layer's scope; the process keeps running and can
 * be re-attached by {@link id}.
 */
export class Process
  extends /*@__PURE__*/ Context.Service<
    Process,
    {
      readonly id: string;
      readonly output: Stream.Stream<ProcessOutput, ProcessError>;
      readonly exit: Effect.Effect<ProcessExit, ProcessError>;
      readonly write: (data: string | Uint8Array) => Effect.Effect<void, ProcessError>;
      readonly closeStdin: Effect.Effect<void, ProcessError>;
    }
  >()("ArchilProcess") {}

const STDIN_CHUNK_BYTES = 1024 * 1024;
const utf8 = new TextEncoder();

const connectionUrl = (sid: string) =>
  createSandboxConnection({ sid }).pipe(
    Effect.map(({ data: { url } }) => (typeof url === "string" ? url : Redacted.value(url))),
  );

const openSocket = (url: string) =>
  openWebSocket(url).pipe(
    Effect.mapError(() => new ProcessError({ message: "Process connection failed" })),
    Effect.provide(Socket.layerWebSocketConstructorGlobal),
  );

/**
 * The runtime numbers no message: a reply answers the one request that waits.
 * `cursor` is where the output already delivered ends.
 */
const wire = (cursor: number): Duplex.Wire<ProcessError> => {
  let waiting: Duplex.MessageId | undefined;
  const frame = (payload: ProcessFrame): Incoming => [
    { _tag: "Notification", method: "frame", payload },
  ];
  const answer = (reply: Extract<Incoming[number], { _tag: "Reply" }>["reply"]): Incoming => {
    if (waiting === undefined) return [];
    const id = waiting;
    waiting = undefined;
    return [{ _tag: "Reply", id, reply }];
  };
  const onOutput = (bytes: Uint8Array): Effect.Effect<Incoming, ProcessError> => {
    if (bytes.byteLength < 9 || (bytes[0] !== 1 && bytes[0] !== 2)) {
      return Effect.fail(new ProcessError({ message: "Invalid process output frame" }));
    }
    const offset = Number(new DataView(bytes.buffer, bytes.byteOffset).getBigUint64(1));
    const data = bytes.subarray(9);
    const end = offset + data.byteLength;
    if (end <= cursor) return Effect.succeed([]);
    const skip = Math.max(0, cursor - offset);
    cursor = end;
    return Effect.succeed(
      frame({
        type: "output",
        stream: bytes[0] === 1 ? "stdout" : "stderr",
        offset: offset + skip,
        data: data.subarray(skip),
      }),
    );
  };
  const onMessage = (text: string): Effect.Effect<Incoming, ProcessError> => {
    const invalid = () =>
      new ProcessError({ message: `Invalid process event frame: ${text.slice(0, 200)}` });
    return Effect.try({ try: () => JSON.parse(text) as any, catch: invalid }).pipe(
      Effect.flatMap((message) => {
        switch (typeof message?.type === "string" ? message.type : undefined) {
          case undefined:
            return Effect.fail(invalid());
          case "started":
          case "attached":
          case "killed":
          case "resized":
            return Effect.succeed(answer({ _tag: "Success", value: message }));
          case "exit":
            return Effect.succeed(
              frame({ ...message, cursor: Math.max(cursor, message.cursor) } as ProcessExited),
            );
          case "error":
            return waiting === undefined
              ? Effect.fail(new ProcessError({ message: message.message, error: message.error }))
              : Effect.succeed(answer({ _tag: "Failure", error: message }));
          default:
            return Effect.succeed([]);
        }
      }),
    );
  };
  return {
    encode: (message) => {
      if (message._tag === "Request") waiting = message.id;
      return Effect.try({
        try: () =>
          JSON.stringify(
            message._tag === "Answer"
              ? {}
              : { type: message.method, ...(message.payload as object | null) },
          ),
        catch: () => new ProcessError({ message: "Process message can't be sent" }),
      });
    },
    decode: (data) => (typeof data === "string" ? onMessage(data) : onOutput(data)),
  };
};

type Incoming = ReadonlyArray<Duplex.IncomingMessage<ProcessError>>;

/** A new socket to the sandbox's processes. `closed` says what a close interrupts. */
const open = Effect.fn(function* (sid: string, offset: number, closed: () => string) {
  const socket = yield* openSocket(yield* connectionUrl(sid));
  const connection = yield* Duplex.open<ProcessError>({
    events: EVENTS(),
    wire: wire(offset),
    transport: {
      pull: Effect.mapError(socket.pull, () => new ProcessError({ message: closed() })),
      write: (frame) =>
        Effect.mapError(
          socket.write(frame),
          () => new ProcessError({ message: "Process is disconnected" }),
        ),
      close: Effect.ignore(socket.close, { log: "Debug" }),
    },
    // The socket's reader is this buffer's only bound: output waits here until it is read.
    eventBuffer: Number.MAX_SAFE_INTEGER,
    onInvalid: ({ type, cause }) =>
      new ProcessError({ message: `Invalid process ${type} message: ${String(cause)}` }),
    onClosed: () => new ProcessError({ message: "Process is disconnected" }),
    onOverflow: () => new ProcessError({ message: "Process output is not being read" }),
  });
  return { connection, socket };
});

const connect = Effect.fn(function* <E, R>(
  sid: string,
  offset: number,
  first: Effect.Effect<{ readonly process_id: string }, E, R | ProcessConnection>,
) {
  let awaiting: "ready" | "exit" = "ready";
  const { connection, socket } = yield* open(
    sid,
    offset,
    () => `Process connection closed before ${awaiting}`,
  );
  const { process_id: id } = yield* Effect.provideService(first, ProcessConnection, connection);
  awaiting = "exit";
  let exited: ProcessExit | undefined;
  const output = Stream.provideService(processFrames(), ProcessConnection, connection).pipe(
    Stream.takeUntil((frame) => frame.type === "exit"),
    Stream.filterMap((frame) => {
      if (frame.type === "output") {
        return Result.succeed<ProcessOutput>({
          stream: frame.stream as ProcessOutput["stream"],
          offset: frame.offset,
          data: frame.data,
        });
      }
      exited = {
        status: frame.status,
        exitCode: frame.exit_code ?? undefined,
        exitReason: frame.exit_reason ?? undefined,
        cursor: frame.cursor,
      };
      return Result.failVoid;
    }),
  );
  return {
    id,
    output,
    exit: Effect.suspend(() => (exited === undefined ? Stream.runDrain(output) : Effect.void)).pipe(
      Effect.flatMap(() =>
        exited
          ? Effect.succeed(exited)
          : Effect.fail(new ProcessError({ message: "Process connection closed before exit" })),
      ),
    ),
    write: Effect.fn(function* (data: string | Uint8Array) {
      const bytes = typeof data === "string" ? utf8.encode(data) : data;
      for (let offset = 0; offset < bytes.byteLength; offset += STDIN_CHUNK_BYTES) {
        yield* Effect.mapError(
          socket.write(bytes.subarray(offset, offset + STDIN_CHUNK_BYTES)),
          () => new ProcessError({ message: "Process is disconnected" }),
        );
      }
    }),
    closeStdin: Effect.provideService(closeProcessStdin(), ProcessConnection, connection),
  };
});

const start = (sid: string, command: string, options: RunOptions = {}) =>
  connect(
    sid,
    0,
    startProcess({
      command,
      cwd: options.cwd,
      env: options.env ?? {},
      terminal:
        typeof options.terminal === "object"
          ? { cols: options.terminal.cols ?? 80, rows: options.terminal.rows ?? 24 }
          : options.terminal,
      timeout_seconds: options.timeoutSeconds,
    }),
  );

/**
 * Start a command in a running sandbox and attach to it. The command starts
 * each time the layer is built. The socket closes with the layer's scope; the
 * process keeps running.
 */
export const run = (sid: string, command: string, options: RunOptions = {}) =>
  Layer.effect(Process, start(sid, command, options));

/** Re-attach to a running process, resuming its output at `offset`. */
export const attach = (sid: string, processId: string, offset = 0) =>
  Layer.effect(Process, connect(sid, offset, attachProcess({ process_id: processId, offset })));

/** The process's id, for a later {@link attach}, {@link kill} or {@link resize}. */
export const id = (): Effect.Effect<string, never, Process> =>
  Process.use((process) => Effect.succeed(process.id));

/** Output frames until the process exits. Consume once. */
export const output = (): Stream.Stream<ProcessOutput, ProcessError, Process> =>
  Stream.unwrap(Process.use((process) => Effect.succeed(process.output)));

/** Wait for the process to exit, dropping the output not read yet. */
export const exit = (): Effect.Effect<ProcessExit, ProcessError, Process> =>
  Process.use((process) => process.exit);

/** Write to stdin. Strings are UTF-8 encoded. */
export const write = (input: {
  readonly data: string | Uint8Array;
}): Effect.Effect<void, ProcessError, Process> =>
  Process.use((process) => process.write(input.data));

/** Close stdin. */
export const closeStdin = (): Effect.Effect<void, ProcessError, Process> =>
  Process.use((process) => process.closeStdin);

/** Sends one request on a socket of its own. */
const control = <A, E, R>(
  sid: string,
  what: "kill" | "resize",
  request: Effect.Effect<A, E, R | ProcessConnection>,
) =>
  Effect.scoped(
    Effect.flatMap(
      open(sid, 0, () => `Process ${what} connection closed`),
      ({ connection }) =>
        Effect.asVoid(Effect.provideService(request, ProcessConnection, connection)),
    ),
  );

/** Kill a running process. */
export const kill = (sid: string, processId: string) =>
  control(sid, "kill", killProcess({ process_id: processId }));

/** Resize a running process's pseudo-terminal. */
export const resize = (
  sid: string,
  processId: string,
  size: { readonly cols: number; readonly rows: number },
) => control(sid, "resize", resizeProcess({ process_id: processId, ...size }));

const utf8Decoder = () => new TextDecoder();

/** Run a command to completion and collect its output. */
export const exec = Effect.fn(function* (sid: string, command: string, options: RunOptions = {}) {
  return yield* Effect.scoped(
    Effect.gen(function* () {
      const process = yield* start(sid, command, options);
      const out = utf8Decoder();
      const err = utf8Decoder();
      let stdout = "";
      let stderr = "";
      yield* process.output.pipe(
        Stream.runForEach((chunk) =>
          Effect.sync(() => {
            if (chunk.stream === "stdout") stdout += out.decode(chunk.data, { stream: true });
            else stderr += err.decode(chunk.data, { stream: true });
          }),
        ),
      );
      const exit = yield* process.exit;
      return {
        ...exit,
        stdout: stdout + out.decode(),
        stderr: stderr + err.decode(),
      } satisfies ProcessResult;
    }),
  );
});

const UPLOAD_COMMAND = `set -eu
mkdir -p "$ARCHIL_FILE_PARENT"
trap 'rm -f "$ARCHIL_FILE_TEMP"' EXIT HUP INT TERM
: > "$ARCHIL_FILE_TEMP"
cat > "$ARCHIL_FILE_TEMP"
chmod "$ARCHIL_FILE_MODE" "$ARCHIL_FILE_TEMP"
mv -f "$ARCHIL_FILE_TEMP" "$ARCHIL_FILE_TARGET"
trap - EXIT HUP INT TERM`;

const transferId = () => Math.random().toString(36).slice(2, 12);

const splitPath = (remotePath: string) => {
  const path = remotePath.startsWith("/") ? remotePath : `/${remotePath}`;
  const parent = path.slice(0, path.lastIndexOf("/")) || "/";
  return { path, parent };
};

const ensureSuccess = (result: ProcessExit, stderr: string, what: string) =>
  result.exitCode === 0
    ? Effect.void
    : Effect.fail(
        new ProcessError({
          message: `${what} failed (exit ${result.exitCode ?? result.status})${stderr ? `: ${stderr.trim()}` : ""}`,
        }),
      );

/** Write a file in a running sandbox (atomic: temp file, then rename). */
export const uploadFile = Effect.fn(function* (
  sid: string,
  remotePath: string,
  data: string | Uint8Array,
  options: { readonly mode?: number } = {},
) {
  const { path, parent } = splitPath(remotePath);
  yield* Effect.scoped(
    Effect.gen(function* () {
      const process = yield* start(sid, UPLOAD_COMMAND, {
        env: {
          ARCHIL_FILE_PARENT: parent,
          ARCHIL_FILE_TARGET: path,
          ARCHIL_FILE_TEMP: `${parent}/.archil-upload-${transferId()}`,
          ARCHIL_FILE_MODE: (options.mode ?? 0o644).toString(8),
        },
      });
      yield* process.write(data);
      yield* process.closeStdin;
      let stderr = "";
      const err = utf8Decoder();
      yield* process.output.pipe(
        Stream.runForEach((chunk) =>
          Effect.sync(() => {
            if (chunk.stream === "stderr") stderr += err.decode(chunk.data, { stream: true });
          }),
        ),
      );
      yield* ensureSuccess(yield* process.exit, stderr, `Upload of ${path}`);
    }),
  );
});

/** Read a file from a running sandbox. */
export const downloadFile = Effect.fn(function* (sid: string, remotePath: string) {
  const { path } = splitPath(remotePath);
  return yield* Effect.scoped(
    Effect.gen(function* () {
      const process = yield* start(sid, `cat -- "$ARCHIL_FILE_PATH"`, {
        env: { ARCHIL_FILE_PATH: path },
      });
      const chunks: Uint8Array[] = [];
      let stderr = "";
      const err = utf8Decoder();
      yield* process.output.pipe(
        Stream.runForEach((chunk) =>
          Effect.sync(() => {
            if (chunk.stream === "stdout") chunks.push(chunk.data);
            else stderr += err.decode(chunk.data, { stream: true });
          }),
        ),
      );
      yield* ensureSuccess(yield* process.exit, stderr, `Download of ${path}`);
      const size = chunks.reduce((n, c) => n + c.byteLength, 0);
      const bytes = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
      }
      return bytes;
    }),
  );
});
