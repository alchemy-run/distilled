/**
 * Archil sandbox processes -- hand-written.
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

import * as Category from "@distilled.cloud/core/category";
import { openWebSocket } from "@distilled.cloud/core/websocket";
import * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Queue from "effect/Queue";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import { createSandboxConnection } from "./services/archil.ts";

/** The process socket failed, or the runtime reported an error. */
export class ProcessError extends Schema.TaggedError<ProcessError>()("ProcessError", {
  message: Schema.String,
  error: Schema.optional(Schema.String),
}).pipe(Category.withServerError) {}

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

type Event =
  | { readonly type: "started" | "attached"; readonly process_id: string }
  | {
      readonly type: "exit";
      readonly status: string;
      readonly exit_code?: number | null;
      readonly exit_reason?: string | null;
      readonly cursor: number;
    }
  | { readonly type: "error"; readonly error: string; readonly message: string }
  | { readonly type: "killed" | "resized" };

const connectionUrl = (sid: string) =>
  createSandboxConnection({ sid }).pipe(
    Effect.map(({ data: { url } }) => (typeof url === "string" ? url : Redacted.value(url))),
  );

const openSocket = (url: string) =>
  openWebSocket(url).pipe(
    Effect.mapError(() => new ProcessError({ message: "Process connection failed" })),
    Effect.provide(Socket.layerWebSocketConstructorGlobal),
  );

const parseOutput = (bytes: Uint8Array): ProcessOutput | ProcessError => {
  if (bytes.byteLength < 9 || (bytes[0] !== 1 && bytes[0] !== 2)) {
    return new ProcessError({ message: "Invalid process output frame" });
  }
  return {
    stream: bytes[0] === 1 ? "stdout" : "stderr",
    offset: Number(new DataView(bytes.buffer, bytes.byteOffset).getBigUint64(1)),
    data: bytes.subarray(9),
  };
};

/**
 * A text frame as an event, or the error for a frame that is none: text that
 * is not JSON, or JSON with no `type` to read (`null`, a number, an array).
 */
const parseEvent = (text: string): Event | ProcessError => {
  const invalid = () =>
    new ProcessError({ message: `Invalid process event frame: ${text.slice(0, 200)}` });
  try {
    const event: unknown = JSON.parse(text);
    return typeof (event as { readonly type?: unknown } | null)?.type === "string"
      ? (event as Event)
      : invalid();
  } catch {
    return invalid();
  }
};

const connect = Effect.fn(function* (sid: string, request: Record<string, unknown>) {
  const url = yield* connectionUrl(sid);
  const socket = yield* openSocket(url);
  const output = yield* Queue.make<ProcessOutput, ProcessError | Cause.Done>();
  const ready = yield* Deferred.make<string, ProcessError>();
  let awaiting: "ready" | "exit" = "ready";
  let exited: ProcessExit | undefined;
  let cursor = typeof request.offset === "number" ? request.offset : 0;

  const onOutput = (bytes: Uint8Array): Effect.Effect<void, ProcessError> => {
    const frame = parseOutput(bytes);
    if (frame instanceof ProcessError) return Effect.fail(frame);
    // Skip bytes already delivered before a reconnect.
    const end = frame.offset + frame.data.byteLength;
    if (end <= cursor) return Effect.void;
    const skip = Math.max(0, cursor - frame.offset);
    cursor = end;
    return Effect.asVoid(
      Queue.offer(output, {
        ...frame,
        offset: frame.offset + skip,
        data: frame.data.subarray(skip),
      }),
    );
  };

  const onEvent = (text: string): Effect.Effect<void, ProcessError> => {
    const event = parseEvent(text);
    if (event instanceof ProcessError) {
      return Effect.andThen(Effect.ignore(socket.close, { log: "Debug" }), Effect.fail(event));
    }
    switch (event.type) {
      case "started":
      case "attached":
        awaiting = "exit";
        return Effect.asVoid(Deferred.succeed(ready, event.process_id));
      case "exit":
        exited = {
          status: event.status,
          exitCode: event.exit_code ?? undefined,
          exitReason: event.exit_reason ?? undefined,
          cursor: Math.max(cursor, event.cursor),
        };
        return Effect.asVoid(Queue.end(output));
      case "error":
        return Effect.fail(new ProcessError({ message: event.message, error: event.error }));
      default:
        return Effect.void;
    }
  };

  yield* Effect.gen(function* () {
    while (true) {
      const frames = yield* Effect.mapError(
        socket.pull,
        () => new ProcessError({ message: `Process connection closed before ${awaiting}` }),
      );
      for (const frame of frames) {
        yield* typeof frame === "string" ? onEvent(frame) : onOutput(frame);
      }
    }
  }).pipe(
    Effect.catch((error: ProcessError) =>
      Effect.andThen(Deferred.fail(ready, error), Queue.fail(output, error)),
    ),
    Effect.forkScoped,
  );

  const send = (data: string | Uint8Array) =>
    Effect.mapError(
      socket.write(data),
      () => new ProcessError({ message: "Process is disconnected" }),
    );

  // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- the request holds the caller's strings, numbers and booleans, by their types (`RunOptions`, a process id, an offset, a size): they always serialize
  yield* send(JSON.stringify(request));
  const id = yield* Deferred.await(ready);
  const outputStream = Stream.fromQueue(output);
  return {
    id,
    output: outputStream,
    exit: outputStream.pipe(
      Stream.runDrain,
      Effect.flatMap(() =>
        exited
          ? Effect.succeed(exited)
          : Effect.fail(new ProcessError({ message: "Process connection closed before exit" })),
      ),
    ),
    write: Effect.fn(function* (data: string | Uint8Array) {
      const bytes = typeof data === "string" ? utf8.encode(data) : data;
      for (let offset = 0; offset < bytes.byteLength; offset += STDIN_CHUNK_BYTES) {
        yield* send(bytes.subarray(offset, offset + STDIN_CHUNK_BYTES));
      }
    }),
    closeStdin: send('{"type":"close_stdin"}'),
  };
});

