/**
 * Railway Sandbox WebSocket client (`/ws/exec` and `/ws/files`) -- hand-written.
 *
 * Authenticates via ephemeral session JWTs minted from
 * `POST /api/v1/shell-sessions` (using {@link Credentials} account or project
 * tokens) and passed over `Sec-WebSocket-Protocol: ["railway-shell", token]`.
 * Because auth travels in the standard WebSocket subprotocol list rather than
 * custom upgrade headers, connections work natively with
 * `Socket.layerWebSocketConstructorGlobal` on Node 22+, Bun, Deno, browsers,
 * and Cloudflare Workers.
 *
 * - `/ws/exec`: negotiates `exec_hello` -> `exec_capabilities`, runs
 *   `init_exec`, multiplexes `0x01` stdout / `0x03` stderr / credit-paced
 *   `0x02` stdin, and supports durable session reattach, signals, and
 *   `stdin_close`.
 * - `/ws/files`: JSON control frames paired with 12-byte big-endian binary
 *   transfer frames (`0x01`/`0x02` read, `0x03`/`0x04` write, 64 KiB chunks)
 *   for `stat`, `ls`, `mkdir`, `rm`, `rename`, `read`, and `write`.
 */

import * as Category from "@distilled.cloud/core/category";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import * as Send from "@distilled.cloud/core/send";
import type * as Cause from "effect/Cause";
import type * as Context from "effect/Context";
import * as Deferred from "effect/Deferred";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Queue from "effect/Queue";
import * as Redacted from "effect/Redacted";
import * as Scope from "effect/Scope";
import * as Semaphore from "effect/Semaphore";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import { Credentials } from "./credentials.ts";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const STREAM_STDOUT = 0x01;
const STREAM_STDIN = 0x02;
const STREAM_STDERR = 0x03;

const DEFAULT_STDIN_CHUNKS = 8;
const DEFAULT_STDIN_CHUNK_BYTES = 16 * 1024;
const MAX_STDIN_CREDITS = 1024;
const MAX_STDIN_CHUNK_BYTES = 1024 * 1024;
const DEFAULT_FILE_MODE = 0o644;
const HANDSHAKE_TIMEOUT: Duration.Input = "15 seconds";
const SESSION_NAME_TIMEOUT: Duration.Input = "5 seconds";
const TERM_TO_KILL_DELAY: Duration.Input = "2 seconds";
const POST_KILL_GRACE_TIMEOUT: Duration.Input = "5 seconds";
const MAX_FILES_REQ_ID = 65535;

/** Byte length of the big-endian `/ws/files` binary frame header (`reqId`, `frameType`, `seq`, `payloadLen`). */
export const FILES_HEADER_BYTES = 12;
/** Maximum payload bytes per `/ws/files` write frame (64 KiB). */
export const FILES_CHUNK_BYTES = 64 * 1024;
/** Binary frame type for an intermediate `/ws/files` read data chunk. */
export const FRAME_READ_CHUNK = 0x01;
/** Binary frame type for the final `/ws/files` read chunk (signals EOF). */
export const FRAME_READ_END = 0x02;
/** Binary frame type for an intermediate `/ws/files` write data chunk. */
export const FRAME_WRITE_CHUNK = 0x03;
/** Binary frame type for the final `/ws/files` write chunk (commits the file). */
export const FRAME_WRITE_END = 0x04;

const textEncoder = /*@__PURE__*/ new TextEncoder();
const textDecoder = /*@__PURE__*/ new TextDecoder();

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

/** `POST /api/v1/shell-sessions` rejected the credentials (`401` or `403`). */
export class SandboxUnauthorized
  extends /*@__PURE__*/ Schema.TaggedError<SandboxUnauthorized>()("SandboxUnauthorized", {
    message: Schema.String,
    status: /*@__PURE__*/ Schema.optional(Schema.Number),
    code: /*@__PURE__*/ Schema.optional(Schema.String),
  }).pipe(Category.withAuthError) {}

/** `POST /api/v1/shell-sessions` failed with a non-auth HTTP or transport error. */
export class SandboxSessionError
  extends /*@__PURE__*/ Schema.TaggedError<SandboxSessionError>()("SandboxSessionError", {
    message: Schema.String,
    status: /*@__PURE__*/ Schema.optional(Schema.Number),
    code: /*@__PURE__*/ Schema.optional(Schema.String),
  }) {}

/** A Railway sandbox WebSocket handshake, framing, protocol, or transport failure. */
export class SandboxSocketError
  extends /*@__PURE__*/ Schema.TaggedError<SandboxSocketError>()("SandboxSocketError", {
    message: Schema.String,
    closeCode: /*@__PURE__*/ Schema.optional(Schema.Number),
    closeReason: /*@__PURE__*/ Schema.optional(Schema.String),
    code: /*@__PURE__*/ Schema.optional(Schema.String),
  }) {}

/** A `/ws/files` operation targeted a path that does not exist in the sandbox. */
export class SandboxFileNotFound
  extends /*@__PURE__*/ Schema.TaggedError<SandboxFileNotFound>()("SandboxFileNotFound", {
    path: Schema.String,
    message: Schema.String,
  }).pipe(Category.withNotFoundError) {}

/** A `/ws/files` operation failed remotely (permission denied, non-empty directory, etc.). */
export class SandboxFileError
  extends /*@__PURE__*/ Schema.TaggedError<SandboxFileError>()("SandboxFileError", {
    path: Schema.String,
    operation: Schema.String,
    message: Schema.String,
  }) {}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type SandboxWsContext = Credentials | HttpClient.HttpClient | Socket.WebSocketConstructor;

export type ShellSessionScope = "shell" | "files:read" | "files:read files:write";

export type FilesSessionScope = "files:read" | "files:read files:write";

export interface MintShellSessionRequest {
  readonly environmentId: string;
  readonly sandboxId: string;
  readonly scope: ShellSessionScope;
}

export interface ShellSession {
  readonly token: Redacted.Redacted<string>;
  readonly baseUrl: string;
  readonly expiresInSec: number;
  readonly scope: ShellSessionScope;
}

/** Target a sandbox by ID, minting an ephemeral session JWT via {@link mintShellSession}. */
export interface SandboxIdTarget {
  readonly environmentId: string;
  readonly sandboxId: string;
  /** Optional pre-minted session to reuse instead of calling {@link mintShellSession}. */
  readonly session?: ShellSession;
}

/** Target a sandbox using a pre-minted {@link ShellSession} without needing `Credentials` or `HttpClient`. */
export interface SandboxSessionTarget {
  /** Pre-minted session to reuse instead of calling {@link mintShellSession}. */
  readonly session: ShellSession;
  readonly environmentId?: string;
  readonly sandboxId?: string;
}

export type SandboxTarget = SandboxIdTarget | SandboxSessionTarget;

export type ExecSignal = "HUP" | "INT" | "QUIT" | "KILL" | "TERM";

