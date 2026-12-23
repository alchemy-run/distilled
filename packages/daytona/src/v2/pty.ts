/**
 * A live attachment to a process: its output and stdin, raw bytes both ways,
 * with no framing -- hand-written.
 *
 * {@link connect} opens the WebSocket (`GET /processes/{id}/attach`), as a
 * layer; {@link output}, {@link write}, {@link resize} and {@link close} are
 * operations on it. The process keeps running when it closes.
 *
 * @example
 * ```ts
 * import * as Pty from "@distilled.cloud/daytona/v2/Pty";
 *
 * const program = Effect.gen(function* () {
 *   yield* Pty.write({ data: "ls\n" });
 *   yield* Pty.output().pipe(Stream.runForEach(print));
 * }).pipe(Effect.provide(Pty.connect({ id: process.id })));
 * ```
 */

import * as Category from "@distilled.cloud/core/category";
import { encodeLabel, InvalidInput } from "@distilled.cloud/core/protocol-http";
import * as Lite from "@distilled.cloud/core/schema-lite-typed";
import { closeOf, openWebSocket, toWebSocketUrl } from "@distilled.cloud/core/websocket";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Queue from "effect/Queue";
import * as Redacted from "effect/Redacted";
import type * as Scope from "effect/Scope";
import type * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import { Credentials } from "./credentials.ts";
import { requestHeaders, toolboxRoot, withCallSandbox } from "./protocol.ts";
import { resizeProcess, type ResizeProcessError } from "./services/processes.ts";
import type { ToolboxSetupError } from "./toolbox.ts";

/**
 * A toolbox WebSocket failed: the handshake was refused, the connection
 * dropped, or the daemon closed it with an error code (`1008`: the attach
 * cursor is invalid or expired).
 */
export class ToolboxSocketError
  extends /*@__PURE__*/ Lite.TaggedError<ToolboxSocketError>()("ToolboxSocketError", {
    message: Lite.String,
    /** The WebSocket close code, when the daemon closed the socket. */
    closeCode: /*@__PURE__*/ Lite.optional(Lite.Number),
  }).pipe(Category.withServerError) {}

export interface ConnectPtyRequest {
  /** Process id or live alias. */
  readonly id: string;
  /** Replay the logs after this cursor, through the connection time, before live output. */
  readonly cursor?: string;
  /** The sandbox this call acts on, in place of the credentials' sandbox. */
  readonly sandboxId?: string;
  /**
   * A sandbox access token to attach with, in place of the credentials'
   * token. Pass one only from `Sandboxes.mintSandboxAccessToken`: with
   * `query` auth it travels in the URL.
   */
  readonly token?: Redacted.Redacted<string>;
  /**
   * How the token travels: `query` sends it as `?daytona_token=`, which
   * every `WebSocket` (browsers and workerd included) can do; `header`
   * sends `Authorization: Bearer`, which needs a Node or Bun
   * `WebSocketConstructor`. `?daytona_token=` is for sandbox access tokens
   * only: `query` needs `token`, or credentials from `withSandbox({
   * sandboxToken })` / `Toolbox.withSandboxToken`, and fails with
   * `InvalidInput` otherwise, so an API key or platform token never goes in
   * a URL. @default "query" for a sandbox access token, else "header"
   */
  readonly auth?: "query" | "header";
}

/** Why an attachment did not open. */
export type ConnectPtyError = ToolboxSocketError | ToolboxSetupError | InvalidInput;

/** An open attachment to a process; {@link connect} opens it. */
export class PtyConnection
  extends /*@__PURE__*/ Context.Service<
    PtyConnection,
    {
      readonly output: Stream.Stream<Uint8Array, ToolboxSocketError>;
      readonly write: (data: string | Uint8Array) => Effect.Effect<void, ToolboxSocketError>;
      readonly resize: (
        cols: number,
        rows: number,
      ) => Effect.Effect<void, ResizeProcessError | ToolboxSetupError>;
      readonly close: Effect.Effect<void, ToolboxSocketError>;
    }
  >()("DaytonaV2PtyConnection") {}

const textEncoder = /*@__PURE__*/ new TextEncoder();

const bytesOf = (frame: Uint8Array | string): Uint8Array =>
  typeof frame === "string" ? textEncoder.encode(frame) : frame;

const socketFailure = (error: Socket.SocketError, what: string): ToolboxSocketError => {
  const closeCode = closeOf(error)?.code;
  return new ToolboxSocketError({
    message:
      closeCode === 1008
        ? `${what} closed by policy (1008): the cursor is invalid or expired`
        : `${what} failed: ${error.message}`,
    ...(closeCode !== undefined ? { closeCode } : {}),
  });
};

