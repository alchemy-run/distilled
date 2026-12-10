/**
 * WebSockets on a macOS instance's guest API -- hand-written.
 *
 * The guest API (`status.apiUrl`) serves three WebSockets besides its JSON
 * operations: `/port-forward` (TCP into the guest), `/tunnel` (TCP out of the
 * guest, dialed by the client) and `/signaling` (requests to the instance's
 * agent). Each authenticates with the instance token in the `token` query
 * parameter, so the standard `WebSocket` constructor opens them on every
 * runtime, Cloudflare Workers included. The same token also works as
 * `Authorization: Bearer`, which only Node and Bun can send on a WebSocket.
 *
 * A refused handshake reports no HTTP status through the `WebSocket` API, so
 * a socket that fails to open is diagnosed with one guest API call: a gone
 * instance fails with `InstanceNotRunning`, a refused token with
 * `InstanceTokenRejected` or `Unauthorized`, anything else with
 * {@link GuestSocketError}.
 */

import * as Category from "@distilled.cloud/core/category";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import type { NonEmptyReadonlyArray } from "effect/Array";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import type * as Scope from "effect/Scope";
import * as Socket from "effect/socket/Socket";
import { InstanceConnection } from "./credentials.ts";
import type { InstanceNotRunning, InstanceTokenRejected, Unauthorized } from "./errors.ts";
import { listFiles, type ListFilesError } from "./services/macos.ts";

/**
 * A guest API WebSocket did not open, or closed while in use, for a reason
 * other than the instance or its token: the network, the edge, or the
 * instance's agent restarting.
 */
export class GuestSocketError
  extends /*@__PURE__*/ Schema.TaggedError<GuestSocketError>()("GuestSocketError", {
    message: Schema.String,
    path: Schema.String,
    closeCode: /*@__PURE__*/ Schema.optional(Schema.Number),
  }).pipe(Category.withRetryableError) {}

/** What opening a guest API WebSocket needs. */
export type GuestSocketContext =
  | InstanceConnection
  | HttpClient.HttpClient
  | Socket.WebSocketConstructor;

/** Why a guest API WebSocket did not open. */
export type GuestSocketOpenError =
  | GuestSocketError
  | InstanceNotRunning
  | InstanceTokenRejected
  | Unauthorized;

export type GuestFrame = Uint8Array | string;

/** An open guest API WebSocket. It closes with the scope it was opened in. */
export interface GuestSocket {
  readonly path: string;
  /** The next frames, in order. Fails with {@link GuestSocketError} once the socket closes. */
  readonly pull: Effect.Effect<NonEmptyReadonlyArray<GuestFrame>, GuestSocketError>;
  readonly write: (frame: GuestFrame) => Effect.Effect<void, GuestSocketError>;
}

const socketError = (path: string, error: Socket.SocketError, prefix: string) =>
  new GuestSocketError({
    path,
    message: `${prefix}: ${error.message}`,
    closeCode: error.reason._tag === "SocketCloseError" ? error.reason.code : undefined,
  });

const isInstanceRefusal = (
  error: ListFilesError,
): error is InstanceNotRunning | InstanceTokenRejected | Unauthorized =>
  error._tag === "InstanceNotRunning" ||
  error._tag === "InstanceTokenRejected" ||
  error._tag === "Unauthorized";

const diagnoseOpenFailure = (
  path: string,
  error: Socket.SocketError,
): Effect.Effect<never, GuestSocketOpenError, HttpClient.HttpClient | InstanceConnection> =>
  listFiles({}).pipe(
    Effect.matchEffect({
      onFailure: (failure): Effect.Effect<never, GuestSocketOpenError> =>
        isInstanceRefusal(failure)
          ? Effect.fail(failure)
          : Effect.fail(socketError(path, error, `${path} did not open`)),
      onSuccess: () => Effect.fail(socketError(path, error, `${path} did not open`)),
    }),
  );

/** The WebSocket URL of a guest API path, with the instance token in its query. */
export const guestSocketUrl = (
  connection: { readonly apiUrl: string; readonly token: Redacted.Redacted<string> },
  path: string,
  query: Readonly<Record<string, string>>,
): string => {
  const params = new URLSearchParams(query);
  params.set("token", Redacted.value(connection.token));
  return `${connection.apiUrl.replace(/^http/, "ws")}${path}?${params.toString()}`;
};

/**
 * Opens a guest API WebSocket in the ambient scope and waits until it is
 * open. It is never reopened: once it closes, `pull` and `write` fail.
 */
export const openGuestSocket = (
  path: string,
  query: Readonly<Record<string, string>> = {},
): Effect.Effect<GuestSocket, GuestSocketOpenError, Scope.Scope | GuestSocketContext> =>
  Effect.gen(function* () {
    const connection = yield* Effect.flatten(InstanceConnection);
    const makeWebSocket = yield* Socket.WebSocketConstructor;
    const url = guestSocketUrl(connection, path, query);
    const socket = yield* Socket.fromWebSocket(
      Effect.acquireRelease(
        Effect.try({
          try: () => makeWebSocket(url),
          catch: (cause) =>
            new Socket.SocketError({
              reason: new Socket.SocketOpenError({ kind: "Unknown", cause }),
            }),
        }),
        (ws) => Effect.sync(() => ws.close(1000)),
      ),
      { openTimeout: "15 seconds", disableReconnects: true },
    );
    const reader = yield* socket.reader.pipe(
      Effect.catch((error) => diagnoseOpenFailure(path, error)),
    );
    const writer = yield* socket.writer;
    return {
      path,
      pull: reader.pull.pipe(
        Effect.mapError((error) => socketError(path, error, `${path} closed`)),
      ),
      write: (frame: GuestFrame) =>
        writer
          .write(frame)
          .pipe(Effect.mapError((error) => socketError(path, error, `${path} write failed`))),
    } satisfies GuestSocket;
  });