export interface ExecOutputChunk {
  readonly stream: "stdout" | "stderr";
  readonly data: Uint8Array;
}

export interface ExecSessionOptions {
  /**
   * Shell command to run. Omit with `sessionName` to reattach to an existing
   * durable session (sends `command: ":"` and omits `cwd`/`env`).
   */
  readonly command?: string;
  /** Working directory for a fresh exec (omitted on reattach). */
  readonly cwd?: string;
  /** Extra environment variables for a fresh exec (omitted on reattach). */
  readonly env?: Readonly<Record<string, string>>;
  /** Durable session name to create or reattach to. */
  readonly sessionName?: string;
  /** Replay output retained since the last read cursor on reattach. */
  readonly resumeFromLastRead?: boolean;
  /** Run without durable session persistence. */
  readonly ephemeral?: boolean;
  /** Optional stdin payload to write and close immediately after startup. */
  readonly stdin?: string | Uint8Array;
}

export type OpenExecSessionRequest = SandboxTarget & ExecSessionOptions;

export interface ExecSession {
  /** Resolves to the durable session name once announced (or `undefined` for ephemeral execs). */
  readonly sessionName: Effect.Effect<string | undefined>;
  /** Live stdout and stderr chunks emitted by the remote process until exit or error. */
  readonly output: Stream.Stream<ExecOutputChunk, SandboxSocketError>;
  /** Send bytes or UTF-8 text to remote stdin, paced by server `stdin_credit` grants. */
  readonly writeStdin: (data: string | Uint8Array) => Effect.Effect<void, SandboxSocketError>;
  /** Send `stdin_close` to deliver EOF to the remote process (idempotent). */
  readonly closeStdin: Effect.Effect<void, SandboxSocketError>;
  /** Deliver a POSIX signal (`HUP`, `INT`, `QUIT`, `KILL`, or `TERM`) to the remote process. */
  readonly signal: (signal: ExecSignal) => Effect.Effect<void, SandboxSocketError>;
  /** Resolves to the remote process exit code, or fails on socket/protocol error. */
  readonly wait: Effect.Effect<number, SandboxSocketError>;
}

export interface ExecCommandOptions extends ExecSessionOptions {
  /**
   * Soft timeout in seconds. Sends `TERM`, waits up to 2 seconds, then sends
   * `KILL` if the command is still running (failing with {@link SandboxSocketError}
   * after a 5-second post-`KILL` grace period if the remote process still does not exit).
   */
  readonly timeoutSec?: number;
}

export type ExecCommandRequest = SandboxTarget & ExecCommandOptions;

export interface ExecResult {
  readonly sessionName: string | undefined;
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;
  readonly stdoutBytes: Uint8Array;
  readonly stderrBytes: Uint8Array;
  readonly timedOut: boolean;
}

export interface FilesBinaryFrame {
  readonly reqId: number;
  readonly frameType: number;
  readonly seq: number;
  readonly payload: Uint8Array;
}

export interface SandboxFileEntry {
  readonly name: string;
  readonly size: number;
  readonly mode: number;
  readonly isDir: boolean;
  readonly modTime: string;
}

export interface ReadFileOptions {
  readonly offset?: number;
  readonly length?: number;
}

export interface WriteFileOptions {
  /** POSIX file mode sent in `write_start`. @default 0o644 */
  readonly mode?: number;
}

export type FilesOpError = SandboxSocketError | SandboxFileNotFound | SandboxFileError;

export interface FilesSessionOptions {
  /** Token scope when minting a fresh session. @default "files:read files:write" */
  readonly scope?: FilesSessionScope;
}

export type OpenFilesSessionRequest = SandboxTarget & FilesSessionOptions;

/**
 * Multiplexed-serialized `/ws/files` session. Operations share one connection
 * guarded by a 1-permit semaphore and stay pure to the wire protocol (callers
 * create parent directories explicitly with `makeDir` when needed).
 */
export interface FilesSession {
  /** Fetch metadata for a single file or directory path. */
  readonly stat: (path: string) => Effect.Effect<SandboxFileEntry, FilesOpError>;
  /** List directory entries at `path`. */
  readonly list: (path: string) => Effect.Effect<ReadonlyArray<SandboxFileEntry>, FilesOpError>;
  /** Read raw bytes from `path`, optionally bounded by `offset` and `length`. */
  readonly read: (
    path: string,
    options?: ReadFileOptions,
  ) => Effect.Effect<Uint8Array, FilesOpError>;
  /** Read `path` and decode its contents as UTF-8 text. */
  readonly readText: (
    path: string,
    options?: ReadFileOptions,
  ) => Effect.Effect<string, FilesOpError>;
  /** Write bytes or UTF-8 text to `path` in 64 KiB binary frames. */
  readonly write: (
    path: string,
    content: string | Uint8Array,
    options?: WriteFileOptions,
  ) => Effect.Effect<void, FilesOpError>;
  /** Create a directory at `path`. */
  readonly makeDir: (path: string) => Effect.Effect<void, FilesOpError>;
  /** Remove a file or empty directory at `path`. */
  readonly remove: (path: string) => Effect.Effect<void, FilesOpError>;
  /** Rename or move `oldPath` to `newPath`. */
  readonly rename: (oldPath: string, newPath: string) => Effect.Effect<void, FilesOpError>;
}

// ---------------------------------------------------------------------------
// Pure protocol & framing helpers
// ---------------------------------------------------------------------------

/** Convert an `http(s)://` base URL to `ws(s)://` without trailing slashes. */
export const toWebSocketUrl = (httpUrl: string): string =>
  httpUrl.replace(/^http/i, "ws").replace(/\/+$/, "");

/** Whether a Railway `/ws/files` error message indicates a missing path. */
export const isNotFoundMessage = (message: string): boolean => {
  const lower = message.toLowerCase();
  return (
    lower.includes("no such file or directory") ||
    lower.includes("does not exist") ||
    lower.includes("ssh_fx_no_such_file") ||
    lower.includes("not found") ||
    lower.includes("enoent")
  );
};

/** Encode a `/ws/files` binary frame with its 12-byte big-endian header. */
export const encodeFilesBinaryFrame = (frame: FilesBinaryFrame): Uint8Array => {
  const out = new Uint8Array(FILES_HEADER_BYTES + frame.payload.byteLength);
  const view = new DataView(out.buffer, out.byteOffset, out.byteLength);
  view.setUint16(0, frame.reqId & 0xffff, false);
  view.setUint16(2, frame.frameType & 0xffff, false);
  view.setUint32(4, frame.seq >>> 0, false);
  view.setUint32(8, frame.payload.byteLength >>> 0, false);
  out.set(frame.payload, FILES_HEADER_BYTES);
  return out;
};

