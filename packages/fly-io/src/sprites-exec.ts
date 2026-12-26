/**
 * Sprites 2.0 WebSocket exec sessions (`2026-12-01`) -- hand-written.
 *
 * Implements Fly's Sprites 2.0 AsyncAPI WebSocket exec protocol at
 * `wss://api.sprites.dev/v1/sprites/{name}/exec` (and
 * `/v1/sprites/{name}/exec/{session_id}` for reattach):
 *
 * - First server message (text JSON): `{"type":"session_info","session_id":"...","tty":bool}`.
 * - Without a TTY (`tty=false`): binary frames prefixed with a stream byte:
 *   client sends `0x00` + stdin bytes, `0x04` (EOF), or text JSON
 *   `{"type":"signal","signal":...}`; server sends `0x01` + stdout, `0x02` + stderr,
 *   and `0x03` + 1-byte exit status.
 * - With a TTY (`tty=true`): raw binary terminal bytes in both directions,
 *   client sends `{"type":"resize","rows":R,"cols":C}` or `{"type":"signal","signal":...}`
 *   as text JSON, and server finishes with `{"type":"exit","exit_code":N}` as text JSON.
 *
 * Authentication is header-only (`Authorization: Bearer <token>` and
 * `Sprites-Api-Version: 2026-12-01`); `api.sprites.dev` rejects query-parameter
 * and subprotocol tokens (live-verified 2026-12-21). Works on Node 22+ and Bun
 * with {@link layerWebSocketConstructor}, and on any runtime whose
 * `Socket.WebSocketConstructor` supports upgrade `headers`.
 */

import { encodeLabel } from "@distilled.cloud/core/protocol-http";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import type * as Cause from "effect/Cause";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Queue from "effect/Queue";
import * as Redacted from "effect/Redacted";
import * as Scope from "effect/Scope";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import { DEFAULT_SPRITES_API_BASE_URL, SpritesCredentials } from "./credentials.ts";

const SPRITES_V2_API_VERSION = "2026-12-01";

const STREAM_STDIN = 0x00;
const STREAM_STDOUT = 0x01;
const STREAM_STDERR = 0x02;
const STREAM_EXIT = 0x03;
const STREAM_STDIN_EOF = 0x04;

export type ExecSignal = "HUP" | "INT" | "QUIT" | "KILL" | "TERM";

/** A Sprites 2.0 exec WebSocket handshake, framing, or transport failure. */
export class SpritesExecSocketError
  extends /*@__PURE__*/ Schema.TaggedError<SpritesExecSocketError>()("SpritesExecSocketError", {
    message: Schema.String,
    closeCode: /*@__PURE__*/ Schema.optional(Schema.Number),
    closeReason: /*@__PURE__*/ Schema.optional(Schema.String),
  }) {}

export type SpritesExecSocketContext = SpritesCredentials | Socket.WebSocketConstructor;

/**
 * Provides `Socket.WebSocketConstructor` via `globalThis.WebSocket`, forwarding
 * handshake `headers` on Node 22+ and Bun (`Socket.layerWebSocketConstructorGlobal`
 * rejects client options objects).
 */
export const layerWebSocketConstructor: Layer.Layer<Socket.WebSocketConstructor> =
  /*@__PURE__*/ Layer.succeed(
    Socket.WebSocketConstructor,
    (url, options) =>
      new (globalThis.WebSocket as unknown as new (
        url: string,
        options?: Socket.WebSocketConstructorOptions,
      ) => Socket.WebSocketLike)(url, options),
  );

export interface OpenExecSessionRequest {
  /** Sprite name within the organization. */
  readonly name: string;
  /** Program and arguments (sent as repeated `cmd` query parameters). */
  readonly cmd: ReadonlyArray<string>;
  /** Working directory inside the Sprite. */
  readonly dir?: string;
  /** Environment variables (sent as repeated `env=KEY=VALUE` query parameters). */
  readonly env?: Readonly<Record<string, string>>;
  /** User name, uid, or `user:group`. */
  readonly user?: string;
}

