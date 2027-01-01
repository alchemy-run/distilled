/**
 * Scoped PTY and VNC connections. Both use the caller's API key in the
 * WebSocket handshake and dial exactly once; neither is a REST response.
 */

import { encodeLabel, InvalidInput } from "@distilled.cloud/core/protocol-http";
import * as S from "@distilled.cloud/core/schema-lite-typed";
import {
  closeOf,
  openWebSocket,
  toWebSocketUrl,
  type Frame,
} from "@distilled.cloud/core/websocket";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Predicate from "effect/Predicate";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import * as Scope from "effect/Scope";
import type * as Socket from "effect/socket/Socket";
import { Credentials } from "./credentials.ts";

/** A refused handshake, failed connection or unexpected WebSocket frame. */
export class InstaboxSocketError
  extends /*@__PURE__*/ S.TaggedError<InstaboxSocketError>()("InstaboxSocketError", {
    message: S.String,
    closeCode: /*@__PURE__*/ S.optional(S.Number),
  }) {}

const columns = /*@__PURE__*/ Schema.Int.check(Schema.isBetween({ minimum: 10, maximum: 1000 }));
const rows = /*@__PURE__*/ Schema.Int.check(Schema.isBetween({ minimum: 4, maximum: 500 }));
const terminalRequest = /*@__PURE__*/ Schema.Struct({
  id: Schema.String,
  cols: Schema.optional(columns),
  rows: Schema.optional(rows),
  session: Schema.optional(Schema.String.check(Schema.isPattern(/^[a-z0-9-]{1,32}$/))),
  wake: Schema.optional(Schema.Literal("0")),
  restart: Schema.optional(Schema.Literal("1")),
});
const vncRequest = /*@__PURE__*/ Schema.Struct({ id: Schema.String });

export type TerminalRequest = typeof terminalRequest.Type;
export type VncRequest = typeof vncRequest.Type;

const terminalControl = /*@__PURE__*/ Schema.fromJsonString(
  Schema.Union([
    Schema.Struct({
      type: Schema.Literal("session"),
      session: Schema.String,
      persistent: Schema.Boolean,
    }),
    Schema.Struct({ type: Schema.Literal("exit"), code: Schema.Int }),
    Schema.Struct({ type: Schema.Literal("taken") }),
    Schema.Struct({
      type: Schema.Literal("error"),
      message: Schema.RedactedFromValue(Schema.String),
    }),
  ]),
);
const resizeControl = /*@__PURE__*/ Schema.fromJsonString(
  Schema.Struct({ type: Schema.Literal("resize"), cols: columns, rows }),
);

/** Documented server controls; error text is kept redacted. */
export type TerminalControl = typeof terminalControl.Type;
export type TerminalFrame = Uint8Array | TerminalControl;

type WriteError = InstaboxSocketError | InvalidInput;
type OpenError = InstaboxSocketError | InvalidInput;
type Requirements = Credentials | Socket.WebSocketConstructor | Scope.Scope;

export interface TerminalConnection {
  /** Pull one batch of terminal bytes and server controls, in order. One reader at a time. */
  readonly pull: Effect.Effect<ReadonlyArray<TerminalFrame>, InstaboxSocketError>;
  /** Queue terminal input as a binary frame. */
  readonly write: (data: Uint8Array) => Effect.Effect<void, WriteError>;
  readonly resize: (cols: number, rows: number) => Effect.Effect<void, WriteError>;
  /** Release this viewer connection. The persistent shell keeps running. */
  readonly close: Effect.Effect<void>;
}

export interface VncConnection {
  /** Raw RFB bytes in frame order. One reader at a time. */
  readonly pull: Effect.Effect<ReadonlyArray<Uint8Array>, InstaboxSocketError>;
  readonly write: (data: Uint8Array) => Effect.Effect<void, WriteError>;
  readonly close: Effect.Effect<void>;
}

interface Connection {
  readonly pull: Effect.Effect<ReadonlyArray<Frame>, InstaboxSocketError>;
  readonly write: (frame: Frame) => Effect.Effect<void, InstaboxSocketError>;
  readonly close: Effect.Effect<void>;
}

const invalid = (member: string, message: string) => new InvalidInput({ member, message });

const socketError = (error: Socket.SocketError): InstaboxSocketError => {
  const closeCode = closeOf(error)?.code;
  return new InstaboxSocketError({
    message: "Instabox WebSocket failed",
    ...(closeCode === undefined ? {} : { closeCode }),
  });
};

const closedError = () =>
  new InstaboxSocketError({ message: "Instabox WebSocket connection is closed" });