/** Decode a `/ws/files` binary frame, or `undefined` when truncated. */
export const decodeFilesBinaryFrame = (bytes: Uint8Array): FilesBinaryFrame | undefined => {
  if (bytes.byteLength < FILES_HEADER_BYTES) return undefined;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const reqId = view.getUint16(0, false);
  const frameType = view.getUint16(2, false);
  const seq = view.getUint32(4, false);
  const payloadLen = view.getUint32(8, false);
  if (bytes.byteLength < FILES_HEADER_BYTES + payloadLen) return undefined;
  return {
    reqId,
    frameType,
    seq,
    payload: bytes.subarray(FILES_HEADER_BYTES, FILES_HEADER_BYTES + payloadLen),
  };
};

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

type Frame = Uint8Array | string;

const toBytes = (data: string | Uint8Array): Uint8Array =>
  typeof data === "string" ? textEncoder.encode(data) : data;

const concatBytes = (chunks: ReadonlyArray<Uint8Array>): Uint8Array => {
  if (chunks.length === 0) return new Uint8Array(0);
  if (chunks.length === 1) return chunks[0]!;
  let total = 0;
  for (const chunk of chunks) total += chunk.byteLength;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
};

const redactToken = (text: string, secret: string): string =>
  secret.length > 0 && text.includes(secret) ? text.replaceAll(secret, "[REDACTED]") : text;

const stripUrlQuery = (text: string): string =>
  text.replace(/(https?|wss?):\/\/[^\s"'<>?#)]+\?[^\s"'<>#)]+/gi, (match) => {
    const idx = match.indexOf("?");
    return idx >= 0 ? match.slice(0, idx) : match;
  });

const sanitizeErrorMessage = (text: string, secret: string): string =>
  redactToken(stripUrlQuery(text), secret);

const parsePositiveInt = (value: unknown, fallback: number, max: number): number =>
  typeof value === "number" && Number.isFinite(value) && value >= 1
    ? Math.min(Math.floor(value), max)
    : fallback;

const closeOf = (error: Socket.SocketError) =>
  error.reason._tag === "SocketCloseError" ? error.reason : undefined;

const socketFailure = (error: Socket.SocketError, secret: string): SandboxSocketError => {
  const close = closeOf(error);
  return new SandboxSocketError({
    message: sanitizeErrorMessage(error.message, secret),
    ...(close?.code !== undefined ? { closeCode: close.code } : {}),
    ...(close?.closeReason !== undefined
      ? { closeReason: sanitizeErrorMessage(close.closeReason, secret) }
      : {}),
  });
};

const parseJsonRecord = (text: string): Record<string, unknown> | undefined => {
  try {
    const parsed: unknown = JSON.parse(text);
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
};

const recordOf = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>) : undefined;

const extractHttpError = (
  status: number,
  text: string,
): { readonly message: string; readonly code?: string } => {
  const body = parseJsonRecord(text);
  const nested = recordOf(body?.error);
  const message =
    (typeof body?.message === "string" && body.message.length > 0 ? body.message : undefined) ??
    (typeof body?.error === "string" && body.error.length > 0 ? body.error : undefined) ??
    (typeof nested?.message === "string" && nested.message.length > 0
      ? nested.message
      : undefined) ??
    `Railway shell session request failed with HTTP ${status}`;
  const code =
    (typeof body?.code === "string" && body.code.length > 0 ? body.code : undefined) ??
    (typeof nested?.code === "string" && nested.code.length > 0 ? nested.code : undefined);
  return code !== undefined ? { message, code } : { message };
};

const openWebSocket = (
  url: string,
  protocols: ReadonlyArray<string>,
): Effect.Effect<Socket.Socket, never, Socket.WebSocketConstructor> =>
  Socket.WebSocketConstructor.use((makeWs) =>
    Socket.fromWebSocket(
      Effect.acquireRelease(
        Effect.try({
          try: () => makeWs(url, [...protocols]),
          catch: (cause) =>
            new Socket.SocketError({
              reason: new Socket.SocketOpenError({ kind: "Unknown", cause }),
            }),
        }),
        (ws) => Effect.sync(() => ws.close(1000)),
      ),
      { openTimeout: HANDSHAKE_TIMEOUT, disableReconnects: true },
    ),
  );

const dialSandboxSocket = (url: string, session: ShellSession) =>
  Effect.gen(function* () {
    const secret = Redacted.value(session.token);
    const socket = yield* openWebSocket(url, ["railway-shell", secret]);
    const reader = yield* socket.reader.pipe(Effect.mapError((err) => socketFailure(err, secret)));
    const writer = yield* socket.writer;
    const write = (frame: Frame) =>
      writer.write(frame).pipe(Effect.mapError((err) => socketFailure(err, secret)));
    return { pull: reader.pull, write, secret } as const;
  });

const sendJson = (
  write: (frame: Frame) => Effect.Effect<void, SandboxSocketError>,
  payload: unknown,
): Effect.Effect<void, SandboxSocketError> =>
  Effect.try({
    try: () => JSON.stringify(payload),
    catch: (cause) =>
      new SandboxSocketError({
        message: `Failed to serialize Railway sandbox frame: ${String(cause)}`,
      }),
  }).pipe(Effect.flatMap(write));

const resolveSession = (
  request: SandboxTarget,
  scope: ShellSessionScope,
): Effect.Effect<
  ShellSession,
  SandboxSessionError | SandboxUnauthorized,
  Credentials | HttpClient.HttpClient
> => {
  if (request.session !== undefined) {
    return Effect.succeed(request.session);
  }
  if (!request.environmentId || !request.sandboxId) {
    return Effect.fail(
      new SandboxSessionError({
        message: "Railway sandbox requires environmentId and sandboxId when session is omitted",
      }),
    );
  }
  return mintShellSession({
    environmentId: request.environmentId,
    sandboxId: request.sandboxId,
    scope,
  });
};

const parseFileEntry = (value: unknown): SandboxFileEntry | undefined => {
  const obj = recordOf(value);
  if (obj === undefined || typeof obj.name !== "string") return undefined;
  return {
    name: obj.name,
    size: typeof obj.size === "number" ? obj.size : 0,
    mode: typeof obj.mode === "number" ? obj.mode : 0,
    isDir: typeof obj.isDir === "boolean" ? obj.isDir : false,
    modTime: typeof obj.modTime === "string" ? obj.modTime : "",
  };
};

const mapFileError = (
  path: string,
  operation: string,
  message: string,
): SandboxFileNotFound | SandboxFileError =>
  isNotFoundMessage(message)
    ? new SandboxFileNotFound({ path, message })
    : new SandboxFileError({ path, operation, message });

// ---------------------------------------------------------------------------
// Ephemeral session JWT exchange
// ---------------------------------------------------------------------------

/**
 * Exchange Railway credentials for an ephemeral sandbox WebSocket JWT via
 * `POST /api/v1/shell-sessions`. The returned `token` is wrapped in `Redacted`.
 */
export const mintShellSession = (
  request: MintShellSessionRequest,
): Effect.Effect<
  ShellSession,
  SandboxSessionError | SandboxUnauthorized,
  Credentials | HttpClient.HttpClient