export interface OpenPtySessionRequest extends OpenExecSessionRequest {
  /** Terminal rows. @default 30 */
  readonly rows?: number;
  /** Terminal columns. @default 120 */
  readonly cols?: number;
}

export interface AttachExecSessionRequest {
  /** Sprite name within the organization. */
  readonly name: string;
  /** Session ID returned by a prior `session_info` or `listExecSessions`. */
  readonly sessionId: string;
  /** Replay output starting at this byte offset. */
  readonly outputOffset?: number;
}

export interface ExecOutputChunk {
  readonly stream: "stdout" | "stderr";
  readonly data: Uint8Array;
}

/**
 * Live non-TTY exec session. Closing the ambient `Scope` closes the WebSocket
 * connection without killing the remote command (Sprites keeps detached
 * sessions alive for 30 seconds for reattach or `killExecSession`).
 */
export interface ExecSession {
  readonly sessionId: string;
  readonly output: Stream.Stream<ExecOutputChunk, SpritesExecSocketError>;
  readonly writeStdin: (data: string | Uint8Array) => Effect.Effect<void, SpritesExecSocketError>;
  readonly closeStdin: Effect.Effect<void, SpritesExecSocketError>;
  readonly signal: (signal: ExecSignal) => Effect.Effect<void, SpritesExecSocketError>;
  readonly wait: Effect.Effect<number, SpritesExecSocketError>;
}

/**
 * Live interactive TTY exec session. Closing the ambient `Scope` closes the
 * WebSocket connection without killing the remote session.
 */
export interface PtySession {
  readonly sessionId: string;
  readonly output: Stream.Stream<Uint8Array, SpritesExecSocketError>;
  readonly write: (data: string | Uint8Array) => Effect.Effect<void, SpritesExecSocketError>;
  readonly resize: (size: {
    readonly rows: number;
    readonly cols: number;
  }) => Effect.Effect<void, SpritesExecSocketError>;
  readonly signal: (signal: ExecSignal) => Effect.Effect<void, SpritesExecSocketError>;
  readonly wait: Effect.Effect<number, SpritesExecSocketError>;
}

type Frame = Uint8Array | string;

interface SessionInfoMessage {
  readonly type: "session_info";
  readonly session_id: string;
  readonly tty: boolean;
}

interface ExitMessage {
  readonly type: "exit";
  readonly exit_code: number;
}

const textEncoder = /*@__PURE__*/ new TextEncoder();

const toBytes = (data: string | Uint8Array): Uint8Array =>
  typeof data === "string" ? textEncoder.encode(data) : data;

const closeOf = (error: Socket.SocketError) =>
  error.reason._tag === "SocketCloseError" ? error.reason : undefined;

const stripUrlQueryStrings = (text: string): string =>
  text.replace(/\b(?:wss?|https?):\/\/[^\s"'<>]+/gi, (url) => {
    const queryIndex = url.indexOf("?");
    return queryIndex === -1 ? url : url.slice(0, queryIndex);
  });

const socketFailure = (error: Socket.SocketError): SpritesExecSocketError => {
  const close = closeOf(error);
  return new SpritesExecSocketError({
    message: stripUrlQueryStrings(error.message),
    closeCode: close?.code,
    closeReason:
      close?.closeReason === undefined ? undefined : stripUrlQueryStrings(close.closeReason),
  });
};

