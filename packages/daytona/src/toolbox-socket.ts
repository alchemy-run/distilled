/**
 * The toolbox's WebSockets, for `Toolbox` and `Pty` -- hand-written, internal.
 */

import { ConfigError } from "@distilled.cloud/core/errors";
import { reveal } from "@distilled.cloud/core/redacted";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import {
  closeOf,
  openWebSocket,
  toWebSocketUrl,
  type Frame,
} from "@distilled.cloud/core/websocket";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import type * as Socket from "effect/socket/Socket";
import { Credentials, type Config } from "./credentials.ts";
import { SDK_VERSION, toolboxBaseUrl } from "./protocol.ts";
import { getPortPreviewUrl, type GetPortPreviewUrlError } from "./services/sandbox.ts";

export { closeOf, type Frame };

/**
 * A toolbox WebSocket failed: the handshake was refused, the connection
 * dropped, or the daemon closed it with an error code.
 */
export class ToolboxSocketError
  extends /*@__PURE__*/ Schema.TaggedError<ToolboxSocketError>()("ToolboxSocketError", {
    message: Schema.String,
    /** The WebSocket close code, when the daemon closed the socket. */
    closeCode: /*@__PURE__*/ Schema.optional(Schema.Number),
  }) {}

/** What every socket function needs. */
export type ToolboxSocketContext =
  | Credentials
  | HttpClient.HttpClient
  | Socket.WebSocketConstructor;

/** Errors opening any toolbox socket. */
export type ToolboxSocketOpenError = ToolboxSocketError | ConfigError | GetPortPreviewUrlError;

export const config = Effect.flatMap(Credentials, (resolve) => resolve);

export const toolboxRoot = (creds: Config) => {
  const base = toolboxBaseUrl(creds);
  return typeof base === "string" ? Effect.succeed(base.replace(/\/$/, "")) : Effect.fail(base);
};

/**
 * Socket URL for a toolbox path, authenticated with a preview token.
 * Daytona's own SDKs authenticate the same way on runtimes that can't set
 * handshake headers.
 */
const socketUrl = Effect.fn(function* (path: string, query: Record<string, string | undefined>) {
  const creds = yield* config;
  const root = yield* toolboxRoot(creds);
  const sandboxId = creds.sandboxId;
  if (sandboxId === undefined || sandboxId === "") {
    return yield* new ConfigError({
      message: "Daytona toolbox sockets need a sandbox: configure credentials({ sandboxId })",
    });
  }
  // Any port's preview token authorizes the sandbox's toolbox.
  const { token } = yield* getPortPreviewUrl({ sandboxIdOrName: sandboxId, port: 1 });
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, value);
  }
  params.set("DAYTONA_SANDBOX_AUTH_KEY", reveal(token));
  return `${toWebSocketUrl(root)}${path}?${params.toString()}`;
});

const SDK_PROTOCOL = `X-Daytona-SDK-Version~${SDK_VERSION}`;

/** An open toolbox socket: pull frames, write frames. Lives in the ambient scope. */
interface Connection {
  readonly pull: Effect.Effect<readonly Frame[], Socket.SocketError>;
  readonly write: (frame: Frame) => Effect.Effect<void, ToolboxSocketError>;
}

export const socketFailure = (error: Socket.SocketError) =>
  new ToolboxSocketError({
    message: error.message,
    closeCode: closeOf(error)?.code,
  });

export const open = Effect.fn(function* (
  path: string,
  options: { query?: Record<string, string | undefined>; protocols?: string[] } = {},
) {
  const url = yield* socketUrl(path, options.query ?? {});
  const socket = yield* Effect.mapError(
    openWebSocket(url, { protocols: [SDK_PROTOCOL, ...(options.protocols ?? [])] }),
    socketFailure,
  );
  return {
    pull: socket.pull,
    write: (frame: Frame) => Effect.mapError(socket.write(frame), socketFailure),
  } satisfies Connection;
});

export const isNormalClose = (code: number) => code === 1000 || code === 1001;

export const bytesOf = (frame: Frame) =>
  typeof frame === "string" ? new TextEncoder().encode(frame) : frame;

/** A frame or close reason that holds a JSON object. */
export const parseJsonObject = (text: string): object | undefined => {
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === "object" && value !== null ? value : undefined;
  } catch {
    return undefined;
  }
};