> =>
  Effect.gen(function* () {
    const resolve = yield* Credentials;
    const credentials = yield* resolve;
    const apiToken = Redacted.value(credentials.token).trim();
    const auth =
      apiToken.length === 0
        ? {}
        : credentials.tokenKind === "project"
          ? { "Project-Access-Token": apiToken }
          : { Authorization: `Bearer ${apiToken}` };
    const http = yield* HttpClient.HttpClient;
    const context = yield* Effect.withFiber((fiber) =>
      Effect.succeed(fiber.context as Context.Context<any>),
    );
    const url = `${credentials.apiBaseUrl.replace(/\/+$/, "")}/api/v1/shell-sessions`;
    const response = yield* Send.send(
      context,
      http,
      HttpClientRequest.post(url).pipe(
        HttpClientRequest.setHeaders({
          ...auth,
          Accept: "application/json",
        }),
        HttpClientRequest.bodyJsonUnsafe({
          environmentId: request.environmentId,
          instanceId: request.sandboxId,
          kind: "sandbox",
          scope: request.scope,
        }),
      ),
    ).pipe(
      Effect.mapError(
        (cause) =>
          new SandboxSessionError({
            message: sanitizeErrorMessage(
              `Railway shell session request failed: ${cause.message}`,
              apiToken,
            ),
          }),
      ),
    );
    const status = response.status;
    const text = yield* response.text.pipe(
      Effect.mapError(
        (cause) =>
          new SandboxSessionError({
            status,
            message: sanitizeErrorMessage(
              `Could not read Railway shell session response: ${cause.message}`,
              apiToken,
            ),
          }),
      ),
    );
    if (status === 401 || status === 403) {
      const parsedErr = extractHttpError(status, text);
      return yield* new SandboxUnauthorized({
        status,
        message: sanitizeErrorMessage(parsedErr.message, apiToken),
        ...(parsedErr.code !== undefined ? { code: redactToken(parsedErr.code, apiToken) } : {}),
      });
    }
    if (status < 200 || status >= 300) {
      const parsedErr = extractHttpError(status, text);
      return yield* new SandboxSessionError({
        status,
        message: sanitizeErrorMessage(parsedErr.message, apiToken),
        ...(parsedErr.code !== undefined ? { code: redactToken(parsedErr.code, apiToken) } : {}),
      });
    }
    const parsed = parseJsonRecord(text);
    const rawToken = typeof parsed?.token === "string" ? parsed.token : undefined;
    const baseUrl = typeof parsed?.baseUrl === "string" ? parsed.baseUrl : undefined;
    const expiresInSec =
      typeof parsed?.expiresInSec === "number" && Number.isFinite(parsed.expiresInSec)
        ? parsed.expiresInSec
        : undefined;
    if (!rawToken || !baseUrl || expiresInSec === undefined) {
      return yield* new SandboxSessionError({
        status,
        message: "Railway shell session response missing token, baseUrl, or expiresInSec",
      });
    }
    return {
      token: Redacted.make(rawToken),
      baseUrl,
      expiresInSec,
      scope: request.scope,
    } satisfies ShellSession;
  });

// ---------------------------------------------------------------------------
// /ws/exec
// ---------------------------------------------------------------------------

interface ExecCapabilities {
  readonly stdinChunks: number;
  readonly stdinChunkBytes: number;
}

/**
 * Open a scoped `/ws/exec` session on a Railway sandbox.
 *
 * Closing the ambient `Scope` closes the WebSocket cleanly without killing a
 * durable remote session (reattach later with `sessionName`).
 */
export function openExecSession(
  request: SandboxSessionTarget & ExecSessionOptions,
): Effect.Effect<ExecSession, SandboxSocketError, Scope.Scope | Socket.WebSocketConstructor>;
export function openExecSession(
  request: OpenExecSessionRequest,
): Effect.Effect<
  ExecSession,
  SandboxSocketError | SandboxSessionError | SandboxUnauthorized,
  Scope.Scope | SandboxWsContext
>;
export function openExecSession(
  request: OpenExecSessionRequest,
): Effect.Effect<
  ExecSession,
  SandboxSocketError | SandboxSessionError | SandboxUnauthorized,
  Scope.Scope | SandboxWsContext