const parseJsonMessage = (frame: string): Record<string, unknown> | undefined => {
  try {
    const parsed: unknown = JSON.parse(frame);
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
};

const parseSessionInfo = (
  msg: Record<string, unknown> | undefined,
): SessionInfoMessage | undefined =>
  msg?.type === "session_info" && typeof msg.session_id === "string" && typeof msg.tty === "boolean"
    ? { type: "session_info", session_id: msg.session_id, tty: msg.tty }
    : undefined;

const parseExitMessage = (msg: Record<string, unknown> | undefined): ExitMessage | undefined =>
  msg?.type === "exit" && typeof msg.exit_code === "number"
    ? { type: "exit", exit_code: msg.exit_code }
    : undefined;

const parseErrorMessage = (msg: Record<string, unknown> | undefined): string | undefined => {
  if (msg?.type !== "error") return undefined;
  if (typeof msg.message === "string" && msg.message.length > 0) return msg.message;
  if (typeof msg.error === "string" && msg.error.length > 0) return msg.error;
  if (typeof msg.error === "object" && msg.error !== null) {
    const nested = (msg.error as Record<string, unknown>).message;
    if (typeof nested === "string" && nested.length > 0) return nested;
  }
  return "Sprites exec session error";
};

const exitCodeFromCloseReason = (reason: string | undefined): number | undefined => {
  if (reason === undefined) return undefined;
  const match = /^exit\s+(-?\d+)$/.exec(reason.trim());
  return match ? Number(match[1]) : undefined;
};

const wsBaseUrl = () => DEFAULT_SPRITES_API_BASE_URL.replace(/^http/, "ws").replace(/\/$/, "");

const encodePathSegment = (member: string, value: string) =>
  encodeLabel(member, value).pipe(
    Effect.mapError((err) => new SpritesExecSocketError({ message: err.message })),
  );

const validatePositiveSafeInt = (
  field: string,
  value: number,
): Effect.Effect<void, SpritesExecSocketError> =>
  Number.isSafeInteger(value) && value > 0
    ? Effect.void
    : Effect.fail(
        new SpritesExecSocketError({
          message: `Sprites exec ${field} must be a positive safe integer`,
        }),
      );

const validateNonNegativeSafeInt = (
  field: string,
  value: number,
): Effect.Effect<void, SpritesExecSocketError> =>
  Number.isSafeInteger(value) && value >= 0
    ? Effect.void
    : Effect.fail(
        new SpritesExecSocketError({
          message: `Sprites exec ${field} must be a non-negative safe integer`,
        }),
      );

const buildOpenUrl = (
  request: OpenExecSessionRequest & { tty: boolean; rows?: number; cols?: number },
): Effect.Effect<string, SpritesExecSocketError> =>
  Effect.gen(function* () {
    if (request.cmd.length === 0) {
      return yield* new SpritesExecSocketError({
        message: "Sprites exec cmd must contain at least one element",
      });
    }
    const encodedName = yield* encodePathSegment("name", request.name);
    const params = new URLSearchParams();
    for (const arg of request.cmd) params.append("cmd", arg);
    if (request.tty) {
      params.set("tty", "true");
      if (request.rows !== undefined) {
        yield* validatePositiveSafeInt("rows", request.rows);
        params.set("rows", String(request.rows));
      }
      if (request.cols !== undefined) {
        yield* validatePositiveSafeInt("cols", request.cols);
        params.set("cols", String(request.cols));
      }
    }
    if (request.dir !== undefined) params.set("dir", request.dir);
    if (request.user !== undefined) params.set("user", request.user);
    if (request.env !== undefined) {
      for (const [key, value] of Object.entries(request.env)) {
        params.append("env", `${key}=${value}`);
      }
    }
    const query = params.toString();
    return `${wsBaseUrl()}/sprites/${encodedName}/exec${query ? `?${query}` : ""}`;
  });

const buildAttachUrl = (
  request: AttachExecSessionRequest,
): Effect.Effect<string, SpritesExecSocketError> =>
  Effect.gen(function* () {
    const encodedName = yield* encodePathSegment("name", request.name);
    const encodedSessionId = yield* encodePathSegment("sessionId", request.sessionId);
    const params = new URLSearchParams();
    if (request.outputOffset !== undefined) {
      yield* validateNonNegativeSafeInt("outputOffset", request.outputOffset);
      params.set("output_offset", String(request.outputOffset));
    }
    const query = params.toString();
    return `${wsBaseUrl()}/sprites/${encodedName}/exec/${encodedSessionId}${query ? `?${query}` : ""}`;
  });

const openWebSocket = (
  url: string,
  headers: Readonly<Record<string, string>>,
): Effect.Effect<Socket.Socket, never, Socket.WebSocketConstructor> =>
  Socket.WebSocketConstructor.use((makeWs) =>
    Socket.fromWebSocket(
      Effect.acquireRelease(
        Effect.try({
          try: () => makeWs(url, { headers }),
          catch: (cause) =>
            new Socket.SocketError({
              reason: new Socket.SocketOpenError({ kind: "Unknown", cause }),
            }),
        }),
        (ws) => Effect.sync(() => ws.close(1000)),
      ),
      { openTimeout: "15 seconds", disableReconnects: true },
    ),
  );

const dialSocket = /*@__PURE__*/ Effect.fn("Fly.SpritesExec.dial")(function* (url: string) {
  const resolve = yield* SpritesCredentials;
  const { token } = yield* resolve;
  const socket = yield* openWebSocket(url, {
    Authorization: `Bearer ${Redacted.value(token)}`,
    "Sprites-Api-Version": SPRITES_V2_API_VERSION,
  });
  const reader = yield* socket.reader.pipe(Effect.mapError(socketFailure));
  const writer = yield* socket.writer;
  const write = (frame: Frame) => writer.write(frame).pipe(Effect.mapError(socketFailure));
  return { pull: reader.pull, write } as const;
});

const sendJson = (
  write: (frame: Frame) => Effect.Effect<void, SpritesExecSocketError>,
  payload: unknown,
) =>
  Effect.try({
    try: () => JSON.stringify(payload),
    catch: (cause) =>
      new SpritesExecSocketError({
        message: `Failed to serialize Sprites exec control frame: ${String(cause)}`,
      }),
  }).pipe(Effect.flatMap(write));

const sendSignal = (
  write: (frame: Frame) => Effect.Effect<void, SpritesExecSocketError>,
  signal: ExecSignal,
) => sendJson(write, { type: "signal", signal });

interface ConnectedSession<Chunk> {
  readonly sessionId: string;
  readonly output: Stream.Stream<Chunk, SpritesExecSocketError>;
  readonly write: (frame: Frame) => Effect.Effect<void, SpritesExecSocketError>;
  readonly wait: Effect.Effect<number, SpritesExecSocketError>;
}

/**
 * Shared connection lifecycle for non-TTY and TTY exec sessions.
 * Forks a dedicated `socketScope` from the caller's scope for the WebSocket
 * while keeping the reader fiber in the caller's scope so closing `socketScope`
 * on terminal exit never self-interrupts the reader. Closing the caller's scope
 * early detaches cleanly and fails `output` and `exited` so external consumers
 * never hang.
 */
const connectSession = <Chunk>(
  url: string,
  expectedTty: boolean,
  handleBinary: (
    frame: Uint8Array,
    emit: (chunk: Chunk) => Effect.Effect<boolean>,
    finish: (code: number) => Effect.Effect<void>,
  ) => Effect.Effect<boolean>,
): Effect.Effect<
  ConnectedSession<Chunk>,
  SpritesExecSocketError,
  SpritesExecSocketContext | Scope.Scope
> =>
  Effect.gen(function* () {
    const outerScope = yield* Scope.Scope;
    const socketScope = yield* Scope.fork(outerScope);

    const conn = yield* dialSocket(url).pipe(
      Scope.provide(socketScope),
      Effect.onExit((exit) =>
        Exit.isFailure(exit) ? Scope.close(socketScope, exit) : Effect.void,
      ),
    );
    const output = yield* Queue.unbounded<Chunk, SpritesExecSocketError | Cause.Done>();
    const ready = yield* Deferred.make<SessionInfoMessage, SpritesExecSocketError>();
    const exited = yield* Deferred.make<number, SpritesExecSocketError>();
    let phase: "handshake" | "open" = "handshake";
    let settled = false;

    const failAll = (error: SpritesExecSocketError) =>
      Effect.uninterruptible(
        Effect.suspend(() => {
          settled = true;
          return Effect.all(
            [Deferred.fail(ready, error), Deferred.fail(exited, error), Queue.fail(output, error)],
            { discard: true },
          );
        }),
      );

    const finish = (code: number) =>
      Effect.uninterruptible(
        Effect.gen(function* () {
          settled = true;
          yield* Scope.close(socketScope, Exit.void);
          yield* Effect.all(
            [
              phase === "handshake"
                ? Deferred.fail(
                    ready,
                    new SpritesExecSocketError({
                      message: "Sprites exec session ended before session_info frame",
                    }),
                  )
                : Effect.void,
              Deferred.succeed(exited, code),
              Queue.end(output),
            ],
            { discard: true },
          );
        }),
      );

    yield* Scope.addFinalizer(
      socketScope,
      Effect.suspend(() =>
        settled
          ? Effect.void
          : failAll(new SpritesExecSocketError({ message: "Sprites exec session detached" })),
      ),
    );

    const readerFiber = yield* Effect.gen(function* () {
      while (true) {
        const pulled = yield* Effect.result(conn.pull);
        if (pulled._tag === "Failure") {
          const close = closeOf(pulled.failure);
          if (close?.code === 1000) {
            const exitCode = exitCodeFromCloseReason(close.closeReason);
            if (exitCode !== undefined) {
              yield* finish(exitCode);
              return;
            }
            yield* failAll(
              new SpritesExecSocketError({
                message:
                  phase === "handshake"
                    ? "Sprites exec session ended before session_info frame"
                    : "Sprites exec session closed cleanly without reporting an exit status",
                closeCode: close.code,
                closeReason:
                  close.closeReason === undefined
                    ? undefined
                    : stripUrlQueryStrings(close.closeReason),
              }),
            );
            return;
          }
          yield* failAll(socketFailure(pulled.failure));
          return;
        }
        for (const frame of pulled.success) {
          if (typeof frame === "string") {
            const msg = parseJsonMessage(frame);
            const info = parseSessionInfo(msg);
            if (info !== undefined) {
              if (phase === "open") {
                continue;
              }
              if (info.tty !== expectedTty) {
                yield* failAll(
                  new SpritesExecSocketError({
                    message: `Expected ${expectedTty ? "TTY" : "non-TTY"} exec session, got ${info.tty ? "TTY" : "non-TTY"}`,
                  }),
                );
                return;
              }
              phase = "open";
              yield* Deferred.succeed(ready, info);
              continue;
            }
            const errMsg = parseErrorMessage(msg);
            if (errMsg !== undefined) {
              yield* failAll(new SpritesExecSocketError({ message: stripUrlQueryStrings(errMsg) }));
              return;
            }
            if (expectedTty) {
              const exit = parseExitMessage(msg);
              if (exit !== undefined) {
                yield* finish(exit.exit_code);
                return;
              }
            }
            continue;
          }
          if (phase === "handshake" || frame.byteLength === 0) continue;
          const done = yield* handleBinary(frame, (chunk) => Queue.offer(output, chunk), finish);
          if (done) return;
        }
      }
    }).pipe(Effect.ensuring(Scope.close(socketScope, Exit.void)), Effect.forkScoped);

    const info = yield* Deferred.await(ready).pipe(
      Effect.timeoutOrElse({
        duration: "15 seconds",
        orElse: () =>
          Effect.fail(
            new SpritesExecSocketError({
              message: `Timed out waiting for Sprites ${expectedTty ? "PTY" : "exec"} session_info frame`,
            }),
          ),
      }),
      Effect.onExit((exit) =>
        Exit.isFailure(exit)
          ? Effect.all([Fiber.interrupt(readerFiber), Scope.close(socketScope, exit)], {
              discard: true,
            })
          : Effect.void,
      ),
    );

    return {
      sessionId: info.session_id,
      output: Stream.fromQueue(output),
      write: conn.write,
      wait: Deferred.await(exited),
    } satisfies ConnectedSession<Chunk>;
  });

const connectNonTty = (
  url: string,
): Effect.Effect<ExecSession, SpritesExecSocketError, SpritesExecSocketContext | Scope.Scope> =>
  connectSession<ExecOutputChunk>(url, false, (frame, emit, finish) =>
    Effect.gen(function* () {
      const tag = frame[0];
      if (tag === STREAM_STDOUT) {
        yield* emit({ stream: "stdout", data: frame.subarray(1) });
      } else if (tag === STREAM_STDERR) {
        yield* emit({ stream: "stderr", data: frame.subarray(1) });
      } else if (tag === STREAM_EXIT) {
        const code = frame.byteLength >= 2 ? frame[1]! : 0;
        yield* finish(code);
        return true;
      }
      return false;
    }),
  ).pipe(
    Effect.map((session): ExecSession => ({
      sessionId: session.sessionId,
      output: session.output,
      writeStdin: (data) => {
        const payload = toBytes(data);
        const frame = new Uint8Array(1 + payload.byteLength);
        frame[0] = STREAM_STDIN;
        frame.set(payload, 1);
        return session.write(frame);
      },
      closeStdin: session.write(new Uint8Array([STREAM_STDIN_EOF])),
      signal: (signal) => sendSignal(session.write, signal),
      wait: session.wait,
    })),
  );

const connectTty = (
  url: string,
): Effect.Effect<PtySession, SpritesExecSocketError, SpritesExecSocketContext | Scope.Scope> =>
  connectSession<Uint8Array>(url, true, (frame, emit) => emit(frame).pipe(Effect.as(false))).pipe(
    Effect.map((session): PtySession => ({
      sessionId: session.sessionId,
      output: session.output,
      write: (data) => session.write(toBytes(data)),
      resize: ({ rows, cols }) =>
        Effect.gen(function* () {
          yield* validatePositiveSafeInt("rows", rows);
          yield* validatePositiveSafeInt("cols", cols);
          yield* sendJson(session.write, { type: "resize", rows, cols });
        }),
      signal: (signal) => sendSignal(session.write, signal),
      wait: session.wait,
    })),
  );

/** Open a non-TTY interactive exec session (`0x00`/`0x01`/`0x02`/`0x03`/`0x04` framing). */
export const openExecSession = (
  request: OpenExecSessionRequest,
): Effect.Effect<ExecSession, SpritesExecSocketError, SpritesExecSocketContext | Scope.Scope> =>
  Effect.flatMap(buildOpenUrl({ ...request, tty: false }), connectNonTty);

/** Reattach to an existing non-TTY exec session by ID (optionally replaying from `outputOffset`). */
export const attachExecSession = (
  request: AttachExecSessionRequest,
): Effect.Effect<ExecSession, SpritesExecSocketError, SpritesExecSocketContext | Scope.Scope> =>
  Effect.flatMap(buildAttachUrl(request), connectNonTty);

/** Open an interactive PTY exec session (`tty=true`, raw terminal bytes + JSON resize/exit). */
export const openPtySession = (
  request: OpenPtySessionRequest,
): Effect.Effect<PtySession, SpritesExecSocketError, SpritesExecSocketContext | Scope.Scope> =>
  Effect.flatMap(buildOpenUrl({ ...request, tty: true }), connectTty);

/** Reattach to an existing PTY exec session by ID (optionally replaying from `outputOffset`). */
export const attachPtySession = (
  request: AttachExecSessionRequest,
): Effect.Effect<PtySession, SpritesExecSocketError, SpritesExecSocketContext | Scope.Scope> =>
  Effect.flatMap(buildAttachUrl(request), connectTty);
