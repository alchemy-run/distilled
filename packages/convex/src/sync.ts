/** One Convex sync session. Message definitions follow convex@1.52.0's browser/sync/protocol.ts. */

import * as Duplex from "@distilled.cloud/core/duplex";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as MaxMessageBytes from "@distilled.cloud/core/max-message-bytes";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import { SchemaMismatch, withholdActual } from "@distilled.cloud/core/response-validation";
import { closeOf, openWebSocket, toWebSocketUrl } from "@distilled.cloud/core/websocket";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Predicate from "effect/Predicate";
import * as Scheduler from "effect/Scheduler";
import type * as Socket from "effect/socket/Socket";
import { Credentials } from "./credentials.ts";
import {
  SyncConnection,
  type SyncError,
  syncError,
  invalidMessage,
  syncWire,
} from "./sync-protocol.ts";
import { EVENTS } from "./unstable-services/syncMessages.ts";

export * from "./unstable-services/syncMessages.ts";
export { SyncError } from "./sync-protocol.ts";

type Session<R = never> = Layer.Layer<
  SyncConnection,
  ConfigError | SyncError,
  Socket.WebSocketConstructor | R
>;

const socketFailure = (reason: "OpenFailed" | "Closed") => (error: Socket.SocketError) => {
  const cause = "cause" in error.reason ? error.reason.cause : undefined;
  const detail =
    Predicate.hasProperty(cause, "message") && typeof cause.message === "string"
      ? cause.message
      : undefined;
  return syncError(
    reason,
    detail ? `${error.message}: ${detail}` : error.message,
    closeOf(error)?.code,
  );
};

/** Open a fresh session. Passing the deployment URL directly needs no credentials. */
export function connect(options: { readonly url: string }): Session;
export function connect(options?: { readonly url?: string }): Session<Credentials>;
export function connect(options?: { readonly url?: string }) {
  return Layer.effect(
    SyncConnection,
    Effect.gen(function* () {
      const deploymentUrl = options?.url ?? (yield* Effect.flatten(Credentials)).deploymentUrl;
      if (!deploymentUrl)
        return yield* Effect.fail(
          new ConfigError({
            message: "Pass a deployment URL to Sync.connect or Convex.fromDeployment",
          }),
        );
      const baseUrl = yield* checkBaseUrl("Convex deployment url", deploymentUrl);
      const limit = MaxMessageBytes.resolve(yield* Effect.context<never>(), undefined);
      if (typeof limit !== "number") return yield* new ConfigError({ message: limit.invalid });
      const url = toWebSocketUrl(baseUrl) + "/api/1.52.0/sync";
      const closed = socketFailure("Closed");
      const socket = yield* openWebSocket(url).pipe(Effect.mapError(socketFailure("OpenFailed")));
      const clientTs = yield* Clock.currentTimeMillis;
      const hello = yield* Effect.try({
        try: () =>
          JSON.stringify({
            type: "Connect",
            sessionId: crypto.randomUUID(),
            connectionCount: 0,
            lastCloseReason: null,
            clientTs,
          }),
        catch: (cause) =>
          invalidMessage(
            cause instanceof Error ? cause.message : "Cannot create the Convex Connect message",
          ),
      });
      yield* socket.write(hello).pipe(Effect.mapError(closed));
      const connection = yield* Duplex.open<SyncError>({
        events: EVENTS(),
        wire: syncWire(limit),
        transport: {
          // As in the Convex client, any frame (including Ping) resets the idle timer.
          pull: socket.pull.pipe(
            Effect.mapError(closed),
            Effect.timeoutOrElse({
              duration: "60 seconds",
              orElse: () =>
                Effect.fail(syncError("Timeout", "No Convex sync messages for 60 seconds")),
            }),
          ),
          write: (frame) => socket.write(frame).pipe(Effect.mapError(closed)),
          // The session has already ended. A failed close must not mask the original error.
          close: Effect.ignore(socket.close),
        },
        onInvalid: ({ type, cause }) =>
          invalidMessage(
            cause instanceof SchemaMismatch
              ? `Invalid Convex ${type}: ${withholdActual(cause).message}`
              : `Invalid Convex ${type} payload`,
          ),
        onClosed: () => syncError("Closed", "Convex sync connection closed"),
        onOverflow: () => syncError("Overflow", "Convex transition reader fell behind"),
      });
      // Encoding reserves a version. Keep it and the synchronous socket send
      // in one turn, without blocking cancellation while the socket drains.
      return {
        ...connection,
        notify: (method, payload) =>
          Effect.provideService(
            connection.notify(method, payload),
            Scheduler.PreventSchedulerYield,
            true,
          ),
      } satisfies Duplex.Connection<SyncError>;
    }),
  );
}