> {
  return Effect.gen(function* () {
    const isReattach = request.command === undefined;
    if (isReattach && !request.sessionName) {
      return yield* new SandboxSocketError({
        message: "Railway exec requires either `command` or `sessionName`",
      });
    }
    if (!isReattach && request.command.length === 0) {
      return yield* new SandboxSocketError({
        message: "Railway exec `command` must be non-empty",
      });
    }

    const session = yield* resolveSession(request, "shell");
    const outerScope = yield* Scope.Scope;
    const socketScope = yield* Scope.fork(outerScope);

    const conn = yield* dialSandboxSocket(
      `${toWebSocketUrl(session.baseUrl)}/ws/exec`,
      session,
    ).pipe(
      Scope.provide(socketScope),
      Effect.onExit((exit) =>
        Exit.isFailure(exit) ? Scope.close(socketScope, exit) : Effect.void,
      ),
    );

    const output = yield* Queue.unbounded<ExecOutputChunk, SandboxSocketError | Cause.Done>();
    const stdinLock = yield* Semaphore.make(1);
    const capsReady = yield* Deferred.make<ExecCapabilities, SandboxSocketError>();
    const sessionNameDeferred = yield* Deferred.make<string | undefined>();
    const exited = yield* Deferred.make<number, SandboxSocketError>();

    let currentSessionName: string | undefined = request.sessionName;
    if (request.ephemeral === true) {
      yield* Deferred.succeed(sessionNameDeferred, undefined);
    }

    let capsReceived = false;
    let stdinChunkBytes = DEFAULT_STDIN_CHUNK_BYTES;
    let availableCredits = 0;
    let creditWaiter:
      | {
          readonly deferred: Deferred.Deferred<void, SandboxSocketError>;
          granted: boolean;
        }
      | undefined;
    let stdinClosed = false;
    let stdinFailure: SandboxSocketError | undefined;
    let remoteStdinError: SandboxSocketError | undefined;
    let settled = false;

    const failStdin = (error: SandboxSocketError) =>
      Effect.suspend(() => {
        if (stdinFailure === undefined) stdinFailure = error;
        const entry = creditWaiter;
        creditWaiter = undefined;
        return entry !== undefined
          ? Deferred.fail(entry.deferred, stdinFailure).pipe(Effect.asVoid)
          : Effect.void;
      });

    const settleFail = (error: SandboxSocketError) =>
      Effect.uninterruptible(
        Effect.suspend(() => {
          settled = true;
          return Effect.all(
            [
              Deferred.fail(capsReady, error),
              Deferred.succeed(sessionNameDeferred, currentSessionName),
              Deferred.fail(exited, error),
              Queue.fail(output, error),
              failStdin(error),
            ],
            { discard: true },
          );
        }),
      );

    const failAll = (error: SandboxSocketError) =>
      Effect.uninterruptible(
        settleFail(error).pipe(Effect.andThen(Scope.close(socketScope, Exit.void))),
      );

    const finish = (exitCode: number) =>
      Effect.uninterruptible(
        Effect.gen(function* () {
          settled = true;
          const waitSettlement =
            request.stdin !== undefined && remoteStdinError !== undefined
              ? Deferred.fail(exited, remoteStdinError)
              : Deferred.succeed(exited, exitCode);
          yield* Effect.all(
            [
              Deferred.fail(
                capsReady,
                new SandboxSocketError({
                  message: "Railway exec session ended before exec_capabilities",
                }),
              ),
              Deferred.succeed(sessionNameDeferred, currentSessionName),
              waitSettlement,
              Queue.end(output),
              failStdin(new SandboxSocketError({ message: "Railway exec session exited" })),
            ],
            { discard: true },
          );
          yield* Scope.close(socketScope, Exit.void);
        }),
      );

    yield* Scope.addFinalizer(
      socketScope,
      Effect.suspend(() =>
        settled
          ? Effect.void
          : settleFail(new SandboxSocketError({ message: "Railway exec session detached" })),
      ),
    );

    const grantCredits = (count: number): Effect.Effect<void> =>
      Effect.suspend(() => {
        if (count <= 0 || stdinFailure !== undefined) return Effect.void;
        availableCredits = Math.min(availableCredits + count, MAX_STDIN_CREDITS);
        const entry = creditWaiter;
        if (entry !== undefined && availableCredits > 0) {
          creditWaiter = undefined;
          availableCredits -= 1;
          entry.granted = true;
          return Deferred.succeed(entry.deferred, undefined).pipe(Effect.asVoid);
        }
        return Effect.void;
      });

    const acquireCredit: Effect.Effect<void, SandboxSocketError> = Effect.suspend(() => {
      if (stdinFailure !== undefined) return Effect.fail(stdinFailure);
      if (availableCredits > 0) {
        availableCredits -= 1;
        return Effect.void;
      }
      return Deferred.make<void, SandboxSocketError>().pipe(
        Effect.flatMap((waiter) =>
          Effect.suspend(() => {
            if (stdinFailure !== undefined) return Effect.fail(stdinFailure);
            if (availableCredits > 0) {
              availableCredits -= 1;
              return Effect.void;
            }
            const entry = { deferred: waiter, granted: false };
            creditWaiter = entry;
            return Deferred.await(waiter).pipe(
              Effect.onInterrupt(() =>
                Effect.sync(() => {
                  if (creditWaiter === entry) {
                    creditWaiter = undefined;
                  } else if (entry.granted && stdinFailure === undefined) {
                    availableCredits = Math.min(availableCredits + 1, MAX_STDIN_CREDITS);
                  }
                }),
              ),
            );
          }),
        ),
      );
    });

    const readerFiber = yield* Effect.gen(function* () {
      while (true) {
        const pulled = yield* Effect.result(conn.pull);
        if (pulled._tag === "Failure") {
          if (!settled) {
            yield* failAll(socketFailure(pulled.failure, conn.secret));
          }
          return;
        }
        for (const frame of pulled.success) {
          if (typeof frame === "string") {
            const msg = parseJsonRecord(frame);
            const data = recordOf(msg?.data);
            switch (msg?.type) {
              case "exec_capabilities": {
                if (capsReceived) break;
                capsReceived = true;
                const chunks = parsePositiveInt(
                  data?.stdin_chunks,
                  DEFAULT_STDIN_CHUNKS,
                  MAX_STDIN_CREDITS,
                );
                const chunkBytes = parsePositiveInt(
                  data?.stdin_chunk_bytes,
                  DEFAULT_STDIN_CHUNK_BYTES,
                  MAX_STDIN_CHUNK_BYTES,
                );
                stdinChunkBytes = chunkBytes;
                yield* grantCredits(chunks);
                yield* Deferred.succeed(capsReady, {
                  stdinChunks: chunks,
                  stdinChunkBytes: chunkBytes,
                });
                break;
              }
              case "exec_started":
                break;
              case "durable_session": {
                if (
                  typeof data?.durable_session_name === "string" &&
                  data.durable_session_name.length > 0
                ) {
                  currentSessionName = data.durable_session_name;
                  yield* Deferred.succeed(sessionNameDeferred, data.durable_session_name);
                }
                break;
              }
              case "stdin_credit": {
                const granted = parsePositiveInt(data?.chunks, 0, MAX_STDIN_CREDITS);
                if (granted > 0) {
                  yield* grantCredits(granted);
                }
                break;
              }
              case "stdin_error": {
                const rawMessage =
                  typeof data?.message === "string" && data.message.length > 0
                    ? data.message
                    : "Railway exec stdin error";
                const error = new SandboxSocketError({
                  message: sanitizeErrorMessage(rawMessage, conn.secret),
                });
                if (remoteStdinError === undefined) remoteStdinError = error;
                yield* failStdin(error);
                if (request.stdin !== undefined) {
                  yield* failAll(error);
                  return;
                }
                break;
              }
              case "exit": {
                const code = typeof data?.exit_code === "number" ? data.exit_code : 0;
                yield* finish(code);
                return;
              }
              case "error": {
                const rawMessage =
                  typeof data?.message === "string" && data.message.length > 0
                    ? data.message
                    : typeof msg.message === "string" && msg.message.length > 0
                      ? msg.message
                      : "Railway exec remote error";
                const rawCode = typeof data?.code === "string" ? data.code : undefined;
                yield* failAll(
                  new SandboxSocketError({
                    message: sanitizeErrorMessage(rawMessage, conn.secret),
                    ...(rawCode !== undefined ? { code: redactToken(rawCode, conn.secret) } : {}),
                  }),
                );
                return;
              }
              default:
                break;
            }
            continue;
          }
          if (frame.byteLength === 0) continue;
          const tag = frame[0];
          if (tag === STREAM_STDOUT) {
            yield* Queue.offer(output, { stream: "stdout", data: frame.subarray(1) });
          } else if (tag === STREAM_STDERR) {
            yield* Queue.offer(output, { stream: "stderr", data: frame.subarray(1) });
          }
        }
      }
    }).pipe(Effect.ensuring(Scope.close(socketScope, Exit.void)), Effect.forkScoped);

    yield* Effect.gen(function* () {
      yield* sendJson(conn.write, { type: "exec_hello" });
      yield* Deferred.await(capsReady).pipe(
        Effect.timeoutOrElse({
          duration: HANDSHAKE_TIMEOUT,
          orElse: () =>
            Effect.fail(
              new SandboxSocketError({
                message: "Timed out waiting for Railway exec_capabilities",
              }),
            ),
        }),
      );
      const initData: Record<string, unknown> = {
        command: isReattach ? ":" : request.command,
      };
      if (!isReattach) {
        if (request.cwd !== undefined) initData.cwd = request.cwd;
        if (request.env !== undefined) initData.env = request.env;
      }
      if (request.sessionName !== undefined) {
        initData.durable_session_name = request.sessionName;
      }
      if (request.resumeFromLastRead !== undefined) {
        initData.resume_from_last_read = request.resumeFromLastRead;
      }
      if (request.ephemeral !== undefined) {
        initData.ephemeral = request.ephemeral;
      }
      yield* sendJson(conn.write, { type: "init_exec", data: initData });
    }).pipe(
      Effect.onExit((exit) =>
        Exit.isFailure(exit)
          ? Effect.all([Fiber.interrupt(readerFiber), Scope.close(socketScope, exit)], {
              discard: true,
            })
          : Effect.void,
      ),
    );

    const checkStdinFailure = (): Effect.Effect<void, SandboxSocketError> =>
      Effect.suspend(() => (stdinFailure !== undefined ? Effect.fail(stdinFailure) : Effect.void));

    const writeStdin = (data: string | Uint8Array): Effect.Effect<void, SandboxSocketError> =>
      stdinLock.withPermit(
        Effect.gen(function* () {
          yield* checkStdinFailure();
          if (stdinClosed) {
            return yield* new SandboxSocketError({ message: "Railway exec stdin is closed" });
          }
          const bytes = toBytes(data);
          if (bytes.byteLength === 0) return;
          for (let offset = 0; offset < bytes.byteLength; offset += stdinChunkBytes) {
            yield* Effect.uninterruptibleMask((restore) =>
              Effect.gen(function* () {
                yield* checkStdinFailure();
                yield* restore(acquireCredit);
                yield* checkStdinFailure();
                const slice = bytes.subarray(
                  offset,
                  Math.min(offset + stdinChunkBytes, bytes.byteLength),
                );
                const frame = new Uint8Array(1 + slice.byteLength);
                frame[0] = STREAM_STDIN;
                frame.set(slice, 1);
                yield* conn.write(frame);
              }),
            );
          }
        }),
      );

    const closeStdin: Effect.Effect<void, SandboxSocketError> = stdinLock.withPermit(
      Effect.gen(function* () {
        yield* checkStdinFailure();
        if (stdinClosed) return;
        yield* sendJson(conn.write, { type: "stdin_close" });
        stdinClosed = true;
      }),
    );

    const awaitSessionReady = Deferred.await(sessionNameDeferred).pipe(
      Effect.timeoutOrElse({
        duration: SESSION_NAME_TIMEOUT,
        orElse: () => Effect.sync(() => currentSessionName),
      }),
    );

    const signal = (sig: ExecSignal): Effect.Effect<void, SandboxSocketError> =>
      Effect.gen(function* () {
        if (isReattach && !settled) {
          yield* awaitSessionReady;
        }
        yield* sendJson(conn.write, { type: "signal", data: { signal: sig } });
      });

    if (request.stdin !== undefined) {
      const initialStdin = request.stdin;
      // Remote commands may exit before reading all stdin; remote `stdin_error`
      // frames are surfaced via `wait`, and `closeStdin` still runs if alive.
      yield* writeStdin(initialStdin).pipe(
        Effect.ensuring(
          Effect.suspend(() => (settled ? Effect.void : closeStdin.pipe(Effect.ignore))),
        ),
        Effect.ignore,
        Effect.forkScoped,
      );
    }

    return {
      sessionName: awaitSessionReady,
      output: Stream.fromQueue(output),
      writeStdin,
      closeStdin,
      signal,
      wait: Deferred.await(exited),
    } satisfies ExecSession;
  });
}

