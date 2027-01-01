/**
 * Scoped PTY, VNC and Orca connections. Each dials once using only the
 * explicitly selected credential; none is a REST response.
 */

import { encodeLabel, InvalidInput } from "@distilled.cloud/core/protocol-http";
import * as S from "@distilled.cloud/core/schema-lite-typed";
import {
  closeOf,
  openWebSocket,
  toWebSocketUrl,
  type Frame,
  type WebSocketOptions,
} from "@distilled.cloud/core/websocket";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Url from "effect/http/Url";
import * as Predicate from "effect/Predicate";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Scope from "effect/Scope";
import type * as Socket from "effect/socket/Socket";
import { ApiBaseUrl, Credentials, requestHeaders } from "./credentials.ts";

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
const desktopLinkVncRequest = /*@__PURE__*/ Schema.Struct({
  id: Schema.String,
  desktopToken: Schema.Unknown,
});

export type TerminalRequest = typeof terminalRequest.Type;
export type VncRequest = typeof vncRequest.Type;
export interface DesktopLinkVncRequest {
  readonly id: string;
  readonly desktopToken: Redacted.Redacted<string>;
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
type SocketRequirements = Socket.WebSocketConstructor | Scope.Scope;
type Requirements = Credentials | SocketRequirements;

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

/** Orca's unmodified text/binary frames. The caller owns its secure protocol. */
export interface OrcaTunnelConnection {
  readonly pull: Effect.Effect<ReadonlyArray<Frame>, InstaboxSocketError>;
  readonly write: (frame: Frame) => Effect.Effect<void, WriteError>;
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
const dial = (
  url: string,
  options: WebSocketOptions = {},
): Effect.Effect<Connection, InstaboxSocketError, SocketRequirements> =>
  Effect.gen(function* () {
    const parent = yield* Scope.Scope;
    return yield* Effect.acquireUseRelease(
      Scope.fork(parent, "sequential"),
      (child) =>
        Effect.gen(function* () {
          const socket = yield* openWebSocket(url, options).pipe(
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
    const headers = yield* Effect.try({
      try: () => requestHeaders(credentials),
      catch: () =>
        new InstaboxSocketError({ message: "Instabox WebSocket credentials unavailable" }),
    });
    const url = `${toWebSocketUrl(credentials.apiBaseUrl)}/v1/machines/${label}/${path}${query === "" ? "" : `?${query}`}`;
    return yield* dial(url, { headers });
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

const binaryVnc = (connection: Connection): VncConnection => ({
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
});

/** Open the authenticated binary VNC connection; no RFB implementation. */
export const openVnc = (input: VncRequest): Effect.Effect<VncConnection, OpenError, Requirements> =>
  Effect.gen(function* () {
    const request = yield* Schema.decodeUnknownEffect(vncRequest)(input).pipe(
      Effect.mapError(() => invalid("input", "Invalid Instabox VNC connection options")),
    );
    return binaryVnc(yield* connect(request.id, "vnc"));
  });

const revealCredential = (value: unknown, member: string): Effect.Effect<string, InvalidInput> =>
  Effect.gen(function* () {
    if (!Redacted.isRedacted(value)) {
      return yield* invalid(member, "Expected a redacted Instabox credential");
    }
    const text = yield* Effect.try({
      try: () => Redacted.value(value),
      catch: () => invalid(member, "Instabox credential is unavailable"),
    });
    if (typeof text !== "string" || text.length === 0) {
      return yield* invalid(member, "Expected a nonempty Instabox credential");
    }
    return text;
  });

const secureSocket = (url: URL): boolean =>
  url.protocol === "wss:" ||
  (url.protocol === "ws:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname));

const socketBase = /*@__PURE__*/ Effect.gen(function* () {
  const base = toWebSocketUrl(yield* Effect.flatten(ApiBaseUrl));
  const parsed = Url.fromString(base);
  if (
    Result.isFailure(parsed) ||
    base.includes("?") ||
    base.includes("#") ||
    !secureSocket(parsed.success) ||
    parsed.success.username !== "" ||
    parsed.success.password !== "" ||
    parsed.success.search !== "" ||
    parsed.success.hash !== ""
  ) {
    return yield* invalid("apiBaseUrl", "Expected a trusted secure Instabox WebSocket endpoint");
  }
  return { base, url: parsed.success };
});

/** Attach through an existing desktop link. Its subprotocol token is the only credential. */
export const openDesktopLinkVnc = (
  input: DesktopLinkVncRequest,
): Effect.Effect<VncConnection, OpenError, SocketRequirements> =>
  Effect.gen(function* () {
    const request = yield* Schema.decodeUnknownEffect(desktopLinkVncRequest)(input).pipe(
      Effect.mapError(() => invalid("input", "Invalid Instabox desktop-link connection options")),
    );
    const token = yield* revealCredential(request.desktopToken, "desktopToken");
    // RFC 6455 subprotocols are HTTP tokens. Do not put a capability in a URL
    // or let it introduce another offered protocol.
    if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(token)) {
      return yield* invalid("desktopToken", "Invalid Instabox desktop-link token");
    }
    const label = yield* encodeLabel("id", request.id).pipe(
      Effect.mapError(() => invalid("id", "Invalid Instabox machine path label")),
    );
    const { base } = yield* socketBase;
    return binaryVnc(
      yield* dial(`${base}/v1/machines/${label}/vnc`, {
        protocols: ["instabox-desktop.v1", `instabox-token.${token}`],
      }),
    );
  });

/**
 * Open an already-issued single-use Orca endpoint, without either ordinary
 * credential, ticket minting, reconnects or a custom E2EE/RPC implementation.
 */
export const openOrcaTunnel = (
  endpoint: Redacted.Redacted<string>,
): Effect.Effect<OrcaTunnelConnection, OpenError, SocketRequirements> =>
  Effect.gen(function* () {
    const raw = yield* revealCredential(endpoint, "endpoint");
    const { url: trusted } = yield* socketBase;
    const parsed = Url.fromString(raw);
    if (
      Result.isFailure(parsed) ||
      raw.includes("?") ||
      raw.includes("#") ||
      !secureSocket(parsed.success) ||
      parsed.success.origin !== trusted.origin ||
      parsed.success.username !== "" ||
      parsed.success.password !== "" ||
      parsed.success.search !== "" ||
      parsed.success.hash !== "" ||
      parsed.success.href !== raw ||
      !/^\/v1\/tunnels\/[^/%?#]+$/.test(parsed.success.pathname)
    ) {
      return yield* invalid("endpoint", "Invalid Instabox Orca tunnel endpoint or origin");
    }
    const connection = yield* dial(raw);
    return {
      pull: connection.pull,
      write: (frame) =>
        typeof frame === "string" || Predicate.isUint8Array(frame)
          ? connection.write(frame)
          : Effect.fail(invalid("frame", "Expected a text or binary Orca frame")),
      close: connection.close,
    };
  });