const attach = (
  request: ConnectPtyRequest,
): Effect.Effect<
  PtyConnection["Service"],
  ConnectPtyError,
  Credentials | HttpClient.HttpClient | Socket.WebSocketConstructor | Scope.Scope
> =>
  Effect.gen(function* () {
    const id = yield* encodeLabel("id", request.id);
    const services = yield* Effect.context<Credentials | HttpClient.HttpClient>();
    const creds = yield* withCallSandbox(request.sandboxId);
    const root = yield* toolboxRoot(creds);
    const token = request.token ?? creds.token;
    // Only a sandbox access token may go in the URL.
    const sandboxToken = request.token !== undefined || creds.isSandboxToken === true;
    if (request.auth === "query" && !sandboxToken) {
      return yield* new InvalidInput({
        member: "auth",
        message:
          "Pty.connect auth `query` sends the token as ?daytona_token=, which is for sandbox access tokens only: pass `token`, provide withSandbox({ sandboxToken }) or withSandboxToken, or use auth `header`",
      });
    }
    const auth = request.auth ?? (sandboxToken ? "query" : "header");
    const params = new URLSearchParams(
      request.cursor === undefined ? {} : { cursor: request.cursor },
    );
    if (auth === "query") params.set("daytona_token", Redacted.value(token));
    const query = params.toString();
    const what = `Daytona process ${request.id} attachment`;
    const socket = yield* openWebSocket(
      `${toWebSocketUrl(root)}/processes/${id}/attach${query === "" ? "" : `?${query}`}`,
      auth === "header" ? { headers: requestHeaders({ ...creds, token }) } : {},
    ).pipe(Effect.mapError((error) => socketFailure(error, what)));
    const output = Stream.callback<Uint8Array, ToolboxSocketError>((queue) =>
      Effect.gen(function* () {
        while (true) {
          const pulled = yield* Effect.result(socket.pull);
          if (pulled._tag === "Failure") {
            const code = closeOf(pulled.failure)?.code;
            // The daemon closes an attach socket with an empty close frame
            // (RFC 6455 1005) or 1000 when the PTY process exits cleanly.
            return yield* code === 1000 || code === 1005
              ? Queue.end(queue)
              : Queue.fail(queue, socketFailure(pulled.failure, what));
          }
          yield* Queue.offerAll(queue, pulled.success.map(bytesOf));
        }
      }),
    );
    return {
      output,
      write: (data: string | Uint8Array) =>
        Effect.mapError(socket.write(bytesOf(data)), (error) => socketFailure(error, what)),
      resize: (cols: number, rows: number) =>
        resizeProcess({ id: request.id, cols, rows, sandboxId: request.sandboxId }).pipe(
          Effect.asVoid,
          // An explicit attach token authorizes the resize too; otherwise the
          // layer's credentials resolve (and refresh) as for any call.
          request.token === undefined
            ? (effect) => effect
            : Effect.provideService(
                Credentials,
                Effect.succeed({ ...creds, token: request.token, isSandboxToken: true }),
              ),
          Effect.provideContext(services),
        ),
      close: Effect.mapError(socket.close, (error) => socketFailure(error, what)),
    };
  });

/**
 * Attach to a process. With `cursor`, the logs after it are replayed first.
 * The socket is open when the layer is built, so a refused handshake fails
 * there; it closes with the layer's scope. Needs a
 * `Socket.WebSocketConstructor`.
 */
export const connect = (
  request: ConnectPtyRequest,
): Layer.Layer<
  PtyConnection,
  ConnectPtyError,
  Credentials | HttpClient.HttpClient | Socket.WebSocketConstructor
> => Layer.effect(PtyConnection, attach(request));

/**
 * Output bytes until the process exits or the socket closes. A close
 * other than `1000` fails it with {@link ToolboxSocketError} carrying the
 * close code (`1008`: the cursor is invalid or expired). Consume it once.
 */
export const output = (): Stream.Stream<Uint8Array, ToolboxSocketError, PtyConnection> =>
  Stream.unwrap(PtyConnection.use((pty) => Effect.succeed(pty.output)));

/** Write to the process's stdin (keystrokes, commands with `\n`, control bytes). */
export const write = (input: {
  readonly data: string | Uint8Array;
}): Effect.Effect<void, ToolboxSocketError, PtyConnection> =>
  PtyConnection.use((pty) => pty.write(input.data));

/** Resize the PTY (`POST /processes/{id}/resize`). */
export const resize = (input: {
  readonly cols: number;
  readonly rows: number;
}): Effect.Effect<void, ResizeProcessError | ToolboxSetupError, PtyConnection> =>
  PtyConnection.use((pty) => pty.resize(input.cols, input.rows));

/** Close the attachment (1000) now, before the layer's scope does. */
export const close = (): Effect.Effect<void, ToolboxSocketError, PtyConnection> =>
  PtyConnection.use((pty) => pty.close);