/**
 * Run a command to completion over `/ws/exec`, collecting stdout/stderr and
 * enforcing an optional soft timeout (`TERM`, then `KILL` after 2 seconds,
 * failing with {@link SandboxSocketError} after a 5-second post-`KILL` grace
 * period if the remote process still does not exit).
 */
export function execCommand(
  request: SandboxSessionTarget & ExecCommandOptions,
): Effect.Effect<ExecResult, SandboxSocketError, Socket.WebSocketConstructor>;
export function execCommand(
  request: ExecCommandRequest,
): Effect.Effect<
  ExecResult,
  SandboxSocketError | SandboxSessionError | SandboxUnauthorized,
  SandboxWsContext
>;
export function execCommand(
  request: ExecCommandRequest,
): Effect.Effect<
  ExecResult,
  SandboxSocketError | SandboxSessionError | SandboxUnauthorized,
  SandboxWsContext
> {
  return Effect.scoped(
    Effect.gen(function* () {
      if (
        request.timeoutSec !== undefined &&
        (!Number.isFinite(request.timeoutSec) || request.timeoutSec <= 0)
      ) {
        return yield* new SandboxSocketError({
          message: "Railway exec `timeoutSec` must be a positive finite number",
        });
      }

      const { timeoutSec, ...openRequest } = request;
      const session = yield* openExecSession(openRequest);

      const stdoutChunks: Array<Uint8Array> = [];
      const stderrChunks: Array<Uint8Array> = [];
      const outputFiber = yield* Stream.runForEach(session.output, (chunk) =>
        Effect.sync(() => {
          if (chunk.stream === "stdout") stdoutChunks.push(chunk.data);
          else stderrChunks.push(chunk.data);
        }),
      ).pipe(Effect.forkScoped);

      if (request.stdin === undefined && request.command !== undefined) {
        // Close stdin for non-interactive commands so readers awaiting EOF do not hang.
        yield* session.closeStdin.pipe(Effect.ignore, Effect.forkScoped);
      }

      let completed = false;
      let timedOut = false;
      const waitEffect = session.wait.pipe(
        Effect.tap(() =>
          Effect.sync(() => {
            completed = true;
          }),
        ),
      );

      const exitCode =
        timeoutSec !== undefined
          ? yield* Effect.raceFirst(
              waitEffect,
              Effect.gen(function* () {
                yield* Effect.sleep(Duration.seconds(timeoutSec));
                if (completed) return yield* Effect.never;
                const termSent = yield* Effect.result(session.signal("TERM"));
                if (termSent._tag === "Failure") return yield* Effect.never;
                timedOut = true;
                yield* Effect.sleep(TERM_TO_KILL_DELAY);
                if (completed) return yield* Effect.never;
                // Escalate to KILL if still alive; ignore send error if already closed.
                yield* session.signal("KILL").pipe(Effect.ignore);
                yield* Effect.sleep(POST_KILL_GRACE_TIMEOUT);
                if (completed) return yield* Effect.never;
                return yield* new SandboxSocketError({
                  message: `Railway exec did not exit after TERM and KILL (timeoutSec=${timeoutSec})`,
                });
              }),
            )
          : yield* waitEffect;

      // Drain remaining buffered output frames emitted before `exit`.
      yield* Fiber.join(outputFiber);

      const stdoutBytes = concatBytes(stdoutChunks);
      const stderrBytes = concatBytes(stderrChunks);
      const sessionName = yield* session.sessionName;
      return {
        sessionName,
        exitCode,
        stdout: textDecoder.decode(stdoutBytes),
        stderr: textDecoder.decode(stderrBytes),
        stdoutBytes,
        stderrBytes,
        timedOut,
      } satisfies ExecResult;
    }),
  );
}