/** A child scope closes a failed acquisition immediately, even if its caller catches it. */
const connect = (
  id: string,
  path: "terminal" | "vnc",
  query = "",
): Effect.Effect<Connection, OpenError, Requirements> =>
  Effect.gen(function* () {
    const label = yield* encodeLabel("id", id).pipe(
      Effect.mapError(() => invalid("id", "Invalid Instabox machine path label")),
    );
    const credentials = yield* Effect.flatten(Credentials);
    const key = yield* Effect.try({
      try: () => Redacted.value(credentials.apiKey),
      catch: () =>
        new InstaboxSocketError({ message: "Instabox WebSocket credentials unavailable" }),
    });
    const url = `${toWebSocketUrl(credentials.apiBaseUrl)}/v1/machines/${label}/${path}${query === "" ? "" : `?${query}`}`;
    const parent = yield* Scope.Scope;
    return yield* Effect.acquireUseRelease(
      Scope.fork(parent, "sequential"),
      (child) =>
        Effect.gen(function* () {
          const socket = yield* openWebSocket(url, { headers: { "X-API-Key": key } }).pipe(
            Scope.provide(child),
            Effect.mapError(socketError),
          );
          let terminal: InstaboxSocketError | undefined;
          yield* Scope.addFinalizer(
            child,
            Effect.sync(() => {
              terminal ??= closedError();
            }),
          );
          const release = (error: InstaboxSocketError) =>
            Effect.suspend(() => {
              terminal ??= error;
              return Scope.close(child, Exit.fail(error));
            });
          const pull = Effect.suspend(() =>
            terminal !== undefined
              ? Effect.fail(terminal)
              : socket.pull.pipe(Effect.mapError(socketError), Effect.tapError(release)),
          );
          const write = (frame: Frame) =>
            Effect.suspend(() =>
              terminal !== undefined
                ? Effect.fail(terminal)
                : socket.write(frame).pipe(Effect.mapError(socketError), Effect.tapError(release)),
            );
          const close = Effect.suspend(() => {
            terminal ??= closedError();
            return Scope.close(child, Exit.void);
          });
          return { pull, write, close };
        }),
      (child, exit) => (Exit.isFailure(exit) ? Scope.close(child, exit) : Effect.void),
    );
  });

const writeBytes =
  (connection: Connection) =>
  (data: Uint8Array): Effect.Effect<void, WriteError> =>
    Predicate.isUint8Array(data)
      ? connection.write(data)
      : Effect.fail(invalid("data", "WebSocket input must be binary bytes"));

const terminalFrame = (frame: Frame): Effect.Effect<TerminalFrame, InstaboxSocketError> =>
  typeof frame === "string"
    ? Schema.decodeUnknownEffect(terminalControl)(frame).pipe(
        Effect.mapError(
          () => new InstaboxSocketError({ message: "Invalid Instabox terminal control" }),
        ),
      )
    : Effect.succeed(frame);

/**
 * Attach to a terminal using the Node or Bun WebSocket constructor.
 * Absent options retain the server defaults. Explicit wake="0" prevents an
 * idle-suspended sandbox from waking; restart="1" replaces the persistent shell.
 * Scope release disconnects the viewer, not the shell.
 */
export const openTerminal = (
  input: TerminalRequest,
): Effect.Effect<TerminalConnection, OpenError, Requirements> =>
  Effect.gen(function* () {
    const request = yield* Schema.decodeUnknownEffect(terminalRequest)(input).pipe(
      Effect.mapError(() => invalid("input", "Invalid Instabox terminal connection options")),
    );
    const query = new URLSearchParams();
    if (request.cols !== undefined) query.set("cols", String(request.cols));
    if (request.rows !== undefined) query.set("rows", String(request.rows));
    if (request.session !== undefined) query.set("session", request.session);
    if (request.wake !== undefined) query.set("wake", request.wake);
    if (request.restart !== undefined) query.set("restart", request.restart);
    const connection = yield* connect(request.id, "terminal", query.toString());
    return {
      pull: connection.pull.pipe(
        Effect.flatMap((frames) => Effect.forEach(frames, terminalFrame)),
        Effect.tapError(() => connection.close),
      ),
      write: writeBytes(connection),
      resize: (cols, rows) =>
        Schema.encodeEffect(resizeControl)({ type: "resize", cols, rows }).pipe(
          Effect.mapError(() => invalid("resize", "Invalid Instabox terminal dimensions")),
          Effect.flatMap(connection.write),
        ),
      close: connection.close,
    };
  });

/** Open the API-key-authenticated binary VNC connection; no RFB implementation. */
export const openVnc = (input: VncRequest): Effect.Effect<VncConnection, OpenError, Requirements> =>
  Effect.gen(function* () {
    const request = yield* Schema.decodeUnknownEffect(vncRequest)(input).pipe(
      Effect.mapError(() => invalid("input", "Invalid Instabox VNC connection options")),
    );
    const connection = yield* connect(request.id, "vnc");
    return {
      pull: connection.pull.pipe(
        Effect.flatMap((frames) =>
          Effect.forEach(frames, (frame) =>
            typeof frame === "string"
              ? Effect.fail(
                  new InstaboxSocketError({ message: "Expected a binary Instabox VNC frame" }),
                )
              : Effect.succeed(frame),
          ),
        ),
        Effect.tapError(() => connection.close),
      ),
      write: writeBytes(connection),
      close: connection.close,
    };
  });
