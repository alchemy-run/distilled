/**
 * A sandbox's terminal and desktop, and an Orca tunnel, over WebSockets. A
 * connection closes with the scope it was opened in, and never reconnects.
 * Needs a `Socket.WebSocketConstructor`; `openTerminal` and `openVnc`
 * send handshake headers, which only Node and Bun can do.
 */

import { encodeLabel, type InvalidInput } from "@distilled.cloud/core/protocol-http";
import * as S from "@distilled.cloud/core/schema-lite-typed";
import {
  closeOf,
  openWebSocket,
  toWebSocketUrl,
  type Frame,
  type WebSocketOptions,
} from "@distilled.cloud/core/websocket";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import type * as Socket from "effect/socket/Socket";
import { ApiBaseUrl, Credentials } from "./credentials.ts";
import { authHeaders } from "./protocol.ts";

/** The handshake was refused, the connection dropped, or the server closed it. */
export class InstaboxSocketError
  extends /*@__PURE__*/ S.TaggedError<InstaboxSocketError>()("InstaboxSocketError", {
    message: S.String,
    /** The WebSocket close code, when the server closed the socket. */
    closeCode: /*@__PURE__*/ S.optional(S.Number),
  }) {}

export interface Connection<In, Out> {
  /** The next frames, in order. Fails once the socket closes. */
  readonly pull: Effect.Effect<ReadonlyArray<In>, InstaboxSocketError>;
  readonly write: (data: Out) => Effect.Effect<void, InstaboxSocketError>;
  readonly close: Effect.Effect<void, InstaboxSocketError>;
}

const terminalControl = /*@__PURE__*/ Schema.fromJsonString(
  Schema.Union([
    Schema.Struct({
      type: Schema.Literal("session"),
      session: Schema.String,
      persistent: Schema.Boolean,
    }),
    Schema.Struct({ type: Schema.Literal("exit"), code: Schema.Int }),
    Schema.Struct({ type: Schema.Literal("taken") }),
    Schema.Struct({ type: Schema.Literal("error"), message: Schema.String }),
  ]),
);

/**
 * What the server says about a terminal: `session` before the first output,
 * `exit` when the shell ends, `taken` when the session was opened elsewhere.
 */
export type TerminalControl = typeof terminalControl.Type;

export interface TerminalConnection extends Connection<Uint8Array | TerminalControl, Uint8Array> {
  readonly resize: (cols: number, rows: number) => Effect.Effect<void, InstaboxSocketError>;
}

export interface OpenTerminalRequest {
  /** The sandbox's id or name. */
  readonly id: string;
  /** 10-1000. @default 80 */
  readonly cols?: number;
  /** 4-500. @default 24 */
  readonly rows?: number;
  /** 1-32 of a-z, 0-9 and `-`. @default "main" */
  readonly session?: string;
  /** `"0"` never wakes an idle-suspended sandbox. */
  readonly wake?: "0";
  /** `"1"` ends the session's shell first, so the terminal opens on a new one. */
  readonly restart?: "1";
}

export interface OpenVncRequest {
  /** The sandbox's id or name. */
  readonly id: string;
}

export interface OpenDesktopLinkRequest {
  /** The sandbox's id. */
  readonly id: string;
  /** The desktop link's token, from `Machines.createMachineDesktopLink`. */
  readonly desktopToken: Redacted.Redacted<string>;
}

type SocketContext = Socket.WebSocketConstructor | Scope.Scope;

const failure = (error: Socket.SocketError) =>
  new InstaboxSocketError({ message: error.message, closeCode: closeOf(error)?.code });

const dial = (
  url: string,
  options?: WebSocketOptions,
): Effect.Effect<Connection<Frame, Frame>, InstaboxSocketError, SocketContext> =>
  Effect.map(Effect.mapError(openWebSocket(url, options), failure), (socket) => ({
    pull: Effect.mapError(socket.pull, failure),
    write: (frame) => Effect.mapError(socket.write(frame), failure),
    close: Effect.mapError(socket.close, failure),
  }));

const textEncoder = /*@__PURE__*/ new TextEncoder();

const terminalFrame = (
  frame: Frame,
): Effect.Effect<Uint8Array | TerminalControl, InstaboxSocketError> =>
  typeof frame === "string"
    ? Effect.mapError(
        Schema.decodeEffect(terminalControl)(frame),
        () => new InstaboxSocketError({ message: "Instabox sent an unknown terminal message" }),
      )
    : Effect.succeed(frame);

/**
 * Open a terminal on a sandbox. The shell keeps running when the connection
 * closes; opening the same `session` again returns to it.
 */
export const openTerminal = ({
  id,
  ...options
}: OpenTerminalRequest): Effect.Effect<
  TerminalConnection,
  InstaboxSocketError | InvalidInput,
  Credentials | SocketContext
> =>
  Effect.gen(function* () {
    const label = yield* encodeLabel("id", id);
    const config = yield* Effect.flatten(Credentials);
    const query = new URLSearchParams();
    for (const [name, value] of Object.entries(options)) {
      if (value !== undefined) query.set(name, String(value));
    }
    const socket = yield* dial(
      `${toWebSocketUrl(config.apiBaseUrl)}/v1/machines/${label}/terminal?${query}`,
      { headers: authHeaders(config) },
    );
    return {
      pull: Effect.flatMap(socket.pull, (frames) => Effect.forEach(frames, terminalFrame)),
      write: socket.write,
      resize: (cols, rows) => socket.write(`{"type":"resize","cols":${cols},"rows":${rows}}`),
      close: socket.close,
    };
  });

const vnc = (apiBaseUrl: string, id: string, options: WebSocketOptions) =>
  Effect.gen(function* () {
    const label = yield* encodeLabel("id", id);
    const socket = yield* dial(`${toWebSocketUrl(apiBaseUrl)}/v1/machines/${label}/vnc`, options);
    return {
      ...socket,
      pull: Effect.map(socket.pull, (frames) =>
        frames.map((frame) => (typeof frame === "string" ? textEncoder.encode(frame) : frame)),
      ),
    };
  });

/** Open a sandbox's desktop: raw VNC (RFB) bytes both ways. */
export const openVnc = ({
  id,
}: OpenVncRequest): Effect.Effect<
  Connection<Uint8Array, Uint8Array>,
  InstaboxSocketError | InvalidInput,
  Credentials | SocketContext
> =>
  Effect.flatMap(Effect.flatten(Credentials), (config) =>
    vnc(config.apiBaseUrl, id, { headers: authHeaders(config) }),
  );

/** Open a desktop through a shared link. It needs no credentials, and works in browsers. */
export const openDesktopLink = ({
  id,
  desktopToken,
}: OpenDesktopLinkRequest): Effect.Effect<
  Connection<Uint8Array, Uint8Array>,
  InstaboxSocketError | InvalidInput,
  SocketContext
> =>
  Effect.flatMap(Effect.flatten(ApiBaseUrl), (apiBaseUrl) =>
    vnc(apiBaseUrl, id, {
      protocols: ["instabox-desktop.v1", `instabox-token.${Redacted.value(desktopToken)}`],
    }),
  );

/** Open the one-use `endpoint` of `Orca.createOrcaConnection`. Frames pass through unchanged. */
export const openOrcaTunnel = (
  endpoint: Redacted.Redacted<string>,
): Effect.Effect<Connection<Frame, Frame>, InstaboxSocketError, SocketContext> =>
  Effect.suspend(() => dial(Redacted.value(endpoint)));