// ---------------------------------------------------------------------------
// /ws/files
// ---------------------------------------------------------------------------

interface PendingFilesOp {
  readonly reqId: number;
  readonly idStr: string;
  readonly onText: (msg: Record<string, unknown>) => Effect.Effect<void>;
  readonly onBinary: (frame: FilesBinaryFrame) => Effect.Effect<void>;
  readonly onAbort: (error: SandboxSocketError) => Effect.Effect<void>;
}

/**
 * Open a scoped `/ws/files` session on a Railway sandbox.
 *
 * Operations are serialized over the connection with a 1-permit semaphore.
 */
export function openFilesSession(
  request: SandboxSessionTarget & FilesSessionOptions,
): Effect.Effect<FilesSession, SandboxSocketError, Scope.Scope | Socket.WebSocketConstructor>;
export function openFilesSession(
  request: OpenFilesSessionRequest,
): Effect.Effect<
  FilesSession,
  SandboxSocketError | SandboxSessionError | SandboxUnauthorized,
  Scope.Scope | SandboxWsContext
>;
export function openFilesSession(
  request: OpenFilesSessionRequest,
): Effect.Effect<
  FilesSession,
  SandboxSocketError | SandboxSessionError | SandboxUnauthorized,
  Scope.Scope | SandboxWsContext