const start = (sid: string, command: string, options: RunOptions = {}) =>
  connect(sid, {
    type: "start",
    command,
    cwd: options.cwd,
    env: options.env ?? {},
    terminal:
      typeof options.terminal === "object"
        ? { cols: options.terminal.cols ?? 80, rows: options.terminal.rows ?? 24 }
        : options.terminal,
    timeout_seconds: options.timeoutSeconds,
  });

/**
 * Start a command in a running sandbox and attach to it. The command starts
 * each time the layer is built. The socket closes with the layer's scope; the
 * process keeps running.
 */
export const run = (sid: string, command: string, options: RunOptions = {}) =>
  Layer.effect(Process, start(sid, command, options));

/** Re-attach to a running process, resuming its output at `offset`. */
export const attach = (sid: string, processId: string, offset = 0) =>
  Layer.effect(Process, connect(sid, { type: "attach", process_id: processId, offset }));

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

const control = Effect.fn(function* (
  sid: string,
  request: {
    readonly type: "kill" | "resize";
    readonly process_id: string;
    readonly cols?: number;
    readonly rows?: number;
  },
) {
  const url = yield* connectionUrl(sid);
  const expected = request.type === "kill" ? "killed" : "resized";
  yield* Effect.scoped(
    Effect.gen(function* () {
      const socket = yield* openSocket(url);
      const closed = () =>
        new ProcessError({ message: `Process ${request.type} connection closed` });
      // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- the request holds the caller's strings, numbers and booleans, by their types (`RunOptions`, a process id, an offset, a size): they always serialize
      yield* Effect.mapError(socket.write(JSON.stringify(request)), closed);
      const [frame] = yield* Effect.mapError(socket.pull, closed);
      const event = parseEvent(typeof frame === "string" ? frame : new TextDecoder().decode(frame));
      if (event instanceof ProcessError) return yield* event;
      if (event.type === "error") {
        return yield* new ProcessError({ message: event.message, error: event.error });
      }
      if (event.type !== expected) {
        return yield* new ProcessError({ message: `Expected ${expected}, received ${event.type}` });
      }
    }),
  );
});

/** Kill a running process. */
export const kill = (sid: string, processId: string) =>
  control(sid, { type: "kill", process_id: processId });

/** Resize a running process's pseudo-terminal. */
export const resize = (
  sid: string,
  processId: string,
  size: { readonly cols: number; readonly rows: number },
) => control(sid, { type: "resize", process_id: processId, ...size });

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