> {
  return Effect.gen(function* () {
    const scope = request.scope ?? "files:read files:write";
    const session = yield* resolveSession(request, scope);
    const outerScope = yield* Scope.Scope;
    const socketScope = yield* Scope.fork(outerScope);

    const conn = yield* dialSandboxSocket(
      `${toWebSocketUrl(session.baseUrl)}/ws/files`,
      session,
    ).pipe(
      Scope.provide(socketScope),
      Effect.onExit((exit) =>
        Exit.isFailure(exit) ? Scope.close(socketScope, exit) : Effect.void,
      ),
    );

    const lock = yield* Semaphore.make(1);
    let nextReqId = 0;
    let fatalError: SandboxSocketError | undefined;
    let pending: PendingFilesOp | undefined;

    const abortConnection = (error: SandboxSocketError) =>
      Effect.uninterruptible(
        Effect.suspend(() => {
          if (fatalError === undefined) fatalError = error;
          const firstError = fatalError;
          const active = pending;
          pending = undefined;
          return active !== undefined ? active.onAbort(firstError) : Effect.void;
        }),
      );

    yield* Scope.addFinalizer(
      socketScope,
      abortConnection(new SandboxSocketError({ message: "Railway files session closed" })),
    );

    yield* Effect.gen(function* () {
      while (true) {
        const pulled = yield* Effect.result(conn.pull);
        if (pulled._tag === "Failure") {
          yield* abortConnection(socketFailure(pulled.failure, conn.secret));
          return;
        }
        for (const frame of pulled.success) {
          if (typeof frame === "string") {
            const msg = parseJsonRecord(frame);
            if (msg === undefined) continue;
            const active = pending;
            if (active === undefined) continue;
            if (msg.id === undefined || String(msg.id) === active.idStr) {
              yield* active.onText(msg);
            }
            continue;
          }
          const decoded = decodeFilesBinaryFrame(frame);
          const active = pending;
          if (decoded === undefined) {
            if (active !== undefined) {
              yield* active.onAbort(
                new SandboxSocketError({ message: "Malformed Railway files binary frame" }),
              );
            }
            continue;
          }
          if (active !== undefined && decoded.reqId === active.reqId) {
            yield* active.onBinary(decoded);
          }
        }
      }
    }).pipe(Effect.ensuring(Scope.close(socketScope, Exit.void)), Effect.forkScoped);

    const allocReqId = () => {
      nextReqId = (nextReqId % MAX_FILES_REQ_ID) + 1;
      return { reqId: nextReqId, idStr: String(nextReqId) } as const;
    };

    const registerPending = (op: PendingFilesOp): Effect.Effect<void, SandboxSocketError> =>
      Effect.suspend(() => {
        if (fatalError !== undefined) return Effect.fail(fatalError);
        pending = op;
        return Effect.void;
      });

    const runSerialized = <A>(
      run: (reqId: number, idStr: string) => Effect.Effect<A, FilesOpError>,
    ): Effect.Effect<A, FilesOpError> =>
      lock.withPermit(
        Effect.gen(function* () {
          if (fatalError !== undefined) return yield* fatalError;
          const { reqId, idStr } = allocReqId();
          return yield* run(reqId, idStr).pipe(
            Effect.ensuring(
              Effect.sync(() => {
                if (pending?.reqId === reqId) pending = undefined;
              }),
            ),
          );
        }),
      );

    const textMessageError = (msg: Record<string, unknown>, path: string, operation: string) => {
      const data = recordOf(msg.data);
      const rawMessage =
        typeof data?.message === "string" && data.message.length > 0
          ? data.message
          : typeof msg.message === "string" && msg.message.length > 0
            ? msg.message
            : `Railway files ${operation} failed`;
      return mapFileError(path, operation, sanitizeErrorMessage(rawMessage, conn.secret));
    };

    const runSimpleTextOp = <A>(
      type: string,
      data: Record<string, unknown>,
      path: string,
      operation: string,
      expectedType: string,
      decode: (msg: Record<string, unknown>) => A | undefined,
    ): Effect.Effect<A, FilesOpError> =>
      runSerialized((reqId, idStr) =>
        Effect.gen(function* () {
          const done = yield* Deferred.make<A, FilesOpError>();
          yield* registerPending({
            reqId,
            idStr,
            onText: (msg) => {
              if (msg.type === "error") {
                return Deferred.fail(done, textMessageError(msg, path, operation)).pipe(
                  Effect.asVoid,
                );
              }
              if (msg.type === expectedType) {
                const value = decode(msg);
                return value !== undefined
                  ? Deferred.succeed(done, value).pipe(Effect.asVoid)
                  : Deferred.fail(
                      done,
                      new SandboxFileError({
                        path,
                        operation,
                        message: `Unexpected Railway files ${expectedType} payload`,
                      }),
                    ).pipe(Effect.asVoid);
              }
              return Effect.void;
            },
            onBinary: () => Effect.void,
            onAbort: (error) => Deferred.fail(done, error).pipe(Effect.asVoid),
          });
          yield* sendJson(conn.write, { type, id: idStr, data });
          return yield* Deferred.await(done);
        }),
      );

    const stat = (path: string): Effect.Effect<SandboxFileEntry, FilesOpError> =>
      runSimpleTextOp("stat", { path }, path, "stat", "stat_result", (msg) =>
        parseFileEntry(msg.data),
      );

    const list = (path: string): Effect.Effect<ReadonlyArray<SandboxFileEntry>, FilesOpError> =>
      runSimpleTextOp("ls", { path }, path, "list", "ls_result", (msg) => {
        const data = recordOf(msg.data);
        if (data === undefined) return undefined;
        if (data.entries === null || data.entries === undefined) return [];
        if (!Array.isArray(data.entries)) return undefined;
        const entries: Array<SandboxFileEntry> = [];
        for (const item of data.entries) {
          const entry = parseFileEntry(item);
          if (entry === undefined) return undefined;
          entries.push(entry);
        }
        return entries;
      });

    const runAckOp = (
      type: string,
      data: Record<string, unknown>,
      path: string,
      operation: string,
    ): Effect.Effect<void, FilesOpError> =>
      runSimpleTextOp(type, data, path, operation, "ok", () => true).pipe(Effect.asVoid);

    const makeDir = (path: string): Effect.Effect<void, FilesOpError> =>
      runAckOp("mkdir", { path }, path, "makeDir");

    const remove = (path: string): Effect.Effect<void, FilesOpError> =>
      runAckOp("rm", { path }, path, "remove");

    const rename = (oldPath: string, newPath: string): Effect.Effect<void, FilesOpError> =>
      runAckOp("rename", { old: oldPath, new: newPath }, oldPath, "rename");

    const read = (
      path: string,
      options?: ReadFileOptions,
    ): Effect.Effect<Uint8Array, FilesOpError> =>
      Effect.gen(function* () {
        if (
          options?.offset !== undefined &&
          (!Number.isSafeInteger(options.offset) || options.offset < 0)
        ) {
          return yield* new SandboxFileError({
            path,
            operation: "read",
            message: "Read offset must be a non-negative safe integer",
          });
        }
        if (
          options?.length !== undefined &&
          (!Number.isSafeInteger(options.length) || options.length < 0)
        ) {
          return yield* new SandboxFileError({
            path,
            operation: "read",
            message: "Read length must be a non-negative safe integer",
          });
        }
        return yield* runSerialized((reqId, idStr) =>
          Effect.gen(function* () {
            const chunks: Array<Uint8Array> = [];
            const done = yield* Deferred.make<Uint8Array, FilesOpError>();
            yield* registerPending({
              reqId,
              idStr,
              onText: (msg) =>
                msg.type === "error"
                  ? Deferred.fail(done, textMessageError(msg, path, "read")).pipe(Effect.asVoid)
                  : Effect.void,
              onBinary: (frame) => {
                if (frame.frameType === FRAME_READ_CHUNK) {
                  if (frame.payload.byteLength > 0) chunks.push(frame.payload);
                  return Effect.void;
                }
                if (frame.frameType === FRAME_READ_END) {
                  if (frame.payload.byteLength > 0) chunks.push(frame.payload);
                  return Deferred.succeed(done, concatBytes(chunks)).pipe(Effect.asVoid);
                }
                return Effect.void;
              },
              onAbort: (error) => Deferred.fail(done, error).pipe(Effect.asVoid),
            });
            const data: Record<string, unknown> = { path };
            if (options?.offset !== undefined) data.offset = options.offset;
            if (options?.length !== undefined) data.length = options.length;
            yield* sendJson(conn.write, { type: "read", id: idStr, data });
            return yield* Deferred.await(done);
          }),
        );
      });

    const readText = (
      path: string,
      options?: ReadFileOptions,
    ): Effect.Effect<string, FilesOpError> =>
      Effect.map(read(path, options), (bytes) => textDecoder.decode(bytes));

    const write = (
      path: string,
      content: string | Uint8Array,
      options?: WriteFileOptions,
    ): Effect.Effect<void, FilesOpError> =>
      Effect.gen(function* () {
        const mode = options?.mode ?? DEFAULT_FILE_MODE;
        if (!Number.isSafeInteger(mode) || mode < 0) {
          return yield* new SandboxFileError({
            path,
            operation: "write",
            message: "Write mode must be a non-negative safe integer",
          });
        }
        return yield* runSerialized((reqId, idStr) =>
          Effect.gen(function* () {
            const bytes = toBytes(content);
            const writeReady = yield* Deferred.make<void, FilesOpError>();
            const done = yield* Deferred.make<void, FilesOpError>();
            let aborted = false;
            let writeStarted = false;
            let writeSettled = false;

            const failBoth = (error: FilesOpError) =>
              Effect.suspend(() => {
                aborted = true;
                writeSettled = true;
                return Effect.all([Deferred.fail(writeReady, error), Deferred.fail(done, error)], {
                  discard: true,
                });
              });

            yield* registerPending({
              reqId,
              idStr,
              onText: (msg) => {
                if (msg.type === "error") {
                  return failBoth(textMessageError(msg, path, "write"));
                }
                if (msg.type === "write_ready") {
                  return Deferred.succeed(writeReady, undefined).pipe(Effect.asVoid);
                }
                if (msg.type === "ok") {
                  writeSettled = true;
                  return Deferred.succeed(done, undefined).pipe(Effect.asVoid);
                }
                return Effect.void;
              },
              onBinary: () => Effect.void,
              onAbort: (error) => failBoth(error),
            });

            return yield* Effect.gen(function* () {
              writeStarted = true;
              yield* sendJson(conn.write, {
                type: "write_start",
                id: idStr,
                data: { path, mode, size: bytes.byteLength },
              });
              yield* Deferred.await(writeReady);

              if (bytes.byteLength === 0) {
                if (!aborted) {
                  yield* conn.write(
                    encodeFilesBinaryFrame({
                      reqId,
                      frameType: FRAME_WRITE_END,
                      seq: 0,
                      payload: new Uint8Array(0),
                    }),
                  );
                }
              } else {
                let seq = 0;
                for (let offset = 0; offset < bytes.byteLength; offset += FILES_CHUNK_BYTES) {
                  if (aborted) break;
                  const end = Math.min(offset + FILES_CHUNK_BYTES, bytes.byteLength);
                  const isLast = end >= bytes.byteLength;
                  yield* conn.write(
                    encodeFilesBinaryFrame({
                      reqId,
                      frameType: isLast ? FRAME_WRITE_END : FRAME_WRITE_CHUNK,
                      seq,
                      payload: bytes.subarray(offset, end),
                    }),
                  );
                  seq += 1;
                }
              }

              return yield* Deferred.await(done);
            }).pipe(
              Effect.onInterrupt(() =>
                writeStarted && !writeSettled
                  ? Effect.uninterruptible(
                      Effect.all(
                        [
                          abortConnection(
                            new SandboxSocketError({
                              message: "Railway files write interrupted mid-upload; session closed",
                            }),
                          ),
                          Scope.close(socketScope, Exit.void),
                        ],
                        { discard: true },
                      ),
                    )
                  : Effect.void,
              ),
            );
          }),
        );
      });

    return {
      stat,
      list,
      read,
      readText,
      write,
      makeDir,
      remove,
      rename,
    } satisfies FilesSession;
  });
}
